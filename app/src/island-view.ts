import { BOULDERS, LIGHTHOUSE, MAP, WRECK } from "../../games/fish/src/island";
import { drawBoulder, drawLighthouse, drawWreck } from "../../games/fish/src/landmarks";
import { drawBench, drawLantern } from "../../games/fish/src/plaza";
import { drawTree } from "../../games/fish/src/props";
import { drawGround, drawWaterStructures } from "../../games/fish/src/terrain";
import { H } from "../../games/fish/src/types";
import { BENCHES, LANTERNS, TREES } from "../../games/fish/src/world";

/** 섬 전체 보기: 실제 게임 땅 그림(조각·나무·등불·의자·등대·난파선)을 한 장에 (가게·사람은 안 그림) */
const canvas = document.querySelector<HTMLCanvasElement>("#map")!;
const zoom = document.querySelector<HTMLSelectElement>("#zoom")!;
const ctx = canvas.getContext("2d")!;

function render() {
  const scale = zoom.value === "fit" ? canvas.parentElement!.clientWidth / (MAP.x1 - MAP.x0) : Number(zoom.value);
  const dpr = devicePixelRatio || 1;
  const w = (MAP.x1 - MAP.x0) * scale;
  const h = (H - MAP.y0) * scale;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, -MAP.x0 * dpr * scale, -MAP.y0 * dpr * scale);
  const cam = { scale, ox: -MAP.x0 * scale, oy: -MAP.y0 * scale, x0: MAP.x0, y0: MAP.y0, w: MAP.x1 - MAP.x0, h: H - MAP.y0 };
  drawGround(ctx, cam, 0);
  drawWaterStructures(ctx, cam, 0);
  const items: { y: number; draw: () => void }[] = [
    ...TREES.map((tr) => ({ y: tr.y + 28 * tr.s, draw: () => drawTree(ctx, tr, 0) })),
    { y: LIGHTHOUSE.y + LIGHTHOUSE.h, draw: () => drawLighthouse(ctx, 0, 0) },
    { y: WRECK.y + 20, draw: () => drawWreck(ctx) },
    ...BOULDERS.map((b) => ({ y: b.y, draw: () => drawBoulder(ctx, b) })),
    ...BENCHES.map((b) => ({ y: b.y - 4, draw: () => drawBench(ctx, b) })),
    ...LANTERNS.map((l) => ({ y: l.y, draw: () => drawLantern(ctx, l, 0) })),
  ];
  for (const it of items.sort((a, b) => a.y - b.y)) it.draw();
}
zoom.onchange = render;
/** 검토용: 게임 좌표 (x, y) 를 가운데로 */
(window as unknown as { go: (x: number, y: number) => void }).go = (x, y) => {
  const box = canvas.parentElement!;
  const k = canvas.clientWidth / (MAP.x1 - MAP.x0);
  box.scrollTo((x - MAP.x0) * k - box.clientWidth / 2, (y - MAP.y0) * k - box.clientHeight / 2);
};
render();
