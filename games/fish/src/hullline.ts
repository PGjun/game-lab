import { bobOf, drawBoatBack, drawBoatFront } from "./boat";
import type { ShownBoat } from "./boatctl";

/**
 * 배가 물에 잠기는 선: 배 그림을 한 번 그려 보고 아래 윤곽을 읽어, 그 곡선을 따라 살짝 위에 물 닿는 선을 잡는다.
 * 뱃머리는 들려 있어 물에 안 닿는다. 배나 선체를 새로 넣어도 따로 맞출 것이 없다 (모양마다 한 번만 읽는다).
 */
type C = CanvasRenderingContext2D;
/** 살피는 범위 (배 자리 기준 px) · 읽는 배율 */
const X = 200, TOP = -40, H = 130, RES = 2;
/** 물 닿는 선이 배 밑 모양을 따라 앞뒤로 들리는 정도 (0 이면 평평, 1 이면 배 밑과 같은 곡선) */
const BEND = 0.3;
/** 잠기는 깊이: 배 길이의 몇 배 (작은 배는 그만큼 얕게) */
const SINK = 0.043;

/** 배 기준 px, 뱃머리가 +x. base: 가장 낮은 곳 · stern, bow: 물에 닿는 끝 · low: 아래 윤곽 · line: 물 닿는 선 · flow: 물살이 타는 선 (뒤로 가며 다시 들리지 않는다) */
export type HullLine = { base: number; depth: number; stern: number; bow: number; low: (x: number) => number; line: (x: number) => number; flow: (x: number) => number };
const known = new Map<string, HullLine>();

function read(b: ShownBoat): HullLine {
  const cv = document.createElement("canvas");
  cv.width = X * 2 * RES;
  cv.height = H * RES;
  const c = cv.getContext("2d", { willReadFrequently: true })!;
  c.setTransform(RES, 0, 0, RES, X * RES, -TOP * RES);
  const still = { ...b, id: 0, x: 0, y: 0, f: 1, moving: false } as ShownBoat;
  drawBoatBack(c, still, 0);
  drawBoatFront(c, still, 0);
  const px = c.getImageData(0, 0, cv.width, cv.height).data, raw: number[] = [];
  for (let i = 0; i < X * 2; i++) {
    let y = cv.height - 1;
    while (y >= 0 && px[(y * cv.width + i * RES) * 4 + 3] < 128) y--;
    raw.push(y < 0 ? TOP : TOP + (y + 1) / RES);
  }
  // 장식 때문에 울퉁불퉁한 곳은 고르게
  const even = (list: number[], r: number) => list.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - r); k <= Math.min(list.length - 1, i + r); k++) { s += list[k]; n++; } return s / n; });
  const smooth = even(raw, 7);
  const at = (list: number[]) => (x: number) => { const p = Math.min(list.length - 1.001, Math.max(0, x + X)), i = Math.floor(p); return list[i] + (list[i + 1] - list[i]) * (p - i); };
  const base = Math.max(...smooth), wide = raw.filter((y) => y > TOP).length, depth = wide * SINK;
  const mid = smooth.reduce((s, y, i) => (y > base - 1 ? [s[0] + i, s[1] + 1] : s), [0, 0]), center = mid[0] / mid[1];
  // 배 밑이 앞뒤로 들리는 모양을 넓게 펴서, 끝에서 꺾이지 않는 완만한 곡선 하나로
  const spread = Math.round(wide * 0.09), rise = even(even(smooth.map((y) => Math.min(depth * 2.5, base - y)), spread), spread), least = Math.min(...rise);
  const line = rise.map((up) => base - depth - BEND * (up - least));
  let a = Math.floor(center), z = a;
  // 끝은 고르게 편 것이 아니라 진짜 윤곽으로: 뒤 모서리가 안 덮인 채 남지 않게
  const wet = (i: number) => Math.max(raw[i], smooth[i]) > line[i];
  while (a > 0 && wet(a - 1)) a--;
  while (z < line.length - 1 && wet(z + 1)) z++;
  const flow = line.slice();
  for (let i = 0; i < flow.length; i++) flow[i] = line[Math.min(z, Math.max(a, i))];
  for (let i = flow.length - 2; i >= 0; i--) flow[i] = Math.max(flow[i], flow[i + 1]);
  return { base, depth, stern: a - X, bow: z - X, low: at(raw), line: at(line), flow: at(flow) };
}
export function hullLine(b: ShownBoat): HullLine {
  const key = `${b.kind}:${b.ship?.look.hull ?? ""}`;
  let h = known.get(key);
  if (!h) known.set(key, (h = read(b)));
  return h;
}

/** 배 둘레에서 물 닿는 선 아래만 남긴다 (그 위에 물살을 덮는다 wake.ts) */
export function clipWet(c: C, b: ShownBoat): void {
  const h = hullLine(b), p = new Path2D();
  p.moveTo(b.x + b.f * (h.stern - 1), b.y + h.base + 30);
  for (let x = h.stern - 1; x < h.bow; x += 3) p.lineTo(b.x + b.f * x, b.y + h.line(x));
  p.lineTo(b.x + b.f * h.bow, b.y + h.line(h.bow));
  p.lineTo(b.x + b.f * h.bow, b.y + h.base + 30);
  c.clip(p);
}

/** 배를 다 그린 뒤: 잠긴 곳에 물빛을 덮는다 (물속으로 배 바닥이 옅게 비친다) */
export function drawSunk(c: C, b: ShownBoat, t: number): void {
  const h = hullLine(b), bob = bobOf(b, t);
  c.save();
  c.translate(b.x, b.y);
  c.scale(b.f, 1);
  c.fillStyle = "rgba(50,110,173,0.74)";
  c.beginPath();
  for (let x = h.stern - 1; x <= h.bow; x += 3) c.lineTo(x, h.line(x));
  c.lineTo(h.bow, h.line(h.bow));
  // 모서리가 깎이지 않게 촘촘히, 뒤 끝은 한 칸 더
  for (let x = h.bow; x >= h.stern - 1; x--) c.lineTo(x, Math.max(h.line(x), h.low(x) + bob + 0.4));
  c.closePath();
  c.fill();
  c.restore();
}
