import { drawBaked } from "@party/fish/bake";
import { drawKid } from "@party/fish/kid";
import type { Look } from "@party/fish/mylook";
import { lookKey } from "../looks";
import { type Ctx, el, line } from "./brush";

const CLOTH = "#e9d3b4",
  SEAM = "#a5714f",
  THREAD = "#8f2f33",
  EYE = -26;
function button(c: Ctx, x: number, y: number): void {
  el(c, x, y, 5.2, 5.2, CLOTH);
  el(c, x, y + 0.5, 4.3, 4.3, "#120d16");
  el(c, x, y, 4.1, 4.1, "#3a3040");
  el(c, x, y, 2.9, 2.9, "#241c2a");
  line(c, "#cbb9a0", 0.9, x - 1.3, y - 1.3, x + 1.3, y + 1.3);
  line(c, "#cbb9a0", 0.9, x + 1.3, y - 1.3, x - 1.3, y + 1.3);
}
/** 헝겊 인형이 된 우리 캐릭터: 옷과 머리는 그대로, 눈은 단추, 입은 꿰맨 실. 좌표는 앉은 자리가 (0, 0) */
export function drawDoll(c: Ctx, look: Look, wiggle: number, face: number): void {
  c.save();
  c.rotate(-0.2 * face + wiggle * 0.22);
  c.scale(0.86, 0.86);
  drawBaked(
    c,
    `wreck:doll:${lookKey(look)}`,
    { x: -32, y: -66, w: 64, h: 72 },
    (g) => {
      drawKid(g, { x: 0, y: -16 }, look.color, 0, {
        ...look,
        eye: 0,
        blush: 1,
        faceSkin: CLOTH,
        look: { x: 0, y: 0 },
        step: 0,
        stride: 0,
        crouch: 1,
        bodyShadowAlpha: 0,
      });
      button(g, -5.4, EYE);
      button(g, 5.4, EYE);
      line(g, THREAD, 1.3, -6, EYE + 8.6, -2, EYE + 9.6, 2, EYE + 9.6, 6, EYE + 8.6);
      for (const x of [-5, -2.5, 0, 2.5, 5]) line(g, THREAD, 1, x, EYE + 7.4, x, EYE + 11);
      for (let k = 0; k < 4; k++) line(g, SEAM, 1, 11.6 - k * 0.4, EYE - 4 + k * 3.4, 14 - k * 0.4, EYE - 4.6 + k * 3.4);
    },
    1.2,
  );
  c.restore();
}
/** 어디 있는지 가리키는 표시: 단추 눈 얼굴 (어둠 위, 화면 자리) */
export function drawDollMark(c: Ctx, x: number, y: number, k: number, way: number | null): void {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  el(c, 0, 0, 15, 15, "rgba(8,10,18,0.8)");
  if (way !== null) {
    c.save();
    c.rotate(way);
    c.fillStyle = "#e59a4a";
    c.beginPath();
    c.moveTo(25, 0);
    c.lineTo(17, -6);
    c.lineTo(17, 6);
    c.fill();
    c.restore();
  }
  el(c, 0, 0, 11, 10.4, CLOTH);
  button(c, -4.4, -1);
  button(c, 4.4, -1);
  line(c, THREAD, 1.3, -4, 6, 4, 6);
  for (const q of [-2.5, 0, 2.5]) line(c, THREAD, 0.9, q, 4.8, q, 7.2);
  c.restore();
}
