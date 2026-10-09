import type { ModalRenderer } from '../modal';

export const renderCreatureDossier: ModalRenderer = (
  container,
  state,
  params,
) => {
  container.innerHTML = '';
  const id = params?.entityId;
  if (typeof id !== 'number') {
    container.textContent = 'Sin criatura seleccionada.';
    return;
  }
  const e = state.entities.find((x) => x.id === id);
  if (!e) {
    container.textContent = 'Criatura no encontrada.';
    return;
  }
  const faction = state.factions.find((f) => f.id === e.faction);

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

  add('Facción', faction ? faction.name : 'desconocida');
  add('HP', `${Math.floor(e.hp)} / ${Math.floor(e.maxHp)}`);
  add('Hambre', Math.floor(e.hunger).toString());
  add('Edad', Math.floor(e.age).toString());
  add('Estado', e.state);
  add('Cargando', e.carriedFood.toFixed(1));

  container.appendChild(dl);
};
