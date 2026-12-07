/** 매 프레임 update(dt초)를 부른다. 돌려준 함수를 부르면 멈춘다. */
export function startLoop(update: (dt: number) => void): () => void {
  let last = performance.now();
  let id = 0;
  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    update(dt);
    id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}
