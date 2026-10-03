import type { GameState } from './state';

export const SAVE_KEY = 'microcosm_v1';

export function saveGame(state: GameState): boolean {
  try {
    const data = {
      version: 1,
      world: state.world,
      entities: state.entities,
      factions: state.factions,
      settlements: state.settlements,
      player: state.player,
      speedIndex: state.speedIndex,
      activeTool: state.activeTool,
      settlementMinPop: state.settlementMinPop,
      researchPerCreature: state.researchPerCreature,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<GameState>;
    if (!data || !data.world || !data.entities || !data.factions) {
      return null;
    }
    return {
      world: data.world,
      entities: data.entities,
      factions: data.factions,
      settlements: data.settlements ?? [],
      player: data.player ?? { research: 0, skills: {}, unlockedTools: new Set() },
      speedIndex: data.speedIndex ?? 1,
      activeTool: data.activeTool ?? 'inspect',
      settlementMinPop: data.settlementMinPop ?? 4,
      researchPerCreature: data.researchPerCreature ?? 0.02,
      nextEntityId: data.entities.reduce(
        (max, e) => (e.id > max ? e.id : max),
        0,
      ) + 1,
      nextFactionId: data.factions.reduce(
        (max, f) => (f.id > max ? f.id : max),
        0,
      ) + 1,
    };
  } catch {
    return null;
  }
}

export function clearSave(): void {
  localStorage.removeItem(SAVE_KEY);
}
