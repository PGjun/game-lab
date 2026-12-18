import { drawBaked } from "./bake";
import { CHRISTMAS } from "./personalLoot";
import { drawFish } from "./fishart";
import type { Vec } from "./types";
import { OLD_TREE } from "./island";
import { christmasTree, snowPine, snowPineFoot } from "./winter";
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
  const winter = tr.kind === 1 && inWinterForest(tr);
  ctx.save();
  ctx.translate(tr.x, tr.y);
  ctx.scale(tr.s, tr.s);
  // 나무는 종류마다 한 번만 구워(크기 1) 자리·크기만 바꿔 붙인다. 밑동(그림자·줄기)은 그대로, 잎은 흔들림만큼 옮긴다
  drawBaked(ctx, winter ? "tree-base-snow" : "tree-base", { x: -30, y: 0, w: 68, h: 42 }, (c) => treeBase(c, winter));
  if (tr.kind === 1) {
    // 소나무는 층마다 흔들림이 위로 갈수록 커서 기울여 붙인다 (아래 층 1배 → 꼭대기 1.4배)
    ctx.transform(1, 0, -sway * PINE_LEAN, 1, sway * (1 + 12 * PINE_LEAN), 0);
    drawBaked(ctx, winter ? "pine-snow" : "pine", { x: -40, y: -64, w: 80, h: 90 }, (c) => pineLeaves(c, winter));
  } else {
    ctx.translate(sway, 0);
    drawBaked(ctx, `crown${tr.kind}`, { x: -36, y: -46, w: 72, h: 72 }, (c) => roundCrown(c, tr.kind === 2));
  }
  ctx.restore();
}

/** 소나무 흔들림이 위로 갈수록 커지는 정도 (마을 1px 위로 갈 때마다) */
const PINE_LEAN = 0.4 / 70;

/** 나무 밑동: 그림자 · 줄기 (눈밭 소나무는 줄기 밑 눈) */
function treeBase(ctx: CanvasRenderingContext2D, snow: boolean): void {
  ctx.fillStyle = "rgba(70,50,20,0.22)";
  ctx.beginPath();
  ctx.ellipse(4, 28, 30, 10, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(-6, 4, 12, 24);
  if (snow) snowPineFoot(ctx);
}

/** 소나무 잎: 세 층 뾰족 (흔들림 없이) */
function pineLeaves(ctx: CanvasRenderingContext2D, snow: boolean): void {
  const [c0, c1, c2] = LEAVES[1];
  for (const [w, y, c] of [[34, 0, c0], [28, -18, c1], [20, -34, c2]] as const) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-w, y + 12);
    ctx.quadraticCurveTo(0, y + 20, w, y + 12);
    ctx.lineTo(0, y - 24);
    ctx.closePath();
    ctx.fill();
  }
  if (snow) snowPine(ctx);
}

/** 둥근 나무 잎 (fruit: 열매나무) */
function roundCrown(ctx: CanvasRenderingContext2D, fruit: boolean): void {
  const [c0, c1, c2] = LEAVES[0];
  ctx.fillStyle = c0;
  circle(ctx, 0, -10, 32);
  ctx.fillStyle = c1;
  circle(ctx, -4, -14, 27);
  ctx.fillStyle = c2;
  circle(ctx, -11, -22, 13);
  if (fruit) {
    ctx.fillStyle = "#ff9a8a";
    for (const [dx, dy] of [[12, -2], [-14, 2], [4, -30]]) circle(ctx, dx, -10 + dy, 3.6);
  }
}

/** 야자수 줄기 꼭대기 (흔들림 없을 때) */
const PALM_TOP = { x: 6, y: -52 };

/** 야자수: 휜 줄기 + 늘어진 잎 + 코코넛. 줄기는 위로 갈수록 흔들리게 기울여, 잎은 흔들림만큼 옮겨 붙인다 */
function drawPalm(ctx: CanvasRenderingContext2D, tr: Tree, t: number): void {
  const sway = Math.sin(t * 1.1 + tr.x * 0.01) * 2;
  ctx.save();
  ctx.translate(tr.x, tr.y);
  ctx.scale(tr.s, tr.s);
  drawBaked(ctx, "palm-shadow", { x: -18, y: 15, w: 72, h: 22 }, palmShadow);
  // 절반은 반대쪽으로 기울게 (그림자는 그대로)
  if (Math.round(tr.x + tr.y) & 1) ctx.scale(-1, 1);
  ctx.save();
  // 줄기 밑(26)은 그대로, 꼭대기(-50)는 sway 만큼
  ctx.transform(1, 0, -sway / 76, 1, (sway * 26) / 76, 0);
  drawBaked(ctx, "palm-trunk", { x: -10, y: -60, w: 34, h: 96 }, palmTrunk);
  ctx.restore();
  ctx.translate(sway, 0);
  drawBaked(ctx, "palm-crown", { x: -42, y: -100, w: 96, h: 76 }, palmCrown);
  ctx.restore();
}

function palmShadow(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "rgba(70,50,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(18, 26, 34, 9, 0, 0, TAU);
  ctx.fill();
}

function palmTrunk(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = "#a8703f";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.quadraticCurveTo(14, -10, PALM_TOP.x, -50);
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
}

function palmCrown(ctx: CanvasRenderingContext2D): void {
  const top = PALM_TOP;
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI / 2 + (k - 3) * 0.5;
    ctx.fillStyle = k % 2 ? "#4fae5a" : "#5fbf62";
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.quadraticCurveTo(top.x + Math.cos(a) * 30, top.y + Math.sin(a) * 30 - 10, top.x + Math.cos(a) * 44, top.y + Math.sin(a) * 30 + 14);
    ctx.quadraticCurveTo(top.x + Math.cos(a) * 22, top.y + Math.sin(a) * 18 + 4, top.x, top.y);
    ctx.fill();
  }
  ctx.fillStyle = "#7a4f2c";
  for (const [dx, dy] of [[-5, 4], [4, 6], [0, -1]]) circle(ctx, top.x + dx, top.y + dy, 4.5);
}

/** 고양이 상점: 줄무늬 차양, 판대, 진열 물고기, 고양이 주인 */
export function drawShop(ctx: CanvasRenderingContext2D, t: number): void {
  const { x, y, w, h } = SHOP;
  // 그림자·기둥과 판대·차양·간판은 굽고, 그 사이 고양이만 매 프레임
  drawBaked(ctx, "shop-back", { x: x - w * 0.15 - 10, y: y - 55, w: w * 1.3 + 30, h: h + 75 }, shopBack);
  shopCat(ctx, t);
  drawBaked(ctx, "shop-front", { x: x - 20, y: y - 110, w: w + 40, h: h + 120 }, shopFront);
}

function shopBack(ctx: CanvasRenderingContext2D): void {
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
}

/** 고양이 주인 (판대 뒤, 들썩이고 가끔 깜빡) */
function shopCat(ctx: CanvasRenderingContext2D, t: number): void {
  const { x, y, w } = SHOP;
  const cx = x + w / 2;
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
}

function shopFront(ctx: CanvasRenderingContext2D): void {
  const { x, y, w, h } = SHOP;
  const cx = x + w / 2;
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
