import { describe, it, expect } from 'vitest';
import { generateWorld } from '../generator';

describe('generateWorld green terrain', () => {
  it('produces at least 15% green terrain for 20 seeds', () => {
    let minGreenPct = 1;
    for (let seed = 1; seed <= 20; seed++) {
      const w = generateWorld({ seed });
      let green = 0;
      for (const t of w.tiles) {
        if (t && (t.t === 'GRASS' || t.t === 'FOREST')) green++;
      }
      const pct = green / (w.W * w.H);
      if (pct < minGreenPct) minGreenPct = pct;
    }
    expect(minGreenPct).toBeGreaterThanOrEqual(0.15);
  });

  it('produces more grass than sand for most seeds', () => {
    let grassWins = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const w = generateWorld({ seed });
      let grass = 0;
      let sand = 0;
      for (const t of w.tiles) {
        if (!t) continue;
        if (t.t === 'GRASS' || t.t === 'FOREST') grass++;
        if (t.t === 'SAND') sand++;
      }
      if (grass > sand) grassWins++;
    }
    expect(grassWins).toBeGreaterThanOrEqual(18); // 90% of seeds
  });
});
