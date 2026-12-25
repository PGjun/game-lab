import { colorsOf, isLifeboat, kindOf, shipIndex } from "./boats";
import { drawLifeboatBack, drawLifeboatFront } from "./lifeboatart";
import { drawShip } from "./shipart";
import { freshShip } from "./ships";
import type { ShownBoat } from "./boatctl";

const TAU = Math.PI * 2;

/**
 * 배 (위에서 비스듬히 본 모양, 뱃머리가 f 쪽). 탄 사람이 배 안에 서 있게 두 번 나눠 그린다:
 * back = 물 그림자 · 물결 · 갑판 · 뒤 기관실 · 키 (사람보다 먼저), front = 앞 옆판 (사람 다리를 가린다).
 * 모양은 종류의 style (통통배 · 쾌속선 · 요트, 구명보트는 lifeboatart.ts), 색은 종류의 colors. 그림은 배율(art) 1 기준 좌표로 그리고 키운다 (갑판·키 자리는 boats.ts 에 키운 뒤 좌표로)
 */
const bobOf = (b: ShownBoat, t: number) => Math.sin(t * 1.3 + b.id) * 1;

function frame(ctx: CanvasRenderingContext2D, b: ShownBoat, t: number) {
  ctx.save();
  ctx.translate(b.x, b.y + bobOf(b, t));
  const s = kindOf(b).art;
  ctx.scale(b.f * s, s);
}

/** 갑판 테두리 (뒤는 둥글고 앞은 뾰족). s: 가운데 기준 크기 (안쪽 갑판은 작게) */
function rim(ctx: CanvasRenderingContext2D, s: number) {
  ctx.save();
  ctx.translate(5, -8);
  ctx.scale(s, s);
  ctx.translate(-5, 8);
  ctx.beginPath();
  ctx.moveTo(-42, -20);
  ctx.lineTo(26, -20);
  ctx.quadraticCurveTo(46, -18, 52, -8);
  ctx.quadraticCurveTo(46, 2, 26, 4);
  ctx.lineTo(-42, 4);
  ctx.quadraticCurveTo(-48, -8, -42, -20);
  ctx.closePath();
  ctx.restore();
}

/** 쾌속선 테두리 (뒤는 반듯하고 앞은 길고 뾰족) */
function speedRim(ctx: CanvasRenderingContext2D, s: number) {
  ctx.save();
  ctx.translate(5, -8);
  ctx.scale(s, s);
  ctx.translate(-5, 8);
  ctx.beginPath();
  ctx.moveTo(-44, -20);
  ctx.lineTo(16, -20);
  ctx.quadraticCurveTo(46, -18, 58, -7);
  ctx.quadraticCurveTo(46, 3, 16, 4);
  ctx.lineTo(-44, 4);
  ctx.quadraticCurveTo(-47, -8, -44, -20);
  ctx.closePath();
  ctx.restore();
}

/** 키 바퀴 (잡은 사람이 있으면 돈다) */
function wheel(ctx: CanvasRenderingContext2D, b: ShownBoat, t: number, hx: number, y: number, r: number) {
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(hx, y, r, 0, TAU);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4 + (b.helm >= 0 ? t * 0.8 : 0);
    ctx.moveTo(hx + Math.cos(a) * (r + 2.5), y + Math.sin(a) * (r + 2.5));
    ctx.lineTo(hx - Math.cos(a) * (r + 2.5), y - Math.sin(a) * (r + 2.5));
  }
  ctx.stroke();
  ctx.fillStyle = "#ffd77a";
  ctx.beginPath();
  ctx.arc(hx, y, 2, 0, TAU);
  ctx.fill();
}

/** 쾌속선 뒤: 갑판 · 뒤 모터 · 앞 유리 · 키 (키 앞에 선 받침과 작은 바퀴) */
function speedBack(ctx: CanvasRenderingContext2D, b: ShownBoat, t: number) {
  const k = kindOf(b);
  const c = colorsOf(b);
  ctx.fillStyle = "#4a4a58";
  ctx.beginPath();
  ctx.roundRect(-52, -14, 10, 22, 3);
  ctx.fill();
  ctx.fillStyle = c.wall;
  speedRim(ctx, 1);
  ctx.fill();
  ctx.strokeStyle = "#b9475a";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#c48b55";
  speedRim(ctx, 0.84);
  ctx.fill();
  ctx.strokeStyle = "#a87043";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const y of [-12, -3]) {
    ctx.moveTo(-36, y);
    ctx.lineTo(24, y);
  }
  ctx.stroke();
  const hx = (k.helm.x + 10) / k.art;
  // 키 받침 + 바퀴
  ctx.fillStyle = c.stripe;
  ctx.beginPath();
  ctx.roundRect(hx - 3, -24, 7, 18, 2);
  ctx.fill();
  wheel(ctx, b, t, hx - 2, -24, 4);
  // 앞 유리 (뱃머리 쪽으로 누운)
  ctx.fillStyle = c.cabin;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(hx + 6, -26);
  ctx.quadraticCurveTo(hx + 14, -27, hx + 18, -16);
  ctx.lineTo(hx + 18, -2);
  ctx.lineTo(hx + 8, -4);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "#fffaf2";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** 쾌속선 앞 옆판 */
function speedFront(ctx: CanvasRenderingContext2D, b: ShownBoat) {
  const c = colorsOf(b);
  const wall = () => {
    ctx.beginPath();
    ctx.moveTo(-45, -2);
    ctx.lineTo(-44, 8);
    ctx.quadraticCurveTo(-42, 14, -32, 14);
    ctx.lineTo(16, 14);
    ctx.quadraticCurveTo(46, 11, 58, -7);
    ctx.quadraticCurveTo(46, 3, 16, 4);
    ctx.lineTo(-44, 4);
    ctx.closePath();
  };
  ctx.fillStyle = c.wall;
  wall();
  ctx.fill();
  ctx.save();
  wall();
  ctx.clip();
  ctx.fillStyle = c.bottom;
  ctx.fillRect(-50, 11, 112, 6);
  ctx.restore();
  ctx.strokeStyle = c.stripe;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-44, 8);
  ctx.lineTo(18, 8);
  ctx.quadraticCurveTo(40, 6, 52, -3);
  ctx.stroke();
  ctx.strokeStyle = "#b9475a";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-44, 4);
  ctx.lineTo(16, 4);
  ctx.quadraticCurveTo(46, 3, 58, -7);
  ctx.stroke();
  ctx.lineCap = "butt";
}

/** 요트(고래호) 테두리 (뒤는 반듯, 앞은 길게 뾰족) */
function yachtRim(ctx: CanvasRenderingContext2D, s: number) {
  ctx.save();
  ctx.translate(5, -10);
  ctx.scale(s, s);
  ctx.translate(-5, 10);
  ctx.beginPath();
  ctx.moveTo(-44, -26);
  ctx.lineTo(22, -26);
  ctx.quadraticCurveTo(50, -24, 60, -9);
  ctx.quadraticCurveTo(50, 4, 22, 6);
  ctx.lineTo(-44, 6);
  ctx.quadraticCurveTo(-48, -10, -44, -26);
  ctx.closePath();
  ctx.restore();
}

const YACHT_LINE = "#8a9bb0";

/** 요트 뒤: 갑판 · 먼 쪽 난간 · 뒤 선실 (창 · 구명환 · 깃발) · 키 */
function yachtBack(ctx: CanvasRenderingContext2D, b: ShownBoat, t: number, showHelm: boolean) {
  const k = kindOf(b);
  const c = colorsOf(b);
  ctx.fillStyle = c.wall;
  yachtRim(ctx, 1);
  ctx.fill();
  ctx.strokeStyle = YACHT_LINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#d9a46a";
  yachtRim(ctx, 0.88);
  ctx.fill();
  ctx.strokeStyle = "#b98450";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const y of [-17, -8, 1]) {
    ctx.moveTo(-38, y);
    ctx.lineTo(34, y);
  }
  ctx.stroke();
  // 먼 쪽 난간
  ctx.strokeStyle = "#c9d3de";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = -24; x <= 36; x += 10) {
    ctx.moveTo(x, -26);
    ctx.lineTo(x, -33);
  }
  ctx.moveTo(-24, -33);
  ctx.lineTo(22, -33);
  ctx.quadraticCurveTo(46, -31, 56, -16);
  ctx.stroke();
  // 뒤 선실
  ctx.fillStyle = c.wall;
  ctx.beginPath();
  ctx.roundRect(-46, -46, 22, 30, 4);
  ctx.fill();
  ctx.strokeStyle = YACHT_LINE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = c.cabin;
  ctx.beginPath();
  ctx.roundRect(-44, -41, 18, 7, 3);
  ctx.fill();
  ctx.strokeStyle = "#ff6b6b";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-35, -24, 4, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = c.bottom;
  ctx.beginPath();
  ctx.roundRect(-49, -51, 28, 6, 3);
  ctx.fill();
  // 깃대 + 깃발 (가면 더 펄럭)
  ctx.strokeStyle = "#8a6a4a";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-40, -51);
  ctx.lineTo(-40, -74);
  ctx.stroke();
  const flap = Math.sin(t * (b.moving ? 9 : 3) + b.id) * (b.moving ? 3 : 1.5);
  ctx.fillStyle = c.stripe;
  ctx.beginPath();
  ctx.moveTo(-40, -74);
  ctx.quadraticCurveTo(-34, -72 + flap, -27, -69 + flap);
  ctx.quadraticCurveTo(-34, -66 + flap, -40, -64);
  ctx.closePath();
  ctx.fill();
  // 키 (선실 앞)
  if (!showHelm) return;
  const hx = (k.helm.x - 10) / k.art;
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(hx - 1.5, -26, 3, 18);
  wheel(ctx, b, t, hx, -28, 6);
}

/** 요트 앞 옆판: 흰 바탕 · 둥근 창 · 금줄 · 남색 밑단 · 뱃머리에 고래 */
function yachtFront(ctx: CanvasRenderingContext2D, b: ShownBoat) {
  const c = colorsOf(b);
  const wall = () => {
    ctx.beginPath();
    ctx.moveTo(-46, -4);
    ctx.lineTo(-45, 12);
    ctx.quadraticCurveTo(-42, 22, -30, 22);
    ctx.lineTo(20, 22);
    ctx.quadraticCurveTo(48, 18, 60, -9);
    ctx.quadraticCurveTo(50, 4, 22, 6);
    ctx.lineTo(-44, 6);
    ctx.closePath();
  };
  ctx.fillStyle = c.wall;
  wall();
  ctx.fill();
  ctx.save();
  wall();
  ctx.clip();
  ctx.fillStyle = c.bottom;
  ctx.fillRect(-52, 17, 116, 8);
  ctx.restore();
  ctx.strokeStyle = c.stripe;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-44, 14);
  ctx.lineTo(12, 14);
  ctx.stroke();
  for (const x of [-32, -20, -8]) {
    ctx.fillStyle = c.cabin;
    ctx.beginPath();
    ctx.arc(x, 9.5, 2.3, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = YACHT_LINE;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // 고래 (몸 · 꼬리 · 눈)
  ctx.fillStyle = c.cabin;
  ctx.beginPath();
  ctx.ellipse(30, 12, 7, 4, 0, 0, TAU);
  ctx.moveTo(24, 12);
  ctx.lineTo(18, 7.5);
  ctx.lineTo(19.5, 12);
  ctx.lineTo(18, 16.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#2f3b4a";
  ctx.beginPath();
  ctx.arc(33, 11, 0.9, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = YACHT_LINE;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-45, 6);
  ctx.lineTo(22, 6);
  ctx.quadraticCurveTo(50, 4, 60, -9);
  ctx.stroke();
  ctx.lineCap = "butt";
}

export function drawBoatBack(ctx: CanvasRenderingContext2D, b: ShownBoat, t: number, showYachtHelm = true): void {
  if (isLifeboat(b)) return drawLifeboatBack(ctx, b, bobOf(b, t), b.moving, t);
  const ship = shipIndex(b.kind);
  if (ship >= 0) {
    // 중형·대형: 한 번에 그린다 (사람은 그 위에 선다)
    ctx.save();
    ctx.translate(b.x, b.y + bobOf(b, t));
    ctx.scale(b.f, 1);
    drawShip(ctx, (b.ship?.look ?? freshShip().look), ship, b.moving, t, undefined, b.fold);
    ctx.restore();
    return;
  }
  // 물결 (가면 뒤로 하얀 줄, 서 있으면 둘레에 살랑)
  ctx.save();
  ctx.translate(b.x, b.y);
  const s = kindOf(b).art;
  ctx.scale(b.f * s, s);
  ctx.fillStyle = "rgba(30,60,90,0.25)";
  ctx.beginPath();
  ctx.ellipse(2, 14, 54, 12, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2;
  if (b.moving) {
    for (let i = 0; i < 3; i++) {
      const k = (t * 1.6 + i / 3) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.moveTo(-46 - k * 34, 2 - k * 10);
      ctx.quadraticCurveTo(-40 - k * 30, 10, -46 - k * 34, 18 + k * 10);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 12, 58 + Math.sin(t * 2 + b.id) * 2, 15, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  ctx.restore();

  frame(ctx, b, t);
  const style = kindOf(b).style;
  if (style !== "tug") {
    if (style === "speed") speedBack(ctx, b, t);
    else yachtBack(ctx, b, t, showYachtHelm);
    ctx.restore();
    return;
  }
  const c = colorsOf(b);
  // 테두리 + 갑판
  ctx.fillStyle = c.wall;
  rim(ctx, 1);
  ctx.fill();
  ctx.strokeStyle = "#b9875a";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#c48b55";
  rim(ctx, 0.86);
  ctx.fill();
  ctx.strokeStyle = "#a87043";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const y of [-13, -3]) {
    ctx.moveTo(-34, y);
    ctx.lineTo(30, y);
  }
  ctx.stroke();
  // 뒤 기관실 (통통 소리 나는 곳) + 굴뚝 연기
  ctx.fillStyle = c.cabin;
  ctx.beginPath();
  ctx.roundRect(-46, -42, 18, 26, 4);
  ctx.fill();
  ctx.fillStyle = "#fffaf2";
  ctx.beginPath();
  ctx.roundRect(-48, -46, 22, 7, 3);
  ctx.fill();
  ctx.fillStyle = "#bfe6ff";
  ctx.beginPath();
  ctx.roundRect(-42, -36, 10, 8, 2);
  ctx.fill();
  ctx.fillStyle = "#6b5a4a";
  ctx.fillRect(-42, -58, 6, 13);
  const puffs = b.moving ? 3 : 1;
  for (let i = 0; i < puffs; i++) {
    const k = (t * (b.moving ? 1.6 : 0.5) + i / puffs) % 1;
    ctx.fillStyle = `rgba(255,255,255,${(1 - k) * 0.75})`;
    ctx.beginPath();
    ctx.arc(-39 - k * 16, -62 - k * 18, 3 + k * 5, 0, TAU);
    ctx.fill();
  }
  // 키 (배 키 자리 바로 뒤에 선 기둥과 바퀴)
  const h = kindOf(b).helm;
  const hx = (h.x - 14) / s;
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(hx - 1.5, -26, 3, 20);
  wheel(ctx, b, t, hx, -28, 6);
  ctx.restore();
}

export function drawBoatFront(ctx: CanvasRenderingContext2D, b: ShownBoat, t: number): void {
  if (isLifeboat(b)) return drawLifeboatFront(ctx, b, bobOf(b, t));
  if (shipIndex(b.kind) >= 0) return;
  frame(ctx, b, t);
  const style = kindOf(b).style;
  if (style !== "tug") {
    if (style === "speed") speedFront(ctx, b);
    else yachtFront(ctx, b);
    ctx.restore();
    return;
  }
  const c = colorsOf(b);
  // 앞 옆판 (바탕 · 밑단 · 줄) + 테두리 앞쪽
  const wall = () => {
    ctx.beginPath();
    ctx.moveTo(-44, -2);
    ctx.lineTo(-42, 10);
    ctx.quadraticCurveTo(-38, 19, -26, 19);
    ctx.lineTo(22, 19);
    ctx.quadraticCurveTo(44, 16, 52, -8);
    ctx.quadraticCurveTo(46, 2, 26, 4);
    ctx.lineTo(-42, 4);
    ctx.closePath();
  };
  ctx.fillStyle = c.wall;
  wall();
  ctx.fill();
  ctx.save();
  wall();
  ctx.clip();
  ctx.fillStyle = c.bottom;
  ctx.fillRect(-50, 14, 110, 8);
  ctx.restore();
  ctx.strokeStyle = c.stripe;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-42, 9);
  ctx.lineTo(30, 9);
  ctx.quadraticCurveTo(42, 7, 48, -1);
  ctx.stroke();
  ctx.strokeStyle = "#b9875a";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-43, 4);
  ctx.lineTo(26, 4);
  ctx.quadraticCurveTo(46, 2, 52, -8);
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.restore();
}
