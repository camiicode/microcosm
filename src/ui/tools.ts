import { TOOLS } from '../data/tools';
import type { GameState } from '../core/state';

export function renderTools(state: GameState): void {
  const container = document.getElementById('tools') as HTMLDivElement;
  container.innerHTML = '';

  for (const tool of TOOLS) {
    if (!state.player.unlockedTools.has(tool.id)) continue;
    const div = document.createElement('div');
    div.className = 'tool' + (tool.id === state.activeTool ? ' active' : '');
    div.dataset.toolId = tool.id;

    const icon = document.createElement('span');
    icon.className = 'icon';
    icon.textContent = tool.icon;

    const name = document.createElement('span');
    name.textContent = tool.name;

    div.append(icon, name);

    div.addEventListener('click', () => {
      state.activeTool = tool.id;
      updateTools(state);
    });

    container.appendChild(div);
  }
}

export function renderSpeedRow(state: GameState): void {
  const container = document.getElementById('speed-row') as HTMLDivElement;
  container.innerHTML = '';

  const labels = ['⏸', '▶', '▶▶', '▶▶▶'];
  for (let i = 0; i < 4; i++) {
    const button = document.createElement('button');
    button.textContent = labels[i] as string;
    if (i === state.speedIndex) button.classList.add('active');
    button.addEventListener('click', () => {
      state.speedIndex = i;
      renderSpeedRow(state);
    });
    container.appendChild(button);
  }
}

export function updateTools(state: GameState): void {
  const container = document.getElementById('tools') as HTMLDivElement;
  for (const child of Array.from(container.children)) {
    const el = child as HTMLElement;
    el.classList.toggle('active', el.dataset.toolId === state.activeTool);
  }
}
