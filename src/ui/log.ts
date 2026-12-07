// P066 — HUD event log.
//
// Writes timestamped lines into #hud-log > #log. The timestamp is the
// wall-clock time since the run booted (mm:ss), not the simulation
// year, so the log reads like an observation journal. Warnings are
// yellow; everything else is the primary text colour.

import type { GameState } from '../core/state';

export type LogKind = 'info' | 'warn';

/** Kept generous because the panel scrolls; older lines fall off. */
const MAX_LOG_LINES = 60;

const BOOT_MS =
  typeof performance !== 'undefined' ? performance.now() : Date.now();

/** Emoji/pictograph at the start of a message becomes the line icon. */
const LEADING_ICON = /^(\p{Extended_Pictographic}\uFE0F?)\s*/u;

/** mm:ss since the game started. */
export function formatLogTimestamp(nowMs: number): string {
  const totalSeconds = Math.max(0, Math.floor((nowMs - BOOT_MS) / 1000));
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

/** Split an optional leading emoji from the message body. */
export function splitLogMessage(message: string): {
  icon: string;
  text: string;
} {
  const match = message.match(LEADING_ICON);
  if (match && match[1]) {
    return { icon: match[1], text: message.slice(match[0].length) };
  }
  return { icon: '•', text: message };
}

export function addLog(
  message: string,
  state: GameState,
  kind: LogKind = 'info',
): void {
  const container = document.getElementById('log');
  if (!container) {
    console.warn('[log] #log missing; dropping log line: ' + message);
    return;
  }

  const line = document.createElement('div');
  line.className = 'hud-log-line' + (kind === 'warn' ? ' hud-log-line--warn' : '');
  line.dataset.year = String(Math.floor(state.world.age));

  const time = document.createElement('span');
  time.className = 'hud-log-time';
  time.textContent = formatLogTimestamp(performance.now());

  const { icon, text } = splitLogMessage(message);
  const glyph = document.createElement('span');
  glyph.className = 'hud-log-icon';
  glyph.setAttribute('aria-hidden', 'true');
  glyph.textContent = icon;

  const body = document.createElement('span');
  body.className = 'hud-log-text';
  body.textContent = text;

  line.append(time, glyph, body);
  container.insertBefore(line, container.firstChild);

  while (container.children.length > MAX_LOG_LINES) {
    const last = container.lastChild;
    if (last) container.removeChild(last);
    else break;
  }
}
