import { MAP } from "../../games/fish/src/island";
import { HOUR } from "../../games/fish/src/types";
import { drawIsle, fitCam } from "./isle-scene";

/** 섬 전체 보기: 실제 게임 그리기를 그대로 한 장에 (사람·물고기 없이, 멈춘 그림) */
const canvas = document.querySelector<HTMLCanvasElement>("#map")!;
const zoom = document.querySelector<HTMLSelectElement>("#zoom")!;
const night = document.querySelector<HTMLInputElement>("#night")!;
const mw = MAP.x1 - MAP.x0, mh = MAP.y1 - MAP.y0;

function render() {
  const scale = zoom.value === "fit" ? canvas.parentElement!.clientWidth / mw : Number(zoom.value);
  canvas.style.width = `${mw * scale}px`;
  canvas.style.height = `${mh * scale}px`;
  drawIsle(canvas.getContext("2d")!, fitCam(canvas, { x: MAP.x0, y: MAP.y0 }, mw, mh), 0, { reducedMotion: true, time: (night.checked ? 19 : 7) * HOUR });
}
zoom.onchange = night.onchange = render;
render();
/** 검토용: 게임 좌표 (x, y) 를 가운데로 */
(window as unknown as { go: (x: number, y: number) => void }).go = (x, y) => {
  const box = canvas.parentElement!;
  const k = canvas.clientWidth / mw;
  box.scrollTo((x - MAP.x0) * k - box.clientWidth / 2, (y - MAP.y0) * k - box.clientHeight / 2);
};
