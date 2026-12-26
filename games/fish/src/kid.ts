import { BLOB_R, PLAYER_COLORS } from "@party/art";
import { hatArt, outfitArt } from "./costumeart";
import { floatOf, type FloatArt, type Floater } from "./floating";
import { drawHat } from "./hats";
import { drawFace, drawHead } from "./kidface";
import { drawBeard } from "./kidbeard";
import { hairBack, hairFront } from "./kidhair";
import type { Vec } from "./types";

/**
 * 마을 캐릭터 (꼬마): 플레이어 색 머리카락(kidhair.ts) + 옷 + 얼굴(kidface.ts).
 * 발은 공 캐릭터 바닥(pos.y + BLOB_R)에 닿고, 머리 가운데는 pos 보다 HEAD_DY 위.
 * 미니게임은 공 캐릭터 그대로 (@party/art 의 drawBlob)
 */
export const HEAD_DY = -18;
/** 머리카락을 덮는 옷 (고양이 후드) */
const HOOD = 5;
/** 발목까지 퍼지는 노란 우비 */
const RAINCOAT = 6;

const TAU = Math.PI * 2;
const SKIN = "#ffe2cc";
const PANTS = "#8a6a52";
/** 꼬마 색: 몸(윗옷) · 머리카락 (말풍선 테두리에도 쓴다) */
export const kidColors = (color: number): [string, string] => PLAYER_COLORS[color % PLAYER_COLORS.length];

const C = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, f: string) => {
  ctx.fillStyle = f;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};
const E = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, f: string, a = 0) => {
  ctx.fillStyle = f;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, a, 0, TAU);
  ctx.fill();
};

/** 별 (별 파자마 무늬) */
const star = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, f: string) => {
  ctx.fillStyle = f;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.fill();
};

/** 머리 가운데 (말풍선·든 것·모자 자리) */
export const headOf = (p: Vec): Vec => ({ x: p.x, y: p.y + HEAD_DY });

/** 옷마다 색: 윗옷 · 소매 · 바지(다리) */
function outfitColors(outfit: number, body: string): { top: string; sleeve: string; legs: string } {
  switch (outfit) {
    case 0: return { top: "#fffaf2", sleeve: "#fffaf2", legs: "#6b8fb8" };
    case 1: return { top: "#fffaf2", sleeve: "#fffaf2", legs: "#5c8fd0" };
    case 2: return { top: "#ff9fbd", sleeve: "#ff9fbd", legs: SKIN };
    case 3: return { top: "#f2e6c8", sleeve: "#f2e6c8", legs: PANTS };
    case 4: return { top: "#4f7fc8", sleeve: "#4f7fc8", legs: SKIN };
    case 5: return { top: "#ffb870", sleeve: "#ffb870", legs: PANTS };
    case 6: return { top: "#ffd84d", sleeve: "#ffd84d", legs: "#4f86c6" };
    case 7: return { top: "#a9cdf2", sleeve: "#a9cdf2", legs: "#a9cdf2" };
    default: return { top: body, sleeve: body, legs: PANTS };
  }
}

/** 쪼그려 앉을 때 몸이 내려가는 만큼 (crouch 1 일 때) */
const CROUCH_DROP = 8;
/** 의자에 앉은 정도 (0~1) · 다리를 살짝 트는 쪽 (-1 왼쪽, 1 오른쪽) */
export type Sit = { k: number; side: -1 | 1 };
/** 앉은 다리 끝이 옆으로 가는 만큼 */
const SIT_LEAN = 5;

/** 몸 (다리 · 윗옷 · 팔). t: 시각 (움직이는 옷 그림), b: 걸을 때 들썩(앉으면 내려감은 음수), step·stride: 걸음, c: 쪼그려 앉은 정도 (0~1, 무릎이 양옆으로 굽는다) */
function body(ctx: CanvasRenderingContext2D, x: number, gy: number, b: number, step: number, stride: number, outfit: number, col: [string, string], draft: OutfitArt | undefined, c: number, t: number, sit: Sit | undefined) {
  const { top, legs } = draft ?? outfitColors(outfit, col[0]);
  const a = Math.sin(step) * 3.5 * stride * (1 - c);
  const hip = gy - 8 + CROUCH_DROP * c;
  const knee = 4 + 4 * c;
  ctx.strokeStyle = legs;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (sit) {
    // 앉은 다리: 짧게 쭉 펴고, 불 쪽으로 살짝만 튼다
    for (const s of [-1, 1]) {
      ctx.moveTo(x + s * 4, hip);
      ctx.lineTo(x + s * 4 + SIT_LEAN * sit.side * sit.k, gy - 1);
    }
  } else {
    ctx.moveTo(x - 4, hip);
    if (c > 0) ctx.lineTo(x - knee, gy - 5 - 2 * c);
    ctx.lineTo(x - 4 + a * 0.3, gy - 1 - Math.max(0, a) * 0.5);
    ctx.moveTo(x + 4, hip);
    if (c > 0) ctx.lineTo(x + knee, gy - 5 - 2 * c);
    ctx.lineTo(x + 4 - a * 0.3, gy - 1 - Math.max(0, -a) * 0.5);
  }
  ctx.stroke();
  const ty = gy - 21 - b;
  ctx.fillStyle = top;
  ctx.beginPath();
  if (draft ? draft.flare : outfit === 2 || outfit === 4 || outfit === RAINCOAT) {
    // 원피스 · 유카타 · 우비: 아래로 퍼지는 옷
    const hem = outfit === 4 || outfit === RAINCOAT || draft?.flare === "long" ? gy - 4 : gy - 6;
    ctx.moveTo(x - 8, ty);
    ctx.lineTo(x + 8, ty);
    ctx.lineTo(x + 11, hem);
    ctx.quadraticCurveTo(x, hem + 2, x - 11, hem);
    ctx.closePath();
  } else ctx.roundRect(x - 9, ty, 18, 15, 6);
  ctx.fill();
  if (draft) draft.deco?.(ctx, x, ty, col, t);
  else if (outfit === -1 || outfit === 2) {
    ctx.fillStyle = "#fffaf2";
    ctx.beginPath();
    ctx.moveTo(x - 4, ty);
    ctx.lineTo(x, ty + 4);
    ctx.lineTo(x + 4, ty);
    ctx.fill();
  } else if (outfit === 0) {
    ctx.fillStyle = col[0];
    ctx.fillRect(x - 9, ty + 5, 18, 3);
    ctx.fillRect(x - 9, ty + 10, 18, 3);
  } else if (outfit === 1) {
    ctx.fillStyle = "#5c8fd0";
    ctx.beginPath();
    ctx.roundRect(x - 8, ty + 6, 16, 9, 3);
    ctx.fill();
    ctx.fillRect(x - 6, ty, 2.5, 7);
    ctx.fillRect(x + 3.5, ty, 2.5, 7);
    C(ctx, x - 4.8, ty + 7, 1.3, "#ffd84d");
    C(ctx, x + 4.8, ty + 7, 1.3, "#ffd84d");
  } else if (outfit === 3) {
    ctx.fillStyle = "#6f9a52";
    ctx.beginPath();
    ctx.roundRect(x - 9, ty, 7, 15, [6, 2, 2, 6]);
    ctx.roundRect(x + 2, ty, 7, 15, [2, 6, 6, 2]);
    ctx.fill();
    ctx.fillStyle = "#5a8040";
    ctx.fillRect(x - 8, ty + 8, 5, 4);
    ctx.fillRect(x + 3, ty + 8, 5, 4);
  } else if (outfit === 4) {
    ctx.strokeStyle = "#fffaf2";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 5, ty);
    ctx.lineTo(x + 2, ty + 8);
    ctx.moveTo(x + 5, ty);
    ctx.lineTo(x - 1, ty + 6);
    ctx.stroke();
    ctx.fillStyle = "#ff8fa3";
    ctx.fillRect(x - 9.5, ty + 8, 19, 4);
    for (const [dx, dy] of [[-6, 15], [5, 17], [-2, 20]]) C(ctx, x + dx, ty + dy, 1.2, "rgba(255,255,255,0.55)");
  } else if (outfit === HOOD) {
    E(ctx, x, ty + 8, 4, 3, "#fffaf2");
  } else if (outfit === RAINCOAT) {
    for (const dy of [4, 9, 14]) C(ctx, x, ty + dy, 1.2, "#c99a2e");
    ctx.fillStyle = "#f2c230";
    ctx.fillRect(x - 6, ty + 10, 4, 3);
  } else if (outfit === 7) {
    star(ctx, x - 4, ty + 5, 2.4, "#ffe36b");
    star(ctx, x + 4, ty + 10, 2.4, "#ffe36b");
    C(ctx, x + 4, ty + 3, 0.9, "#ffffff");
  }
}

function arms(ctx: CanvasRenderingContext2D, x: number, ty: number, o: KidLook, sleeve: string, bob: number) {
  const swing = Math.sin(o.step) * 4 * o.stride;
  const grip = o.heldItem;
  const spread = grip?.spread ?? 11;
  const y = grip ? grip.handY - bob : ty + 11;
  // 드는 손 (기본 오른손, left 면 왼손) · 빈 손
  const s = grip?.left ? -1 : 1;
  const freeX = x - s * (grip?.oneHand ? 11 : spread);
  const freeY = grip && !grip.oneHand ? y : ty + 11 + swing;
  // 앉아서 줍기: 오른손을 발 앞 바닥으로
  const r = grip ? 0 : (o.reach ?? 0);
  const holdX = x + s * (spread + r * 2);
  const holdY = (grip ? y : y - swing) + r * (ty + 19 + bob - y);
  ctx.strokeStyle = sleeve;
  ctx.lineCap = "round";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(x - s * 7, ty + 3);
  ctx.lineTo(freeX, freeY - 1);
  ctx.moveTo(x + s * 7, ty + 3);
  ctx.lineTo(holdX, holdY - 1);
  ctx.stroke();
  grip?.draw(bob, holdX, holdY);
  C(ctx, freeX, freeY, 2.6, SKIN);
  C(ctx, holdX, holdY, 2.6, SKIN);
}

/** 고양이 후드 (머리카락 대신): 뒤 후드 + 귀 */
function hood(ctx: CanvasRenderingContext2D, x: number, hy: number) {
  const c = "#ffb870";
  for (const s of [-1, 1]) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x + s * 15, hy - 6);
    ctx.lineTo(x + s * 12, hy - 22);
    ctx.lineTo(x + s * 3, hy - 14);
    ctx.fill();
    ctx.fillStyle = "#ffc4dc";
    ctx.beginPath();
    ctx.moveTo(x + s * 12.5, hy - 9);
    ctx.lineTo(x + s * 11.5, hy - 18);
    ctx.lineTo(x + s * 6, hy - 13);
    ctx.fill();
  }
  C(ctx, x, hy, 17, c);
}

export const usesOneHand = (centimeters: number): boolean => centimeters <= 100;

/** 게임과 시안에서 공용으로 쓰는 옷 그림. ty는 윗옷 위쪽, t는 시각 (초, 꼬물거림·불빛처럼 움직이는 것만 쓴다). */
export type OutfitArt = {
  top: string;
  sleeve: string;
  legs: string;
  /** 아래로 퍼지는 옷 (short 원피스 길이, long 발목까지) */
  flare?: "short" | "long";
  hood?: (ctx: CanvasRenderingContext2D, x: number, hy: number, t: number) => void;
  deco?: (ctx: CanvasRenderingContext2D, x: number, ty: number, col: [string, string], t: number) => void;
  /** 발밑(0, 0) 둘레에 도는 것 (마법진). 몸 뒤쪽(front false)을 먼저, 몸을 그린 다음 앞쪽 */
  around?: (ctx: CanvasRenderingContext2D, t: number, front: boolean) => void;
  /** 적으면 둥둥 떠다니는 옷 (floating.ts) */
  float?: FloatArt;
};

export type KidLook = {
  /** 시안 비교용. 지정하면 기존 방식의 그림자를 그린다. */
  faceShadowAlpha?: number;
  softShadowAlpha?: number;
  bodyShadowAlpha?: number;
  faceSkin?: string;
  /** 옷 시안 (있으면 outfit 대신) */
  draft?: OutfitArt;
  look: Vec;
  heldItem?: { spread: number; handY: number; oneHand?: boolean; left?: boolean; draw: (bob: number, handX: number, handY: number) => void };
  hair: number;
  /** 눈 · 볼 · 얼굴형 (kidface.ts) */
  eye: number;
  blush: number;
  shape: number;
  /** -1 = 기본 옷 */
  outfit: number;
  /** 머리 장식 (-1 없음) */
  hat: number;
  /** 걸음 위상 · 걷는 정도 (0 서 있음 ~ 1) */
  step: number;
  stride: number;
  /** 쪼그려 앉은 정도 (0 서 있음 ~ 1), 바닥으로 뻗은 손 (0~1, 앉아서 줍기) */
  crouch?: number;
  reach?: number;
  /** 의자에 앉은 정도 (0~1) · 다리를 살짝 트는 쪽 (-1 왼쪽, 1 오른쪽) */
  sit?: Sit;
  /** 뜨는 효과 · 땅에 닿는 도구: 떠다니는지만 본다 (floating.ts) */
  fx?: Floater["fx"];
  tool?: Floater["tool"];
  /** 몸을 찌그러뜨려 그릴 때 (뿅망치에 맞음) 찌그러지기 전 화면 배율: 서 있을 때 구운 그림자를 그대로 눌러 쓴다 (프레임마다 새로 굽지 않게) */
  shadowScale?: number;
};

export const BODY_SHADOW_ALPHA = 0.10;
/** 발밑 그림자 */
const GROUND_SHADOW = "rgba(0,0,0,0.22)";
/** 몸 그림자 흐림 (마을 px), 흐림이 번질 여백 (그림 네모 112 둘레) */
const SHADOW_BLUR = 2.4;
const SHADOW_PAD = 6;
const SHADOW_BOX = 112 + SHADOW_PAD * 2;
/** 흐린 그림자라 화면의 반 해상도로 구워 늘려 붙여도 같아 보인다 */
const SHADOW_RES = 0.5;
/** 구운 그림자를 이만큼까지 두고, 오래 안 쓴 것부터 버린다 */
const SHADOW_KEEP = 96;
/** 걸음 위상을 한 바퀴에 이만큼으로 나눠 굽는다 (팔다리 차이 0.5px 안: 흐린 그림자라 안 보인다) */
const STEP_BINS = 24;
/** 시간 따라 반짝이는 머리 장식 (왕관): 그림자도 시간 따라 굽는다 */
const CROWN = 4;
let silhouette: CanvasRenderingContext2D | undefined;
/** 모습마다 구운 그림자 (넣은 순서 = 최근에 쓴 순서) */
const shadows = new Map<string, HTMLCanvasElement>();
/** 시안 옷처럼 모습을 글자로 못 나타내는 것: 굽기를 한 판에 매번 */
let shadowScratch: HTMLCanvasElement | undefined;
const skipItem = () => {};
const snap = (v: number, s: number) => Math.round(v / s) * s;

/** 그림자 한 장 굽기: 몸을 판에 그리고 흐린 그림자만 out 에 남긴다 (res: 마을 1px 당 픽셀) */
function bakeShadow(out: HTMLCanvasElement, color: number, t: number, pose: KidLook, alpha: number, res: number): HTMLCanvasElement {
  const layer = (silhouette ??= document.createElement("canvas").getContext("2d")!);
  const size = Math.ceil(112 * res);
  if (layer.canvas.width !== size || layer.canvas.height !== size) layer.canvas.width = layer.canvas.height = size;
  layer.setTransform(res, 0, 0, res, 0, 0);
  layer.clearRect(0, 0, 113, 113);
  drawFigure(layer, { x: 56, y: 80 }, color, t, pose);
  const box = Math.ceil(SHADOW_BOX * res);
  if (out.width !== box || out.height !== box) out.width = out.height = box;
  const c = out.getContext("2d")!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, box, box);
  // 원본은 판 왼쪽 밖에 두고 그림자만 판 안에 남긴다
  const off = box + size;
  c.shadowOffsetX = off;
  c.shadowColor = `rgba(128, 69, 44, ${alpha})`;
  c.shadowBlur = SHADOW_BLUR * res;
  c.drawImage(layer.canvas, SHADOW_PAD * res - off, SHADOW_PAD * res);
  c.shadowColor = "transparent";
  return out;
}

/** 발밑과 손에 든 물건을 제외한 전신을 한 번에 흐린 그림자. 모습마다 한 번 구워 두고 붙인다 (매 프레임 그려 흐리면 폰에서 무겁다) */
function bodyShadow(ctx: CanvasRenderingContext2D, p: Vec, color: number, t: number, o: KidLook, alpha: number) {
  const m = ctx.getTransform();
  const res = snap((o.shadowScale ?? Math.hypot(m.a, m.b)) * SHADOW_RES, 0.25);
  if (!res) return;
  // 굽는 모습은 잘게 나눈 값으로 (같은 칸이면 같은 그림자): 걸음·고개·앉음·손 높이
  const step = snap(((o.step % TAU) + TAU) % TAU, TAU / STEP_BINS);
  const h = o.heldItem;
  // 손 높이(handY)는 마을 좌표라서, 몸을 (56, 80)으로 옮겨 그리는 판에서는 손도 같이 옮긴다
  const held = h && { ...h, spread: Math.round(h.spread), handY: Math.round(h.handY - p.y) + 80, draw: skipItem };
  const pose: KidLook = {
    ...o,
    look: { x: snap(o.look.x, 0.25), y: snap(o.look.y, 0.25) },
    step,
    stride: snap(o.stride, 0.25),
    crouch: snap(o.crouch ?? 0, 0.125),
    reach: snap(o.reach ?? 0, 0.125),
    sit: o.sit && { k: snap(o.sit.k, 0.25), side: o.sit.side },
    heldItem: held,
  };
  const tq = o.hat === CROWN ? snap(t, 1 / 8) : 0;
  const key = o.draft || o.faceSkin || o.softShadowAlpha || o.faceShadowAlpha ? null : [
    res, color, alpha, o.hair, o.eye, o.blush, o.shape, o.outfit, o.hat, tq,
    pose.look.x, pose.look.y, step, pose.stride, pose.crouch, pose.reach, pose.sit ? pose.sit.k * pose.sit.side : 0,
    held ? `${held.spread}/${held.handY}/${held.oneHand ? 1 : 0}/${held.left ? 1 : 0}` : "",
  ].join();
  let img = key === null ? undefined : shadows.get(key);
  if (img && key !== null) {
    shadows.delete(key);
    shadows.set(key, img);
  } else if (key === null) {
    img = bakeShadow((shadowScratch ??= document.createElement("canvas")), color, tq, pose, alpha, res);
  } else {
    // 가득 차면 가장 오래 안 쓴 판을 다시 쓴다
    let reuse: HTMLCanvasElement | undefined;
    if (shadows.size >= SHADOW_KEEP) {
      const [old, cv] = shadows.entries().next().value!;
      shadows.delete(old);
      reuse = cv;
    }
    img = bakeShadow(reuse ?? document.createElement("canvas"), color, tq, pose, alpha, res);
    shadows.set(key, img);
  }
  ctx.drawImage(img, p.x - 56 - SHADOW_PAD, p.y - 80 - SHADOW_PAD, SHADOW_BOX, SHADOW_BOX);
}

/** 꼬마 하나 그리기 (p: 공 캐릭터 가운데와 같은 자리, color: PLAYER_COLORS 번호). 머리 가운데를 돌려준다 */
export function drawKid(ctx: CanvasRenderingContext2D, p: Vec, color: number, t: number, o: KidLook): Vec {
  around(ctx, p, t, o, false);
  const head = drawStanding(ctx, p, color, t, o);
  around(ctx, p, t, o, true);
  return head;
}
/** 옷이 발밑 둘레에 그리는 것 (땅에 붙어 있어 몸이 떠도 그대로). 의자에 앉으면 앉은 만큼 옅어진다 */
function around(ctx: CanvasRenderingContext2D, p: Vec, t: number, o: KidLook, front: boolean) {
  const draw = (o.draft ?? outfitArt[o.outfit])?.around;
  const k = 1 - (o.sit?.k ?? 0);
  if (!draw || k <= 0) return;
  ctx.save();
  ctx.translate(p.x, p.y + BLOB_R);
  ctx.globalAlpha *= k;
  draw(ctx, t, front);
  ctx.restore();
}
function drawStanding(ctx: CanvasRenderingContext2D, p: Vec, color: number, t: number, o: KidLook): Vec {
  const alpha = o.bodyShadowAlpha ?? BODY_SHADOW_ALPHA;
  const gy = p.y + BLOB_R;
  const f = floatOf(o, t);
  if (f) {
    // 떠다닌다: 그림자는 땅에 작게, 몸은 발밑을 축으로 기울고 발은 천천히 젓는다
    E(ctx, p.x, gy + 1, 14 - f.lift * 0.35, 3.5 - f.lift * 0.08, GROUND_SHADOW);
    ctx.save();
    ctx.translate(p.x, gy - f.lift);
    ctx.rotate(f.tilt);
    ctx.translate(-p.x, -gy);
    const pose = { ...o, step: o.step / 3, stride: o.stride * 0.25 };
    if (alpha > 0) bodyShadow(ctx, p, color, t, pose, alpha);
    const up = gy - drawFigure(ctx, p, color, t, pose).y;
    ctx.restore();
    return { x: p.x + Math.sin(f.tilt) * up, y: gy - f.lift - Math.cos(f.tilt) * up };
  }
  if (alpha > 0) bodyShadow(ctx, p, color, t, o, alpha);
  if (!o.sit) E(ctx, p.x, gy + 1, 14, 3.5, GROUND_SHADOW);
  return drawFigure(ctx, p, color, t, o);
}

function drawFigure(ctx: CanvasRenderingContext2D, p: Vec, color: number, t: number, o: KidLook): Vec {
  const col = kidColors(color);
  const x = p.x;
  const gy = p.y + BLOB_R;
  const c = o.crouch ?? 0;
  const b = Math.abs(Math.sin(o.step)) * 1.5 * o.stride - CROUCH_DROP * c;
  const hy = gy - 34 - b;
  const hat = hatArt[o.hat];
  const outfit = o.draft ?? outfitArt[o.outfit];
  // 머리를 다 덮는 모자가 옷의 후드보다 위
  const drawHood = hat?.hood ?? (o.outfit === HOOD ? hood : outfit?.hood);
  if (!drawHood) {
    ctx.save();
    if (o.softShadowAlpha) {
      // shadowBlur는 캔버스 변환을 따르지 않아 화면 배율을 직접 반영한다.
      const { a, b } = ctx.getTransform();
      ctx.shadowColor = `rgba(128, 69, 44, ${o.softShadowAlpha})`;
      ctx.shadowBlur = 2.4 * Math.hypot(a, b);
      drawHead(ctx, x, hy, o.shape, SKIN);
    } else if (o.faceShadowAlpha) {
      ctx.translate(x, hy + 1);
      ctx.scale(15.5 / 15, 1);
      ctx.globalAlpha *= o.faceShadowAlpha;
      drawHead(ctx, 0, 0, o.shape, "#9b6545");
    }
    ctx.restore();
    hairBack(ctx, x, hy, o.hair, col[1]);
  }
  body(ctx, x, gy, b, o.step, o.stride, o.outfit, col, outfit, c, t, o.sit);
  const sleeve = (outfit ?? outfitColors(o.outfit, col[0])).sleeve;
  if (!o.heldItem) arms(ctx, x, gy - 21 - b, o, sleeve, b);
  const head = { x, y: hy };
  if (drawHood) {
    drawHood(ctx, x, hy, t);
    E(ctx, x, hy + 2, 13, 12, SKIN);
  } else {
    drawHead(ctx, x, hy, o.shape, o.faceSkin ?? SKIN);
    hairFront(ctx, x, hy, o.hair, col[1]);
  }
  drawBeard(ctx, x, hy, o.blush, col[1], !!drawHood);
  drawFace(ctx, x, hy + 2, o.look, o.eye, o.blush);
  if (hat) {
    ctx.save();
    hat.draw?.(ctx, x, hy, t);
    ctx.restore();
  } else if (o.hat >= 0) drawHat(ctx, head, o.hat, t);
  if (o.heldItem) arms(ctx, x, gy - 21 - b, o, sleeve, b);
  return head;
}

/** 그림에 필요한 모습 (걸음·보는 쪽 빼고) */
export type KidLookPick = Pick<KidLook, "hair" | "eye" | "blush" | "shape" | "outfit" | "hat" | "draft">;

/** 옷가게 미리보기 그림: 네모 size, 배율 s, 머리 가운데 높이 headY (아래는 잘린다) */
export function kidCanvas(color: number, o: KidLookPick, size: number, s: number, headY: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = c.height = size * dpr;
  c.style.width = c.style.height = `${size}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  ctx.translate(size / 2, headY - HEAD_DY * s);
  ctx.scale(s, s);
  // 작은 칸에서는 발밑 둘레(마법진)가 네모로 잘려 뺀다
  drawStanding(ctx, { x: 0, y: 0 }, color, 0, { ...o, look: { x: 0, y: 0.3 }, step: 0, stride: 0 });
  return c;
}

/** 머리까지 덮는 옷인가 (후드) */
export const hoodedClothes = (o: Pick<KidLookPick, "outfit" | "draft">): boolean =>
  !!(o.draft ?? outfitArt[o.outfit])?.hood || (!o.draft && o.outfit === HOOD);
/** 볼 없음 (kidface.ts) */
const NO_BLUSH = 1;
/** 옷 목록 그림: 목 아래를 크게 (턱에 걸치는 볼은 뺀다). 머리까지 옷인 것(후드)은 귀가 보이게 온몸 */
export function clothesCanvas(color: number, o: KidLookPick, size: number): HTMLCanvasElement {
  const c = hoodedClothes(o) ? kidCanvas(color, { ...o, hat: -1 }, size, size / 63, size * 0.41) : kidCanvas(color, { ...o, hat: -1, blush: NO_BLUSH }, size, size / 33, size * -0.24);
  c.className = "clothes-pic";
  return c;
}
