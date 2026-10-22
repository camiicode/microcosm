import type { GameState } from '../core/state';

const MAX_LOG_LINES = 10;

export function addLog(message: string, state: GameState): void {
  const container = document.getElementById('log');
  if (!container) {
    console.warn('[log] #log missing; dropping log line: ' + message);
    return;
  }
  const line = document.createElement('div');
  line.textContent = `[${Math.floor(state.world.age)}] ${message}`;
  container.insertBefore(line, container.firstChild);
  // Cap total lines.
  while (container.children.length > MAX_LOG_LINES) {
    const last = container.lastChild;
    if (last) container.removeChild(last);
    else break;
  }
}
