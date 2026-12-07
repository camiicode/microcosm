// @vitest-environment jsdom
//
// P064 — menu flows. No visual assertions: the tests drive the real
// DOM the player clicks (buttons, slot rows, confirm steps, name
// prompt) and check which start call the menu reports.

import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { showMainMenu, hideMainMenu, isMainMenuOpen, type MainMenuHandlers } from '../main-menu';
import { closeSlotPicker, isSlotPickerOpen } from '../slot-picker';
import { closePlateNamePrompt, resolvePlateName } from '../plate-name';
import {
  getActiveSlot,
  getSlotName,
  listSlots,
  setActiveSlot,
  writeSlot,
} from '../../../core/save';

function menuButton(action: string): HTMLButtonElement {
  const el = document.querySelector<HTMLButtonElement>(`#main-menu button[data-action="${action}"]`);
  if (!el) throw new Error(`menu button not found: ${action}`);
  return el;
}

function slotRow(slot: number): HTMLButtonElement {
  const el = document.querySelector<HTMLButtonElement>(`#slot-picker .slot-row[data-slot="${slot}"]`);
  if (!el) throw new Error(`slot row not found: ${slot}`);
  return el;
}

function confirmButton(): HTMLButtonElement {
  const el = document.querySelector<HTMLButtonElement>('#slot-picker .slot-confirm button[data-action="confirm"]');
  if (!el) throw new Error('slot confirm button not found');
  return el;
}

function confirmCancelButton(): HTMLButtonElement {
  const el = document.querySelector<HTMLButtonElement>('#slot-picker .slot-confirm button[data-action="cancel"]');
  if (!el) throw new Error('slot confirm cancel not found');
  return el;
}

function confirmText(): string {
  const el = document.querySelector('#slot-picker .slot-confirm-text');
  return el?.textContent ?? '';
}

function nameInput(): HTMLInputElement {
  const el = document.querySelector<HTMLInputElement>('#plate-name-modal input');
  if (!el) throw new Error('name input not found');
  return el;
}

function nameConfirm(): HTMLButtonElement {
  const el = document.querySelector<HTMLButtonElement>('#plate-name-modal button[data-action="confirm"]');
  if (!el) throw new Error('name confirm not found');
  return el;
}

function seedSlot(slot: number, name: string, year: number, population: number): void {
  writeSlot(slot, null, { name, year, population });
}

let onStartGame: ReturnType<typeof vi.fn>;
let handlers: MainMenuHandlers;

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
  document.body.className = '';
  closeSlotPicker();
  closePlateNamePrompt();
  hideMainMenu();

  onStartGame = vi.fn();
  handlers = { onStartGame: onStartGame as unknown as MainMenuHandlers['onStartGame'] };
});

afterEach(() => {
  closeSlotPicker();
  closePlateNamePrompt();
  hideMainMenu();
  vi.restoreAllMocks();
});

describe('main menu boot state', () => {
  it('disables Continuar and Cargar on a fresh profile', () => {
    showMainMenu(handlers);

    expect(isMainMenuOpen()).toBe(true);
    expect(document.body.classList.contains('menu-open')).toBe(true);
    expect(menuButton('new').disabled).toBe(false);
    expect(menuButton('continue').disabled).toBe(true);
    expect(menuButton('load').disabled).toBe(true);
    expect(document.querySelector('.menu-hint')?.textContent).toBe('Sin partida activa');
  });

  it('enables Cargar but not Continuar when slots exist without an active slot', () => {
    seedSlot(0, 'Placa 1', 5, 10);
    showMainMenu(handlers);

    expect(menuButton('continue').disabled).toBe(true);
    expect(menuButton('load').disabled).toBe(false);
  });

  it('enables Continuar and shows the active plate name', () => {
    seedSlot(1, 'Norte', 5, 10);
    setActiveSlot(1);
    showMainMenu(handlers);

    expect(menuButton('continue').disabled).toBe(false);
    expect(document.querySelector('.menu-hint')?.textContent).toBe("Última partida: 'Norte'");
  });

  it('opens a credits dialog and closes it', () => {
    showMainMenu(handlers);
    menuButton('credits').click();

    const credits = document.getElementById('menu-credits');
    expect(credits).not.toBeNull();
    credits?.querySelector<HTMLButtonElement>('[data-action="close"]')?.click();
    expect(document.getElementById('menu-credits')).toBeNull();
  });
});

describe('new game with a free slot', () => {
  it('lists all five slots as empty and goes to the name prompt', () => {
    showMainMenu(handlers);
    menuButton('new').click();

    expect(isSlotPickerOpen()).toBe(true);
    expect(listSlots().every((meta) => meta === null)).toBe(true);
    for (let slot = 0; slot < 5; slot++) {
      expect(slotRow(slot).dataset.occupied).toBe('false');
      expect(slotRow(slot).querySelector('.slot-badge')?.textContent).toBe('vacío');
      expect(slotRow(slot).disabled).toBe(false);
    }

    slotRow(0).click();
    expect(isSlotPickerOpen()).toBe(false);
    expect(document.getElementById('plate-name-modal')).not.toBeNull();
    expect(onStartGame).not.toHaveBeenCalled();
  });

  it('rejects an empty name and starts once a valid one is typed', () => {
    showMainMenu(handlers);
    menuButton('new').click();
    slotRow(3).click();

    nameConfirm().click();
    expect(document.querySelector('#plate-name-modal .menu-error')?.textContent)
      .toBe('El nombre no puede estar vacío.');
    expect(onStartGame).not.toHaveBeenCalled();
    expect(document.getElementById('plate-name-modal')).not.toBeNull();

    nameInput().value = '   Colonia Azul   ';
    nameConfirm().click();

    expect(onStartGame).toHaveBeenCalledTimes(1);
    expect(onStartGame).toHaveBeenCalledWith(3, 'new', 'Colonia Azul');
    expect(document.getElementById('plate-name-modal')).toBeNull();
    expect(isMainMenuOpen()).toBe(false);
    expect(getActiveSlot()).toBe(3);
  });

  it('returns to the menu when the name prompt is cancelled', () => {
    showMainMenu(handlers);
    menuButton('new').click();
    slotRow(0).click();
    document.querySelector<HTMLButtonElement>('#plate-name-modal button[data-action="cancel"]')?.click();

    expect(document.getElementById('plate-name-modal')).toBeNull();
    expect(isMainMenuOpen()).toBe(true);
    expect(onStartGame).not.toHaveBeenCalled();
  });
});

describe('new game with every slot occupied', () => {
  beforeEach(() => {
    for (let slot = 0; slot < 5; slot++) {
      seedSlot(slot, `Placa ${slot + 1}`, 7 + slot, 42 + slot);
    }
  });

  it('marks every slot ocupado and asks before overwriting', () => {
    showMainMenu(handlers);
    menuButton('new').click();

    for (let slot = 0; slot < 5; slot++) {
      expect(slotRow(slot).dataset.occupied).toBe('true');
      expect(slotRow(slot).querySelector('.slot-badge')?.textContent).toBe('ocupado');
    }

    slotRow(2).click();
    expect(confirmText()).toBe("Sobrescribir 'Placa 3' (Año 9, 44 población)?");
    expect(isSlotPickerOpen()).toBe(true);
    expect(onStartGame).not.toHaveBeenCalled();
  });

  it('cancelling the overwrite confirm returns to the menu', () => {
    showMainMenu(handlers);
    menuButton('new').click();
    slotRow(1).click();
    confirmCancelButton().click();

    expect(isSlotPickerOpen()).toBe(false);
    expect(isMainMenuOpen()).toBe(true);
    expect(document.getElementById('plate-name-modal')).toBeNull();
    expect(onStartGame).not.toHaveBeenCalled();
    // The slot was not touched.
    expect(listSlots()[1]?.name).toBe('Placa 2');
  });

  it('overwrites the stored plate name with the name just typed (P064-fix)', () => {
    // The menu reports the chosen slot and name; startGame() writes the
    // slot. Mirror that one step here (same name resolution) so a
    // second overwrite must replace the name again instead of keeping
    // the name the slot already had.
    const startTyped = (slot: number, mode: 'new' | 'load', typed?: string): void => {
      const name = resolvePlateName(mode, typed, getSlotName(slot), slot);
      setActiveSlot(slot);
      writeSlot(slot, null, { name, year: 4, population: 9 });
    };
    handlers = { onStartGame: startTyped as unknown as MainMenuHandlers['onStartGame'] };

    seedSlot(0, 'Alfa', 3, 8);

    // First overwrite: "Beta" replaces "Alfa".
    showMainMenu(handlers);
    menuButton('new').click();
    slotRow(0).click();
    expect(confirmText()).toBe("Sobrescribir 'Alfa' (Año 3, 8 población)?");
    confirmButton().click();
    nameInput().value = 'Beta';
    nameConfirm().click();
    expect(listSlots()[0]?.name).toBe('Beta');

    // Second overwrite: "Gamma" replaces "Beta" (the old bug kept "Beta").
    showMainMenu(handlers);
    menuButton('new').click();
    slotRow(0).click();
    expect(confirmText()).toBe("Sobrescribir 'Beta' (Año 4, 9 población)?");
    confirmButton().click();
    nameInput().value = 'Gamma';
    nameConfirm().click();
    expect(listSlots()[0]?.name).toBe('Gamma');

    // Reopening the menu shows the latest name, not a stale one.
    showMainMenu(handlers);
    expect(document.querySelector('.menu-hint')?.textContent).toBe("Última partida: 'Gamma'");
  });

  it('confirming the overwrite goes on to the name prompt', () => {
    showMainMenu(handlers);
    menuButton('new').click();
    slotRow(4).click();
    confirmButton().click();

    expect(isSlotPickerOpen()).toBe(false);
    expect(document.getElementById('plate-name-modal')).not.toBeNull();

    nameInput().value = 'Nueva';
    nameConfirm().click();
    expect(onStartGame).toHaveBeenCalledWith(4, 'new', 'Nueva');
  });
});

describe('load game', () => {
  it('disables empty slots, confirms and loads an occupied one', () => {
    seedSlot(1, 'Sur', 33, 120);
    seedSlot(3, 'Este', 12, 30);
    showMainMenu(handlers);
    menuButton('load').click();

    expect(slotRow(0).disabled).toBe(true);
    expect(slotRow(1).disabled).toBe(false);
    expect(slotRow(2).disabled).toBe(true);
    expect(slotRow(0).dataset.occupied).toBe('false');

    slotRow(3).click();
    expect(confirmText()).toBe("Cargar 'Este'?");
    confirmButton().click();

    expect(onStartGame).toHaveBeenCalledWith(3, 'load');
    expect(getActiveSlot()).toBe(3);
    expect(isMainMenuOpen()).toBe(false);
  });

  it('cancelling the load confirm returns to the menu', () => {
    seedSlot(0, 'Uno', 1, 2);
    showMainMenu(handlers);
    menuButton('load').click();
    slotRow(0).click();
    confirmCancelButton().click();

    expect(isSlotPickerOpen()).toBe(false);
    expect(onStartGame).not.toHaveBeenCalled();
  });

  it('closes the picker with the close button', () => {
    seedSlot(0, 'Uno', 1, 2);
    showMainMenu(handlers);
    menuButton('load').click();
    document.querySelector<HTMLButtonElement>('#slot-picker button[data-action="close"]')?.click();

    expect(isSlotPickerOpen()).toBe(false);
    expect(isMainMenuOpen()).toBe(true);
    expect(onStartGame).not.toHaveBeenCalled();
  });
});

describe('continue', () => {
  it('loads the active slot with one click', () => {
    seedSlot(2, 'Centro', 20, 70);
    setActiveSlot(2);
    showMainMenu(handlers);
    menuButton('continue').click();

    expect(onStartGame).toHaveBeenCalledWith(2, 'load');
    expect(isMainMenuOpen()).toBe(false);
  });
});
