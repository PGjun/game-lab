import type { View } from "@party/art";
import { MAP } from "./island";
import type { Vec } from "./types";

/** 짧은 쪽에 보이는 섬 길이 (세로 화면이면 위아래로 더 길게 보인다) */
const VIEW_SHORT = 470;
const MAX_SCALE = 1.5;
/** 위 HUD · 아래 버튼 자리 (화면 px): 내 캐릭터는 그 사이 가운데 */
const TOP = 64;
const BOTTOM = 110;
/** 마을 캔버스 해상도 상한 (화면 배율 3인 폰도 2로): 2와 3은 눈으로 거의 같고 칠할 점은 9 → 4 */
const MAX_DPR = 2;
/** 마을을 그리는 해상도 (CSS px 당 픽셀) */
export const screenDpr = (): number => Math.min(MAX_DPR, devicePixelRatio || 1);

/** 보기 + 지금 보이는 섬 범위 (안 보이는 건 안 그린다) */
export type Cam = View & { x0: number; y0: number; w: number; h: number };

/** v 를 [a, b] 안으로. 범위가 뒤집히면(섬보다 화면이 크면) 가운데 */
const clamp = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)));

/** 나를 부드럽게 따라가는 카메라. 화면 밖으로 섬 바깥이 되도록 안 보이게 */
export function createCamera(start: Vec) {
  const at = { ...start };
  return (canvas: HTMLCanvasElement, focus: Vec, dt: number): Cam => {
    const dpr = screenDpr();
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    const scale = Math.min(MAX_SCALE, Math.min(cw, ch) / VIEW_SHORT);
    const k = 1 - Math.exp(-dt * 5);
    at.x += (focus.x - at.x) * k;
    at.y += (focus.y - at.y) * k;
    const midY = TOP + (ch - TOP - BOTTOM) / 2;
    const cx = clamp(at.x, MAP.x0 + cw / 2 / scale, MAP.x1 - cw / 2 / scale);
    const cy = clamp(at.y, MAP.y0 + midY / scale, MAP.y1 - (ch - midY) / scale);
    const ox = cw / 2 - cx * scale;
    const oy = midY - cy * scale;
    return { scale, ox, oy, x0: -ox / scale, y0: -oy / scale, w: cw / scale, h: ch / scale };
  };
}
