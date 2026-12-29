import { fill, line, oval } from "./shiputil";
import { branch, leaf, MOSS, stone, type Ctx, type Curve } from "./tankkit";

/**
 * 어항 속 꾸밈: 뒤 (back, 물고기 뒤) · 앞 (front, 모래 켜 위). 둘 다 안 움직여서 한 번 구워 붙인다 (aquariumart.ts).
 * 가운데는 비워서 물고기가 잘 보이게 둔다
 */
export type TankLook = { water: string; top: string; far: string; near: string; sand: string; grain: string; layer: string; back(ctx: Ctx): void; front(ctx: Ctx): void };

const GREEN = "#478c6f";
const GREEN_MID = "#549778";
const GREEN_LIGHT = "#7db06a";
const ROCK = "#8c9c99";
const ROCK_LIGHT = "#b1b5a5";

/** 물풀 잎 한 장: 가는 띠가 물결처럼 휘며 끝이 뾰족해진다 */
function blade(ctx: Ctx, x: number, y: number, h: number, bend: number, w: number, color: string) {
  const edge = (side: number) => Array.from({ length: 9 }, (_, i) => {
    const k = i / 8;
    const mid = x + bend * k * k + Math.sin(k * 5 + x) * bend * 0.18;
    return `${(mid + side * (w / 2) * Math.cos(k * k * 1.5)).toFixed(1)} ${(y - h * k).toFixed(1)}`;
  });
  fill(ctx, `M${edge(-1).join(" L")} L${edge(1).reverse().join(" L")}Z`, color);
}

/** 잔잎이 층층이 난 물풀 */
function milfoil(ctx: Ctx, x: number, y: number, h: number, bend: number, color: string) {
  const at = (k: number) => [x + bend * k * k, y - h * k];
  let d = `M${x} ${y} Q${x} ${y - h / 2} ${x + bend} ${y - h}`;
  for (let k = 0.15; k < 1; k += 4 / h) {
    const [px, py] = at(k);
    const r = 5.2 * (1.1 - k * 0.6);
    d += ` M${(px - r).toFixed(1)} ${(py - r * 0.7).toFixed(1)} L${px.toFixed(1)} ${py.toFixed(1)} L${(px + r).toFixed(1)} ${(py - r * 0.7).toFixed(1)}`;
  }
  line(ctx, d, color, 1.5);
}

/** 넓은 잎 물풀: 밑동에서 벌어져 휘는 잎 */
function sword(ctx: Ctx, x: number, y: number, s: number) {
  const leaves: [dx: number, dy: number, w: number, color: string, vein: string][] = [
    [-14, -9, 5, GREEN, "#6aa988"], [13, -10, 5, GREEN, "#6aa988"], [-9, -17, 5, GREEN_MID, "#7fb88f"], [9, -18, 5, GREEN_MID, "#7fb88f"], [-1, -22, 5, GREEN_LIGHT, "#a3cd8c"],
  ];
  for (const [dx, dy, w, color, vein] of leaves) {
    const [ex, ey] = [x + dx * s, y + dy * s];
    const [mx, my] = [x + dx * 0.3 * s, y + dy * 0.75 * s];
    fill(ctx, `M${x} ${y} Q${mx - w * 0.7 * s} ${my - w * 0.2 * s} ${ex} ${ey} Q${mx + w * 0.7 * s} ${my + w * 0.35 * s} ${x} ${y}Z`, color);
    line(ctx, `M${x} ${y - 2} Q${mx} ${my} ${x + dx * 0.8 * s} ${y + dy * 0.86 * s}`, vein, 0.7);
  }
}

/** 가지 산호: 밑동이 바위에 퍼져 붙고 가지가 위로 갈수록 가늘다 */
function coral(ctx: Ctx, x: number, y: number, s: number, color: string, tip: string) {
  const p = (dx: number, dy: number) => `${(x + dx * s).toFixed(1)} ${(y + dy * s).toFixed(1)}`;
  fill(ctx, `M${p(-6, 2)} Q${p(-2, 0)} ${p(-2, -6)} L${p(2, -6)} Q${p(2, 0)} ${p(6, 2)}Z`, color);
  line(ctx, `M${p(0, -3)} Q${p(-1, -10)} ${p(-5, -14)} M${p(0, -3)} Q${p(2, -9)} ${p(6, -11)}`, color, 3.8 * s);
  const arms = [[-5, -14, -6, -18, -4, -23], [-4, -13, -10, -14, -11, -19], [6, -11, 6, -16, 4, -20], [5, -10, 11, -11, 11, -17]];
  line(ctx, arms.map(([a, b, c, d, e, f]) => `M${p(a, b)} Q${p(c, d)} ${p(e, f)}`).join(" "), color, 2.9 * s);
  for (const [, , , , e, f] of arms) oval(ctx, x + e * s, y + f * s, s, s, tip);
}

/** 부채 산호: 줄기 하나에서 잔가지가 부채처럼 퍼진다 */
function fan(ctx: Ctx, x: number, y: number, s: number) {
  const p = (dx: number, dy: number) => `${(x + dx * s).toFixed(1)} ${(y + dy * s).toFixed(1)}`;
  const twigs = [[-6, -9, -13, -11], [-7, -11, -13, -17], [-5, -12, -8, -22], [-1, -11, -3, -25], [1, -12, 3, -24], [5, -12, 8, -21], [7, -10, 13, -16], [6, -8, 13, -10]];
  line(ctx, twigs.map(([a, b, c, d]) => `M${p(0, -4)} Q${p(a * 0.5, b * 0.8)} ${p(a, b)} T${p(c, d)}`).join(" "), "#a86fa3", 1.9 * s);
  line(ctx, twigs.map(([a, b, c, d]) => {
    const [mx, my] = [(a + c) / 2, (b + d) / 2];
    return `M${p(mx, my)} L${p(mx * 0.75, my - 5.5)} M${p(mx, my)} L${p(mx * 1.3 + (mx < 0 ? -1 : 1), my - 3)}`;
  }).join(" "), "#c693c1", 1.3 * s);
  fill(ctx, `M${p(-4, 1)} Q${p(-1, -1)} ${p(-1.3, -6)} H${x + 1.3 * s} Q${p(1, -1)} ${p(4, 1)}Z`, "#a86fa3");
}

/** 말미잘: 모래에 묻힌 낮은 몸에서 촉수가 부드럽게 퍼진다 */
function anemone(ctx: Ctx, x: number, y: number, s: number) {
  fill(ctx, `M${x - 7 * s} ${y + 2} Q${x - 5 * s} ${y - 2 * s} ${x - 5 * s} ${y - 5 * s} H${x + 5 * s} Q${x + 5 * s} ${y - 2 * s} ${x + 7 * s} ${y + 2}Z`, "#d97f8f");
  const arms = (list: number[][], color: string) => {
    line(ctx, list.map(([dx, dy]) => `M${x + dx * 0.4 * s} ${y - 4 * s} Q${x + dx * 0.5 * s} ${y + dy * 0.8 * s} ${x + dx * s} ${y + dy * s}`).join(" "), color, 2 * s);
  };
  arms([[-9, -8], [-5.5, -12], [0, -13], [5.5, -12], [9, -8]], "#e895a3");
  arms([[-7, -7], [-2.8, -10], [2.8, -10], [7, -7]], "#f7bcc4");
}

/** 꾸밈 (소형 연못 · 가로형 강 · 전시 산호초) */
export const TANK_LOOKS: Record<"pond" | "river" | "reef", TankLook> = {
  pond: {
    water: "#a4dce0", top: "#c9edec", far: "#93d0d2", near: "#7fc0ba", sand: "#f1d6a1", grain: "#dfbd86", layer: "#c99f6c",
    back(ctx) {
      milfoil(ctx, 9, 35, 24, 3, GREEN);
      milfoil(ctx, 17, 36, 18, -3, GREEN_MID);
      milfoil(ctx, 76, 34, 21, -3, GREEN_MID);
      stone(ctx, 67, 33, 7.5, 5);
      stone(ctx, 58, 35.5, 4.6, 2.8);
      fill(ctx, "M60.2 31.3 Q62 28 67 27.8 Q72 28 73.8 31.3 Q71.5 31 70 32.4 Q68 30.8 65.5 32 Q63 30.6 60.2 31.3Z", MOSS);
      oval(ctx, 14, 35.5, 8, 2.6, MOSS);
    },
    front(ctx) {
      for (const [x, b] of [[4, -3], [8, 2], [12, 5]]) blade(ctx, x, 40, 11, b, 2.6, GREEN_LIGHT);
      stone(ctx, 45, 38.5, 3.6, 2);
      for (const [x, b] of [[74, -4], [78, 1]]) blade(ctx, x, 40, 9, b, 2.4, GREEN_LIGHT);
    },
  },
  river: {
    water: "#8ed1c8", top: "#bbe6dd", far: "#81c8bd", near: "#76bdaf", sand: "#e2c794", grain: "#c4a26e", layer: "#a98659",
    back(ctx) {
      for (const [x, h, b, c] of [[6, 25, -3, GREEN], [15, 24, 7, GREEN], [9, 32, 3, GREEN_MID], [12, 28, -4, GREEN_LIGHT], [18, 18, 5, GREEN_MID]] as const) blade(ctx, x, 41, h, b, 3, c);
      milfoil(ctx, 114, 38, 27, -4, GREEN);
      sword(ctx, 102, 39, 1);
      // 유목: 두 끝이 모래에 묻힌 굽은 뿌리
      const drift: Curve = [27, 45, 36, 22, 52, 22, 74, 45];
      branch(ctx, drift, 7, 4.4);
      branch(ctx, [42, 30, 40, 24, 43, 20, 39, 14], 3.4, 1.8);
      fill(ctx, "M38.5 29.5 Q42 25 47.5 25 Q53 25 56.5 29 Q54 28.6 52.5 30 Q50 27.8 47 29.4 Q44 27.8 42.5 30 Q40.5 28.8 38.5 29.5Z", MOSS);
      leaf(ctx, 39, 15, 7, -0.9, MOSS, "#b0ce7c");
      leaf(ctx, 39, 15, 6, -2.4, GREEN_LIGHT, "#a3cd8c");
      oval(ctx, 28, 41.5, 7, 1.8, "#e2c794");
      oval(ctx, 72, 42, 7, 1.8, "#e2c794");
      stone(ctx, 84, 38.5, 8, 4.6);
      stone(ctx, 92, 40, 4.4, 2.6);
    },
    front(ctx) {
      stone(ctx, 12, 42, 5.5, 3);
      stone(ctx, 19, 43, 3, 1.8);
      for (const [x, b] of [[108, -5], [112, -1], [116, 3]]) blade(ctx, x, 44, 12, b, 2.8, GREEN_LIGHT);
      stone(ctx, 64, 43, 3.4, 1.8);
    },
  },
  // 왼쪽 큰 바위 하나에 산호를 모으고 오른쪽은 낮게, 가운데는 비운다. 돌·풀 색은 작은 어항들과 같다
  reef: {
    water: "#8fd0e2", top: "#bfe6ee", far: "#81c3d8", near: "#73b5cb", sand: "#f7dfae", grain: "#e6c48c", layer: "#cfa570",
    back(ctx) {
      milfoil(ctx, 146, 50, 38, -5, GREEN);
      milfoil(ctx, 138, 48, 28, 3, GREEN_MID);
      milfoil(ctx, 152, 50, 25, -2, GREEN_MID);
      fan(ctx, 42, 33, 0.8);
      fill(ctx, "M1 53 Q1 40 9 36 Q11 26 21 25 Q31 22 37 29 Q48 28 54 35 Q65 38 68 53 H56 Q56 43 48.5 42 Q41 43 41 53Z", ROCK);
      fill(ctx, "M4 46 Q6 39 13 38 Q15 31 23 29 Q31 27 34 31 Q26 32 22 37 Q13 40 10 47 Q7 50 4 46Z M42 36 Q48 32 53 38 Q60 40 62 46 Q55 42 51 39 Q46 38 42 36Z", ROCK_LIGHT);
      fill(ctx, "M9 36 Q11 33 14 32 Q18 33 17 36 Q14 36 13 39 Q10 39 9 36Z M37 29 Q43 27.5 48 30 Q47 32.5 44 32 Q41 34 37 29Z M58 38 Q63 40 65 44 Q62 44 61 42 Q58 42 58 38Z", MOSS);
      coral(ctx, 24, 27, 0.82, "#ee9384", "#ffd0c0");
      coral(ctx, 9, 40, 0.5, "#c79bc6", "#e8cfe6");
      coral(ctx, 56, 38, 0.55, "#f0b184", "#ffe0c4");
      fill(ctx, "M108 53 Q109 45 118 44 Q124 38 134 40 Q148 40 153 53Z", ROCK);
      fill(ctx, "M113 48 Q117 45.5 122 45.5 Q126 41.5 134 42.5 Q130 45 125 47 Q118 47.5 113 48Z", ROCK_LIGHT);
      fill(ctx, "M136 40.5 Q143 40.5 147 44.5 Q143 46 141 44 Q138 44.5 136 40.5Z", MOSS);
      anemone(ctx, 129, 41, 0.75);
      coral(ctx, 116, 46, 0.45, "#ee9384", "#ffd0c0");
    },
    front(ctx) {
      stone(ctx, 71, 52, 5, 2.8);
      stone(ctx, 77.5, 53, 3, 1.7);
      const star = Array.from({ length: 10 }, (_, i) => {
        const r = i % 2 ? 1.9 : 4.8;
        const a = -1.35 + (i * Math.PI) / 5;
        return `${(96 + Math.cos(a) * r).toFixed(1)} ${(51.5 + Math.sin(a) * r * 0.55).toFixed(1)}`;
      });
      fill(ctx, `M${star.join(" L")}Z`, "#ee9384");
      line(ctx, `M${star.join(" L")}Z`, "#ee9384", 1.4);
      oval(ctx, 96, 51.3, 1, 0.6, "#ffd0c0");
      for (const [x, b] of [[5, -3], [9, 2], [13, 5]]) blade(ctx, x, 54, 12, b, 2.6, GREEN_LIGHT);
      for (const [x, b] of [[146, -4], [150, 1]]) blade(ctx, x, 54, 10, b, 2.4, GREEN_LIGHT);
    },
  },
};
