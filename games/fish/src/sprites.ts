import { iconImage } from "@party/ui";
import { Coins } from "lucide";
import { drawStars } from "./bonkart";
import { bugLen, drawBug } from "./bugart";
import { itemName } from "./catalog";
import { drawDig } from "./digart";
import { isDirty } from "./digs";
import { drawFind } from "./findart";
import { itemPrice } from "./economy";
import { drawFish } from "./fishart";
import { drawEmote } from "./emote";
import { headOf, kidColors, usesOneHand, type KidLook } from "./kid";
import { shadowLen, type Catch, type Shadow, type Vec } from "./types";

const TAU = Math.PI * 2;


/** 물속 물고기 그림자 (헤엄치는 쪽을 본다) */
export function drawShadow(ctx: CanvasRenderingContext2D, f: Shadow, t: number): void {
  const len = shadowLen(f.size);
  // 문 물고기도 찌 쪽을 본다 (입 끝이 찌에 닿는다)
  const a = Math.atan2(f.ty - f.y, f.tx - f.x);
  const wag = Math.sin(t * (f.biting ? 18 : 6) + f.n);
  const tail = wag * 0.09;
  ctx.save();
  ctx.globalAlpha = f.alpha;
  ctx.translate(f.x, f.y);
  ctx.rotate(a + wag * 0.08);
  ctx.scale(len, len);
  ctx.fillStyle = "rgba(30,60,90,0.43)";
  ctx.beginPath();
  ctx.moveTo(-0.38, -0.04);
  ctx.quadraticCurveTo(-0.21, -0.16, -0.09, -0.16);
  ctx.quadraticCurveTo(-0.04, -0.24, 0.045, -0.22);
  ctx.quadraticCurveTo(0.13, -0.21, 0.16, -0.15);
  ctx.bezierCurveTo(0.32, -0.13, 0.45, -0.08, 0.5, 0);
  ctx.bezierCurveTo(0.46, 0.09, 0.28, 0.15, 0.16, 0.15);
  ctx.quadraticCurveTo(0.06, 0.21, -0.03, 0.19);
  ctx.lineTo(-0.005, 0.15);
  ctx.quadraticCurveTo(-0.22, 0.14, -0.38, 0.05);
  ctx.quadraticCurveTo(-0.53, 0.06 + tail, -0.65, 0.16 + tail);
  ctx.quadraticCurveTo(-0.67, 0.09 + tail, -0.58, tail);
  ctx.quadraticCurveTo(-0.67, -0.09 + tail, -0.65, -0.16 + tail);
  ctx.quadraticCurveTo(-0.52, -0.06 + tail, -0.38, -0.04);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * 손을 지나가는 낚싯대와 끝에서 찌까지 이어지는 줄 (side: 대 끝이 기우는 쪽, 왼손이면 -1).
 * bob 이 null 이면 던지기 전: 대 끝에 찌가 매달려 있다
 */
export function drawRod(ctx: CanvasRenderingContext2D, handX: number, handY: number, bob: Vec | null, side: 1 | -1 = 1): void {
  const tipX = handX + 9 * side;
  const tipY = handY - 24;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  if (bob) ctx.quadraticCurveTo((tipX + bob.x) / 2, Math.min(tipY, bob.y) - 18, bob.x, bob.y);
  else ctx.lineTo(tipX, tipY + 12);
  ctx.stroke();
  if (!bob) {
    // 매달린 작은 찌 (빨강·하양)
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(tipX, tipY + 15, 3.5, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = "#e85d6a";
    ctx.beginPath();
    ctx.arc(tipX, tipY + 15, 3.5, Math.PI, TAU);
    ctx.fill();
  }
  // 낚싯대
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(handX - 1.5 * side, handY + 4);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.restore();
}

/** 던지기 게이지: 머리 위 (내 표시 자리) 반원 테두리를 왼쪽부터 채운다. 멀수록 초록 → 노랑 → 주황 */
export function drawCastGauge(ctx: CanvasRenderingContext2D, head: Vec, power: number, hat: boolean): void {
  const x = head.x;
  const y = head.y - (hat ? 44 : 30);
  const r = 16;
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(92,63,36,0.85)";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI, TAU);
  ctx.stroke();
  ctx.strokeStyle = "#fff8e6";
  ctx.lineWidth = 6;
  ctx.stroke();
  if (power > 0.005) {
    ctx.strokeStyle = `hsl(${110 - 85 * power} 80% 58%)`;
    ctx.beginPath();
    ctx.arc(x, y, r, Math.PI, Math.PI * (1 + power));
    ctx.stroke();
  }
  ctx.restore();
}

/** 게이지만큼 던지면 찌가 떨어질 곳 (물 위 점선 고리) */
export function drawCastMark(ctx: CanvasRenderingContext2D, at: Vec, t: number): void {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.lineDashOffset = -t * 12;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y + 2, 10, 4.5, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/** 찌와 물결. dip: 찌가 잠긴 정도 (0~1) */
export function drawBobber(ctx: CanvasRenderingContext2D, bob: Vec, t: number, dip: number): void {
  // 물결
  const k = (t * 0.7) % 1;
  ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(bob.x, bob.y + 2, 8 + k * 14 + dip * 10, 3 + k * 5 + dip * 4, 0, 0, TAU);
  ctx.stroke();
  // 찌 (빨강·하양), 잠기면 아래로 작게
  const y = bob.y + Math.sin(t * 3) * 1.5 + dip * 4;
  const r = 6 * (1 - dip * 0.55);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(bob.x, y, r, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = "#e85d6a";
  ctx.beginPath();
  ctx.arc(bob.x, y, r, Math.PI, TAU);
  ctx.fill();
}

/** 머리 위 짧은 말 (who: 자리 번호, t: 남은 초, dots: 말 대신 점 세 개 = 말하려는 중이고 지난 초 typing.ts) */
export type Bubble = { who: number; text: string; t: number; dots?: number };
/** 말풍선 붙일 사람: 자리 번호, 서 있는 곳, 색, 머리 장식, 감정, 뿅망치에 맞은 지 지난 초, 떠다니는 높이 (floating.ts 의 floatTop) */
export type Talker = { seat: number; pos: Vec; color: number; hat: number; emote: { e: number; age: number; left: number } | null; hit?: number; lift?: number };
/** 머리 자리 (떠다니는 옷이면 그만큼 위) */
const topOf = (c: Talker): Vec => ({ x: c.pos.x, y: headOf(c.pos).y - (c.lift ?? 0) });

/** 사람들 머리 위 말풍선과 감정, 뿅망치에 맞은 별 (섬과 선실이 같이 쓴다. 감정은 말풍선이 있으면 그 위로) */
export function drawTalk(ctx: CanvasRenderingContext2D, people: readonly Talker[], bubbles: readonly Bubble[], font: string): void {
  for (const c of people) {
    if (c.hit !== undefined) drawStars(ctx, topOf(c), c.hat >= 0, c.hit);
    if (c.emote) drawEmote(ctx, topOf(c), c.emote.e, c.emote.age, c.emote.left, bubbles.some((b) => b.who === c.seat) ? 34 : 0);
  }
  for (const b of bubbles) {
    const c = people.find((c) => c.seat === b.who);
    if (c) drawBubble(ctx, topOf(c), b.text, kidColors(c.color)[1], font, Math.min(1, b.t * 2), b.dots);
  }
}

/** 이름표: 흰 테두리 + 갈색 글자 (사람 닉네임·칭호·펫 이름 같이 씀) */
export function drawNameTag(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, font: string, alpha = 1, size = 12, color = "#5a4636"): void {
  if (alpha <= 0 || !text) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** 이름 위 칭호 줄: 글자 크기 · 색 · 이름 밑줄에서 올라가는 높이 */
const TITLE_SIZE = 11;
const TITLE_COLOR = "#c26a33";
const TITLE_UP = 14;

/** 머리 위 무엇이 있는지: 모자, 말풍선, 감정, 떠다니는 높이 */
export type Above = { hat: boolean; bubble: boolean; emote: boolean; lift?: number };

/** 사람 이름표 글자 밑줄 높이: 머리 위 (모자면 더 위). 말풍선·감정이 있으면 그 위로 (펫 이름이 하트 위로 올라가듯) */
export function nameY(pos: Vec, a: Above): number {
  const head = headOf(pos).y - (a.lift ?? 0);
  let y = head - (a.hat ? 40 : 28);
  // drawBubble 은 머리 62 위에서, drawEmote 는 머리 64 위 가운데 반지름 19 (말풍선이 있으면 34 더 위)
  if (a.bubble) y = Math.min(y, head - 66);
  if (a.emote) y = Math.min(y, head - 87 - (a.bubble ? 34 : 0));
  return y;
}

/** 보일 이름 하나: 자리, 닉네임, 단 칭호 (없으면 ""), 보이는 정도 (0~1, nametags.ts) */
export type NameTag = { seat: number; text: string; title?: string; a: number };

/** 곁에 온 사람들 머리 위 닉네임, 칭호는 그 위에 작게 (섬·선실 같이 씀) */
export function drawNames(ctx: CanvasRenderingContext2D, people: readonly Talker[], bubbles: readonly Bubble[], tags: readonly NameTag[], font: string): void {
  for (const n of tags) {
    const c = people.find((c) => c.seat === n.seat);
    if (!c) continue;
    const y = nameY(c.pos, { hat: c.hat >= 0, bubble: bubbles.some((b) => b.who === c.seat), emote: !!c.emote, lift: c.lift });
    drawNameTag(ctx, n.text, c.pos.x, y, font, n.a);
    if (n.title) drawNameTag(ctx, n.title, c.pos.x, y - TITLE_UP, font, n.a, TITLE_SIZE, TITLE_COLOR);
  }
}

/** 말하려는 중 점 세 개: 사이 · 통통 튀는 높이 · 한 바퀴 (초) */
const DOT_GAP = 9;
const DOT_HOP = 4;
const DOT_TIME = 1.2;

/** 머리 위 말풍선 (dots 가 있으면 말 대신 점 세 개) */
export function drawBubble(ctx: CanvasRenderingContext2D, p: Vec, text: string, color: string, font: string, alpha: number, dots?: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `16px ${font}`;
  const w = dots === undefined ? ctx.measureText(text).width + 20 : 42;
  const x = p.x - w / 2;
  const y = p.y - 62;
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 26, 13);
  ctx.moveTo(p.x - 6, y + 26);
  ctx.lineTo(p.x, y + 33);
  ctx.lineTo(p.x + 6, y + 26);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#5c3f24";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (dots === undefined) ctx.fillText(text, p.x, y + 14);
  else {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      // 왼쪽 점부터 차례로 한 번씩 튄다
      const hop = Math.max(0, Math.sin((dots / DOT_TIME) * TAU - i * 0.9)) * DOT_HOP;
      const dx = p.x + (i - 1) * DOT_GAP, dy = y + 14.5 - hop;
      ctx.moveTo(dx + 2.6, dy);
      ctx.arc(dx, dy, 2.6, 0, TAU);
    }
    ctx.fill();
  }
  ctx.restore();
}

/** 손에 든 포획물과 남은 연출 시간 (초). */
export type Held = Catch & { duration: number; left: number; lengthText: string; priceText: string; name: string };

export function holdItem(c: Catch, duration: number): Held {
  // 파낸 것은 길이 없이 값만 (감정 전 유물은 "?")
  const priceText = c.dig && isDirty(c) ? "?" : String(itemPrice(c));
  return { ...c, duration, left: duration, lengthText: c.dig ? "" : `${c.size} cm`, priceText, name: itemName(c) };
}

let coinIcon: HTMLImageElement | undefined;

function drawHeldStats(ctx: CanvasRenderingContext2D, x: number, y: number, c: Held, font: string) {
  ctx.font = `14px ${font}`;
  const lengthWidth = c.lengthText ? ctx.measureText(c.lengthText).width + 12 : 0;
  const priceWidth = ctx.measureText(c.priceText).width;
  const iconSize = 14;
  const left = x - (lengthWidth + iconSize + 4 + priceWidth) / 2;
  const coinX = left + lengthWidth;
  const priceX = coinX + iconSize + 4;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#fff8e6";
  ctx.fillStyle = "#443024";
  ctx.strokeText(c.lengthText, left, y);
  ctx.fillText(c.lengthText, left, y);
  ctx.strokeText(c.priceText, priceX, y);
  ctx.fillText(c.priceText, priceX, y);
  coinIcon ??= iconImage(Coins, "#443024");
  if (coinIcon.naturalWidth) ctx.drawImage(coinIcon, coinX, y - iconSize / 2, iconSize, iconSize);

  ctx.textAlign = "center";
  ctx.strokeText(c.name, x, y - 16);
  ctx.fillText(c.name, x, y - 16);
}

/** 120cm까지는 기존 크기, 그 위로는 제곱근에 비례해 1000cm에서 약 225까지 커진다. */
function heldFishLength(cm: number): number {
  if (cm <= 120) return Math.min(78, 11 + cm * 0.56);
  return 78 * Math.sqrt(Math.min(cm, 1000) / 120);
}

/** 기존 캐릭터 손과 포획물을 함께 올리고 내린다. */
export function heldPose(ctx: CanvasRenderingContext2D, p: Vec, c: Held, font: string, reducedMotion: boolean): NonNullable<KidLook["heldItem"]> {
  const small = c.find || c.dig;
  const length = small ? 26 : c.bug ? Math.min(54, Math.max(25, bugLen(c.sp, c.size))) : heldFishLength(c.size);
  const rise = reducedMotion ? 1 : Math.max(0, Math.min(1, (c.duration - c.left) / 0.32, c.left / 0.24));
  const oneHand = usesOneHand(c.size);
  const handY = 6 - (oneHand ? 12 : 17) * rise;
  const gripSpread = oneHand ? 15 : Math.min(15, length * 0.24);
  const spread = 11 + rise * (gripSpread - 11);
  const x = p.x + (oneHand ? spread : 0);
  const itemY = p.y + handY - length * (small ? 0.32 : c.bug ? 0.28 : 0.13);
  return {
    oneHand, handY: p.y + handY, spread,
    draw: (bob) => {
      const y = itemY - bob;
      ctx.save();
      if (c.dig) drawDig(ctx, c, x, y, length, performance.now() / 1000);
      else if (c.find) drawFind(ctx, c.sp, x, y, length);
      else if (c.bug) drawBug(ctx, c.sp, x, y, length, -Math.PI / 2, 0);
      else drawFish(ctx, c.sp, x, y, length, c.v, c.shine);
      drawHeldStats(ctx, x, y - length * (small || c.bug ? 0.52 : 0.26) - 9, c, font);
      ctx.restore();
    },
  };
}

/** 잠자리채 휘두르기 (k: 0 → 1). 쥔 손(hand)을 축으로 보는 쪽으로 옆에서 앞으로 쓱 */
export function drawNet(ctx: CanvasRenderingContext2D, hand: Vec, dir: Vec, k: number): void {
  const a = Math.atan2(dir.y, dir.x) + (0.5 - Math.min(1, k)) * 2.2;
  const hx = hand.x + Math.cos(a) * 30;
  const hy = hand.y + Math.sin(a) * 30;
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hand.x - Math.cos(a) * 3, hand.y - Math.sin(a) * 3);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  // 그물 (테두리 + 비치는 망)
  const cx = hand.x + Math.cos(a) * 42;
  const cy = hand.y + Math.sin(a) * 42;
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.strokeStyle = "#f2f2f2";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 13, 10, a, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
