import type { GameState } from '../core/state';

export function addLog(message: string, state: GameState): void {
  const container = document.getElementById('log')!;
  const line = document.createElement('div');
  line.textContent = `[${Math.floor(state.world.age)}] ${message}`;
  container.insertBefore(line, container.firstChild);
  while (container.children.length > 12) {
    container.removeChild(container.lastChild!);
  }
}
