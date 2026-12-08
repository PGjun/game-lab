import { BLOB_R, PLAYER_COLORS } from "@party/art";
import { drawHat } from "./hats";
import type { Vec } from "./types";

/**
 * 마을 캐릭터 (꼬마): 플레이어 색 머리카락 + 옷 + 공 캐릭터의 눈.
 * 발은 공 캐릭터 바닥(pos.y + BLOB_R)에 닿고, 머리 가운데는 pos 보다 HEAD_DY 위.
 * 미니게임은 공 캐릭터 그대로 (@party/art 의 drawBlob)
 */
export const HEAD_DY = -18;
/** 머리카락을 덮는 옷 (고양이 후드) */
const HOOD = 5;

const TAU = Math.PI * 2;
const SKIN = "#ffe2cc";
const PANTS = "#8a6a52";

const C = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, f: string) => {
  ctx.fillStyle = f;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};
const E = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, f: string, a = 0) => {
  ctx.fillStyle = f;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, a, 0, TAU);
  ctx.fill();
};

/** 머리 가운데 (말풍선·든 것·모자 자리) */
export const headOf = (p: Vec): Vec => ({ x: p.x, y: p.y + HEAD_DY });

/** 얼굴: 볼 + 보는 쪽으로 구르는 눈 (공 캐릭터와 같은 눈) */
function face(ctx: CanvasRenderingContext2D, x: number, y: number, look: Vec) {
  const s = 0.9;
  C(ctx, x - 8.5 * s, y + 5 * s, 3.6 * s, "rgba(255,95,140,0.7)");
  C(ctx, x + 8.5 * s, y + 5 * s, 3.6 * s, "rgba(255,95,140,0.7)");
  const lx = look.x * 2.5 * s;
  const ly = look.y * 2.5 * s;
  for (const sx of [-5.5, 5.5]) E(ctx, x + sx * s + lx * 0.5, y - 2 * s + ly * 0.5, 3.6 * s, 4.4 * s, "#ffffff");
  for (const sx of [-5.5, 5.5]) C(ctx, x + sx * s + lx, y - 1.5 * s + ly, 2.1 * s, "#3b2614");
}

/** 앞머리 (반원 + 물결 끝) */
function bangs(ctx: CanvasRenderingContext2D, x: number, hy: number, col: string, r = 16) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, hy - 1, r, Math.PI * 1.02, Math.PI * 1.98);
  for (let k = 0; k < 5; k++) {
    const px = x + 12 - k * 6;
    ctx.quadraticCurveTo(px - 1, hy - 1, px - 3, hy - 7);
  }
  ctx.closePath();
  ctx.fill();
}

/** 머리카락: 0 기본 · 1 짧은 머리 · 2 단발 · 3 양갈래 · 4 똥머리 · 5 삐죽 머리 · 6 민머리 */
function hair(ctx: CanvasRenderingContext2D, x: number, hy: number, kind: number, col: string) {
  ctx.fillStyle = col;
  if (kind === 0) {
    bangs(ctx, x, hy, col);
    C(ctx, x + 9, hy - 15, 4.5, col);
  } else if (kind === 1) {
    ctx.beginPath();
    ctx.arc(x, hy - 1, 15.5, Math.PI * 1.08, Math.PI * 1.92);
    ctx.quadraticCurveTo(x, hy - 12, x - 14.5, hy - 6);
    ctx.fill();
  } else if (kind === 2) {
    // 단발: 옆머리와 앞머리를 한 덩어리로 (틈 없이)
    ctx.beginPath();
    ctx.moveTo(x - 17, hy + 11);
    ctx.quadraticCurveTo(x - 19, hy - 17, x, hy - 17);
    ctx.quadraticCurveTo(x + 19, hy - 17, x + 17, hy + 11);
    ctx.quadraticCurveTo(x + 14, hy + 13, x + 11.5, hy + 10);
    ctx.lineTo(x + 12, hy - 4);
    for (let k = 0; k < 4; k++) {
      const px = x + 12 - (k + 1) * 6;
      ctx.quadraticCurveTo(px + 3, hy - 1, px, hy - 6);
    }
    ctx.lineTo(x - 11.5, hy + 10);
    ctx.quadraticCurveTo(x - 14, hy + 13, x - 17, hy + 11);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 3) {
    C(ctx, x - 16, hy - 3, 6, col);
    C(ctx, x + 16, hy - 3, 6, col);
    bangs(ctx, x, hy, col);
  } else if (kind === 4) {
    C(ctx, x, hy - 18, 7, col);
    bangs(ctx, x, hy, col);
  } else if (kind === 5) {
    ctx.beginPath();
    ctx.moveTo(x - 11, hy - 10);
    ctx.lineTo(x - 8, hy - 22);
    ctx.lineTo(x - 3, hy - 14);
    ctx.lineTo(x + 1, hy - 24);
    ctx.lineTo(x + 5, hy - 14);
    ctx.lineTo(x + 10, hy - 21);
    ctx.lineTo(x + 12, hy - 10);
    ctx.fill();
    bangs(ctx, x, hy, col);
  } else {
    E(ctx, x - 6, hy - 9, 4, 2, "rgba(255,255,255,0.6)", -0.4);
  }
}

/** 옷마다 색: 윗옷 · 소매 · 바지(다리) */
function outfitColors(outfit: number, body: string): { top: string; sleeve: string; legs: string } {
  switch (outfit) {
    case 0: return { top: "#fffaf2", sleeve: "#fffaf2", legs: "#6b8fb8" };
    case 1: return { top: "#fffaf2", sleeve: "#fffaf2", legs: "#5c8fd0" };
    case 2: return { top: "#ff9fbd", sleeve: "#ff9fbd", legs: SKIN };
    case 3: return { top: "#f2e6c8", sleeve: "#f2e6c8", legs: PANTS };
    case 4: return { top: "#4f7fc8", sleeve: "#4f7fc8", legs: SKIN };
    case 5: return { top: "#ffb870", sleeve: "#ffb870", legs: PANTS };
    default: return { top: body, sleeve: body, legs: PANTS };
  }
}

/** 몸 (다리 · 윗옷 · 팔). b: 걸을 때 들썩, step·stride: 걸음 */
function body(ctx: CanvasRenderingContext2D, x: number, gy: number, b: number, step: number, stride: number, outfit: number, col: [string, string]) {
  const { top, sleeve, legs } = outfitColors(outfit, col[0]);
  const a = Math.sin(step) * 3.5 * stride;
  ctx.strokeStyle = legs;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 4, gy - 8);
  ctx.lineTo(x - 4 + a * 0.3, gy - 1 - Math.max(0, a) * 0.5);
  ctx.moveTo(x + 4, gy - 8);
  ctx.lineTo(x + 4 - a * 0.3, gy - 1 - Math.max(0, -a) * 0.5);
  ctx.stroke();
  const ty = gy - 21 - b;
  ctx.fillStyle = top;
  ctx.beginPath();
  if (outfit === 2 || outfit === 4) {
    // 원피스 · 유카타: 아래로 퍼지는 옷
    const hem = outfit === 4 ? gy - 4 : gy - 6;
    ctx.moveTo(x - 8, ty);
    ctx.lineTo(x + 8, ty);
    ctx.lineTo(x + 11, hem);
    ctx.quadraticCurveTo(x, hem + 2, x - 11, hem);
    ctx.closePath();
  } else ctx.roundRect(x - 9, ty, 18, 15, 6);
  ctx.fill();
  if (outfit === -1 || outfit === 2) {
    ctx.fillStyle = "#fffaf2";
    ctx.beginPath();
    ctx.moveTo(x - 4, ty);
    ctx.lineTo(x, ty + 4);
    ctx.lineTo(x + 4, ty);
    ctx.fill();
  } else if (outfit === 0) {
    ctx.fillStyle = col[0];
    ctx.fillRect(x - 9, ty + 5, 18, 3);
    ctx.fillRect(x - 9, ty + 10, 18, 3);
  } else if (outfit === 1) {
    ctx.fillStyle = "#5c8fd0";
    ctx.beginPath();
    ctx.roundRect(x - 8, ty + 6, 16, 9, 3);
    ctx.fill();
    ctx.fillRect(x - 6, ty, 2.5, 7);
    ctx.fillRect(x + 3.5, ty, 2.5, 7);
    C(ctx, x - 4.8, ty + 7, 1.3, "#ffd84d");
    C(ctx, x + 4.8, ty + 7, 1.3, "#ffd84d");
  } else if (outfit === 3) {
    ctx.fillStyle = "#6f9a52";
    ctx.beginPath();
    ctx.roundRect(x - 9, ty, 7, 15, [6, 2, 2, 6]);
    ctx.roundRect(x + 2, ty, 7, 15, [2, 6, 6, 2]);
    ctx.fill();
    ctx.fillStyle = "#5a8040";
    ctx.fillRect(x - 8, ty + 8, 5, 4);
    ctx.fillRect(x + 3, ty + 8, 5, 4);
  } else if (outfit === 4) {
    ctx.strokeStyle = "#fffaf2";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 5, ty);
    ctx.lineTo(x + 2, ty + 8);
    ctx.moveTo(x + 5, ty);
    ctx.lineTo(x - 1, ty + 6);
    ctx.stroke();
    ctx.fillStyle = "#ff8fa3";
    ctx.fillRect(x - 9.5, ty + 8, 19, 4);
    for (const [dx, dy] of [[-6, 15], [5, 17], [-2, 20]]) C(ctx, x + dx, ty + dy, 1.2, "rgba(255,255,255,0.55)");
  } else if (outfit === HOOD) {
    E(ctx, x, ty + 8, 4, 3, "#fffaf2");
  }
  const s = Math.sin(step) * 4 * stride;
  ctx.strokeStyle = sleeve;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(x - 7, ty + 3);
  ctx.lineTo(x - 11, ty + 10 + s);
  ctx.moveTo(x + 7, ty + 3);
  ctx.lineTo(x + 11, ty + 10 - s);
  ctx.stroke();
  C(ctx, x - 11, ty + 11 + s, 2.6, SKIN);
  C(ctx, x + 11, ty + 11 - s, 2.6, SKIN);
}

/** 고양이 후드 (머리카락 대신): 뒤 후드 + 귀 */
function hood(ctx: CanvasRenderingContext2D, x: number, hy: number) {
  const c = "#ffb870";
  for (const s of [-1, 1]) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x + s * 15, hy - 6);
    ctx.lineTo(x + s * 12, hy - 22);
    ctx.lineTo(x + s * 3, hy - 14);
    ctx.fill();
    ctx.fillStyle = "#ffc4dc";
    ctx.beginPath();
    ctx.moveTo(x + s * 12.5, hy - 9);
    ctx.lineTo(x + s * 11.5, hy - 18);
    ctx.lineTo(x + s * 6, hy - 13);
    ctx.fill();
  }
  C(ctx, x, hy, 17, c);
}

export type KidLook = {
  look: Vec;
  hair: number;
  /** -1 = 기본 옷 */
  outfit: number;
  /** 머리 장식 (-1 없음) */
  hat: number;
  /** 걸음 위상 · 걷는 정도 (0 서 있음 ~ 1) */
  step: number;
  stride: number;
};

/** 꼬마 하나 그리기 (p: 공 캐릭터 가운데와 같은 자리, color: PLAYER_COLORS 번호). 머리 가운데를 돌려준다 */
export function drawKid(ctx: CanvasRenderingContext2D, p: Vec, color: number, t: number, o: KidLook): Vec {
  const col = PLAYER_COLORS[color % PLAYER_COLORS.length];
  const x = p.x;
  const gy = p.y + BLOB_R;
  E(ctx, x, gy + 1, 14, 3.5, "rgba(0,0,0,0.22)");
  const b = Math.abs(Math.sin(o.step)) * 1.5 * o.stride;
  body(ctx, x, gy, b, o.step, o.stride, o.outfit, col);
  const hy = gy - 34 - b;
  const head = { x, y: hy };
  if (o.outfit === HOOD) {
    hood(ctx, x, hy);
    E(ctx, x, hy + 2, 13, 12, SKIN);
  } else {
    C(ctx, x, hy, 15, SKIN);
    hair(ctx, x, hy, o.hair, col[1]);
  }
  face(ctx, x, hy + 2, o.look);
  if (o.hat >= 0) drawHat(ctx, head, o.hat, t);
  return head;
}

/** 옷가게 미리보기 그림: 네모 size, 배율 s, 머리 가운데 높이 headY (아래는 잘린다) */
export function kidCanvas(color: number, o: Pick<KidLook, "hair" | "outfit" | "hat">, size: number, s: number, headY: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = c.height = size * dpr;
  c.style.width = c.style.height = `${size}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  ctx.translate(size / 2, headY - HEAD_DY * s);
  ctx.scale(s, s);
  drawKid(ctx, { x: 0, y: 0 }, color, 0, { ...o, look: { x: 0, y: 0.3 }, step: 0, stride: 0 });
  return c;
}
