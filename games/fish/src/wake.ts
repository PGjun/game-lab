import type { ShownBoat } from "./boatctl";
import { hullBox, speedOf } from "./boats";
import type { Cam } from "./camera";
import { clipWet, drawSunk, hullLine } from "./hullline";
import { onIsland } from "./island";

/**
 * 물살: 뱃머리가 물을 갈라 생긴 흰 물결 두 줄이 배 양옆을 타고 뒤로 벌어지다가 끝에서 끊기며 사라진다.
 * 지나온 뱃머리 자리를 적어 두고, 자리마다 옆으로 밀려난 곳을 이어 그린다. 벌어지는 각은 배 길이에서 저절로 나온다 (배마다 맞출 것 없음).
 * 배 그림이 옆모습뿐이라 어느 쪽으로 가든 물살은 똑같이 배 뒤로 (그림이 보는 쪽의 반대로) 곧게 눕고, 위아래로는 배를 따라온다.
 * 물에 잠긴 아랫단에 걸친 물살은 배 위에도 그려 덮는다 (drawWakeOver). 서 있을 때만 배가 물에 잠긴 선에서 끊긴 둥근 물결이 나와 배보다 넓게 퍼져나간다.
 * 보이는 배 자리만 보고 저마다 자기 화면에서 그린다 (남이 모는 배도 같다, 서버에 보내는 것 없음)
 */
type C = CanvasRenderingContext2D;
/** 물살이 남는 시간 (초) · 이만큼 갈 때마다 한 자리 (px) · 배마다 많아야 · 둥근 물결 하나가 남는 시간과 띄우는 사이 (초, 들쑥날쑥) · 한 바퀴를 나누는 수 */
const LIFE = 2.3, GAP = 5, MAX = 130, LAP_LIFE = 5.5, LAP = 2, ROUND = 56;
/** 한 번에 이만큼 옮겨지거나 (px) 이만큼 안 그렸으면 (초) 새로 */
const JUMP = 90, PAUSE = 0.5;
/** 배 빠르기로 갈 수 있는 거리에 이만큼 (초 치) 더 봐준다. 넘으면 간 것이 아니라 옮겨진 것 (되돌리기·막혔다 몰아서 온 자리) · 물살이 빠르기를 따라가는 시간 (초) */
const SLACK = 0.04, EASE = 0.1;
const COLOR = "#f4fafd";

/** 뱃머리가 지나간 자리: 번호 · 때 · 배 빠르기 (px/초) · 왼쪽·오른쪽으로 밀려나는지 (땅에 막히면 아님) · 뱃머리 쪽 (1 오른쪽·-1 왼쪽) */
type Mark = { n: number; x: number; y: number; t: number; v: number; w: [boolean, boolean]; go: number; /** 줄마다 정해진 굵기 굽이 (roughOf) */ rough: number[] };
/** 서 있을 때 퍼지는 둥근 물결: 번호 · 가운데 · 때 · 자리마다 그려도 되는지 (땅에 닿으면 아님) */
type Lap = { n: number; x: number; y: number; t: number; wet: boolean[]; /** 자리마다 정해진 굵기 굽이 */ rough: number[] };
/** v: 물살을 벌리는 배 빠르기 (고르게 편 것) · calm: 둥근 물결이 보이는 정도 (서 있으면 1, 가면 곧 0) */
type Track = { x: number; y: number; t: number; v: number; n: number; rest: number; lapN: number; lapRest: number; calm: number; slid: number; marks: Mark[]; laps: Lap[] };
const tracks = new Map<number, Track>();
/** 번호마다 정해진 0~1 */
const odd = (n: number, k: number) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
/** 번호를 따라 부드럽게 오르내리는 0~1. every: 몇 자리마다 한 굽이 */
const wave = (n: number, k: number, every: number) => { const a = n / every, i = Math.floor(a), f = a - i, s = f * f * (3 - 2 * f); return odd(i, k) * (1 - s) + odd(i + 1, k) * s; };

/** 줄 (한쪽 3줄 × 양쪽) 마다 끊김 · 바깥 · 안쪽 굽이 셋. 자리 번호로 정해져 안 바뀌니 자리가 생길 때 한 번만 셈한다 */
const seedOf = (side: number, strand: number) => side * 500 + strand * 1300;
const roughOf = (n: number): number[] => [0, 1].flatMap((side) => [0, 1, 2].flatMap((strand) => { const s = n + seedOf(side, strand); return [wave(s, 1, 6), wave(s, 2, 3), wave(s, 3, 7)]; }));
/** 둥근 물결 한 바퀴의 방향 (round 의 자리마다) */
const TURN = Array.from({ length: ROUND + 1 }, (_, i) => { const a = (Math.PI * 2 * i) / ROUND - Math.PI / 2; return [Math.cos(a), Math.sin(a)] as const; });

/** 배 밑: 가장 낮은 곳 y · 길이 · 배 옆구리가 벌어지는 정도 */
function foot(b: ShownBoat): { y: number; size: number; deep: number } {
  const h = hullBox(b.kind, b), size = h.x1 - h.x0;
  return { y: hullLine(b).base, size, deep: size * 0.085 + 6 };
}
/** 땅에 닿는 쪽은 끈다 (땅 위로 안 올라오게) */
function dry(m: Mark, size: number, deep: number, ages: readonly number[]): Mark {
  for (const i of [0, 1]) for (const age of ages) {
    const y = m.y + (i ? 1 : -1) * m.go * far(m, size, deep, age);
    if (m.w[i] && (onIsland({ x: m.x, y }) || onIsland({ x: m.x, y: y - 14 }))) m.w[i] = false;
  }
  return m;
}
/** 옆으로 밀려난 만큼 (px): 배 옆구리를 따라 둥글게 벌어졌다가, 배가 지나가면 점점 느리게 더 벌어진다 */
function far(m: Mark, size: number, deep: number, age: number): number {
  const q = (age * m.v) / (size * 0.46), more = m.v * 0.085 * age * (1 - (0.4 * age) / LIFE);
  return deep * Math.sqrt(1 - (1 - Math.min(1, q)) ** 2) + more;
}

/** 둥근 물결의 한 자리 (가운데 기준). 물 닿는 선에서 시작한다. band: 잠긴 깊이, i: 몇 째 자리 (맨 뒤에서 한 바퀴), u: 퍼진 정도 0~1 */
function round(n: number, size: number, deep: number, band: number, i: number, u: number): [number, number] {
  const [cos, sin] = TURN[i], off = (size * (0.2 + 0.08 * odd(n, 1)) + band * 2) * u ** 1.15 - band * 2 + (wave(i, n + 0.1, 5) - 0.5) * (1.5 + 5.5 * u);
  return [cos * (size * 0.46 + Math.max(off, off * 0.5)), sin * (deep + off * 0.5)];
}
function ripple(n: number, b: ShownBoat, t: number): Lap {
  const { y: low, size, deep } = foot(b), band = hullLine(b).depth, l: Lap = { n, x: b.x, y: b.y + low - deep, t, wet: [], rough: [] };
  for (let i = 0; i <= ROUND; i++) {
    l.rough.push(wave(i, n + 0.7, 4.5));
    const [x, y] = round(n, size, deep, band, i, 1), p = { x: l.x + x, y: l.y + y };
    l.wet.push(!onIsland(p) && !onIsland({ x: p.x, y: p.y - 14 }));
  }
  return l;
}

function step(b: ShownBoat, t: number): Track {
  let tr = tracks.get(b.id);
  if (!tr || t < tr.t || t - tr.t > PAUSE || Math.hypot(b.x - tr.x, b.y - tr.y) > JUMP) tracks.set(b.id, (tr = { x: b.x, y: b.y, t, v: 0, n: 0, rest: 0, lapN: 0, lapRest: 0, calm: 1, slid: 0, marks: [], laps: [] }));
  const { y: low, size, deep } = foot(b), dt = t - tr.t, top = speedOf(b);
  // 한 번에 옮겨졌으면 지나간 물이 없다: 물살을 배에 붙은 그대로 같이 옮긴다 (그 거리를 빠르기로 치면 물살이 위아래로 수백 px 뻗는다)
  if (b.pulled || Math.hypot(b.x - tr.x, b.y - tr.y) > top * (dt + SLACK)) {
    const sx = b.x - tr.x, sy = b.y - tr.y;
    for (const p of [...tr.marks, ...tr.laps]) { p.x += sx; p.y += sy; }
    tr.slid += Math.abs(sx) + Math.abs(sy);
    tr.x = b.x;
    tr.y = b.y;
  }
  const dx = b.x - tr.x, dy = b.y - tr.y, gone = b.moving ? Math.hypot(dx, dy) : 0, y = b.y + low - deep - 4;
  // 옆으로 가면 가는 쪽, 거의 위아래면 배 그림이 보는 쪽
  const go = Math.abs(dx) > gone * 0.3 ? Math.sign(dx) : b.f < 0 ? -1 : 1;
  if (dt > 0) tr.v += (Math.min(top, gone / dt) - tr.v) * (1 - Math.exp(-dt / EASE));
  if (gone > 0) {
    // 위아래로 간 만큼 따라오고, 뒤로는 늘 간 거리만큼 멀어진다 (곧게 옆으로 가면 바다에 그대로 있는 것과 같다)
    const back = dx - go * gone;
    for (const m of tr.marks) { m.x += back; m.y += dy; }
    tr.slid += Math.abs(back) + Math.abs(dy);
    if (tr.slid > 10) { for (const m of tr.marks) dry(m, size, deep, [t - m.t, LIFE]); tr.slid = 0; }
    const more = gone / GAP, all = tr.rest + more;
    for (let k = 1; k <= all; k++) {
      const left = 1 - (k - tr.rest) / more;
      tr.marks.push(dry({ n: tr.n++, x: b.x + go * (size * 0.44 - gone * left), y, t: t - dt * left, v: tr.v, w: [true, true], go, rough: roughOf(tr.n - 1) }, size, deep, [LIFE / 4, LIFE]));
    }
    tr.rest = all - Math.floor(all);
    if (tr.marks.length > MAX) tr.marks.splice(0, tr.marks.length - MAX);
  }
  tr.calm = Math.min(1, Math.max(0, tr.calm + (b.moving ? -dt / 0.2 : dt / 0.5)));
  if (!b.moving) tr.lapRest += dt / (LAP * (0.6 + 0.8 * odd(tr.lapN, 2)));
  else if (!tr.calm) tr.laps.length = 0;
  for (; tr.lapRest >= 1; tr.lapRest--) tr.laps.push(ripple(tr.lapN++, b, t));
  tr.x = b.x;
  tr.y = b.y;
  tr.t = t;
  while (tr.marks.length && t - tr.marks[0].t > LIFE) tr.marks.shift();
  while (tr.laps.length && t - tr.laps[0].t > LAP_LIFE) tr.laps.shift();
  return tr;
}

/** 한쪽에 겹치는 줄: 벌어지는 배율 · 굵기 배율 · 끊기는 정도 · 피어나는 때 (0~1). 바깥 한 줄이 굵고 안쪽은 가늘게 따라온다 */
const STRANDS = [[1, 1, 1.15, 0], [0.74, 0.5, 1.6, 0.12], [0.45, 0.34, 2.6, 0.18]] as const;
/** 물결 한 줄 (side 0 왼쪽·1 오른쪽). 굵기가 0이 되는 곳에서 끊기고 이어진 줄의 양끝은 뾰족하다. 앞쪽 바깥 줄은 배의 물 닿는 선에 매달려 배를 타고 흐른다. over: 배 위에 덮을 때 */
function ribbon(c: C, b: ShownBoat, marks: readonly Mark[], side: 0 | 1, strand: number, t: number, over = false): void {
  const { size, deep } = foot(b), s = side ? 1 : -1, [wide, thin, torn, born] = STRANDS[strand], thick = (3 + size * 0.045) * thin, at = (side * 3 + strand) * 3, last = 9 * odd(seedOf(side, strand), 4), h = hullLine(b);
  let out: [number, number][] = [], back: [number, number][] = [], tip: [number, number] | undefined;
  const flush = () => {
    if (out.length > 2) {
      c.moveTo(out[0][0], out[0][1]);
      for (const p of out) c.lineTo(p[0], p[1]);
      for (let i = back.length - 1; i >= 0; i--) c.lineTo(back[i][0], back[i][1]);
      c.closePath();
    }
    out = [];
    back = [];
    tip = undefined;
  };
  // 꺾거나 멈췄다 간 자리는 잇지 않는다
  const cut = (i: number) => i <= 0 || i >= marks.length || marks[i].n - marks[i - 1].n > 3 || marks[i].go !== marks[i - 1].go;
  let from = 0, to = 0;
  for (let i = 0; i < marks.length; i++) {
    if (cut(i)) { flush(); from = i; to = i + 1; while (!cut(to)) to++; }
    const m = marks[i], hx = (m.x - b.x) * b.f;
    // 배 위에 덮을 때는 물에 잠긴 곳만 보인다: 배를 지난 자리는 셈하지 않는다 (잘린 끝이 안 보이게 조금 넉넉히)
    if (over && (hx < h.stern - 20 || hx > h.bow + 20)) { flush(); continue; }
    const age = t - m.t, u = age / LIFE, d = far(m, size, deep, age) * wide * s, hang = !strand && m.go * s > 0, gaps = m.rough[at], outer = m.rough[at + 1], inner = m.rough[at + 2];
    // 배 곁에서는 물 닿는 선에 붙어 있다가 뱃고물을 지나며 벌어진다
    const y = hang ? m.y + deep + 4 - h.base + h.flow(hx) + far(m, size, 0, age) * Math.min(1, Math.max(0, (h.bow - hx) / (h.bow - h.stern))) ** 2 : m.y + m.go * d;
    // 뱃머리에서 가늘게 나와 배 곁에서 가장 굵고, 뒤로 갈수록 가늘어지다 군데군데 끊긴다
    let w = m.w[side] ? thick * (Math.min(1, Math.max(0, u - born) * 7) * (1 - u * 0.6) - torn * u * gaps - 0.4 * u ** 4) : 0;
    // 뱃머리는 물 위에 들려 있다: 물 닿는 곳부터 굵어진다
    if (hang && m.go === b.f) w = Math.min(w, thick * Math.max(0, (h.bow - hx) / 26));
    // 안쪽 줄은 뱃고물 쪽에서만 잠긴 곳 위로 나온다 (옆은 바깥 줄 하나로 충분하다)
    if (over && !hang) w *= Math.min(1, Math.max(0, (h.stern + (h.bow - h.stern) * 0.4 - hx) / ((h.bow - h.stern) * 0.25)));
    // 줄마다 끝나는 자리를 조금씩 달리한다
    w *= Math.max(0, Math.min(1, (i - from) / 8, (to - 1 - i - last) / 9));
    if (w <= 0.2) {
      if (out.length) out.push([m.x, y]);
      flush();
      tip = [m.x, y];
      continue;
    }
    if (!out.length && tip) out.push(tip);
    // 바깥은 부서지는 물마루라 울퉁불퉁, 안쪽은 매끈
    const a = w * (0.45 + 1.1 * outer) * s, z = w * (0.4 + 0.4 * inner) * s;
    out.push([m.x, hang ? y + w * 0.6 + Math.abs(a) : y + m.go * a]);
    back.push([m.x, hang ? y : y - m.go * z]);
  }
  flush();
}
/** 서 있을 때: 물 닿는 선에서 나와 배보다 넓게 퍼지며 가늘어진다. 자리마다 굵기가 달라 군데군데 끊긴다. over: 배 위에 덮을 때 (앞쪽만, 뱃머리·배꼬리로는 잇지 않는다) */
function laps(c: C, b: ShownBoat, tr: Track, t: number, over = false): void {
  const { y: low, size, deep } = foot(b), h = hullLine(b), thick = (0.9 + size * 0.003) * tr.calm;
  for (const l of tr.laps) {
    const u = (t - l.t) / LAP_LIFE, fat = thick * Math.min(1, u * 6) * (1 - u) ** 0.7;
    const out: [number, number][] = [], back: [number, number][] = [];
    const flush = () => {
      if (out.length > 3) {
        c.moveTo(out[0][0], out[0][1]);
        for (const p of out) c.lineTo(p[0], p[1]);
        for (let i = back.length - 1; i >= 0; i--) c.lineTo(back[i][0], back[i][1]);
        c.closePath();
      }
      out.length = back.length = 0;
    };
    for (let i = 0; i <= ROUND; i++) {
      const [dx, dy] = round(l.n, size, deep, h.depth, i, u), hx = dx * b.f, x = l.x + dx, front = i > ROUND / 4 && i < (ROUND * 3) / 4, stay = front ? Math.max(0, 1 - u * 3) : 0;
      // 갓 나온 앞쪽 물결은 배의 물 닿는 선 모양이다
      const y = l.y + dy + (h.line(Math.min(h.bow, Math.max(h.stern, hx))) + deep - low - dy) * stay;
      const show = over ? (front ? Math.min(1, Math.max(0, Math.min(h.bow - 6 - hx, hx - h.stern) / 14)) : 0) : 1, w = l.wet[i] && i && i < ROUND ? fat * Math.min(0.55, 2.2 * (l.rough[i] - 0.3 - 0.2 * u)) * show : 0;
      if (w <= 0) { if (out.length) out.push([x, y]); flush(); out.push([x, y]); continue; }
      out.push([x, y - w]);
      back.push([x, y + w * 0.7]);
    }
    flush();
  }
}

/** 배와 지나온 자리가 화면에 걸치나 (물살이 옆으로 벌어지는 만큼 넉넉히) */
function inView(cam: Cam, b: ShownBoat, tr: Track): boolean {
  const m = foot(b).size + 60;
  let x0 = b.x, x1 = b.x, y0 = b.y, y1 = b.y;
  for (const p of tr.marks) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  return x1 + m > cam.x0 && x0 - m < cam.x0 + cam.w && y1 + m > cam.y0 && y0 - m < cam.y0 + cam.h;
}
/** 배보다 먼저: 바다에 남은 물살 */
export function drawWakes(c: C, cam: Cam, boats: readonly ShownBoat[], t: number): void {
  for (const id of tracks.keys()) if (!boats.some((b) => b.id === id)) tracks.delete(id);
  c.fillStyle = COLOR;
  c.beginPath();
  for (const b of boats) {
    if (b.x < cam.x0 - 600 || b.x > cam.x0 + cam.w + 600 || b.y < cam.y0 - 600 || b.y > cam.y0 + cam.h + 600) continue;
    const tr = step(b, t);
    if (!inView(cam, b, tr)) continue;
    laps(c, b, tr, t);
    for (let i = 0; i < STRANDS.length; i++) { ribbon(c, b, tr.marks, 0, i, t); ribbon(c, b, tr.marks, 1, i, t); }
  }
  c.fill();
}
/** 배를 다 그린 뒤: 잠긴 곳을 물로 덮고, 물 닿는 선을 타는 물살과 둥근 물결을 그 위에 */
export function drawWakeOver(c: C, b: ShownBoat, t: number): void {
  drawSunk(c, b, t);
  const tr = tracks.get(b.id);
  if (!tr) return;
  c.fillStyle = COLOR;
  c.beginPath();
  laps(c, b, tr, t, true);
  c.fill();
  if (!tr.marks.length) return;
  // 물 닿는 선 아래로만: 잠긴 곳에서는 어느 줄이든 배보다 위에, 물 위로 나온 옆판에는 안 올라온다
  c.save();
  clipWet(c, b);
  c.beginPath();
  for (let i = 0; i < STRANDS.length; i++) { ribbon(c, b, tr.marks, 0, i, t, true); ribbon(c, b, tr.marks, 1, i, t, true); }
  c.fill();
  c.restore();
}
