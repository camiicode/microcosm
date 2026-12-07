// P067-arbol — visual skill tree.
//
// Replaces the old flat table modal (dnaTree.ts) with the graph from
// docs/design/skill-tree-target.png: hexagonal nodes, cyan elbow edges,
// tier cards and a research-progress donut.
//
// Scope guard: this file reads and writes ONLY the existing player skill
// fields (P057-g1, P059). Costs, effects and purchase rules are the same
// constants the old modal used; the save shape is untouched.

import type { GameState } from '../../core/state';
import { saveGame } from '../../core/save';
import { closeModal } from '../modal';
import {
  HOUSE_TIER_COSTS,
  MITOSIS_COST_1,
  MITOSIS_COST_2,
  MITOSIS_COST_3,
  SCOUT_TIER_COSTS,
  SKILL_COST_MILL,
  SKILL_COST_SCOUT,
} from '../../core/config';
import { renderTierCards, type TierCardView } from './tier-cards';
import { renderResearchProgress, researchPercent } from './research-progress';

// --- graph geometry ---------------------------------------------

export const NODE_W = 200;
export const NODE_H = 86;
export const COL_W = 220;
export const ROW_H = 132;
export const PAD = 18;

export type SkillKind = 'boolean' | 'house' | 'mitosis' | 'scout';
export type NodeState = 'locked' | 'available' | 'purchased' | 'future';
export type TierBranch = 'vessel' | 'mitosis' | 'flagella';

export interface SkillNodeDef {
  id: string;
  name: string;
  icon: string;
  cost: number;
  /** Prerequisite node ids. */
  requires: string[];
  /** Visual column, left to right. */
  column: number;
  kind: SkillKind;
  /** Tier level for the tiered branches (1..3). */
  tier?: number;
  /** Player field for boolean skills. */
  key?: 'mill' | 'scout';
  /** One-line effect, shown in the tooltip and the tier cards. */
  effect: string;
}

export interface TreeEdgeDef {
  from: string;
  to: string;
}

export interface LayoutNode {
  id: string;
  x: number;
  y: number;
  column: number;
  depth: number;
}

export interface LayoutEdge {
  from: string;
  to: string;
  path: string;
}

export interface TreeLayout {
  era: number;
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  width: number;
  height: number;
}

/** Pure layout: columns come from the node definition, depth from the
 *  prerequisite chain (longest path). Deterministic for the same input,
 *  and independent of the DOM. */
export function layoutTree(
  nodes: readonly SkillNodeDef[],
  edges: readonly TreeEdgeDef[],
  era: number,
): TreeLayout {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const depths = new Map<string, number>();
  const visiting = new Set<string>();

  const depthOf = (id: string): number => {
    const cached = depths.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 0; // cycle guard: treat as root
    visiting.add(id);
    const node = byId.get(id);
    let depth = 0;
    for (const requirement of node?.requires ?? []) {
      if (!byId.has(requirement)) continue;
      depth = Math.max(depth, depthOf(requirement) + 1);
    }
    visiting.delete(id);
    depths.set(id, depth);
    return depth;
  };

  const laidOut: LayoutNode[] = nodes.map((node) => {
    const depth = depthOf(node.id);
    return {
      id: node.id,
      x: PAD + node.column * COL_W,
      y: PAD + depth * ROW_H,
      column: node.column,
      depth,
    };
  });

  const positions = new Map(laidOut.map((node) => [node.id, node]));
  const laidOutEdges: LayoutEdge[] = [];
  for (const edge of edges) {
    const parent = positions.get(edge.from);
    const child = positions.get(edge.to);
    if (!parent || !child) continue;
    const sx = parent.x + NODE_W / 2;
    const sy = parent.y + NODE_H;
    const cx = child.x + NODE_W / 2;
    const cy = child.y;
    const mid = sy + (cy - sy) / 2;
    laidOutEdges.push({
      from: edge.from,
      to: edge.to,
      path: `M ${sx} ${sy} V ${mid} H ${cx} V ${cy}`,
    });
  }

  const maxColumn = nodes.reduce((max, node) => Math.max(max, node.column), 0);
  const maxDepth = laidOut.reduce((max, node) => Math.max(max, node.depth), 0);
  return {
    era,
    nodes: laidOut,
    edges: laidOutEdges,
    width: PAD * 2 + maxColumn * COL_W + NODE_W,
    height: PAD * 2 + maxDepth * ROW_H + NODE_H,
  };
}

// --- era content (current game skills only) ---------------------

export interface EraDef {
  id: number;
  label: string;
  subtitle: string;
  locked: boolean;
}

export const ERAS: readonly EraDef[] = [
  { id: 1, label: 'Era I', subtitle: 'Prehistoria', locked: false },
  { id: 2, label: 'Era II', subtitle: 'Próximamente', locked: true },
  { id: 3, label: 'Era III', subtitle: 'Próximamente', locked: true },
];

const ERA_I_NODES: readonly SkillNodeDef[] = [
  {
    id: 'mill',
    name: 'Molino',
    icon: '💧',
    cost: SKILL_COST_MILL,
    requires: [],
    column: 0,
    kind: 'boolean',
    key: 'mill',
    effect: 'Los molinos se fundan de forma autónoma.',
  },
  {
    id: 'house1',
    name: 'Membrane Expansion',
    icon: '🏠',
    cost: HOUSE_TIER_COSTS[1] ?? 400,
    requires: [],
    column: 1,
    kind: 'house',
    tier: 1,
    effect: '+5 de población por casa.',
  },
  {
    id: 'house2',
    name: 'Cellular Bio-Domes',
    icon: '🏡',
    cost: HOUSE_TIER_COSTS[2] ?? 800,
    requires: ['house1'],
    column: 1,
    kind: 'house',
    tier: 2,
    effect: '+10 de población por casa.',
  },
  {
    id: 'house3',
    name: 'Eukaryotic Citadels',
    icon: '🏰',
    cost: HOUSE_TIER_COSTS[3] ?? 1500,
    requires: ['house2'],
    column: 1,
    kind: 'house',
    tier: 3,
    effect: '+20 de población por casa.',
  },
  {
    id: 'mitosis1',
    name: 'Caldo Enriquecido',
    icon: '🧪',
    cost: MITOSIS_COST_1,
    requires: [],
    column: 2,
    kind: 'mitosis',
    tier: 1,
    effect: '+1 hijo por criatura.',
  },
  {
    id: 'mitosis2',
    name: 'Estabilidad Genética',
    icon: '🧬',
    cost: MITOSIS_COST_2,
    requires: ['mitosis1'],
    column: 2,
    kind: 'mitosis',
    tier: 2,
    effect: '+2 hijos por criatura.',
  },
  {
    id: 'mitosis3',
    name: 'Mutación Hiperclonante',
    icon: '⚡',
    cost: MITOSIS_COST_3,
    requires: ['mitosis2'],
    column: 2,
    kind: 'mitosis',
    tier: 3,
    effect: '+3 hijos por criatura.',
  },
  {
    id: 'scoutTier1',
    name: 'Chemotaxis Scanners',
    icon: '🔬',
    cost: SCOUT_TIER_COSTS[1] ?? 300,
    requires: [],
    column: 3,
    kind: 'scout',
    tier: 1,
    effect: 'Exploradores activos.',
  },
  {
    id: 'scoutTier2',
    name: 'Pheromone Trailblazing',
    icon: '🧪',
    cost: SCOUT_TIER_COSTS[2] ?? 600,
    requires: ['scoutTier1'],
    column: 3,
    kind: 'scout',
    tier: 2,
    effect: '1.5× velocidad y radio de exploración.',
  },
  {
    id: 'scoutTier3',
    name: 'Synaptic Mapping',
    icon: '🧠',
    cost: SCOUT_TIER_COSTS[3] ?? 1200,
    requires: ['scoutTier2'],
    column: 3,
    kind: 'scout',
    tier: 3,
    effect: '3 exploradores y 20 % de descuento en molinos.',
  },
  {
    id: 'scout',
    name: 'Explorador',
    icon: '🔭',
    cost: SKILL_COST_SCOUT,
    requires: [],
    column: 4,
    kind: 'boolean',
    key: 'scout',
    effect: 'La facción envía exploradores a fundar molinos.',
  },
];

const ERA_EDGES: readonly TreeEdgeDef[] = [
  { from: 'house1', to: 'house2' },
  { from: 'house2', to: 'house3' },
  { from: 'mitosis1', to: 'mitosis2' },
  { from: 'mitosis2', to: 'mitosis3' },
  { from: 'scoutTier1', to: 'scoutTier2' },
  { from: 'scoutTier2', to: 'scoutTier3' },
];

/** Nodes per era. Only Era I has content today; later eras are visible
 *  but locked, so the graph is empty for them on purpose. */
export function nodesForEra(era: number): readonly SkillNodeDef[] {
  return era === 1 ? ERA_I_NODES : [];
}

export function edgesForEra(era: number): readonly TreeEdgeDef[] {
  return era === 1 ? ERA_EDGES : [];
}

// --- state mapping ----------------------------------------------

export function isPurchased(skill: SkillNodeDef, state: GameState): boolean {
  const player = state.player.skills;
  switch (skill.kind) {
    case 'boolean':
      return skill.key === 'mill' ? player.mill : player.scout;
    case 'house':
      return player.houseTier >= (skill.tier ?? 0);
    case 'mitosis':
      return player.mitosis >= (skill.tier ?? 0);
    case 'scout':
      return player.scoutTier >= (skill.tier ?? 0);
  }
}

export function nodeState(skill: SkillNodeDef, state: GameState): NodeState {
  if (isPurchased(skill, state)) return 'purchased';
  const nodes = nodesForEra(1);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const ready = skill.requires.every((id) => {
    const requirement = byId.get(id);
    return requirement ? isPurchased(requirement, state) : true;
  });
  return ready ? 'available' : 'locked';
}

/** Purchased nodes / purchasable nodes of the current era, rounded. */
export function eraProgress(era: number, state: GameState): number {
  const nodes = nodesForEra(era);
  const purchased = nodes.filter((node) => isPurchased(node, state)).length;
  return researchPercent(purchased, nodes.length);
}

// --- purchases (same rules as P057-g1 / P059) --------------------

function persist(state: GameState): void {
  saveGame(state, {
    eraIndex: 0,
    simYear: 0,
    speedIndex: 1,
    cardDrawElapsedMs: 0,
  });
}

function buyBoolean(state: GameState, skill: SkillNodeDef): boolean {
  if (!skill.key) return false;
  if (state.player.skills[skill.key]) return false;
  if (state.player.research < skill.cost) return false;
  state.player.research -= skill.cost;
  state.player.skills[skill.key] = true;
  persist(state);
  return true;
}

function buyHouseTier(state: GameState, tier: number): boolean {
  const current = state.player.skills.houseTier;
  if (current >= tier) return false;
  if (current < tier - 1) return false;
  const cost = HOUSE_TIER_COSTS[tier];
  if (cost === undefined) return false;
  if (state.player.research < cost) return false;
  state.player.research -= cost;
  state.player.skills.houseTier = tier;
  // Keep the legacy boolean true for backwards compatibility (P059-a).
  state.player.skills.house = true;
  persist(state);
  return true;
}

function buyMitosisLevel(state: GameState, level: number): boolean {
  const current = state.player.skills.mitosis;
  if (current >= level) return false;
  if (current < level - 1) return false;
  const cost = [MITOSIS_COST_1, MITOSIS_COST_2, MITOSIS_COST_3][level - 1];
  if (cost === undefined) return false;
  if (state.player.research < cost) return false;
  state.player.research -= cost;
  state.player.skills.mitosis = level;
  persist(state);
  return true;
}

function buyScoutTier(state: GameState, tier: number): boolean {
  const current = state.player.skills.scoutTier;
  if (current >= tier) return false;
  if (current < tier - 1) return false;
  const cost = SCOUT_TIER_COSTS[tier];
  if (cost === undefined || cost <= 0) return false;
  if (state.player.research < cost) return false;
  state.player.research -= cost;
  state.player.skills.scoutTier = tier;
  persist(state);
  return true;
}

/** Applies the existing purchase rules for one node. Returns false when
 *  the node is not buyable (locked, already bought, or not enough DNA). */
export function buyNode(state: GameState, skill: SkillNodeDef): boolean {
  if (isPurchased(skill, state)) return false;
  if (nodeState(skill, state) !== 'available') return false;
  switch (skill.kind) {
    case 'boolean':
      return buyBoolean(state, skill);
    case 'house':
      return buyHouseTier(state, skill.tier ?? 1);
    case 'mitosis':
      return buyMitosisLevel(state, skill.tier ?? 1);
    case 'scout':
      return buyScoutTier(state, skill.tier ?? 1);
  }
}

/** Buys the next tier of a bottom card's branch. */
export function buyNextTier(state: GameState, branch: TierBranch): boolean {
  const nodes = nodesForEra(1).filter((node) => {
    if (branch === 'vessel') return node.kind === 'house';
    if (branch === 'mitosis') return node.kind === 'mitosis';
    return node.kind === 'scout';
  });
  const next = nodes.find((node) => !isPurchased(node, state));
  return next ? buyNode(state, next) : false;
}

// --- SVG rendering ----------------------------------------------

const SVG_NS = 'http://www.w3.org/2000/svg';

function svg<K extends keyof SVGElementTagNameMap>(
  name: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) {
    element.setAttribute(key, String(value));
  }
  return element;
}

function hexPoints(cx: number, cy: number, radius: number): string {
  const points: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 3) * i;
    points.push(
      `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`,
    );
  }
  return points.join(' ');
}

function splitTitle(name: string): string[] {
  const words = name.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (line.length === 0) line = word;
    else if (`${line} ${word}`.length <= 14) line = `${line} ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

function renderNode(
  skill: SkillNodeDef,
  position: LayoutNode,
  state: GameState,
  rerender: () => void,
): SVGGElement {
  const status = nodeState(skill, state);
  const group = svg('g', {
    class: `st-node st-node--${status}`,
    transform: `translate(${position.x} ${position.y})`,
    'data-node-id': skill.id,
    role: 'button',
    tabindex: '0',
    'aria-label': `${skill.name}. ${status === 'purchased' ? 'Comprado' : status === 'available' ? `Desbloquear por ${skill.cost} ADN` : `Bloqueado. ${skill.effect}`}`,
  });

  const tooltip = svg('title', {});
  tooltip.textContent = `${skill.name} — ${skill.effect}${status === 'locked' ? ' (requiere el nivel anterior)' : ''}`;
  group.appendChild(tooltip);

  // Transparent full-card hit target: the title and the pill leave gaps
  // that would otherwise fall through to the canvas background.
  group.appendChild(
    svg('rect', {
      class: 'st-hit',
      x: 0,
      y: 0,
      width: NODE_W,
      height: NODE_H,
      fill: 'transparent',
    }),
  );

  group.appendChild(
    svg('polygon', {
      class: 'st-hex',
      points: hexPoints(38, 43, 30),
    }),
  );

  const icon = svg('text', {
    class: 'st-icon',
    x: 38,
    y: 43,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
  });
  icon.textContent = skill.icon;
  group.appendChild(icon);

  const titleLines = splitTitle(skill.name);
  titleLines.forEach((line, index) => {
    const text = svg('text', {
      class: 'st-name',
      x: 78,
      y: 26 + index * 13,
    });
    text.textContent = line;
    group.appendChild(text);
  });

  const pillWidth = 52 + String(skill.cost).length * 7;
  group.appendChild(
    svg('rect', {
      class: 'st-pill',
      x: 78,
      y: 54,
      width: pillWidth,
      height: 22,
      rx: 11,
    }),
  );
  const pill = svg('text', {
    class: 'st-pill-text',
    x: 78 + pillWidth / 2,
    y: 65,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
  });
  pill.textContent =
    status === 'purchased' ? `✓ ${skill.cost} ADN` : `${skill.cost} ADN`;
  group.appendChild(pill);

  if (status === 'available') {
    group.addEventListener('click', () => {
      if (buyNode(state, skill)) rerender();
    });
    group.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (buyNode(state, skill)) rerender();
      }
    });
  }

  return group;
}

function renderGraph(
  era: number,
  state: GameState,
  rerender: () => void,
): HTMLElement {
  const panel = document.createElement('div');
  panel.className = 'st-graph';

  const nodes = nodesForEra(era);
  if (nodes.length === 0) {
    const locked = document.createElement('p');
    locked.className = 'st-era-locked';
    locked.textContent =
      'Esta era todavía no tiene investigaciones. Sigue investigando en la Era I.';
    panel.appendChild(locked);
    return panel;
  }

  const layout = layoutTree(nodes, edgesForEra(era), era);
  const canvas = svg('svg', {
    class: 'st-canvas',
    viewBox: `0 0 ${layout.width} ${layout.height}`,
    preserveAspectRatio: 'xMidYMid meet',
    role: 'group',
    'aria-label': `Árbol de investigaciones de la Era ${era}`,
  });

  const edgeLayer = svg('g', { class: 'st-edges' });
  for (const edge of layout.edges) {
    // No SVG filter here: an unresolved filter reference stops a path from
    // rendering entirely. The glow lives in CSS (drop-shadow) instead.
    edgeLayer.appendChild(svg('path', { class: 'st-edge', d: edge.path }));
  }
  canvas.appendChild(edgeLayer);

  for (const node of layout.nodes) {
    const skill = nodes.find((candidate) => candidate.id === node.id);
    if (!skill) continue;
    canvas.appendChild(renderNode(skill, node, state, rerender));
  }

  panel.appendChild(canvas);
  return panel;
}

function tierCards(state: GameState, rerender: () => void): TierCardView[] {
  const levelOf = (branch: TierBranch): number => {
    if (branch === 'vessel') return state.player.skills.houseTier;
    if (branch === 'mitosis') return state.player.skills.mitosis;
    return state.player.skills.scoutTier;
  };
  const cards: TierCardView[] = [
    {
      id: 'vessel',
      icon: '🏠',
      name: 'Vessel Volumetrics',
      effect: '+5 de población por casa',
      level: levelOf('vessel'),
      maxLevel: 3,
      cost: HOUSE_TIER_COSTS[levelOf('vessel') + 1],
    },
    {
      id: 'mitosis',
      icon: '🧬',
      name: 'Mitosis Optimization',
      effect: '+25 % de natalidad',
      level: levelOf('mitosis'),
      maxLevel: 3,
      cost: [MITOSIS_COST_1, MITOSIS_COST_2, MITOSIS_COST_3][levelOf('mitosis')],
    },
    {
      id: 'flagella',
      icon: '🔬',
      name: 'Flagella Motility',
      effect: '+40 % de velocidad de exploración',
      level: levelOf('flagella'),
      maxLevel: 3,
      cost: SCOUT_TIER_COSTS[levelOf('flagella') + 1],
    },
  ];
  for (const card of cards) {
    card.onBuy = () => {
      if (buyNextTier(state, card.id as TierBranch)) rerender();
    };
  }
  return cards;
}

// --- shell ------------------------------------------------------

export interface SkillTreeOptions {
  era?: number;
  onClose?: () => void;
}

export function renderSkillTree(
  container: HTMLElement,
  state: GameState,
  params?: Record<string, unknown>,
): void {
  const options = (params ?? {}) as SkillTreeOptions;
  const onClose =
    typeof options.onClose === 'function' ? options.onClose : closeModal;
  const initialEra = options.era ?? 1;

  const box = container.closest('.modal-box');
  if (box instanceof HTMLElement) box.classList.add('skill-tree-modal');

  const draw = (era: number): void => {
    container.replaceChildren();

    const root = document.createElement('div');
    root.className = 'skill-tree';

    const header = document.createElement('header');
    header.className = 'st-header';

    const title = document.createElement('h2');
    title.className = 'st-title';
    title.textContent = 'Árbol de ADN';
    header.appendChild(title);

    const eraBar = document.createElement('div');
    eraBar.className = 'st-era-bar';
    eraBar.setAttribute('role', 'tablist');
    for (const eraDef of ERAS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'st-era';
      button.dataset.era = String(eraDef.id);
      button.setAttribute('role', 'tab');
      const active = eraDef.id === era;
      button.setAttribute('aria-selected', String(active));
      if (active) button.classList.add('is-active');
      if (eraDef.locked) button.classList.add('is-locked');
      button.title = eraDef.locked
        ? `${eraDef.label} — ${eraDef.subtitle}`
        : `${eraDef.label} — ${eraDef.subtitle}`;
      button.textContent = eraDef.locked ? `🔒 ${eraDef.label}` : eraDef.label;
      button.addEventListener('click', () => draw(eraDef.id));
      eraBar.appendChild(button);
    }
    header.appendChild(eraBar);

    const subtitle = document.createElement('span');
    subtitle.className = 'st-subtitle';
    subtitle.textContent = 'Da forma a la evolución de tu mundo';
    header.appendChild(subtitle);
    root.appendChild(header);

    const rerender = (): void => draw(era);
    root.appendChild(renderGraph(era, state, rerender));

    const footer = document.createElement('div');
    footer.className = 'st-footer';

    const tiers = document.createElement('div');
    tiers.className = 'st-tiers';
    if (era === 1) {
      renderTierCards(tiers, tierCards(state, rerender));
    }
    footer.appendChild(tiers);

    const progress = document.createElement('div');
    progress.className = 'st-progress';
    renderResearchProgress(progress, eraProgress(era, state));
    footer.appendChild(progress);
    root.appendChild(footer);

    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'st-back';
    back.dataset.action = 'back';
    back.textContent = '← Volver';
    back.addEventListener('click', onClose);
    root.appendChild(back);

    container.appendChild(root);
  };

  draw(initialEra);
}
