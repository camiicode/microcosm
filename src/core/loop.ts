export function startLoop(
  tick: (now: number) => void,
): () => void {
  let animId = 0;

  const tickFrame = (now: number): void => {
    tick(now);
    animId = requestAnimationFrame(tickFrame);
  };

  animId = requestAnimationFrame(tickFrame);
  return () => {
    if (animId) cancelAnimationFrame(animId);
  };
}
