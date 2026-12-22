import { BLOB_R } from "@party/art";
import { drawKid } from "@party/fish/kid";
import { SAMPLE } from "./looks";

/** 공포게임 고르는 창의 그림: 장소 분위기만 보인다 (누가 나오는지·단서는 그리지 않는다). 한 번만 그린다 */
type C = CanvasRenderingContext2D;
export type Poster = "school" | "house" | "coop";
/** 그림 크기 (CSS px 기준, 창 너비에 맞춰 잘린다) */
const W = 420, H = 118;

const rect = (c: C, x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
function planks(c: C, top: number, a: string, b: string): void {
  rect(c, 0, top, W, H - top, a);
  for (let y = top + 9, i = 0; y < H; y += 10 + i * 2, i++) { rect(c, 0, y, W, 1.4, b); for (let x = (i * 47) % 70; x < W; x += 88) rect(c, x, y, 1.4, 12, b); }
}
/** 어둠: 빛 자리만 남긴다 */
function dark(c: C, lights: readonly [x: number, y: number, r: number, k: number][]): void {
  const v = document.createElement("canvas");
  v.width = W; v.height = H;
  const o = v.getContext("2d")!;
  rect(o, 0, 0, W, H, "#040408");
  o.globalCompositeOperation = "destination-out";
  for (const [x, y, r, k] of lights) {
    const g = o.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(0.5, `rgba(0,0,0,${k * 0.62})`); g.addColorStop(1, "rgba(0,0,0,0)");
    o.fillStyle = g; o.fillRect(0, 0, W, H);
  }
  c.drawImage(v, 0, 0);
}
const at = (c: C, x: number, y: number, s: number, draw: () => void) => { c.save(); c.translate(x, y); c.scale(s, s); draw(); c.restore(); };

/** 비스듬히 떨어지는 달빛 */
function moon(c: C, x: number, w: number, top: number): void {
  const g = c.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, "rgba(150,180,215,0.34)"); g.addColorStop(1, "rgba(150,180,215,0.05)");
  c.fillStyle = g;
  c.beginPath(); c.moveTo(x, top); c.lineTo(x + w, top); c.lineTo(x + w - 46, H); c.lineTo(x - 58, H); c.fill();
}
/** 밤 학교 복도: 달빛 드는 창과 조금 열린 교실 문 */
function school(c: C): void {
  rect(c, 0, 0, W, 86, "#8b937f"); rect(c, 0, 50, W, 36, "#5e6f62"); rect(c, 0, 49, W, 2.5, "#454f48");
  planks(c, 86, "#7a6450", "#5a4939");
  for (const x of [168, 236]) {
    rect(c, x, 8, 54, 36, "#4b3b31"); rect(c, x + 3, 11, 48, 30, "#56718c");
    rect(c, x + 26, 11, 2.5, 30, "#4b3b31"); rect(c, x + 3, 25, 48, 2.5, "#4b3b31");
  }
  rect(c, 322, 4, 62, 82, "#4b3b31"); rect(c, 327, 9, 52, 77, "#050508");
  rect(c, 327, 9, 33, 77, "#735a48"); rect(c, 332, 16, 22, 22, "#2b3a4a"); rect(c, 353, 50, 3, 9, "#c9b27a");
  rect(c, 334, -4, 40, 8, "#d8ccb0");
  moon(c, 171, 48, 44); moon(c, 239, 48, 44);
  dark(c, [[250, 58, 118, 0.86], [348, 58, 74, 0.7]]);
}
/** 버려진 집: 벗겨진 벽지, 기운 액자, 어두운 방으로 난 문 */
function house(c: C): void {
  rect(c, 0, 0, W, 86, "#7a666a");
  for (let x = 0; x < W; x += 16) rect(c, x, 0, 6, 86, "#6f5b60");
  c.fillStyle = "#54474a"; c.beginPath(); c.moveTo(226, 0); c.lineTo(262, 0); c.lineTo(254, 22); c.lineTo(243, 17); c.lineTo(236, 34); c.fill();
  rect(c, 0, 80, W, 7, "#4b3c36");
  planks(c, 87, "#665446", "#4b3c32");
  c.save(); c.translate(196, 36); c.rotate(0.16); rect(c, -20, -15, 40, 30, "#3d2c22"); rect(c, -16, -11, 32, 22, "#1d1a1c"); c.restore();
  rect(c, 292, 2, 66, 85, "#3f2f27"); rect(c, 299, 9, 52, 78, "#030305");
  c.fillStyle = "#5b4537"; c.beginPath(); c.moveTo(351, 9); c.lineTo(378, 3); c.lineTo(378, 97); c.lineTo(351, 87); c.fill();
  rect(c, 372, 48, 3, 5, "#b59a5c");
  dark(c, [[262, 74, 104, 0.88], [352, 60, 62, 0.62]]);
}
/** 손전등 불빛에 모여 선 친구들 */
function coop(c: C): void {
  rect(c, 0, 0, W, 84, "#6d6858");
  for (let x = 0; x < W; x += 16) rect(c, x, 0, 6, 84, "#635e4f");
  rect(c, 0, 78, W, 7, "#46392f");
  planks(c, 85, "#5b493c", "#43352b");
  [[278, 1, -0.7], [318, 2, 0.2], [358, 0, 0.7]].forEach(([x, i, lx], n) => {
    const own = SAMPLE[i];
    at(c, x, 78 + (n === 1 ? 8 : 0), 1.1, () => drawKid(c, { x: 0, y: BLOB_R * 0.4 }, own.color, 0, { ...own, eye: 13, look: { x: lx, y: 0.2 }, step: 0, stride: 0 }));
  });
  dark(c, [[318, 84, 96, 0.95]]);
}
const PAINT: Record<Poster, (c: C) => void> = { school, house, coop };

export function posterCanvas(kind: Poster): HTMLCanvasElement {
  const cv = document.createElement("canvas"), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr;
  const c = cv.getContext("2d")!;
  c.scale(dpr, dpr);
  PAINT[kind](c);
  return cv;
}
