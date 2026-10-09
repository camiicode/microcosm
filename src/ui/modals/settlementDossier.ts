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

  // createdAt is set to world.age in src/sim/settlement.ts. world.age
  // is the simulation year accumulated by the loop, not a separate
  // scaled value, so the difference is already in sim years and is
  // consistent with the 'Fundado en año' line above.
  const age = state.world.age - s.createdAt;
  add('Edad (años sim)', String(Math.floor(age)));

  const neighboringFactions = new Set<number>();
  for (const other of state.settlements) {
    if (other.faction === s.faction) continue;
    if (Math.hypot(other.x - s.x, other.y - s.y) <= 40) {
      neighboringFactions.add(other.faction);
    }
  }
  const neighborNames = Array.from(neighboringFactions)
    .map((fid) => {
      const f = state.factions.find((ff) => ff.id === fid);
      return f ? f.name : 'sección #' + fid;
    })
    .join(', ');
  add('Facciones vecinas', neighboringFactions.size > 0 ? neighborNames : '—');

  let factionPop = 0;
  for (const e of state.entities) {
    if (e.faction === s.faction && e.hp > 0) factionPop++;
  }
  add('Pop total de la facción', String(factionPop));

  container.appendChild(dl);
};
