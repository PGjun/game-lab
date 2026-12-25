import { Fx } from "@party/art";
import type { Cam } from "../../games/fish/src/camera";
import type { Char } from "../../games/fish/src/chardraw";
import { draw, type Scene } from "../../games/fish/src/render";
import { board } from "../../games/fish/src/slot";
import { HOUR, type Vec } from "../../games/fish/src/types";
import { createSnowTracks } from "../../games/fish/src/winter";

/** 시안 페이지에서 섬 한 곳 그리기: 게임 그리기(render.ts)를 그대로 쓴다 */
const still: Omit<Scene, "cam" | "t" | "now"> = {
  snowTracks: createSnowTracks(), watering: new Map(), color: 0, seedInHand: null, plotMark: null, time: 7 * HOUR, reducedMotion: false,
  fish: [], reeling: [], bugs: [], finds: [], kept: [], chars: [], me: -1, fx: new Fx(), dip: 0, alert: false, cast: null, bubbles: [], greet: null,
  boats: [], boatman: null, collector: null, ring: null, pick: null, pets: [], foods: [], patPick: -1, names: [], decos: [], ghost: null, lift: -1,
  slot: { grid: board([0, 3, 6]), spinning: [false, false, false], hot: false },
};

/** over: 이 시안에서 바꿀 것 (사람 · 시각 · 슬롯 · 블랙잭 …) */
export function drawIsle(ctx: CanvasRenderingContext2D, cam: Cam, t: number, over: Partial<Scene> = {}): void {
  draw(ctx, { ...still, cam, t, now: Date.now(), ...over });
}

/** 캔버스를 화면 크기에 맞추고 (w×h 마을 px 이 가로에 꽉 차게), 왼쪽 위가 at 인 카메라 */
export function fitCam(canvas: HTMLCanvasElement, at: Vec, w: number, h: number): Cam {
  const scale = canvas.clientWidth / w, dpr = Math.min(2, devicePixelRatio || 1);
  const width = Math.round(w * scale * dpr), height = Math.round(h * scale * dpr);
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
  return { x0: at.x, y0: at.y, w, h, scale, ox: -at.x * scale, oy: -at.y * scale };
}

/** 가만히 선 사람 */
export const standing = (pos: Vec, look: Vec, over: Partial<Char> = {}): Char => ({
  seat: 0, pos, look, color: 0, hair: 1, eye: 0, blush: 0, shape: 0, outfit: 2, hat: -1, step: 0, stride: 0, bob: null, held: null, swing: null, emote: null, ...over,
});
