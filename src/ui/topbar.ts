/** Speed controls state (P066). The resource figures are rendered by
 *  src/ui/hud/hud.ts; this module only reflects the active speed on the
 *  top-right toolbar. */

export function setActiveSpeed(speed: number): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>(
    '#hud-speeds .hud-speed-btn[data-speed]',
  );
  buttons.forEach((button) => {
    const value = Number(button.dataset.speed);
    const active = value === speed;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  const play = document.querySelector<HTMLButtonElement>(
    '#hud-speeds [data-action="play"]',
  );
  if (play) {
    const active = speed !== 0;
    play.classList.toggle('is-active', active);
    play.setAttribute('aria-pressed', String(active));
  }

  const pause = document.querySelector<HTMLButtonElement>(
    '#hud-speeds [data-action="pause"]',
  );
  if (pause) {
    const active = speed === 0;
    pause.classList.toggle('is-active', active);
    pause.setAttribute('aria-pressed', String(active));
  }
}
