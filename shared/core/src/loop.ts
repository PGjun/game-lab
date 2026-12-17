import { frameDone, perfKey, perfOn, perfStop } from "./perf";

/** 매 프레임 update(dt초)를 부른다. 돌려준 함수를 부르면 멈춘다. 개발 서버에서 F2 로 프레임 시간을 잰다 (perf.ts) */
export function startLoop(update: (dt: number) => void): () => void {
  perfKey();
  let last = performance.now();
  let id = 0;
  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    const gap = now - last;
    last = now;
    if (perfOn()) {
      const t0 = performance.now();
      update(dt);
      frameDone(gap, performance.now() - t0, now);
    } else update(dt);
    id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(id);
    perfStop();
  };
}
