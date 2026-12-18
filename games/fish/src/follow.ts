import { SEND_HZ, type Vec } from "./types";

/** 보내는 간격 (ms) */
const GAP = 1000 / SEND_HZ;
/** 받은 때의 들쭉날쭉을 얼마나 믿나 (작을수록 고른 간격으로 본다) */
const TRUST = 0.15;
/** 이만큼 지난 때를 보여 준다 (ms): 받은 자리 두 개 사이를 고른 빠르기로 잇는다. 통신이 조금 들쭉날쭉해도 다음 자리가 이미 와 있게 두 간격 */
const DELAY = GAP * 2;
/** 받은 자리가 이만큼 띄엄띄엄 오면 그 사이 멈춰 있었던 것 (ms): 멈춘 자리에서 다시 출발하게 한다 */
const PAUSE = GAP * 3;

/**
 * 남(다른 사람·남이 모는 배)의 보이는 자리: 받은 자리를 시각과 함께 모아 두고, DELAY 전 자리를 앞뒤 두 자리 사이로 이어 보여 준다.
 * 받을 때마다 확 다가갔다 느려지는 "따라가기"와 달리 빠르기가 고르다 (밀리거나 울컥이지 않는다).
 * jump: 받은 자리가 이만큼 넘게 떨어지면 미끄러지지 않고 바로 옮긴다 (순간이동·되돌리기)
 */
export function createTrail(at: Vec, jump: number) {
  let marks: { t: number; x: number; y: number }[] = [{ t: performance.now() - DELAY, x: at.x, y: at.y }];
  /** 실제로 오는 간격 (보내는 쪽 프레임에 맞춰 조금씩 다르다), 마지막으로 받은 때 */
  let gap = GAP;
  let heard = -Infinity;
  return {
    /** 받은 자리 (같은 자리면 무시) */
    hear(x: number, y: number) {
      const now = performance.now();
      const last = marks[marks.length - 1];
      if (last.x === x && last.y === y) return;
      if (Math.hypot(x - last.x, y - last.y) > jump) {
        marks = [{ t: now - DELAY, x, y }];
        return;
      }
      const since = now - heard;
      heard = now;
      if (since > PAUSE || now - last.t > PAUSE) {
        // 섰다가 다시 움직이면: 선 자리에서 한 간격 전에 출발한 것으로 (긴 공백을 천천히 가로지르지 않게)
        marks.push({ t: now - GAP, x: last.x, y: last.y }, { t: now, x, y });
        return;
      }
      // 받은 때 대신 고른 간격으로 붙이고 받은 때 쪽으로 조금만 당긴다: 통신이 들쭉날쭉해도 빠르기가 고르다
      gap += (since - gap) * 0.1;
      const expect = last.t + gap;
      marks.push({ t: Math.max(now - DELAY * 0.75, expect + (now - expect) * TRUST), x, y });
    },
    /** 지금 보일 자리 */
    pos(): Vec {
      const t = performance.now() - DELAY;
      while (marks.length > 1 && marks[1].t <= t) marks.shift();
      const [a, b] = marks;
      if (!b || t <= a.t) return { x: a.x, y: a.y };
      const k = (t - a.t) / (b.t - a.t);
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    },
    /** 아직 가는 중 (마지막 받은 자리에 안 닿았다) */
    moving: () => marks.length > 1,
  };
}
export type Trail = ReturnType<typeof createTrail>;
