import { drawGlowImage, glowImage } from "@party/fish/glow";
import type { Ctx } from "./brush";
import { DECKS, H, HULL, LOW, MID, STERN, WELL } from "./map";
import { DEEP, surface } from "./sea";
import type { Sim } from "./sim";

/** 배 바깥 하늘과 바다 · 배 안에 차오르는 물 · 비 */
export type Seen = { x0: number; x1: number; y0: number; y1: number };
const inside = ({ x0, x1 }: Seen): [number, number] => [Math.max(x0, WELL.x), Math.min(x1, STERN)];
const waveAt =
  (s: Sim, t: number) =>
  (x: number): number =>
    surface(s.sea, x) + Math.sin(x * 0.05 + t * 2.2) * 1.8 + Math.sin(x * 0.021 - t * 1.4) * 2.2;
/** 선체에 다 가려 바깥이 안 보이는 네모 (deckart.ts 의 drawHull 보다 조금 안쪽) */
const hid = () => ({ x0: HULL[LOW] + 80, x1: STERN - 60, y0: 30, y1: LOW * H + 36 });
/** 화면에 선체 속만 보이나: 그러면 하늘·바다·선체를 안 칠한다 */
export function buried({ x0, x1, y0, y1 }: Seen): boolean {
  const h = hid();
  return x0 > h.x0 && x1 < h.x1 && y0 > h.y0 && y1 < h.y1;
}
/** 하늘과 바깥 바다: 배가 가라앉으며 바깥 물낯도 같이 올라온다. 바다는 선체에 가린 가운데를 빼고 칠한다 (폰) */
export function drawSky(ctx: Ctx, s: Sim, { x0, x1, y0, y1 }: Seen, t: number, th: number): void {
  if (y0 < 0) {
    ctx.fillStyle = "#0d1424";
    ctx.fillRect(x0, y0, x1 - x0, -y0 + 40);
    for (let k = 0; k < 9; k++) {
      const a = ((k * 397 + t * 9) % 3000) - 300;
      drawGlowImage(
        ctx,
        glowImage([
          [0, "rgba(58,72,98,0.5)"],
          [1, "rgba(58,72,98,0)"],
        ]),
        a,
        -230 - (k % 3) * 60,
        190,
        0.8,
      );
    }
  }
  const out = Math.max(24, (s.sea.level / (DEEP + 26)) * 330 + 20),
    sea = (off: number, col: string, amp: number) => {
      const wave = (x: number) => out + off - (x - MID) * Math.sin(th) + Math.sin(x * 0.017 + t * 1.2 + off) * amp,
        /** a~b 사이를 물낯(top 보다 위로는 안 간다)에서 low 까지 */
        band = (a: number, b: number, top: number, low: number) => {
          if (b <= a || low <= top) return;
          ctx.beginPath();
          ctx.moveTo(a, low);
          for (let x = a; x < b + 24; x += 24) {
            const q = Math.min(b, x);
            ctx.lineTo(q, Math.max(top, Math.min(low, wave(q))));
          }
          ctx.lineTo(b, low);
          ctx.fill();
        },
        h = hid(),
        l = Math.max(x0, h.x0 - 1),
        r = Math.min(x1, h.x1 + 1);
      ctx.fillStyle = col;
      band(x0, Math.min(x1, h.x0), y0, y1);
      band(l, r, y0, Math.min(y1, h.y0));
      band(l, r, Math.max(y0, h.y1), y1);
      band(Math.max(x0, h.x1), x1, y0, y1);
    };
  sea(0, "#122238", 7);
  sea(26, "#0c1829", 9);
}
/** 차오르는 물: 배 안에서도 물낯은 늘 수평이다 */
export function drawWater(ctx: Ctx, s: Sim, seen: Seen, t: number): void {
  const [l0, l1] = inside(seen),
    wave = waveAt(s, t);
  if (s.sea.level >= seen.y1 + 200 || l1 <= l0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(l0, 0, l1 - l0, LOW * H + 14);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(l0, DECKS * H);
  for (let x = l0; x <= l1 + 20; x += 20) ctx.lineTo(x, wave(x));
  ctx.lineTo(l1 + 20, DECKS * H);
  ctx.fillStyle = "rgba(12,46,58,0.74)";
  ctx.fill();
  ctx.strokeStyle = "rgba(150,200,205,0.75)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let x = l0; x <= l1 + 20; x += 20) ctx.lineTo(x, wave(x));
  ctx.stroke();
  ctx.restore();
}
/** 어둠 위로 어렴풋한 물낯 */
export function drawWaterline(ctx: Ctx, s: Sim, seen: Seen, t: number): void {
  const [l0, l1] = inside(seen),
    wave = waveAt(s, t);
  if (s.sea.level >= seen.y1 + 200 || l1 <= l0) return;
  ctx.strokeStyle = "rgba(130,190,200,0.17)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = l0; x <= l1; x += 20) ctx.lineTo(x, wave(x));
  ctx.stroke();
}
export function drawRain(ctx: Ctx, { x0, x1, y0 }: Seen, t: number, th: number): void {
  if (y0 >= 0) return;
  ctx.strokeStyle = "rgba(160,185,210,0.28)";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  const hgt = -y0 + 4;
  for (let k = 0; k < 60; k++) {
    const a = x0 + ((k * 137.5 + t * 90) % (x1 - x0)),
      b = y0 + ((k * 91.7 + t * 900) % hgt);
    ctx.moveTo(a, b);
    ctx.lineTo(a - 4 + th * 20, b + 19);
  }
  ctx.stroke();
}
