import type { KidLookPick } from "./kid";

/** 마을을 떠날 때 내 차림: 귀신의 집 게임이 내 캐릭터를 그대로 그리려고 본다 (이 기기 화면에서만, 저장 아님) */
export type Look = Omit<KidLookPick, "draft"> & { color: number };
let look: Look = { color: 0, hat: -1, hair: 0, eye: 0, blush: 0, shape: 0, outfit: -1 };
export const lastLook = (): Look => look;
export function keepLook({ color, hat, hair, eye, blush, shape, outfit }: Look): void { look = { color, hat, hair, eye, blush, shape, outfit }; }
