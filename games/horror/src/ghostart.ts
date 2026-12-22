import { BLOB_R } from "@party/art";
import { drawBaked } from "@party/fish/bake";
import { drawKid } from "@party/fish/kid";
import type { Look } from "@party/fish/mylook";
import { lookKey } from "./looks";
import { seeded } from "./crayon";
import type { P } from "./house";

/**
 * 귀신 그림: 마을 캐릭터와 같은 둥근 머리·비례에서 키와 팔만 길게 늘어난 것. 머리카락이 얼굴을 덮고, 쫓을 때만 얼굴이 드러난다.
 * 자세는 초당 몇 번만 바뀌어 뚝뚝 끊긴다. 몸·머리는 구워 두고 옮기고 기울인다.
 */
type C = CanvasRenderingContext2D;
/** 자세가 바뀌는 빠르기 (번/초) */
const POSES = 7;
const SKIN = "#c9c4b6";
const HAIR = "#0d0b10";

function dress(c: C): void {
  const g = c.createLinearGradient(0, -54, 0, 0);
  g.addColorStop(0, "#b7b1a0");
  g.addColorStop(0.55, "#8f8a7d");
  g.addColorStop(1, "#2e2b2c");
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-6, -54);
  c.quadraticCurveTo(-11, -50, -10, -40);
  c.quadraticCurveTo(-12, -20, -16, -3);
  for (let i = 0; i <= 8; i++) c.lineTo(-16 + i * 4, i % 2 ? -8 : -1);
  c.quadraticCurveTo(12, -20, 10, -40);
  c.quadraticCurveTo(11, -50, 6, -54);
  c.fill();
  c.strokeStyle = "rgba(40,34,32,0.4)";
  c.lineWidth = 1;
  c.beginPath();
  for (const x of [-6, -1, 5]) { c.moveTo(x * 0.6, -40); c.quadraticCurveTo(x, -22, x * 1.7, -7); }
  c.stroke();
  c.fillStyle = "rgba(46,38,34,0.35)";
  for (const [x, y, r] of [[-5, -30, 4], [4, -18, 5], [-8, -12, 4]]) { c.beginPath(); c.ellipse(x, y, r, r * 1.5, 0.3, 0, 7); c.fill(); }
}

/** 등 뒤로 늘어진 머리 */
function backHair(c: C): void {
  c.fillStyle = HAIR;
  c.beginPath();
  c.moveTo(-16, -4);
  c.quadraticCurveTo(-19, 20, -13, 40);
  for (let i = 0; i <= 6; i++) c.lineTo(-13 + i * 4.3, i % 2 ? 34 : 43);
  c.quadraticCurveTo(19, 20, 16, -4);
  c.fill();
}

/** 머리 (가운데 0, 0). 쫓을 때: 머리카락이 갈라지고 눈과 입이 크게 벌어진다 */
function head(c: C, chase: boolean): void {
  c.fillStyle = SKIN;
  c.beginPath();
  c.ellipse(0, 1.5, 14, chase ? 18 : 15.5, 0, 0, 7);
  c.fill();
  if (chase) {
    c.fillStyle = "rgba(20,14,20,0.75)";
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 5.8, -1, 5.4, 6.2, 0, 0, 7); c.fill(); }
    c.fillStyle = "#efeee6";
    for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 5.8, -1, 3.7, 0, 7); c.fill(); }
    c.fillStyle = "#050406";
    for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 5.6, -0.8, 0.95, 0, 7); c.fill(); }
    c.beginPath();
    c.ellipse(0, 12.5, 4.6, 7.4, 0, 0, 7);
    c.fill();
  } else {
    c.fillStyle = "rgba(20,14,20,0.7)";
    c.beginPath(); c.ellipse(3.4, 1, 3.8, 4.6, 0, 0, 7); c.fill();
    c.fillStyle = "#e9e8df";
    c.beginPath(); c.arc(3.4, 1, 2.6, 0, 7); c.fill();
    c.fillStyle = "#050406";
    c.beginPath(); c.arc(3.4, 1.2, 0.8, 0, 7); c.fill();
  }
  // 앞머리: 정수리에서 가슴까지 두 갈래
  c.fillStyle = HAIR;
  const part = chase ? 10.5 : 0.6;
  c.beginPath();
  c.moveTo(0, -16);
  c.bezierCurveTo(-20, -17, -18, 8, -15, 32);
  c.lineTo(-11, 26); c.lineTo(-8, 33);
  c.quadraticCurveTo(-part - 1, 14, -part, 2);
  c.quadraticCurveTo(-part * 0.8, -8, 0, -11);
  c.fill();
  c.beginPath();
  c.moveTo(0, -16);
  c.bezierCurveTo(20, -17, 18, 8, 15, 30);
  c.lineTo(12, 25); c.lineTo(9, 32);
  c.quadraticCurveTo((chase ? 11 : 7) + 1, 14, chase ? 10.5 : 6.4, 2);
  c.quadraticCurveTo(chase ? 8 : 4, -8, 0, -11);
  c.fill();
  c.strokeStyle = "rgba(70,66,80,0.55)";
  c.lineWidth = 0.7;
  c.beginPath();
  for (const s of [-1, 1]) { c.moveTo(s * 3, -14); c.bezierCurveTo(s * 14, -10, s * 14, 8, s * 12, 24); }
  c.stroke();
}

export type GhostLook = {
  /** 쫓는 정도 · 움직이는 쪽 (팔을 뻗는 쪽) · 나를 알아채 고개를 돌린 정도 */
  chase: boolean; dir: P; moving: boolean; notice: number;
};

/** 귀신 하나 (발 자리 p) */
export function drawGhost(ctx: C, p: P, t: number, o: GhostLook): void {
  const q = Math.floor(t * (o.chase ? POSES * 1.7 : POSES));
  const rnd = seeded(q + 1);
  const jig = o.chase ? 1.8 : 0.5;
  const sway = Math.sin(q * 0.42) * (o.chase ? 0.05 : 0.035);
  const lean = o.chase ? o.dir.x * 0.24 : 0;
  // 가끔 목이 꺾인다
  const snap = !o.chase && seeded(Math.floor(q / 9) + 7)() > 0.7 ? 0.5 : 0;
  const tilt = sway * 2 + (o.chase ? (rnd() - 0.5) * 0.24 : 0.12 + snap * (1 - o.notice));
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 17, 4.5, 0, 0, 7);
  ctx.fill();
  ctx.translate(p.x + (rnd() - 0.5) * jig, p.y);
  ctx.rotate(lean + sway);
  const neck = -65 + (o.chase ? 4 : 0);
  ctx.save();
  ctx.translate(0, neck);
  ctx.rotate(tilt * 0.5);
  drawBaked(ctx, "horror-back", { x: -22, y: -8, w: 44, h: 54 }, backHair);
  ctx.restore();
  drawBaked(ctx, "horror-dress", { x: -20, y: -58, w: 40, h: 60 }, dress);
  // 팔: 늘어뜨리거나 앞으로 뻗는다
  ctx.strokeStyle = SKIN;
  ctx.lineCap = "round";
  for (const s of [-1, 1]) {
    const sh = { x: s * 8, y: -49 };
    const hand = o.chase
      ? { x: o.dir.x * 33 + s * (11 + rnd() * 3), y: -36 + o.dir.y * 17 + (rnd() - 0.5) * 5 }
      : { x: s * (14 + Math.sin(q * 0.42 + s) * 1.5), y: -10 };
    const elbow = { x: (sh.x + hand.x) / 2 + s * 4, y: (sh.y + hand.y) / 2 + (o.chase ? -4 : 0) };
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(sh.x, sh.y);
    ctx.quadraticCurveTo(elbow.x, elbow.y, hand.x, hand.y);
    ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = -1; i <= 1; i++) {
      ctx.moveTo(hand.x, hand.y);
      ctx.lineTo(hand.x + i * 3 + (o.chase ? o.dir.x * 9 : 0), hand.y + (o.chase ? o.dir.y * 7 + 3 : 9));
    }
    ctx.stroke();
  }
  ctx.translate(0, neck);
  ctx.rotate(tilt);
  drawBaked(ctx, o.chase ? "horror-head-c" : "horror-head", { x: -22, y: -20, w: 44, h: 58 }, (c) => head(c, o.chase));
  ctx.restore();
}

/** 어둠 속에 남는 눈빛 (어둠을 덮은 뒤에) */
export function drawEyes(ctx: C, p: P, k: number): void {
  if (k <= 0) return;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = "#dfe6e2";
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(p.x + s * 5, p.y - 63, 1.3, 0, 7); ctx.fill(); }
  ctx.restore();
}

/** 나를 닮은 인형: 단추 눈에 꿰맨 입. 앉아 있거나(sit) 서 있다 */
export function drawDoll(ctx: C, p: P, look: Look, sit: boolean): void {
  drawBaked(ctx, `horror-doll-${lookKey(look)}-${sit ? 1 : 0}`, { x: p.x - 18, y: p.y - 46, w: 36, h: 50 }, (c) => {
    const s = 0.66;
    c.translate(p.x, p.y);
    c.rotate(sit ? 0.12 : 0);
    c.scale(s, s);
    const h = drawKid(c, { x: 0, y: -BLOB_R }, look.color, 0, { ...look, eye: 9, blush: 1, look: { x: 0, y: 0 }, step: 0, stride: 0, crouch: sit ? 1 : 0, bodyShadowAlpha: 0 });
    c.strokeStyle = "#2a1c18";
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-6, h.y + 10); c.lineTo(6, h.y + 10);
    for (let i = -2; i <= 2; i++) { c.moveTo(i * 2.6, h.y + 8); c.lineTo(i * 2.6, h.y + 12); }
    c.stroke();
    // 낡은 천
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = "rgba(60,48,40,0.38)";
    c.fillRect(-40, -80, 80, 90);
  });
}

const FACE_W = 480;
const FACE_H = 600;
let face: HTMLCanvasElement | undefined;
/** 잡혔을 때 다가오는 얼굴 (한 번 굽는다) */
function closeFace(): HTMLCanvasElement {
  if (face) return face;
  face = document.createElement("canvas");
  face.width = FACE_W;
  face.height = FACE_H;
  const c = face.getContext("2d")!;
  const rnd = seeded(5);
  c.translate(FACE_W / 2, FACE_H / 2 - 20);
  const blob = (x: number, y: number, rx: number, ry: number, stops: [number, string][]) => {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [a, col] of stops) g.addColorStop(a, col);
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill();
    c.restore();
  };
  // 뒷머리
  c.fillStyle = "#050408";
  c.beginPath(); c.ellipse(0, 20, 205, 270, 0, 0, 7); c.fill();
  blob(0, 0, 158, 212, [[0, "#aaa698"], [0.45, "#8b877b"], [0.8, "#45413e"], [1, "rgba(24,21,22,0.2)"]]);
  // 핏줄 같은 금
  c.strokeStyle = "rgba(60,54,66,0.35)";
  c.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    const s = i % 2 ? 1 : -1;
    let x = s * (110 + rnd() * 30), y = -90 + rnd() * 210;
    c.beginPath(); c.moveTo(x, y);
    for (let j = 0; j < 4; j++) c.lineTo((x -= s * (8 + rnd() * 9)), (y += (rnd() - 0.5) * 22));
    c.stroke();
  }
  // 눈: 짝짝이로 꺼진 구멍 안에 작은 흰자
  for (const [x, y, k] of [[-62, -36, 1], [60, -26, 0.86]]) {
    blob(x, y, 66 * k, 82 * k, [[0, "#040205"], [0.5, "#090609"], [1, "rgba(18,12,17,0)"]]);
    blob(x + 3, y + 4, 21 * k, 22 * k, [[0, "#e4e2d6"], [0.6, "#bdbaad"], [1, "#2c2828"]]);
    c.fillStyle = "#020103";
    c.beginPath(); c.arc(x + 4, y + 5, 3.4, 0, 7); c.fill();
  }
  // 턱까지 늘어진 입
  blob(4, 134, 50, 104, [[0, "#000"], [0.66, "#030204"], [0.86, "#120c0f"], [1, "rgba(48,38,38,0)"]]);
  // 앞으로 흘러내린 머리카락
  c.lineCap = "round";
  for (let i = 0; i < 120; i++) {
    const s = i % 2 ? 1 : -1;
    const x0 = s * rnd() * 60, x1 = s * (104 + rnd() * 100) * (rnd() > 0.86 ? 0.2 + rnd() * 0.4 : 1);
    c.strokeStyle = rnd() > 0.85 ? "#26222c" : "#070509";
    c.lineWidth = 1 + rnd() * (Math.abs(x1) > 90 ? 8 : 3);
    c.beginPath();
    c.moveTo(x0, -238 + rnd() * 20);
    c.bezierCurveTo(x1 * 1.05, -210, x1 * 1.15, 20, x1, 300);
    c.stroke();
  }
  return face;
}

/** 어둠에서 얼굴이 다가온다 (k 0~1 다가온 정도, 화면 CSS px 좌표) */
export function drawCaught(ctx: C, w: number, h: number, k: number, shake: P): void {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  const s = (Math.max(w / FACE_W, h / FACE_H) * (0.5 + 0.72 * k));
  ctx.globalAlpha = Math.min(1, k * 1.6);
  ctx.drawImage(closeFace(), w / 2 - (FACE_W * s) / 2 + shake.x, h / 2 - (FACE_H * s) / 2 + shake.y, FACE_W * s, FACE_H * s);
  ctx.globalAlpha = 1;
}
/** 처음 잡힐 때 굽느라 멈칫하지 않게 미리 굽는다 */
export const warmFace = (): void => void closeFace();
export const dropFace = (): void => { face = undefined; };
