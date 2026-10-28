import type { ModalRenderer } from "../modal";
import type { GameState } from "../../core/state";
import { saveGame } from "../../core/save";
import {
  SKILL_COST_MILL,
  SKILL_COST_SCOUT,
  MITOSIS_COST_1,
  MITOSIS_COST_2,
  MITOSIS_COST_3,
  HOUSE_TIER_COSTS,
  SCOUT_TIER_COSTS,
} from "../../core/config";

type BooleanSkillKey = 'mill' | 'scout';

interface SkillDef {
  icon: string;
  name: string;
  desc?: string;
  cost?: number;
  key?: keyof GameState["player"]["skills"];
  /** When true, this skill sets a numeric level instead of a boolean flag. */
  numeric?: boolean;
}

interface TierSkillDef {
  icon: string;
  name: string;
  desc: string;
  cost: number;
  tier: number;
  requires: number;
}

interface BranchDef {
  id: string;
  title: string;
  note: string;
  skills: SkillDef[];
}

const BRANCHES: BranchDef[] = [
  {
    id: "factions",
    title: "Facciones",
    note: "Habilidades que las facciones pueden adquirir.",
    skills: [
      { icon: "🧭", name: "Exploración I" },
      { icon: "🍖", name: "Estómago de Acero I" },
      { icon: "❤️", name: "Reproducción I" },
      { icon: "⚔️", name: "Combate I" },
      { icon: "🪓", name: "Armas rudimentarias" },
      { icon: "🐎", name: "Domesticación" },
      { icon: "⛏️", name: "Minería" },
      { icon: "🪙", name: "Comercio" },
      { icon: "📜", name: "Escritura" },
      { icon: "🌿", name: "Medicina" },
    ],
  },
  {
    id: "environment",
    title: "Entorno",
    note: "Efectos sobre el mundo físico.",
    skills: [
      { icon: "🌧️", name: "Lluvia fértil" },
      { icon: "☀️", name: "Clima templado" },
      { icon: "🍂", name: "Estaciones benignas" },
      { icon: "🌱", name: "Regeneración de suelo" },
      { icon: "🏞️", name: "Ríos navegables" },
      { icon: "🦌", name: "Migración estacional" },
      { icon: "🌳", name: "Flora resistente" },
      { icon: "🐇", name: "Fauna pacífica" },
      { icon: "🌋", name: "Volcanes fértiles" },
      { icon: "🌌", name: "Aurora curativa" },
    ],
  },
  {
    id: "scientist",
    title: "Científico",
    note: "Mejoras permanentes del jugador.",
    skills: [
      { icon: "🧬", name: "Multiplicador de ADN I" },
      { icon: "👁️", name: "Visión aumentada" },
      { icon: "📊", name: "Métricas de facción" },
      { icon: "🍀", name: "Cartas buenas" },
      { icon: "🔬", name: "Velocidad de investigación" },
      { icon: "🧲", name: "Radio de herramientas +1" },
      { icon: "💥", name: "Catástrofes dirigidas" },
      { icon: "💚", name: "Curación instantánea" },
      { icon: "🏔️", name: "Terreno a voluntad" },
      { icon: "✨", name: "Prestigio acelerado" },
    ],
  },
];

/** The two remaining boolean purchasable skills from P057-g1.
 *  The House skill was replaced by the tiered Vessel Volumetrics
 *  tree below (P059-a). */
const PURCHASABLE: SkillDef[] = [
  { icon: "💧", name: "Molino", cost: SKILL_COST_MILL, key: "mill" },
  { icon: "🔭", name: "Explorador", cost: SKILL_COST_SCOUT, key: "scout" },
];

/** Vessel Volumetrics house tiers (P059-a).
 *  Each tier requires the previous one, like Mitosis Optimization. */
const HOUSETTIER_LEVELS: TierSkillDef[] = [
  { icon: "🫧", name: "Membrane Expansion", desc: "+5 pop per house", cost: HOUSE_TIER_COSTS[1] ?? 400, tier: 1, requires: 0 },
  { icon: "🏡", name: "Cellular Bio-Domes", desc: "+10 pop per house", cost: HOUSE_TIER_COSTS[2] ?? 800, tier: 2, requires: 1 },
  { icon: "🏰", name: "Eukaryotic Citadels", desc: "+20 pop per house", cost: HOUSE_TIER_COSTS[3] ?? 1500, tier: 3, requires: 2 },
];

/** Mitosis Optimization levels from P057-g2.
 *  Each level requires the previous one to be purchased first. */
const MITOSIS_LEVELS: Array<SkillDef & { level: number; requires: number }> = [
  { icon: "🧪", name: "Caldo Enriquecido", cost: MITOSIS_COST_1, key: "mitosis", level: 1, requires: 0 },
  { icon: "🧬", name: "Estabilidad Genética", cost: MITOSIS_COST_2, key: "mitosis", level: 2, requires: 1 },
  { icon: "⚡", name: "Mutación Hiperclonante", cost: MITOSIS_COST_3, key: "mitosis", level: 3, requires: 2 },
];function unlockBoolean(state: GameState, skill: SkillDef, rerender: () => void): void {
  if (!skill.key || skill.numeric) return;
  if (state.player.skills[skill.key]) return;
  if (state.player.research < (skill.cost ?? 0)) return;
  state.player.research -= skill.cost ?? 0;
  state.player.skills[skill.key as BooleanSkillKey] = true;
  saveGame(state, {
    eraIndex: 0,
    simYear: 0,
    speedIndex: 1,
    cardDrawElapsedMs: 0,
  });
  rerender();
}

function unlockHouseTier(state: GameState, skill: TierSkillDef, rerender: () => void): void {
  const currentTier = state.player.skills.houseTier;
  if (currentTier >= skill.tier) return;
  if (currentTier < skill.requires) return;
  if (state.player.research < skill.cost) return;
  state.player.research -= skill.cost;
  state.player.skills.houseTier = skill.tier;
  // Keep the old house boolean true for backwards compat.
  state.player.skills.house = true;
  saveGame(state, {
    eraIndex: 0,
    simYear: 0,
    speedIndex: 1,
    cardDrawElapsedMs: 0,
  });
  rerender();
}

function unlockScoutTier(state: GameState, tier: number, rerender: () => void): void {
  const currentTier = state.player.skills.scoutTier;
  if (currentTier >= tier) return;
  if (currentTier < tier - 1) return; // requires previous tier (locked)
  const cost = SCOUT_TIER_COSTS[tier];
  if (cost === undefined || cost <= 0) return;
  if (state.player.research < cost) return;
  state.player.research -= cost;
  state.player.skills.scoutTier = tier;
  saveGame(state, {
    eraIndex: 0,
    simYear: 0,
    speedIndex: 1,
    cardDrawElapsedMs: 0,
  });
  rerender();
}

function renderNode(
  list: HTMLElement,
  skill: SkillDef,
  state: GameState,
  rerender: () => void,
): void {
  const btn = document.createElement("button");
  btn.className = "dna-skill-btn";
  btn.type = "button";

  const icon = document.createElement("span");
  icon.className = "dna-skill-icon";
  icon.textContent = skill.icon;
  btn.appendChild(icon);

  const body = document.createElement("div");
  body.className = "dna-skill-body";

  const name = document.createElement("span");
  name.className = "dna-skill-name";
  name.textContent = skill.name;
  body.appendChild(name);

  if (skill.key === undefined || skill.cost === undefined) {
    btn.disabled = true;
    const status = document.createElement("span");
    status.className = "dna-skill-status";
    status.textContent = "Próximamente";
    body.appendChild(status);
    list.appendChild(btn);
    return;
  }

  const unlocked = state.player.skills[skill.key];

  if (unlocked) {
    btn.disabled = true;
    btn.classList.add("dna-skill-btn--unlocked");
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--ok";
    status.textContent = "✓ Unlocked";
    body.appendChild(status);
  } else if (state.player.research >= skill.cost) {
    btn.disabled = false;
    const status = document.createElement("span");
    status.className = "dna-skill-status";
    status.textContent = `Unlock (Cost: ${skill.cost} RP)`;
    body.appendChild(status);
    btn.addEventListener("click", () => unlockBoolean(state, skill, rerender));
  } else {
    btn.disabled = true;
    btn.classList.add("dna-skill-btn--locked");
    const missing = Math.floor(skill.cost - state.player.research);
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--red";
    status.textContent = `Need ${missing} RP`;
    body.appendChild(status);
  }

  btn.appendChild(body);
  list.appendChild(btn);
}

function renderMitosisNode(
  list: HTMLElement,
  skill: (typeof MITOSIS_LEVELS)[number],
  state: GameState,
  rerender: () => void,
): void {
  const btn = document.createElement("button");
  btn.className = "dna-skill-btn";
  btn.type = "button";

  const icon = document.createElement("span");
  icon.className = "dna-skill-icon";
  icon.textContent = skill.icon;
  btn.appendChild(icon);

  const body = document.createElement("div");
  body.className = "dna-skill-body";

  const name = document.createElement("span");
  name.className = "dna-skill-name";
  name.textContent = skill.name;
  body.appendChild(name);

  const currentLevel = state.player.skills.mitosis;
  const isUnlocked = currentLevel >= skill.level;
  const prevUnlocked = currentLevel >= skill.requires;

  if (isUnlocked) {
    btn.disabled = true;
    btn.classList.add("dna-skill-btn--unlocked");
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--ok";
    status.textContent = `Nivel ${skill.level} ✓`;
    body.appendChild(status);
  } else if (!prevUnlocked) {
    btn.disabled = true;
    btn.classList.add("dna-skill-btn--locked");
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--red";
    status.textContent = `Requiere Nivel ${skill.requires}`;
    body.appendChild(status);
  } else if (state.player.research >= (skill.cost ?? 0)) {
    btn.disabled = false;
    const cost = skill.cost ?? 0;
    const status = document.createElement("span");
    status.className = "dna-skill-status";
    status.textContent = `Desbloquear (Cost: ${cost} RP)`;
    body.appendChild(status);
    btn.addEventListener("click", () => {
      state.player.research -= cost;
      state.player.skills.mitosis = skill.level;
      saveGame(state, {
        eraIndex: 0,
        simYear: 0,
        speedIndex: 1,
        cardDrawElapsedMs: 0,
      });
      rerender();
    });
  } else {
    btn.disabled = true;
    btn.classList.add("dna-skill-btn--locked");
    const cost = skill.cost ?? 0;
    const missing = Math.floor(cost - state.player.research);
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--red";
    status.textContent = `Necesitas ${missing} RP`;
    body.appendChild(status);
  }

  btn.appendChild(body);
  list.appendChild(btn);
}

function renderHouseTierNode(
  list: HTMLElement,
  skill: TierSkillDef,
  state: GameState,
  rerender: () => void,
): void {
  const btn = document.createElement("button");
  btn.className = "dna-skill-btn";
  btn.type = "button";

  const icon = document.createElement("span");
  icon.className = "dna-skill-icon";
  icon.textContent = skill.icon;
  btn.appendChild(icon);

  const body = document.createElement("div");
  body.className = "dna-skill-body";

  const name = document.createElement("span");
  name.className = "dna-skill-name";
  name.textContent = skill.name;
  body.appendChild(name);

  const currentTier = state.player.skills.houseTier;
  const isUnlocked = currentTier >= skill.tier;
  const prevUnlocked = currentTier >= skill.requires;

  if (isUnlocked) {
    btn.disabled = true;
    btn.classList.add("dna-skill-btn--unlocked");
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--ok";
    status.textContent = `Nivel ${skill.tier} ✓`;
    body.appendChild(status);
  } else if (!prevUnlocked) {
    btn.disabled = true;
    btn.classList.add("dna-skill-btn--locked");
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--red";
    status.textContent = `Requiere Nivel ${skill.requires}`;
    body.appendChild(status);
  } else if (state.player.research >= skill.cost) {
    btn.disabled = false;
    const cost = skill.cost;
    const status = document.createElement("span");
    status.className = "dna-skill-status";
    status.textContent = `Desbloquear (Cost: ${cost} RP)`;
    body.appendChild(status);
    btn.addEventListener("click", () => unlockHouseTier(state, skill, rerender));
  } else {
    btn.disabled = true;
    btn.classList.add("dna-skill-btn--locked");
    const cost = skill.cost;
    const missing = Math.floor(cost - state.player.research);
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--red";
    status.textContent = `Necesitas ${missing} RP`;
    body.appendChild(status);
  }

  btn.appendChild(body);
  list.appendChild(btn);
}

const renderDnaTree: ModalRenderer = (container, state) => {
  const rerender = (): void => {
    container.innerHTML = "";
    renderDnaTree(container, state);
  };

  container.innerHTML = "";

  const intro = document.createElement("p");
  intro.className = "modal-intro";
  intro.textContent = "Investiga habilidades y viértelas en la placa de Petri.";
  container.appendChild(intro);

  const balance = document.createElement("p");
  balance.className = "modal-intro";
  balance.id = "rp-balance";
  balance.textContent = `ADN: ${state.player.research}`;
  container.appendChild(balance);

  // --- Purchasable boolean skills (P057-g1, minus House) ---
  const skillTree = document.createElement("div");
  skillTree.className = "dna-branch";
  skillTree.id = "skill-tree";

  const h = document.createElement("h3");
  h.className = "dna-branch-title";
  h.textContent = "Habilidades";
  skillTree.appendChild(h);

  const note = document.createElement("p");
  note.className = "dna-branch-note";
  note.textContent = "Desbloquea mejoras usando ADN.";
  skillTree.appendChild(note);

  const list = document.createElement("div");
  list.className = "dna-skill-list";
  for (const skill of PURCHASABLE) {
    renderNode(list, skill, state, rerender);
  }
  skillTree.appendChild(list);

  container.appendChild(skillTree);

  // --- Vessel Volumetrics house tiers (P059-a) ---
  const houseSection = document.createElement("div");
  houseSection.className = "dna-branch";
  houseSection.id = "house-section";

  const hh = document.createElement("h3");
  hh.className = "dna-branch-title";
  hh.textContent = "VESSEL VOLUMETRICS";
  houseSection.appendChild(hh);

  const hnote = document.createElement("p");
  hnote.className = "dna-branch-note";
  hnote.textContent = "Cada nivel aumenta la capacidad de población por casa.";
  houseSection.appendChild(hnote);

  const hsubtitle = document.createElement("p");
  hsubtitle.className = "dna-section-subtitle";
  hsubtitle.textContent = "Aumenta la capacidad de población por vivienda.";
  houseSection.appendChild(hsubtitle);

  const hlist = document.createElement("div");
  hlist.className = "dna-skill-list";
  for (const skill of HOUSETTIER_LEVELS) {
    renderHouseTierNode(hlist, skill, state, rerender);
  }
  houseSection.appendChild(hlist);

  container.appendChild(houseSection);

  // Mitosis Optimization section (P057-g2).
  const mitosisSection = document.createElement("div");
  mitosisSection.className = "dna-branch";
  mitosisSection.id = "mitosis-section";

  const mh = document.createElement("h3");
  mh.className = "dna-branch-title";
  mh.textContent = "MITOSIS OPTIMIZATION";
  mitosisSection.appendChild(mh);

  const mnote = document.createElement("p");
  mnote.className = "dna-branch-note";
  mnote.textContent = "Aumenta el límite de reproducción por criatura.";
  mitosisSection.appendChild(mnote);

  const msubtitle = document.createElement("p");
  msubtitle.className = "dna-section-subtitle";
  msubtitle.textContent = "Aumenta el límite de reproducción por criatura.";
  mitosisSection.appendChild(msubtitle);

  const mlist = document.createElement("div");
  mlist.className = "dna-skill-list";
  for (const skill of MITOSIS_LEVELS) {
    renderMitosisNode(mlist, skill, state, rerender);
  }
  mitosisSection.appendChild(mlist);

  container.appendChild(mitosisSection);

  // --- Flagella Motility: Chemotaxis Scanners (P059-b) ---
  const scoutSection = document.createElement("div");
  scoutSection.className = "dna-branch";
  scoutSection.id = "scout-section";

  const sh = document.createElement("h3");
  sh.className = "dna-branch-title";
  sh.textContent = "FLAGELLA MOTILITY";
  scoutSection.appendChild(sh);

  const snote = document.createElement("p");
  snote.className = "dna-branch-note";
  snote.textContent = "Habilidades de exploración activa del jugador.";
  scoutSection.appendChild(snote);

  const ssubtitle = document.createElement("p");
  ssubtitle.className = "dna-section-subtitle";
  ssubtitle.textContent = "Mejora la exploración y fundación de molinos.";
  scoutSection.appendChild(ssubtitle);

  const slist = document.createElement("div");
  slist.className = "dna-skill-list";

  const scoutTierCurrent = state.player.skills.scoutTier;
  const tier1Cost = SCOUT_TIER_COSTS[1] ?? 300;
  const tier1Unlocked = scoutTierCurrent >= 1;
  const tier1Buyable = !tier1Unlocked && scoutTierCurrent >= 1 - 1 && state.player.research >= tier1Cost;
  const tier1Btn = document.createElement("button");
  tier1Btn.className = "dna-skill-btn";
  tier1Btn.type = "button";
  if (tier1Buyable) tier1Btn.classList.add("skill-btn-buyable");

  const sicon = document.createElement("span");
  sicon.className = "dna-skill-icon";
  sicon.textContent = "🔬";
  tier1Btn.appendChild(sicon);

  const sbody = document.createElement("div");
  sbody.className = "dna-skill-body";

  const sname = document.createElement("span");
  sname.className = "dna-skill-name";
  sname.textContent = "Tier 1 — Chemotaxis Scanners";
  sbody.appendChild(sname);

  if (tier1Unlocked) {
    tier1Btn.disabled = true;
    tier1Btn.classList.add("dna-skill-btn--unlocked");
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--ok";
    status.textContent = "✓ Unlocked";
    sbody.appendChild(status);
  } else if (state.player.research >= tier1Cost) {
    tier1Btn.disabled = false;
    const status = document.createElement("span");
    status.className = "dna-skill-status";
    status.textContent = `Desbloquear (Cost: ${tier1Cost} RP)`;
    sbody.appendChild(status);
    tier1Btn.addEventListener("click", () => unlockScoutTier(state, 1, rerender));
  } else {
    tier1Btn.disabled = true;
    tier1Btn.classList.add("dna-skill-btn--locked");
    const missing = Math.floor(tier1Cost - state.player.research);
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--red";
    status.textContent = `Necesitas ${missing} RP`;
    sbody.appendChild(status);
  }

  tier1Btn.appendChild(sbody);
  slist.appendChild(tier1Btn);

  // Tier 2: Pheromone Trailblazing (P059-b2).
  const tier2Cost = SCOUT_TIER_COSTS[2] ?? 600;
  const tier2Unlocked = scoutTierCurrent >= 2;
  const tier2Requires = scoutTierCurrent >= 1;
  const tier2Btn = document.createElement("button");
  tier2Btn.className = "dna-skill-btn";
  tier2Btn.type = "button";

  const t2icon = document.createElement("span");
  t2icon.className = "dna-skill-icon";
  t2icon.textContent = "🧪";
  tier2Btn.appendChild(t2icon);

  const t2body = document.createElement("div");
  t2body.className = "dna-skill-body";

  const t2name = document.createElement("span");
  t2name.className = "dna-skill-name";
  t2name.textContent = "Tier 2 — Pheromone Trailblazing";
  t2body.appendChild(t2name);

  if (tier2Unlocked) {
    tier2Btn.disabled = true;
    tier2Btn.classList.add("dna-skill-btn--unlocked");
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--ok";
    status.textContent = "✓ Unlocked";
    t2body.appendChild(status);
  } else if (!tier2Requires) {
    tier2Btn.disabled = true;
    tier2Btn.classList.add("dna-skill-btn--locked");
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--red";
    status.textContent = "Requiere Nivel 1";
    t2body.appendChild(status);
  } else if (state.player.research >= tier2Cost) {
    tier2Btn.disabled = false;
    const status = document.createElement("span");
    status.className = "dna-skill-status";
    status.textContent = `Desbloquear (Cost: ${tier2Cost} RP)`;
    t2body.appendChild(status);
    tier2Btn.addEventListener("click", () => unlockScoutTier(state, 2, rerender));
  } else {
    tier2Btn.disabled = true;
    tier2Btn.classList.add("dna-skill-btn--locked");
    const missing = Math.floor(tier2Cost - state.player.research);
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--red";
    status.textContent = `Necesitas ${missing} RP`;
    t2body.appendChild(status);
  }

  tier2Btn.appendChild(t2body);
  slist.appendChild(tier2Btn);

  // Tier 3: Synaptic Mapping (P059-b3).
  const tier3Cost = SCOUT_TIER_COSTS[3] ?? 1200;
  const tier3Unlocked = scoutTierCurrent >= 3;
  const tier3Requires = scoutTierCurrent >= 2;
  const tier3Btn = document.createElement("button");
  tier3Btn.className = "dna-skill-btn";
  tier3Btn.type = "button";

  const t3icon = document.createElement("span");
  t3icon.className = "dna-skill-icon";
  t3icon.textContent = "🧠";
  tier3Btn.appendChild(t3icon);

  const t3body = document.createElement("div");
  t3body.className = "dna-skill-body";

  const t3name = document.createElement("span");
  t3name.className = "dna-skill-name";
  t3name.textContent = "Tier 3 — Synaptic Mapping";
  t3body.appendChild(t3name);

  if (tier3Unlocked) {
    tier3Btn.disabled = true;
    tier3Btn.classList.add("dna-skill-btn--unlocked");
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--ok";
    status.textContent = "✓ Unlocked";
    t3body.appendChild(status);
  } else if (!tier3Requires) {
    tier3Btn.disabled = true;
    tier3Btn.classList.add("dna-skill-btn--locked");
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--red";
    status.textContent = "Requiere Nivel 2";
    t3body.appendChild(status);
  } else if (state.player.research >= tier3Cost) {
    tier3Btn.disabled = false;
    const status = document.createElement("span");
    status.className = "dna-skill-status";
    status.textContent = `Desbloquear (Cost: ${tier3Cost} RP)`;
    t3body.appendChild(status);
    tier3Btn.addEventListener("click", () => unlockScoutTier(state, 3, rerender));
  } else {
    tier3Btn.disabled = true;
    tier3Btn.classList.add("dna-skill-btn--locked");
    const missing = Math.floor(tier3Cost - state.player.research);
    const status = document.createElement("span");
    status.className = "dna-skill-status dna-skill-status--red";
    status.textContent = `Necesitas ${missing} RP`;
    t3body.appendChild(status);
  }

  tier3Btn.appendChild(t3body);
  slist.appendChild(tier3Btn);
  scoutSection.appendChild(slist);
  container.appendChild(scoutSection);

  const grid = document.createElement("div");
  grid.className = "dna-branches";

  for (const branch of BRANCHES) {
    const col = document.createElement("div");
    col.className = "dna-branch";
    col.dataset.branch = branch.id;

    const bh = document.createElement("h3");
    bh.className = "dna-branch-title";
    bh.textContent = branch.title;
    col.appendChild(bh);

    const bnote = document.createElement("p");
    bnote.className = "dna-branch-note";
    bnote.textContent = branch.note;
    col.appendChild(bnote);

    const blist = document.createElement("div");
    blist.className = "dna-skill-list";

    for (const skill of branch.skills) {
      const btn = document.createElement("button");
      btn.className = "dna-skill-btn";
      btn.type = "button";
      btn.disabled = true;

      const sicon = document.createElement("span");
      sicon.className = "dna-skill-icon";
      sicon.textContent = skill.icon;
      btn.appendChild(sicon);

      const body = document.createElement("div");
      body.className = "dna-skill-body";

      const sname = document.createElement("span");
      sname.className = "dna-skill-name";
      sname.textContent = skill.name;
      body.appendChild(sname);

      const status = document.createElement("span");
      status.className = "dna-skill-status";
      status.textContent = "Próximamente";
      body.appendChild(status);

      btn.appendChild(body);
      blist.appendChild(btn);
    }

    col.appendChild(blist);
    grid.appendChild(col);
  }

  container.appendChild(grid);
};

export { renderDnaTree };