import { type Ctx, fill, HAIR_SHADE, line, lumps, type Point } from "./paint";
import { WHITE } from "./xmasart";

/** 수염: 볼 자리에 있는 것 (볼 번호마다 한 줄, 이름은 shop.ts 의 BLUSHES). 머리카락 색이고(산타 수염만 늘 하얗다) 볼터치는 없다 */
/** 후드·머리를 덮는 모자를 쓰면 이만큼 좁게 (구레나룻이 후드를 덮지 않게) */
const HOODED = 0.84;

/** half: 왼쪽 바깥 선 (구레나룻에서 턱 끝까지, 오른쪽은 뒤집어 쓴다) · puff: 털 뭉치가 부푼 만큼 · hairs: 오른쪽 털 결 · white: 머리카락 색과 상관없이 하얗고 끝이 말려 올라간 콧수염이 있다 */
type Beard = { edge: Point[]; puff: number; hairs: string; white?: true };
const beard = (half: Point[], puff: number, hairs: string): Beard => {
  const right = half.map(([x, y]): Point => [-x, y]).reverse();
  // 턱 끝이 한 점이면 겹치지 않게
  return { edge: [...half, ...(half[half.length - 1][0] === 0 ? right.slice(1) : right)], puff, hairs };
};
const BEARDS: Partial<Record<number, Beard>> = {
  // 더벅 수염 (우주 뽑기): 콧수염 아래 그늘 · 털 결
  6: beard([[-14.4, -1], [-14.8, 5], [-12.6, 11], [-8.4, 15.6], [-3, 18]], 3.2, "M1.6 11.6 Q5.5 13.2 8.4 10.6 M11.6 9.6 Q11.4 11.6 9.8 13 M5.6 15 Q5 16.6 3.4 17.4"),
  // 긴 수염 (대마법사 뽑기): 가슴까지 내려온다
  7: beard([[-14.4, -1], [-14.4, 6], [-12, 13], [-8.6, 20], [-4.4, 26], [0, 31]], 1.8, "M1.4 11.4 Q6 13.6 9.4 10.4 M7.8 15 Q7.4 18.6 4.8 22 M2.6 16 Q2.8 21 1 26"),
  // 산타 수염 (크리스마스 뽑기)
  8: { ...beard([[-14.6, -1], [-15.6, 5], [-14.2, 11.4], [-10.6, 17], [-5.6, 21], [0, 23]], 2.8, "M12 8.6 Q12.8 11.6 10 12.8 M8.4 14.4 Q8.2 17.2 5.4 17.4 M3 15.4 Q3.2 18 1.6 19.4"), white: true },
};
const WHITE_SHADE = "#cddbe8";

/** 볼 번호가 수염이면 그린다 (머리 가운데 x, hy. 얼굴 위 · 눈 아래에) */
export function drawBeard(c: Ctx, x: number, hy: number, blush: number, col: string, hooded: boolean) {
  const b = BEARDS[blush];
  if (!b) return;
  c.save();
  c.translate(x, hy);
  if (hooded) c.scale(HOODED, 1);
  c.fillStyle = b.white ? WHITE : col;
  c.beginPath();
  lumps(c, b.edge, b.puff);
  c.quadraticCurveTo(12.6, 7.5, 7.5, 8.6);
  c.quadraticCurveTo(3, 6.2, 0, 7.4);
  c.quadraticCurveTo(-3, 6.2, -7.5, 8.6);
  c.quadraticCurveTo(-12.6, 7.5, ...b.edge[0]);
  c.fill();
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    line(c, b.hairs, b.white ? WHITE_SHADE : HAIR_SHADE, 1.1);
    if (b.white) {
      fill(c, "M0 7 Q3.4 4.4 6.6 7.4 Q8.8 9 11 6.4 Q11.4 11.4 6.8 12 Q2.4 12.2 0 9.4Z", WHITE);
      // 콧수염 아래 그늘은 양 끝에만: 이어지면 웃는 입처럼 보인다
      line(c, "M7.6 12.2 Q10.4 11.6 11.1 8.4", WHITE_SHADE, 1.1);
    }
    c.restore();
  }
  c.restore();
}
