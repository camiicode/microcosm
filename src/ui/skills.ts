import { SKILLS } from '../data/skills';
import { addLog } from './log';
import type { GameState } from '../core/state';

export function renderSkills(state: GameState): void {
  const container = document.getElementById('skills') as HTMLDivElement;
  container.innerHTML = '';

  for (const skill of SKILLS) {
    const div = document.createElement('div');
    div.className = 'skill';
    div.dataset.skillId = skill.id;

    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = skill.name;

    const desc = document.createElement('div');
    desc.className = 'desc';
    desc.textContent = skill.desc;

    const cost = document.createElement('div');
    cost.className = 'cost';
    cost.textContent = `${skill.cost} RP`;

    div.append(name, desc, cost);

    div.addEventListener('click', () => {
      if (state.player.skills[skill.id]) return;
      if (!canBuy(skill, state)) return;
      buy(skill, state);
    });

    container.appendChild(div);
  }

  updateSkills(state);
}

export function updateSkills(state: GameState): void {
  const container = document.getElementById('skills') as HTMLDivElement;
  for (const child of Array.from(container.children)) {
    const el = child as HTMLElement;
    const skill = SKILLS.find((s) => s.id === el.dataset.skillId);
    if (!skill) continue;
    const owned = !!state.player.skills[skill.id];
    const buyable = canBuy(skill, state);
    el.classList.toggle('owned', owned);
    el.classList.toggle('locked', !owned && !buyable);
    const costEl = el.querySelector('.cost') as HTMLElement | null;
    if (costEl) costEl.style.display = owned ? 'none' : '';
  }
}

function canBuy(skill: (typeof SKILLS)[number], state: GameState): boolean {
  if (state.player.skills[skill.id]) return false;
  if (state.player.research < skill.cost) return false;
  for (const req of skill.requires) if (!state.player.skills[req]) return false;
  return true;
}

function buy(skill: (typeof SKILLS)[number], state: GameState): void {
  if (!canBuy(skill, state)) return;
  state.player.research -= skill.cost;
  state.player.skills[skill.id] = true;
  if (skill.unlocks) {
    for (const t of skill.unlocks) state.player.unlockedTools.add(t);
  }
  if (skill.passive === 'speed') {
    for (const e of state.entities) e.speed *= 1.25;
  }
  if (skill.passive === 'social') {
    state.settlementMinPop = Math.max(2, (state.settlementMinPop ?? 4) - 2);
  }
  if (skill.passive === 'tech') {
    state.researchPerCreature = (state.researchPerCreature ?? 0.02) * 1.5;
  }
  addLog(`🔬 Investigación desbloqueada: ${skill.name}`, state);
}
