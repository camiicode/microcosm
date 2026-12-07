// P065 — pause overlay.
//
// A full-screen, non-interactive overlay: the large pause glyph and
// one line in the Scientist's voice (GDD §5.2). Pointer events pass
// through so the speed buttons stay reachable to resume.

const OVERLAY_ID = 'pause-overlay';

const LINES: readonly string[] = [
  'El plato no respira mientras lo miro. Fuera, el tiempo tampoco.',
  'Detener la simulación no detiene la consecuencia.',
  'Una placa en reposo sigue siendo un universo; sólo deja de contarme.',
];

let overlay: HTMLElement | null = null;
let lineIndex = 0;

export function isPauseOverlayOpen(): boolean {
  return overlay !== null;
}

/** Show the overlay, cycling through the Scientist's lines on each
 *  pause. Repeating the same line while already open is a no-op. */
export function showPauseOverlay(line?: string): void {
  if (overlay) return;
  const root = document.createElement('div');
  root.className = 'pause-overlay';
  root.id = OVERLAY_ID;

  const glyph = document.createElement('div');
  glyph.className = 'pause-glyph';
  glyph.textContent = '❚❚';

  const text = document.createElement('p');
  text.className = 'pause-line';
  text.textContent = line ?? LINES[lineIndex % LINES.length] ?? LINES[0] ?? '';
  lineIndex++;

  root.appendChild(glyph);
  root.appendChild(text);
  document.body.appendChild(root);
  overlay = root;
}

export function hidePauseOverlay(): void {
  overlay?.remove();
  overlay = null;
}
