// P067-arbol — bottom tier cards of the skill tree.
//
// The cards mirror the P059 tiers: level pips, effect line and the cost of
// the next level. All data and purchase callbacks are provided by
// skill-tree.ts, so this module never touches game state itself.

export interface TierCardView {
  id: string;
  icon: string;
  name: string;
  effect: string;
  /** Purchased level, 0..maxLevel. */
  level: number;
  maxLevel: number;
  /** Cost of the next level, or undefined when maxed. */
  cost?: number;
  onBuy?: () => void;
}

export function renderTierCards(
  container: HTMLElement,
  cards: readonly TierCardView[],
): void {
  container.replaceChildren();

  for (const card of cards) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'st-tier';
    element.dataset.tier = card.id;
    const maxed = card.level >= card.maxLevel;
    const affordable = card.cost !== undefined;
    element.disabled = maxed || !affordable;
    if (maxed) element.classList.add('is-maxed');

    const head = document.createElement('div');
    head.className = 'st-tier-head';

    const icon = document.createElement('span');
    icon.className = 'st-tier-icon';
    icon.textContent = card.icon;
    head.appendChild(icon);

    const name = document.createElement('span');
    name.className = 'st-tier-name';
    name.textContent = card.name;
    head.appendChild(name);

    const level = document.createElement('span');
    level.className = 'st-tier-level';
    level.textContent = `Lvl ${card.level}/${card.maxLevel}`;
    head.appendChild(level);
    element.appendChild(head);

    const pips = document.createElement('div');
    pips.className = 'st-pips';
    for (let index = 0; index < card.maxLevel; index += 1) {
      const pip = document.createElement('span');
      pip.className = 'st-pip';
      if (index < card.level) pip.classList.add('is-on');
      pips.appendChild(pip);
    }
    element.appendChild(pips);

    const effect = document.createElement('span');
    effect.className = 'st-tier-effect';
    effect.textContent = card.effect;
    element.appendChild(effect);

    if (!maxed && card.cost !== undefined) {
      const cost = document.createElement('span');
      cost.className = 'st-tier-cost';
      cost.textContent = `${card.cost} ADN`;
      element.appendChild(cost);
    }

    if (!maxed && card.onBuy) {
      element.addEventListener('click', () => card.onBuy?.());
    }

    container.appendChild(element);
  }
}
