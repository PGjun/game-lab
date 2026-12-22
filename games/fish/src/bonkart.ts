import { BLOB_R } from "@party/art";
import type { IconNode } from "lucide";
import { drawBaked } from "./bake";
import type { KidLook } from "./kid";
import type { Vec } from "./types";

/**
 * 뿅망치 그림·자세 (규칙은 bonk.ts, 그리기는 chardraw.ts · 별은 sprites.ts 의 drawTalk). 게임 도구와 같은 그림체: 외곽선 없이 어두운 바탕 + 밝은 면 두 겹, 자루는 낚싯대·잠자리채 굵기.
 * 잠자리채처럼 쥔 손은 가만히 두고 손을 축으로 망치만 휘두른다. 보는 쪽으로 돌지 않고, 때릴 사람이 있는 옆(왼손·오른손)만 고른다.
 */

/** 휘두르는 시간 · 맞는 순간 · 맞은 사람 반응 시간 (초) */
export const BONK_TIME = 0.46;
export const BONK_HIT = 0.2;
export const HIT_TIME = 0.55;

/** 든 각도 · 내려친 각도 (0 곧게 위, 때리는 쪽이 +) */
const UP = -0.25;
const DOWN = 0.8;
/** 쥔 손 (몸 가운데에서) */
const HAND = { dx: 15, dy: -14 };
const HANDLE = 28;
/** 접힌 정도를 나눠 굽는 단계 · 망치가 들어갈 네모 (손이 0, 0) */
const FOLDS = 3;
const HAMMER_BOX = { x: -17, y: -HANDLE - 12, w: 34, h: HANDLE + 20 };

const RED = "#f57f8a";
const RED_DARK = "#d95c6b";
const YELLOW = "#ffd75a";
const YELLOW_DARK = "#e0ac36";
const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

/** 버튼 아이콘 (루시드와 같은 24 네모 선 그림): 기울인 주름 망치 */
export const TOY_HAMMER: IconNode = [
  ["path", { d: "M11.2 12.8 3 21" }],
  ["path", { d: "M11.5 1.9 22.1 12.5 16.5 18.1 5.9 7.5z" }],
  ["path", { d: "m9.2 10.8 5.6-5.6" }],
  ["path", { d: "m13.2 14.8 5.6-5.6" }],
];

/** 휘두르는 각도: 살짝 들었다가 뿅, 잠깐 멈췄다가 조금 든다 */
function angleAt(e: number): number {
  if (e < 0.11) return UP * ease(e / 0.11);
  if (e < BONK_HIT) return UP + (DOWN - UP) * ((e - 0.11) / (BONK_HIT - 0.11)) ** 2;
  return DOWN - 0.6 * ease((e - BONK_HIT - 0.06) / 0.16);
}

/**
 * 망치 (손이 축, a 각도, f 때리는 쪽, squeeze 머리가 눌린 정도 0~1): 노란 몸통·꼭지·자루에 양끝은 빨간 주름통.
 * 납작한 두 겹 색으로만 (반짝임 없음), 맞으면 주름이 접힌다. 접힌 정도마다 한 장씩 구워 돌려 붙인다
 */
function drawHammer(ctx: CanvasRenderingContext2D, hand: Vec, a: number, f: 1 | -1, squeeze: number): void {
  const fold = Math.round(squeeze * FOLDS);
  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.scale(f, 1);
  ctx.rotate(a);
  drawBaked(ctx, `bonk.${fold}`, HAMMER_BOX, (c) => paintHammer(c, fold / FOLDS));
  ctx.restore();
}

/** 망치 한 장 (손이 0, 0, 곧게 위) */
function paintHammer(ctx: CanvasRenderingContext2D, squeeze: number): void {
  const box = (x: number, y: number, w: number, h: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  // 자루
  box(-2.5, -HANDLE, 5, HANDLE + 6, 2.5, YELLOW_DARK);
  box(-2.5, -HANDLE, 3.4, HANDLE + 5.4, 1.7, YELLOW);
  ctx.translate(0, -HANDLE);
  // 꼭지 · 몸통
  box(-2.5, -10, 5, 6, 2, YELLOW_DARK);
  box(-2.5, -10, 3.4, 6, 1.7, YELLOW);
  box(-6, -7, 12, 14, 2, YELLOW_DARK);
  box(-6, -7, 12, 10, 2, YELLOW);
  // 양끝 주름통: 마디 셋씩, 바탕은 붙고 밝은 면은 사이가 떠서 주름으로 보인다
  const pitch = 3.6 - 1.4 * squeeze;
  for (const k of [-1, 1]) {
    for (let n = 0; n < 3; n++) {
      const x = k * (6.2 + n * pitch);
      box(x - 2.3, -9.5, 4.6, 19, 2.2, RED_DARK);
    }
    for (let n = 0; n < 3; n++) {
      const x = k * (6.2 + n * pitch);
      box(x - 1.4, -9.3, 2.8, 14, 1.4, RED);
    }
  }
}

/** 때리는 사람의 손·눈 (e 휘두르기 시작하고 지난 초, dir 맞는 사람 쪽) */
export function bonkPose(ctx: CanvasRenderingContext2D, pos: Vec, e: number, dir: Vec): Pick<KidLook, "look" | "heldItem"> {
  const f = dir.x < 0 ? -1 : 1;
  const squeeze = e < BONK_HIT ? 0 : Math.max(0, 1 - (e - BONK_HIT) / 0.12);
  return {
    look: dir,
    heldItem: {
      oneHand: true, left: f < 0, spread: HAND.dx, handY: pos.y + HAND.dy,
      draw: (_b, x, y) => drawHammer(ctx, { x, y }, angleAt(e), f, squeeze),
    },
  };
}

/** 맞은 사람 찌그러짐: 발을 바닥에 둔 채 납작해졌다 통 튀어 돌아온다. 든 것은 그대로 (낚싯줄이 휘지 않게) */
export function squashed(ctx: CanvasRenderingContext2D, pos: Vec, age: number, look: KidLook, paint: (o: KidLook) => Vec): Vec {
  const k = Math.exp(-age * 9) * Math.cos(age * 22);
  const sx = 1 + 0.16 * k, sy = 1 - 0.26 * k;
  const foot = pos.y + BLOB_R;
  const held = look.heldItem;
  const m = ctx.getTransform();
  look = { ...look, shadowScale: Math.hypot(m.a, m.b) };
  ctx.save();
  ctx.translate(pos.x, foot);
  ctx.scale(sx, sy);
  ctx.translate(-pos.x, -foot);
  const head = paint(held ? { ...look, heldItem: { ...held, draw: (b, x, y) => {
    ctx.save();
    ctx.translate(pos.x, foot);
    ctx.scale(1 / sx, 1 / sy);
    ctx.translate(-pos.x, -foot);
    held.draw(b, pos.x + (x - pos.x) * sx, foot + (y - foot) * sy);
    ctx.restore();
  } } } : look);
  ctx.restore();
  return head;
}

const STAR = new Path2D("M0 -10 L2.9 -4 L9.5 -3.1 L4.8 1.5 L5.9 8.1 L0 5 L-5.9 8.1 L-4.8 1.5 L-9.5 -3.1 L-2.9 -4 Z");
/** 맞은 자리에서 튀는 별: [가로, 세로, 크기, 도는 정도] */
const STARS = [[-20, -10, 0.62, -1], [-7, -21, 0.8, 0.6], [9, -20, 0.6, -0.6], [21, -8, 0.7, 1]] as const;

/** 머리 위로 튀는 별 (head 머리 가운데, hat 머리 장식이 있으면 조금 위) */
export function drawStars(ctx: CanvasRenderingContext2D, head: Vec, hat: boolean, age: number): void {
  const at = { x: head.x, y: head.y - (hat ? 24 : 16) };
  const k = age / HIT_TIME;
  if (k >= 1) return;
  const out = 1 - (1 - k) ** 3;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1 - k) * 2.5);
  STARS.forEach(([dx, dy, size, turn], i) => {
    const s = size * Math.min(1, age / 0.08);
    ctx.save();
    ctx.translate(at.x + dx * (0.35 + 0.85 * out), at.y + dy * (0.35 + 0.85 * out));
    ctx.rotate(turn * out);
    ctx.scale(s, s);
    ctx.fillStyle = i % 2 ? "#fff5d8" : YELLOW;
    ctx.fill(STAR);
    ctx.restore();
  });
  ctx.restore();
}
