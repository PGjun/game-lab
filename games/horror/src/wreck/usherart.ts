import { drawGlowImage, glowImage } from "@party/fish/glow";
import { type Ctx, el, line, path, rr } from "./brush";
import { BOO, type Thing } from "./things";

/**
 * 승강기 안내원: 늘 두 손으로 얼굴을 가리고 있다. 사람을 찾으면 손가락을 벌려 그 사이로 본다.
 * 등을 보이면 손을 댄 채 뚝뚝 끊기며 다가오고, 오래 마주 보면 손가락을 닫아 눈을 감춘다. 붙잡으면 손을 활짝 펼친다.
 */
const COAT = "#7a1d2b",
  COAT2 = "#541320",
  COAT3 = "#983142",
  GOLD = "#c79a48",
  GOLD2 = "#8d6a30",
  GLOVE = "#ece6dc",
  GLOVE2 = "#c4bbb0",
  FACE = "#f0ddd4",
  FACE2 = "#cfaea6",
  HAIR = "#17111b",
  HAIR2 = "#33283a",
  INK = "#2a151d",
  LIP = "#a81f33",
  DEAD = "#bdb9b6",
  DEAD2 = "#8f8a8c",
  PIT = "#08050a";

function hat(c: Ctx, x: number, y: number, k: number, r: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(r);
  c.scale(k, k);
  path(c, COAT, "M-7 1.4 L-6.4 -5.4 Q0 -7.6 6.4 -5.4 L7 1.4 Q0 -0.8 -7 1.4z");
  path(c, COAT3, "M-6.4 -5.4 Q0 -7.6 6.4 -5.4 Q0 -3.6 -6.4 -5.4z");
  path(c, GOLD, "M-7.1 1.5 L-6.9 -0.8 Q0 -3 6.9 -0.8 L7.1 1.5 Q0 -0.7 -7.1 1.5z");
  el(c, 0.6, -3.7, 1, 1, GOLD);
  c.restore();
}
/** 얼굴을 가린 두 손 (붙잡힌 화면의 얼굴 크기에 맞춘다). peek: 손가락 사이가 벌어진 만큼, open: 두 손을 펼친 만큼, arm: 소매까지 */
function hands(c: Ctx, peek: number, open: number, arm = false): void {
  for (const q of [-1, 1]) {
    c.save();
    c.scale(q, 1);
    c.translate(open * 36, -open * 6);
    c.rotate(open * 0.3);
    if (arm) {
      line(c, COAT2, 23, 13, 60, 26, 170);
      line(c, COAT, 17, 11, 60, 23, 170);
    }
    line(c, GLOVE2, 7.6, 20, 34, 28, 23, 30, 11);
    line(c, GLOVE, 5.8, 20, 34, 27.6, 23, 29.6, 11);
    path(c, GLOVE2, "M0.4 15 H25.8 C27 27 24 37 19.4 46 H4.4 C0.6 36 -0.6 25 0.4 15z");
    path(c, GLOVE, "M1.2 15 H24.4 C25.6 26 22.4 36 18 45 H6 C2 36 0.6 25 1.2 15z");
    [3.6, 9.8, 16, 22].forEach((x, i) => {
      const a = [-1.8, -4.4, 4.4, 5.4][i] * peek + (i - 1.5) * 3.4 * open,
        y = [-29, -35, -33, -23][i],
        p = [x, 18, x + a, -3, x + a * (1.5 + open * 0.5), y];
      if (open > 0.05) line(c, "#6d5f62", 3, p[4], y, p[4] + (i - 1.5) * 2.4 * open, y - 11 * open);
      line(c, GLOVE2, 7.4, ...p);
      line(c, GLOVE, 5.7, ...p);
    });
    for (const x of [7, 13, 19]) line(c, GLOVE2, 1, x, 22, x - 1, 33);
    rr(c, 2.6, 43, 18.6, 5, 2, GOLD2);
    c.restore();
  }
}
/** 작은 머리 (가운데가 0, 0, 앞이 오른쪽) */
function face(c: Ctx): void {
  path(c, FACE, "M-7 -3 C-7.4 5 -2 10.4 2.6 11.4 C7.2 9.8 9.4 4 8.8 -4 C8 -11 -6 -11 -7 -3z");
  path(c, "rgba(120,60,70,0.16)", "M-7 -3 C-7.4 5 -2 10.4 2.6 11.4 C-1 7 -3.4 2 -3.4 -6z");
  c.strokeStyle = INK;
  c.lineCap = "round";
  c.lineWidth = 1.1;
  for (const x of [0.4, 6.2]) {
    c.beginPath();
    c.arc(x, 0.2, 1.9, 0.3, Math.PI - 0.3);
    c.stroke();
  }
  line(c, INK, 0.7, -1.4, 0.8, -2.6, 1.5);
  line(c, HAIR2, 0.7, -1.4, -3, 0.6, -3.7, 2, -3.3);
  line(c, HAIR2, 0.7, 5, -3.3, 6.4, -3.7, 7.8, -3);
  path(c, LIP, "M1.4 6 Q2.8 5 3.6 5.6 Q4.6 5 5.8 6 Q3.8 8.6 1.4 6z");
  el(c, 2.4, 9, 0.3, 0.3, INK);
  path(c, HAIR, "M-9.6 4 C-12 -14 11.4 -16 10 -2.6 C8.4 -7 5.4 -9 2.6 -9.2 C-3 -7.4 -5.4 -2.4 -5.8 5 C-6 12 -6.6 18 -7.4 23 L-11.6 21 C-11 14 -10 9 -9.6 4z");
  path(c, HAIR2, "M-7.6 -6 C-4 -12.4 2 -12.6 5.6 -10.6 C1 -10.8 -4 -8.4 -7.6 -6z");
  hat(c, 0.4, -10.4, 1, 0.12);
}
function deadFace(c: Ctx, t: number): void {
  path(c, DEAD, "M-7 -3 C-7.4 5 -2.4 11.6 2.6 13.4 C7.6 11.6 9.4 4 8.8 -4 C8 -11 -6 -11 -7 -3z");
  for (const x of [0.2, 6.2]) {
    el(c, x, 0, 2, 2.7, PIT);
    el(c, x + 0.3, 0.2, 0.62, 0.62, "#fff");
    line(c, PIT, 0.7, x, 2, x - 0.2, 5.4);
  }
  // 귀까지 찢어진 웃음
  path(c, PIT, "M-3.4 4.4 Q3.4 9 8.8 3.6 Q7.4 11.4 3.2 11.6 Q-1.6 11.2 -3.4 4.4z");
  for (let q = 0; q < 5; q++) line(c, "#d8d2c4", 0.7, -0.8 + q * 1.9, 7 + (q % 4 ? 0.5 : 0), -0.6 + q * 1.8, 8.4 + (q % 4 ? 0.5 : 0));
  path(c, HAIR, "M-10 4 C-12.4 -14 12 -16 10.4 -2 C9 -7 6 -9 3.4 -9.2 C-2 -7.4 -4.4 -2.4 -5 5 C-5.6 14 -5 22 -7 31 L-12.6 28 C-11 18 -10.6 11 -10 4z");
  for (const [a, b, d] of [
    [1.6, 2.4, 20],
    [4.6, 3.4, 15],
    [9.2, 9, 24],
  ])
    line(c, HAIR, 1.1, a, -9, b, 2, b + Math.sin(t * 2 + a) * 0.8, d);
  hat(c, 0.2, -10.6, 1, 0.3);
}
/** near 0~1: 붙잡을 만큼 가까운가 (손가락이 더 벌어진다) */
export function drawUsher(c: Ctx, h: Thing, t: number, near = 0): void {
  const down = h.stun > 0,
    go = h.mode === "come" && !h.watched && h.stand <= 0 && !down,
    walk = Math.min(1, h.moving),
    boo = Math.max(0, Math.min(1, (BOO - h.boo) / 0.12, h.boo / 0.25)),
    shy = !go && !down && h.stand > 0 && h.boo <= 0,
    bare = go || down || boo > 0;
  // 다가올 때는 걸음마다 뚝뚝 끊긴다: 자리도 몸짓도 한 칸씩 건너뛴다
  const beat = Math.floor(h.step / 0.7),
    jerk = go ? (beat * 0.7 - h.step) * 20 : 0,
    r = (n: number) => {
      const q = Math.sin((beat + n) * 91.7) * 4371.3;
      return q - Math.floor(q) - 0.5;
    },
    s = go ? (beat % 2 ? 0.8 : -0.8) : Math.sin(h.step * 1.7),
    st = 4.4 * (go ? 0.9 : walk);
  c.scale(h.face, 1);
  c.translate(jerk, 0);
  el(c, 0, 0, 13, 3.2, "rgba(3,3,8,0.5)");
  const skin = bare ? DEAD : FACE;
  if (down) {
    c.translate(0, 24);
    c.save();
    c.beginPath();
    c.rect(-60, -140, 120, 116);
    c.clip();
  }
  // 구두와 발목, 좁고 긴 치마
  for (const [q, x] of [
    [-1, -2.4],
    [1, 2.8],
  ] as const) {
    const a = x + q * s * st;
    line(c, q < 0 ? DEAD2 : skin, 2.8, x + (a - x) * 0.6, -14, a, -4);
    path(c, PIT, `M${a - 2.6} 0 L${a - 2.2} -4.4 Q${a} -5.6 ${a + 2} -4 L${a + 6.4} -1 V0 H${a + 1} L${a - 1} -2 L${a - 1.6} 0z`);
  }
  const w = s * 1.5 * (go ? 1 : walk);
  path(c, COAT2, `M-5.4 -47 H5.6 C9.4 -37 9 -24 ${7.8 + w} -10 H${-7.2 + w} C-8.6 -24 -9.4 -37 -5.4 -47z`);
  path(c, COAT, `M-1.4 -47 H5.6 C9.4 -37 9 -24 ${7.8 + w} -10 H${0.6 + w} C-0.6 -24 -0.4 -37 -1.4 -47z`);
  path(c, GOLD2, `M${-7.3 + w} -12 H${7.9 + w} V-10 H${-7.2 + w}z`);
  if (down) {
    c.restore();
  }
  c.translate(0, -46);
  const lean = shy ? 0.16 + Math.sin(t * 1.3) * 0.014 : down ? 0.75 : go ? 0.1 + r(1) * 0.1 : 0.03;
  c.rotate(lean);
  // 등 뒤로 늘어진 긴 머리
  const fall = down ? -0.5 : -lean * 0.7;
  c.save();
  c.translate(-1, -34);
  c.rotate(fall);
  path(c, HAIR, `M-9 -2 C-12 12 -13 26 ${-11 + w} 38 L${-3 + w} 40 C-1 26 2 12 4 2z`);
  c.restore();
  // 두 팔꿈치를 들어 손을 얼굴에 댄다 (손목은 고개를 따라간다)
  const nod = shy ? 0.24 : down ? 0.6 : go ? 0.26 + r(2) * 0.34 : boo ? -0.12 : 0.08,
    wrist = (x: number, y: number): [number, number] => [
      0.6 + x * Math.cos(nod) - (y - 9.4) * Math.sin(nod),
      -26 + x * Math.sin(nod) + (y - 9.4) * Math.cos(nod),
    ];
  if (down) line(c, COAT2, 4, -5.6, -18, -8, -8, -0.6, -1.4);
  else line(c, COAT2, 4, -5, -18, -9 - boo * 5, -9 - boo * 4, ...wrist(0.4 - boo * 9, 13 - boo * 2));
  path(c, skin === FACE ? FACE2 : DEAD2, "M-2 -27 H3.4 L4 -19 H-2.6z");
  path(c, COAT, "M-7 -19.6 Q0 -22.6 7.4 -19.6 C7.8 -12 5.2 -8 5.6 1.4 H-5.4 C-5 -8 -7.8 -12 -7 -19.6z");
  path(c, COAT2, "M-7 -19.6 L-3 -21.4 C-3.4 -12 -2.4 -6 -2.4 1.4 H-5.4 C-5 -8 -7.8 -12 -7 -19.6z");
  path(c, GLOVE, "M-2.8 -21.4 L0.9 -14.6 L4.6 -21.3 L2.6 -22.4 L0.8 -19 L-0.8 -22.4z");
  for (let q = 0; q < 3; q++) el(c, 1.2, -11.6 + q * 4, 0.9, 0.9, GOLD);
  rr(c, -5.5, -0.6, 11.2, 2, 0.8, GOLD2);
  for (const a of [-7.6, 4]) rr(c, a, -20.8, 4, 1.8, 0.8, GOLD);
  c.save();
  c.translate(0.6, -26);
  c.rotate(nod);
  c.translate(0, -9.4);
  if (bare) deadFace(c, t);
  else face(c);
  c.restore();
  if (down) {
    line(c, COAT, 4.2, 6, -17.6, 11, -8, 14, 2);
    el(c, 14, 3, 2.4, 2, GLOVE);
    return;
  }
  line(c, COAT3, 4.2, 6, -17.6, 12.4 + boo * 5, -8.6 - boo * 5, ...wrist(6.2 + boo * 9, 13 - boo * 2));
  c.save();
  c.translate(0.6, -26);
  c.rotate(nod);
  c.translate(3.3, -9.4);
  // 벌어진 손가락 사이: 어둠과 부릅뜬 눈
  const peek = h.peek * (1 + near * 0.3);
  if (peek > 0.05 && !boo)
    for (const q of [-2.9, 2.9]) {
      el(c, q, 0, 2, 4.4, PIT);
      el(c, q, 0, 1.15, 1.5, "#fff");
      el(c, q + 0.25, 0.1, 0.45, 0.6, PIT);
    }
  c.scale(0.25, 0.28);
  hands(c, peek, boo);
  c.restore();
}
/** 어둠 속에서 먼저 보이는 두 눈의 자리 (다가올 때만) */
export const usherEyes = (h: Thing): { x: number; y: number } | null =>
  h.mode === "come" && !h.watched && h.stand <= 0 && h.stun <= 0 && !h.inside
    ? { x: h.x + h.face * (10 + (Math.floor(h.step / 0.7) * 0.7 - h.step) * 20), y: h.y - 79 }
    : null;

const FACE_PATH = "M-29 -14 C-30 12 -20 35 0 45 C20 35 30 12 29 -14 C27 -42 -27 -42 -29 -14z";
function shoulders(c: Ctx, skin: string): void {
  path(c, HAIR, "M-43 -16 C-46 -66 46 -66 43 -16 C46 26 50 78 45 140 H-45 C-50 78 -46 26 -43 -16z");
  path(c, skin, "M-10 28 H10 C10 50 14 58 26 64 L0 92 L-26 64 C-14 58 -10 50 -10 28z");
  path(c, COAT2, "M-74 140 C-72 84 -44 72 -24 62 L0 96 L24 62 C44 72 72 84 74 140z");
  path(c, COAT, "M0 96 L24 62 C44 72 72 84 74 140 H0z");
  path(c, GLOVE, "M-24 62 L0 96 L24 62 L30 68 L0 110 L-30 68z");
  for (const a of [-60, 38]) rr(c, a, 76, 22, 6, 3, GOLD2);
  el(c, 0, 106, 4, 4, GOLD);
}
/** 손 뒤의 고운 얼굴 (어둠에 잠겨 손가락 사이로만 비친다) */
function lady(c: Ctx): void {
  shoulders(c, FACE2);
  path(c, FACE, FACE_PATH);
  path(c, "rgba(110,50,66,0.17)", "M-29 -14 C-30 12 -20 35 0 45 C-13 28 -19 8 -17 -36 C-25 -31 -28 -24 -29 -14z");
  el(c, -16, 14, 7, 4, "rgba(200,90,100,0.16)");
  el(c, 16, 14, 7, 4, "rgba(200,90,100,0.16)");
  for (const q of [-1, 1]) {
    c.save();
    c.translate(q * 12.4, -1);
    c.scale(q, 1);
    path(c, HAIR2, "M-7.4 -11.4 Q1 -16.4 9.6 -10.4 Q1 -14 -7.4 -11.4z");
    c.restore();
  }
  path(c, "rgba(130,70,76,0.35)", "M-1 4 Q3.4 13 3.6 15.4 Q0 18 -3.6 15.6 Q0.6 15.6 1 13z");
  path(c, LIP, "M-9.4 24.4 Q-4 21.4 0 23.4 Q4 21.4 9.4 24.4 Q4 32.4 0 32 Q-4 32.4 -9.4 24.4z");
  line(c, "#5d0f1c", 1, -9.8, 24, -4, 26, 0, 25.6, 4, 26, 9.8, 24);
  el(c, 11.6, 33.4, 0.9, 0.9, INK);
  path(c, HAIR, "M-44 -12 C-46 -66 4 -64 4 -44 C-10 -38 -25 -24 -28 4 C-30 40 -36 84 -37 124 L-50 124 C-48 76 -47 30 -44 -12z");
  path(c, HAIR, "M44 -12 C46 -66 -4 -64 3 -44 C14 -38 25 -24 28 4 C30 40 36 84 37 124 L50 124 C48 76 47 30 44 -12z");
  path(c, HAIR2, "M-34 -30 C-26 -50 -12 -54 -4 -50 C-16 -46 -26 -40 -34 -30z");
  hat(c, 7, -50, 3.3, 0.13);
}
/** 본얼굴: 눈구멍이 비었고 턱이 빠져 내려온다. jaw 0~1 */
function ghoul(c: Ctx, jaw: number, t: number): void {
  const j = jaw * 34;
  shoulders(c, DEAD2);
  path(c, DEAD, `M-29 -14 C-31 14 -24 ${36 + j} 0 ${48 + j} C24 ${36 + j} 31 14 29 -14 C27 -42 -27 -42 -29 -14z`);
  path(c, "rgba(30,24,40,0.3)", `M-29 -14 C-31 14 -24 ${36 + j} 0 ${48 + j} C-16 ${30 + j} -22 8 -17 -36 C-25 -31 -28 -24 -29 -14z`);
  // 움푹 꺼진 눈구멍, 그 안의 점 하나. 검은 눈물이 흘러내린다
  for (const q of [-1, 1]) {
    el(c, q * 12.6, 0, 11, 13.6, "rgba(40,26,40,0.55)");
    el(c, q * 12.6, 0, 8.4, 11.2, PIT);
    path(c, PIT, `M${q * 12.6 - 3} 8 L${q * 12.6 - 1.6} ${30 + j * 0.5} L${q * 12.6 + 1} 10 L${q * 14.6 + 1} ${21 + j * 0.3} L${q * 12.6 + 5} 7z`);
    el(c, q * 12.2 + Math.sin(t * 61) * 0.4, 1, 1.7, 1.7, "#fff");
  }
  line(c, DEAD2, 1, -1.6, 13, -2.6, 16);
  line(c, DEAD2, 1, 2, 13, 3, 16);
  // 귀까지 찢어진 입
  path(c, "#4d0d17", `M-26 15 Q-12 23 0 22.4 Q12 23 26 15 C24 ${32 + j} 12 ${43 + j} 0 ${43 + j} C-12 ${43 + j} -24 ${32 + j} -26 15z`);
  path(c, PIT, `M-22.6 19.4 Q-11 25 0 24.6 Q11 25 22.6 19.4 C20 ${30 + j} 10 ${39.6 + j} 0 ${39.6 + j} C-10 ${39.6 + j} -20 ${30 + j} -22.6 19.4z`);
  for (let q = 0; q < 9; q++) {
    const x = -15.4 + q * 3.86,
      y = 24.2 - Math.abs(q - 4) * 0.5,
      l = 4.6 + ((q * 7) % 4);
    path(c, "#cfc6b0", `M${x - 1.5} ${y} H${x + 1.5} L${x + ((q % 3) - 1) * 0.6} ${y + l}z`);
  }
  for (let q = 0; q < 7; q++) {
    const x = -9.6 + q * 3.2,
      y = 38.4 + j - Math.abs(q - 3) * 1.3;
    path(c, "#a79e8a", `M${x - 1.3} ${y} H${x + 1.3} L${x} ${y - 3.6 - (q % 2) * 2}z`);
  }
  for (const [a, b, d] of [
    [-20, -31, 1],
    [21, 26, -1],
    [-7, -13, 1],
    [15, 12, -1],
  ])
    line(c, "rgba(70,60,78,0.5)", 0.8, a, -20, a + d * 3, -13, b, -5);
  path(c, HAIR, "M-44 -12 C-46 -68 6 -66 4 -44 C-8 -38 -20 -24 -22 -4 C-27 14 -31 40 -28 66 C-32 90 -30 110 -36 130 L-54 130 C-50 76 -48 30 -44 -12z");
  path(c, HAIR, "M44 -12 C46 -68 -4 -66 3 -44 C16 -38 24 -22 25 0 C30 20 28 44 33 66 C30 92 38 110 38 130 L54 130 C50 76 48 30 44 -12z");
  for (const [a, b, d, w] of [
    [-5, -8, 40, 2],
    [2, 5, 62, 1.6],
    [9, 21, 58, 2.2],
    [-12, -22, 74, 1.8],
    [4, 1, 24, 1],
  ])
    line(c, HAIR, w, a * 0.5, -46, a, -14, b + Math.sin(t * 9 + a) * 1.2, d + j * 0.4);
  hat(c, 13, -49, 3.3, 0.42);
}
/** 붙잡힌 순간 (p 0~1): 두 손으로 얼굴을 가리고 있다 → 손가락이 벌어지고 그 사이로 본다 → 등불이 깜빡 꺼진다 → 손을 활짝 펼치며 본얼굴이 덮친다 → 어둠 */
export function drawGreet(c: Ctx, w: number, h: number, p: number, t: number): void {
  c.fillStyle = "#050307";
  c.fillRect(0, 0, w, h);
  if ((p > 0.36 && p < 0.45) || p > 0.82) return;
  const z = Math.min(w, h),
    rush = p >= 0.45,
    k = Math.min(1, Math.max(0, (p - 0.45) / 0.3)),
    e = 1 - (1 - k) ** 3,
    u = rush ? (z / 118) * (1.5 + e * 1.55) : (z / 118) * (1 + p * 0.22),
    shake = rush ? z * 0.012 : 0;
  drawGlowImage(
    c,
    rush
      ? glowImage([
          [0, "rgba(120,130,150,0.5)"],
          [0.6, "rgba(50,50,70,0.3)"],
          [1, "rgba(16,14,26,0)"],
        ])
      : glowImage([
          [0, "rgba(150,70,50,0.45)"],
          [0.6, "rgba(70,26,32,0.25)"],
          [1, "rgba(30,10,16,0)"],
        ]),
    w / 2,
    h * 0.5,
    z * 0.85,
    1,
  );
  c.save();
  c.translate(w / 2 + Math.sin(t * 83) * shake, h * (rush ? 0.44 : 0.5) + Math.cos(t * 71) * shake);
  c.scale(u, u);
  c.rotate(rush ? -0.34 + Math.sin(t * 57) * 0.04 : p > 0.22 ? 0.07 : 0.02);
  c.translate(0, rush ? -8 - e * 6 : 4);
  if (rush) ghoul(c, Math.min(1, 0.25 + e), t);
  else {
    lady(c);
    el(c, 0, 2, 27, 37, "rgba(12,5,14,0.72)");
    for (const q of [-12.4, 12.4]) {
      el(c, q, -1, 6.4, 7, "#f6f1ec");
      el(c, q + Math.sin(t * 47) * 0.25, -0.6, 2.1, 2.3, PIT);
    }
  }
  const ease = (a: number, d: number) => {
    const n = Math.max(0, Math.min(1, (p - a) / d));
    return n * n * (3 - 2 * n);
  };
  hands(c, rush ? 1 : ease(0.15, 0.1), ease(0.46, 0.13), true);
  c.restore();
  drawGlowImage(
    c,
    glowImage([
      [0, "rgba(2,2,6,0)"],
      [0.45, "rgba(2,2,6,0.08)"],
      [0.8, "rgba(2,2,6,0.82)"],
      [1, "rgba(2,2,6,0)"],
    ]),
    w / 2,
    h * 0.5,
    Math.max(w, h) * 0.72,
  );
}
