import { drawBaked } from "./bake";
import { drawGlowImage, glowImage } from "./glow";
import type { LightSpot } from "./lights";
import { box, type Ctx, fill, line, oval, TAU } from "./paint";
import { GRADES } from "./prizeart";
import type { Vec } from "./types";
import { GOLD, LEAF, RED, RED_DARK, WHITE } from "./xmasart";

/** 뽑기 기계와 찌 모양 캡슐 (창 장면 gachascene.ts 와 광장 기계가 같은 그림). 어항 속에 캡슐이 남은 수만큼 떠 있다 */
/** 어항 가운데 (기계 발밑 기준) · 반지름 */
const BOWL = { y: -160, r: 66 };
/** 캡슐이 나오는 구멍 · 떨어지는 자리 */
export const HOLE = { x: 24, y: -52 };
export const TRAY = { x: 38, y: -9 };
/** 캡슐 떠 있는 자리 (어항 가운데 기준, 아래부터 채운다. 상품과 상관없다: 무엇이 빠졌는지 알 수 없게) */
const FLOATS = [[0, 38], [-27, 38], [27, 38], [-14, 15], [14, 15], [-41, 15], [41, 15], [0, -8], [-27, -8], [27, -8]];
/** 광장 기계 캡슐의 등급 색 (FLOATS 순서): 보여 주기만 하는 색이라 상품과 상관없고, 같은 색이 붙지 않게 섞었다 */
const SHOWN = [3, 0, 1, 2, 0, 1, 3, 1, 0, 2];
/** 어항 속·굴러 나올 때 캡슐 반지름 */
export const CAPSULE_R = 12.5;

/** 찌 모양 캡슐: 위는 등급 색, 아래는 흰색. open 0~1 이면 위아래로 벌어진다 */
export function capsule(c: Ctx, x: number, y: number, r: number, grade: number, angle: number, open = 0) {
  const { main, dark } = GRADES[grade];
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  for (const top of [false, true]) {
    c.save();
    c.translate(0, (top ? -1 : 1) * open * r * 2.4);
    c.rotate((top ? -1 : 1) * open * 0.5);
    if (top) box(c, -r * 0.17, -r * 1.3, r * 0.34, r * 0.5, r * 0.12, dark);
    c.fillStyle = top ? main : "#fffaf0";
    c.beginPath();
    c.arc(0, 0, r, top ? Math.PI : 0, top ? TAU : Math.PI);
    c.fill();
    if (top) box(c, -r, -r * 0.16, r * 2, r * 0.2, r * 0.06, dark);
    if (top) oval(c, -r * 0.42, -r * 0.52, r * 0.24, r * 0.14, "rgba(255,255,255,0.8)");
    c.restore();
  }
  c.restore();
}

/**
 * 등급을 모르는 캡슐: 찌 모양 캡슐에 딱 붙은 얇은 검은 반투명 비닐, 앞에 ? (시안 gacha-wrap 에서 옮김).
 * 속 캡슐은 등급과 상관없이 늘 같은 회색이라 비쳐 보여도 등급을 알 수 없다
 */
const INSIDE = { main: "#a9a4bd", dark: "#7f7a96", base: "#fffaf0" };
const FILM = "rgba(40,36,54,0.26)";
/** 캡슐 꼭지까지 따라가는 비닐 (반지름 1 기준) */
const SHAPE = "M-0.3 -1.06 Q-0.36 -1.48 0 -1.48 Q0.36 -1.48 0.3 -1.06 A1.1 1.1 0 1 1 -0.3 -1.06Z";
const MARK = "M-0.3 -0.22 Q-0.3 -0.56 0.02 -0.56 Q0.36 -0.54 0.33 -0.22 Q0.3 0.02 0.02 0.12 V0.26";

export function hidden(c: Ctx, x: number, y: number, r: number, angle: number, alpha = 1) {
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.rotate(angle);
  c.scale(r, r);
  // 속 캡슐: capsule 과 같은 모양
  oval(c, 0, 0, 1, 1, INSIDE.base);
  box(c, -0.17, -1.3, 0.34, 0.5, 0.12, INSIDE.dark);
  c.fillStyle = INSIDE.main;
  c.beginPath();
  c.arc(0, 0, 1, Math.PI, TAU);
  c.fill();
  box(c, -1, -0.16, 2, 0.2, 0.06, INSIDE.dark);
  // 비닐 · 꼭지에서 잡힌 주름 · 비친 빛
  fill(c, SHAPE, FILM);
  line(c, "M-0.2 -1 Q-0.36 -0.86 -0.42 -0.72 M0.2 -1 Q0.36 -0.86 0.42 -0.72", "rgba(255,255,255,0.28)", 0.06);
  line(c, "M-0.86 -0.3 Q-0.8 -0.62 -0.56 -0.8", "rgba(255,255,255,0.6)", 0.12);
  line(c, "M0.88 0.3 Q0.8 0.62 0.54 0.82", "rgba(255,255,255,0.25)", 0.08);
  // ? 는 밝은 아래쪽에서도 읽히게 어두운 테를 두른다
  line(c, MARK, "#56506a", 0.36);
  oval(c, 0.02, 0.58, 0.2, 0.2, "#56506a");
  line(c, MARK, "#fff6e2", 0.2);
  oval(c, 0.02, 0.58, 0.12, 0.12, "#fff6e2");
  c.restore();
}

/** 뚜껑에 푹 씌운 산타모자: 끝이 왼쪽으로 처진다 */
function santaHat(c: Ctx) {
  const y = BOWL.y - BOWL.r;
  c.save();
  c.translate(0, y);
  fill(c, "M32 -2 Q28 -30 0 -31 Q-36 -32 -50 -6 Q-38 -12 -31 -2Z", RED);
  fill(c, "M32 -2 Q28 -30 0 -31 Q20 -22 18 -2Z", RED_DARK);
  oval(c, -51, -1, 9.5, 9.5, "#dfe7ee");
  oval(c, -52, -2.4, 8.4, 8.2, WHITE);
  box(c, -39, -8, 78, 18, 9, "#dfe7ee");
  box(c, -39, -9, 78, 15, 7.5, WHITE);
  c.restore();
}
/** 테마마다 기계 색 (gacha.ts THEMES 순서): 몸통 · 그늘 · 테와 뚜껑 · 손잡이 · 손잡이와 구멍 둘레 · 은은한 빛 · 뚜껑에 얹는 장식 */
type Paint = { body: string; shade: string; trim: string; knob: string; ring: string; light: string; dress?: (c: Ctx) => void };
const PAINT: readonly Paint[] = [
  { body: "#ffb27d", shade: "#e0864c", trim: "#b98250", knob: "#e85d6a", ring: "#e6d3ab", light: "#ffc46b" },
  { body: "#2f978c", shade: "#1f7a72", trim: "#f4c552", knob: "#9a76f5", ring: "#f0d592", light: "#a98bff" },
  { body: RED, shade: RED_DARK, trim: WHITE, knob: LEAF, ring: GOLD, light: "#ffc86b", dress: santaHat },
];

/** 어항 기계 (0, 0 = 발밑). theme: 색을 정하는 테마 번호, left: 남은 캡슐 수, swirl: 물이 돈 각도, turn: 손잡이 각도, shown: 캡슐 색 (없으면 ? 비닐로 등급을 숨긴다) */
export function machine(c: Ctx, theme: number, t: number, left: number, swirl: number, turn: number, shown?: readonly number[]) {
  const { body, shade, trim, knob, ring, dress } = PAINT[theme];
  oval(c, 0, 0, 76, 10, "rgba(120,80,40,0.22)");
  // 몸통 · 앞판
  box(c, -60, -98, 120, 96, 18, shade);
  box(c, -60, -98, 120, 88, 18, body);
  box(c, -47, -86, 94, 66, 14, "#fff8e6");
  // 나오는 구멍
  oval(c, HOLE.x, HOLE.y, 18, 18, ring);
  oval(c, HOLE.x, HOLE.y, 14.5, 14.5, "#7a5238");
  // 손잡이
  c.save();
  c.translate(-22, -53);
  oval(c, 0, 0, 17, 17, ring);
  c.rotate(turn);
  box(c, -15, -4.5, 30, 9, 4.5, knob);
  oval(c, 0, 0, 5, 5, "#fffaf0");
  c.restore();

  // 어항: 유리 · 물 · 캡슐 · 비친 빛
  c.save();
  c.translate(0, BOWL.y);
  oval(c, 0, 0, BOWL.r, BOWL.r, "#eefafd");
  c.save();
  c.beginPath();
  c.arc(0, 0, BOWL.r - 3, 0, TAU);
  c.clip();
  c.fillStyle = "#a5def0";
  c.beginPath();
  c.moveTo(-BOWL.r, -4);
  for (let x = -BOWL.r; x < BOWL.r; x += 22) c.quadraticCurveTo(x + 11, -10 + Math.sin(t * 2 + x) * 3, x + 22, -4);
  c.lineTo(BOWL.r, BOWL.r);
  c.lineTo(-BOWL.r, BOWL.r);
  c.fill();
  c.restore();
  const cos = Math.cos(swirl);
  const sin = Math.sin(swirl);
  for (const [i, [fx, fy]] of FLOATS.slice(0, left).entries()) {
    // 소용돌이 가운데는 물속 (0, 14)
    const x = fx * cos - (fy - 14) * sin;
    const y = fx * sin + (fy - 14) * cos + 14 + Math.sin(t * 2.1 + i * 1.7) * 2;
    c.save();
    c.translate(x, y);
    c.rotate(Math.sin(t * 1.3 + i * 2) * 0.22 + swirl);
    if (shown) capsule(c, 0, 0, CAPSULE_R, shown[i], 0);
    else drawBaked(c, "gacha-hidden", { x: -16, y: -21, w: 32, h: 37 }, (b) => hidden(b, 0, 0, CAPSULE_R, 0));
    c.restore();
  }
  c.strokeStyle = "rgba(255,255,255,0.9)";
  c.lineWidth = 5;
  c.lineCap = "round";
  c.beginPath();
  c.arc(0, 0, BOWL.r - 11, Math.PI * 1.1, Math.PI * 1.36);
  c.stroke();
  c.restore();
  // 받침 테 · 뚜껑
  box(c, -52, -106, 104, 14, 7, trim);
  if (dress) return dress(c);
  box(c, -34, BOWL.y - BOWL.r - 5, 68, 13, 6.5, trim);
  oval(c, 0, BOWL.y - BOWL.r - 10, 8, 8, knob);
}

/** 광장 기계 (발밑 가운데 x, y): 창의 기계를 줄여 한 번 굽는다. 캡슐은 다 든 모습이고 멀리서 눈에 띄게 등급 색 그대로. 둘레와 어항이 테마 색으로 은은하게 빛난다 (구운 빛, 밤에는 gachaLights 가 어둠을 걷는다) */
const WORLD_SCALE = 0.42;
const BOWL_UP = -BOWL.y * WORLD_SCALE;
/** 밤에 기계 둘레 어둠을 걷는 불빛 (render.ts STILL_LIGHTS): 어항 · 앞바닥 */
export const gachaLights = ({ x, y }: Vec): LightSpot[] => [[{ x, y: y - BOWL_UP }, 92, 0.6, true], [{ x, y: y - 10 }, 120, 0.28]];
/** t: 빛이 숨 쉬는 시각 (움직임을 줄이면 0) */
export function drawWorldGacha(ctx: Ctx, x: number, y: number, theme: number, t: number) {
  const { light } = PAINT[theme];
  const breath = 0.8 + 0.2 * Math.sin(t * 1.6 + theme * 2);
  drawGlowImage(ctx, glowImage([[0, `${light}d0`], [0.45, `${light}70`], [1, `${light}00`]]), x, y - BOWL_UP + 6, 76, breath);
  drawBaked(ctx, `gacha-${theme}`, { x: x - 34, y: y - 108, w: 68, h: 114 }, (c) => {
    c.save();
    c.translate(x, y);
    c.scale(WORLD_SCALE, WORLD_SCALE);
    machine(c, theme, 0, SHOWN.length, 0, 0, SHOWN);
    c.restore();
  });
  drawGlowImage(ctx, glowImage([[0, "#ffffff70"], [0.6, `${light}38`], [1, `${light}00`]]), x, y - BOWL_UP, 34, breath * 0.6);
}
