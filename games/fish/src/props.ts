import { BLOB_R } from "@party/art";
import { drawFish } from "./fishart";
import type { Vec } from "./types";
import { SHOP, type Tree } from "./world";

const TAU = Math.PI * 2;

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** 나무 잎 색: 열매나무 · 소나무 · 벚꽃 · 단풍 (어두운 쪽 → 밝은 쪽) */
const LEAVES = [
  ["#5fae45", "#6fbf4f", "#8fd06a"],
  ["#3f8a4f", "#4f9e5c", "#6fbb72"],
  ["#f0a3c0", "#ffc0d8", "#ffe0ec"],
  ["#e0804a", "#f29e5c", "#ffc27f"],
];

/** 나무 하나 (뒤에 있으면 캐릭터를 가린다: y 로 줄 세워 그림). kind 마다 모양·색이 다르다 */
export function drawTree(ctx: CanvasRenderingContext2D, tr: Tree, t: number): void {
  const sway = Math.sin(t * 0.9 + tr.x * 0.01) * 1.5;
  const [c0, c1, c2] = LEAVES[tr.kind] ?? LEAVES[0];
  ctx.save();
  ctx.translate(tr.x, tr.y);
  ctx.scale(tr.s, tr.s);
  ctx.fillStyle = "rgba(70,50,20,0.22)";
  ctx.beginPath();
  ctx.ellipse(4, 28, 30, 10, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(-6, 4, 12, 24);
  if (tr.kind === 1) {
    // 소나무: 세 층 뾰족
    for (const [w, y, c] of [[34, 0, c0], [28, -18, c1], [20, -34, c2]] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(sway * (1 - y / 40) - w, y + 12);
      ctx.quadraticCurveTo(sway, y + 20, sway * (1 - y / 40) + w, y + 12);
      ctx.lineTo(sway * 1.4, y - 24);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = c0;
    circle(ctx, sway, -10, 32);
    ctx.fillStyle = c1;
    circle(ctx, sway - 4, -14, 27);
    ctx.fillStyle = c2;
    circle(ctx, sway - 11, -22, 13);
    if (tr.kind === 0) {
      // 열매
      ctx.fillStyle = "#ff9a8a";
      for (const [dx, dy] of [[12, -2], [-14, 2], [4, -30]]) circle(ctx, sway + dx, -10 + dy, 3.6);
    } else if (tr.kind === 2) {
      // 벚꽃: 하얀 꽃송이 + 살랑 떨어지는 꽃잎
      ctx.fillStyle = "#ffffff";
      for (const [dx, dy] of [[14, -4], [-16, 0], [2, -30], [-6, 8], [18, -20]]) circle(ctx, sway + dx, -10 + dy, 2.6);
      ctx.fillStyle = "#ffc0d8";
      for (let k = 0; k < 2; k++) {
        const ph = (t * 0.35 + k * 0.5 + tr.x * 0.001) % 1;
        ctx.globalAlpha = 1 - ph;
        ctx.beginPath();
        ctx.ellipse(Math.sin(ph * 6 + k) * 18 + (k ? 10 : -12), -4 + ph * 34, 3, 2, ph * 4, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

/** 고양이 상점: 줄무늬 차양, 판대, 진열 물고기, 고양이 주인 */
export function drawShop(ctx: CanvasRenderingContext2D, t: number): void {
  const { x, y, w, h } = SHOP;
  const cx = x + w / 2;
  ctx.fillStyle = "rgba(70,50,20,0.22)";
  ctx.beginPath();
  ctx.ellipse(cx + 6, y + h + 4, w * 0.58, 12, 0, 0, TAU);
  ctx.fill();

  // 기둥
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(x + 4, y - 50, 8, h + 50);
  ctx.fillRect(x + w - 12, y - 50, 8, h + 50);

  // 고양이 (판대 뒤)
  const by = y + 8 + Math.sin(t * 2.2) * 1.5;
  ctx.fillStyle = "#f5b968";
  circle(ctx, cx, by + 14, 22);
  ctx.beginPath();
  ctx.moveTo(cx - 20, by - 2);
  ctx.lineTo(cx - 15, by - 22);
  ctx.lineTo(cx - 5, by - 8);
  ctx.moveTo(cx + 20, by - 2);
  ctx.lineTo(cx + 15, by - 22);
  ctx.lineTo(cx + 5, by - 8);
  ctx.fill();
  circle(ctx, cx, by, 20);
  ctx.fillStyle = "#ffb3c7";
  ctx.beginPath();
  ctx.moveTo(cx - 16, by - 5);
  ctx.lineTo(cx - 14, by - 16);
  ctx.lineTo(cx - 9, by - 8);
  ctx.moveTo(cx + 16, by - 5);
  ctx.lineTo(cx + 14, by - 16);
  ctx.lineTo(cx + 9, by - 8);
  ctx.fill();
  // 줄무늬
  ctx.strokeStyle = "#e0904a";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const dx of [-5, 0, 5]) {
    ctx.moveTo(cx + dx, by - 19);
    ctx.lineTo(cx + dx, by - 13);
  }
  ctx.stroke();
  // 눈 (가끔 깜빡)
  ctx.fillStyle = "#3b2614";
  const blink = Math.sin(t * 1.3) > 0.97;
  for (const sx of [-7, 7]) {
    if (blink) ctx.fillRect(cx + sx - 3, by - 1, 6, 2);
    else circle(ctx, cx + sx, by, 2.6);
  }
  ctx.fillStyle = "#ff8fa3";
  circle(ctx, cx, by + 5, 2);
  ctx.strokeStyle = "rgba(92,63,36,0.6)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const s of [-1, 1]) {
    ctx.moveTo(cx + s * 6, by + 6);
    ctx.lineTo(cx + s * 18, by + 3);
    ctx.moveTo(cx + s * 6, by + 8);
    ctx.lineTo(cx + s * 18, by + 9);
  }
  ctx.stroke();

  // 판대
  ctx.fillStyle = "#c48b55";
  ctx.beginPath();
  ctx.roundRect(x, y + 22, w, h - 22, 6);
  ctx.fill();
  ctx.fillStyle = "#d9a66b";
  ctx.fillRect(x - 4, y + 18, w + 8, 10);
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = x + 20; px < x + w; px += 20) {
    ctx.moveTo(px, y + 30);
    ctx.lineTo(px, y + h);
  }
  ctx.stroke();
  drawFish(ctx, 13, x + 30, y + 15, 30);
  drawFish(ctx, 7, x + w - 30, y + 15, 26);

  // 차양 (줄무늬 + 물결 끝)
  const ay = y - 58;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 14, ay + 26);
  ctx.lineTo(x + 8, ay);
  ctx.lineTo(x + w - 8, ay);
  ctx.lineTo(x + w + 14, ay + 26);
  for (let px = x + w + 14; px > x - 14; px -= 20) ctx.arc(px - 10, ay + 26, 10, 0, Math.PI);
  ctx.closePath();
  ctx.clip();
  for (let k = 0, px = x - 14; px < x + w + 14; px += 20, k++) {
    ctx.fillStyle = k % 2 ? "#fff8e6" : "#ffb27d";
    ctx.fillRect(px, ay - 2, 20, 42);
  }
  ctx.restore();

  // 간판 (물고기)
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(cx - 2, ay - 22, 4, 22);
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = "#c48b55";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cx - 30, ay - 44, 60, 26, 8);
  ctx.fill();
  ctx.stroke();
  drawFish(ctx, 7, cx, ay - 31, 34);
}

/** 모자 (머리 위). hat: 상점 번호 */
export function drawHat(ctx: CanvasRenderingContext2D, p: Vec, hat: number, t: number): void {
  const R = BLOB_R;
  const x = p.x;
  const y = p.y - R * 0.72;
  ctx.save();
  ctx.lineJoin = "round";
  if (hat === 0) {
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
  }
  ctx.restore();
}

/** 내 캐릭터 표시 (머리 위 화살표, 모자 위로) */
export function drawMeMark(ctx: CanvasRenderingContext2D, p: Vec, hat: boolean, t: number): void {
  const y = p.y - BLOB_R - (hat ? 26 : 12) + Math.sin(t * 5) * 2;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(p.x - 6, y - 6);
  ctx.lineTo(p.x + 6, y - 6);
  ctx.lineTo(p.x, y + 1);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
}
