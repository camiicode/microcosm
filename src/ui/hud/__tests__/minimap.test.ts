import { describe, expect, it } from 'vitest';
import {
  MINIMAP_REFRESH_MS,
  downsampleTerrain,
  shouldRefreshMinimap,
} from '../minimap';

describe('downsampleTerrain', () => {
  it('returns an RGBA buffer of size x size', () => {
    const tiles = Array.from({ length: 100 }, () => ({ t: 'GRASS' as const }));
    const data = downsampleTerrain(tiles, 10, 10, 20);
    expect(data).toHaveLength(20 * 20 * 4);
    // Fully opaque.
    for (let i = 3; i < data.length; i += 4) expect(data[i]).toBe(255);
  });

  it('maps terrain types to distinct colours', () => {
    const tiles = [{ t: 'WATER' as const }, { t: 'FOREST' as const }];
    const data = downsampleTerrain(tiles, 2, 1, 2);
    const first = Array.from(data.slice(0, 4));
    const second = Array.from(data.slice(4, 8));
    expect(first).not.toEqual(second);
    // Water is the darker blue channel.
    expect(first[2]).toBeGreaterThan(first[0]!);
  });

  it('handles a missing tile as background instead of throwing', () => {
    const data = downsampleTerrain([null], 1, 1, 1);
    expect(Array.from(data)).toEqual([0, 12, 24, 255]);
  });
});

describe('shouldRefreshMinimap', () => {
  it('throttles to one repaint per interval', () => {
    expect(shouldRefreshMinimap(1000, 0)).toBe(true);
    expect(shouldRefreshMinimap(500, 0)).toBe(false);
    expect(shouldRefreshMinimap(1400, 400)).toBe(true);
    expect(MINIMAP_REFRESH_MS).toBe(1000);
  });
});
