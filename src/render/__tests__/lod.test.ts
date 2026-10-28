import { describe, it, expect } from 'vitest';
import {
  computeLodLevel,
  LOD_TACTICAL_THRESHOLD,
} from '../canvas';

describe('computeLodLevel', () => {
  it('detail at zoom 2.0', () => {
    expect(computeLodLevel(2.0)).toBe('detail');
  });

  it('detail at the 1.5 boundary (inclusive)', () => {
    expect(computeLodLevel(1.5)).toBe('detail');
  });

  it('tactical just below the boundary', () => {
    expect(computeLodLevel(1.4999)).toBe('tactical');
  });

  it('tactical at fit-zoom from P062-a', () => {
    expect(computeLodLevel(0.83)).toBe('tactical');
  });

  it('detail at max zoom 4', () => {
    expect(computeLodLevel(4)).toBe('detail');
  });

  it('threshold constant equals 1.5', () => {
    expect(LOD_TACTICAL_THRESHOLD).toBe(1.5);
  });
});
