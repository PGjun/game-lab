import { type Ctx, HAIR_SHADE, lumps, type Point } from "./paint";

/** 수염: 볼 자리에 있는 것 (볼 번호 BEARD, 이름은 shop.ts 의 BLUSHES). 머리카락 색이고 볼터치는 없다 */
export const BEARD = 6;
/** 후드·머리를 덮는 모자를 쓰면 이만큼 좁게 (구레나룻이 후드를 덮지 않게) */
const HOODED = 0.84;

/** 덥수룩한 수염의 왼쪽 바깥 선: 구레나룻에서 턱 끝까지 (오른쪽은 뒤집어 쓴다) */
const BUSH: Point[] = [[-14.4, -1], [-14.8, 5], [-12.6, 11], [-8.4, 15.6], [-3, 18]];
const EDGE: Point[] = [...BUSH, ...BUSH.map(([x, y]): Point => [-x, y]).reverse()];

/** 더벅 수염 (머리 가운데 x, hy. 얼굴 위 · 눈 아래에 그린다) */
export function drawBeard(c: Ctx, x: number, hy: number, col: string, hooded: boolean) {
  c.save();
  c.translate(x, hy);
  if (hooded) c.scale(HOODED, 1);
  c.fillStyle = col;
  c.beginPath();
  lumps(c, EDGE, 3.2);
  c.quadraticCurveTo(12.6, 7.5, 7.5, 8.6);
  c.quadraticCurveTo(3, 6.2, 0, 7.4);
  c.quadraticCurveTo(-3, 6.2, -7.5, 8.6);
  c.quadraticCurveTo(-12.6, 7.5, ...EDGE[0]);
  c.fill();
  c.strokeStyle = HAIR_SHADE;
  c.lineWidth = 1.1;
  c.lineCap = "round";
  c.beginPath();
  for (const s of [-1, 1]) {
    // 콧수염 아래 그늘 · 털 결
    c.moveTo(s * 1.6, 11.6);
    c.quadraticCurveTo(s * 5.5, 13.2, s * 8.4, 10.6);
    c.moveTo(s * 11.6, 9.6);
    c.quadraticCurveTo(s * 11.4, 11.6, s * 9.8, 13);
    c.moveTo(s * 5.6, 15);
    c.quadraticCurveTo(s * 5, 16.6, s * 3.4, 17.4);
  }
  c.stroke();
  c.restore();
}
