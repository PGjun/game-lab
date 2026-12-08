import { BUGS, type BeetleLook } from "./bugs";

const TAU = Math.PI * 2;
const DARK = "#8a8f96";
const DARK2 = "#6f747a";

/** 크기(cm) → 그림 크기 (날개 폭 px) */
export const bugLen = (sp: number, size: number) => {
  const k = BUGS[sp].kind;
  if (k === "firefly") return 9 + size * 2;
  if (k === "dragonfly") return 18 + size * 2.2;
  if (k === "beetle") return 12 + size * 2;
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
  } else if (b.kind === "beetle") {
    beetle(ctx, len, wing, mark, b.look, flap, dark);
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

/**
 * 딱정벌레 (위에서, 머리가 위): 다리 · 등껍질 둘 · 머리 + 생김새마다 점·더듬이·뿔·턱·반짝 줄.
 * flap 이 움직이면 엉금엉금 다리를 꼼지락
 */
function beetle(ctx: CanvasRenderingContext2D, len: number, shell: string, mark: string, look: BeetleLook | undefined, flap: number, dark: boolean) {
  const w = len * 0.34;
  const body = dark ? DARK2 : "#2a2018";
  // 다리 (셋씩)
  ctx.strokeStyle = body;
  ctx.lineWidth = Math.max(1, len * 0.04);
  ctx.lineCap = "round";
  const wig = Math.sin(flap * 12) * len * 0.03;
  ctx.beginPath();
  for (const sx of [-1, 1]) {
    for (const [k, ly] of [[0, -0.12], [1, 0.05], [2, 0.22]] as const) {
      const d = (k % 2 ? -wig : wig) * sx;
      ctx.moveTo(sx * w * 0.6, len * ly);
      ctx.lineTo(sx * w * 1.25, len * (ly + (k - 1) * 0.12) + d);
    }
  }
  ctx.stroke();
  // 머리
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, -len * 0.3, w * 0.5, len * 0.1, 0, 0, TAU);
  ctx.fill();
  // 생김새: 더듬이 · 뿔 · 큰 턱
  ctx.strokeStyle = dark ? DARK2 : look === "long" ? mark : body;
  ctx.lineWidth = Math.max(1, len * (look === "horn" || look === "jaw" ? 0.07 : 0.035));
  ctx.beginPath();
  if (look === "horn") {
    ctx.moveTo(0, -len * 0.34);
    ctx.quadraticCurveTo(len * 0.02, -len * 0.5, -len * 0.06, -len * 0.58);
  } else if (look === "jaw") {
    for (const sx of [-1, 1]) {
      ctx.moveTo(sx * w * 0.25, -len * 0.36);
      ctx.quadraticCurveTo(sx * w * 0.75, -len * 0.5, sx * w * 0.15, -len * 0.62);
    }
  } else {
    const reach = look === "long" ? 0.75 : 0.45;
    for (const sx of [-1, 1]) {
      ctx.moveTo(sx * w * 0.2, -len * 0.36);
      ctx.quadraticCurveTo(sx * w * 0.9, -len * 0.5, sx * w * (look === "long" ? 1.4 : 0.7), -len * reach);
    }
  }
  ctx.stroke();
  // 등껍질 (반짝이면 무지개 줄)
  let fill: string | CanvasGradient = dark ? DARK : shell;
  if (!dark && look === "shine") {
    const g = ctx.createLinearGradient(-w, 0, w, 0);
    g.addColorStop(0, shell);
    g.addColorStop(0.5, mark);
    g.addColorStop(1, shell);
    fill = g;
  }
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(0, len * 0.04, w, len * 0.3, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = dark ? DARK2 : "rgba(0,0,0,0.35)";
  ctx.lineWidth = Math.max(1, len * 0.025);
  ctx.beginPath();
  ctx.moveTo(0, -len * 0.24);
  ctx.lineTo(0, len * 0.33);
  ctx.stroke();
  if (dark) return;
  if (look === "dots") {
    ctx.fillStyle = mark;
    for (const [dx, dy] of [[-0.5, -0.08], [0.5, -0.08], [-0.45, 0.14], [0.45, 0.14]]) {
      ctx.beginPath();
      ctx.arc(dx * w, dy * len, len * 0.06, 0, TAU);
      ctx.fill();
    }
  } else if (look === "long") {
    ctx.fillStyle = mark;
    for (const dy of [-0.1, 0.1]) for (const sx of [-1, 1]) ctx.fillRect(sx * w * 0.5 - len * 0.03, dy * len, len * 0.06, len * 0.04);
  }
  // 윤기
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.beginPath();
  ctx.ellipse(-w * 0.45, -len * 0.08, w * 0.18, len * 0.08, 0, 0, TAU);
  ctx.fill();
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
