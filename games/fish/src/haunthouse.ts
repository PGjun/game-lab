import { drawBaked } from "./bake";
import { drawGlowImage, glowImage } from "./glow";
import { DEAD_TREES, FENCE_GAP, FENCES, GRAVES, HAUNT, HAUNT_AT, SIGN } from "./hauntsite";
import type { Vec } from "./types";

/**
 * 귀신의 집 건물 (자리 hauntsite.ts): 기울어진 이층집. 창 둘과 문이 얼굴처럼 보인다.
 * 안 움직이는 부분은 한 장으로 굽고, 간판·다락 창 그림자만 매 프레임 그린다. 다른 건물처럼 테두리 선이 없다. 그림은 모두 문 가운데 발밑을 (0, 0) 으로 그린다.
 */
type C = CanvasRenderingContext2D;
const MID = 0, BOTTOM = 0;

const INK = "#3b3244", WALL = "#7f748c", WALL_LOW = "#6d637a", ROOF = "#494059", ROOF_GAP = "#3b3349", ROOF_LIT = "#5b506d", WOOD = "#6b5146", WOOD_DARK = "#4c3930";
/** 창 (가운데): 2층 둥근 창 둘이 눈, 지붕 밑 다락 창 */
const EYES = [-1, 1].map((s) => ({ x: MID + s * 47, y: BOTTOM - 78, s }));
const ATTIC = { x: MID - 4, y: BOTTOM - 168 };

/** 집터를 (0, 0) 으로 두고 그린다 */
const local = (ctx: C, draw: () => void) => { ctx.save(); ctx.translate(HAUNT_AT.x, HAUNT_AT.y); draw(); ctx.restore(); };

const shape = (c: C, fill: string, ...p: number[]) => {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  c.fillStyle = fill; c.fill();
};
const line = (c: C, col: string, w: number, ...p: number[]) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.stroke();
};
const oval = (c: C, x: number, y: number, rx: number, ry: number, f: string) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };

/** 지붕: 널이 줄줄이 어긋나고 몇 장은 빠졌다 */
function roof(c: C, seed: number, ...p: number[]): void {
  shape(c, ROOF_GAP, ...p);
  c.save();
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath(); c.clip();
  const xs = p.filter((_, i) => i % 2 === 0), ys = p.filter((_, i) => i % 2 === 1);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (let y = y1 - 9, r = 0; y > y0; y -= 10, r++) {
    for (let x = x0 - (r % 2) * 8, i = 0; x < x1; x += 16, i++) {
      const k = (i * 7 + r * 5 + seed) % 11;
      c.fillStyle = k === 3 ? "#2d2637" : k % 3 === 0 ? ROOF_LIT : ROOF;
      c.beginPath(); c.roundRect(x + 0.6, y, 14.8, 9.2, [0, 0, 5, 5]); c.fill();
    }
  }
  c.restore();
}
const pane = (lit: number) => (lit ? "#ffb347" : "#2c2738");

function house(c: C, lit: number): void {
  const w = HAUNT.w, x = -w / 2, b = BOTTOM;
  oval(c, MID + 8, b + 3, w * 0.58, 15, "rgba(50,35,50,0.28)");
  // 굴뚝 (기울었다)
  shape(c, "#6a5a66", x + 172, b - 176, x + 192, b - 180, x + 194, b - 118, x + 172, b - 118);
  shape(c, "#574a56", x + 167, b - 184, x + 195, b - 189, x + 197, b - 179, x + 169, b - 174);
  // 몸채
  shape(c, WALL, x + 6, b, x + 2, b - 104, x + w - 4, b - 104, x + w - 7, b);
  c.save();
  c.beginPath(); c.moveTo(x + 6, b); c.lineTo(x + 2, b - 104); c.lineTo(x + w - 4, b - 104); c.lineTo(x + w - 7, b); c.clip();
  c.fillStyle = WALL_LOW; c.fillRect(x, b - 28, w, 28);
  for (let y = b - 9, i = 0; y > b - 104; y -= 9.5, i++) line(c, "rgba(59,50,68,0.28)", 1.4, x, y + (i % 3) - 1, MID, y, x + w, y + ((i + 1) % 3) - 1);
  c.fillStyle = "rgba(40,30,50,0.3)"; c.fillRect(x, b - 106, w, 13);
  // 담쟁이
  for (let i = 0; i < 26; i++) { const k = i / 26; oval(c, x + 13 + Math.sin(i * 1.9) * (11 - k * 5), b - 4 - k * 82, 5.4, 4.2, i % 3 ? "#56704c" : "#688559"); }
  // 금
  line(c, "rgba(48,38,56,0.7)", 1.6, x + 172, b - 34, x + 178, b - 44, x + 174, b - 52, x + 183, b - 61);
  c.restore();
  // 가운데 뾰족 다락: 몸채보다 앞, 왼쪽으로 기운다
  const a = [MID - 38, b - 118, MID - 42, b - 186, MID + 30, b - 188, MID + 36, b - 118];
  shape(c, WALL, ...a);
  for (let i = 1; i < 7; i++) line(c, "rgba(59,50,68,0.28)", 1.4, MID - 39, b - 120 - i * 9.5, MID + 32, b - 121 - i * 9.5);
  roof(c, 2, MID - 54, b - 180, MID - 16, b - 250, MID + 44, b - 184);
  roof(c, 5, x - 18, b - 96, x + 12, b - 136, x + w - 16, b - 138, x + w + 16, b - 97);
  // 꼭대기 쇠막대
  line(c, INK, 2.4, MID - 16, b - 249, MID - 18, b - 266);
  oval(c, MID - 18, b - 268, 3.6, 3.6, INK);
  // 다락 창
  c.save(); c.translate(ATTIC.x, ATTIC.y); c.rotate(-0.05);
  c.fillStyle = WOOD; c.beginPath(); c.roundRect(-12, -15, 24, 29, [12, 12, 2, 2]); c.fill();
  c.fillStyle = pane(lit); c.beginPath(); c.roundRect(-8, -11, 16, 21, [8, 8, 1, 1]); c.fill();
  line(c, WOOD, 2, 0, -11, 0, 10); line(c, WOOD, 2, -8, 0, 8, 0);
  c.restore();
  // 눈 같은 창 둘: 위 덧문이 눈썹처럼 비스듬히 내려왔다
  for (const e of EYES) {
    c.save(); c.translate(e.x, e.y);
    c.fillStyle = WOOD; c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fill();
    c.beginPath(); c.arc(0, 0, 15.5, 0, 7); c.fillStyle = pane(lit); c.fill();
    c.save(); c.clip();
    if (!lit) { c.fillStyle = "rgba(255,255,255,0.12)"; c.beginPath(); c.moveTo(-12, 12); c.lineTo(2, -16); c.lineTo(8, -16); c.lineTo(-6, 14); c.fill(); }
    // 거미줄
    for (let i = 0; i < 4; i++) line(c, lit ? "rgba(90,50,20,0.55)" : "rgba(210,205,225,0.32)", 0.9, e.s * 15, 13, e.s * (15 - 24 * Math.cos(i * 0.5)), 13 - 24 * Math.sin(i * 0.5));
    c.restore();
    line(c, WOOD, 2.4, 0, -15, 0, 15); line(c, WOOD, 2.4, -15, 1, 15, 1);
    c.rotate(e.s * -0.32);
    shape(c, WOOD_DARK, -24, -21, 24, -21, 23, -11, -23, -11);
    c.restore();
  }
  // 문: 벌린 입 (위아래 이빨 모양 널)
  const step = b + 5;
  shape(c, "#8a8090", MID - 40, step, MID - 36, b - 5, MID + 36, b - 5, MID + 40, step);
  c.fillStyle = WOOD; c.beginPath(); c.roundRect(MID - 32, b - 58, 64, 54, [30, 30, 2, 2]); c.fill();
  c.beginPath(); c.roundRect(MID - 26, b - 52, 52, 48, [25, 25, 0, 0]);
  const g = c.createLinearGradient(0, b - 52, 0, b);
  g.addColorStop(0, "#0d0912"); g.addColorStop(0.6, lit ? "#2a1420" : "#17111e"); g.addColorStop(1, lit ? "#5a2430" : "#2a2234");
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  for (let i = 0; i < 5; i++) { const tx = MID - 26 + i * 10.4, h = [26, 19, 13, 20, 25][i]; shape(c, "#cfc3b0", tx, b - 56, tx + 10.4, b - 56, tx + 6 - (i % 2) * 2, b - 52 + h); }
  for (let i = 0; i < 4; i++) if (i !== 2) { const tx = MID - 24 + i * 12.6; shape(c, "#b5a998", tx, b - 3, tx + 10, b - 3, tx + 5, b - 13 - (i % 2) * 4); }
  c.restore();
  // 판자로 막은 자리
  line(c, WOOD, 5, x + 158, b - 14, x + 192, b - 22);
}

/** 매 프레임: 밤이면 다락 창 안을 이따금 누가 천천히 지나간다 */
function live(ctx: C, t: number, lit: number): void {
  const u = (t % 11) / 3.2;
  if (!lit || u >= 1) return;
  ctx.save(); ctx.translate(ATTIC.x, ATTIC.y); ctx.rotate(-0.05);
  ctx.beginPath(); ctx.roundRect(-8, -11, 16, 21, [8, 8, 1, 1]); ctx.clip();
  const sx = -18 + u * 36;
  oval(ctx, sx, -2, 5, 6, "#241018"); oval(ctx, sx, 13, 7.5, 11, "#241018");
  ctx.restore();
  line(ctx, WOOD, 2, ATTIC.x, ATTIC.y - 11, ATTIC.x, ATTIC.y + 10);
}
/** 길가 말뚝에 매달려 삐걱대는 간판 */
function drawSign(ctx: C, t: number): void {
  ctx.save();
  ctx.translate(SIGN.x, SIGN.y);
  drawBaked(ctx, "haunt-post", { x: -14, y: -82, w: 62, h: 90 }, post);
  ctx.translate(24, -68); ctx.rotate(Math.sin(t * 1.3) * 0.09 + 0.03);
  drawBaked(ctx, "haunt-sign", { x: -24, y: -3, w: 48, h: 54 }, sign);
  ctx.restore();
}
function post(c: C): void {
  oval(c, 3, 1, 12, 4, "rgba(50,35,50,0.26)");
  line(c, WOOD, 7, 0, 0, -3, -74);
  line(c, WOOD, 5.4, -8, -67, 42, -70);
}
/** 간판: 꼬마 유령 */
function sign(c: C): void {
  line(c, INK, 1.8, -11, 0, -11, 10); line(c, INK, 1.8, 11, 0, 11, 7);
  c.save(); c.translate(0, 27); c.rotate(-0.05);
  c.fillStyle = WOOD;
  c.beginPath(); c.roundRect(-20, -19, 40, 38, 6); c.fill();
  line(c, "rgba(50,36,30,0.5)", 1.2, -17, -6, 17, -7); line(c, "rgba(50,36,30,0.5)", 1.2, -17, 7, 17, 6);
  c.fillStyle = "#f3eee6";
  c.beginPath(); c.moveTo(-11, 13); c.lineTo(-11, -2); c.arc(0, -2, 11, Math.PI, 0); c.lineTo(11, 13); c.lineTo(7.3, 9); c.lineTo(3.7, 13); c.lineTo(0, 9); c.lineTo(-3.7, 13); c.lineTo(-7.3, 9); c.closePath(); c.fill();
  for (const s of [-1, 1]) oval(c, s * 4.2, -3, 1.9, 2.7, INK);
  oval(c, 0, 4, 2.4, 3, INK);
  c.restore();
}

function deadTree(c: C): void {
  oval(c, 4, 1, 20, 6, "rgba(50,35,50,0.26)");
  const col = "#6e5f66";
  line(c, col, 13, 0, -2, -2, -26, 3, -48); line(c, col, 6, -1, -12, -13, 0); line(c, col, 6, 1, -12, 13, 1);
  line(c, col, 8, 3, -46, -6, -68, -3, -92); line(c, col, 7, 2, -48, 18, -66, 20, -86);
  line(c, col, 5, -5, -66, -22, -76, -30, -92); line(c, col, 4.4, 17, -65, 34, -72, 42, -70); line(c, col, 4, -21, -76, -36, -74); line(c, col, 4, -4, -80, 6, -98); line(c, col, 4, 20, -76, 30, -92);
  // 옹이 얼굴
  oval(c, -3, -31, 1.9, 2.8, INK); oval(c, 3.4, -33, 1.7, 2.6, INK); oval(c, 0.4, -23, 2.2, 3.4, INK);
}
function grave(c: C, cross: boolean): void {
  oval(c, 2, 1, 15, 4.5, "rgba(50,35,50,0.26)");
  if (cross) {
    line(c, "#8d8795", 9, 0, -2, 0, -30); line(c, "#8d8795", 9, -9, -21, 9, -21);
  } else {
    c.fillStyle = "#8d8795"; c.beginPath(); c.roundRect(-12, -28, 24, 29, [12, 12, 2, 2]); c.fill();
    line(c, "#5e5868", 1.8, -5, -17, 5, -17); line(c, "#5e5868", 1.8, -5, -11, 3, -11); line(c, INK, 1.3, 11, -20, 5, -15, 8, -9);
  }
  for (const s of [-1, 1]) line(c, "#6f9455", 2, s * 11, 1, s * 13, -6);
}
function fence(c: C, n: number): void {
  for (let i = 0; i < n; i++) {
    const x = i * FENCE_GAP, a = [0.03, -0.06, 0.02, 0.2, -0.03, 0.08][i % 6], h = i % 4 === 3 ? 17 : 27;
    c.save(); c.translate(x, 0); c.rotate(a); shape(c, "#74626a", -3.6, 0, -3.6, -h, 0, -h - 6, 3.6, -h, 3.6, 0); c.restore();
  }
  line(c, "#85727a", 4, -5, -10, n * FENCE_GAP - 10, -13);
}
/** 문 앞에서 아래로 흐려지는 흙길 */
function trail(c: C): void {
  const y = BOTTOM;
  const g = c.createLinearGradient(0, y + 20, 0, y + 150);
  g.addColorStop(0, "#d3ba8e"); g.addColorStop(0.45, "rgba(211,186,142,0.85)"); g.addColorStop(1, "rgba(211,186,142,0)");
  c.fillStyle = g;
  c.beginPath(); c.moveTo(MID - 36, y);
  c.bezierCurveTo(MID - 40, y + 34, MID - 14, y + 62, MID - 24, y + 100); c.quadraticCurveTo(MID - 30, y + 128, MID - 18, y + 154);
  c.lineTo(MID + 20, y + 154); c.quadraticCurveTo(MID + 12, y + 124, MID + 20, y + 98);
  c.bezierCurveTo(MID + 28, y + 62, MID + 32, y + 36, MID + 38, y); c.fill();
}

export const drawHauntTrail = (ctx: C): void => local(ctx, () => trail(ctx));
/** 앞뒤 (y) 로 줄 세울 것들 */
export function hauntThings(ctx: C, t: number, night: number): { y: number; draw: () => void }[] {
  const lit = night > 0.3 ? 1 : 0;
  const things = [
    { y: BOTTOM, draw: () => { drawBaked(ctx, `haunt${lit}`, { x: -HAUNT.w / 2 - 26, y: BOTTOM - 290, w: HAUNT.w + 60, h: 312 }, (c) => house(c, lit)); live(ctx, t, lit); } },
    { y: SIGN.y, draw: () => drawSign(ctx, t) },
    ...DEAD_TREES.map((o) => ({ y: o.y, draw: () => { ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.s * o.flip, o.s); drawBaked(ctx, "haunt-tree", { x: -46, y: -106, w: 96, h: 116 }, deadTree); ctx.restore(); } })),
    ...GRAVES.map((o) => ({ y: o.y, draw: () => { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a); drawBaked(ctx, `haunt-grave${+o.cross}`, { x: -20, y: -38, w: 42, h: 46 }, (c) => grave(c, o.cross)); ctx.restore(); } })),
    ...FENCES.map((o) => ({ y: o.y, draw: () => { ctx.save(); ctx.translate(o.x, o.y); drawBaked(ctx, `haunt-fence${o.n}`, { x: -12, y: -42, w: o.n * FENCE_GAP + 16, h: 48 }, (c) => fence(c, o.n)); ctx.restore(); } })),
  ];
  return things.map((o) => ({ y: HAUNT_AT.y + o.y, draw: () => local(ctx, o.draw) }));
}

const WARM = [[0, "rgba(255,176,84,0.95)"], [0.35, "rgba(240,120,50,0.42)"], [1, "rgba(200,70,40,0)"]] as const;
/** 밤 불빛 (어둠을 덮은 뒤): 창과 문에서 주황빛이 샌다 */
export function drawHauntGlow(ctx: C, t: number, night: number): void {
  if (night > 0.02) local(ctx, () => above(ctx, t, night));
}
function above(ctx: C, t: number, night: number): void {
  const img = glowImage(WARM);
  // 다락 불은 이따금 끊긴다
  const cut = Math.sin(t * 1.9) + Math.sin(t * 5.3) > 1.72 ? 0.25 : 1;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const e of EYES) drawGlowImage(ctx, img, e.x, e.y + 2, 36, 0.62 * night);
  drawGlowImage(ctx, img, ATTIC.x, ATTIC.y, 30, 0.55 * night * cut);
  drawGlowImage(ctx, img, MID, BOTTOM - 6, 58, 0.3 * night);
  ctx.restore();
}

/** 문 앞에 서면 화면을 이만큼 위로 (낮은 화면에서도 지붕까지 들어오게) */
export const hauntLift = (p: Vec): number => 110 * Math.max(0, Math.min(1, (420 - Math.hypot(p.x - HAUNT.front.x, p.y - HAUNT.front.y)) / 240));
