import type { Vec } from "./types";

/**
 * 꼬마 얼굴: 얼굴형(살색 머리) · 눈 · 볼. 번호 뜻은 아래 표 (이름은 shop.ts, 수는 types.ts).
 * 0 번이 처음 모습
 */
const TAU = Math.PI * 2;
const INK = "#3b2614";

const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};
const ellipse = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
};
const heart = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.4);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r);
  ctx.fill();
};

// ---------- 얼굴형 ----------
/** 0 동그란 · 1 넓적한 · 2 갸름한 · 3 찹쌀떡 */
export function drawHead(ctx: CanvasRenderingContext2D, x: number, hy: number, shape: number, skin: string) {
  if (shape === 1) ellipse(ctx, x, hy + 0.5, 16.5, 14, skin);
  else if (shape === 2) ellipse(ctx, x, hy + 1, 13.5, 16, skin);
  else if (shape === 3) {
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.roundRect(x - 15.5, hy - 15, 31, 29, [14, 14, 11, 11]);
    ctx.fill();
  } else dot(ctx, x, hy, 15, skin);
}

// ---------- 볼 ----------
/** 0 기본 · 1 없음 · 2 넓은 · 3 빗금 · 4 진한 · 5 주근깨 · 6 더벅 수염 · 7 긴 수염 · 8 산타 수염 (볼은 없음, 그림은 kidbeard.ts) */
function blush(ctx: CanvasRenderingContext2D, x: number, y: number, kind: number) {
  const s = 0.9;
  for (const side of [-1, 1]) {
    const bx = x + side * 8.5 * s;
    const by = y + 5 * s;
    if (kind === 0) dot(ctx, bx, by, 3.6 * s, "rgba(255,95,140,0.7)");
    else if (kind === 2) ellipse(ctx, bx, by + 0.5, 4.8, 2.6, "rgba(255,120,150,0.45)");
    else if (kind === 3) {
      ctx.strokeStyle = "rgba(240,90,120,0.85)";
      ctx.lineWidth = 1;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (const dx of [-2, 0, 2]) {
        ctx.moveTo(bx + dx + 1, by - 1.5);
        ctx.lineTo(bx + dx - 1, by + 1.5);
      }
      ctx.stroke();
    } else if (kind === 4) dot(ctx, bx, by, 3.4 * s, "rgba(240,60,90,0.9)");
    else if (kind === 5) for (const [dx, dy] of [[-1.5, -0.8], [1.2, -1], [0, 1]]) dot(ctx, bx + dx, by + dy, 0.6, "#c98a5a");
  }
}

// ---------- 눈 ----------
/** 흰자 모양 */
type White = "oval" | "circle" | "half" | "square";
/** 눈: k 크기 · white 흰자(없으면 special) · pupil 눈동자 · lid 윗눈꺼풀 선 · lash 속눈썹 · shine 반짝이 */
type Eye = {
  k: number;
  white?: White;
  pupil?: "heart" | "tiny";
  special?: "bean" | "dot" | "smile" | "sleepy" | "star";
  lid?: boolean;
  lash?: boolean;
  shine?: boolean;
};
/** 순서는 shop.ts 의 EYES 이름과 같다 */
const EYES: Eye[] = [
  { k: 1, white: "oval" },
  { k: 0.75, white: "oval" },
  { k: 1.25, white: "oval" },
  { k: 1.3, white: "oval", shine: true },
  { k: 1.25, white: "oval", shine: true, lash: true },
  { k: 1, white: "circle", shine: true },
  { k: 1.15, white: "half", lid: true },
  { k: 1, white: "square" },
  { k: 1, special: "bean", shine: true },
  { k: 1, special: "dot" },
  { k: 1, special: "smile" },
  { k: 1.1, special: "sleepy" },
  { k: 1.25, white: "oval", pupil: "heart" },
  { k: 1, white: "circle", pupil: "tiny" },
  { k: 1, special: "star" }, // 대마법사 뽑기 전용
];

/** 별 눈: 눈동자가 보라색 별 (눈 가운데 ex, ey) */
const STAR_POINTS = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * TAU) / 10;
  const r = i % 2 ? 1.55 : 3.1;
  return [Math.cos(a) * r, Math.sin(a) * r];
});
function starEye(ctx: CanvasRenderingContext2D, ex: number, ey: number, look: Vec) {
  ellipse(ctx, ex, ey, 4.7, 5.4, "#ffffff");
  const px = ex + look.x * 1.1;
  const py = ey + look.y * 1.1;
  ctx.fillStyle = ctx.strokeStyle = "#6d4bd0";
  ctx.lineWidth = 0.9;
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (const [dx, dy] of STAR_POINTS) ctx.lineTo(px + dx, py + dy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  dot(ctx, px - 0.9, py - 0.9, 0.85, "#ffffff");
}

/** 흰자 테두리 길 */
function whitePath(ctx: CanvasRenderingContext2D, ex: number, ey: number, w: White, s: number) {
  ctx.beginPath();
  if (w === "oval") ctx.ellipse(ex, ey, 3.6 * s, 4.4 * s, 0, 0, TAU);
  else if (w === "circle") ctx.arc(ex, ey, 4.1 * s, 0, TAU);
  else if (w === "square") ctx.roundRect(ex - 3.6 * s, ey - 4 * s, 7.2 * s, 8 * s, 2.4 * s);
  else {
    // half: 위가 평평한 눈 (눈꺼풀이 반쯤 내려옴)
    const a = Math.asin(1.2 / 4.4);
    ctx.ellipse(ex, ey, 3.9 * s, 4.4 * s, 0, -a, Math.PI + a);
    ctx.closePath();
  }
}

/** 눈 + 볼. 눈동자가 있는 눈은 보는 쪽으로 구른다 (흰자 밖으로는 안 나간다) */
export function drawFace(ctx: CanvasRenderingContext2D, x: number, y: number, look: Vec, eye: number, cheek: number) {
  blush(ctx, x, y, cheek);
  const e = EYES[eye] ?? EYES[0];
  const s = 0.9;
  const k = s * e.k;
  const lx = look.x * 2.5 * s;
  const ly = look.y * 2.5 * s;
  const gap = (5.5 + (e.k - 1) * 1.5) * s;
  for (const side of [-1, 1]) {
    const ex = x + side * gap;
    const ey = y - 2 * s;
    const px = ex + lx;
    const py = ey + 0.5 * s + ly;
    const r = 2.1 * k;
    if (e.special === "smile" || e.special === "sleepy") {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (e.special === "smile") ctx.arc(ex, ey + 1.5, 2.8, Math.PI * 1.15, Math.PI * 1.85);
      else ctx.arc(ex, ey - 0.5, 3, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      continue;
    }
    if (e.special === "star") {
      starEye(ctx, x + side * 5.8 + look.x * 0.6, y - 1.4 + look.y * 0.6, look);
      continue;
    }
    if (e.special === "dot") {
      dot(ctx, px - lx * 0.5, py - ly * 0.5, 1.6, INK);
      continue;
    }
    if (e.special === "bean") {
      ellipse(ctx, px - lx * 0.4, py - ly * 0.4, 2.3, 3.2, INK);
      dot(ctx, px - lx * 0.4 - 0.9, py - ly * 0.4 - 1.1, 0.9, "#ffffff");
      dot(ctx, px - lx * 0.4 + 0.7, py - ly * 0.4 + 0.8, 0.45, "#ffffff");
      continue;
    }
    const white = e.white ?? "oval";
    const wx = ex + lx * 0.5;
    const wy = ey + ly * 0.5;
    ctx.save();
    whitePath(ctx, wx, wy, white, k);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.clip();
    if (e.pupil === "heart") heart(ctx, px, py, r * 1.1, "#e8466c");
    else if (e.pupil === "tiny") dot(ctx, px, py, r * 0.55, INK);
    else dot(ctx, px, py, r, INK);
    if (e.shine) {
      dot(ctx, px - 0.9, py - 1.1, 0.9, "#ffffff");
      dot(ctx, px + 0.7, py + 0.8, 0.45, "#ffffff");
    }
    ctx.restore();
    if (e.lid) {
      // 흰자 위쪽 테두리만 진하게
      ctx.save();
      ctx.beginPath();
      ctx.rect(wx - 8, wy - 9, 16, 9);
      ctx.clip();
      whitePath(ctx, wx, wy, white, k);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.restore();
    }
    if (e.lash) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      const top = ey - 4.4 * k;
      ctx.moveTo(ex + side * 2.6, top + 1.2);
      ctx.lineTo(ex + side * 4.6, top - 0.6);
      ctx.moveTo(ex + side * 3.6, top + 2.8);
      ctx.lineTo(ex + side * 5.6, top + 1.8);
      ctx.stroke();
    }
  }
}
