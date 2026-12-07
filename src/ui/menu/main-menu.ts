// P064 — main menu screen.
//
// The menu is a separate full-screen route, not an overlay inside
// #ui-overlay: main.ts shows it at boot and only mounts the game
// (world generation + render loop) once the player starts or loads a
// slot. `body.menu-open` hides #world / #ui-overlay while it is up.
//
// Buttons (D1): Nueva partida / Continuar / Cargar partida / Créditos.
// "Guardar" deliberately lives inside the game, not here.

import {
  getActiveSlot,
  getSlotName,
  listSlots,
  setActiveSlot,
} from '../../core/save';
import { openSlotPicker } from './slot-picker';
import { promptPlateName } from './plate-name';

const MENU_ID = 'main-menu';

let menu: HTMLElement | null = null;
let handlers: MainMenuHandlers | null = null;

export type MenuStartMode = 'new' | 'load';

export interface MainMenuHandlers {
  /** Called once the player has picked a slot (and, for a new game,
   *  typed a plate name). The menu has already hidden itself. */
  onStartGame: (slot: number, mode: MenuStartMode, name?: string) => void;
}

function buildMenu(): HTMLElement {
  const section = document.createElement('section');
  section.id = MENU_ID;
  section.setAttribute('role', 'dialog');
  section.setAttribute('aria-label', 'Menú principal');

  const vignette = document.createElement('div');
  vignette.className = 'menu-vignette';

  const panel = document.createElement('div');
  panel.className = 'menu-panel';

  const eyebrow = document.createElement('p');
  eyebrow.className = 'menu-eyebrow';
  eyebrow.textContent = 'PLATO PETRI · SIMULACIÓN';

  const title = document.createElement('h1');
  title.className = 'menu-title';
  title.textContent = 'Microcosm';

  const subtitle = document.createElement('p');
  subtitle.className = 'menu-subtitle';
  subtitle.textContent = 'De una célula a una civilización.';

  const actions = document.createElement('div');
  actions.className = 'menu-actions';

  const mkButton = (action: string, label: string, primary = false): HTMLButtonElement => {
    const btn = document.createElement('button');
    btn.className = primary ? 'menu-btn menu-btn-primary' : 'menu-btn';
    btn.type = 'button';
    btn.dataset.action = action;
    btn.textContent = label;
    return btn;
  };

  const newBtn = mkButton('new', 'Nueva partida', true);
  const continueBtn = mkButton('continue', 'Continuar');
  const loadBtn = mkButton('load', 'Cargar partida');
  const creditsBtn = mkButton('credits', 'Créditos');

  actions.appendChild(newBtn);
  actions.appendChild(continueBtn);
  actions.appendChild(loadBtn);
  actions.appendChild(creditsBtn);

  const hint = document.createElement('p');
  hint.className = 'menu-hint';

  panel.appendChild(eyebrow);
  panel.appendChild(title);
  panel.appendChild(subtitle);
  panel.appendChild(actions);
  panel.appendChild(hint);
  section.appendChild(vignette);
  section.appendChild(panel);
  return section;
}

/** Fresh slot list + active pointer → button availability. Called on
 *  every show, so returning from a game reflects what was saved. */
function refreshState(): void {
  if (!menu) return;
  const slots = listSlots();
  const anyOccupied = slots.some((meta) => meta !== null);
  const active = getActiveSlot();

  const continueBtn = menu.querySelector<HTMLButtonElement>('[data-action="continue"]');
  const loadBtn = menu.querySelector<HTMLButtonElement>('[data-action="load"]');
  if (continueBtn) continueBtn.disabled = active === null;
  if (loadBtn) loadBtn.disabled = !anyOccupied;

  const hint = menu.querySelector('.menu-hint');
  if (hint) {
    const activeName = active !== null ? getSlotName(active) : null;
    hint.textContent = activeName
      ? `Última partida: '${activeName}'`
      : 'Sin partida activa';
  }
}

function promptNameAndStart(slot: number): void {
  promptPlateName({
    onConfirm: (name) => {
      if (!handlers) return;
      setActiveSlot(slot);
      hideMainMenu();
      handlers.onStartGame(slot, 'new', name);
    },
    // A cancelled name prompt returns to the menu (D2 "Cancel
    // returns to the menu").
    onCancel: () => {},
  });
}

function openNewGameFlow(): void {
  openSlotPicker('new', {
    onPickEmpty: (slot) => promptNameAndStart(slot),
    onConfirmOverwrite: (slot) => promptNameAndStart(slot),
    onConfirmLoad: () => {},
    onCancel: () => {},
  });
}

function openLoadFlow(): void {
  openSlotPicker('load', {
    onPickEmpty: () => {},
    onConfirmOverwrite: () => {},
    onConfirmLoad: (slot) => {
      if (!handlers) return;
      setActiveSlot(slot);
      hideMainMenu();
      handlers.onStartGame(slot, 'load');
    },
    onCancel: () => {},
  });
}

function showCredits(): void {
  document.getElementById('menu-credits')?.remove();
  const overlay = document.createElement('div');
  overlay.className = 'menu-modal';
  overlay.id = 'menu-credits';

  const box = document.createElement('div');
  box.className = 'menu-modal-box';

  const title = document.createElement('h2');
  title.className = 'menu-modal-title';
  title.textContent = 'Créditos';

  const body = document.createElement('p');
  body.className = 'menu-modal-note';
  body.textContent =
    'Microcosm — simulación de un plato Petri. '
    + 'Diseño y código: equipo Microcosm. '
    + 'Construido con Vite y TypeScript, sin dependencias de ejecución.';

  const actions = document.createElement('div');
  actions.className = 'menu-modal-actions';
  const close = document.createElement('button');
  close.className = 'menu-btn';
  close.type = 'button';
  close.dataset.action = 'close';
  close.textContent = 'Cerrar';
  const dismiss = (): void => overlay.remove();
  close.addEventListener('click', dismiss);
  overlay.addEventListener('click', (ev) => {
    if (ev.target === overlay) dismiss();
  });
  actions.appendChild(close);

  box.appendChild(title);
  box.appendChild(body);
  box.appendChild(actions);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  close.focus();
}

export function isMainMenuOpen(): boolean {
  return menu !== null;
}

/** Show the main menu (idempotent). Re-renders slot availability. */
export function showMainMenu(next: MainMenuHandlers): void {
  handlers = next;
  if (!menu) {
    menu = buildMenu();
    document.body.appendChild(menu);
    menu.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement;
      const btn = target.closest<HTMLButtonElement>('button[data-action]');
      if (!btn || btn.disabled) return;
      switch (btn.dataset.action) {
        case 'new':
          openNewGameFlow();
          break;
        case 'continue': {
          const active = getActiveSlot();
          if (active === null || !handlers) return;
          hideMainMenu();
          handlers.onStartGame(active, 'load');
          break;
        }
        case 'load':
          openLoadFlow();
          break;
        case 'credits':
          showCredits();
          break;
        default:
          break;
      }
    });
  }
  document.body.classList.add('menu-open');
  refreshState();
}

/** Hide the menu screen. The game route takes over the viewport. */
export function hideMainMenu(): void {
  document.getElementById('menu-credits')?.remove();
  menu?.remove();
  menu = null;
  document.body.classList.remove('menu-open');
}
