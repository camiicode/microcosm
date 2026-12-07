// P067-arbol — research progress donut.
//
// Pure percentage math plus a small SVG donut. "Next Reward" is a
// placeholder line: no reward exists in the game yet, so it never changes
// any state.

const SVG_NS = 'http://www.w3.org/2000/svg';
const RADIUS = 34;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Purchased / purchasable, rounded to an integer. An empty era is 0 %. */
export function researchPercent(purchased: number, total: number): number {
  if (!Number.isFinite(purchased) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const ratio = Math.min(1, Math.max(0, purchased / total));
  return Math.round(ratio * 100);
}

export function renderResearchProgress(
  container: HTMLElement,
  percent: number,
): void {
  container.replaceChildren();

  const title = document.createElement('span');
  title.className = 'st-progress-title';
  title.textContent = 'Research Progress';
  container.appendChild(title);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'st-donut');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Progreso de investigación: ${percent} %`);

  const track = document.createElementNS(SVG_NS, 'circle');
  track.setAttribute('class', 'st-donut-track');
  track.setAttribute('cx', '50');
  track.setAttribute('cy', '50');
  track.setAttribute('r', String(RADIUS));
  svg.appendChild(track);

  const value = document.createElementNS(SVG_NS, 'circle');
  value.setAttribute('class', 'st-donut-value');
  value.setAttribute('cx', '50');
  value.setAttribute('cy', '50');
  value.setAttribute('r', String(RADIUS));
  value.setAttribute(
    'stroke-dasharray',
    `${((percent / 100) * CIRCUMFERENCE).toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}`,
  );
  value.setAttribute('transform', 'rotate(-90 50 50)');
  svg.appendChild(value);

  const label = document.createElementNS(SVG_NS, 'text');
  label.setAttribute('class', 'st-donut-label');
  label.setAttribute('x', '50');
  label.setAttribute('y', '50');
  label.setAttribute('text-anchor', 'middle');
  label.setAttribute('dominant-baseline', 'central');
  label.textContent = `${percent}%`;
  svg.appendChild(label);

  container.appendChild(svg);

  const reward = document.createElement('span');
  reward.className = 'st-reward';
  reward.textContent = 'Siguiente recompensa: 🏆 +50 ADN';
  container.appendChild(reward);
}
