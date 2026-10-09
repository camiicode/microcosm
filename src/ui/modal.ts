import type { GameState } from '../core/state';

/** A modal renderer is a function that fills the modal's
 *  content area. It receives the modal's container element
 *  and the current GameState. It must not mutate state. */export type ModalRenderer = (
    container: HTMLElement,
    state: GameState,
    params?: Record<string, unknown>,
  ) => void;

interface ModalEntry {
  title: string;
  render: ModalRenderer;
  /** 'overlay' (default) = full-screen centered with backdrop,
   *  closes on Escape and backdrop click.
   *  'panel' = floating box near a position, closes only on the X button. */
  mode?: 'overlay' | 'panel';
  /** If set, re-runs the render function every tickMs
   *  milliseconds while the modal is open. */
  tickMs?: number;
}

const registry = new Map<string, ModalEntry>();
let currentModalId: string | null = null;
let currentMode: 'overlay' | 'panel' = 'overlay';
let stateRef: GameState | null = null;
let root: HTMLElement | null = null;
let tickInterval: number | null = null;
let currentParams: Record<string, unknown> | undefined;

/** Called once at boot. Finds #modal-root and wires the
 *  global Escape key handler. */
export function initModalSystem(state: GameState): void {
  stateRef = state;
  root = document.getElementById('modal-root');
  if (!root) {
    console.warn('[modal] #modal-root not found');
    return;
  }
  // Backdrop click closes the modal only in overlay mode.
  // In panel mode the root has pointer-events: none, so this
  // handler cannot fire for clicks on the map.
  root.addEventListener('click', (ev) => {
    if (ev.target === root && currentMode === 'overlay') closeModal();
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && currentModalId && currentMode === 'overlay') {
      closeModal();
    }
  });
}

/** Register a modal by id. */
export function registerModal(id: string, entry: ModalEntry): void {
  registry.set(id, entry);
}

/** Open a modal by id. Does nothing if already open with the
 *  same id. Does nothing if the id is not registered.
 *
 *  In 'panel' mode a position is required and the modal is
 *  rendered as a floating box near that point without a backdrop. */
export function openModal(
  id: string,
  params?: Record<string, unknown>,
  position?: { x: number; y: number },
): void {
  if (!root || !stateRef) return;
  const entry = registry.get(id);
  if (!entry) {
    console.warn('[modal] unknown id', id);
    return;
  }
  currentModalId = id;
  currentMode = entry.mode ?? 'overlay';

  if (currentMode === 'panel' && position) {
    root.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'modal-box modal-panel';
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
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = box.getBoundingClientRect();
    const margin = 12;
    let left = position.x + margin;
    let top = position.y + margin;
    if (left + rect.width + margin > vw) {
      left = position.x - rect.width - margin;
    }
    if (top + rect.height + margin > vh) {
      top = position.y - rect.height - margin;
    }
    if (left < margin) left = margin;
    if (top < margin) top = margin;
    box.style.left = left + 'px';
    box.style.top = top + 'px';

    entry.render(box.querySelector('.modal-body') as HTMLElement, stateRef, params);
    root.classList.add('is-open', 'is-panel');
    currentParams = params;
    if (entry.tickMs && entry.tickMs > 0) {
      if (tickInterval !== null) {
        window.clearInterval(tickInterval);
        tickInterval = null;
      }
      const refresh = (): void => {
        if (!root || !stateRef) return;
        const currentEntry = registry.get(currentModalId ?? '');
        if (!currentEntry) return;
        const body = root.querySelector('.modal-body');
        if (body instanceof HTMLElement) {
          const scrollTop = body.scrollTop;
          currentEntry.render(body, stateRef, currentParams);
          body.scrollTop = scrollTop;
        }
      };
      tickInterval = window.setInterval(refresh, entry.tickMs);
    }
    return;
  }

  // Overlay path.
  root.classList.remove('is-panel');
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
  entry.render(body, stateRef, params);
  currentParams = params;
  root.classList.add('is-open');
  if (entry.tickMs && entry.tickMs > 0) {
    if (tickInterval !== null) {
      window.clearInterval(tickInterval);
      tickInterval = null;
    }
    const refresh = (): void => {
      if (!root || !stateRef) return;
      const currentEntry = registry.get(currentModalId ?? '');
      if (!currentEntry) return;
      const body = root.querySelector('.modal-body');
      if (body instanceof HTMLElement) {
        const scrollTop = body.scrollTop;
        currentEntry.render(body, stateRef, currentParams);
        body.scrollTop = scrollTop;
      }
    };
    tickInterval = window.setInterval(refresh, entry.tickMs);
  }
}

export function closeModal(): void {
  if (!root) return;
  currentModalId = null;
  currentMode = 'overlay';
  root.classList.remove('is-open', 'is-panel');
  root.innerHTML = '';
  if (tickInterval !== null) {
    window.clearInterval(tickInterval);
    tickInterval = null;
  }
  currentParams = undefined;
}

export function isModalOpen(): boolean {
  return currentModalId !== null;
}

export function getCurrentParams(): Record<string, unknown> | undefined {
  return currentParams;
}
