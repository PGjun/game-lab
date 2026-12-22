import type { FloatArt } from "./floating";
import { type Ctx, line, TAU, thingCanvas, twinkle } from "./paint";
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

// ---------- 0: 따라다니는 별: 걸을 때는 줄지어 따라오고, 서면 몸 둘레를 돈다 ----------
const STARS = [
  { r: 5.2, color: "#ffd75e" },
  { r: 4.4, color: "#fff1b0" },
  { r: 3.7, color: "#ffb48a" },
];
/** 별이 떠 있는 높이 (발밑에서) */
const STAR_UP = 25;
/** 지나간 자리의 반짝이: 걷는 동안 TRAIL_GAP 초마다 하나, TRAIL_LIFE 초 뒤 사라진다 */
const TRAIL_GAP = 0.26;
const TRAIL_LIFE = 1.3;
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
  let marks: (Vec & { at: number; i: number })[] = [];
  let count = 0;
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
      if (marks.length) marks = marks.filter((m) => t - m.at < TRAIL_LIFE);
      if (dir && land && t - (marks.at(-1)?.at ?? -1) >= TRAIL_GAP) marks.push({ x: feet.x, y: feet.y, at: t, i: count++ });
    },
    draw(c, front) {
      if (!front) {
        c.save();
        for (const { x, y, at, i } of marks) {
          const age = (t - at) / TRAIL_LIFE;
          c.globalAlpha = 1 - age;
          twinkle(c, x + ((i % 3) - 1) * 5, y - 10 - (i % 4) * 6 + age * 6, 4.4 * (1 - age * 0.6), i % 2 ? "#ffc93f" : "#ffffff");
        }
        c.restore();
      }
      stars?.forEach((s, i) => {
        if (s.front === front) star(c, s.x, s.y, i, 1, Math.sin(t * 2.6 + i * 1.7) * 0.3);
      });
    },
  };
}

type FxArt = { create: () => Follower; icon: (c: Ctx) => void };
const FX_ART: readonly FxArt[] = [
  { create: createStars, icon: (c) => [[-1, -4.6], [-7, 6], [7.4, 6.4]].forEach(([x, y], i) => star(c, x, y, i, 1.5, i * 0.3 - 0.2)) },
];

/** 효과 하나를 곁에 (없는 번호면 null) */
export const createFollower = (fx: number): Follower | null => FX_ART[fx]?.create() ?? null;
/** 목록 그림 */
export const fxIcon = (fx: number, size: number) => thingCanvas(size, 34, (c) => FX_ART[fx]?.icon(c));
