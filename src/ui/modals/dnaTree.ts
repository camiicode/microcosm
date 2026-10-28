import type { ModalRenderer } from "../modal";
import type { GameState } from "../../core/state";
import { saveGame } from "../../core/save";
import {
  SKILL_COST_HOUSE,
  SKILL_COST_MILL,
  SKILL_COST_SCOUT,
} from "../../core/config";

interface SkillDef {
  icon: string;
  name: string;
  desc?: string;
  cost?: number;
  key?: keyof GameState["player"]["skills"];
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

/** The three purchasable skills from P057-g1. */
const PURCHASABLE: SkillDef[] = [
  { icon: "🏠", name: "Casa", cost: SKILL_COST_HOUSE, key: "house" },
  { icon: "💧", name: "Molino", cost: SKILL_COST_MILL, key: "mill" },
  { icon: "🔭", name: "Explorador", cost: SKILL_COST_SCOUT, key: "scout" },
];

function unlock(state: GameState, skill: SkillDef, rerender: () => void): void {
  if (!skill.key) return;
  if (state.player.skills[skill.key]) return;
  if (state.player.research < (skill.cost ?? 0)) return;
  state.player.research -= skill.cost ?? 0;
  state.player.skills[skill.key] = true;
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
    btn.addEventListener("click", () => unlock(state, skill, rerender));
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