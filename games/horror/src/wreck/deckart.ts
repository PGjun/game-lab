import { drawBaked } from "@party/fish/bake";
import { box, type Ctx, el, line, path, rr } from "./brush";
import { BELL, BOAT, BOW, DECKS, H, type Hole, HULL, LEVER, LOW, MID, plankX, SHAFT, type Ship, STERN, STRAP, THICK } from "./map";
import { floor } from "./shipart";

export function drawHull(c: Ctx): void {
  const o = 24,
    p = new Path2D(),
    y = LOW * H;
  p.moveTo(HULL[0] - 34, 14);
  for (let d = 1; d < DECKS; d++) p.lineTo(HULL[d] - o - 22, (d - 0.5) * H);
  p.quadraticCurveTo(HULL[LOW] - 20, y + 44, HULL[LOW] + 70, y + 44);
  p.lineTo(STERN - 50, y + 44);
  p.quadraticCurveTo(STERN + 26, y + 40, STERN + 26, y - H);
  p.lineTo(STERN + 22, 14);
  p.closePath();
  c.fillStyle = "#1a202b";
  c.fill(p);
  c.strokeStyle = "#2d3745";
  c.lineWidth = 7;
  c.stroke(p);
}
/** 비 맞는 꼭대기 갑판: 난간·굴뚝·돛대. 우리 구명정이 밖에 매달려 있다 */
export function drawTop(c: Ctx, s: Ship, seed: number): void {
  const hatch = s.stairs[0].x,
    cuts = Array.from({ length: Math.ceil((STERN + 210) / 700) }, (_, k) => -190 + k * 700);
  for (const a of cuts) {
    const b = Math.min(STERN + 20, a + 700);
    drawBaked(c, `wreck:${seed}:${STERN}:top${a}`, { x: a, y: -330, w: b - a, h: 330 + THICK }, (g) => {
      g.save();
      g.beginPath();
      g.rect(a, -330, b - a, 350);
      g.clip();
      for (const q of [0, MID - 300]) {
        g.save();
        g.translate(q, 0);
        path(g, "#3a2830", "M560 -48 L578 -300 H672 L690 -48z");
        path(g, "#4b3039", "M560 -48 L578 -300 H622 L612 -48z");
        box(g, 572, -300, 106, 20, "#1c1b23");
        box(g, 574, -240, 102, 26, "#8d8272");
        rr(g, 440, -52, 380, 52, 5, "#4d5560");
        box(g, 440, -52, 380, 8, "#6b7480");
        for (let k = 0; k < 6; k++) {
          rr(g, 462 + k * 60, -36, 30, 20, 3, "#141b28");
        }
        g.restore();
      }
      for (const q of [360, MID + 30]) {
        line(g, "#5f4a3a", 7, q, 0, q, -320);
        line(g, "#5f4a3a", 4, q - 44, -238, q + 44, -238);
        line(g, "#2b3340", 1.6, q, -318, q - 210, -10);
        line(g, "#2b3340", 1.6, q, -318, q + 210, -10);
      }
      for (const [p, q] of [[BOW[0] - 30, hatch - 210]]) {
        for (let x = p; x < q; x += 44) rr(g, x, -38, 3.4, 38, 1, "#7b8590");
        line(g, "#95a0aa", 3, p, -38, q, -38);
        line(g, "#7b8590", 1.8, p, -20, q, -20);
      }
      // 갑판 선실: 현관 계단이 여기로 나온다
      rr(g, hatch - 200, -168, 156, 168, 6, "#4d5560");
      box(g, hatch - 200, -168, 156, 9, "#6b7480");
      path(g, "#3b424c", `M${hatch - 210} -168 H${hatch - 34} L${hatch - 44} -182 H${hatch - 200}z`);
      for (let k = 0; k < 2; k++) {
        rr(g, hatch - 178 + k * 62, -132, 44, 34, 4, "#76818d");
        rr(g, hatch - 174 + k * 62, -128, 36, 26, 3, "#141b28");
        path(
          g,
          "rgba(130,170,200,0.14)",
          `M${hatch - 170 + k * 62} -106 L${hatch - 158 + k * 62} -126 H${hatch - 150 + k * 62} L${hatch - 162 + k * 62} -106z`,
        );
      }
      for (let k = 0; k < 6; k++) el(g, hatch - 190 + k * 27, -12, 1.8, 1.8, "#6b7480");
      rr(g, hatch - 44, -98, 88, 98, 6, "#5c6673");
      box(g, hatch - 44, -98, 88, 8, "#7b8794");
      path(g, "#454d58", `M${hatch - 50} -98 H${hatch + 50} L${hatch + 42} -110 H${hatch - 42}z`);
      rr(g, hatch - 29, -80, 58, 80, 5, "#a0814c");
      rr(g, hatch - 25, -76, 50, 76, 3, "#15111a");
      path(g, "rgba(143,51,64,0.55)", `M${hatch - 25} 0 L${hatch - 14} -16 H${hatch + 14} L${hatch + 25} 0z`);
      el(g, hatch, -89, 4.6, 3.4, "#d8c08a");
      floor(g, s, 0, a, b);
      g.restore();
    });
  }
}
export function drawShaft(c: Ctx, y: number): void {
  box(c, SHAFT.x, -4, SHAFT.w, LOW * H + 4, "#10131b");
  for (let d = 0; d < DECKS; d++) box(c, SHAFT.x + SHAFT.w - 8, d * H, 8, 40, "#1d222d");
  // 갑판 위 도르래 틀: 줄이 여기 걸린다
  const a = SHAFT.x - 8,
    b = STERN + 8,
    m = SHAFT.x + 46;
  for (const x of [a, b]) line(c, "#4d5560", 7, x, 0, x, -202);
  line(c, "#4d5560", 8, a, -202, b, -202);
  line(c, "#3b424c", 4, a, -180, a + 22, -201);
  line(c, "#3b424c", 4, b, -180, b - 22, -201);
  el(c, m, -192, 11, 11, "#6b7480");
  el(c, m, -192, 7.5, 7.5, "#333943");
  el(c, m, -192, 2.6, 2.6, "#95a0aa");
  for (const q of [-9, 9]) line(c, "#6b7480", 2, m + q, -192, m + q, y - 124);
}
/** 구멍을 덮는 철판 뚜껑 */
export function drawLid(c: Ctx, y: number): void {
  c.save();
  c.translate(SHAFT.x, y);
  drawBaked(c, "wreck:lid", { x: -8, y: -4, w: SHAFT.w + 16, h: 18 }, (g) => {
    rr(g, -4, 0, SHAFT.w + 8, 9, 2, "#333943");
    rr(g, -4, 0, SHAFT.w + 8, 5, 2, "#76818d");
    for (let k = 0; k < 9; k++) line(g, "#5c6673", 1.5, 4 + k * 10, 3.6, 8 + k * 10, 1.4);
    box(g, SHAFT.w / 2 - 1, 0, 2, 9, "#333943");
    for (const x of [2, SHAFT.w - 2]) el(g, x, 2.6, 1.5, 1.5, "#333943");
  });
  c.restore();
}
export function drawCage(c: Ctx, y: number, front: boolean): void {
  c.save();
  c.translate(SHAFT.x, y);
  if (!front)
    drawBaked(c, "wreck:liftcar", { x: -4, y: -126, w: 100, h: 142 }, (g) => {
      box(g, 0, -120, 92, 120, "#2a2430");
      box(g, 6, -112, 80, 108, "#3d3440");
      rr(g, 21, -92, 42, 62, 6, "#4b404d");
      rr(g, 26, -87, 32, 52, 4, "#242a33");
      box(g, -2, -124, 96, 9, "#a0814c");
      box(g, -2, 0, 96, 12, "#6b5637");
      box(g, -2, 0, 96, 4, "#a0814c");
      for (const x of [0, 86]) box(g, x, -118, 6, 118, "#8a7048");
    });
  else
    drawBaked(c, "wreck:liftfront", { x: -4, y: -126, w: 100, h: 30 }, (g) => {
      for (let k = 0; k < 6; k++) path(g, "#a0814c", `M${4 + k * 15} -116 q7 13 14 0 v5 q-7 12 -14 0z`);
    });
  c.restore();
}
/** 칸 안 끈 손잡이: (x, y) 는 손잡이 끝, 바닥에서 잰 자리. 당기면 손을 따라 늘어난다 */
export function drawStrap(c: Ctx, cage: number, x: number, y: number): void {
  c.save();
  c.translate(SHAFT.x + STRAP, cage - 115);
  const dx = x - STRAP,
    dy = y + 115,
    n = Math.hypot(dx, dy);
  c.rotate(-Math.atan2(dx, dy));
  line(c, "#b3a68f", 1.6, 0, 0, 0, n - 9);
  path(c, "#9c4038", `M-2.5 ${n - 10} H2.5 L4 ${n} H-4z`);
  c.restore();
}
/** 구멍 옆 널빤지: 서 있다가 걸치면 구멍 쪽으로 넘어가 바닥이 된다 */
export function drawPlank(c: Ctx, h: Hole): void {
  const k = Math.min(1, Math.abs(h.laid) / 0.34),
    back = h.laid > 0.34 ? Math.max(0, 1 - (h.laid - 0.34) / 0.18) : 0;
  c.save();
  c.translate(plankX(h), h.y);
  c.rotate(0.07 - (Math.PI / 2 + 0.07) * k * k + Math.sin(back * Math.PI) * 0.035);
  drawBaked(c, "wreck:plank", { x: -2, y: -84, w: 11, h: 86 }, (g) => {
    rr(g, 0, -82, 7, 82, 1.5, "#4a3021");
    rr(g, 0, -82, 5, 82, 1.5, "#a5764c");
    box(g, 1.2, -78, 0.9, 74, "#8a5f3c");
    box(g, 3.2, -70, 0.8, 52, "#8a5f3c");
    for (const y of [-76, -7]) {
      box(g, 0, y - 2, 7, 5, "#6b7480");
      el(g, 2.6, y + 0.5, 1, 1, "#333943");
    }
  });
  c.restore();
}
/** 층마다 접이문: 칸이 없을 때 닫혀 있다 */
export function drawGate(c: Ctx, d: number): void {
  c.save();
  c.translate(SHAFT.x, d * H);
  drawBaked(c, "wreck:gate", { x: -10, y: -H + THICK, w: 100, h: H - THICK }, (g) => {
    g.strokeStyle = "#5b4d37";
    g.lineWidth = 2.6;
    g.beginPath();
    for (let k = 0; k < 5; k++)
      for (let b = 0; b < 4; b++) {
        g.moveTo(-3 + k * 18, -148 + b * 37);
        g.lineTo(15 + k * 18, -111 + b * 37);
        g.moveTo(15 + k * 18, -148 + b * 37);
        g.lineTo(-3 + k * 18, -111 + b * 37);
      }
    g.stroke();
    box(g, -8, -H + THICK, 7, H - THICK, "#8a7048");
  });
  c.restore();
}
/** 칸 벽에 박힌 놋쇠 버튼판. 누른 쪽에 불이 들어온다 (pull 은 -1 위 ~ 1 아래, 눌린 뒤 옅어진다) */
export function drawPanel(c: Ctx, x: number, y: number, pull: number): void {
  drawBaked(c, "wreck:panel", { x: x - 10, y: y - 21, w: 21, h: 43 }, (g) => {
    rr(g, x - 7, y - 17.5, 16, 37, 3, "#251f2c");
    rr(g, x - 8, y - 19, 16, 37, 3, "#8a7048");
    rr(g, x - 8, y - 19, 16, 35, 3, "#a0814c");
    rr(g, x - 6, y - 17, 12, 31, 2, "#8a7048");
    for (const q of [-1, 1]) {
      el(g, x, y - 1.5 + q * 7.2, 5.2, 5.2, "#5b4a30");
      el(g, x, y - 1.9 + q * 7.2, 4.5, 4.5, "#d8cdb0");
    }
  });
  for (const q of [-1, 1]) {
    const k = Math.max(0, pull * q),
      a = y - 1.9 + q * 7.2;
    if (k > 0.05) el(c, x, a, 4.5, 4.5, "#ffc864");
    line(c, "#5b4028", 1.4, x - 2.1, a - q * 1, x, a + q * 1.2, x + 2.1, a - q * 1);
  }
}
/** 손잡이와, 칸이 어느 층에 있는지 가리키는 바늘 (at 0 위 ~ 1 아래) */
export function drawLever(c: Ctx, d: number, on: boolean, called: boolean, pull: number, at: number): void {
  const y = d * H;
  if (d) {
    path(c, "#8a7048", `M${LEVER - 14} ${y - 92} a14 14 0 0 1 28 0z`);
    path(c, "#d8d2c0", `M${LEVER - 11} ${y - 93} a11 11 0 0 1 22 0z`);
    const a = -Math.PI * (0.92 - at * 0.84);
    line(c, "#7c2f2b", 2, LEVER, y - 93, LEVER + Math.cos(a) * 9, y - 93 + Math.sin(a) * 9);
    el(c, LEVER, y - 93, 1.8, 1.8, "#3b2a2a");
  }
  if (!d) rr(c, LEVER - 3, y - 36, 6, 36, 1, "#4d5560");
  rr(c, LEVER - 11, y - 66, 22, 34, 4, "#3b424c");
  rr(c, LEVER - 8, y - 63, 16, 28, 3, "#242a33");
  c.save();
  c.translate(LEVER, y - 48);
  c.rotate(-0.7 + pull * 1.5);
  line(c, "#8f99a3", 4, 0, 0, 0, -17);
  el(c, 0, -19, 5, 5, "#9c4038");
  c.restore();
  el(c, LEVER, y - 76, 4.4, 4.4, on ? "#6fd49a" : called ? "#f0a848" : "#5f2a28");
}
export function drawRig(c: Ctx, t: number, bell: number): void {
  const x = BOAT.x,
    w = BOAT.w;
  for (const a of [x + 14, x + w - 14]) line(c, "#b3a68f", 2, a, -4, a, -148);
  line(c, "#4d5560", 7, STERN + 8, -150, x + w - 6, -150);
  line(c, "#3b424c", 4, STERN + 8, -184, STERN + 74, -150);
  for (const a of [x + 14, x + w - 14]) el(c, a, -147, 4.5, 4.5, "#6b7480");
  rr(c, STERN - 1, -4, BOAT.x - STERN + 2, 6, 2, "#8a7256");
  rr(c, x - 6, -12, w + 12, 22, 4, "#4b2d22");
  c.save();
  c.translate(BELL, -46);
  rr(c, -2, -14, 4, 52, 1, "#6d4a35");
  line(c, "#6d4a35", 4, 0, -14, 14, -14);
  c.translate(14, -12);
  c.rotate(Math.sin(t * 22) * 0.5 * bell);
  path(c, "#c79a45", "M-8 14 Q-7 0 0 0 Q7 0 8 14z");
  path(c, "#e6c274", "M-8 14 Q-7 0 0 0 Q-3 6 -3 14z");
  el(c, 0, 15, 2.6, 2.6, "#7a5a28");
  c.restore();
}
/** 구명정 위에 매단 팻말: 실은 값 / 목표. 채우면 등이 푸르게 켜진다 */
export function drawTally(c: Ctx, sum: number, goal: number, tilt: number): void {
  const x = BOAT.x + BOAT.w / 2,
    on = sum >= goal;
  c.save();
  c.translate(x, -147);
  c.rotate(-tilt * 0.6);
  for (const q of [-44, 44]) line(c, "#8a7256", 2, q, 0, q, 16);
  drawBaked(c, "wreck:tally", { x: -76, y: 12, w: 152, h: 34 }, (g) => {
    rr(g, -72, 15, 144, 28, 4, "#3a261d");
    rr(g, -72, 14, 144, 26, 4, "#6d4a35");
    rr(g, -68, 17, 136, 20, 3, "#2a1c18");
  });
  el(c, 59, 27, 4, 4, on ? "#6fd49a" : "#5f2a28");
  c.font = "15px Jua, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = on ? "#a9efc4" : "#f0d9a4";
  c.fillText(`${sum.toLocaleString()} / ${goal.toLocaleString()}`, -6, 28);
  c.restore();
}
/** 뱃전: 탄 사람과 실은 물건의 발치를 가린다 */
export function drawBoat(c: Ctx): void {
  const x = BOAT.x,
    w = BOAT.w;
  drawBaked(c, "wreck:boat", { x: x - 18, y: -14, w: w + 36, h: 66 }, (g) => {
    path(g, "#7e4a35", `M${x - 14} -8 H${x + w + 14} Q${x + w - 2} 46 ${x + w - 42} 46 H${x + 34} Q${x - 4} 46 ${x - 14} -8z`);
    path(g, "#a8674a", `M${x - 14} -8 H${x + w + 14} L${x + w + 9} 10 H${x - 9}z`);
    box(g, x - 16, -12, w + 32, 7, "#cdc3ae");
    line(g, "#5f3626", 2, x + 2, 24, x + w - 4, 24);
  });
}
