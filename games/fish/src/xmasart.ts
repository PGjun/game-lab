import { drawBaked } from "./bake";
import type { HatArt } from "./costumeart";
import type { OutfitArt } from "./kid";
import { at, type Ctx, fill, line, oval, path, TAU } from "./paint";

/**
 * 크리스마스 뽑기의 옷·머리 장식 그림 (gacha.ts, 시안 gacha-preview 에서 옮김). 번호는 costumeart.ts, 이름은 shop.ts.
 * 사탕 낚싯대는 rodart.ts, 선물 썰매는 fxart.ts, 방울 양갈래 kidhair.ts, 산타 수염 kidbeard.ts.
 * 이미 선물로 준 장식(루돌프 뿔·눈사람 얼굴·산타모자, hats.ts)과 짝이 맞는다. 광장 트리와 선물상자는 christmasArt.ts
 */
export const RED = "#dc3f47";
export const RED_DARK = "#b02f3b";
export const WHITE = "#fffdf6";
export const GREEN = "#2f7f5c";
export const GOLD = "#f7c64b";
export const GOLD_DARK = "#d1973a";
/** 초록 리본 */
export const LEAF = "#3f9d72";

// ---------- 같이 쓰는 조각 ----------
/** 여섯 갈래 눈꽃 선 (크기 r) */
function flake(c: Ctx, x: number, y: number, r: number, color: string, width: number) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 - Math.PI / 2;
    const p = (k: number, off: number) => [x + Math.cos(a) * r * k - Math.sin(a) * r * off, y + Math.sin(a) * r * k + Math.cos(a) * r * off] as const;
    c.moveTo(x, y);
    c.lineTo(...p(1, 0));
    c.moveTo(...p(0.88, 0.27));
    c.lineTo(...p(0.6, 0));
    c.lineTo(...p(0.88, -0.27));
  }
  c.stroke();
}
/** 흩날리는 눈꽃 (구운 한 장): 눈밭에서도 보이게 파란 테 */
export function snowflake(c: Ctx, x: number, y: number, turn: number) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  drawBaked(c, "xmas-flake", { x: -4.5, y: -4.5, w: 9, h: 9 }, (b) => {
    flake(b, 0, 0, 3.3, "#8cc6ec", 1.7);
    flake(b, 0, 0, 3.3, "#ffffff", 0.85);
  });
  c.restore();
}
/** 작은 눈 알갱이: 눈밭에서도 보이게 옅은 파란 테 */
export function snow(c: Ctx, x: number, y: number, r: number) {
  oval(c, x, y, r + 0.35, r + 0.35, "#b9d9ee");
  oval(c, x, y, r, r, "#ffffff");
}
/** 전구 색: [켜짐, 꺼짐] */
const BULBS = [["#ff5d5d", "#a83e48"], ["#ffd75e", "#b98f3c"], ["#6fc3ff", "#4a7fae"], ["#ff9fd0", "#b0688f"]];
/** 전구 하나: 차례(i)대로 켜지고, 켜지면 둘레가 은은하게 (흐림 없이 옅은 동그라미) */
export function bulb(c: Ctx, x: number, y: number, r: number, i: number, t: number) {
  const on = Math.floor(t * 2.6 + i) % 4 !== 0;
  const [lit, off] = BULBS[i % BULBS.length];
  if (on) {
    c.save();
    c.globalAlpha *= 0.3;
    oval(c, x, y, r * 1.8, r * 1.8, lit);
    c.restore();
  }
  oval(c, x, y, r, r, on ? lit : off);
  if (on) oval(c, x - r * 0.3, y - r * 0.35, r * 0.35, r * 0.35, "#ffffff");
}
/** 흰 사탕에 비스듬한 빨간 줄 (길 d): 굵은 흰 선 위에 끊긴 빨간 선 */
export function cane(c: Ctx, d: string, width: number, stripe: number) {
  line(c, d, RED_DARK, width + 1);
  line(c, d, WHITE, width);
  c.save();
  c.setLineDash([stripe, stripe]);
  c.lineCap = "butt";
  c.strokeStyle = RED;
  c.stroke(path(d));
  c.restore();
}
/** 리본 (매듭이 0, 0). sway: 늘어진 끈이 흔들리는 만큼 */
export function bow(c: Ctx, s: number, color: string, dark: string, sway: number) {
  c.save();
  c.scale(s, s);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.save();
    c.rotate(sway * side);
    fill(c, "M0 0 L4.2 6.4 L2.4 6.2 L1.4 7.6 L-0.4 0.6Z", dark);
    c.restore();
    fill(c, "M0 0 Q3 -4.6 6 -3.2 Q7.2 0 6 3 Q3 3.4 0 0Z", color);
    line(c, "M1.4 0 L3.6 -0.6", dark, 0.8);
    c.restore();
  }
  oval(c, 0, 0, 1.6, 1.6, dark);
  c.restore();
}

// ---------- 보통: 눈꽃 스웨터 ----------
export const SNOW_SWEATER: OutfitArt = {
  top: GREEN, sleeve: GREEN, legs: "#7a5a48",
  deco: (c, x, ty) => at(c, x, ty, () => {
    flake(c, 0, 7.4, 3.9, WHITE, 1.05);
    for (const s of [-1, 1]) for (const [dx, dy] of [[6.3, 5], [6.6, 9.6]]) oval(c, s * dx, dy, 0.65, 0.65, WHITE);
    // 밑단 뜨개 띠 · 도톰하게 접은 목
    fill(c, "M-8.9 11.9 H8.9 Q8.6 15 4 15 H-4 Q-8.6 15 -8.9 11.9Z", WHITE);
    line(c, "M-7.6 14.1 L-5.7 12.7 L-3.8 14.1 L-1.9 12.7 L0 14.1 L1.9 12.7 L3.8 14.1 L5.7 12.7 L7.6 14.1", RED, 1);
    fill(c, "M-6.2 -0.2 H6.2 Q7 1.6 6.2 3.2 Q0 5 -6.2 3.2 Q-7 1.6 -6.2 -0.2Z", WHITE);
  }),
};

// ---------- 귀함: 루돌프 옷 · 눈사람 옷 · 지팡이 사탕 머리핀 ----------
const DEER = "#ab7449";
const DEER_DARK = "#87573a";
const DEER_PALE = "#f8e5c8";
/** 짧은 꼬리를 살랑거리고 목방울이 흔들린다 */
export const RUDOLPH_SUIT: OutfitArt = {
  top: DEER, sleeve: DEER, legs: "#5a3b2c", flare: "short",
  deco: (c, x, ty, _col, t) => at(c, x, ty, () => {
    c.save();
    c.translate(8.8, 12);
    c.rotate(Math.sin(t * 7) * 0.24 * (t % 3 < 1.6 ? 1 : 0.25));
    fill(c, "M-1.6 2 Q-1 -3.4 4.4 -6 Q8.6 -5.6 7.6 -1 Q5.4 3.6 -1.6 2Z", DEER_DARK);
    fill(c, "M1.4 1.6 Q3 -1.8 7.2 -2 Q6 2.6 1.4 1.6Z", WHITE);
    c.restore();
    oval(c, 0, 9.2, 6.3, 6.4, DEER_PALE);
    for (const s of [-1, 1]) oval(c, s * 8, 6.4, 0.9, 0.9, DEER_PALE);
    // 빨간 목줄과 금방울
    fill(c, "M-6.6 -0.2 H6.6 Q7.4 1.6 6.6 3.2 Q0 5.2 -6.6 3.2 Q-7.4 1.6 -6.6 -0.2Z", RED);
    c.translate(0, 3.6);
    c.rotate(Math.sin(t * 4) * 0.28);
    c.scale(1.2, 1.2);
    oval(c, 0, 2.8, 2.7, 2.7, GOLD);
    line(c, "M-2.4 3 Q0 4.2 2.4 3", GOLD_DARK, 0.8);
    oval(c, 0, 4.5, 0.75, 0.75, "#7a5226");
    oval(c, -0.9, 1.8, 0.7, 0.7, "#fff3c4");
  }),
};

const SNOW = "#fcfeff";
/** 팔까지 하얀 둥근 눈덩이 몸, 목도리 끝이 나부낀다 */
export const SNOWMAN_SUIT: OutfitArt = {
  top: SNOW, sleeve: "#e6f0f8", legs: "#d3e2ef",
  deco: (c, x, ty, _col, t) => at(c, x, ty, () => {
    oval(c, 0, 8.8, 12.2, 9, "#cfe0ee");
    oval(c, -0.4, 8, 11.7, 8.6, SNOW);
    for (const y of [8.2, 12.4]) {
      oval(c, 0, y, 1.35, 1.35, "#433b45");
      oval(c, -0.4, y - 0.4, 0.4, 0.4, "#9a94a4");
    }
    // 목도리 끝 · 두른 자락
    c.save();
    c.translate(3.8, 3);
    c.rotate(-0.08 + Math.sin(t * 2.8) * 0.13);
    fill(c, "M-2.2 0 H2.2 L2.8 9 H-2.6Z", RED);
    line(c, "M-2.2 3 H2.2 M-2.3 6 H2.4", WHITE, 1.1);
    line(c, "M-2 9.2 V10.8 M0.1 9.2 V10.8 M2.2 9.2 V10.8", RED_DARK, 1);
    c.restore();
    fill(c, "M-7.2 -0.6 H7.2 Q8.4 1.8 7.2 4 Q0 6.4 -7.2 4 Q-8.4 1.8 -7.2 -0.6Z", RED);
    line(c, "M-4.6 0 L-5.2 4.4 M-0.6 0.4 V5 M3.4 0.2 L3.8 4.6", WHITE, 1.2);
  }),
};

export const CANE_PIN: HatArt = {
  draw: (c, x, hy, t) => at(c, x + 12.6, hy - 12.6, () => {
    c.rotate(0.42 + Math.sin(t * 1.8) * 0.05);
    cane(c, "M0 9 V-3.4 A3.7 3.7 0 0 0 -7.4 -3.4 V-1.6", 3, 2.3);
    c.translate(0, 3.2);
    bow(c, 0.95, LEAF, GREEN, Math.sin(t * 3.4) * 0.2);
  }),
};

// ---------- 아주 귀함: 전구 리스 머리띠 ----------
/** 머리 위로 둥글게 두른 자리 (k 0 왼쪽 ~ 1 오른쪽) */
const arch = (k: number): [number, number] => {
  const a = Math.PI * (1.1 + k * 0.8);
  return [Math.cos(a) * 17, Math.sin(a) * 16.4 - 1.4];
};
const WREATH = Array.from({ length: 15 }, (_, i) => ({ at: arch(i / 14), turn: Math.PI * (0.6 + (i / 14) * 0.8) }));
const WREATH_BULBS = Array.from({ length: 7 }, (_, i) => arch((i + 0.5) / 7));
export const WREATH_BAND: HatArt = {
  draw: (c, x, hy, t) => at(c, x, hy, () => {
    // 잎 뭉치 두 겹 → 전구 → 리본
    drawBaked(c, "xmas-wreath", { x: -23, y: -24, w: 46, h: 26 }, (b) => {
      for (const [i, w] of WREATH.entries()) oval(b, ...w.at, 4.1, 3, i % 2 ? GREEN : "#27694c", w.turn + (i % 2 ? 0.7 : -0.7));
      for (const [i, w] of WREATH.entries()) if (i % 2 === 0) oval(b, w.at[0] * 0.98, w.at[1] * 0.98 - 0.4, 2.7, 1.5, "#3f9d6c", w.turn + 0.5);
    });
    WREATH_BULBS.forEach(([bx, by], i) => bulb(c, bx, by, 1.75, i, t));
    c.translate(10.8, -14.6);
    c.rotate(0.5);
    bow(c, 1.05, RED, RED_DARK, Math.sin(t * 3) * 0.12);
  }),
};

// ---------- 전설: 산타 코트. 몸 둘레에 눈이 내린다 ----------
const FLAKES = 12;
function snowfall(c: Ctx, t: number, front: boolean) {
  const alpha = c.globalAlpha;
  for (let i = 0; i < FLAKES; i++) {
    const a = i * 2.4;
    if (Math.sin(a) >= 0 !== front) continue;
    const k = (t * 0.32 + ((i * 5) % FLAKES) / FLAKES) % 1;
    // 앞쪽 눈은 몸을 가리지 않게 양옆으로
    const x = (front ? Math.sign(Math.cos(a)) * (15 + (i % 3) * 4) : Math.cos(a) * 24) + Math.sin(t * 1.6 + i) * 2.4;
    const y = Math.sin(a) * 6 - (1 - k) * 56;
    c.globalAlpha = alpha * Math.min(1, k * 6, (1 - k) * 5);
    if (i % 3 === 0) snowflake(c, x, y, t + i);
    else snow(c, x, y, 1.25);
  }
  c.globalAlpha = alpha;
}
const FUR_SHADE = "#d9e4ee";
const BELT = "#3b3035";
export const SANTA_COAT: OutfitArt = {
  top: RED, sleeve: RED, legs: "#4b3a3d", flare: "long",
  deco: (c, x, ty) => at(c, x, ty, () => {
    // 앞섶과 밑단의 하얀 털
    fill(c, "M-1.9 4 H1.9 L2.3 15 H-2.3Z", WHITE);
    fill(c, "M-10.9 14 Q-9.4 12.6 -7.6 13.7 Q-5.8 12.7 -3.8 13.9 Q-2 12.9 0 14 Q2 12.9 3.8 13.9 Q5.8 12.7 7.6 13.7 Q9.4 12.6 10.9 14 Q12.2 16 10.8 17.6 Q0 19.4 -10.8 17.6 Q-12.2 16 -10.9 14Z", WHITE);
    line(c, "M-9 17 Q0 18.4 9 17", FUR_SHADE, 0.9);
    // 허리띠
    fill(c, "M-9.7 8.5 Q0 10 9.7 8.5 L10.1 11.3 Q0 12.8 -10.1 11.3Z", BELT);
    fill(c, "M-1.7 8.2 H1.7 Q3 8.2 3 9.5 V11.9 Q3 13.2 1.7 13.2 H-1.7 Q-3 13.2 -3 11.9 V9.5 Q-3 8.2 -1.7 8.2Z", GOLD);
    fill(c, "M-1.5 9.6 H1.5 V11.8 H-1.5Z", BELT);
    // 어깨를 덮는 털 망토와 금단추
    fill(c, "M-7.6 -0.6 H7.6 Q10.4 2 11.2 5.4 Q9.4 7.4 7.4 6.2 Q5.6 8 3.6 6.8 Q1.8 8.4 0 7.2 Q-1.8 8.4 -3.6 6.8 Q-5.6 8 -7.4 6.2 Q-9.4 7.4 -11.2 5.4 Q-10.4 2 -7.6 -0.6Z", WHITE);
    line(c, "M-8.6 4.4 Q-7.2 5.2 -6 4.2 M-2.8 5.2 Q-1.4 6 0 5 M4 5 Q5.4 5.6 6.8 4.4", FUR_SHADE, 0.9);
    oval(c, 0, 4, 1.7, 1.7, GOLD);
    oval(c, -0.5, 3.5, 0.5, 0.5, "#fff3c4");
  }),
  around: snowfall,
};
