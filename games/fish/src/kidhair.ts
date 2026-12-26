/**
 * 꼬마 머리카락 (플레이어 색). 번호 (수는 types.ts 의 HAIR_COUNT, 화면 이름은 "머리 1" 처럼 번호):
 * 0 기본 · 1 짧은 머리 · 2 단발 · 3 양갈래 · 4 똥머리 · 5 삐죽 머리 · 6 민머리 · 7 옆 똥머리
 * 8 긴 생머리 · 9 양 똥머리 · 10 갈라진 긴 생머리 · 11 긴 단발 · 12 곱슬머리 (우주 뽑기 전용) · 13 땋은 머리 (대마법사 뽑기 전용) · 14 방울 양갈래 (크리스마스 뽑기 전용)
 */
import { box, fill, HAIR_SHADE, line, lumps, type Point } from "./paint";
import { RED } from "./xmasart";

const TAU = Math.PI * 2;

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

/** 앞머리 (반원 + 물결 끝). 물결 다섯 개가 반원 양 끝을 딱 잇는다 (왼쪽에 남는 조각 없이) */
function bangs(ctx: CanvasRenderingContext2D, x: number, hy: number, col: string, r = 16) {
  const a0 = Math.PI * 1.02;
  const a1 = Math.PI * 1.98;
  const start = { x: x + Math.cos(a0) * r, y: hy - 1 + Math.sin(a0) * r };
  const end = { x: x + Math.cos(a1) * r, y: hy - 1 + Math.sin(a1) * r };
  const w = (end.x - start.x) / 5;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, hy - 1, r, a0, a1);
  for (let k = 1; k <= 5; k++) {
    const px = end.x - k * w;
    ctx.quadraticCurveTo(px + w * 0.35, hy - 1, px, k === 5 ? start.y : hy - 7);
  }
  ctx.closePath();
  ctx.fill();
}

/** 앞쪽 머리카락 (얼굴 위). 8 번부터는 뒷머리가 따로 있다 (hairBack) */
export function hairFront(ctx: CanvasRenderingContext2D, x: number, hy: number, kind: number, col: string) {
  ctx.fillStyle = col;
  if (kind === 0) {
    bangs(ctx, x, hy, col);
  } else if (kind === 7) {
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
  } else if (kind === 8 || kind === 10) {
    for (const side of [-1, 1]) sideLock(ctx, x, hy, col, side, 19);
    if (kind === 8) bangs(ctx, x, hy, col);
    else partedBangs(ctx, x, hy, col);
  } else if (kind === 9) {
    bangs(ctx, x, hy, col);
  } else if (kind === 11) {
    for (const side of [-1, 1]) sideLock(ctx, x, hy, col, side, 14);
    partedBangs(ctx, x, hy, col);
  } else if (kind === 12) {
    curls(ctx, x, hy, col);
  } else if (kind === 13) {
    braids(ctx, x, hy, col);
  } else if (kind === 14) {
    baubleTails(ctx, x, hy, col);
  } else {
    E(ctx, x - 6, hy - 9, 4, 2, "rgba(255,255,255,0.6)", -0.4);
  }
}

/** 곱슬머리: 뭉치진 겉선과 앞머리 (머리 가운데 기준) */
const CURLS: readonly Point[] = [
  [13.6, 3], [15.6, -3], [15.4, -9.4], [11.6, -15], [5, -18.4], [-2, -18.8], [-8.6, -16.8], [-13.8, -12], [-15.8, -5.6], [-13.6, 3],
  [-11.6, -5.4], [-6, -8.4], [0.6, -8.6], [6.6, -8.2], [11.6, -5.4],
];
function curls(ctx: CanvasRenderingContext2D, x: number, hy: number, col: string) {
  ctx.save();
  ctx.translate(x, hy);
  ctx.fillStyle = col;
  ctx.beginPath();
  lumps(ctx, CURLS, 3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = HAIR_SHADE;
  ctx.lineWidth = 1.1;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const [dx, dy] of [[-8, -12], [0.5, -14.4], [8.4, -12]]) {
    ctx.moveTo(dx - 2.4, dy - 0.6);
    ctx.quadraticCurveTo(dx, dy + 2.4, dx + 2.4, dy - 0.6);
  }
  ctx.stroke();
  ctx.restore();
}

/** 땋은 머리: 양쪽으로 땋아 내린 머리와 가운데 가르마 */
function braids(ctx: CanvasRenderingContext2D, x: number, hy: number, col: string) {
  ctx.save();
  ctx.translate(x, hy);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.scale(s, 1);
    // 땋은 마디 넷 · 끝 뭉치 · 끈
    for (let i = 0; i < 4; i++) {
      E(ctx, 15.6 + i * 0.5, 4.6 + i * 4.6, 4 - i * 0.25, 3.3, col, 0.5 - (i % 2));
      line(ctx, i % 2 ? `M${14 + i * 0.5} ${3.4 + i * 4.6} q2.4 0.4 3.4 2.6` : `M${17.4 + i * 0.5} ${3.4 + i * 4.6} q-2.6 0.6 -3.6 2.6`, HAIR_SHADE, 0.9);
    }
    fill(ctx, "M15 23.6 Q17.2 22.6 19.4 23.6 Q20.4 27.6 17.2 29.6 Q14 27.6 15 23.6Z", col);
    box(ctx, 14.6, 21.2, 5.2, 2.8, 1.4, "#9a76f5");
    ctx.restore();
  }
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(0, -1, 16, Math.PI * 0.94, Math.PI * 2.06);
  ctx.quadraticCurveTo(13.6, -4.6, 1.4, -9.6);
  ctx.lineTo(0, -12.6);
  ctx.lineTo(-1.4, -9.6);
  ctx.quadraticCurveTo(-13.6, -4.6, -15.7, 2);
  ctx.closePath();
  ctx.fill();
  line(ctx, "M0 -12.4 V-16.4 M5 -12.4 Q10 -10.6 12.6 -6.6 M-5 -12.4 Q-10 -10.6 -12.6 -6.6", HAIR_SHADE, 1);
  ctx.restore();
}

/** 방울 양갈래: 빨간 방울 끈으로 묶어 끝이 말려 올라간 양갈래와 앞머리 */
function baubleTails(ctx: CanvasRenderingContext2D, x: number, hy: number, col: string) {
  ctx.save();
  ctx.translate(x, hy);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.scale(s, 1);
    fill(ctx, "M14 -3.6 Q22.6 -5.4 23.4 4 Q23.8 10.6 20.8 14.4 Q24 14.6 25 11.8 Q26.6 17.8 20.6 19 Q14.6 19.4 14.6 11 Q14.6 4 14 -3.6Z", col);
    line(ctx, "M17.6 0 Q20.4 5 18.4 12.6 M20.8 2.6 Q21.8 7 20.2 11", HAIR_SHADE, 1);
    ctx.restore();
  }
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(0, -1, 16, Math.PI * 0.98, Math.PI * 2.02);
  ctx.quadraticCurveTo(12.6, -3.6, 9.2, -6.4);
  ctx.quadraticCurveTo(6.4, -3.6, 3.2, -6.2);
  ctx.quadraticCurveTo(0, -3.2, -3.2, -6.2);
  ctx.quadraticCurveTo(-6.4, -3.6, -9.2, -6.4);
  ctx.quadraticCurveTo(-12.6, -3.6, -16, 0);
  ctx.fill();
  line(ctx, "M0 -16.6 V-12.4 M-9.6 -10 Q-13 -7.4 -14 -3.6 M9.6 -10 Q13 -7.4 14 -3.6", HAIR_SHADE, 1);
  for (const s of [-1, 1]) {
    C(ctx, s * 15.4, -3.4, 3.7, RED);
    C(ctx, s * 15.4 - 1.2, -4.6, 1, "#ffc2bd");
  }
  ctx.restore();
}

/** 가운데가 살짝 갈라진 앞머리 */
function partedBangs(ctx: CanvasRenderingContext2D, x: number, hy: number, col: string) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, hy - 1, 16, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(x + 9, hy - 4, x + 2, hy - 5.5);
  ctx.lineTo(x, hy - 9);
  ctx.lineTo(x - 2, hy - 5.5);
  ctx.quadraticCurveTo(x - 9, hy - 4, x - 16, hy - 1.5);
  ctx.closePath();
  ctx.fill();
}

/** 얼굴 옆을 감싸는 옆머리 (가늘어지며 내려온다) */
function sideLock(ctx: CanvasRenderingContext2D, x: number, hy: number, col: string, side: number, len: number) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x + side * 16, hy - 9);
  ctx.quadraticCurveTo(x + side * 19, hy + len * 0.3, x + side * 17, hy + len);
  ctx.quadraticCurveTo(x + side * 14, hy + len + 1, x + side * 12.5, hy + len - 2);
  ctx.quadraticCurveTo(x + side * 13, hy + 4, x + side * 11, hy - 6);
  ctx.closePath();
  ctx.fill();
}

/** 등 뒤로 내려오는 긴 뒷머리 (bottom: 끝 높이) */
function backLong(ctx: CanvasRenderingContext2D, x: number, hy: number, col: string, bottom: number) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x - 18, hy + bottom);
  ctx.lineTo(x - 18, hy - 2);
  ctx.arc(x, hy - 2, 18, Math.PI, TAU);
  ctx.lineTo(x + 18, hy + bottom);
  ctx.quadraticCurveTo(x, hy + bottom + 3, x - 18, hy + bottom);
  ctx.fill();
}

/** 뒷머리 (몸·머리보다 먼저 그린다): 긴 머리 · 양 똥머리 · 긴 단발 */
export function hairBack(ctx: CanvasRenderingContext2D, x: number, hy: number, kind: number, col: string) {
  if (kind === 8 || kind === 10) backLong(ctx, x, hy, col, 22);
  else if (kind === 9) for (const side of [-1, 1]) C(ctx, x + side * 11, hy - 13, 5.5, col);
  else if (kind === 11) {
    // 턱 아래까지 내려와 끝이 안으로 둥글게 말린다
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x - 18, hy - 2);
    ctx.arc(x, hy - 2, 18, Math.PI, TAU);
    ctx.lineTo(x + 18.5, hy + 12);
    ctx.quadraticCurveTo(x + 18.5, hy + 16, x + 14, hy + 15.5);
    ctx.lineTo(x - 14, hy + 15.5);
    ctx.quadraticCurveTo(x - 18.5, hy + 16, x - 18.5, hy + 12);
    ctx.closePath();
    ctx.fill();
  }
}
