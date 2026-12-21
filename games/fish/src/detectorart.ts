import type { Vec } from "./types";

/**
 * 금속탐지기 · 삽 · 판 구멍 · 예고 반짝임 그림 (금속탐지기 시안에서 옮김). 게임 도구와 같은 하찮은 그림체:
 * 외곽선 없이 어두운 바탕 + 밝은 윗면 두 겹, 삽 자루는 낚싯대·잠자리채와 같은 갈색 3px, 탐지기는 같은 굵기의 무채색.
 * 파낸 물건 그림은 digart.ts.
 */

const TAU = Math.PI * 2;
const STICK = "#8f5f35";
/** 탐지기는 무채색: 막대 · 코일·상자 어두운 쪽 · 밝은 쪽 */
const GRAY = "#8c8c8c";
const GRAY_DARK = "#666666";
const GRAY_LIGHT = "#b8b8b8";

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, angle = 0): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
  ctx.fill();
}

function line(ctx: CanvasRenderingContext2D, a: Vec, b: Vec, color: string, w: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

/** 신호 세기에 따른 불빛 색 (약함 연두 → 노랑 → 셈 주황) */
export function signalColor(s: number): string {
  return s > 0.75 ? "#ff8a5c" : s > 0.45 ? "#ffd75a" : "#9be07a";
}

/** 손 자리를 축으로 좌우를 뒤집어 그린다 (f: 1 오른손 · -1 왼손, 배처럼). 그리는 쪽은 손이 x 0 인 좌표를 받는다 */
function mirrored(ctx: CanvasRenderingContext2D, handX: number, f: 1 | -1, drawIt: (dx: (x: number) => number) => void): void {
  ctx.save();
  ctx.translate(handX, 0);
  ctx.scale(f, 1);
  drawIt((x) => (x - handX) * f);
  ctx.restore();
}

/** 탐지기 막대 끝 두 점 (손 축 좌표): 손 조금 위 · 코일 */
function detectorEnds(hand: Vec, coil: Vec, dx: (x: number) => number): [Vec, Vec] {
  return [{ x: -2, y: hand.y - 5 }, { x: dx(coil.x) - 1, y: coil.y - 2 }];
}

/**
 * 탐지기: 낚싯대처럼 한 손에 쥔 회색 막대 + 발 옆 바닥의 납작한 회색 원. 손보다 먼저 그린다.
 * f: 쥔 손 (1 오른손 · -1 왼손)
 */
export function drawDetector(ctx: CanvasRenderingContext2D, hand: Vec, coil: Vec, f: 1 | -1): void {
  mirrored(ctx, hand.x, f, (dx) => {
    const [top, end] = detectorEnds(hand, coil, dx);
    line(ctx, top, end, GRAY, 3);
    oval(ctx, end.x + 1, coil.y, 8, 3.4, GRAY_DARK);
    oval(ctx, end.x + 0.5, coil.y - 1, 6.5, 2.2, GRAY_LIGHT);
  });
}

/** 탐지기 막대 가운데 작은 상자(불빛). 손 위에 오게 사람을 그린 뒤 그린다. light: 방금 삐 울렸으면 true */
export function drawDetectorBox(ctx: CanvasRenderingContext2D, hand: Vec, coil: Vec, light: boolean, lightColor: string, f: 1 | -1): void {
  mirrored(ctx, hand.x, f, (dx) => {
    const [top, end] = detectorEnds(hand, coil, dx);
    const mx = (top.x + end.x) / 2, my = (top.y + end.y) / 2;
    ctx.fillStyle = GRAY_DARK;
    ctx.beginPath();
    ctx.roundRect(mx - 3.5, my - 2.75, 7, 5.5, 1.8);
    ctx.fill();
    oval(ctx, mx, my, 1.6, 1.6, light ? lightColor : GRAY_LIGHT);
  });
}

/** 삽: 곧은 갈색 자루 + 납작한 은빛 날이 한 줄로. 날 끝이 spot, 자루는 손을 지나 조금 위까지, dip 만큼 땅에 박힌다 (0~1), f: 쥔 손 */
export function drawShovel(ctx: CanvasRenderingContext2D, hand: Vec, spot: Vec, dip: number, f: 1 | -1): void {
  mirrored(ctx, hand.x, f, (dx) => {
    const tip = { x: dx(spot.x), y: spot.y + dip * 3 };
    const len = Math.hypot(tip.x, tip.y - hand.y);
    // 날 끝에서 손 쪽이 위가 되게 돌린다
    ctx.translate(tip.x, tip.y);
    ctx.rotate(Math.atan2(-tip.x, tip.y - hand.y));
    line(ctx, { x: 0, y: -8 }, { x: 0, y: -len - 6 }, STICK, 3);
    // 땅에 박힌 만큼 날 아래를 가린다
    ctx.beginPath();
    ctx.rect(-8, -40, 16, 40 - dip * 3);
    ctx.clip();
    ctx.fillStyle = "#9aa6b0";
    ctx.beginPath();
    ctx.moveTo(-5, -9);
    ctx.lineTo(5, -9);
    ctx.quadraticCurveTo(5, -1, 0, 0);
    ctx.quadraticCurveTo(-5, -1, -5, -9);
    ctx.fill();
    ctx.fillStyle = "#d3dbe1";
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.lineTo(2, -9);
    ctx.quadraticCurveTo(1, -3, -1, -2);
    ctx.quadraticCurveTo(-4, -4, -4, -9);
    ctx.fill();
  });
}

/** 판 구멍 색: 곁에 쌓인 흙 · 구멍 가 · 구멍 속 (모래 · 잔디) */
const HOLE = { sand: ["#e9cf97", "#c9a26a", "#a98351"], grass: ["#9a7650", "#7a5a3a", "#5a4029"] };

/** 판 구멍과 곁에 쌓인 흙 (오래되면 흐려진다) */
export function drawHole(ctx: CanvasRenderingContext2D, p: Vec, age: number, fadeAt: number, grass: boolean): void {
  const a = Math.max(0, Math.min(1, (fadeAt - age) / 8));
  if (a <= 0) return;
  const [pile, rim, inner] = HOLE[grass ? "grass" : "sand"];
  ctx.save();
  ctx.globalAlpha = a;
  oval(ctx, p.x + 9, p.y + 1, 5, 2.6, pile);
  oval(ctx, p.x, p.y, 6.5, 3, rim);
  oval(ctx, p.x, p.y + 0.6, 4.5, 1.9, inner);
  ctx.restore();
}

const STAR = new Path2D("M0 -12 Q1 -1 10 0 Q1 1 0 12 Q-1 1 -10 0 Q-1 -1 0 -12");
/** 반짝 예고: 판 구멍 위로 반짝이는 별 (줍는 것 황금사과 반짝임 모양). rank 1 은 흰 별 둘, 2 는 금빛 별 넷과 구멍의 금빛 */
export function drawSparkles(ctx: CanvasRenderingContext2D, p: Vec, age: number, rank: 1 | 2): void {
  const k = Math.min(1, age / 0.15);
  const gold = rank === 2;
  ctx.save();
  if (gold) {
    ctx.globalAlpha = 0.45 * k;
    oval(ctx, p.x, p.y, 7, 3, "#ffd75a");
  }
  const spots = gold ? [[-7, -8, 0.6], [6, -14, 0.8], [10, -4, 0.5], [-2, -20, 0.5]] : [[-5, -9, 0.45], [6, -14, 0.55]];
  spots.forEach(([dx, dy, size], i) => {
    const pulse = 0.65 + 0.35 * Math.sin(age * 9 + i * 1.7);
    ctx.globalAlpha = k;
    ctx.fillStyle = gold ? (i % 2 ? "#fff5d8" : "#ffe27a") : "#ffffff";
    ctx.save();
    ctx.translate(p.x + dx, p.y + dy - age * 4);
    ctx.scale(size * pulse * k, size * pulse * k);
    ctx.fill(STAR);
    ctx.restore();
  });
  ctx.restore();
}

// ---------- 사람이 든 탐지기 · 삽 (섬에서 나와 남 모두, chardraw.ts) ----------

/** 탐지기 쥔 손 (낚싯대처럼 몸 곁, 몸 가운데에서, 오른손일 때) */
const HAND = { dx: 11, dy: 2 };
/** 파는 시간 (세 번 푹푹푹), 앉고 일어나는 초, 앉는 정도 */
export const DIG_T = 1.15;
export const STROKES = 3;
const SIT_T = 0.18;
const SIT = 0.6;
const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

/**
 * 손에 든 것: 탐지기 (f 쥔 손 1 오른손 · -1 왼손, light 방금 삐 울린 불빛 색) 또는 삽질
 * (e 파기 시작하고 지난 초, 다 파도 앉은 채 (서버 답 · 예고를 기다림), up 예고 중이면 일어날 때까지 남은 초)
 */
export type Tool =
  | { k: "det"; f: 1 | -1; coil: Vec; light: string | null }
  | { k: "dig"; f: 1 | -1; spot: Vec; e: number; up?: number };

/** 삽질 자세: 앉은 정도 · 삽이 박힌 정도 (줍기처럼 쪼그려 앉아 쥔 손 삽으로 푹푹. 다 파면 앉은 채, 예고가 끝날 때 일어난다) */
export function digPose(e: number, up?: number): { crouch: number; dip: number } {
  if (up !== undefined) return { crouch: SIT * ease(up / SIT_T), dip: 0 };
  const crouch = SIT * ease(e / SIT_T);
  const dip = e < DIG_T ? Math.sin((((e / DIG_T) * STROKES) % 1) * Math.PI) ** 2 : 0;
  return { crouch, dip };
}

/** 사람 그림(drawKid)에 넘길 손 · 자세. after: 사람을 그린 뒤 (탐지기 불빛 상자는 손 위) */
export function toolPose(ctx: CanvasRenderingContext2D, pos: Vec, tool: Tool): {
  crouch?: number; look?: Vec; heldItem: { oneHand: true; left: boolean; spread: number; handY: number; draw: (bob: number, x: number, y: number) => void }; after: () => void;
} {
  if (tool.k === "dig") {
    const { crouch, dip } = digPose(tool.e, tool.up);
    return {
      crouch, look: { x: 0.6 * tool.f, y: 0.8 },
      heldItem: { oneHand: true, left: tool.f < 0, spread: 16, handY: pos.y - 6 + crouch * 5 + dip * 4, draw: (_b, x, y) => drawShovel(ctx, { x, y }, tool.spot, dip, tool.f) },
      after: () => {},
    };
  }
  let hand: Vec = { ...pos };
  return {
    heldItem: { oneHand: true, left: tool.f < 0, spread: HAND.dx, handY: pos.y + HAND.dy, draw: (_b, x, y) => {
      hand = { x, y };
      drawDetector(ctx, hand, tool.coil, tool.f);
    } },
    after: () => drawDetectorBox(ctx, hand, tool.coil, !!tool.light, tool.light ?? "", tool.f),
  };
}
