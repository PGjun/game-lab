import { GLOW, GOLD } from "./mageart";
import { drawBaked } from "./bake";
import { drawBobber, drawRod } from "./sprites";
import { type Ctx, fill, line, oval, TAU, thingCanvas, twinkle } from "./paint";
import type { Vec } from "./types";
import { bow, bulb, cane, GOLD as BELL, GOLD_DARK as BELL_DARK, GREEN, LEAF, RED, RED_DARK, snow } from "./xmasart";

/**
 * 낚싯대 모습 (뽑기로 얻는 것, 번호는 저장 Save.rodSkin, 이름은 shop.ts 의 ROD_SKINS). 모습만 바뀌고 성능은 산 단계 그대로다.
 * -1 은 처음 낚싯대와 빨간 찌 (sprites.ts)
 */
type RodArt = {
  hold: (c: Ctx, handX: number, handY: number, bob: Vec | null, side: 1 | -1, t: number) => void;
  bobber: (c: Ctx, bob: Vec, t: number, dip: number) => void;
};

// ---------- 0: 우주 낚싯대 ----------
const SUIT = "#f5f6fa";
const SUIT_SHADE = "#c9d3e4";
const NAVY = "#4d6aa0";
const ORANGE = "#f59b4c";
/** 게임 낚싯대(sprites.ts drawRod)와 같은 자세·길이. 대 끝에서 별가루가 떨어진다. bob 이 null 이면 찌가 매달려 있다 */
function drawSpaceRod(c: Ctx, handX: number, handY: number, bob: Vec | null, side: 1 | -1, t: number) {
  const tipX = handX + 9 * side;
  const tipY = handY - 24;
  c.save();
  c.lineCap = "round";
  c.strokeStyle = "rgba(255,255,255,0.9)";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(tipX, tipY);
  if (bob) c.quadraticCurveTo((tipX + bob.x) / 2, Math.min(tipY, bob.y) - 18, bob.x, bob.y - 7);
  else c.lineTo(tipX, tipY + 8);
  c.stroke();
  if (!bob) rocket(c, tipX, tipY + 14, 0.75, Math.sin(t * 2) * 0.12);
  // 대: 남색 손잡이 → 은빛 대 → 주황 마디
  const p = (k: number): [number, number] => [handX - 1.5 * side + (tipX - handX + 1.5 * side) * k, handY + 4 + (tipY - handY - 4) * k];
  for (const [from, to, color, width] of [[0, 1, SUIT_SHADE, 3], [0, 0.3, NAVY, 4], [0.5, 0.56, ORANGE, 3.4], [0.74, 0.8, ORANGE, 3.2]] as [number, number, string, number][]) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(...p(from));
    c.lineTo(...p(to));
    c.stroke();
  }
  // 별가루와 대 끝의 별
  for (let i = 0; i < 5; i++) {
    const k = (t * 0.7 + i / 5) % 1;
    c.globalAlpha = 1 - k;
    twinkle(c, tipX + Math.sin(i * 2.4 + t) * (2 + k * 5), tipY + k * 24, 2.8 * (1 - k * 0.5), i % 2 ? "#ffffff" : "#ffd75e");
  }
  c.globalAlpha = 1;
  twinkle(c, tipX, tipY, 5 + Math.sin(t * 5) * 0.8, "#ffd75e");
  c.restore();
}

/** 로켓 찌 */
function rocket(c: Ctx, x: number, y: number, s: number, angle: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(s, s);
  fill(c, "M-3 1 L-6.4 6 L-2.4 5.4Z M3 1 L6.4 6 L2.4 5.4Z", ORANGE);
  fill(c, "M0 -8.6 Q5.2 -3.4 3.6 5.6 H-3.6 Q-5.2 -3.4 0 -8.6Z", SUIT);
  fill(c, "M0 -8.6 Q2.6 -6 3.6 -3.4 H-3.6 Q-2.6 -6 0 -8.6Z", ORANGE);
  oval(c, 0, 0, 1.7, 1.7, NAVY);
  c.restore();
}

/** 물에 뜬 찌: 물결은 게임 찌와 같다. 잠기면 물 밑으로 가라앉는다 */
const floatBobber = (draw: (c: Ctx, x: number, y: number, angle: number) => void): RodArt["bobber"] => (c, bob, t, dip) => {
  const k = (t * 0.7) % 1;
  c.save();
  c.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`;
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(bob.x, bob.y + 2, 8 + k * 14 + dip * 10, 3 + k * 5 + dip * 4, 0, 0, TAU);
  c.stroke();
  // 물 위로 나온 만큼만
  c.beginPath();
  c.rect(bob.x - 12, bob.y - 20, 24, 23);
  c.clip();
  draw(c, bob.x, bob.y + Math.sin(t * 3) * 1.5 + dip * 7, Math.sin(t * 2.2) * 0.1);
  c.restore();
};

// ---------- 1: 지팡이 낚싯대 ----------
const WOOD = "#8a5a3c";
/** 수정 (지팡이 머리 · 찌) */
function crystal(c: Ctx, x: number, y: number, s: number, angle: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(s, s);
  fill(c, "M0 -7 L4.2 -1.6 L0 7 L-4.2 -1.6Z", GLOW);
  fill(c, "M0 -7 L0 7 L-4.2 -1.6Z", "#c5aeff");
  fill(c, "M0 -7 L4.2 -1.6 L0 -0.4 L-4.2 -1.6Z", "#efe7ff");
  c.restore();
}
/** 게임 낚싯대와 같은 자세·길이. 끝이 말린 나무 지팡이 안에 수정이 떠 있고 빛가루가 떨어진다 */
function drawMageRod(c: Ctx, handX: number, handY: number, bob: Vec | null, side: 1 | -1, t: number) {
  const tipX = handX + 9 * side;
  const tipY = handY - 24;
  c.save();
  c.lineCap = "round";
  c.strokeStyle = "rgba(255,255,255,0.9)";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(tipX, tipY);
  if (bob) c.quadraticCurveTo((tipX + bob.x) / 2, Math.min(tipY, bob.y) - 18, bob.x, bob.y - 7);
  else c.lineTo(tipX, tipY + 9);
  c.stroke();
  if (!bob) crystal(c, tipX, tipY + 14, 0.75, Math.sin(t * 2) * 0.15);
  // 지팡이: 손잡이에서 끝까지, 끝은 둥글게 말린다
  const p = (k: number): [number, number] => [handX - 1.5 * side + (tipX - handX + 1.5 * side) * k, handY + 5 + (tipY - handY - 5) * k];
  const headX = tipX + 2 * side;
  c.strokeStyle = WOOD;
  c.lineWidth = 3.4;
  c.beginPath();
  c.moveTo(...p(0));
  c.lineTo(tipX, tipY);
  c.stroke();
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(headX, tipY - 5.6, 6, side > 0 ? 2 : Math.PI - 2, side > 0 ? 6.6 : Math.PI - 6.6, side < 0);
  c.stroke();
  c.strokeStyle = GOLD;
  c.lineWidth = 4;
  for (const k of [0.44, 0.86]) {
    c.beginPath();
    c.moveTo(...p(k));
    c.lineTo(...p(k + 0.05));
    c.stroke();
  }
  const y = tipY - 5.8 + Math.sin(t * 2.6) * 0.8;
  oval(c, headX, y, 5.4, 5.4, `rgba(190,164,255,${0.4 + Math.sin(t * 3.4) * 0.15})`);
  crystal(c, headX, y, 0.52, 0);
  for (let i = 0; i < 5; i++) {
    const k = (t * 0.6 + i / 5) % 1;
    c.globalAlpha = 1 - k;
    twinkle(c, headX + Math.sin(i * 2.4 + t) * (4 + k * 6), y + k * 24, 3 * (1 - k * 0.5), i % 2 ? "#ffffff" : GLOW);
  }
  c.restore();
}

// ---------- 2: 지팡이 사탕 낚싯대 ----------
/** 리본을 단 금방울 찌 */
function bell(c: Ctx, x: number, y: number, s: number, angle: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(s, s);
  oval(c, 0, 5.4, 1.7, 1.7, "#7a5226");
  fill(c, "M0 -6 Q4.6 -5.4 4.6 0 Q4.8 2.8 6.6 4.8 H-6.6 Q-4.8 2.8 -4.6 0 Q-4.6 -5.4 0 -6Z", BELL);
  fill(c, "M1.8 -5.6 Q4.6 -4.4 4.6 0 Q4.8 2.8 6.6 4.8 H3 Q2.4 0 1.8 -5.6Z", BELL_DARK);
  line(c, "M-2.4 -2.4 Q-2.8 0 -3 1.6", "#fff3c4", 1.2);
  c.translate(0, -6);
  bow(c, 0.72, RED, RED_DARK, 0);
  c.restore();
}
/** 사탕에 감긴 전구 자리 */
const CANE_BULBS = [[2.8, -3.4], [0.6, -8], [5, -9.8], [2.8, -14.4], [7.2, -16]];
/** 게임 낚싯대와 같은 자세·길이. 갈고리 모양 사탕에 감긴 전구가 차례로 켜지고 작은 눈이 떨어진다 */
function drawCaneRod(c: Ctx, handX: number, handY: number, bob: Vec | null, side: 1 | -1, t: number) {
  const tipX = handX + 9 * side;
  const tipY = handY - 24;
  c.save();
  c.lineCap = "round";
  c.strokeStyle = "rgba(255,255,255,0.9)";
  c.lineWidth = 1.5;
  // 줄은 갈고리 끝에서
  const lineX = tipX + 8.4 * side;
  c.beginPath();
  c.moveTo(lineX, tipY + 0.6);
  if (bob) c.quadraticCurveTo((lineX + bob.x) / 2, Math.min(tipY, bob.y) - 18, bob.x, bob.y - 7);
  else c.lineTo(lineX, tipY + 8);
  c.stroke();
  if (!bob) bell(c, lineX, tipY + 14, 0.75, Math.sin(t * 2) * 0.16);
  c.save();
  c.translate(handX, handY);
  c.scale(side, 1);
  drawBaked(c, "rod-cane", { x: -6, y: -32, w: 28, h: 42 }, (b) => {
    cane(b, "M-1.6 5.4 L8 -22.6 Q10.4 -29.4 15 -27.4 Q18.6 -25.6 17.2 -22.4", 3.5, 3);
    // 감긴 전구 줄
    line(b, "M-0.8 -2.4 Q3.6 -2.6 2.2 -5.4 M1 -8.6 Q5.6 -8.8 4.4 -11.6 M3.2 -14.8 Q7.8 -15 6.6 -17.8", GREEN, 1);
  });
  CANE_BULBS.forEach(([x, y], i) => bulb(c, x, y, 1.45, i, t));
  c.translate(8.4, -23.4);
  bow(c, 0.75, LEAF, GREEN, Math.sin(t * 3.4) * 0.2);
  c.restore();
  for (let i = 0; i < 6; i++) {
    const k = (t * 0.4 + i / 6) % 1;
    c.globalAlpha = Math.min(1, (1 - k) * 1.6);
    snow(c, tipX + side * 4 + Math.sin(i * 2.4 + t) * (4 + k * 6), tipY + k * 26, 0.9 + (i % 3) * 0.25);
  }
  c.restore();
}

const ROD_ART: readonly RodArt[] = [
  { hold: drawSpaceRod, bobber: floatBobber((c, x, y, angle) => rocket(c, x, y, 1, angle)) },
  { hold: drawMageRod, bobber: floatBobber((c, x, y, angle) => crystal(c, x, y - 1, 1.1, angle)) },
  { hold: drawCaneRod, bobber: floatBobber((c, x, y, angle) => bell(c, x, y - 1.6, 1, angle)) },
];

/** 손에 든 낚싯대 (skin: ROD_ART 번호, 없으면 처음 낚싯대) */
export function drawRodOf(c: Ctx, skin: number, handX: number, handY: number, bob: Vec | null, side: 1 | -1, t: number) {
  const art = ROD_ART[skin];
  if (art) art.hold(c, handX, handY, bob, side, t);
  else drawRod(c, handX, handY, bob, side);
}
/** 물에 뜬 찌 */
export function drawBobberOf(c: Ctx, skin: number, bob: Vec, t: number, dip: number) {
  const art = ROD_ART[skin];
  if (art) art.bobber(c, bob, t, dip);
  else drawBobber(c, bob, t, dip);
}
/** 목록 그림 */
export const rodIcon = (skin: number, size: number) => thingCanvas(size, 45, (c) => drawRodOf(c, skin, 4.5, 15.5, null, -1, 0.4));
