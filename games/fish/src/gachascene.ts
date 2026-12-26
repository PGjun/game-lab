import { screenDpr } from "./camera";
import { THEMES } from "./gacha";
import { capsule, CAPSULE_R, hidden, HOLE, machine, TRAY } from "./gachamachine";
import { box, type Ctx, oval, TAU } from "./paint";
import { GRADES, lookOf } from "./prizeart";
import { createStageKid, type StageLook } from "./stagekid";

/**
 * 뽑기 장면: 어항 기계(gachamachine.ts) 곁에 내가 서 있다 (시안 gacha-draw 에서 옮김).
 * 손잡이가 돌고 물이 소용돌이친다 → ? 비닐이 씌워진 캡슐이 굴러 나온다 → 가운데로 커지며 비닐이 사라지고 흔들린다 (흔들릴 때마다 등급 색으로 오른다) → 열린다.
 */
export const W = 372;
export const H = 320;
const GROUND = 288;
const MACHINE = { x: 244, y: GROUND };
const KID = { x: 82, y: GROUND - 2, s: 2 };
/** 장면 길이 (초) */
const SPIN = 1.25;
const DROP = 0.7;
const ZOOM = 0.35;
const SHAKE = 0.5;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (v: number) => 1 - (1 - clamp(v)) ** 3;
/** 살짝 넘쳤다 돌아오는 커지기 */
const pop = (v: number) => {
  const k = clamp(v) - 1;
  // 시작할 때 소수 끝자리로 음수가 되면 원을 못 그려 멈춘다
  return Math.max(0, 1 + 2.7 * k ** 3 + 1.7 * k ** 2);
};

function backdrop(c: Ctx, t: number) {
  c.fillStyle = "#d4eef6";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#8fd3ea";
  c.fillRect(0, 176, W, 60);
  c.strokeStyle = "#c9edf7";
  c.lineWidth = 2;
  c.lineCap = "round";
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const x = 20 + i * 66 + Math.sin(t * 0.8 + i) * 5;
    const y = 190 + (i % 3) * 12;
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 9, y - 4, x + 18, y);
  }
  c.stroke();
  // 파도가 닿는 모래사장
  c.fillStyle = "#f3e0b2";
  c.beginPath();
  c.moveTo(0, 228);
  for (let x = 0; x <= W; x += 62) c.quadraticCurveTo(x + 31, 222 + Math.sin(t + x) * 3, x + 62, 228);
  c.lineTo(W + 62, H);
  c.lineTo(0, H);
  c.fill();
}

/** 뒤에서 퍼지는 빛살 */
function rays(c: Ctx, t: number, color: string, n: number, len: number) {
  c.fillStyle = color;
  c.save();
  c.rotate(t * 0.35);
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n;
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a - 0.13) * len, Math.sin(a - 0.13) * len);
    c.lineTo(Math.cos(a + 0.13) * len, Math.sin(a + 0.13) * len);
  }
  c.fill();
  c.restore();
}

type Bit = { a: number; v: number; spin: number; color: string };
export type SceneSound = { turn(): void; drop(): void; shake(k: number): void; open(grade: number): void };

/** theme: 지금 연 테마 번호 (상품과 기계 색) */
export function createScene(canvas: HTMLCanvasElement, sound: SceneSound, theme: () => number, onOpen: (prize: number) => void) {
  const prizes = () => THEMES[theme()].prizes;
  const ctx = canvas.getContext("2d")!;
  /** 뽑는 중: 상품 · 등급 · 시작 시각 · 열린 시각(0 = 아직) */
  let run: { prize: number; grade: number; from: number; opened: number; cue: number; bits: Bit[] } | null = null;
  let swirl = 0;
  /** 기계 곁의 나 · 뽑은 것을 걸친 모습 */
  const drawMe = createStageKid();
  const drawShown = createStageKid();
  const openAt = (grade: number) => SPIN + DROP + ZOOM + SHAKE * (grade + 1);

  function openNow(now: number) {
    if (!run || run.opened) return;
    run.opened = now;
    // 일찍 눌러도 앞 장면이 다 지난 것으로 친다
    run.from = now - openAt(run.grade);
    const colors = [GRADES[run.grade].main, "#ffffff", "#ff8fc7", "#7cc8ff"];
    run.bits = Array.from({ length: [10, 22, 38, 60][run.grade] }, (_, i) => ({ a: Math.random() * TAU, v: 90 + Math.random() * 190, spin: Math.random() * 9, color: colors[i % colors.length] }));
    sound.open(run.grade);
    onOpen(run.prize);
  }

  /** 소리는 장면이 바뀌는 때마다 한 번 */
  function cues(e: number, grade: number) {
    const marks: [number, () => void][] = [[0, sound.turn], [SPIN + DROP * 0.45, sound.drop]];
    for (let k = 0; k <= grade; k++) marks.push([SPIN + DROP + ZOOM + SHAKE * k, () => sound.shake(k)]);
    while (run && run.cue < marks.length && e >= marks[run.cue][0]) marks[run.cue++][1]();
  }

  function reveal(c: Ctx, now: number, dt: number, me: StageLook) {
    if (!run) return;
    const e = now - run.from - SPIN - DROP;
    if (e < 0) return;
    const { grade } = run;
    const legend = grade === GRADES.length - 1;
    c.fillStyle = `rgba(38,52,86,${0.66 * clamp(e / ZOOM)})`;
    c.fillRect(0, 0, W, H);
    const cx = W / 2;
    const cy = 168;
    if (!run.opened) {
      const k = easeOut(e / ZOOM);
      const s = Math.max(0, e - ZOOM);
      const step = Math.min(grade, Math.floor(s / SHAKE));
      const p = (s % SHAKE) / SHAKE;
      const x = MACHINE.x + TRAY.x + (cx - MACHINE.x - TRAY.x) * k;
      const y = MACHINE.y + TRAY.y + (cy - MACHINE.y - TRAY.y) * k;
      const lift = s > 0 ? Math.sin(p * Math.PI) * 10 : 0;
      if (step > 0) {
        c.save();
        c.translate(x, y);
        c.globalAlpha = 0.35;
        rays(c, now, GRADES[step].main, 10, 110 + step * 40);
        c.restore();
      }
      const r = CAPSULE_R + 33.5 * k;
      capsule(c, x, y - lift, r * (1 + step * 0.06), step, s > 0 ? Math.sin(p * TAU * 2) * 0.3 * (1 - p) : 0);
      hidden(c, x, y, r, 0, 1 - e / ZOOM);
      return;
    }
    const o = now - run.opened;
    const col = GRADES[grade];
    c.save();
    c.translate(cx, cy);
    if (grade > 0) {
      c.globalAlpha = legend ? 0.55 : 0.3;
      rays(c, now, col.main, legend ? 14 : 10, 260 * easeOut(o * 2));
      c.globalAlpha = 1;
    }
    oval(c, 0, 0, 92 * pop(o * 3), 92 * pop(o * 3), col.pale);
    if (o < 0.4) {
      c.globalAlpha = 1 - o / 0.4;
      capsule(c, 0, 0, 46, grade, 0, easeOut(o / 0.4));
      c.globalAlpha = 1;
    }
    for (const b of run.bits) {
      const life = o / 1.6;
      if (life >= 1) break;
      const d = b.v * easeOut(life);
      c.save();
      c.globalAlpha = 1 - life;
      c.translate(Math.cos(b.a) * d, Math.sin(b.a) * d + o * o * 60);
      c.rotate(b.spin + o * 5);
      box(c, -3.5, -2, 7, 4, 1.2, b.color);
      c.restore();
    }
    // 상품을 걸친 내 모습 (낚싯대는 손에 든다)
    const size = 2.9 * pop(o * 2.6);
    if (size > 0.05) {
      c.translate(0, 66);
      c.scale(size, size);
      const p = prizes()[run.prize];
      drawShown(c, lookOf(p, me.color), now, dt, { look: { x: Math.sin(now * 0.8) * 0.6, y: 0.3 }, rod: p.slot === "rodSkin" });
    }
    c.restore();
  }

  return {
    get busy() { return !!run; },
    start(prize: number, now: number) {
      run = { prize, grade: prizes()[prize].grade, from: now, opened: 0, cue: 0, bits: [] };
    },
    /** 누르면 바로 열기 */
    skip: openNow,
    /** 결과를 닫고 기계로 */
    done() { run = null; },
    frame(now: number, dt: number, me: StageLook, got: ReadonlySet<number>) {
      const dpr = screenDpr();
      const px = Math.round(canvas.clientWidth * dpr);
      if (!px) return;
      if (canvas.width !== px) {
        canvas.width = px;
        canvas.height = Math.round((px * H) / W);
      }
      const e = run ? now - run.from : -1;
      if (run && !run.opened) {
        cues(e, run.grade);
        if (e >= openAt(run.grade)) openNow(now);
      }
      const spinning = e >= 0 && e < SPIN;
      if (spinning) swirl += dt * 9 * Math.sin((e / SPIN) * Math.PI);
      else swirl += (Math.round(swirl / TAU) * TAU - swirl) * Math.min(1, dt * 4);
      ctx.setTransform(px / W, 0, 0, px / W, 0, 0);
      backdrop(ctx, now);
      const out = run && e >= SPIN * 0.7 ? run.prize : -1;
      ctx.save();
      ctx.translate(MACHINE.x + (spinning ? Math.sin(now * 46) * 1.3 : 0), MACHINE.y);
      machine(ctx, theme(), now, prizes().filter((_, i) => !got.has(i) && i !== out).length, swirl, spinning ? easeOut(e / SPIN) * TAU : 0);
      // 굴러 나와 한 번 튀는 캡슐: ? 비닐 그대로, 한 바퀴 굴러 바로 선다
      if (run && e >= SPIN && e < SPIN + DROP) {
        const k = (e - SPIN) / DROP;
        const fall = k < 0.45 ? (k / 0.45) ** 2 : 1 - Math.sin(((k - 0.45) / 0.55) * Math.PI) * 0.35;
        hidden(ctx, HOLE.x + (TRAY.x - HOLE.x) * k, HOLE.y + (TRAY.y - HOLE.y) * fall, CAPSULE_R, k * TAU);
      }
      ctx.restore();
      ctx.save();
      ctx.translate(KID.x, KID.y);
      ctx.scale(KID.s, KID.s);
      drawMe(ctx, me, now, dt, { look: { x: 0.7, y: spinning ? -0.3 : 0.1 }, rod: me.rodSkin >= 0 });
      ctx.restore();
      reveal(ctx, now, dt, me);
    },
  };
}
