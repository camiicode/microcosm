import type { ModalRenderer } from '../modal';

/** Placeholder DNA tree modal. Three branch columns, all
 *  empty for now. Real content comes in a later prompt. */
export const renderDnaTree: ModalRenderer = (container) => {
  container.innerHTML = '';

  const intro = document.createElement('p');
  intro.className = 'modal-intro';
  intro.textContent =
    'Investiga habilidades y viértelas en la placa de Petri.';
  container.appendChild(intro);

  const branches = document.createElement('div');
  branches.className = 'dna-branches';

  const branchDefs = [
    { id: 'factions', title: 'Facciones', note: 'Habilidades que las facciones pueden adquirir.' },
    { id: 'environment', title: 'Entorno', note: 'Efectos sobre el mundo físico.' },
    { id: 'scientist', title: 'Científico', note: 'Mejoras permanentes del jugador.' },
  ];

  for (const def of branchDefs) {
    const col = document.createElement('div');
    col.className = 'dna-branch';
    col.dataset.branch = def.id;

    const h = document.createElement('h3');
    h.className = 'dna-branch-title';
    h.textContent = def.title;
    col.appendChild(h);

    const note = document.createElement('p');
    note.className = 'dna-branch-note';
    note.textContent = def.note;
    col.appendChild(note);

    const placeholder = document.createElement('div');
    placeholder.className = 'dna-branch-placeholder';
    placeholder.textContent = 'Próximamente';
    col.appendChild(placeholder);

    branches.appendChild(col);
  }

  container.appendChild(branches);
};
