import { christmasHat } from "./christmasArt";
import { CHRISTMAS } from "./personalLoot";
import type { Vec } from "./types";

const TAU = Math.PI * 2;

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** 별 (꼭짓점은 정해 둔 표) */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const P = [[0, -1], [0.22, -0.31], [0.95, -0.31], [0.36, 0.12], [0.59, 0.81], [0, 0.38], [-0.59, 0.81], [-0.36, 0.12], [-0.95, -0.31], [-0.22, -0.31]];
  ctx.fillStyle = color;
  ctx.beginPath();
  P.forEach(([px, py], i) => (i ? ctx.lineTo(x + px * r, y + py * r) : ctx.moveTo(x + px * r, y + py * r)));
  ctx.closePath();
  ctx.fill();
}

/** 머리 장식 (head: 머리 가운데). hat: 옷가게 번호 (이름은 shop.ts) */
export function drawHat(ctx: CanvasRenderingContext2D, head: Vec, hat: number, t: number): void {
  const x = head.x;
  const y = head.y - 11;
  ctx.save();
  ctx.lineJoin = "round";
  const eventHat = CHRISTMAS.hats.indexOf(hat);
  if (eventHat >= 0) {
    ctx.translate(x, head.y);
    christmasHat(ctx, eventHat);
  } else if (hat === 0) {
    // 밀짚모자
    ctx.fillStyle = "#f2d58a";
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 20, 6, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y - 3, 11, 9, 0, Math.PI, TAU);
    ctx.fill();
    ctx.fillStyle = "#e85d6a";
    ctx.fillRect(x - 11, y - 4, 22, 4);
    ctx.strokeStyle = "#d9b36a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 20, 6, 0, 0, TAU);
    ctx.stroke();
  } else if (hat === 1) {
    // 리본
    ctx.fillStyle = "#ff6fa8";
    const rx = x + 8;
    const ry = y - 2;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 10, ry - 8);
    ctx.lineTo(rx - 10, ry + 6);
    ctx.closePath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 10, ry - 8);
    ctx.lineTo(rx + 10, ry + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffb3d1";
    circle(ctx, rx, ry, 3.5);
  } else if (hat === 2) {
    // 꽃관
    const cols = ["#ffffff", "#ffd1e3", "#fff1a6", "#d9c8ff", "#ffd1e3"];
    for (let k = 0; k < 5; k++) {
      const a = Math.PI + (k / 4) * Math.PI;
      const fx = x + Math.cos(a) * 13;
      const fy = y + 3 + Math.sin(a) * 6;
      ctx.fillStyle = cols[k];
      circle(ctx, fx, fy, 4.5);
      ctx.fillStyle = "#f2b53a";
      circle(ctx, fx, fy, 1.8);
    }
  } else if (hat === 3) {
    // 어부 모자 (둥근 챙)
    ctx.fillStyle = "#8fae6a";
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 17, 5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#a3c27c";
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 1);
    ctx.quadraticCurveTo(x - 11, y - 13, x, y - 13);
    ctx.quadraticCurveTo(x + 11, y - 13, x + 12, y + 1);
    ctx.fill();
    ctx.fillStyle = "#e85d6a";
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 6);
    ctx.lineTo(x + 14, y - 10);
    ctx.lineTo(x + 12, y - 3);
    ctx.fill();
  } else if (hat === 4) {
    // 왕관 (반짝)
    ctx.fillStyle = "#f2b53a";
    ctx.beginPath();
    ctx.moveTo(x - 11, y + 2);
    ctx.lineTo(x - 12, y - 10);
    ctx.lineTo(x - 5, y - 4);
    ctx.lineTo(x, y - 13);
    ctx.lineTo(x + 5, y - 4);
    ctx.lineTo(x + 12, y - 10);
    ctx.lineTo(x + 11, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#c9902a";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#e85d6a";
    circle(ctx, x, y - 3, 2.4);
    ctx.globalAlpha = 0.5 + Math.sin(t * 4) * 0.5;
    ctx.fillStyle = "#ffffff";
    circle(ctx, x + 9, y - 12, 1.8);
  } else if (hat === 5) {
    // 토끼 귀
    for (const s of [-1, 1]) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(x + s * 6, y - 12, 4.5, 11, s * 0.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#ffc4dc";
      ctx.beginPath();
      ctx.ellipse(x + s * 6, y - 11, 2.2, 7.5, s * 0.2, 0, TAU);
      ctx.fill();
    }
  } else if (hat === 6) {
    // 털모자 (방울)
    ctx.fillStyle = "#e85d6a";
    ctx.beginPath();
    ctx.arc(x, y + 3, 14.5, Math.PI, TAU);
    ctx.fill();
    ctx.fillStyle = "#fff3dc";
    ctx.beginPath();
    ctx.roundRect(x - 15, y + 1, 30, 6, 3);
    ctx.fill();
    circle(ctx, x, y - 13, 4.5);
  } else if (hat === 7) {
    // 별 머리핀
    star(ctx, x + 10, y + 2, 6, "#ffd84d");
    ctx.fillStyle = "#fff8d0";
    circle(ctx, x + 9, y + 1, 1.5);
  } else if (hat === 8) {
    // 마법사 모자
    ctx.fillStyle = "#6f4ab8";
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 19, 5, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 11, y + 1);
    ctx.quadraticCurveTo(x - 2, y - 14, x + 7, y - 24);
    ctx.quadraticCurveTo(x + 6, y - 10, x + 11, y + 1);
    ctx.fill();
    star(ctx, x + 1, y - 6, 3.5, "#ffd84d");
  } else if (hat === 9) {
    // 고양이 귀 머리띠
    ctx.strokeStyle = "#3b3b48";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y + 6, 14, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.fillStyle = "#3b3b48";
      ctx.beginPath();
      ctx.moveTo(x + s * 13, y + 1);
      ctx.lineTo(x + s * 11, y - 11);
      ctx.lineTo(x + s * 4, y - 4);
      ctx.fill();
      ctx.fillStyle = "#ff8fa3";
      ctx.beginPath();
      ctx.moveTo(x + s * 11, y - 1);
      ctx.lineTo(x + s * 10.5, y - 7);
      ctx.lineTo(x + s * 7, y - 3);
      ctx.fill();
    }
  }
  ctx.restore();
}

