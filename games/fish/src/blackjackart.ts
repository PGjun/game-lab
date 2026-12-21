import { drawBaked } from "./bake";
import { drawFish } from "./fishart";
import { C, FONT } from "./slotart";
import { rankOf, RANK_LABEL, suitOf, type Card } from "./blackjack";

/**
 * 블랙잭 그림. 빙고 슬롯과 같은 게임 색(크림 종이·나무·살구·민트)과 두툼한 테두리·아래 턱 그림자.
 * 탁자 몸통은 한 번 굽고, 카드는 종류·크기마다 한 번 구워 붙인다.
 */
const TAU = Math.PI * 2;

const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};

// ---------- 탁자 자리 ----------

export const TABLE = { w: 372, h: 300 };
export const CARD = { w: 60, h: 84 };
/** 손패 가운데 x · 카드 윗변 y */
export const HAND_X = 196;
export const DEALER_Y = 28;
export const PLAYER_Y = 176;
/** 합 표시 자리 (왼쪽 칸) */
export const BADGE_X = 46;
/** 결과 글자 · 받은 돈 쪽지 */
export const STAMP_Y = 144;
export const PAYOUT_Y = 276;
/** 카드가 나오는 상자 (오른쪽 위) */
export const SHOE = { x: 328, y: 30 };
/** 손패가 쓸 수 있는 폭 */
const HAND_W = 230;
/** 카드끼리 겹치는 간격 (카드가 많으면 더 좁힌다) */
const STEP = 40;
/** 두 명이 앉으면 내 손패가 왼쪽으로 비키는 만큼 */
export const DUO_DX = -36;
/** 옆자리 (두 명일 때 남의 손패): 작은 카드 · 손패 가운데 x · 카드 윗변 · 합·이름표 배율 · 쓸 수 있는 폭 */
export const SIDE = { card: { w: 34, h: 48 }, x: 302, top: 188, k: 0.75, w: 92 };

/** n장 손패에서 i번째 카드 왼쪽 위 (dx: 손패를 옆으로) */
export function cardSpot(i: number, n: number, top: number, dx = 0): { x: number; y: number } {
  const step = n <= 1 ? 0 : Math.min(STEP, (HAND_W - CARD.w) / (n - 1));
  const width = CARD.w + step * (n - 1);
  return { x: HAND_X + dx - width / 2 + step * i, y: top };
}
/** 옆자리 n장 손패에서 i번째 카드 왼쪽 위 */
export function sideSpot(i: number, n: number): { x: number; y: number } {
  const w = SIDE.card.w;
  const step = n <= 1 ? 0 : Math.min(w * 0.52, (SIDE.w - w) / (n - 1));
  return { x: SIDE.x - (w + step * (n - 1)) / 2 + step * i, y: SIDE.top };
}

/** 안 움직이는 탁자 (한 번 구워 붙인다) */
export function drawTableBody(ctx: CanvasRenderingContext2D): void {
  const L = 8, W = TABLE.w - 16;
  // 몸: 크림 종이 · 테두리 · 아래 턱
  rr(ctx, L, 10, W, TABLE.h - 14, 30, C.creamDark);
  rr(ctx, L, 4, W, TABLE.h - 14, 30, C.line);
  rr(ctx, L + 5, 9, W - 10, TABLE.h - 24, 26, C.cream);
  // 민트 천: 움푹하게 (위 턱이 진하다)
  const fx = L + 12, fy = 16, fw = W - 24, fh = TABLE.h - 38;
  rr(ctx, fx, fy, fw, fh, 22, C.mintDark);
  rr(ctx, fx, fy + 4, fw, fh - 4, 22, C.mint);
  // 가운데 흰 줄 (딜러 · 나 사이), 끝은 둥글게
  ctx.strokeStyle = "rgba(255,255,255,.55)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.setLineDash([2, 9]);
  ctx.beginPath();
  ctx.moveTo(fx + 26, STAMP_Y);
  ctx.lineTo(fx + fw - 26, STAMP_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  // 왼쪽 합 칸 자리: 옅은 동그라미
  for (const y of [DEALER_Y + CARD.h / 2, PLAYER_Y + CARD.h / 2]) {
    ctx.fillStyle = "rgba(255,255,255,.22)";
    ctx.beginPath(); ctx.arc(BADGE_X, y, 25, 0, TAU); ctx.fill();
  }
  // 카드 상자: 나무 틀 + 엎은 카드 몇 장
  rr(ctx, SHOE.x - 6, SHOE.y - 4, CARD.w * 0.6 + 12, CARD.h * 0.6 + 16, 10, C.woodDark);
  rr(ctx, SHOE.x - 6, SHOE.y - 7, CARD.w * 0.6 + 12, CARD.h * 0.6 + 14, 10, C.wood);
  for (let k = 2; k >= 0; k--) drawCardBackRaw(ctx, SHOE.x, SHOE.y - 2 - k * 2, CARD.w * 0.6, CARD.h * 0.6);
}

// ---------- 카드 ----------

const RED = "#e8577a";
const suitColor = (s: number) => (s === 1 || s === 2 ? RED : C.text);

/** 무늬 (가운데 x,y, 크기 s) */
export function drawSuit(ctx: CanvasRenderingContext2D, suit: number, x: number, y: number, s: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 100, s / 100);
  ctx.fillStyle = suitColor(suit);
  ctx.beginPath();
  if (suit === 1) {
    // 하트
    ctx.moveTo(0, 42);
    ctx.bezierCurveTo(-30, 18, -50, 2, -50, -18);
    ctx.bezierCurveTo(-50, -40, -22, -50, 0, -26);
    ctx.bezierCurveTo(22, -50, 50, -40, 50, -18);
    ctx.bezierCurveTo(50, 2, 30, 18, 0, 42);
  } else if (suit === 2) {
    // 다이아: 볼록한 마름모
    ctx.moveTo(0, -48);
    ctx.quadraticCurveTo(16, -18, 38, 0);
    ctx.quadraticCurveTo(16, 18, 0, 48);
    ctx.quadraticCurveTo(-16, 18, -38, 0);
    ctx.quadraticCurveTo(-16, -18, 0, -48);
  } else if (suit === 0) {
    // 스페이드: 거꾸로 하트 + 꼬리
    ctx.moveTo(0, -46);
    ctx.bezierCurveTo(-30, -20, -48, -6, -48, 12);
    ctx.bezierCurveTo(-48, 32, -20, 38, -4, 20);
    ctx.lineTo(-14, 46);
    ctx.lineTo(14, 46);
    ctx.lineTo(4, 20);
    ctx.bezierCurveTo(20, 38, 48, 32, 48, 12);
    ctx.bezierCurveTo(48, -6, 30, -20, 0, -46);
  } else {
    // 클럽: 동그라미 셋 + 꼬리
    ctx.arc(0, -20, 20, 0, TAU);
    ctx.moveTo(-6, 12); ctx.arc(-22, 12, 20, 0, TAU);
    ctx.moveTo(42, 12); ctx.arc(22, 12, 20, 0, TAU);
    ctx.moveTo(-5, 8); ctx.lineTo(-14, 46); ctx.lineTo(14, 46); ctx.lineTo(5, 8);
  }
  ctx.fill();
  ctx.restore();
}

/** 카드 앞면 (왼쪽 위 x,y, 크기 w×h): 흰 종이 · 테두리 · 아래 턱, 왼쪽 위 큰 숫자 + 작은 무늬, 오른쪽 아래 큰 무늬 */
export function drawCardFaceRaw(ctx: CanvasRenderingContext2D, card: Card, x: number, y: number, w: number, h: number): void {
  const k = w / CARD.w;
  const suit = suitOf(card), label = RANK_LABEL[rankOf(card)];
  rr(ctx, x, y + 3 * k, w, h - 3 * k, 9 * k, C.line);
  rr(ctx, x, y, w, h - 3 * k, 9 * k, C.line);
  rr(ctx, x + 2 * k, y + 2 * k, w - 4 * k, h - 7 * k, 7.5 * k, "#fffdf6");
  ctx.fillStyle = suitColor(suit);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${(label === "10" ? 22 : 27) * k}px ${FONT}`;
  ctx.fillText(label, x + 17 * k, y + 19 * k);
  drawSuit(ctx, suit, x + 17 * k, y + 42 * k, 15 * k);
  drawSuit(ctx, suit, x + 40 * k, y + 59 * k, 30 * k);
}

/** 카드 뒷면: 살구 종이에 크림 줄무늬, 가운데 동그라미 안 도미 */
export function drawCardBackRaw(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const k = w / CARD.w;
  rr(ctx, x, y + 3 * k, w, h - 3 * k, 9 * k, C.apricotDark);
  rr(ctx, x, y, w, h - 3 * k, 9 * k, "#ffffff");
  rr(ctx, x + 3.5 * k, y + 3.5 * k, w - 7 * k, h - 10 * k, 6.5 * k, C.apricot);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 3.5 * k, y + 3.5 * k, w - 7 * k, h - 10 * k, 6.5 * k);
  ctx.clip();
  ctx.strokeStyle = "rgba(255,248,230,.45)";
  ctx.lineWidth = 4 * k;
  for (let d = -h; d < w + h; d += 12 * k) {
    ctx.beginPath(); ctx.moveTo(x + d, y); ctx.lineTo(x + d - h, y + h); ctx.stroke();
  }
  ctx.restore();
  const cx = x + w / 2, cy = y + (h - 3 * k) / 2;
  ctx.fillStyle = C.cream;
  ctx.beginPath(); ctx.arc(cx, cy, 15 * k, 0, TAU); ctx.fill();
  drawFish(ctx, 16, cx, cy, 24 * k, 0, false, 0);
}

const baked = new Map<string, HTMLCanvasElement>();
/** 구운 카드 (기기 px 폭): card -1 은 뒷면 */
export function cardImage(card: Card, px: number): HTMLCanvasElement {
  const key = `${card}:${px}`;
  let c = baked.get(key);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = px;
  c.height = Math.round((px * CARD.h) / CARD.w);
  const ctx = c.getContext("2d")!;
  if (card < 0) drawCardBackRaw(ctx, 0, 0, c.width, c.height);
  else drawCardFaceRaw(ctx, card, 0, 0, c.width, c.height);
  baked.set(key, c);
  return c;
}

/** 작은 카드 캔버스 (규칙 화면용) */
export function cardCanvas(card: Card, width: number): HTMLCanvasElement {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const c = document.createElement("canvas");
  c.width = Math.round(width * dpr);
  c.height = Math.round((width * dpr * CARD.h) / CARD.w);
  c.style.width = `${width}px`;
  c.style.height = `${(width * CARD.h) / CARD.w}px`;
  c.getContext("2d")!.drawImage(cardImage(card, c.width), 0, 0);
  return c;
}

// ---------- 합 표시 ----------

export type BadgeLook = "plain" | "best" | "bust";
/** 손패 합 (가운데 x,y): 크림 동그라미 · 21이면 금빛 · 넘으면 분홍 */
export function drawBadge(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, look: BadgeLook): void {
  const [face, lip, ink] = look === "bust" ? [C.pink, C.pinkDark, "#ffffff"] : look === "best" ? ["#ffd84a", "#c98a1c", C.text] : [C.cream, C.line, C.text];
  ctx.fillStyle = lip;
  ctx.beginPath(); ctx.arc(x, y + 3, 20, 0, TAU); ctx.fill();
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(x, y, 20, 0, TAU); ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${text.length > 2 ? 17 : 22}px ${FONT}`;
  ctx.fillText(text, x, y + 1);
}


/** 탁자 가운데 안내 글자 (가운데 x,y): 크림 알약 */
export function drawHint(ctx: CanvasRenderingContext2D, text: string, x: number, y: number): void {
  ctx.font = `24px ${FONT}`;
  const w = ctx.measureText(text).width + 40;
  rr(ctx, x - w / 2, y - 19, w, 38, 19, C.line);
  rr(ctx, x - w / 2 + 3, y - 16, w - 6, 32, 16, C.cream);
  ctx.fillStyle = C.text;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 1);
}

/** 옆자리 이름표 (가운데 x,y): 크림 알약, 길면 … */
export function drawNameTag(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max = 110): void {
  ctx.font = `15px ${FONT}`;
  const w = Math.min(max, ctx.measureText(text).width + 22);
  rr(ctx, x - w / 2, y - 11, w, 25, 12.5, C.line);
  rr(ctx, x - w / 2, y - 13, w, 25, 12.5, C.cream);
  ctx.fillStyle = C.text;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let t = text;
  while (ctx.measureText(t).width > w - 18 && t.length > 1) t = t.slice(0, -1);
  ctx.fillText(t === text ? t : t + "…", x, y);
}

// ---------- 광장에 놓인 탁자 ----------

/** 광장 탁자 크기 (마을 px): 폭 · 깊이 · 앞판 높이. 딜러는 평평한 뒤쪽에, 손님은 둥근 앞쪽에 선다 */
export const WORLD_TABLE = { w: 86, d: 34, h: 13 };
/** 광장 탁자에 올릴 카드 (앞면이 안 보이면 -1): 딜러 · 손님 · 옆자리 손님 */
export type WorldHands = { dealer: Card[]; player: Card[]; side: Card[] };

/** 안 움직이는 탁자 몸 (앞 가장자리 가운데 x,y) */
function worldTableBody(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const { w, d, h } = WORLD_TABLE;
  const back = y - d;
  const half = (cx: number, cy: number, rx: number, ry: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
  };
  // 바닥 그림자
  ctx.fillStyle = "rgba(0,0,0,.18)";
  ctx.beginPath(); ctx.ellipse(x, y + h - 2, w / 2 + 2, 7, 0, 0, TAU); ctx.fill();
  // 앞판 (진한 나무, 아래 턱)
  half(x, back + h, w / 2, d, C.woodDark);
  ctx.fillRect(x - w / 2, back, w, h);
  // 윗면 나무 테두리 · 민트 천
  half(x, back, w / 2, d, C.wood);
  ctx.fillStyle = C.wood;
  ctx.fillRect(x - w / 2, back - 4, w, 4);
  half(x, back, w / 2 - 5, d - 5, C.mintDark);
  half(x, back + 1.5, w / 2 - 5, d - 6.5, C.mint);
  // 천 위 흰 점선 반달 (손님 카드 자리)
  ctx.strokeStyle = "rgba(255,255,255,.6)";
  ctx.lineWidth = 1.2;
  ctx.setLineDash([1.5, 3]);
  ctx.beginPath(); ctx.ellipse(x, back, w / 2 - 15, d - 14, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  ctx.setLineDash([]);
  // 뒤쪽: 동전 받침 (가운데) · 카드 상자 (오른쪽)
  rr(ctx, x - 13, back - 3, 26, 7, 2.5, C.woodDark);
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = ["#ffd25a", C.pink, C.sky, "#ffd25a"][k];
    ctx.beginPath(); ctx.ellipse(x - 9 + k * 6, back + 0.5, 2.4, 1.6, 0, 0, TAU); ctx.fill();
  }
  rr(ctx, x + w / 2 - 20, back - 4, 13, 10, 2.5, C.woodDark);
  rr(ctx, x + w / 2 - 19, back - 6, 11, 9, 2, C.apricot);
  rr(ctx, x + w / 2 - 17.5, back - 4.5, 8, 6, 1.5, "#ffffff");
}

/** 광장 탁자 (앞 가장자리 가운데 x,y): 몸은 구워 두고, 내가 하는 판의 카드만 작게 올린다 (dealer·player: 놓인 카드, -1 엎음) */
export function drawWorldTable(ctx: CanvasRenderingContext2D, x: number, y: number, hands: WorldHands | null): void {
  const { w, d, h } = WORLD_TABLE;
  drawBaked(ctx, "bj-table", { x: x - w / 2 - 6, y: y - d - 10, w: w + 12, h: d + h + 18 }, (c) => worldTableBody(c, x, y));
  if (!hands) return;
  const cw = 8, ch = 11.2;
  const m = ctx.getTransform();
  const px = Math.max(16, Math.round(cw * Math.hypot(m.a, m.b) * 2));
  const row = (cards: Card[], cx: number, cy: number) => {
    const step = 5.5;
    const left = cx - (cw + step * (cards.length - 1)) / 2;
    cards.forEach((card, i) => ctx.drawImage(cardImage(card, px), left + step * i, cy, cw, ch));
  };
  row(hands.dealer, x, y - d + 6);
  // 두 명이면 손님 손패를 양옆으로
  const two = hands.side.length > 0;
  row(hands.player, two ? x - 20 : x, y - 14);
  if (two) row(hands.side, x + 20, y - 14);
}
