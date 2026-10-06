import type { Faction } from '../core/state';

export function makeFaction(name: string, factions: Faction[], nextId: number): Faction {
  const hue = (nextId * 137.5) % 360;
  const f: Faction = {
    id: nextId,
    name: name || `Clan ${nextId}`,
    color: `hsl(${hue}, 65%, 55%)`,
    colorDark: `hsl(${hue}, 65%, 30%)`,
    food: 20,
    tech: 0,
    pop: 0,
    relations: {},
    extinct: false,
    homeX: 0,
    homeY: 0,
  };
  factions.push(f);
  return f;
}

export function relation(
  factions: Faction[],
  a: number,
  b: number,
): number {
  const fa = factions.find((f) => f.id === a);
  if (a === b) return 100;
  if (!fa) return 0;
  if (fa.relations[b] === undefined) fa.relations[b] = 0;
  return fa.relations[b] ?? 0;
}

export function setRelation(
  factions: Faction[],
  a: number,
  b: number,
  v: number,
): void {
  const fa = factions.find((f) => f.id === a);
  const fb = factions.find((f) => f.id === b);
  if (!fa || !fb) return;
  v = Math.max(-100, Math.min(100, v));
  fa.relations[b] = v;
  fb.relations[a] = v;
}

export function updateFactions(
  entities: import('../core/state').Entity[],
  factions: Faction[],
  dt: number,
): void {
  for (const f of factions) f.pop = 0;
  for (const e of entities) {
    const f = factions.find((ff) => ff.id === e.faction);
    if (f) f.pop += 1;
  }

  for (const f of factions) {
    if (f.pop === 0 && !f.extinct) {
      f.extinct = true;
    }
    if (f.extinct) continue;
    if (f.pop >= 2) {
      f.tech += f.pop * 0.005 * dt;
      f.food += f.pop * 0.02 * dt;
    }
  }

  // Diplomatic relations slowly relax to neutral.
  for (const a of factions) {
    for (const bId in a.relations) {
      const v = a.relations[bId];
      if (v === undefined) continue;
      const bIdNum = Number(bId);
      if (Math.abs(v) > 0) {
        a.relations[bIdNum] = v * (1 - 0.005 * dt);
      }
    }
  }

  // Random diplomatic events.
  if (Math.random() < 0.01 * dt) {
    const alive = factions.filter((f) => !f.extinct && f.pop >= 3);
    if (alive.length >= 2) {
      const aIndex = Math.floor(Math.random() * alive.length);
      const bIndex = Math.floor(Math.random() * alive.length);
      const a = alive[aIndex];
      const b = alive[bIndex];
      if (!a || !b || a === b) return;
      const r = relation(factions, a.id, b.id);
      if (r < -50 && Math.random() < 0.6) {
        setRelation(factions, a.id, b.id, 10);
      } else if (r > 25 && Math.random() < 0.4) {
        setRelation(factions, a.id, b.id, -60);
      }
    }
  }
}
