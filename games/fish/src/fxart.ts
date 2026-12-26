import { drawBaked } from "./bake";
import type { FloatArt } from "./floating";
import { CREAM, GLOW } from "./mageart";
import { type Ctx, fill, line, TAU, thingCanvas, twinkle } from "./paint";
import type { Vec } from "./types";

/**
 * 곁을 따라다니는 효과 (뽑기로 얻는 것, 번호는 저장 Save.fx, 이름은 shop.ts 의 FX_NAMES). 어떤 옷에도 붙는다.
 * 그리기만 하고 서버와 상관없다: 저마다 자기 화면에서 그 사람 발밑을 따라 움직인다 (crowd.ts, 창 안 그림은 stagekid.ts)
 */
export type Follower = {
  /** 적으면 켠 사람이 둥둥 떠다닌다 (floating.ts) */
  float?: FloatArt;
  /** feet: 발밑, dir: 걷는 쪽 (길이 1, 서 있으면 null), land: 발밑이 땅 (지나간 자리에 반짝이를 남긴다) */
  move(feet: Vec, dir: Vec | null, dt: number, land: boolean): void;
  /** 몸 뒤쪽(front false)을 먼저, 몸을 그린 다음 앞쪽 */
  draw(c: Ctx, front: boolean): void;
};

// ---------- 지나간 자리의 반짝이 (걸으면 땅에 남는다) ----------
/** 걷는 동안 TRAIL_GAP 초마다 하나, TRAIL_LIFE 초 뒤 사라진다 */
const TRAIL_GAP = 0.26;
const TRAIL_LIFE = 1.3;
/** at: 지난 만큼(age 0~1)과 차례(i)로 정하는 발밑에서의 높이 · 크기 · 색 */
function createTrail(at: (age: number, i: number) => { y: number; r: number; color: string }) {
  let marks: (Vec & { at: number; i: number })[] = [];
  let count = 0;
  return {
    step(t: number, feet: Vec, walking: boolean) {
      if (marks.length) marks = marks.filter((m) => t - m.at < TRAIL_LIFE);
      if (walking && t - (marks.at(-1)?.at ?? -1) >= TRAIL_GAP) marks.push({ x: feet.x, y: feet.y, at: t, i: count++ });
    },
    draw(c: Ctx, t: number) {
      c.save();
      for (const m of marks) {
        const age = (t - m.at) / TRAIL_LIFE;
        const { y, r, color } = at(age, m.i);
        c.globalAlpha = 1 - age;
        twinkle(c, m.x + ((m.i % 3) - 1) * 5, m.y + y, r, color);
      }
      c.restore();
    },
  };
}

// ---------- 0: 따라다니는 별: 걸을 때는 줄지어 따라오고, 서면 몸 둘레를 돈다 ----------
const STARS = [
  { r: 5.2, color: "#ffd75e" },
  { r: 4.4, color: "#fff1b0" },
  { r: 3.7, color: "#ffb48a" },
];
/** 별이 떠 있는 높이 (발밑에서) */
const STAR_UP = 25;
/** 이만큼 넘게 옮겨지면 (순간이동) 새 자리에서 바로 시작 */
const JUMP = 200;

/** 둥근 다섯 별 (r 1): 꼭짓점은 굵은 둥근 선으로 부드럽게 */
let body: Path2D | undefined;
const starPath = () => (body ??= new Path2D(Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  const k = i % 2 ? 0.44 : 0.8;
  return `${i ? "L" : "M"}${(Math.cos(a) * k).toFixed(3)} ${(Math.sin(a) * k).toFixed(3)}`;
}).join(" ") + "Z"));

/** 별 하나 (i: STARS 번호, k: 크기 배율) */
function star(c: Ctx, x: number, y: number, i: number, k: number, angle: number) {
  const { r, color } = STARS[i];
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(r * k, r * k);
  c.fillStyle = c.strokeStyle = color;
  c.lineWidth = 0.4;
  c.lineJoin = "round";
  c.fill(starPath());
  c.stroke(starPath());
  line(c, "M-0.3 -0.12 L-0.12 -0.36", "#ffffff", 0.2);
  c.restore();
}

function createStars(): Follower {
  let t = 0;
  let stars: (Vec & { front: boolean })[] | null = null;
  const trail = createTrail((age, i) => ({ y: -10 - (i % 4) * 6 + age * 6, r: 4.4 * (1 - age * 0.6), color: i % 2 ? "#ffc93f" : "#ffffff" }));
  return {
    move(feet, dir, dt, land) {
      t += dt;
      const want = STARS.map((_, i) => {
        if (dir) {
          const back = 24 + i * 12;
          // 위로 걸으면 뒤따르는 별이 몸 앞쪽(아래)에 온다
          return { x: feet.x - dir.x * back, y: feet.y - dir.y * back * 0.7 - STAR_UP + Math.sin(t * 4 - i * 1.1) * 6, front: dir.y < 0.4 };
        }
        const a = t * 1.2 + (i * TAU) / STARS.length;
        return { x: feet.x + Math.cos(a) * 27, y: feet.y - STAR_UP + Math.sin(a) * 9, front: Math.sin(a) >= 0 };
      });
      const near = stars && Math.hypot(stars[0].x - feet.x, stars[0].y - feet.y) < JUMP;
      stars = !stars || !near ? want : stars.map((s, i) => {
        const k = 1 - Math.exp(-dt * (7 - i * 1.2));
        return { x: s.x + (want[i].x - s.x) * k, y: s.y + (want[i].y - s.y) * k, front: want[i].front };
      });
      trail.step(t, feet, !!dir && land);
    },
    draw(c, front) {
      if (!front) trail.draw(c, t);
      stars?.forEach((s, i) => {
        if (s.front === front) star(c, s.x, s.y, i, 1, Math.sin(t * 2.6 + i * 1.7) * 0.3);
      });
    },
  };
}

// ---------- 1: 따라다니는 책: 걸을 때는 뒤에서 따라오고, 서면 곁에 떠서 책장이 저절로 넘어간다 ----------
/** 책이 떠 있는 자리 (발밑에서 옆으로 · 위로) */
const BOOK = { side: 30, up: 33 };
/** 책 한 권 (가운데 기준): 펼친 책은 구워 두고 넘어가는 책장만 매번 */
function book(c: Ctx, t: number) {
  drawBaked(c, "fx-book", { x: -12, y: -8, w: 24, h: 16 }, (b) => {
    fill(b, "M-11 -5.2 Q-5.4 -7.4 0 -4.8 Q5.4 -7.4 11 -5.2 V6 Q5.4 4 0 6.6 Q-5.4 4 -11 6Z", "#6a48c4");
    for (const s of [-1, 1]) {
      b.save();
      b.scale(s, 1);
      fill(b, "M0 -4.6 Q5 -7 9.8 -5.4 V4.2 Q5 2.6 0 5Z", CREAM);
      line(b, "M2.4 -2.6 Q5 -3.8 7.6 -3.2 M2.4 0 Q5 -1.2 7.6 -0.6", "#cbb58c", 0.9);
      b.restore();
    }
  });
  // 넘어가는 책장: 오른쪽에서 왼쪽으로, 넘기고 잠깐 쉰다
  const k = ((t * 0.5) % 1) * 2;
  if (k < 1) {
    const x = Math.cos(k * Math.PI) * 9.4;
    const lift = Math.sin(k * Math.PI) * 5;
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.moveTo(0, -4.6);
    c.quadraticCurveTo(x * 0.5, -6.4 - lift, x, -5.2 - lift);
    c.lineTo(x, 4.2 - lift);
    c.quadraticCurveTo(x * 0.5, 3.2 - lift, 0, 5);
    c.fill();
  }
  line(c, "M0 -4.6 V5.4", "#b99cf2", 0.9);
}
function createBook(): Follower {
  let t = 0;
  let feet: Vec = { x: 0, y: 0 };
  /** 발밑에서 본 책 자리: 이것만 부드럽게 옮겨, 빨리 걸어도 멀리 뒤처지지 않는다 */
  let off: Vec = { x: BOOK.side, y: -BOOK.up };
  let lean = 0;
  /** 책이 있는 쪽: 걷던 쪽의 뒤. 위아래로 걸으면 있던 쪽 그대로 */
  let side = 1;
  const trail = createTrail((age, i) => ({ y: -28 + (i % 4) * 4 + age * 14, r: 4 * (1 - age * 0.6), color: i % 2 ? GLOW : "#ffffff" }));
  return {
    move(at, dir, dt, land) {
      t += dt;
      feet = { x: at.x, y: at.y };
      if (dir && Math.abs(dir.x) > 0.3) side = -Math.sign(dir.x);
      const k = 1 - Math.exp(-dt * 5);
      off = { x: off.x + (side * (BOOK.side + (dir ? 5 : 0)) - off.x) * k, y: off.y + (-BOOK.up - (dir?.y ?? 0) * 10 - off.y) * k };
      lean += ((dir?.x ?? 0) * 0.16 - lean) * k;
      trail.step(t, feet, !!dir && land);
    },
    draw(c, front) {
      // 늘 사람 뒤에: 방향을 바꿀 때 얼굴 앞을 지나가지 않게
      if (front) return;
      trail.draw(c, t);
      c.save();
      c.translate(feet.x + off.x, feet.y + off.y + Math.sin(t * 2) * 3);
      c.rotate(lean + Math.sin(t * 1.6) * 0.07);
      book(c, t);
      // 책에서 떠오르는 빛
      for (let i = 0; i < 4; i++) {
        const k = (t * 0.55 + i / 4) % 1;
        c.globalAlpha = Math.min(1, k * 6) * (1 - k);
        twinkle(c, Math.sin(i * 2.7) * 6 + Math.sin(t * 2 + i) * 1.4, -7 - k * 13, 3, i % 2 ? GLOW : "#ffffff");
      }
      c.restore();
    },
  };
}

type FxArt = { create: () => Follower; icon: (c: Ctx) => void };
const FX_ART: readonly FxArt[] = [
  { create: createStars, icon: (c) => [[-1, -4.6], [-7, 6], [7.4, 6.4]].forEach(([x, y], i) => star(c, x, y, i, 1.5, i * 0.3 - 0.2)) },
  { create: createBook, icon: (c) => { c.rotate(-0.1); book(c, 0.25); } },
];

/** 효과 하나를 곁에 (없는 번호면 null) */
export const createFollower = (fx: number): Follower | null => FX_ART[fx]?.create() ?? null;
/** 목록 그림 */
export const fxIcon = (fx: number, size: number) => thingCanvas(size, 34, (c) => FX_ART[fx]?.icon(c));
