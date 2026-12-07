import { describe, expect, it } from 'vitest';
import { researchPercent } from '../research-progress';

describe('P067-arbol research progress', () => {
  it('is 0% with nothing purchased', () => {
    expect(researchPercent(0, 11)).toBe(0);
  });

  it('is 50% at half the tree', () => {
    expect(researchPercent(5, 10)).toBe(50);
  });

  it('is 100% when everything is purchased', () => {
    expect(researchPercent(11, 11)).toBe(100);
  });

  it('rounds to the nearest integer', () => {
    expect(researchPercent(1, 3)).toBe(33);
    expect(researchPercent(2, 3)).toBe(67);
  });

  it('is 0% for an empty era instead of NaN', () => {
    expect(researchPercent(0, 0)).toBe(0);
  });

  it('clamps impossible values', () => {
    expect(researchPercent(-1, 10)).toBe(0);
    expect(researchPercent(12, 11)).toBe(100);
  });
});
