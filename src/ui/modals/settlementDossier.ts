import type { ModalRenderer } from '../modal';

export const renderSettlementDossier: ModalRenderer = (
  container,
  state,
  params,
) => {
  container.innerHTML = '';
  const id = params?.settlementId;
  if (typeof id !== 'number') {
    container.textContent = 'Sin asentamiento seleccionado.';
    return;
  }
  const s = state.settlements.find((x) => x.id === id);
  if (!s) {
    container.textContent = 'Asentamiento no encontrado.';
    return;
  }
  const faction = state.factions.find((f) => f.id === s.faction);

  const dl = document.createElement('dl');
  dl.className = 'dossier-list';
  const add = (label: string, value: string): void => {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    dl.appendChild(dt);
    dl.appendChild(dd);
  };

  add('Tipo', s.kind);
  add('Facción', faction ? faction.name : 'desconocida');
  add('Posición', `${Math.floor(s.x)}, ${Math.floor(s.y)}`);
  add('Población local', String(s.pop));
  add('Comida almacenada', s.storedFood.toFixed(1));
  add('Fundado en año', String(Math.floor(s.createdAt)));

  container.appendChild(dl);
};
