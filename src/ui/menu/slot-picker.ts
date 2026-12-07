// P064 — save slot picker.
//
// One component, two modes:
//   'new'  — pick a slot to start a new game. An occupied slot asks
//            for an explicit overwrite confirmation; an empty slot
//            calls onPickEmpty.
//   'load' — pick a slot to load. Empty slots are disabled; an
//            occupied slot asks for a "Cargar '…'?" confirmation.
//
// The picker never writes storage itself: it reports the choice and
// the caller decides what to do.

import { listSlots, SLOT_COUNT, type SlotMeta } from '../../core/save';

const PICKER_ID = 'slot-picker';

let picker: HTMLElement | null = null;
let escHandler: ((ev: KeyboardEvent) => void) | null = null;

export type SlotPickerMode = 'new' | 'load';

export interface SlotPickerHandlers {
  /** 'new' mode, empty slot: proceed straight to the name prompt. */
  onPickEmpty: (slot: number) => void;
  /** 'new' mode, occupied slot, overwrite confirmed. */
  onConfirmOverwrite: (slot: number, meta: SlotMeta) => void;
  /** 'load' mode, occupied slot, load confirmed. */
  onConfirmLoad: (slot: number, meta: SlotMeta) => void;
  /** Close button, Escape, or the confirm dialog's Cancelar. */
  onCancel: () => void;
}

/** Human-readable timestamp for the slot row; falls back to the raw
 *  value when the environment cannot format it. */
function formatUpdatedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return date.toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function slotSummary(meta: SlotMeta): string {
  return `Año ${meta.year} · ${meta.population} hab · ${formatUpdatedAt(meta.updatedAt)}`;
}

export function isSlotPickerOpen(): boolean {
  return picker !== null;
}

export function closeSlotPicker(): void {
  picker?.remove();
  picker = null;
  if (escHandler) {
    document.removeEventListener('keydown', escHandler);
    escHandler = null;
  }
}

/** Replace the picker body with a yes/no confirmation step. */
function renderConfirm(
  root: HTMLElement,
  message: string,
  confirmLabel: string,
  onConfirm: () => void,
  onCancel: () => void,
): void {
  const body = root.querySelector('.slot-body');
  if (!(body instanceof HTMLElement)) return;
  body.innerHTML = '';

  const confirmBox = document.createElement('div');
  confirmBox.className = 'slot-confirm';

  const text = document.createElement('p');
  text.className = 'slot-confirm-text';
  text.textContent = message;

  const actions = document.createElement('div');
  actions.className = 'menu-modal-actions';

  const cancel = document.createElement('button');
  cancel.className = 'menu-btn menu-btn-ghost';
  cancel.type = 'button';
  cancel.dataset.action = 'cancel';
  cancel.textContent = 'Cancelar';

  const ok = document.createElement('button');
  ok.className = 'menu-btn';
  ok.type = 'button';
  ok.dataset.action = 'confirm';
  ok.textContent = confirmLabel;

  cancel.addEventListener('click', onCancel);
  ok.addEventListener('click', onConfirm);

  actions.appendChild(cancel);
  actions.appendChild(ok);
  confirmBox.appendChild(text);
  confirmBox.appendChild(actions);
  body.appendChild(confirmBox);
  ok.focus();
}

/** Open the slot list in the given mode. Replaces any picker already
 *  open, so a double click can never stack two modals. */
export function openSlotPicker(
  mode: SlotPickerMode,
  handlers: SlotPickerHandlers,
): void {
  closeSlotPicker();

  const overlay = document.createElement('div');
  overlay.className = 'menu-modal';
  overlay.id = PICKER_ID;

  const box = document.createElement('div');
  box.className = 'menu-modal-box menu-modal-wide';

  const header = document.createElement('div');
  header.className = 'menu-modal-header';

  const title = document.createElement('h2');
  title.className = 'menu-modal-title';
  title.textContent = mode === 'new' ? 'Elige un espacio' : 'Cargar partida';

  const close = document.createElement('button');
  close.className = 'menu-modal-close';
  close.type = 'button';
  close.dataset.action = 'close';
  close.setAttribute('aria-label', 'Cerrar');
  close.textContent = '×';

  header.appendChild(title);
  header.appendChild(close);

  const body = document.createElement('div');
  body.className = 'slot-body';

  const list = document.createElement('div');
  list.className = 'slot-list';

  const metas = listSlots();
  for (let slot = 0; slot < SLOT_COUNT; slot++) {
    const meta = metas[slot] ?? null;
    const occupied = meta !== null;

    const row = document.createElement('button');
    row.className = 'slot-row';
    row.type = 'button';
    row.dataset.slot = String(slot);
    row.dataset.occupied = occupied ? 'true' : 'false';
    if (!occupied && mode === 'load') {
      row.disabled = true;
    }

    const index = document.createElement('span');
    index.className = 'slot-index';
    index.textContent = String(slot + 1).padStart(2, '0');

    const main = document.createElement('span');
    main.className = 'slot-main';

    const name = document.createElement('span');
    name.className = 'slot-name';
    name.textContent = occupied ? (meta as SlotMeta).name : 'Espacio vacío';

    const info = document.createElement('span');
    info.className = 'slot-meta';
    info.textContent = occupied ? slotSummary(meta as SlotMeta) : 'Sin partida guardada';

    main.appendChild(name);
    main.appendChild(info);

    const badge = document.createElement('span');
    badge.className = 'slot-badge';
    badge.textContent = occupied ? 'ocupado' : 'vacío';
    badge.dataset.state = occupied ? 'occupied' : 'empty';

    row.appendChild(index);
    row.appendChild(main);
    row.appendChild(badge);

    row.addEventListener('click', () => {
      const current = metas[slot] ?? null;
      if (mode === 'load') {
        if (!current) return;
        renderConfirm(
          overlay,
          `Cargar '${current.name}'?`,
          'Cargar',
          () => {
            closeSlotPicker();
            handlers.onConfirmLoad(slot, current);
          },
          () => {
            closeSlotPicker();
            handlers.onCancel();
          },
        );
        return;
      }

      if (current) {
        renderConfirm(
          overlay,
          `Sobrescribir '${current.name}' (Año ${current.year}, ${current.population} población)?`,
          'Sobrescribir',
          () => {
            closeSlotPicker();
            handlers.onConfirmOverwrite(slot, current);
          },
          () => {
            closeSlotPicker();
            handlers.onCancel();
          },
        );
        return;
      }

      closeSlotPicker();
      handlers.onPickEmpty(slot);
    });

    list.appendChild(row);
  }

  body.appendChild(list);
  box.appendChild(header);
  box.appendChild(body);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  picker = overlay;

  close.addEventListener('click', () => {
    closeSlotPicker();
    handlers.onCancel();
  });
  overlay.addEventListener('click', (ev) => {
    if (ev.target === overlay) {
      closeSlotPicker();
      handlers.onCancel();
    }
  });
  escHandler = (ev: KeyboardEvent): void => {
    if (ev.key !== 'Escape' || !isSlotPickerOpen()) return;
    closeSlotPicker();
    handlers.onCancel();
  };
  document.addEventListener('keydown', escHandler);
}
