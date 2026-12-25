import { drawBaked } from "../bake";
import { oval, SHADE, slab, SNOW, type C } from "./brush";
import { PLAN } from "./plan";
import type { Tree } from "./sites";

/** 전나무 · 둥근 나무 · 사과나무 · 그루터기 · 바위. 크리스마스트리와 한 식구로: 맑은 초록, 가지 위에만 눈. 저마다 한 장 구워 옮겨 붙인다 */
type Shapes = { bough: Path2D; cap: Path2D; tip: Path2D };
let shapes: Shapes | undefined;
const bits = (): Shapes => (shapes ??= {
  bough: new Path2D("M-4 -71 Q0 -79 4 -71 Q32 -29 78 -3 Q88 6 61 8 Q47 18 31 12 Q14 23 0 16 Q-15 23 -31 12 Q-52 17 -61 8 Q-87 6 -78 -3 Q-38 -32 -4 -71Z"),
  cap: new Path2D("M-77 -4 L-57 -18 Q-46 -9 -31 -12 Q-20 -6 0 -9 Q19 -4 34 -12 Q48 -8 57 -18 L77 -4 Q62 1 47 -2 Q32 5 19 0 Q1 6 -17 0 Q-38 6 -53 -2 Q-67 1 -77 -4Z"),
  tip: new Path2D("M-4 -71 Q0 -79 4 -71 Q12 -56 22 -43 Q14 -36 7 -42 Q0 -34 -8 -41 Q-15 -36 -21 -43 Q-12 -56 -4 -71Z"),
});
const GREENS = [["#3a8f63", "#4aa572", "#68bd86"], ["#46985f", "#59ae6c", "#7bc487"]];
/** 전나무 한 그루 (밑동이 0,0). green: 색 두 가지 */
export function pine(c: C, green: number, snowy: boolean) {
  const { bough, cap, tip } = bits();
  oval(c, 5, 1, 47, 13, SHADE.snow);
  slab(c, "#a06a43", -8, -26, 16, 28, 4);
  c.fillStyle = "#8a5836";
  c.fillRect(-8, -26, 16, 9);
  if (snowy) oval(c, 0, 2, 15, 4, SNOW.hi);
  GREENS[green].forEach((col, i) => {
    c.save();
    c.translate(0, [-22, -50, -77][i]);
    c.scale([50, 41, 30][i] / 80, 0.62 + i * -0.03);
    c.fillStyle = col;
    c.fill(bough);
    if (snowy) { c.fillStyle = SNOW.hi; c.fill(cap); if (i === 2) c.fill(tip); }
    c.restore();
  });
}
/** 둥근 나무. 과수원은 눈이 소복하고, 풀밭에서는 눈이 거의 녹았다 */
function round(c: C, fruit: boolean, snowy: boolean) {
  oval(c, 5, 1, 38, 11, snowy ? SHADE.snow : SHADE.grass);
  slab(c, "#a06a43", -7, -34, 14, 36, 4);
  for (const [u, v, a, col] of [[-19, -46, 23, "#5aa75c"], [19, -45, 22, "#5aa75c"], [0, -39, 22, "#5aa75c"], [0, -63, 27, "#6fbb68"], [-18, -52, 17, "#6fbb68"], [15, -52, 16, "#7cc573"]] as const) oval(c, u, v, a, a * 0.92, col);
  for (const [u, v, a, b] of snowy ? [[-3, -82, 20, 9], [-22, -65, 13, 6], [21, -62, 12, 5.5]] : [[-5, -84, 12, 5]]) oval(c, u, v, a, b, SNOW.hi);
  if (fruit) for (const [u, v] of [[-24, -42], [-6, -34], [12, -50], [27, -38], [-10, -58]]) {
    oval(c, u, v, 5.4, 5.4, "#ee6a5c");
    oval(c, u - 1.6, v - 1.8, 1.6, 1.6, "#ffd9cd");
  }
}
/** 나무 하나. 밑동은 그대로 두고 위로 갈수록 바람에 기운다 */
export function drawTree(c: C, o: Tree, t: number): void {
  const lean = Math.sin(t * 0.9 + o.x * 0.01) * 0.018, flip = o.v & 1 ? -1 : 1;
  c.save();
  c.translate(o.x, o.y);
  c.transform(o.s * flip, 0, lean, o.s, 0, 0);
  if (o.kind === 1) {
    const green = o.v & 2 ? 1 : 0;
    drawBaked(c, `pine${green}${+o.snowy}`, { x: -58, y: -128, w: 118, h: 146 }, (x) => pine(x, green, o.snowy), 1.25 / o.s);
  } else drawBaked(c, `tree${o.kind}${+o.snowy}`, { x: -46, y: -98, w: 96, h: 114 }, (x) => round(x, o.kind === 2, o.snowy), 1.25 / o.s);
  c.restore();
}

/** 그루터기: 나이테가 보이는 단면. 눈밭에서는 위에 눈이 반쯤 덮인다 */
function stump(c: C, snowy: boolean) {
  const side = (col: string, p: string) => { c.fillStyle = col; c.fill(new Path2D(p)); };
  oval(c, 5, 2, 33, 11, snowy ? SHADE.snow : SHADE.grass);
  side("#8f5c3a", "M-21 -21 L-22 -4 Q-25 3 -32 5 Q-17 9 -9 6 Q0 12 10 6 Q19 9 31 4 Q24 2 22 -5 L21 -21Z");
  side("#a8714a", "M-21 -21 L-22 -4 Q-24 2 -29 4 Q-14 7 -6 3 L-4 -12Z");
  oval(c, 0, -21, 22, 11.5, "#b67d4d");
  oval(c, 0, -21.5, 19, 9.4, "#efcb98");
  c.lineWidth = 1.6;
  c.strokeStyle = "#d3a26c";
  for (const [a, b] of [[13, 6.2], [7, 3.2]]) { c.beginPath(); c.ellipse(1, -21.5, a, b, 0, 0, 7); c.stroke(); }
  if (!snowy) return;
  oval(c, -5, -23, 17, 8.5, SNOW.side, -0.12);
  oval(c, -5, -26, 17, 8.5, SNOW.hi, -0.12);
  oval(c, -24, 5, 11, 4, SNOW.hi);
}
export function drawStump(c: C, x: number, y: number, snowy: boolean): void {
  c.save();
  c.translate(x, y);
  drawBaked(c, `stump${+snowy}`, { x: -38, y: -38, w: 80, h: 54 }, (k) => stump(k, snowy));
  c.restore();
}

/** 바위. wet: 물에 잠긴 갯바위 (밑에 거품) */
function rock(c: C, a: number, b: number, wet: boolean) {
  if (wet) { oval(c, 0, b * 0.5, a * 1.16, b * 0.66, "#f1fbfd"); oval(c, 0, b * 0.46, a * 1.06, b * 0.58, "#7ccbe2"); } else oval(c, 5, b * 0.6, a * 1.05, b * 0.42, SHADE.snow);
  const part = (col: string, x: number, y: number, ...q: number[]) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(a * x, b * y);
    for (let i = 0; i < q.length; i += 4) c.quadraticCurveTo(a * q[i], b * q[i + 1], a * q[i + 2], b * q[i + 3]);
    c.fill();
  };
  part("#b79c8d", -1, 0.55, -1.02, -0.35, -0.42, -0.86, 0.2, -1.12, 0.66, -0.55, 1.08, 0, 0.98, 0.55, 0, 0.86, -1, 0.55);
  part("#cbb1a1", -0.86, 0.3, -0.84, -0.4, -0.3, -0.6, -0.06, -0.5, 0.18, -0.4, 0.05, 0.3, -0.3, 0.5);
  part(SNOW.hi, -0.76, -0.42, -0.3, -1.25, 0.28, -0.98, 0.72, -0.8, 0.82, -0.3, 0.5, -0.26, 0.36, -0.42, 0.1, -0.2, -0.16, -0.46, -0.46, -0.22, -0.76, -0.42);
}
/** 바위 i 번 (첫째는 모래 위, 나머지는 갯바위). 갯바위는 물결이 밀려왔다 빠진다 */
export function drawRock(c: C, i: number, t: number): void {
  const [x, y, a, b] = PLAN.rocks[i], wet = i > 0;
  c.save();
  c.translate(x, y);
  drawBaked(c, `rock${i}`, { x: -a * 1.2, y: -b * 1.3, w: a * 2.4, h: b * 2.6 }, (k) => rock(k, a, b, wet));
  if (wet) {
    const u = (t * 0.45 + i * 0.37) % 1;
    c.strokeStyle = `rgba(255,255,255,${0.75 * (1 - u)})`;
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(0, b * 0.5, a * (1.14 + u * 0.22), b * (0.64 + u * 0.24), 0, 0.1, Math.PI - 0.1);
    c.stroke();
  }
  c.restore();
}
