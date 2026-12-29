import { fill, line, oval, round } from "./shiputil";
import { along, BARK, BARK_LIGHT, branch, leaf, MOSS, stone, type Ctx, type Curve } from "./tankkit";

/**
 * 채집통 속 작은 숲 (소형 · 가로형 · 전시).
 * back 은 곤충 뒤, front 는 곤충 앞. 둘 다 안 움직여서 한 번 구워 붙인다 (vivart.ts).
 * cut: 위쪽을 이만큼 잘라 낮은 상자에 담는다 (옆 어항보다 커 보이지 않게).
 * perches: 날아다니는 곤충이 앉는 자리 (한 마리가 둘씩 맡는다), lanes: 기는 곤충이 다니는 길 (한 마리가 하나씩). 넣는 수는 ships.ts 의 FURN
 */
export type Perch = [x: number, y: number];
export type Lane = { c: Curve; from: number; to: number };
export type VivScene = { w: number; h: number; cut: number; perches: Perch[]; lanes: Lane[]; back(ctx: Ctx): void; front(ctx: Ctx): void };

const MOSS_DARK = "#6a9d50";
const LEAF = "#549778";
const LEAF_LIGHT = "#6fae72";

const flat = (x0: number, x1: number, y: number): Lane => ({ c: [x0, y, x0 + (x1 - x0) / 3, y, x0 + (x1 - x0) * 2 / 3, y, x1, y], from: 0, to: 1 });

/** 고사리 한 줄기: 밑에서 휘어 올라가며 잔잎이 작아진다 */
function frond(ctx: Ctx, x: number, y: number, dx: number, dy: number, color: string, size = 6) {
  const c: Curve = [x, y, x + dx * 0.05, y + dy * 0.5, x + dx * 0.4, y + dy * 1.05, x + dx, y + dy];
  const pts = Array.from({ length: 9 }, (_, i) => along(c, i / 8));
  line(ctx, `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L")}`, color, 1.2);
  for (let i = 2; i < 9; i++) {
    const p = pts[i];
    const len = size * (1.15 - i * 0.09);
    for (const s of [-1, 1]) leaf(ctx, p.x, p.y, len, p.a + s * 1.1, color);
  }
}
const fern = (ctx: Ctx, x: number, y: number, s: number, color: string, flip = 1) => {
  frond(ctx, x, y, -13 * s * flip, -15 * s, color, 6 * s);
  frond(ctx, x, y, 14 * s * flip, -17 * s, color, 6 * s);
  frond(ctx, x, y, 3 * s * flip, -24 * s, color, 6.5 * s);
};

/** 넓은 잎 풀 */
function broad(ctx: Ctx, x: number, y: number, s: number, leaves: [dx: number, dy: number, len: number, a: number][]) {
  for (const [dx, dy] of leaves) line(ctx, `M${x} ${y} Q${x + dx * s * 0.2} ${y + dy * s * 0.7} ${x + dx * s} ${y + dy * s}`, LEAF, 1.4);
  leaves.forEach(([dx, dy, len, a], i) => leaf(ctx, x + dx * s, y + dy * s, len * s, a, i % 2 ? LEAF_LIGHT : LEAF, i % 2 ? "#a3cd8c" : "#7fb88f"));
}

function mushroom(ctx: Ctx, x: number, y: number, s: number) {
  round(ctx, x - 1.3 * s, y - 5 * s, 2.6 * s, 5.5 * s, 1.2 * s, "#fff0d2");
  fill(ctx, `M${x - 4.4 * s} ${y - 4.4 * s} Q${x - 3.6 * s} ${y - 9.6 * s} ${x} ${y - 9.6 * s} Q${x + 3.6 * s} ${y - 9.6 * s} ${x + 4.4 * s} ${y - 4.4 * s} Q${x} ${y - 3 * s} ${x - 4.4 * s} ${y - 4.4 * s}Z`, "#e4826f");
  oval(ctx, x - 1.4 * s, y - 7.4 * s, 0.9 * s, 0.8 * s, "#ffe3cf");
  oval(ctx, x + 1.8 * s, y - 6.2 * s, 0.7 * s, 0.6 * s, "#ffe3cf");
}

/** 위에서 늘어진 덩굴 */
function vine(ctx: Ctx, x: number, len: number, bend: number) {
  const c: Curve = [x, 0, x + bend, len * 0.3, x - bend, len * 0.7, x + bend * 0.4, len];
  const pts = Array.from({ length: 7 }, (_, i) => along(c, i / 6));
  line(ctx, `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L")}`, MOSS_DARK, 1.2);
  pts.forEach((p, i) => i && leaf(ctx, p.x, p.y, 6, i % 2 ? 0.5 : Math.PI - 0.5, i % 2 ? MOSS : MOSS_DARK));
}

function flower(ctx: Ctx, x: number, y: number, h: number, color: string) {
  line(ctx, `M${x} ${y} Q${x + 1.5} ${y - h / 2} ${x} ${y - h}`, MOSS_DARK, 1.2);
  for (let i = 0; i < 5; i++) oval(ctx, x + Math.cos(i * 1.257 - 1.57) * 2.2, y - h + Math.sin(i * 1.257 - 1.57) * 2.2, 1.7, 1.7, color);
  oval(ctx, x, y - h, 1.4, 1.4, "#ffdc8c");
}

/** 뒤 유리에 비치는 흐린 숲 */
function haze(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = "#dcebd0";
  ctx.fillRect(0, 0, w, h);
  fill(ctx, `M0 ${h * 0.5} Q${w * 0.1} ${h * 0.2} ${w * 0.24} ${h * 0.42} Q${w * 0.4} ${h * 0.18} ${w * 0.56} ${h * 0.44} Q${w * 0.72} ${h * 0.16} ${w * 0.84} ${h * 0.4} Q${w * 0.94} ${h * 0.26} ${w} ${h * 0.42} V${h} H0Z`, "#c3dcb2");
  fill(ctx, `M0 ${h * 0.66} Q${w * 0.16} ${h * 0.46} ${w * 0.34} ${h * 0.64} Q${w * 0.54} ${h * 0.46} ${w * 0.7} ${h * 0.64} Q${w * 0.86} ${h * 0.48} ${w} ${h * 0.62} V${h} H0Z`, "#abcd98");
}

/** 이끼 바닥 (y 부터 아래로) */
function floor(ctx: Ctx, w: number, h: number, y: number) {
  fill(ctx, `M0 ${y} Q${w * 0.2} ${y - 4} ${w * 0.42} ${y} Q${w * 0.68} ${y + 3} ${w} ${y - 3} V${h} H0Z`, "#9cc06a");
  for (let i = 0; i < w / 13; i++) oval(ctx, 7 + i * 13, y + 5 + (i * 5) % 4, 3.4, 1.4, "#b0ce7c");
}

/** 앞 유리로 보이는 흙 켜와 앞쪽 이끼 */
function soil(ctx: Ctx, w: number, h: number) {
  const y = h - 7;
  let top = `M0 ${y}`;
  for (let x = 0, i = 0; x < w; x += 11, i++) top += ` q5.5 ${i % 2 ? -3.4 : -1.6} 11 0`;
  fill(ctx, `${top} V${h} H0Z`, MOSS_DARK);
  fill(ctx, `M0 ${h - 5} Q${w * 0.25} ${h - 6.5} ${w * 0.5} ${h - 5} T${w} ${h - 5} V${h} H0Z`, "#80604a");
  for (let i = 0; i < w / 9; i++) oval(ctx, 5 + i * 9, h - 2.6 + (i * 7) % 3 * 0.5, 1.7, 1.1, i % 3 ? "#a58a70" : "#d3c1a4");
}
function tuft(ctx: Ctx, x: number, y: number, s: number) {
  fill(ctx, `M${x - 5 * s} ${y} Q${x - 6 * s} ${y - 6 * s} ${x - 8 * s} ${y - 8 * s} Q${x - 3 * s} ${y - 7 * s} ${x - 1.5 * s} ${y - 2 * s} Q${x - 1.5 * s} ${y - 9 * s} ${x + s} ${y - 12 * s} Q${x + 2 * s} ${y - 6 * s} ${x + 1.8 * s} ${y - 2 * s} Q${x + 4 * s} ${y - 7 * s} ${x + 8 * s} ${y - 8 * s} Q${x + 5 * s} ${y - 4 * s} ${x + 5 * s} ${y}Z`, MOSS_DARK);
}

const S_BRANCH: Curve = [10, 46, 24, 36, 40, 32, 70, 17];
const W_BRANCH: Curve = [117, 48, 98, 30, 72, 34, 38, 15];
const D_RIGHT: Curve = [54, 36, 78, 34, 100, 30, 136, 19];
const D_LEFT: Curve = [44, 42, 34, 36, 26, 32, 13, 25];

export const VIV_SCENES: VivScene[] = [
  {
    w: 84, h: 52, cut: 7,
    perches: [[37, 15], [69, 17], [20, 23], [57, 12], [73, 28], [44, 38]],
    lanes: [{ c: S_BRANCH, from: 0.2, to: 0.85 }, flat(50, 74, 43), flat(14, 38, 43)],
    back(ctx) {
      haze(ctx, 84, 52);
      vine(ctx, 57, 14, 4);
      floor(ctx, 84, 52, 39);
      fern(ctx, 15, 41, 0.85, LEAF);
      broad(ctx, 73, 41, 1, [[-6, -8, 9, -2.4], [5, -9, 8, -0.7], [-1, -15, 10, -1.7]]);
      branch(ctx, S_BRANCH, 7, 3.5);
      branch(ctx, [40, 32, 40, 26, 37, 22, 37, 15], 3.4, 2);
      leaf(ctx, 37, 16, 8, -2.5, MOSS, "#b0ce7c");
      leaf(ctx, 69, 17, 8, -0.4, MOSS, "#b0ce7c");
      oval(ctx, 17, 41, 9, 3, MOSS);
      stone(ctx, 62, 40, 6, 3.6);
    },
    front(ctx) {
      soil(ctx, 84, 52);
      mushroom(ctx, 44, 46, 0.8);
      tuft(ctx, 77, 47, 0.7);
    },
  },
  {
    w: 122, h: 56, cut: 6,
    perches: [[40, 15], [84, 14], [16, 20], [106, 19], [70, 28], [28, 27], [96, 29], [50, 33], [115, 31], [61, 22]],
    lanes: [{ c: W_BRANCH, from: 0.12, to: 0.46 }, flat(16, 44, 37), flat(84, 112, 47), { c: W_BRANCH, from: 0.6, to: 0.92 }, flat(10, 40, 48)],
    back(ctx) {
      haze(ctx, 122, 56);
      vine(ctx, 108, 22, 5);
      vine(ctx, 20, 15, -4);
      floor(ctx, 122, 56, 42);
      fern(ctx, 109, 45, 0.95, LEAF, -1);
      fern(ctx, 9, 40, 0.8, LEAF_LIGHT);
      branch(ctx, W_BRANCH, 8, 3.6);
      branch(ctx, [80, 33, 82, 26, 86, 22, 84, 13], 3.6, 2);
      leaf(ctx, 84, 14, 9, -0.5, MOSS, "#b0ce7c");
      leaf(ctx, 39, 15, 9, -2.8, MOSS, "#b0ce7c");
      leaf(ctx, 61, 23, 8, -1.2, MOSS_DARK, "#b0ce7c");
      // 누운 통나무와 작은 물그릇
      round(ctx, 9, 31, 42, 13, 6, BARK);
      line(ctx, "M15 34.5 H40 M20 39 H34", BARK_LIGHT, 1.4);
      oval(ctx, 48, 37.5, 4.6, 6.4, "#d9b68b");
      oval(ctx, 48, 37.5, 2.6, 4, "#b98d66");
      fill(ctx, "M12 32 Q15 27 21 30 Q26 27 31 31 Q24 34 20 33 Q15 35 12 32Z", MOSS);
      oval(ctx, 70, 44, 13, 4, "#8c9c99");
      oval(ctx, 70, 43.4, 10.5, 2.7, "#8ed1c8");
      line(ctx, "M64 43 h6", "#def3eb", 1);
    },
    front(ctx) {
      soil(ctx, 122, 56);
      mushroom(ctx, 57, 50, 0.85);
      mushroom(ctx, 51, 50.5, 0.6);
      tuft(ctx, 113, 51, 0.75);
      stone(ctx, 82, 50, 5, 2.8);
    },
  },
  {
    w: 156, h: 68, cut: 8,
    perches: [[136, 20], [14, 25], [74, 15], [108, 13], [97, 39], [28, 14], [124, 38], [48, 12], [143, 33], [30, 41], [107, 46], [118, 24], [63, 36], [81, 45]],
    lanes: [{ c: [50, 56, 47, 44, 51, 32, 49, 18], from: 0.08, to: 0.92 }, { c: D_RIGHT, from: 0.14, to: 0.48 }, flat(70, 100, 59), { c: D_LEFT, from: 0.15, to: 0.9 }, flat(114, 146, 59), { c: D_RIGHT, from: 0.62, to: 0.94 }, flat(10, 34, 58)],
    back(ctx) {
      haze(ctx, 156, 68);
      vine(ctx, 108, 17, 5);
      vine(ctx, 26, 16, -4);
      floor(ctx, 156, 68, 53);
      fern(ctx, 137, 55, 1.15, LEAF);
      fern(ctx, 19, 54, 0.9, LEAF_LIGHT, -1);
      branch(ctx, D_RIGHT, 7.5, 3);
      branch(ctx, D_LEFT, 6, 3);
      branch(ctx, [86, 33, 84, 26, 76, 22, 74, 14], 3.6, 2);
      branch(ctx, [110, 28, 114, 32, 118, 34, 124, 38], 3, 1.8);
      // 고목 밑동: 부러진 윗부분, 옹이, 선반 버섯
      fill(ctx, "M30 58 Q41 54 41 38 L39 20 L44 23 L47 13 L51 20 L57 15 L58 38 Q59 53 69 58Z", BARK);
      line(ctx, "M45 27 Q44 40 42 50 M52 25 V33 M54 46 Q55 52 59 55", BARK_LIGHT, 1.5);
      oval(ctx, 51.5, 41, 3.4, 4.4, "#654835");
      fill(ctx, "M56 28 Q64 25 65 30 Q60 32 56 31Z M57 35 Q63 33 64 37 Q60 39 57 38Z", "#edac52");
      fill(ctx, "M38 21 Q40 17 45 20 Q42 25 38 25Z M30 58 Q34 51 41 53 Q46 57 44 60 H29Z M57 57 Q60 52 68 56 L70 60 H56Z", MOSS);
      leaf(ctx, 74, 15, 9, -2.2, MOSS, "#b0ce7c");
      leaf(ctx, 136, 20, 10, -0.5, MOSS, "#b0ce7c");
      leaf(ctx, 117, 24, 9, -1.5, MOSS_DARK, "#b0ce7c");
      leaf(ctx, 13, 25, 9, -2.7, MOSS, "#b0ce7c");
      leaf(ctx, 124, 38, 8, 0.4, MOSS, "#b0ce7c");
      broad(ctx, 96, 57, 1, [[-8, -8, 10, -2.6], [8, -8, 10, -0.5], [0, -13, 11, -1.4]]);
      stone(ctx, 113, 56, 8, 4.6);
      stone(ctx, 122, 58, 4.6, 2.8);
      flower(ctx, 81, 57, 11, "#f3a9b4");
      flower(ctx, 75, 58, 8, "#fff0d2");
    },
    front(ctx) {
      soil(ctx, 156, 68);
      mushroom(ctx, 36, 62, 0.95);
      mushroom(ctx, 30, 62.5, 0.65);
      tuft(ctx, 146, 63, 0.9);
      tuft(ctx, 106, 63, 0.6);
    },
  },
];
