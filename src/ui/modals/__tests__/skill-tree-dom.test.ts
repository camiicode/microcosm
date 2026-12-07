// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '../../../core/state';
import { renderSkillTree } from '../skill-tree';

function makeState(research = 1000): GameState {
  return {
    world: { W: 0, H: 0, tiles: [], seed: 1 },
    entities: [],
    factions: [],
    settlements: [],
    player: {
      research,
      skills: {
        house: false,
        mill: false,
        scout: false,
        mitosis: 0,
        houseTier: 0,
        scoutTier: 0,
      },
      unlockedTools: new Set(),
    },
    speedIndex: 1,
    nextEntityId: 1,
    nextFactionId: 1,
    activeTool: 'inspect',
  } as unknown as GameState;
}

function mount(state: GameState, onClose = (): void => {}): HTMLElement {
  const container = document.createElement('div');
  document.body.appendChild(container);
  renderSkillTree(container, state, { onClose });
  return container;
}

function click(element: Element | null): void {
  if (!element) throw new Error('missing element');
  element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

function nodes(container: HTMLElement): Element[] {
  return Array.from(container.querySelectorAll('g[data-node-id]'));
}

describe('P067-arbol modal shell (jsdom)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    localStorage.clear();
  });

  it('renders one hexagon per node of Era I', () => {
    const container = mount(makeState());
    expect(nodes(container)).toHaveLength(11);
    for (const node of nodes(container)) {
      expect(node.querySelector('polygon.st-hex')).toBeTruthy();
    }
  });

  it('closes through the Back button', () => {
    const onClose = vi.fn();
    const container = mount(makeState(), onClose);
    click(container.querySelector('button[data-action="back"]'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('switches the graph with the era selector', () => {
    const container = mount(makeState());
    click(container.querySelector('button[data-era="2"]'));
    expect(nodes(container)).toHaveLength(0);
    expect(container.querySelector('.st-era-locked')).toBeTruthy();

    click(container.querySelector('button[data-era="1"]'));
    expect(nodes(container)).toHaveLength(11);
  });

  it('purchases an available node with the existing rules', () => {
    const state = makeState(1000);
    const container = mount(state);

    click(container.querySelector('g[data-node-id="mill"]'));

    expect(state.player.research).toBe(850);
    expect(state.player.skills.mill).toBe(true);
    expect(
      container
        .querySelector('g[data-node-id="mill"]')
        ?.classList.contains('st-node--purchased'),
    ).toBe(true);
  });

  it('does not purchase a locked node', () => {
    const state = makeState(5000);
    const container = mount(state);

    click(container.querySelector('g[data-node-id="house2"]'));

    expect(state.player.research).toBe(5000);
    expect(state.player.skills.houseTier).toBe(0);
    expect(
      container
        .querySelector('g[data-node-id="house2"]')
        ?.classList.contains('st-node--locked'),
    ).toBe(true);
  });

  it('levels a tier from its bottom card', () => {
    const state = makeState(2000);
    const container = mount(state);

    click(container.querySelector('[data-tier="vessel"]'));

    expect(state.player.skills.houseTier).toBe(1);
    expect(state.player.research).toBe(1600);
    expect(
      container.querySelector('[data-tier="vessel"] .st-tier-level')
        ?.textContent,
    ).toBe('Lvl 1/3');
  });

  it('shows the research progress percentage', () => {
    const state = makeState(1000);
    state.player.skills.mill = true;
    state.player.skills.houseTier = 1;
    const container = mount(state);

    // 2 of 11 nodes purchased -> 18 %
    expect(container.querySelector('.st-donut-label')?.textContent).toBe('18%');
  });
});
