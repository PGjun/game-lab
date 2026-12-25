import type { Cam } from "../camera";
import { drawGlowImage, glowImage } from "../glow";
import type { Vec } from "../types";
import { area } from "./area";
import { THICK, thickAt } from "./bank";
import { along, sliver, type C } from "./brush";
import { FLAT } from "./hill";
import { PLAN } from "./plan";
import { drawGlints } from "./glint";
import { STEPS } from "./sites";

/** 매 프레임 움직이는 물: 물가 물결 · 바다 반짝임(glint.ts) · 강 물줄기 · 폭포 (멈춘 바탕은 ground.ts · hill.ts) */
const seen = (c: Cam, x: number, y: number, m = 40) => x > c.x0 - m && x < c.x0 + c.w + m && y > c.y0 - m && y < c.y0 + c.h + m;

type Shore = { pts: (Vec & { nx: number; ny: number })[]; box: { x0: number; y0: number; x1: number; y1: number } };
/** 물가를 짧은 토막으로 나눈 것 (보이는 토막만 그린다). 부두 벽 · 강기슭 · 연못은 뺀다 (강은 흐르는 물줄기만) */
let shore: Shore[] | null = null;
function shoreRuns(): Shore[] {
  const out: Shore[] = [], quay = area("quay"), stream = area("stream"), pond = area("pond");
  for (const ring of area("land").rings) {
    let run: Shore["pts"] | null = null, first: Shore["pts"][number] | null = null;
    along(ring, 12, (v, o, i) => {
      const inx = v.x - o.x * 14, iny = v.y - o.y * 14;
      const outx = v.x + o.x * 14, outy = v.y + o.y * 14;
      if (quay.has(inx, iny) || stream.has(outx, outy) || pond.has(outx, outy)) return void (run = null);
      // 눈땅 · 풀밭은 아래로 두께가 있어 그 밑에서 물결이 친다
      const p = { x: v.x, y: v.y + (o.y > 0 ? THICK * o.y * thickAt(v) : 0), nx: o.x, ny: o.y };
      const last: Shore["pts"][number] | undefined = run?.at(-1);
      if (!run || run.length > 24) {
        run = last ? [last] : [];
        out.push({ pts: run, box: { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity } });
      }
      run.push(p);
      if (!i) first = p;
    });
    // 한 바퀴 돌아온 끝을 처음과 잇는다
    if (run && first) (run as Shore["pts"]).push(first);
  }
  for (const { pts, box } of out) for (const p of pts) {
    box.x0 = Math.min(box.x0, p.x); box.x1 = Math.max(box.x1, p.x);
    box.y0 = Math.min(box.y0, p.y); box.y1 = Math.max(box.y1, p.y);
  }
  return out;
}
function sea(c: C, cam: Cam, t: number) {
  shore ??= shoreRuns();
  c.strokeStyle = "rgba(255,255,255,0.8)";
  c.lineWidth = 3;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  for (const { pts, box } of shore) {
    if (box.x1 < cam.x0 - 20 || box.x0 > cam.x0 + cam.w + 20 || box.y1 < cam.y0 - 20 || box.y0 > cam.y0 + cam.h + 20) continue;
    // 물가를 따라 부드럽게 이어지는 물결 (밀려왔다 빠진다)
    pts.forEach((q, i) => {
      const k = 3 + 8 * (0.5 + 0.5 * Math.sin(t * 1.5 - (q.x + q.y) * 0.02));
      if (i) c.lineTo(q.x + q.nx * k, q.y + q.ny * k);
      else c.moveTo(q.x + q.nx * k, q.y + q.ny * k);
    });
  }
  c.stroke();
}

/** 물길: 마주 보는 두 기슭과 처음부터 잰 길이 */
type Bed = { a: Vec; b: Vec; s: number }[];
function bed(banks: [Vec, Vec][]): Bed {
  let s = 0, last: Vec | undefined;
  return banks.map(([a, b]) => {
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (last) s += Math.hypot(mid.x - last.x, mid.y - last.y);
    last = mid;
    return { a, b, s };
  });
}
/** 폭포와 디딤돌에서 끊어 물길 여러 개로 (물줄기가 돌 위로 안 지나간다). gap: 이보다 벌어지면 끊는다 */
function beds(banks: [Vec, Vec][], gap: number): Bed[] {
  const runs: [Vec, Vec][][] = [];
  let last: Vec | undefined;
  for (const [a, b] of banks) {
    if (STEPS.some(([, y]) => Math.max(a.y, b.y) > y - 14 && Math.min(a.y, b.y) < y + 18)) { last = undefined; continue; }
    if (!last || Math.hypot(a.x - last.x, a.y - last.y) > gap) runs.push([]);
    runs[runs.length - 1].push([a, b]);
    last = a;
  }
  return runs.map(bed).filter((r) => r[r.length - 1].s > 20);
}
/** 강: 둘레의 앞 절반과 뒤 절반이 마주 본다 */
const RIVER = beds(PLAN.fresh[0].slice(0, PLAN.fresh[0].length / 2).map((a, i) => [a, PLAN.fresh[0][PLAN.fresh[0].length - 1 - i]]), 60);
/** 산 위 물길 */
const BROOKS = beds(FLAT.map((v) => [{ x: v.x + 23, y: v.y }, { x: v.x - 23, y: v.y }]), 20);
/** 물길을 따라 s 만큼, 두 기슭 사이 across (0~1) 자리 */
function spot(r: Bed, s: number, across: number): Vec {
  let i = 1;
  while (i < r.length - 1 && r[i].s < s) i++;
  const p = r[i - 1], q = r[i], t = Math.max(0, Math.min(1, (s - p.s) / (q.s - p.s || 1)));
  const x = (v: Bed[number]) => v.a.x + (v.b.x - v.a.x) * across, y = (v: Bed[number]) => v.a.y + (v.b.y - v.a.y) * across;
  return { x: x(p) + (x(q) - x(p)) * t, y: y(p) + (y(q) - y(p)) * t };
}
/** 번호로 정해지는 0~1 */
const odd = (n: number, k: number) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
/** 흐르는 물: 가늘고 끝이 뾰족한 물줄기 count 개가 굽이를 따라 흐르며 길어졌다 사라진다. 가운데가 빠르고 기슭은 느리다. long: 긴 물줄기 길이의 절반 */
function flow(c: C, cam: Cam, t: number, r: Bed, count: number, long: number) {
  const len = r[r.length - 1].s;
  for (let k = 0; k < count; k++) {
    const life = 3.4 + odd(k, 1) * 2.2, age = t / life + odd(k, 2), turn = Math.floor(age), u = age - turn, n = k + turn * 97;
    const across = 0.14 + 0.72 * ((k * 0.618 + odd(n, 3) * 0.2) % 1), pace = 40 - 70 * Math.abs(across - 0.5), grow = Math.sin(u * Math.PI);
    const mid = ((k + odd(n, 4)) / count) * len + (u - 0.5) * life * pace, half = long * (0.32 + odd(n, 5) * 0.68) * grow;
    const s0 = Math.max(0, mid - half), s1 = Math.min(len, mid + half);
    if (s1 - s0 < 4) continue;
    const at = spot(r, mid, across);
    if (!seen(cam, at.x, at.y, 50)) continue;
    sliver(c, Array.from({ length: 9 }, (_, i) => spot(r, s0 + ((s1 - s0) * i) / 8, across)), (0.8 + odd(n, 6) * 0.7) * Math.min(1, grow * 1.6, (s1 - s0) / 24));
  }
}

const MIST = [[0, "rgba(255,255,255,0.75)"], [0.5, "rgba(255,255,255,0.3)"], [1, "rgba(255,255,255,0)"]] as const;
/** 폭포 하나에 떨어지는 물줄기 수 */
const DROPS = 15;
/** 폭포: 가늘게 떨어지는 물줄기 · 밑에서 부서지는 흰 물 · 물안개 */
function falls(c: C, cam: Cam, t: number) {
  for (const [x, y0, y1] of PLAN.falls) {
    if (!seen(cam, x, (y0 + y1) / 2, 100)) continue;
    c.fillStyle = "rgba(255,255,255,0.85)";
    c.beginPath();
    for (let k = 0; k < DROPS; k++) {
      const age = t * (0.6 + odd(k, 1) * 0.12) + ((k * 0.382) % 1), turn = Math.floor(age), m = k + turn * 97, half = 14 + odd(m, 3) * 18;
      const y = y0 - half + (age - turn) * (y1 - y0 + half * 2), a = Math.max(y0, y - half), b = Math.min(y1 + 2, y + half), lane = ((k + 0.2 + odd(m, 4) * 0.6) / DROPS) * 2 - 1;
      if (b - a < 3) continue;
      // 아래로 갈수록 조금 벌어진다
      const at = (v: number) => ({ x: x + lane * (23 + (4 * (v - y0)) / (y1 - y0)), y: v });
      sliver(c, [a, a + (b - a) * 0.25, (a + b) / 2, a + (b - a) * 0.75, b].map(at), Math.min(0.6 + odd(m, 5) * 0.5, (b - a) / 20));
    }
    // 물이 떨어져 부서지는 자리: 가운데가 두툼하고 양 끝이 뾰족하게 흔들린다
    const rough = (i: number, k: number) => 0.55 + 0.25 * Math.sin(i * 1.2 + t * 4.2 + k) + 0.2 * Math.sin(i * 2.1 - t * 5.6 + k * 2);
    const foot = Array.from({ length: 15 }, (_, i) => { const e = (i / 14) * 2 - 1; return { x: x + e * 30, y: y1 + 5 - e * e * 2, h: 1 - e * e }; });
    foot.forEach((p, i) => c.lineTo(p.x, p.y - 7 * p.h * rough(i, 0)));
    for (let i = 14; i >= 0; i--) c.lineTo(foot[i].x, foot[i].y + 6 * foot[i].h * rough(i, 3));
    c.closePath();
    // 거기서 아래로 번지는 가는 물결
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.45 + k / 3) % 1, w = 15 + 9 * u, y = y1 + 9 + 17 * u;
      sliver(c, [-1, -0.6, -0.2, 0.2, 0.6, 1].map((e) => ({ x: x + e * w + Math.sin(k * 2.4) * 4, y: y - e * e * 4 })), 1.3 * Math.sin(u * Math.PI));
    }
    c.fill();
    // 그 위로 부풀었다 꺼지는 동그란 거품
    c.fillStyle = "rgba(255,255,255,0.92)";
    c.beginPath();
    for (let k = 0; k < 7; k++) {
      const r = 7 + Math.sin(t * 5 + k * 2.1) * 2.4, u = x - 25 + k * 8.3, v = y1 + 5 + (k % 2) * 4;
      c.moveTo(u + r, v);
      c.ellipse(u, v, r, r * 0.62, 0, 0, Math.PI * 2);
    }
    c.fill();
    drawGlowImage(c, glowImage(MIST), x, y1 + 2, 44 + Math.sin(t * 1.3) * 3, 0.55);
  }
}
/** 민물: 강 · 산 위 물길 · 폭포 */
function fresh(c: C, cam: Cam, t: number) {
  c.fillStyle = "rgba(255,255,255,0.8)";
  c.beginPath();
  for (const r of RIVER) {
    const len = r[r.length - 1].s, mid = r[r.length >> 1].a;
    if (seen(cam, mid.x, mid.y, 420)) flow(c, cam, t, r, Math.ceil(len / 35), Math.min(38, len * 0.4));
  }
  for (const r of BROOKS) flow(c, cam, t, r, Math.ceil(r[r.length - 1].s / 10), 18);
  c.fill();
  falls(c, cam, t);
}
export function drawWater(c: C, cam: Cam, t: number): void {
  drawGlints(c, cam, t);
  sea(c, cam, t);
  fresh(c, cam, t);
}
