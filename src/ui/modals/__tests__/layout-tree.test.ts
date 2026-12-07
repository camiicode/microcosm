import { describe, expect, it } from 'vitest';
import {
  layoutTree,
  NODE_H,
  NODE_W,
  type SkillNodeDef,
  type TreeEdgeDef,
} from '../skill-tree';

function node(
  id: string,
  column: number,
  requires: string[] = [],
): SkillNodeDef {
  return {
    id,
    name: id,
    icon: '🧬',
    cost: 10,
    requires,
    column,
    kind: 'boolean',
    effect: 'test',
  };
}

const NODES: SkillNodeDef[] = [
  node('root', 1),
  node('child', 1, ['root']),
  node('grandchild', 1, ['child']),
  node('sibling', 2),
  node('siblingChild', 2, ['sibling']),
];

const EDGES: TreeEdgeDef[] = [
  { from: 'root', to: 'child' },
  { from: 'child', to: 'grandchild' },
  { from: 'sibling', to: 'siblingChild' },
];

describe('P067-arbol layoutTree', () => {
  it('places every node and edge', () => {
    const layout = layoutTree(NODES, EDGES, 1);
    expect(layout.nodes).toHaveLength(NODES.length);
    expect(layout.edges).toHaveLength(EDGES.length);
    expect(layout.era).toBe(1);
    expect(layout.width).toBeGreaterThan(0);
    expect(layout.height).toBeGreaterThan(0);
  });

  it('puts roots in the top row and children below their parent', () => {
    const layout = layoutTree(NODES, EDGES, 1);
    const at = (id: string) => {
      const found = layout.nodes.find((candidate) => candidate.id === id);
      if (!found) throw new Error(`missing node ${id}`);
      return found;
    };

    expect(at('root').depth).toBe(0);
    expect(at('sibling').depth).toBe(0);
    expect(at('root').y).toBe(at('sibling').y);

    expect(at('child').y).toBeGreaterThan(at('root').y);
    expect(at('grandchild').y).toBeGreaterThan(at('child').y);
    expect(at('siblingChild').y).toBeGreaterThan(at('sibling').y);
  });

  it('never overlaps two nodes', () => {
    const layout = layoutTree(NODES, EDGES, 1);
    for (const [i, a] of layout.nodes.entries()) {
      for (const b of layout.nodes.slice(i + 1)) {
        const apart =
          a.x + NODE_W <= b.x ||
          b.x + NODE_W <= a.x ||
          a.y + NODE_H <= b.y ||
          b.y + NODE_H <= a.y;
        expect(apart, `${a.id} overlaps ${b.id}`).toBe(true);
      }
    }
  });

  it('builds an elbow path from the parent bottom to the child top', () => {
    const layout = layoutTree(NODES, EDGES, 1);
    const root = layout.nodes.find((candidate) => candidate.id === 'root');
    const child = layout.nodes.find((candidate) => candidate.id === 'child');
    const edge = layout.edges.find((candidate) => candidate.from === 'root');
    expect(root && child && edge).toBeTruthy();
    if (!root || !child || !edge) return;
    expect(edge.path).toBe(
      `M ${root.x + NODE_W / 2} ${root.y + NODE_H} V ${
        root.y + NODE_H + (child.y - (root.y + NODE_H)) / 2
      } H ${child.x + NODE_W / 2} V ${child.y}`,
    );
  });

  it('is deterministic for the same input', () => {
    const first = layoutTree(NODES, EDGES, 1);
    const second = layoutTree(NODES, EDGES, 1);
    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
  });

  it('ignores edges whose endpoints are not in the node list', () => {
    const layout = layoutTree(NODES, [{ from: 'root', to: 'ghost' }], 1);
    expect(layout.edges).toHaveLength(0);
  });

  it('survives a prerequisite cycle without recursing forever', () => {
    const cyclic = [node('a', 0, ['b']), node('b', 0, ['a'])];
    const layout = layoutTree(cyclic, [{ from: 'a', to: 'b' }], 1);
    expect(layout.nodes).toHaveLength(2);
  });
});
