import type { Cam } from "../camera";
import { drawGlowImage, glowImage } from "../glow";
import { MAP, onIsland } from "../island";
import type { Vec } from "../types";
import { area } from "./area";
import { along, stroke, type C } from "./brush";
import { FLAT } from "./hill";
import { PLAN } from "./plan";

/** 매 프레임 움직이는 물: 물가 물결 · 잔물결 · 강물 살 · 폭포 (멈춘 바탕은 ground.ts · hill.ts) */
const seen = (c: Cam, x: number, y: number, m = 40) => x > c.x0 - m && x < c.x0 + c.w + m && y > c.y0 - m && y < c.y0 + c.h + m;

type Shore = { pts: (Vec & { nx: number; ny: number })[]; box: { x0: number; y0: number; x1: number; y1: number } };
/** 물가를 짧은 토막으로 나눈 것 (보이는 토막만 그린다). 부두 벽과 강기슭은 뺀다 (강은 흐르는 물살만) */
let shore: Shore[] | null = null;
function shoreRuns(): Shore[] {
  const out: Shore[] = [], sand = area("sand"), quay = area("quay"), stream = area("stream");
  for (const ring of area("land").rings) {
    let run: Shore["pts"] | null = null;
    along(ring, 12, (v, o) => {
      const inx = v.x - o.x * 14, iny = v.y - o.y * 14;
      if (quay.has(inx, iny) || stream.has(v.x + o.x * 14, v.y + o.y * 14)) return void (run = null);
      // 눈땅 · 풀밭은 아래로 두께가 있어 그 밑에서 물결이 친다
      const p = { x: v.x, y: v.y + (o.y > 0 && !sand.has(inx, iny) ? 15 * o.y : 0), nx: o.x, ny: o.y };
      const last: Shore["pts"][number] | undefined = run?.at(-1);
      if (!run || run.length > 24) {
        run = last ? [last] : [];
        out.push({ pts: run, box: { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity } });
      }
      run.push(p);
    });
  }
  for (const { pts, box } of out) for (const p of pts) {
    box.x0 = Math.min(box.x0, p.x); box.x1 = Math.max(box.x1, p.x);
    box.y0 = Math.min(box.y0, p.y); box.y1 = Math.max(box.y1, p.y);
  }
  return out;
}
/** 잔물결 자리 (바다 위에만) */
let ripples: (Vec & { ph: number })[] | null = null;
const makeRipples = () => Array.from({ length: 1300 }, (_, k) => ({
  x: MAP.x0 + ((k * 1031) % (MAP.x1 - MAP.x0)), y: MAP.y0 + ((k * 1597) % (MAP.y1 - MAP.y0)), ph: k * 1.7,
})).filter((r) => ![[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40]].some(([u, v]) => onIsland({ x: r.x + u, y: r.y + v })));

function sea(c: C, cam: Cam, t: number) {
  shore ??= shoreRuns();
  ripples ??= makeRipples();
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
  c.strokeStyle = "rgba(255,255,255,0.38)";
  c.lineWidth = 2;
  c.beginPath();
  for (const r of ripples) {
    const x = r.x + Math.sin(t * 0.4 + r.ph) * 14;
    if (!seen(cam, x, r.y)) continue;
    c.moveTo(x - 9, r.y);
    c.quadraticCurveTo(x, r.y - 7, x + 9, r.y);
  }
  c.stroke();
}

/** 강 가운데 선 (둘레의 앞 절반과 뒤 절반이 마주 본다)과 폭, 처음부터 잰 길이 */
const RIVER = (() => {
  const edge = PLAN.fresh[0], n = edge.length / 2;
  let s = 0;
  return Array.from({ length: n }, (_, i) => {
    const a = edge[i], b = edge[edge.length - 1 - i], p = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, w = Math.hypot(a.x - b.x, a.y - b.y);
    const q = i ? { x: (edge[i - 1].x + edge[edge.length - i].x) / 2, y: (edge[i - 1].y + edge[edge.length - i].y) / 2 } : p;
    s += Math.hypot(p.x - q.x, p.y - q.y);
    return { ...p, w, s };
  });
})();
const RIVER_LEN = RIVER[RIVER.length - 1].s;
/** 강을 따라 s 만큼, 가운데서 off (폭의 몫 -0.5~0.5) 벗어난 자리 */
function riverAt(s: number, off: number): Vec {
  let i = 1;
  while (i < RIVER.length - 1 && RIVER[i].s < s) i++;
  const a = RIVER[i - 1], b = RIVER[i], d = b.s - a.s || 1, t = Math.min(1, (s - a.s) / d), w = (a.w + (b.w - a.w) * t) * off;
  return { x: a.x + (b.x - a.x) * t - ((b.y - a.y) / d) * w, y: a.y + (b.y - a.y) * t + ((b.x - a.x) / d) * w };
}
function flow(c: C, cam: Cam, t: number) {
  const mid = RIVER[RIVER.length >> 1];
  if (!seen(cam, mid.x, mid.y, 420)) return;
  c.strokeStyle = "rgba(255,255,255,0.65)";
  c.lineWidth = 2;
  c.beginPath();
  for (let k = 0; k < 34; k++) {
    const s = (t * 38 + k * 67) % RIVER_LEN, off = (((k * 37) % 56) / 56 - 0.5) * 0.7, a = riverAt(s, off);
    if (!seen(cam, a.x, a.y)) continue;
    const b = riverAt(Math.min(RIVER_LEN, s + 14), off);
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
  }
  c.stroke();
}

const MIST = [[0, "rgba(255,255,255,0.75)"], [0.5, "rgba(255,255,255,0.3)"], [1, "rgba(255,255,255,0)"]] as const;
/** 폭포: 떨어지는 물줄기 · 밑의 물거품과 물안개. 산 위 물길도 살랑살랑 흐른다 */
function falls(c: C, cam: Cam, t: number) {
  if (!seen(cam, 1090, 460, 260)) return;
  for (const [x, y0, y1] of PLAN.falls) {
    const h = y1 - y0;
    for (let k = 0; k < 11; k++) {
      const u = x - 23 + k * 4.6 + (k % 3), v = (t * 1.15 + ((k * 5) % 11) / 11) % 1, a = y0 + h * v, len = 16 + ((k * 7) % 4) * 6;
      stroke(c, k % 3 ? "rgba(238,250,253,0.85)" : "rgba(190,232,241,0.9)", k % 3 ? 3 : 4, u, a, u, Math.min(y1, a + len));
      if (a > y1 - len) stroke(c, "rgba(238,250,253,0.85)", 3, u, y0 + 2, u, y0 + 2 + len - (y1 - a));
    }
    c.fillStyle = "rgba(255,255,255,0.92)";
    for (let k = 0; k < 7; k++) {
      const r = 7 + Math.sin(t * 5 + k * 2.1) * 2.4;
      c.beginPath();
      c.ellipse(x - 27 + k * 9, y1 + 5 + (k % 2) * 4, r, r * 0.62, 0, 0, 7);
      c.fill();
    }
    drawGlowImage(c, glowImage(MIST), x, y1 + 2, 44 + Math.sin(t * 1.3) * 3, 0.55);
  }
  c.strokeStyle = "rgba(255,255,255,0.7)";
  c.lineWidth = 2;
  c.beginPath();
  for (let k = 0; k < 9; k++) {
    const i = Math.floor((t * 7 + k * (FLAT.length / 9)) % FLAT.length), p = FLAT[i], q = FLAT[i + 1];
    if (!q || Math.hypot(q.x - p.x, q.y - p.y) > 40) continue;
    const off = ((k * 13) % 26) - 13;
    c.moveTo(p.x + off, p.y);
    c.lineTo(q.x + off, q.y);
  }
  c.stroke();
}
export function drawWater(c: C, cam: Cam, t: number): void {
  sea(c, cam, t);
  flow(c, cam, t);
  falls(c, cam, t);
}
