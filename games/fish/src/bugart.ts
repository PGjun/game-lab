import { BUGS } from "./bugs";

const TAU = Math.PI * 2;
const DARK = "#8a8f96";
const DARK2 = "#6f747a";

/** 크기(cm) → 그림 크기 (날개 폭 px) */
export const bugLen = (sp: number, size: number) => {
  const k = BUGS[sp].kind;
  if (k === "firefly") return 9 + size * 2;
  if (k === "dragonfly") return 18 + size * 2.2;
  return 14 + size * 1.7;
};

/** 나비·나방 날개 한 쌍 (오른쪽 반, 왼쪽은 뒤집어서) */
function wings(ctx: CanvasRenderingContext2D, len: number, fill: string | CanvasGradient, mark: string, moth: boolean) {
  const w = len / 2;
  for (const sx of [-1, 1]) {
    ctx.save();
    ctx.scale(sx, 1);
    ctx.fillStyle = fill;
    ctx.strokeStyle = mark;
    ctx.lineWidth = Math.max(1, len * 0.05);
    // 앞날개
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.05);
    ctx.bezierCurveTo(w * 0.4, -len * 0.55, w * 1.05, -len * 0.45, w, -len * 0.05);
    ctx.quadraticCurveTo(w * 0.5, len * 0.05, 0, len * 0.02);
    ctx.fill();
    ctx.stroke();
    // 뒷날개
    ctx.beginPath();
    ctx.moveTo(0, len * 0.02);
    ctx.bezierCurveTo(w * (moth ? 0.95 : 0.8), len * 0.05, w * (moth ? 0.85 : 0.65), len * 0.45, w * 0.15, len * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 점무늬
    ctx.fillStyle = mark;
    ctx.beginPath();
    ctx.arc(w * 0.62, -len * 0.2, len * 0.06, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * 곤충 하나 (위에서 본 모습, 머리가 a 쪽). flap: 날갯짓 위상 (초)
 * dark: 도감에서 아직 못 잡은 것 (회색)
 */
export function drawBug(ctx: CanvasRenderingContext2D, sp: number, x: number, y: number, len: number, a: number, flap: number, dark = false): void {
  const b = BUGS[sp];
  const wing = dark ? DARK : b.wing;
  const mark = dark ? DARK2 : b.mark;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a + Math.PI / 2);
  ctx.lineJoin = "round";
  if (b.kind === "butterfly" || b.kind === "moth") {
    const moth = b.kind === "moth";
    ctx.save();
    ctx.scale(0.25 + 0.75 * Math.abs(Math.cos(flap * (moth ? 9 : 7))), 1);
    let fill: string | CanvasGradient = wing;
    if (!dark && b.rarity === 4) {
      const g = ctx.createLinearGradient(-len / 2, -len / 2, len / 2, len / 2);
      g.addColorStop(0, wing);
      g.addColorStop(0.5, "#fff3a8");
      g.addColorStop(1, mark);
      fill = g;
    }
    wings(ctx, len, fill, mark, moth);
    ctx.restore();
    // 몸 · 더듬이
    ctx.fillStyle = dark ? DARK2 : "#3b2614";
    ctx.beginPath();
    ctx.ellipse(0, len * 0.04, len * (moth ? 0.08 : 0.05), len * 0.28, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.2);
    ctx.lineTo(-len * 0.12, -len * 0.42);
    ctx.moveTo(0, -len * 0.2);
    ctx.lineTo(len * 0.12, -len * 0.42);
    ctx.stroke();
  } else if (b.kind === "dragonfly") {
    // 투명한 날개 넷 (파르르)
    ctx.fillStyle = dark ? "rgba(120,125,130,0.5)" : `rgba(235,248,255,${0.55 + Math.sin(flap * 40) * 0.2})`;
    ctx.strokeStyle = dark ? DARK2 : "rgba(92,63,36,0.35)";
    ctx.lineWidth = 1;
    for (const [wy, ww, tilt] of [[-len * 0.1, len * 0.48, -0.12], [len * 0.06, len * 0.44, 0.12]] as const) {
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse((sx * ww) / 2, wy, ww / 2, len * 0.07, sx * tilt, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }
    // 긴 꼬리 · 가슴 · 큰 눈
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.roundRect(-len * 0.035, -len * 0.05, len * 0.07, len * 0.62, len * 0.035);
    ctx.fill();
    ctx.fillStyle = mark;
    for (let k = 1; k < 5; k++) ctx.fillRect(-len * 0.035, len * (0.05 + k * 0.1), len * 0.07, len * 0.025);
    ctx.beginPath();
    ctx.ellipse(0, -len * 0.1, len * 0.07, len * 0.1, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = dark ? DARK : "#3b2614";
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * len * 0.05, -len * 0.22, len * 0.055, 0, TAU);
      ctx.fill();
    }
  } else {
    // 반딧불이: 작은 몸 + 빛나는 꼬리
    ctx.fillStyle = dark ? DARK : mark;
    ctx.beginPath();
    ctx.ellipse(0, len * 0.22, len * 0.2, len * 0.22, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.ellipse(0, -len * 0.05, len * 0.22, len * 0.3, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = dark ? DARK2 : "#e8705a";
    ctx.beginPath();
    ctx.arc(0, -len * 0.36, len * 0.12, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** 반딧불이 빛 (밤 빛 칠할 때 "lighter" 로 덧그린다) */
export function drawGlow(ctx: CanvasRenderingContext2D, sp: number, x: number, y: number, t: number, id: number, alpha: number): void {
  const b = BUGS[sp];
  if (b.kind !== "firefly") return;
  const pulse = 0.55 + 0.45 * Math.sin(t * 3 + id);
  const r = 16 + pulse * 10;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hexA(b.mark, 0.85 * pulse * alpha));
  g.addColorStop(1, hexA(b.mark, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

/** 작은 캔버스에 곤충 하나 (카드·도감용, 날개를 편 모습) */
export function bugCanvas(sp: number, w: number, h: number, dark = false): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  const kind = BUGS[sp].kind;
  const len = Math.min(w, h) * (kind === "firefly" ? 0.6 : 0.9);
  drawBug(ctx, sp, w / 2, h / 2 + (kind === "dragonfly" ? -len * 0.15 : 0), len, -Math.PI / 2, 0, dark);
  return c;
}
