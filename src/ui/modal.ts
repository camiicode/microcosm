import type { GameState } from '../core/state';

/** A modal renderer is a function that fills the modal's
 *  content area. It receives the modal's container element
 *  and the current GameState. It must not mutate state. */
export type ModalRenderer = (
  container: HTMLElement,
  state: GameState,
) => void;

interface ModalEntry {
  title: string;
  render: ModalRenderer;
}

const registry = new Map<string, ModalEntry>();
let currentModalId: string | null = null;
let stateRef: GameState | null = null;
let root: HTMLElement | null = null;

/** Called once at boot. Finds #modal-root and wires the
 *  global Escape key handler. */
export function initModalSystem(state: GameState): void {
  stateRef = state;
  root = document.getElementById('modal-root');
  if (!root) {
    console.warn('[modal] #modal-root not found');
    return;
  }
  // Backdrop click closes the modal. Clicks inside the modal
  // box do not bubble up to this handler.
  root.addEventListener('click', (ev) => {
    if (ev.target === root) closeModal();
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && currentModalId) {
      closeModal();
    }
  });
}

/** Register a modal by id. */
export function registerModal(id: string, entry: ModalEntry): void {
  registry.set(id, entry);
}

/** Open a modal by id. Does nothing if already open with the
 *  same id. Does nothing if the id is not registered. */
export function openModal(id: string): void {
  if (!root || !stateRef) return;
  const entry = registry.get(id);
  if (!entry) {
    console.warn('[modal] unknown id', id);
    return;
  }
  currentModalId = id;

  // Build the modal DOM.
  root.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'modal-box';
  const header = document.createElement('div');
  header.className = 'modal-header';
  const title = document.createElement('span');
  title.className = 'modal-title';
  title.textContent = entry.title;
  const closeBtn = document.createElement('button');
  closeBtn.className = 'modal-close';
  closeBtn.type = 'button';
  closeBtn.textContent = '×';
  closeBtn.addEventListener('click', closeModal);
  header.appendChild(title);
  header.appendChild(closeBtn);
  const body = document.createElement('div');
  body.className = 'modal-body';
  box.appendChild(header);
  box.appendChild(body);
  root.appendChild(box);

  entry.render(body, stateRef);
  root.classList.add('is-open');
}

export function closeModal(): void {
  if (!root) return;
  currentModalId = null;
  root.classList.remove('is-open');
  root.innerHTML = '';
}

export function isModalOpen(): boolean {
  return currentModalId !== null;
}
