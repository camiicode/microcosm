import type { GameState } from '../core/state';

export function updateTopbar(state: GameState): void {
  const el = (id: string): HTMLElement => document.getElementById(id)!;
  el('pop').textContent = String(state.entities.length);
  el('faction-count').textContent = String(
    state.factions.filter((f) => !f.extinct).length,
  );
  el('settlement-count').textContent = String(state.settlements.length);
  el('research').textContent = String(Math.floor(state.player.research));
  el('world-age').textContent = String(Math.floor(state.world.age));
}
