import { boxBack, boxFront, coin, coinHeap } from "./boxart";
import { type Ctx, oval, TAU, twinkle } from "./paint";
import { GRADES } from "./prizeart";
import type { BoxSound } from "./boxsound";

/**
 * 상자 여는 장면 (시안에서 고른 것: 선물상자 · 톡톡 · 새는 빛): 상자가 떨어져 통통 → 세 번 두드릴 때마다 뚜껑이 들리고 틈의 빛 색이 오른다 → 열리며 동전이 솟는다.
 * 납작한 도형만 그린다 (번짐·흐림 없음). 열려 있을 때만 매 프레임 돈다.
 */
const SIZE = 340;
const FLOOR = 262;
const SCALE = 2.5;
/** 떨어지는 시간 · 두드릴 수 있게 되는 때 · 뚜껑이 튀는 시간 (초) */
const DROP = 0.5;
const READY = DROP + 0.12;
const LID = 0.24;
/** 두드리는 수 · 한 번 두드린 흔들림 길이 */
const TAPS = 3;
const TAP = 0.3;
/** 얼마나 나왔나(단계)마다: 빛 색 (뽑기 등급 색과 같다) · 솟는 동전 수 */
const LIGHT = ["#fff3cf", ...GRADES.map((g) => g.main)];
const COINS = [9, 14, 22, 34, 54];

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (v: number) => 1 - (1 - clamp(v)) ** 3;

type Bit = { x: number; vx: number; vy: number; spin: number; r: number; wait: number };
/** tier: 나온 돈의 단계 (-1 = 서버 답을 기다리는 중: 아직 못 두드린다) · from: 시작한 때 (0 = 다음 프레임부터) · opened: 열린 때 */
type Run = { kind: number; tier: number; from: number; landed: boolean; taps: number[]; opened: number; bits: Bit[] };

export function createBoxScene(canvas: HTMLCanvasElement, sound: BoxSound, onOpen: () => void) {
  const c: Ctx = canvas.getContext("2d")!;
  let run: Run | null = null;

  function openNow(r: Run, now: number) {
    r.opened = now;
    r.bits = Array.from({ length: COINS[r.tier] }, () => ({
      x: (Math.random() - 0.5) * 70, vx: (Math.random() - 0.5) * 300, vy: -(300 + Math.random() * 260),
      spin: Math.random() * TAU, r: 8 + Math.random() * 5, wait: Math.random() * (0.1 + r.tier * 0.12),
    }));
    sound.open(r.tier);
    onOpen();
  }

  return {
    start(kind: number) {
      run = { kind, tier: -1, from: 0, landed: false, taps: [], opened: 0, bits: [] };
    },
    /** 서버 답: 나온 돈의 단계 */
    set(tier: number) {
      if (run) run.tier = tier;
    },
    stop() {
      run = null;
    },
    /** 상자 두드리기 */
    tap(now: number) {
      if (!run || run.opened || run.tier < 0 || !run.from || now - run.from < READY || run.taps.length >= TAPS) return;
      run.taps.push(now);
      sound.tap(Math.round((run.tier * run.taps.length) / TAPS) + run.taps.length - 1);
    },
    frame(now: number) {
      if (!run) return;
      run.from ||= now;
      const px = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1));
      if (!px) return;
      if (canvas.width !== px) canvas.width = canvas.height = px;
      c.setTransform(px / SIZE, 0, 0, px / SIZE, 0, 0);
      c.clearRect(0, 0, SIZE, SIZE);
      const e = now - run.from;
      if (!run.landed && e >= DROP * 0.62) {
        run.landed = true;
        sound.land();
      }
      if (!run.opened && run.taps.length >= TAPS && now - run.taps[TAPS - 1] >= TAP * 0.6) openNow(run, now);
      const o = run.opened ? now - run.opened : -1;

      // 떨어지기: 닿으면 눌렸다 한 번 튄다
      let y = 0;
      let squash = 0;
      let tilt = 0;
      let gap = 0;
      const n = run.taps.length;
      if (o < 0) {
        const f = e / DROP;
        if (f < 0.62) y = -FLOOR * (1 - (f / 0.62) ** 2);
        else if (f < 1) y = -26 * Math.sin(((f - 0.62) / 0.38) * Math.PI);
        if (f >= 0.6) squash = 0.2 * Math.max(0, 1 - (f - 0.6) * 5);
        if (e > READY) {
          // 두드릴 때마다 움찔하고 틈이 벌어진다. 기다리는 동안은 숨 쉬듯
          const p = n ? clamp((now - run.taps[n - 1]) / TAP) : 1;
          tilt = Math.sin(p * TAU * 1.5) * 0.16 * (1 - p) * (n % 2 ? 1 : -1);
          squash = 0.2 * Math.max(0, 1 - p * 3) + (p >= 1 ? 0.022 * (1 + Math.sin(now * 5)) : 0);
          if (n) {
            y = -12 * Math.sin(p * Math.PI);
            gap = n * 1.7 + 3.2 * Math.sin(p * Math.PI) + 0.3 * Math.sin(now * 14);
          }
        }
      } else squash = 0.16 * Math.max(0, 1 - o * 5) - 0.1 * Math.max(0, 1 - Math.abs(o - 0.25) * 6);
      const color = LIGHT[o >= 0 ? run.tier : n ? Math.round((run.tier * n) / TAPS) : 0];
      const mouth = FLOOR + y - 31 * SCALE;

      // 상자보다 조금 큰 희미한 동그라미 하나 (상자가 튀어도 제자리)
      if (e > READY) {
        c.globalAlpha = 0.16 * clamp((e - READY) * 4);
        oval(c, SIZE / 2, FLOOR - 27 * SCALE, 100, 100, color);
        c.globalAlpha = 1;
      }
      oval(c, SIZE / 2, FLOOR + 2, 74 * (1 + y / 500), 10, "rgba(16,20,40,0.35)");
      c.save();
      c.translate(SIZE / 2, FLOOR + y);
      c.rotate(tilt);
      c.scale(SCALE * (1 + squash * 0.7), SCALE * (1 - squash));
      const lid = o < 0 ? 0 : easeOut(o / LID);
      boxBack(c, run.kind, lid);
      if (lid >= 0.6) coinHeap(c, 5 + run.tier * 2);
      boxFront(c, run.kind, lid, gap, color);
      c.restore();

      if (o < 0) {
        // 남은 횟수
        if (e > READY) for (let i = 0; i < TAPS; i++) oval(c, SIZE / 2 + (i - 1) * 24, 306, 7, 7, i < n ? color : "rgba(255,255,255,0.3)");
        return;
      }
      for (const b of run.bits) {
        const t = o - b.wait;
        const by = mouth + b.vy * t + 460 * t * t;
        if (t < 0 || by > SIZE + 20) continue;
        coin(c, SIZE / 2 + b.x + b.vx * t, by, b.r, Math.cos(b.spin + t * 9));
      }
      // 큰돈: 반짝이
      if (run.tier >= 2) for (let i = 0; i < run.tier * 3; i++) {
        const p = (o * 0.9 + i * 0.37) % 1;
        const a = i * 2.4;
        twinkle(c, SIZE / 2 + Math.cos(a) * (70 + (i % 4) * 22), mouth - 14 + Math.sin(a) * (58 + (i % 3) * 20), 9 * Math.sin(p * Math.PI), "#fffbe8");
      }
    },
  };
}
