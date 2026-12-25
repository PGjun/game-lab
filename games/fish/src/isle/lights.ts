import { drawBaked } from "../bake";
import type { Vec } from "../types";
import { WOOD } from "./bridges";
import { fill, oval, slab, SNOW, stroke, type C } from "./brush";
import { LIGHTHOUSE } from "./sites";

/** 등대 · 가로등 */
/** 등대 꼭대기 불빛 자리 (밤에 돈다) */
export const LIGHTHOUSE_LAMP: Vec = { x: LIGHTHOUSE.x, y: LIGHTHOUSE.y - 201 };
function tower(c: C) {
  const { a: A, b: B } = LIGHTHOUSE;
  // 방파제 끝 같은 둥근 콘크리트 받침: 넓은 단 위에 좁은 단
  const base = (cy: number, a: number, b: number, h: number, top: string, side: string) => {
    c.fillStyle = side;
    c.fillRect(-a, cy, a * 2, h);
    c.beginPath();
    c.ellipse(0, cy + h, a, b, 0, 0, Math.PI);
    c.fill();
    oval(c, 0, cy, a, b, top);
  };
  oval(c, 8, 40, A + 8, B + 6, "rgba(44,120,160,0.2)");
  oval(c, 0, 34, A + 7, B + 4, "rgba(241,251,253,0.75)");
  base(6, A, B, 26, "#ebe7e0", "#c3bdb5");
  for (const t of [0.42, 0.95, 1.57, 2.2, 2.72]) { const x = Math.cos(t) * A, y = 6 + Math.sin(t) * B; stroke(c, "#aea79f", 2, x, y + 2, x, y + 24); }
  c.lineWidth = 3; c.strokeStyle = "#d6d1c9"; c.beginPath(); c.ellipse(0, 6, A - 9, B - 5, 0, 0, 7); c.stroke();
  for (const [u, v, a] of [[-62, -14, 17], [58, 12, 14], [-34, 34, 12], [66, -18, 10]]) oval(c, u, 6 + v, a, a * 0.36, SNOW.hi);
  oval(c, 8, 5, 60, 22, "rgba(90,84,80,0.16)");
  base(-8, 52, 18, 9, "#f3f0ea", "#cfc9c1");
  c.translate(0, -6);
  const k = (v: number) => 36 - (v / 170) * 11;
  ["#fff7ea", "#f0806c", "#fff7ea", "#f0806c", "#fff7ea"].forEach((col, i) => { const a = i * 34, b = a + 34.5; fill(c, col, -k(a), -a, k(a), -a, k(b), -b, -k(b), -b); });
  c.globalAlpha = 0.13; fill(c, "#a0522d", 14, 0, 36, 0, 25, -170, 10, -170); c.globalAlpha = 1;
  for (const [u, v] of [[-22, 14], [-16, 50], [6, 84], [-14, 118], [4, 152], [10, 20]]) slab(c, "rgba(190,120,90,0.2)", u, -v, 13, 6, 2);
  slab(c, WOOD.side, -13, -36, 26, 36, [13, 13, 2, 2]);
  slab(c, "#c08552", -9.5, -32, 19, 32, [9.5, 9.5, 1, 1]);
  oval(c, 5, -15, 1.8, 1.8, "#ffe08a");
  for (const v of [82, 128]) { slab(c, WOOD.side, -8, -v - 10, 16, 20, 8); slab(c, "#ffe3a0", -5, -v - 7, 10, 14, 5); }
  slab(c, WOOD.post, -36, -178, 72, 10, 4);
  c.fillStyle = "#ffe9ad"; c.fillRect(-19, -212, 38, 35);
  oval(c, 0, -195, 11, 13, "#ffcf5c");
  for (const u of [-19, -6.5, 6.5, 19]) stroke(c, WOOD.side, 3, u, -212, u, -178);
  for (const u of [-34, -17, 0, 17, 34]) stroke(c, WOOD.post, 3, u, -178, u, -192);
  stroke(c, WOOD.rail, 3.6, -34, -192, 34, -192);
  fill(c, "#e0644f", -30, -210, 0, -250, 30, -210);
  fill(c, "#f0806c", -30, -210, 0, -250, 4, -210);
  c.fillStyle = SNOW.hi;
  c.fill(new Path2D("M-24 -217 Q-10 -238 0 -252 Q10 -238 22 -219 Q12 -213 7 -222 Q-1 -212 -9 -222 Q-16 -213 -24 -217Z"));
  oval(c, 0, -253, 4.5, 4.5, "#ffcf5c");
}
/** 등대 (밤에는 불빛 두 줄기가 돈다) */
export function drawLighthouse(c: C, night: number, t: number): void {
  c.save();
  c.translate(LIGHTHOUSE.x, LIGHTHOUSE.y);
  drawBaked(c, "lighthouse", { x: -106, y: -268, w: 216, h: 372 }, tower);
  c.restore();
  if (night <= 0.05) return;
  const { x, y } = LIGHTHOUSE_LAMP;
  c.fillStyle = `rgba(255,230,150,${0.25 * night})`;
  for (const a of [t * 0.8, t * 0.8 + Math.PI]) {
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, 260, a - 0.12, a + 0.12);
    c.closePath();
    c.fill();
  }
}

/** 가로등 등 자리 (기둥 밑에서) */
export const lampLight = ([x, y]: readonly [number, number]): Vec => ({ x: x + 21, y: y - 70 });
const LAMP_BOX = { x: -26, y: -118, w: 94, h: 128 };
const LAMP_WOOD = "#8a6550", LAMP_DARK = "#745241";
/** 등 머리: 유리 · 갓 · 받침 (켜진 유리와 꺼진 유리만 다르다) */
function lampHead(k: C, lit: boolean, snowy: boolean) {
  const { x, y } = lampLight([0, 0]);
  slab(k, lit ? "#ffe7a3" : "#dfe6e4", x - 8, y - 10, 16, 20, [3, 3, 6, 6]);
  oval(k, x, y + 1, 4, 6, lit ? "#ffbe52" : "#bfc9c8");
  if (lit) oval(k, x, y + 2, 2, 3.6, "#fff6cf");
  k.fillStyle = LAMP_DARK;
  k.beginPath(); k.moveTo(x - 12, y - 8); k.quadraticCurveTo(x - 9, y - 18, x, y - 18); k.quadraticCurveTo(x + 9, y - 18, x + 12, y - 8); k.closePath(); k.fill();
  slab(k, LAMP_DARK, x - 6, y + 8, 12, 4, 2);
  if (snowy) oval(k, x, y - 15.5, 9, 4.2, SNOW.hi);
}
/** 가로등: 굽은 팔에 등 하나. 눈밭에서는 위에 눈이 앉는다. on: 켜진 만큼 (0 꺼짐 ~ 1), 꺼진 그림 위에 켜진 등만 덧그린다 */
export function drawLamp(c: C, x: number, y: number, snowy: boolean, on: number): void {
  c.save();
  c.translate(x, y);
  drawBaked(c, `lamp${+snowy}`, LAMP_BOX, (k) => {
    oval(k, 4, 1, 15, 5, snowy ? "rgba(96,140,184,0.24)" : "rgba(84,90,60,0.26)");
    slab(k, LAMP_DARK, -8, -9, 16, 10, 3);
    slab(k, LAMP_WOOD, -4, -98, 8, 92, 4);
    k.fillStyle = LAMP_DARK; k.fillRect(1, -92, 3, 84);
    k.strokeStyle = LAMP_WOOD; k.lineWidth = 5; k.lineCap = "round";
    k.beginPath(); k.moveTo(0, -94); k.quadraticCurveTo(19, -100, 21, -88); k.stroke();
    lampHead(k, false, snowy);
    if (!snowy) return;
    oval(k, -1, -98, 7.5, 4, SNOW.hi);
    oval(k, -6, 1, 9, 3.4, SNOW.hi);
  });
  if (on > 0) {
    c.globalAlpha *= on;
    drawBaked(c, `lamplit${+snowy}`, LAMP_BOX, (k) => {
      const l = lampLight([0, 0]);
      const g = k.createRadialGradient(l.x, l.y, 3, l.x, l.y, 46);
      g.addColorStop(0, "rgba(255,208,110,0.5)");
      g.addColorStop(1, "rgba(255,215,130,0)");
      k.fillStyle = g;
      k.fillRect(l.x - 46, l.y - 46, 92, 92);
      lampHead(k, true, snowy);
    });
  }
  c.restore();
}
