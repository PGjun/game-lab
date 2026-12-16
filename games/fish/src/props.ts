import { CHRISTMAS } from "./personalLoot";
import { drawFish } from "./fishart";
import type { Vec } from "./types";
import { OLD_TREE } from "./island";
import { christmasTree, snowPine } from "./winter";
import { inWinterForest, SHOP, type Tree } from "./world";

const TAU = Math.PI * 2;

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** 나무 잎 색: 둥근 나무 · 소나무 (어두운 쪽 → 밝은 쪽). 열매나무는 둥근 나무 색 */
const LEAVES = [
  ["#5fae45", "#6fbf4f", "#8fd06a"],
  ["#3f8a4f", "#4f9e5c", "#6fbb72"],
];

/** 나무 하나 (뒤에 있으면 캐릭터를 가린다: y 로 줄 세워 그림). kind 마다 모양·색이 다르다 */
export function drawTree(ctx: CanvasRenderingContext2D, tr: Tree, t: number, decorate = CHRISTMAS.enabled): void {
  if (decorate && tr.x === OLD_TREE.x && tr.y === OLD_TREE.y) return christmasTree(ctx, tr, t);
  if (tr.kind === 3) return drawPalm(ctx, tr, t);
  const sway = Math.sin(t * 0.9 + tr.x * 0.01) * 1.5;
  const [c0, c1, c2] = LEAVES[tr.kind === 1 ? 1 : 0];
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
    if (inWinterForest(tr)) snowPine(ctx, sway);
  } else {
    ctx.fillStyle = c0;
    circle(ctx, sway, -10, 32);
    ctx.fillStyle = c1;
    circle(ctx, sway - 4, -14, 27);
    ctx.fillStyle = c2;
    circle(ctx, sway - 11, -22, 13);
    if (tr.kind === 2) {
      // 열매
      ctx.fillStyle = "#ff9a8a";
      for (const [dx, dy] of [[12, -2], [-14, 2], [4, -30]]) circle(ctx, sway + dx, -10 + dy, 3.6);
    }
  }
  ctx.restore();
}

/** 야자수: 휜 줄기 + 늘어진 잎 + 코코넛 */
function drawPalm(ctx: CanvasRenderingContext2D, tr: Tree, t: number): void {
  const sway = Math.sin(t * 1.1 + tr.x * 0.01) * 2;
  ctx.save();
  ctx.translate(tr.x, tr.y);
  ctx.scale(tr.s, tr.s);
  ctx.fillStyle = "rgba(70,50,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(18, 26, 34, 9, 0, 0, TAU);
  ctx.fill();
  // 절반은 반대쪽으로 기울게 (그림자는 그대로)
  if (Math.round(tr.x + tr.y) & 1) ctx.scale(-1, 1);
  ctx.strokeStyle = "#a8703f";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.quadraticCurveTo(14, -10, 6 + sway, -50);
  ctx.stroke();
  ctx.strokeStyle = "rgba(90,60,30,0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const y of [14, 0, -14, -28, -40]) {
    const x = y > -10 ? 7 + y * -0.2 : 9 + (y + 10) * -0.05;
    ctx.moveTo(x - 5, y);
    ctx.lineTo(x + 5, y - 2);
  }
  ctx.stroke();
  const top = { x: 6 + sway, y: -52 };
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI / 2 + (k - 3) * 0.5 + Math.sin(t * 1.3 + k) * 0.04;
    ctx.fillStyle = k % 2 ? "#4fae5a" : "#5fbf62";
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.quadraticCurveTo(top.x + Math.cos(a) * 30, top.y + Math.sin(a) * 30 - 10, top.x + Math.cos(a) * 44, top.y + Math.sin(a) * 30 + 14);
    ctx.quadraticCurveTo(top.x + Math.cos(a) * 22, top.y + Math.sin(a) * 18 + 4, top.x, top.y);
    ctx.fill();
  }
  ctx.fillStyle = "#7a4f2c";
  for (const [dx, dy] of [[-5, 4], [4, 6], [0, -1]]) circle(ctx, top.x + dx, top.y + dy, 4.5);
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
  for (const [sp, px, length] of [[13, x + 29, 32], [16, x + w - 29, 29]]) {
    ctx.fillStyle = "#f0d3a2";
    ctx.beginPath();
    ctx.ellipse(px, y + 20, 20, 4.4, 0, 0, TAU);
    ctx.fill();
    drawFish(ctx, sp, px, y + 15.5, length);
  }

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

/** 내 캐릭터 표시 (머리 위 화살표, 머리카락·장식 위로). head: 머리 가운데 */
export function drawMeMark(ctx: CanvasRenderingContext2D, head: Vec, hat: boolean, t: number): void {
  const p = head;
  const y = head.y - (hat ? 44 : 30) + Math.sin(t * 5) * 2;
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
