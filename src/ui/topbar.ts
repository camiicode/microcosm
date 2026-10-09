import type { GameState } from '../core/state';

/** Cache of the last rendered values, so we only touch the DOM
 *  when a number actually changed. */
const last: Record<string, string> = {};

function setIfChanged(id: string, value: string): void {
  if (last[id] === value) return;
  last[id] = value;
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

export function updateTopbar(state: GameState, year: number): void {
  setIfChanged('stat-year', String(Math.floor(year)));
  setIfChanged('stat-pop', String(state.entities.length));
  setIfChanged('stat-food', String(totalFood(state).toFixed(0)));
  setIfChanged('stat-rp', String(Math.floor(state.player.research)));
  setIfChanged('stat-adn', String(Math.floor(state.player.research)));
  setIfChanged('stat-seed', String(state.world.seed));
}

export function setActiveSpeed(speed: number): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>('#topbar .speed-btn');
  buttons.forEach((b) => {
    const value = Number(b.dataset.speed);
    b.classList.toggle('active', value === speed);
  });
}

function totalFood(state: GameState): number {
  let sum = 0;
  for (const t of state.world.tiles) {
    if (t && t.t !== 'WATER') sum += t.food;
  }
  return sum;
}
