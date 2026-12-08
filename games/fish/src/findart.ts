import { FINDS } from "./finds";
import { drawOctopus } from "./cephalopodart";

const TAU = Math.PI * 2;
const DARK = "#8a8f96";
const DARK2 = "#6f747a";

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** 부채꼴 조개 (바지락·가리비·진주조개 껍데기): 아래가 경첩 */
function fan(ctx: CanvasRenderingContext2D, s: number, body: string, line: string, ribs: number) {
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.42);
  ctx.quadraticCurveTo(-s * 0.62, s * 0.2, -s * 0.48, -s * 0.22);
  ctx.quadraticCurveTo(0, -s * 0.62, s * 0.48, -s * 0.22);
  ctx.quadraticCurveTo(s * 0.62, s * 0.2, 0, s * 0.42);
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = Math.max(1, s * 0.05);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let k = 0; k < ribs; k++) {
    const u = (k + 1) / (ribs + 1) - 0.5;
    ctx.moveTo(0, s * 0.36);
    ctx.lineTo(u * s * 1.05, -s * 0.3 + Math.abs(u) * s * 0.3);
  }
  ctx.stroke();
}

/** 줍는 것 하나 (가운데 x,y, 크기 s). dark: 아직 못 주운 그림자 */
export function drawFind(ctx: CanvasRenderingContext2D, sp: number, x: number, y: number, s: number, dark = false): void {
  const f = FINDS[sp];
  const body = dark ? DARK : f.color;
  const mark = dark ? DARK2 : f.mark;
  ctx.save();
  ctx.translate(x, y);
  if (f.look === "apple") {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(-s * 0.18, s * 0.05, s * 0.3, s * 0.34, 0, 0, TAU);
    ctx.ellipse(s * 0.18, s * 0.05, s * 0.3, s * 0.34, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = dark ? DARK2 : "#7a4f2c";
    ctx.lineWidth = Math.max(1, s * 0.07);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.22);
    ctx.lineTo(s * 0.04, -s * 0.42);
    ctx.stroke();
    ctx.fillStyle = mark;
    ctx.beginPath();
    ctx.ellipse(s * 0.17, -s * 0.36, s * 0.14, s * 0.07, -0.5, 0, TAU);
    ctx.fill();
    if (!dark) {
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.ellipse(-s * 0.22, -s * 0.06, s * 0.07, s * 0.12, 0.3, 0, TAU);
      ctx.fill();
    }
  } else if (f.look === "clam") {
    fan(ctx, s * 0.85, body, mark, 4);
  } else if (f.look === "scallop") {
    fan(ctx, s, body, mark, 6);
    ctx.fillStyle = body;
    ctx.fillRect(-s * 0.16, s * 0.3, s * 0.32, s * 0.12);
  } else if (f.look === "pearl") {
    fan(ctx, s * 0.9, body, dark ? DARK2 : "#9a90ad", 5);
    if (!dark) {
      ctx.fillStyle = mark;
      circle(ctx, 0, -s * 0.02, s * 0.14);
      ctx.fillStyle = "rgba(255,220,240,0.9)";
      circle(ctx, -s * 0.04, -s * 0.06, s * 0.05);
    }
  } else if (f.look === "conch") {
    // 소라: 비스듬한 뿔 + 돌돌 줄
    ctx.rotate(-0.5);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.42, -s * 0.05, s * 0.2, s * 0.38);
    ctx.quadraticCurveTo(0, s * 0.48, -s * 0.2, s * 0.38);
    ctx.quadraticCurveTo(-s * 0.42, -s * 0.05, 0, -s * 0.5);
    ctx.fill();
    ctx.strokeStyle = mark;
    ctx.lineWidth = Math.max(1, s * 0.06);
    ctx.beginPath();
    for (const k of [-0.2, 0.02, 0.22]) {
      ctx.moveTo(-s * (0.3 - Math.abs(k) * 0.3), s * k);
      ctx.quadraticCurveTo(0, s * (k + 0.1), s * (0.3 - Math.abs(k) * 0.3), s * k);
    }
    ctx.stroke();
    if (!dark) {
      ctx.fillStyle = "#ffe0d0";
      ctx.beginPath();
      ctx.ellipse(0, s * 0.36, s * 0.13, s * 0.07, 0, 0, TAU);
      ctx.fill();
    }
  } else if (f.look === "octopus") {
    ctx.scale(s, s);
    drawOctopus(ctx, body, mark, dark, true);
  } else {
    // 불가사리: 다섯 갈래 (꼭짓점은 정해 둔 표)
    const P = [[0, -1], [0.95, -0.31], [0.59, 0.81], [-0.59, 0.81], [-0.95, -0.31]];
    ctx.fillStyle = body;
    ctx.beginPath();
    P.forEach(([px, py], i) => {
      const [qx, qy] = P[(i + 1) % 5];
      if (i === 0) ctx.moveTo(px * s * 0.5, py * s * 0.5);
      ctx.quadraticCurveTo(((px + qx) / 2) * s * 0.12, ((py + qy) / 2) * s * 0.12, qx * s * 0.5, qy * s * 0.5);
    });
    ctx.fill();
    ctx.fillStyle = mark;
    for (const [px, py] of P) for (const k of [0.18, 0.32]) circle(ctx, px * s * k, py * s * k, s * 0.035);
  }
  ctx.restore();
}

/** 땅에 놓인 크기 (cm → 그림) */
export const findLen = (size: number) => Math.min(52, 14 + size * 1.1);

/** 가방·카드용 그림 */
export function findCanvas(sp: number, w: number, h: number, dark = false): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  drawFind(ctx, sp, w / 2, h / 2, Math.min(w, h) * 0.85, dark);
  return c;
}
