// P065 — Deck of Decisions: the 30 world events.
//
// A card is not a menu of options any more (that model is retired,
// see src/cards/definitions.ts): the dealer imposes three cards and
// the player keeps the one that hurts least. The chosen card fires
// as a WORLD event after an invisible delay, so every effect here
// must change the plate itself — terrain, tile food, creatures,
// factions or settlements — with no new fields on Tile/WorldState
// (the RLE encoding and the sim stay untouched).
//
// The GDD's terrain vocabulary (Wasteland, Swamp, Plain, Desert,
// River, Coast) does not exist in the engine; effects map it onto
// the seven real types: Wasteland/Swamp/Desert/Coast → SAND,
// Plain → GRASS, River → WATER.

import type { Entity, Faction, GameState, Settlement, TerrainType } from '../core/state';

export type CardPolarity = 'positive' | 'negative';

/** Add or drain food on up to `count` tiles of the given terrains,
 *  optionally clustered around a settlement. `zero` also strips the
 *  tile's fertility (the permanent damage the deck talks about). */
export interface TileFoodEffect {
  kind: 'tileFood';
  mode: 'add' | 'zero';
  amount: number;
  count: number;
  terrain: TerrainType[];
  around: 'settlement' | 'random';
}

/** Convert up to `count` tiles from `from` to `to`. */
export interface TerrainPatchEffect {
  kind: 'terrainPatch';
  to: TerrainType;
  from: TerrainType[];
  count: number;
  around: 'settlement' | 'random';
}

/** Kill a fraction of the creatures of one settlement (its radius)
 *  or of one random living faction. */
export interface PopulationLossEffect {
  kind: 'populationLoss';
  fraction: number;
  scope: 'settlement' | 'faction';
}

/** Add to or multiply the stored food of the poorest / largest /
 *  every living faction. */
export interface FactionFoodEffect {
  kind: 'factionFood';
  mode: 'add' | 'multiply';
  amount: number;
  scope: 'poorest' | 'largest' | 'all';
}

/** Tech (the engine's only knowledge counter) of the largest
 *  faction or of all of them. */
export interface FactionTechEffect {
  kind: 'factionTech';
  mode: 'add' | 'multiply';
  amount: number;
  scope: 'largest' | 'all';
}

/** Push the relation value between a pair of factions. */
export interface RelationsEffect {
  kind: 'relations';
  value: number;
  pair: 'mostHostile' | 'closest';
}

/** Abandon one settlement (its villagers are left to wander). */
export interface SettlementLossEffect {
  kind: 'settlementLoss';
  scope: 'smallest' | 'largest';
}

/** Several effects in one card (e.g. impact + casualties). */
export interface CompositeEffect {
  kind: 'composite';
  effects: WorldEffect[];
}

export type WorldEffect =
  | TileFoodEffect
  | TerrainPatchEffect
  | PopulationLossEffect
  | FactionFoodEffect
  | FactionTechEffect
  | RelationsEffect
  | SettlementLossEffect
  | CompositeEffect;

export interface WorldEventCard {
  id: string;
  title: string;
  body: string;
  polarity: CardPolarity;
  effect: WorldEffect;
}

/** The 30-event deck. IDs and polarity are the contract; the
 *  wording and the numbers are balance material. */
export const WORLD_EVENTS: readonly WorldEventCard[] = [
  // --- Positive (10) ----------------------------------------
  {
    id: 'p01',
    title: 'La lluvia oportuna',
    body: 'Un frente húmedo cruza la placa y se detiene sobre las casas. El suelo bebe.',
    polarity: 'positive',
    effect: {
      kind: 'tileFood', mode: 'add', amount: 40, count: 25,
      terrain: ['GRASS', 'FOREST'], around: 'settlement',
    },
  },
  {
    id: 'p02',
    title: 'El filón',
    body: 'Un meteorito pequeño se entierra en la meseta. La roca que expone es más vieja que el plato.',
    polarity: 'positive',
    effect: {
      kind: 'terrainPatch', to: 'MOUNTAIN', from: ['SAND', 'GRASS'], count: 3,
      around: 'settlement',
    },
  },
  {
    id: 'p03',
    title: 'La cosecha doble',
    body: 'Las herramientas nuevas rinden más de lo previsto. Los graneros se llenan antes de tiempo.',
    polarity: 'positive',
    effect: { kind: 'factionFood', mode: 'add', amount: 30, scope: 'poorest' },
  },
  {
    id: 'p04',
    title: 'El árbol viejo',
    body: 'Un árbol centenario da fruto fuera de estación. Nadie recuerda haberlo plantado.',
    polarity: 'positive',
    effect: {
      kind: 'tileFood', mode: 'add', amount: 60, count: 4,
      terrain: ['GRASS', 'FOREST'], around: 'random',
    },
  },
  {
    id: 'p05',
    title: 'El invierno suave',
    body: 'Las heladas llegan tarde. Los que debían morir de hambre llegan vivos a la primavera.',
    polarity: 'positive',
    effect: { kind: 'factionFood', mode: 'add', amount: 25, scope: 'all' },
  },
  {
    id: 'p06',
    title: 'El río limpio',
    body: 'El agua arrastra sedimentos nuevos hasta la orilla. La arena se vuelve tierra.',
    polarity: 'positive',
    effect: {
      kind: 'tileFood', mode: 'add', amount: 30, count: 12,
      terrain: ['SAND'], around: 'random',
    },
  },
  {
    id: 'p07',
    title: 'El descubrimiento',
    body: 'Un niño encuentra una veta de sal y la trae en las manos. La noticia corre más rápido que él.',
    polarity: 'positive',
    effect: { kind: 'factionTech', mode: 'add', amount: 30, scope: 'largest' },
  },
  {
    id: 'p08',
    title: 'La tregua',
    body: 'Dos facciones dejan de matarse el tiempo suficiente para contar a sus muertos.',
    polarity: 'positive',
    effect: { kind: 'relations', value: 40, pair: 'mostHostile' },
  },
  {
    id: 'p09',
    title: 'El manantial',
    body: 'Brota agua en una zona seca. La primera hierba aparece en tres días.',
    polarity: 'positive',
    effect: {
      kind: 'terrainPatch', to: 'GRASS', from: ['SAND'], count: 8,
      around: 'settlement',
    },
  },
  {
    id: 'p10',
    title: 'La migración de aves',
    body: 'Las aves traen semillas en el plumaje. Donde se posan, el año siguiente hay pasto.',
    polarity: 'positive',
    effect: {
      kind: 'tileFood', mode: 'add', amount: 10, count: 12,
      terrain: ['GRASS', 'FOREST', 'SAND'], around: 'random',
    },
  },

  // --- Negative (20) ----------------------------------------
  {
    id: 'n01',
    title: 'El meteorito',
    body: 'El impacto se oye antes de verse. Cuando llega el polvo, la aldea ya no está donde estaba.',
    polarity: 'negative',
    effect: {
      kind: 'composite',
      effects: [
        {
          kind: 'terrainPatch', to: 'SAND', from: ['GRASS', 'FOREST'], count: 15,
          around: 'settlement',
        },
        { kind: 'populationLoss', fraction: 0.2, scope: 'settlement' },
      ],
    },
  },
  {
    id: 'n02',
    title: 'La nube radiactiva',
    body: 'Un frente tóxico se desplaza con el viento. Lo que toca deja de crecer para siempre.',
    polarity: 'negative',
    effect: {
      kind: 'composite',
      effects: [
        {
          kind: 'terrainPatch', to: 'SAND', from: ['GRASS', 'FOREST'], count: 20,
          around: 'random',
        },
        {
          kind: 'tileFood', mode: 'zero', amount: 0, count: 20,
          terrain: ['GRASS'], around: 'random',
        },
      ],
    },
  },
  {
    id: 'n03',
    title: 'La jauría',
    body: 'Los lobos bajan del bosque en fila. No buscan comida: buscan el olor del poblado.',
    polarity: 'negative',
    effect: { kind: 'populationLoss', fraction: 0.5, scope: 'settlement' },
  },
  {
    id: 'n04',
    title: 'La plaga',
    body: 'La enfermedad viaja por los caminos que ellos mismos abrieron. Tose el que llega.',
    polarity: 'negative',
    effect: { kind: 'populationLoss', fraction: 0.35, scope: 'faction' },
  },
  {
    id: 'n05',
    title: 'La sequía',
    body: 'Cuarenta días sin lluvia. El río es un hilo y el grano, polvo.',
    polarity: 'negative',
    effect: {
      kind: 'tileFood', mode: 'add', amount: -40, count: 30,
      terrain: ['GRASS'], around: 'settlement',
    },
  },
  {
    id: 'n06',
    title: 'La inundación',
    body: 'El río se desborda de noche. Al amanecer hay agua donde había puertas.',
    polarity: 'negative',
    effect: {
      kind: 'composite',
      effects: [
        {
          kind: 'terrainPatch', to: 'WATER', from: ['SAND', 'GRASS'], count: 25,
          around: 'settlement',
        },
        { kind: 'populationLoss', fraction: 0.3, scope: 'settlement' },
      ],
    },
  },
  {
    id: 'n07',
    title: 'El terremoto',
    body: 'La placa se parte como un hueso viejo. La montaña se sienta y el edificio principal cae.',
    polarity: 'negative',
    effect: {
      kind: 'composite',
      effects: [
        {
          kind: 'terrainPatch', to: 'SAND', from: ['MOUNTAIN'], count: 10,
          around: 'random',
        },
        { kind: 'settlementLoss', scope: 'largest' },
      ],
    },
  },
  {
    id: 'n08',
    title: 'El incendio',
    body: 'Un rayo cae en el bosque seco. El fuego camina más rápido que cualquier criatura.',
    polarity: 'negative',
    effect: {
      kind: 'terrainPatch', to: 'SAND', from: ['FOREST'], count: 18, around: 'random',
    },
  },
  {
    id: 'n09',
    title: 'La hambruna',
    body: 'Las reservas se agotan antes de la cosecha. Los que guardaban para el invierno ya no guardan.',
    polarity: 'negative',
    effect: { kind: 'factionFood', mode: 'multiply', amount: 0.5, scope: 'largest' },
  },
  {
    id: 'n10',
    title: 'El colapso',
    body: 'Un asentamiento pierde a su líder y con él la costumbre de obedecer.',
    polarity: 'negative',
    effect: {
      kind: 'composite',
      effects: [
        { kind: 'populationLoss', fraction: 0.3, scope: 'settlement' },
        { kind: 'factionTech', mode: 'add', amount: -30, scope: 'largest' },
      ],
    },
  },
  {
    id: 'n11',
    title: 'La escasez de minerales',
    body: 'Las vetas se agotan sin aviso. Las herramientas se reparan una vez y luego se guardan.',
    polarity: 'negative',
    effect: { kind: 'factionTech', mode: 'multiply', amount: 0.8, scope: 'largest' },
  },
  {
    id: 'n12',
    title: 'El invierno duro',
    body: 'Las heladas llegan temprano y no se van. El pasto queda debajo de una capa que no cede.',
    polarity: 'negative',
    effect: {
      kind: 'tileFood', mode: 'add', amount: -30, count: 30,
      terrain: ['GRASS'], around: 'random',
    },
  },
  {
    id: 'n13',
    title: 'La guerra',
    body: 'Dos facciones rompen la tregua por una frontera que nadie puede señalar en el mapa.',
    polarity: 'negative',
    effect: { kind: 'relations', value: -80, pair: 'closest' },
  },
  {
    id: 'n14',
    title: 'La migración forzada',
    body: 'Una facción huye de un territorio hostil. El asentamiento más pequeño se abandona sin ceremonia.',
    polarity: 'negative',
    effect: { kind: 'settlementLoss', scope: 'smallest' },
  },
  {
    id: 'n15',
    title: 'La contaminación',
    body: 'Un asentamiento industrial vierte en su propio río. El agua se vuelve un color que no tiene nombre.',
    polarity: 'negative',
    effect: {
      kind: 'tileFood', mode: 'zero', amount: 0, count: 12,
      terrain: ['GRASS', 'SAND'], around: 'settlement',
    },
  },
  {
    id: 'n16',
    title: 'El eclipse',
    body: 'El sol no calienta este año. Los cultivos esperan una luz que llega tarde y débil.',
    polarity: 'negative',
    effect: {
      kind: 'tileFood', mode: 'add', amount: -20, count: 400,
      terrain: ['GRASS', 'FOREST'], around: 'random',
    },
  },
  {
    id: 'n17',
    title: 'El depredador',
    body: 'Una especie nueva aparece en la región más poblada. Aprende rápido dónde están las crías.',
    polarity: 'negative',
    effect: { kind: 'populationLoss', fraction: 0.25, scope: 'faction' },
  },
  {
    id: 'n18',
    title: 'La sequía del conocimiento',
    body: 'Los ancianos mueren sin transmitir lo que sabían. Las tablillas se leen sin entenderlas.',
    polarity: 'negative',
    effect: { kind: 'factionTech', mode: 'multiply', amount: 0.5, scope: 'all' },
  },
  {
    id: 'n19',
    title: 'La tormenta',
    body: 'Un vendaval arrasa la costa. La arena entra en las casas y se queda.',
    polarity: 'negative',
    effect: {
      kind: 'composite',
      effects: [
        {
          kind: 'terrainPatch', to: 'SAND', from: ['GRASS'], count: 10,
          around: 'random',
        },
        {
          kind: 'tileFood', mode: 'add', amount: -40, count: 20,
          terrain: ['SAND'], around: 'random',
        },
      ],
    },
  },
  {
    id: 'n20',
    title: 'El silencio',
    body: 'La facción más grande deja de reproducirse. Nadie lo decide; simplemente ya no ocurre.',
    polarity: 'negative',
    effect: { kind: 'populationLoss', fraction: 0.2, scope: 'faction' },
  },
];

/** Lookup used by the deck, the scheduler and the save filter. */
export const WORLD_EVENT_BY_ID: ReadonlyMap<string, WorldEventCard> = new Map(
  WORLD_EVENTS.map((card) => [card.id, card]),
);

export function getEventCard(id: string): WorldEventCard | null {
  return WORLD_EVENT_BY_ID.get(id) ?? null;
}

// --- Applying an effect --------------------------------------

interface Point {
  x: number;
  y: number;
}

function livingFactions(state: GameState): Faction[] {
  return state.factions.filter((f) => !f.extinct);
}

function citySettlements(state: GameState): Settlement[] {
  return state.settlements.filter((s) => s.kind === 'capital' || s.kind === 'outpost');
}

/** Center of a random settlement, or the middle of the plate when
 *  the faction has not built one yet. */
function settlementCenter(state: GameState, rng: () => number): Point {
  const list = citySettlements(state);
  if (list.length === 0) {
    return { x: state.world.W / 2, y: state.world.H / 2 };
  }
  return list[Math.floor(rng() * list.length)] ?? list[0]!;
}

/** Where a "near a settlement" effect should happen: a real
 *  settlement when one exists, otherwise nowhere in particular, so
 *  an early card still touches the plate instead of missing it. */
function effectCenter(
  state: GameState,
  around: 'settlement' | 'random',
  rng: () => number,
): Point | null {
  if (around !== 'settlement') return null;
  if (citySettlements(state).length === 0) return null;
  return settlementCenter(state, rng);
}

/** Indices of tiles matching `terrain`, optionally within `radius`
 *  of `center`. */
function tileIndices(
  state: GameState,
  terrain: readonly TerrainType[],
  center: Point | null,
  radius: number,
): number[] {
  const { W, H, tiles } = state.world;
  const out: number[] = [];
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    if (!t || !terrain.includes(t.t)) continue;
    if (center) {
      const x = i % W;
      const y = Math.floor(i / W);
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (Math.hypot(x - center.x, y - center.y) > radius) continue;
    }
    out.push(i);
  }
  return out;
}

/** Pick up to `count` distinct indices out of `pool` in random order. */
function sample(pool: readonly number[], count: number, rng: () => number): number[] {
  const copy = [...pool];
  const out: number[] = [];
  while (out.length < count && copy.length > 0) {
    const idx = Math.floor(rng() * copy.length);
    const [picked] = copy.splice(idx, 1);
    if (picked !== undefined) out.push(picked);
  }
  return out;
}

function killFraction(
  state: GameState,
  candidates: readonly Entity[],
  fraction: number,
  rng: () => number,
): number {
  if (candidates.length === 0) return 0;
  const count = Math.max(1, Math.min(candidates.length, Math.round(candidates.length * fraction)));
  const pool = [...candidates];
  const killed = new Set<number>();
  while (killed.size < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    const [picked] = pool.splice(idx, 1);
    if (picked) killed.add(picked.id);
  }
  state.entities = state.entities.filter((e) => !killed.has(e.id));
  return killed.size;
}

function biggestFaction(state: GameState, key: 'food' | 'tech'): Faction | null {
  const list = livingFactions(state);
  if (list.length === 0) return null;
  return list.reduce((best, f) => (f[key] > best[key] ? f : best), list[0]!);
}

function smallestFaction(state: GameState): Faction | null {
  const list = livingFactions(state);
  if (list.length === 0) return null;
  return list.reduce((best, f) => (f.food < best.food ? f : best), list[0]!);
}

/** Apply one world effect in place. Returns a short Spanish summary
 *  for the event log (the card's title is added by the caller). */
export function applyWorldEffect(
  state: GameState,
  effect: WorldEffect,
  rng: () => number = Math.random,
): string {
  switch (effect.kind) {
    case 'tileFood': {
      const center = effectCenter(state, effect.around, rng);
      const pool = tileIndices(state, effect.terrain, center, 6);
      const picked = sample(pool, effect.count, rng);
      for (const idx of picked) {
        const tile = state.world.tiles[idx];
        if (!tile) continue;
        if (effect.mode === 'zero') {
          tile.food = 0;
          tile.fertile = false;
        } else {
          tile.food = Math.max(0, Math.round(tile.food + effect.amount));
        }
      }
      if (picked.length === 0) return 'la placa no ofrece terreno donde actuar';
      return effect.mode === 'zero'
        ? `${picked.length} casillas quedan yermas`
        : `${picked.length} casillas ${effect.amount >= 0 ? 'ganan' : 'pierden'} ${Math.abs(effect.amount)} de comida`;
    }

    case 'terrainPatch': {
      const center = effectCenter(state, effect.around, rng);
      const pool = tileIndices(state, effect.from, center, 6);
      const picked = sample(pool, effect.count, rng);
      for (const idx of picked) {
        const tile = state.world.tiles[idx];
        if (!tile) continue;
        tile.t = effect.to;
        tile.food = 0;
        tile.degradation = 0;
        tile.fertile = effect.to === 'GRASS' || effect.to === 'FOREST';
      }
      if (picked.length === 0) return 'la placa no ofrece terreno donde actuar';
      return `${picked.length} casillas pasan a ${effect.to}`;
    }

    case 'populationLoss': {
      if (effect.scope === 'faction') {
        const list = livingFactions(state);
        const faction = list[Math.floor(rng() * list.length)] ?? list[0];
        if (!faction) return 'no queda población que perder';
        const members = state.entities.filter((e) => e.faction === faction.id);
        const killed = killFraction(state, members, effect.fraction, rng);
        return `${killed} criaturas de ${faction.name} no despiertan`;
      }
      const center = settlementCenter(state, rng);
      const near = state.entities.filter(
        (e) => Math.hypot(e.x - center.x, e.y - center.y) <= 8,
      );
      const killed = killFraction(state, near, effect.fraction, rng);
      return `${killed} criaturas mueren junto al asentamiento`;
    }

    case 'factionFood': {
      const targets =
        effect.scope === 'all'
          ? livingFactions(state)
          : [effect.scope === 'largest' ? biggestFaction(state, 'food') : smallestFaction(state)]
              .filter((f): f is Faction => f !== null);
      if (targets.length === 0) return 'no hay facciones que alimentar';
      for (const f of targets) {
        f.food =
          effect.mode === 'multiply'
            ? Math.max(0, Math.round(f.food * effect.amount))
            : Math.max(0, Math.round(f.food + effect.amount));
      }
      return effect.mode === 'multiply'
        ? `las reservas de ${targets.map((f) => f.name).join(', ')} caen a ${targets.map((f) => Math.round(f.food)).join(', ')}`
        : `${targets.map((f) => f.name).join(', ')} ${effect.amount >= 0 ? 'ganan' : 'pierden'} ${Math.abs(effect.amount)} de comida`;
    }

    case 'factionTech': {
      const targets =
        effect.scope === 'all'
          ? livingFactions(state)
          : [biggestFaction(state, 'tech')].filter((f): f is Faction => f !== null);
      if (targets.length === 0) return 'no hay facciones que aprender';
      for (const f of targets) {
        f.tech =
          effect.mode === 'multiply'
            ? Math.max(0, Math.round(f.tech * effect.amount))
            : Math.max(0, Math.round(f.tech + effect.amount));
      }
      return `el conocimiento de ${targets.map((f) => f.name).join(', ')} cambia`;
    }

    case 'relations': {
      const list = livingFactions(state);
      if (list.length < 2) return 'no hay dos facciones que se miren';
      let a: Faction | undefined;
      let b: Faction | undefined;
      if (effect.pair === 'closest') {
        let bestDist = Infinity;
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            const fa = list[i]!;
            const fb = list[j]!;
            const d = Math.hypot(fa.homeX - fb.homeX, fa.homeY - fb.homeY);
            if (d < bestDist) {
              bestDist = d;
              a = fa;
              b = fb;
            }
          }
        }
      } else {
        let lowest = Infinity;
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            const fa = list[i]!;
            const fb = list[j]!;
            const rel = fa.relations[fb.id] ?? 0;
            if (rel < lowest) {
              lowest = rel;
              a = fa;
              b = fb;
            }
          }
        }
      }
      if (!a || !b) return 'no hay dos facciones que se miren';
      a.relations[b.id] = effect.value;
      b.relations[a.id] = effect.value;
      return `${a.name} y ${b.name} quedan en relación ${effect.value}`;
    }

    case 'settlementLoss': {
      const list = citySettlements(state);
      if (list.length === 0) return 'no hay asentamiento que perder';
      const target = list.reduce((best, s) =>
        effect.scope === 'largest'
          ? (s.pop > best.pop ? s : best)
          : (s.pop < best.pop ? s : best),
      list[0]!);
      state.settlements = state.settlements.filter((s) => s.id !== target.id);
      return `se abandona el asentamiento de ${target.x},${target.y}`;
    }

    case 'composite': {
      const parts: string[] = [];
      for (const inner of effect.effects) {
        parts.push(applyWorldEffect(state, inner, rng));
      }
      return parts.join('; ');
    }
  }
}
