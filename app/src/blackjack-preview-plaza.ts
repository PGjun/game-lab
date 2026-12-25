import type { WorldHands } from "../../games/fish/src/blackjackart";
import { BJ_GUEST, BLACKJACK } from "../../games/fish/src/world";
import { drawIsle, fitCam, standing } from "./isle-scene";

/** 블랙잭 시안의 놀이 거리 (게임 그림 그대로): 빙고 슬롯 · 딜러 탁자 · 뽑기 기계 */
const W = 740, H = 560;

export function drawPlazaScene(scene: HTMLCanvasElement, now: number, hands: WorldHands | null) {
  const cam = fitCam(scene, { x: BLACKJACK.x - W / 2, y: BLACKJACK.y - H * 0.55 }, W, H);
  drawIsle(scene.getContext("2d")!, cam, now / 1000, {
    bj: hands, chars: [standing(BJ_GUEST, { x: 0, y: -1 }, { color: 1 })],
  });
}
