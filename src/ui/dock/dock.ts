// P066 — left vertical tool dock.
//
// Six square chamfered buttons. Only the DNA tree already exists as a
// real screen (P049); the rest open a shared "coming soon" modal so the
// buttons are never dead. The log button reveals the live log panel.

import { openModal, registerModal } from '../modal';

interface DockEntry {
  id: string;
  /** Tooltip and accessible name. */
  label: string;
  /** Icon as a static inline SVG (24x24, stroke/fill inherited). */
  icon: string;
  modal: string;
}

const ENTRIES: readonly DockEntry[] = [
  {
    id: 'dna',
    label: 'Árbol de ADN',
    modal: 'dna',
    icon: `
      <path d="M8 3c0 4 8 4 8 8s-8 4-8 8" />
      <path d="M16 3c0 4-8 4-8 8s8 4 8 8" />
      <path d="M9.2 6.2h5.6M9.2 17.8h5.6M10.4 10.2h3.2M10.4 13.8h3.2" />`,
  },
  {
    id: 'chronicles',
    label: 'Crónicas',
    modal: 'hud-chronicles',
    icon: `
      <path d="M6 3h9a3 3 0 0 1 3 3v15H8a2 2 0 0 1-2-2z" />
      <path d="M9 7h6M9 11h6M9 15h4" />`,
  },
  {
    id: 'codex',
    label: 'Vestiario / Codex',
    modal: 'hud-codex',
    icon: `
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z" />
      <path d="M4 5.5v13" />
      <path d="M9 8h7M9 12h5" />`,
  },
  {
    id: 'market',
    label: 'Mercado negro',
    modal: 'hud-market',
    icon: `
      <path d="M3 12l9-9h6l3 3v6l-9 9z" />
      <circle cx="15.5" cy="8.5" r="1.4" />`,
  },
  {
    id: 'lab',
    label: 'Laboratorio',
    modal: 'hud-lab',
    icon: `
      <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3" />
      <path d="M7.5 15h9" />`,
  },
  {
    id: 'logs',
    label: 'Registro',
    modal: 'hud-logs',
    icon: `
      <path d="M4 6h16M4 12h16M4 18h10" />
      <circle cx="19" cy="18" r="1.2" />`,
  },
];

const PLACEHOLDER_COPY: Record<string, string> = {
  'hud-chronicles':
    'Las crónicas del plato se escriben al final de cada era. Todavía no hay ninguna cerrada.',
  'hud-codex':
    'El codex reunirá las especies y estructuras descubiertas en este plato.',
  'hud-market':
    'El mercado negro abrirá cuando el comercio entre facciones exista.',
  'hud-lab':
    'El laboratorio reunirá los experimentos activos sobre el plato.',
  'hud-logs':
    'El registro completo estará disponible aquí; las últimas entradas ya se muestran abajo a la izquierda.',
};

function registerPlaceholders(): void {
  for (const [id, copy] of Object.entries(PLACEHOLDER_COPY)) {
    registerModal(id, {
      title: 'Próximamente',
      render: (container) => {
        const paragraph = document.createElement('p');
        paragraph.className = 'hud-placeholder';
        paragraph.textContent = copy;
        container.replaceChildren(paragraph);
      },
    });
  }
}

function createDockButton(entry: DockEntry): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hud-dock-btn';
  button.dataset.tooltip = entry.label;
  button.setAttribute('aria-label', entry.label);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'hud-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = entry.icon;
  button.appendChild(svg);
  return button;
}

/** Build the dock and wire it to the modal registry. Call once, after
 *  initModalSystem. */
export function initDock(): void {
  const dock = document.getElementById('hud-dock');
  if (!dock) return;
  registerPlaceholders();

  for (const entry of ENTRIES) {
    const button = createDockButton(entry);
    button.dataset.dockId = entry.id;
    button.addEventListener('click', () => openModal(entry.modal));
    dock.appendChild(button);
  }
}
