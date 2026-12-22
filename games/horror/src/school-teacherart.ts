import { drawBaked } from "@party/fish/bake";
import { seeded } from "./crayon";
import { line, oval, rect } from "./school-art";
import type { P } from "./school-map";

/**
 * 선생님과 앉은 아이 그림. 선생님은 비추는 동안 조금도 안 움직인다: 자세는 가까울수록 달라지고, 안 볼 때만 바뀐다.
 * 몸·머리는 구워 두고 팔만 매번 긋는다.
 */
type C = CanvasRenderingContext2D;
const SKIN = "#bdb7a8";
const CLOTH = "#4c4d52";
const HAIR = "#121014";
/** 안경알 자리 (머리 기준) */
const LENS = { x: 4.9, y: -20.5, r: 3.4 };

/** 치마 정장: 목이 길고 어깨가 좁다 (발 0, 어깨 -78) */
function body(c: C): void {
  rect(c, -6, -8, 4, 8, "#211c1d", 1); rect(c, 2, -8, 4, 8, "#211c1d", 1);
  c.fillStyle = "#35353a";
  c.beginPath(); c.moveTo(-9, -46); c.quadraticCurveTo(-13, -24, -11, -6); c.lineTo(11, -6); c.quadraticCurveTo(13, -24, 9, -46); c.fill();
  c.fillStyle = CLOTH;
  c.beginPath(); c.moveTo(-4, -80); c.quadraticCurveTo(-12, -78, -11, -66); c.lineTo(-9, -42); c.lineTo(9, -42); c.lineTo(11, -66); c.quadraticCurveTo(12, -78, 4, -80); c.fill();
  c.fillStyle = "#a7a294"; c.beginPath(); c.moveTo(-4, -80); c.lineTo(0, -66); c.lineTo(4, -80); c.fill();
  line(c, "#2b2b30", 1, 0, -66, 0, -43); for (let i = 0; i < 3; i++) oval(c, 1.8, -61 + i * 7, 0.9, 0.9, "#8d8a80");
  oval(c, -6.5, -69, 1.8, 1.8, "#8b2f2a");
  line(c, "rgba(12,12,16,0.5)", 1, -4, -36, -6, -10); line(c, "rgba(12,12,16,0.5)", 1, 4, -36, 5, -10);
}
/** 머리 (목 밑동 0, 0). grin: 0 다문 입 · 1 옅은 웃음 · 2 찢어진 입 */
function head(c: C, grin: number): void {
  rect(c, -2.6, -13, 5.2, 15, "#a19b8d", 2);
  oval(c, 0, -37, 7, 6, HAIR);
  oval(c, 0, -24, 13.4, 14, HAIR);
  oval(c, 0, -21, 10.6, 13, SKIN);
  c.fillStyle = HAIR; c.beginPath(); c.moveTo(-12, -20); c.quadraticCurveTo(-11, -34, 0, -34.5); c.quadraticCurveTo(11, -34, 12, -20); c.quadraticCurveTo(8, -29, 0, -29.5); c.quadraticCurveTo(-8, -29, -12, -20); c.fill();
  // 동그란 안경: 눈은 안 보이고 빛만 되비친다
  for (const s of [-1, 1]) { oval(c, s * LENS.x, LENS.y, LENS.r + 0.9, LENS.r + 0.9, "#15131a"); oval(c, s * LENS.x, LENS.y, LENS.r, LENS.r, "#dfe5e2"); }
  line(c, "#15131a", 1, -1, -21, 1, -21);
  if (grin === 0) line(c, "#4d3a38", 1.1, -2.6, -12.4, 2.6, -12.4);
  else if (grin === 1) { c.strokeStyle = "#4b2523"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-6, -14.4); c.quadraticCurveTo(0, -9.8, 6, -14.4); c.stroke(); }
  else { c.fillStyle = "#0b0406"; c.beginPath(); c.moveTo(-8.4, -16); c.quadraticCurveTo(0, -11, 8.4, -16); c.quadraticCurveTo(6, -2, 0, -1.4); c.quadraticCurveTo(-6, -2, -8.4, -16); c.fill(); for (let i = -2; i <= 2; i++) rect(c, i * 2.6 - 0.9, -13.2 + (2 - Math.abs(i)) * 0.6, 1.9, 2.6, "#c9c2ac"); }
}

export type TeacherLook = {
  /** 0 서 있음 · 1 고개를 듦 · 2 팔을 뻗음 · 3 코앞 */
  pose: number;
  /** 나 있는 쪽 */
  dir: P;
  /** 자세마다 다른 고개·손 (안 볼 때마다 바뀐다) */
  twist: number;
};
/** 몸 기울기·고개 꺾임 (안광도 같은 셈을 써서 안경에서 안 벗어난다) */
const seedOf = (o: TeacherLook): (() => number) => seeded(o.twist * 13 + o.pose + 3);
function bend(o: TeacherLook, rnd: () => number): { side: number; lean: number; tilt: number } {
  const side = o.dir.x < 0 ? -1 : 1;
  return {
    side,
    lean: o.pose === 3 ? o.dir.x * 0.2 : o.pose === 2 ? o.dir.x * 0.08 : 0,
    tilt: o.pose === 0 ? 0.08 * side : (0.25 + rnd() * 0.5) * (rnd() > 0.5 ? 1 : -1) * (o.pose === 1 ? 0.7 : 1),
  };
}
/** 선생님 하나 (발 자리 p) */
export function drawTeacher(ctx: C, p: P, o: TeacherLook): void {
  const rnd = seedOf(o);
  const { side, lean, tilt } = bend(o, rnd);
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 16, 4.4, 0, 0, 7); ctx.fill();
  ctx.translate(p.x, p.y);
  ctx.rotate(lean);
  drawBaked(ctx, "school-teacher", { x: -15, y: -83, w: 30, h: 85 }, body);
  // 팔: 무릎 아래까지 온다. 한 손에는 출석부
  for (const s of [-1, 1]) {
    const reach = o.pose === 3 || (o.pose === 2 && s === side);
    const hand = reach ? { x: o.dir.x * (o.pose === 3 ? 34 : 30) + s * (6 + rnd() * 4), y: -48 + o.dir.y * 20 - rnd() * 8 } : { x: s * (13 + rnd() * 2), y: -16 - rnd() * 3 };
    const elbow = { x: s * 15 + (reach ? o.dir.x * 8 : 0), y: reach ? -62 - rnd() * 8 : -46 };
    line(ctx, "#3e3f44", 5, s * 9, -74, elbow.x, elbow.y);
    line(ctx, SKIN, 3, elbow.x, elbow.y, hand.x, hand.y);
    if (!reach && s === -side) { ctx.save(); ctx.translate(hand.x, hand.y); rect(ctx, -9, -5, 18, 24, "#141214", 1); rect(ctx, -6, 0, 12, 5, "#a8a18c"); ctx.restore(); }
    const a = reach ? Math.atan2(o.dir.y * 0.6, o.dir.x) : Math.PI / 2;
    for (let i = -1; i <= 1; i++) line(ctx, SKIN, 1.3, hand.x, hand.y, hand.x + Math.cos(a + i * 0.38) * 11, hand.y + Math.sin(a + i * 0.38) * 11);
  }
  ctx.translate(0, -78);
  ctx.rotate(tilt);
  drawBaked(ctx, `school-teacher-h${Math.max(0, o.pose - 1)}`, { x: -16, y: -45, w: 32, h: 48 }, (c) => head(c, Math.max(0, o.pose - 1)));
  ctx.restore();
}
/** 안경알 빛 (머리 자리 기준, 알 크기 그대로에 옅은 번짐) */
function shine(c: C, far = 8): void {
  for (const s of [-1, 1]) {
    const x = s * LENS.x, g = c.createRadialGradient(x, LENS.y, 0, x, LENS.y, far);
    g.addColorStop(0, "#eef3ee"); g.addColorStop((LENS.r - 0.5) / far, "#dfe5e2"); g.addColorStop((LENS.r + 0.1) / far, "rgba(200,214,210,0.24)"); g.addColorStop(1, "rgba(180,200,196,0)");
    c.fillStyle = g; c.beginPath(); c.arc(x, LENS.y, far, 0, 7); c.fill();
  }
}
/** 어둠 속에서도 안경알은 빛난다 (어둠을 덮은 뒤에, 선생님과 같은 자세로) */
export function drawGlint(ctx: C, p: P, o: TeacherLook, k: number): void {
  if (k <= 0) return;
  const { lean, tilt } = bend(o, seedOf(o));
  ctx.save();
  ctx.globalAlpha = k;
  ctx.translate(p.x, p.y); ctx.rotate(lean);
  ctx.translate(0, -78); ctx.rotate(tilt);
  drawBaked(ctx, "school-shine", { x: -14, y: -30, w: 28, h: 19 }, shine);
  ctx.restore();
}

/** 출석한 아이: 단발·짧은 머리 두 가지. turn 0 칠판을 본다 · 1 이쪽을 본다 (머리만 돈다) */
export function drawKidGhost(ctx: C, p: P, i: number, turn: number, standing: boolean): void {
  const girl = i % 2 === 0, k = turn > 0.75 ? 2 : turn > 0.35 ? 1 : 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  drawBaked(ctx, `school-kid-${girl ? 1 : 0}-${k}-${standing ? 1 : 0}`, { x: -18, y: -52, w: 36, h: 56 }, (c) => {
    if (standing) { rect(c, -5, -8, 3.6, 8, "#8d897e", 1); rect(c, 1.4, -8, 3.6, 8, "#8d897e", 1); }
    c.fillStyle = "#6d706c"; c.beginPath(); c.moveTo(-8, -22); c.quadraticCurveTo(-11, -12, -10, -4); c.lineTo(10, -4); c.quadraticCurveTo(11, -12, 8, -22); c.fill();
    rect(c, -7, -23, 14, 3.6, "#b4b1a4", 1);
    const y = -34;
    oval(c, 0, y, 14, 13, "#a9a598");
    if (k === 0) { oval(c, 0, y, 14.4, 13.4, HAIR); if (girl) rect(c, -14, y, 28, 12, HAIR, 4); else rect(c, -9, y + 9, 18, 5, "#a9a598", 2); return; }
    // 얼굴: 눈 자리가 비었다
    const dx = k === 1 ? 5 : 0;
    for (const s of [-1, 1]) oval(c, dx + s * 5, y + 3, 2.8, 3.6, "#0b090c");
    if (k === 2) line(c, "#37262a", 1, -2, y + 9, 2, y + 9);
    c.fillStyle = HAIR; c.beginPath(); c.ellipse(-dx * 0.4, y - 3, 14.6, 11.6, 0, Math.PI, 0); c.fill(); rect(c, -14.4 - dx * 0.2, y - 5, 28.8, 4.4, HAIR);
    if (girl) for (const s of [-1, 1]) rect(c, s > 0 ? 10 : -14.6, y - 4, 4.6, 16, HAIR, 2);
  });
  ctx.restore();
}

/** 얼굴 한 장: 게임 속 머리(`head`)와 같은 자리·비율을 크게. 머리 단위 U 배, 가운데는 안경 조금 아래 */
const FACE = { w: 34, h: 48, y: -16, u: 24 };
let face: { skin: HTMLCanvasElement; light: HTMLCanvasElement } | undefined;
function sheet(paint: (c: C) => void): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = FACE.w * FACE.u; cv.height = FACE.h * FACE.u;
  const c = cv.getContext("2d")!;
  c.setTransform(FACE.u, 0, 0, FACE.u, cv.width / 2, cv.height / 2 - FACE.y * FACE.u);
  paint(c);
  return cv;
}
/** 턱이 빠지게 벌린 입: 속은 새까맣고 윗니 끝만 희미하다 */
function gape(c: C, rnd: () => number): void {
  // 팽팽하게 당겨진 볼
  c.lineCap = "round";
  for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, x = 5.6 + rnd() * 2.6; c.strokeStyle = `rgba(14,10,12,${0.25 + rnd() * 0.3})`; c.lineWidth = 0.1 + rnd() * 0.12; c.beginPath(); c.moveTo(s * x, -15 + rnd() * 2); c.quadraticCurveTo(s * (x + 0.7), -9, s * (x - 1.2 - rnd()), -4 + rnd() * 4); c.stroke(); }
  const mouth = new Path2D("M-5.4-13.2C-3-12.9-1.4-13.3 0-13.2C1.4-13.3 3-12.9 5.4-13.2C6.4-10.4 5 2 0 2.1C-5 2-6.4-10.4-5.4-13.2Z");
  for (const [lw, a] of [[2.6, 0.18], [1.8, 0.24], [1.1, 0.34], [0.5, 0.5]]) { c.strokeStyle = `rgba(12,6,8,${a})`; c.lineWidth = lw; c.stroke(mouth); }
  c.fillStyle = "#020102"; c.fill(mouth);
  c.save(); c.clip(mouth);
  for (let i = -4; i <= 4; i++) { const x = i * 1.08 + (rnd() - 0.5) * 0.2, y = -13.5, len = 1 + rnd() * 1.1 - Math.abs(i) * 0.1; const g = c.createLinearGradient(0, y, 0, y + len + 0.4); g.addColorStop(0, "#0c090a"); g.addColorStop(1, ["#5a5343", "#4e483b", "#3b362d", "#241f1c", "#141011"][Math.abs(i)]); c.fillStyle = g; c.beginPath(); c.roundRect(x - 0.46, y, 0.92 + rnd() * 0.12, len + 0.4, 0.34); c.fill(); }
  // 목구멍 쪽으로 늘어진 침 두 줄
  c.strokeStyle = "rgba(120,116,106,0.22)"; c.lineWidth = 0.1;
  for (const x of [-2.9, 2.2]) { c.beginPath(); c.moveTo(x, -12); c.quadraticCurveTo(x * 1.1, -6, x * 0.8, 0.6); c.stroke(); }
  c.restore();
}
/** 벌린 턱 끝 자리 */
const JAW = 4.5;
/** 잡혔을 때의 얼굴: 거의 어둠에 묻히고 안경알과 벌린 입만 남는다 */
function closeHead(c: C): void {
  const rnd = seeded(8);
  const blob = (x: number, y: number, rx: number, ry: number, stops: [number, string][]) => {
    c.save(); c.translate(x, y); c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [a, col] of stops) g.addColorStop(a, col);
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
  };
  oval(c, 0, -37, 7, 6, "#0a080c"); oval(c, 0, -24, 13.4, 14, "#0a080c");
  // 얼굴: 아래에서 약하게 받은 빛, 이마와 볼 바깥은 어둠
  c.save();
  c.beginPath();
  c.moveTo(-10.6, -21); c.bezierCurveTo(-10.6, -38.4, 10.6, -38.4, 10.6, -21); c.bezierCurveTo(10.4, -11, 8.4, JAW, 0, JAW); c.bezierCurveTo(-8.4, JAW, -10.4, -11, -10.6, -21);
  c.clip();
  c.fillStyle = "#0e0c0e"; c.fillRect(-12, -36, 24, 42);
  blob(0, -4, 9, 10, [[0, "#48443e"], [0.6, "#2b2726"], [1, "rgba(14,12,14,0)"]]);
  blob(0, -17, 10.6, 13.5, [[0, "#5b564d"], [0.45, "#48443e"], [0.75, "#272423"], [1, "rgba(14,12,14,0)"]]);
  // 광대 아래로 꺼진 볼 (비스듬히)
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * 6.6, -12.4); c.rotate(s * 0.45);
    blob(0, 0, 2.3, 5.6, [[0, "rgba(9,7,9,0.85)"], [0.5, "rgba(9,7,9,0.5)"], [1, "rgba(9,7,9,0)"]]);
    c.restore();
  }
  // 콧날: 한쪽만 빛을 받는다. 콧구멍은 그늘로만
  c.fillStyle = "rgba(12,9,11,0.55)"; c.beginPath(); c.moveTo(0.3, -22); c.quadraticCurveTo(0.6, -18, 1.7, -15.7); c.quadraticCurveTo(0.9, -14.9, 0, -15); c.quadraticCurveTo(0.35, -18, 0.3, -22); c.fill();
  blob(-0.25, -17.4, 0.55, 3.6, [[0, "rgba(150,143,128,0.5)"], [1, "rgba(150,143,128,0)"]]);
  blob(0, -14.8, 1.7, 0.6, [[0, "rgba(9,6,8,0.9)"], [1, "rgba(9,6,8,0)"]]);
  // 살갗의 잔금
  c.strokeStyle = "rgba(20,16,17,0.3)"; c.lineWidth = 0.08;
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; let x = s * (3 + rnd() * 4), y = -17 + rnd() * 7; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 3; j++) c.lineTo((x += (rnd() - 0.4) * 0.8 * s), (y += 0.3 + rnd() * 0.7)); c.stroke(); }
  c.restore();
  // 빗어 넘긴 앞머리 (게임 그림과 같은 선)
  c.fillStyle = "#0a080c"; c.beginPath(); c.moveTo(-12, -20); c.quadraticCurveTo(-11, -34, 0, -34.5); c.quadraticCurveTo(11, -34, 12, -20); c.quadraticCurveTo(8, -29, 0, -29.5); c.quadraticCurveTo(-8, -29, -12, -20); c.fill();
  for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1, x = rnd() * 11; c.strokeStyle = `rgba(74,68,80,${0.1 + rnd() * 0.22})`; c.lineWidth = 0.08 + rnd() * 0.1; c.beginPath(); c.moveTo(s * x * 0.15, -36.5); c.quadraticCurveTo(s * x * 0.8, -35, s * x, -29.6 + x * x * 0.055); c.stroke(); }
  // 눈두덩 그늘 위에 안경테
  for (const s of [-1, 1]) {
    blob(s * LENS.x, LENS.y, 6.4, 6.4, [[0, "#070508"], [0.66, "rgba(7,5,8,0.92)"], [1, "rgba(7,5,8,0)"]]);
    oval(c, s * LENS.x, LENS.y, LENS.r + 0.7, LENS.r + 0.7, "#15131a");
    oval(c, s * LENS.x, LENS.y, LENS.r, LENS.r, "#7d8683");
  }
  line(c, "#15131a", 0.7, -1.2, -21, 1.2, -21);
  gape(c, rnd);
}
const closeFace = (): NonNullable<typeof face> => (face ??= { skin: sheet(closeHead), light: sheet((c) => shine(c, 5.6)) });
/** 어둠 속 안광 둘이 입을 벌린 채 달려들어 얼굴이 된다 (k 0~1 다가온 정도, 화면 CSS px 좌표) */
export function drawCaughtFace(ctx: C, w: number, h: number, k: number, shake: P): void {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  const { skin, light } = closeFace();
  // 안경이 화면 너비를 넘치게
  const s = Math.min(w / 17.6, h / 30) * (0.1 + 0.9 * k);
  ctx.save();
  ctx.translate(w / 2 + shake.x, h / 2 + shake.y);
  ctx.rotate(-0.05);
  // 안경부터 입까지가 화면 가운데
  const top = (FACE.y - FACE.h / 2 + 13.4) * s;
  const put = (img: HTMLCanvasElement, a: number): void => { ctx.globalAlpha = a; ctx.drawImage(img, (-FACE.w * s) / 2, top, FACE.w * s, FACE.h * s); };
  put(skin, Math.min(1, Math.max(0, (k - 0.2) / 0.4)));
  put(light, 1);
  ctx.restore();
}
/** 처음 잡힐 때 굽느라 멈칫하지 않게 미리 굽는다 */
export const warmTeacher = (): void => void closeFace();
export const dropTeacher = (): void => { face = undefined; };
