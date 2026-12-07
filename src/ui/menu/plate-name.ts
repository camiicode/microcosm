// P064 — plate name prompt (main menu → new game).
//
// Small inline modal: a text input, a validation line and two
// buttons. No dependency, no framework: the menu is plain DOM built
// here so it can be tested under jsdom.

/** Maximum plate name length, trimmed. */
export const PLATE_NAME_MAX = 32;

const MODAL_ID = 'plate-name-modal';

let modal: HTMLElement | null = null;

export interface PlateNameOptions {
  /** Title shown above the input. */
  title?: string;
  onConfirm: (name: string) => void;
  onCancel: () => void;
}

/** Validate a raw input value. Returns the trimmed name, or null when
 *  it is empty / too long. */
export function normalizePlateName(raw: string): string | null {
  const name = raw.trim();
  if (name.length === 0 || name.length > PLATE_NAME_MAX) return null;
  return name;
}

/** The name a slot carries when a game starts (P064-fix). A new game
 *  always takes the name just typed in the prompt, even when it
 *  overwrites an occupied slot; a loaded run keeps the name already
 *  stored in the slot. */
export function resolvePlateName(
  mode: 'new' | 'load',
  typedName: string | undefined,
  storedName: string | null,
  slot: number,
): string {
  const typed = normalizePlateName(typedName ?? '');
  if (mode === 'new') return typed ?? `Placa ${slot + 1}`;
  return storedName ?? typed ?? `Placa ${slot + 1}`;
}

export function isPlateNamePromptOpen(): boolean {
  return modal !== null;
}

export function closePlateNamePrompt(): void {
  modal?.remove();
  modal = null;
}

/** Show the name prompt. Replaces any prompt already open. */
export function promptPlateName(options: PlateNameOptions): void {
  closePlateNamePrompt();

  const overlay = document.createElement('div');
  overlay.className = 'menu-modal';
  overlay.id = MODAL_ID;

  const box = document.createElement('div');
  box.className = 'menu-modal-box';

  const title = document.createElement('h2');
  title.className = 'menu-modal-title';
  title.textContent = options.title ?? 'Nombre de la placa';

  const note = document.createElement('p');
  note.className = 'menu-modal-note';
  note.textContent = `1–${PLATE_NAME_MAX} caracteres.`;

  const input = document.createElement('input');
  input.className = 'menu-input';
  input.type = 'text';
  input.maxLength = PLATE_NAME_MAX;
  input.placeholder = 'Placa 1';
  input.setAttribute('aria-label', 'Nombre de la placa');

  const error = document.createElement('p');
  error.className = 'menu-error';
  error.setAttribute('role', 'alert');

  const actions = document.createElement('div');
  actions.className = 'menu-modal-actions';

  const cancel = document.createElement('button');
  cancel.className = 'menu-btn menu-btn-ghost';
  cancel.type = 'button';
  cancel.dataset.action = 'cancel';
  cancel.textContent = 'Cancelar';

  const confirm = document.createElement('button');
  confirm.className = 'menu-btn';
  confirm.type = 'button';
  confirm.dataset.action = 'confirm';
  confirm.textContent = 'Crear placa';

  const submit = (): void => {
    const name = normalizePlateName(input.value);
    if (name === null) {
      error.textContent = input.value.trim().length === 0
        ? 'El nombre no puede estar vacío.'
        : `Máximo ${PLATE_NAME_MAX} caracteres.`;
      input.focus();
      return;
    }
    closePlateNamePrompt();
    options.onConfirm(name);
  };

  cancel.addEventListener('click', () => {
    closePlateNamePrompt();
    options.onCancel();
  });
  confirm.addEventListener('click', submit);
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      submit();
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      closePlateNamePrompt();
      options.onCancel();
    }
  });
  input.addEventListener('input', () => {
    error.textContent = '';
  });

  actions.appendChild(cancel);
  actions.appendChild(confirm);
  box.appendChild(title);
  box.appendChild(note);
  box.appendChild(input);
  box.appendChild(error);
  box.appendChild(actions);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  modal = overlay;

  input.focus();
}
