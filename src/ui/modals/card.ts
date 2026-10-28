import type { ModalRenderer } from '../modal';
import type { Card } from '../../cards/definitions';

export const renderCardChoice: ModalRenderer = (
  container,
  _state,
  params,
) => {
  container.innerHTML = '';

  const cards = params?.cards;
  if (!Array.isArray(cards) || cards.length === 0) {
    container.textContent = 'Sin cartas disponibles.';
    return;
  }

  const intro = document.createElement('p');
  intro.className = 'modal-intro';
  intro.textContent = 'Elige una carta. Las otras dos se descartarán.';
  container.appendChild(intro);

  const grid = document.createElement('div');
  grid.className = 'card-grid';

  for (const card of cards as Card[]) {
    const box = document.createElement('div');
    box.className = 'card-box';

    const title = document.createElement('h3');
    title.className = 'card-title';
    title.textContent = card.title;
    box.appendChild(title);

    const body = document.createElement('p');
    body.className = 'card-body';
    body.textContent = card.body;
    box.appendChild(body);

    const opts = document.createElement('div');
    opts.className = 'card-options';

    for (let i = 0; i < card.options.length; i++) {
      const opt = card.options[i];
      if (!opt) continue;
      const btn = document.createElement('button');
      btn.className = 'card-option-btn';
      btn.type = 'button';
      btn.dataset.cardId = card.id;
      btn.dataset.optionIndex = String(i);
      const lbl = document.createElement('span');
      lbl.className = 'card-option-label';
      lbl.textContent = opt.label;
      const eff = document.createElement('span');
      eff.className = 'card-option-effect';
      eff.textContent = opt.description;
      btn.appendChild(lbl);
      btn.appendChild(eff);
      opts.appendChild(btn);
    }

    box.appendChild(opts);
    grid.appendChild(box);
  }

  container.appendChild(grid);
};
