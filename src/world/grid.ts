/** Grid-row-major index helper: indexWorld(y, x, W) => y * W + x. */
export function indexWorld(y: number, x: number, W: number): number {
  return y * W + x;
}
