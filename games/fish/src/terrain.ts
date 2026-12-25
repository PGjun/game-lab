import type { Box } from "./bake";
import { screenDpr, type Cam } from "./camera";
import { MAP } from "./island";
import { drawBridges, drawPiers } from "./isle/bridges";
import { cutter } from "./isle/cut";
import { groundSteps } from "./isle/ground";
import { drawWater } from "./isle/water";

/** 땅과 물 (사람·나무·가게 밑). 그림은 isle/ 에 있고, 여기는 안 움직이는 땅을 조각으로 구워 붙인다 */
// ---------- 안 움직이는 땅은 조각(CHUNK)으로 미리 그려 두고 붙인다 ----------
const CHUNK = 400;
/** 조각끼리 겹치게 (이음매 안 보이게) */
const PAD = 2;
/** 기억해 둘 조각 수 (넘으면 오래 안 본 것부터 버림. 보이는 것 + 미리 그릴 것보다는 늘 많게) */
const KEEP = 20;
/** 화면 밖 이만큼(px)까지는 미리 그려 둔다 (하나씩, 몇 프레임에 나눠). 걸어서 화면에 들어올 때 몰아 그리며 멈칫하지 않게 */
const AHEAD = 140;
/** 미리 그리는 조각은 한 프레임에 이만큼 차례씩 (한 조각에 열다섯 차례쯤) */
const STEPS = 3;
const chunks = new Map<string, HTMLCanvasElement>();
/** 버린 조각의 캔버스 (새로 만들면 무거워서 다시 쓴다) */
const spare: HTMLCanvasElement[] = [];
let chunkRes = 0;

/** 굽고 있는 조각: step 을 부를 때마다 한 차례씩 그리고, 다 그렸으면 true */
type Baking = { key: string; cv: HTMLCanvasElement; step: () => boolean };
/** 미리 그리는 중인 조각 (화면 밖이라 반만 그려져 있어도 된다) */
let baking: Baking | null = null;

/** 브라우저는 그리기를 모아 두었다가 그 그림을 처음 쓸 때 한꺼번에 칠한다: 나눠 그린 만큼은 그때그때 칠하게, 한 점만 옮겨 본다 */
let sip: CanvasRenderingContext2D | undefined;
function settle(cv: HTMLCanvasElement): void {
  if (!sip) {
    sip = document.createElement("canvas").getContext("2d")!;
    sip.canvas.width = sip.canvas.height = 1;
  }
  sip.drawImage(cv, 0, 0, 1, 1, 0, 0, 1, 1);
}

/** 조각 하나를 굽기 시작한다 */
function startChunk(key: string, cx: number, cy: number, res: number): Baking {
  const size = CHUNK + PAD * 2;
  let cv = spare.pop();
  if (!cv) {
    cv = document.createElement("canvas");
    cv.width = cv.height = Math.ceil(size * res);
  }
  const ctx = cv.getContext("2d")!;
  // 다시 쓰는 캔버스: 그리기 상태는 save·restore 로 처음 그대로 두고, 바닥은 바다로 통째로 덮어 지운다
  const k = cutter({ x0: cx - PAD, y0: cy - PAD, x1: cx + CHUNK + PAD, y1: cy + CHUNK + PAD }), steps = groundSteps(k);
  let i = 0;
  return { key, cv, step: () => {
    ctx.save();
    ctx.setTransform(res, 0, 0, res, -(cx - PAD) * res, -(cy - PAD) * res);
    steps[i++](ctx, k);
    ctx.restore();
    return i >= steps.length;
  } };
}

/** 보이는 조각들을 붙인다 (배율이 바뀌면 다시 굽는다) */
function drawChunks(ctx: CanvasRenderingContext2D, c: Cam): void {
  const res = Math.min(2.5, Math.max(0.5, Math.round(screenDpr() * c.scale * 4) / 4));
  if (res !== chunkRes) {
    chunks.clear();
    spare.length = 0;
    baking = null;
    chunkRes = res;
  }
  const range = (m: number) => ({
    x0: Math.max(Math.floor(MAP.x0 / CHUNK), Math.floor((c.x0 - m) / CHUNK)),
    y0: Math.max(Math.floor(MAP.y0 / CHUNK), Math.floor((c.y0 - m) / CHUNK)),
    x1: Math.min(Math.ceil(MAP.x1 / CHUNK) - 1, Math.floor((c.x0 + c.w + m) / CHUNK)),
    y1: Math.min(Math.ceil(MAP.y1 / CHUNK) - 1, Math.floor((c.y0 + c.h + m) / CHUNK)),
  });
  const touch = (key: string) => {
    const cv = chunks.get(key);
    if (cv) {
      chunks.delete(key); // 맨 뒤로 (최근에 봄)
      chunks.set(key, cv);
    }
    return cv;
  };
  // 화면 둘레(AHEAD 안): 이미 있으면 최근으로, 없으면 가운데에서 가까운 것 하나만 이번에 그린다
  const near = range(AHEAD);
  const see = range(0);
  let next: [number, number] | null = null;
  let best = Infinity;
  const mx = (c.x0 + c.w / 2) / CHUNK - 0.5;
  const my = (c.y0 + c.h / 2) / CHUNK - 0.5;
  for (let j = near.y0; j <= near.y1; j++) {
    for (let i = near.x0; i <= near.x1; i++) {
      if (i >= see.x0 && i <= see.x1 && j >= see.y0 && j <= see.y1) continue;
      if (touch(`${i},${j}`)) continue;
      const d = (i - mx) ** 2 + (j - my) ** 2;
      if (d < best) {
        best = d;
        next = [i, j];
      }
    }
  }
  // 보이는 조각: 없으면 바로 그린다 (처음 들어왔을 때·순간이동 때만)
  for (let j = see.y0; j <= see.y1; j++) {
    for (let i = see.x0; i <= see.x1; i++) {
      const key = `${i},${j}`;
      let cv = touch(key);
      if (!cv) {
        // 미리 그리던 조각이면 남은 것만 마저
        const b = baking?.key === key ? baking : startChunk(key, i * CHUNK, j * CHUNK, res);
        if (b === baking) baking = null;
        while (!b.step());
        chunks.set(key, (cv = b.cv));
      }
      ctx.drawImage(cv, i * CHUNK - PAD, j * CHUNK - PAD, CHUNK + PAD * 2, CHUNK + PAD * 2);
    }
  }
  if (!baking && next) baking = startChunk(`${next[0]},${next[1]}`, next[0] * CHUNK, next[1] * CHUNK, res);
  if (baking) {
    const { key, cv, step } = baking;
    for (let i = 0; i < STEPS && baking; i++) if (step()) {
      chunks.set(key, cv);
      baking = null;
    }
    settle(cv);
  }
  const keep = Math.max(KEEP, (near.x1 - near.x0 + 1) * (near.y1 - near.y0 + 1) + 2);
  while (chunks.size > keep) {
    const old = chunks.keys().next().value!;
    spare.push(chunks.get(old)!);
    chunks.delete(old);
  }
}

/** 땅·물 (나무·가게·캐릭터 밑): 미리 구운 조각 + 움직이는 물 */
export function drawGround(ctx: CanvasRenderingContext2D, c: Cam, t: number): void {
  drawChunks(ctx, c);
  drawWater(ctx, c, t);
}

/** 네모가 화면에 걸치나 */
export const boxSeen = (c: Cam) => (r: Box): boolean => r.x + r.w > c.x0 && r.x < c.x0 + c.w && r.y + r.h > c.y0 && r.y < c.y0 + c.h;
/** 물고기 그림자 위에 덮이는 잔교와 강 위 다리 (배가 지나는 아치 다리는 render.ts 가 배와 앞뒤를 맞춘다) */
export function drawWaterStructures(ctx: CanvasRenderingContext2D, c: Cam): void {
  drawPiers(ctx, boxSeen(c));
  drawBridges(ctx, false, boxSeen(c));
}
