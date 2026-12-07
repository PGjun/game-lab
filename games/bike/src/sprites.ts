import { drawAppleFruit, drawBlob } from "@party/art";
import { AIR_TIME, BIKE_HL, type Obj, type Vec } from "./types";

const TAU = Math.PI * 2;

/** 바위 (회색 돌) */
function drawRock(ctx: CanvasRenderingContext2D, o: Obj): void {
  const r = o.w / 2;
  ctx.fillStyle = "rgba(70,50,20,0.25)";
  ctx.beginPath();
  ctx.ellipse(o.x + 3, o.y + r * 0.55, r * 0.95, r * 0.45, 0, 0, TAU);
  ctx.fill();
  const g = ctx.createRadialGradient(o.x - r * 0.35, o.y - r * 0.4, r * 0.1, o.x, o.y, r);
  g.addColorStop(0, "#e4e0da");
  g.addColorStop(1, "#8f877d");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(o.x, o.y, r, r * 0.85, 0.3, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "rgba(90,80,70,0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(o.x - r * 0.3, o.y - r * 0.1);
  ctx.lineTo(o.x + r * 0.1, o.y + r * 0.25);
  ctx.stroke();
}

/** 통나무 (가로로 누운 나무) */
function drawLog(ctx: CanvasRenderingContext2D, o: Obj): void {
  const x = o.x - o.w / 2;
  const y = o.y - o.h / 2;
  ctx.fillStyle = "rgba(70,50,20,0.25)";
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 8, o.w, o.h, o.h / 2);
  ctx.fill();
  ctx.fillStyle = "#b07a45";
  ctx.beginPath();
  ctx.roundRect(x, y, o.w, o.h, o.h / 2);
  ctx.fill();
  ctx.strokeStyle = "#8a5a2e";
  ctx.lineWidth = 2;
  for (let k = x + 20; k < x + o.w - 16; k += 26) {
    ctx.beginPath();
    ctx.moveTo(k, y + 6);
    ctx.lineTo(k + 10, y + 7);
    ctx.stroke();
  }
  // 나이테 (양 끝)
  for (const ex of [x + o.h / 2, x + o.w - o.h / 2]) {
    ctx.fillStyle = "#e9c48f";
    ctx.beginPath();
    ctx.arc(ex, o.y, o.h / 2 - 2, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#b07a45";
    ctx.beginPath();
    ctx.arc(ex, o.y, o.h / 4, 0, TAU);
    ctx.stroke();
  }
}

/** 웅덩이 */
function drawPuddle(ctx: CanvasRenderingContext2D, o: Obj, t: number): void {
  ctx.fillStyle = o.used ? "rgba(140,190,235,0.6)" : "#9fd3ff";
  ctx.beginPath();
  ctx.ellipse(o.x, o.y, o.w / 2, o.h / 2, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 2;
  const k = (t * 0.8) % 1;
  ctx.beginPath();
  ctx.ellipse(o.x - o.w * 0.12, o.y, o.w * 0.12 + k * o.w * 0.15, o.h * 0.1 + k * o.h * 0.15, 0, 0, TAU);
  ctx.stroke();
}

/** 바람 발판 (위로 흐르는 화살표) */
function drawBoost(ctx: CanvasRenderingContext2D, o: Obj, t: number): void {
  const x = o.x - o.w / 2;
  const y = o.y - o.h / 2;
  ctx.globalAlpha = o.used ? 0.4 : 1;
  ctx.fillStyle = "#f2b53a";
  ctx.beginPath();
  ctx.roundRect(x, y, o.w, o.h, 12);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, o.w, o.h, 12);
  ctx.clip();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const off = (t * 60) % 22;
  for (let cy = y + o.h + 10 - off; cy > y - 10; cy -= 22) {
    ctx.beginPath();
    ctx.moveTo(o.x - 12, cy + 7);
    ctx.lineTo(o.x, cy - 5);
    ctx.lineTo(o.x + 12, cy + 7);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** 길 위의 것 하나 */
export function drawObj(ctx: CanvasRenderingContext2D, o: Obj, t: number): void {
  if (o.kind === "rock") drawRock(ctx, o);
  else if (o.kind === "log") drawLog(ctx, o);
  else if (o.kind === "puddle") drawPuddle(ctx, o, t);
  else if (o.kind === "boost") drawBoost(ctx, o, t);
  else drawAppleFruit(ctx, o.x, o.y + Math.sin(t * 4 + o.id) * 2, 11);
}

export type BikeLook = {
  /** 핸들(앞)·페달(뒤) 잡은 사람 */
  front: 0 | 1;
  me: 0 | 1;
  air: number;
  /** 바퀴 무늬가 흐르는 거리 */
  dist: number;
  blink: number;
};

/** 위에서 본 2인용 자전거 (앞: 핸들, 뒤: 페달). 뜨면 커지고 그림자는 땅에 */
export function drawBike(ctx: CanvasRenderingContext2D, p: Vec, t: number, o: BikeLook): void {
  const k = o.air > 0 ? Math.sin(Math.PI * (1 - o.air / AIR_TIME)) : 0;
  const lift = 26 * k;
  const sc = 1 + 0.22 * k;

  ctx.fillStyle = `rgba(70,50,20,${0.28 - k * 0.12})`;
  ctx.beginPath();
  ctx.ellipse(p.x + 4, p.y + 6, 18 - k * 4, BIKE_HL + 4 - k * 6, 0, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y - lift);
  ctx.scale(sc, sc);
  if (o.blink > 0 && Math.floor(o.blink * 14) % 2 === 0) ctx.globalAlpha = 0.4;

  // 바퀴 (굴러가는 무늬)
  for (const wy of [-BIKE_HL + 6, BIKE_HL - 6]) {
    ctx.fillStyle = "#4b3a2c";
    ctx.beginPath();
    ctx.roundRect(-5, wy - 12, 10, 24, 5);
    ctx.fill();
    ctx.fillStyle = "#8a7a6a";
    const off = (o.dist * 0.5) % 8;
    for (let yy = wy - 12 + off; yy < wy + 12; yy += 8) ctx.fillRect(-4, yy, 8, 2);
  }
  // 몸체
  ctx.strokeStyle = "#4fae7e";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -BIKE_HL + 8);
  ctx.lineTo(0, BIKE_HL - 8);
  ctx.stroke();
  // 핸들
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-15, -BIKE_HL + 12);
  ctx.lineTo(15, -BIKE_HL + 12);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // 둘 (뒤 먼저)
  const back = (1 - o.front) as 0 | 1;
  const look = { x: 0, y: -1 };
  const ride = (i: 0 | 1, y: number) => {
    ctx.save();
    ctx.translate(0, y);
    ctx.scale(0.82, 0.82);
    drawBlob(ctx, { x: 0, y: 0 }, i, t, { look, me: i === o.me, blink: o.blink });
    ctx.restore();
  };
  ride(back, 12 + Math.sin(t * 14) * 1.5);
  ride(o.front, -10);
  ctx.restore();
}
