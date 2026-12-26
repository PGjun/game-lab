import type { HatArt } from "./costumeart";
import type { OutfitArt } from "./kid";
import { at, box, type Ctx, fill, line, oval, TAU, twinkle } from "./paint";

/**
 * 대마법사 뽑기의 옷·머리 장식 그림 (gacha.ts, 시안 gacha-preview 에서 옮김). 번호는 costumeart.ts, 이름은 shop.ts.
 * 지팡이 낚싯대는 rodart.ts, 책 효과는 fxart.ts, 땋은 머리 kidhair.ts, 긴 수염 kidbeard.ts, 별 눈 kidface.ts.
 * 상점의 마법사 로브(보라)·모자와 다르게 청록에 금테
 */
const ROBE = "#1f7a72";
const ROBE_DARK = "#14555a";
export const GOLD = "#f4c552";
export const CREAM = "#fff3d6";
/** 마법 빛 */
export const GLOW = "#9a76f5";
const GLOW_PALE = "#e4d8ff";

// ---------- 귀함: 부엉이 옷 · 부엉이 모자 (따로 뽑는다) ----------
const OWL = "#a27a58";
const OWL_DARK = "#7d5a41";
const OWL_PALE = "#f6e2c0";
const OWL_TIP = "#d3ab7c";
const BEAK = "#ef9f45";
export const OWL_SUIT: OutfitArt = {
  top: OWL, sleeve: OWL_DARK, legs: BEAK, flare: "short",
  deco: (c, bx, ty, _col, t) => at(c, bx, ty, () => {
    // 양옆 날개: 잠깐씩 파닥인다
    const k = t % 2.4;
    const beat = k < 0.8 ? Math.abs(Math.sin((k * TAU) / 0.8)) : 0;
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      c.translate(7, 2.4);
      c.rotate(-0.25 - beat * 1.15);
      fill(c, "M-1.6 -1.6 Q5.4 -1.4 7 5.4 Q7.4 9.6 5.8 13.6 Q4 13 3.6 11.4 Q2.6 13.4 0.8 13 Q0 12 0 10.4 Q-1.8 5 -1.6 -1.6Z", OWL_DARK);
      line(c, "M3.6 11.2 Q4.2 8.6 3.4 6 M0.2 10.2 Q1 8 0.6 5.6", OWL, 0.9);
      c.restore();
    }
    // 배의 깃털 비늘
    oval(c, 0, 8.6, 6.4, 7.4, OWL_PALE);
    line(c, "M-4 5.4 Q-2.6 7.8 -1.2 5.4 M1.2 5.4 Q2.6 7.8 4 5.4 M-5.4 8.6 Q-4 11 -2.6 8.6 M-1.4 8.6 Q0 11 1.4 8.6 M2.6 8.6 Q4 11 5.4 8.6 M-4 11.8 Q-2.6 14.2 -1.2 11.8 M1.2 11.8 Q2.6 14.2 4 11.8", OWL_TIP, 1);
  }),
};
/** 머리카락 대신 머리를 다 덮고, 귀깃이 쫑긋거린다 */
export const OWL_HAT: HatArt = {
  hood: (c, x, hy, t) => at(c, x, hy, () => {
    const k = t % 3;
    const perk = k < 0.6 ? Math.sin((k / 0.6) * TAU * 1.5) * 0.24 : 0;
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      c.translate(9.6, -14);
      c.rotate(perk);
      fill(c, "M-4.6 1.6 Q-1.4 -7 6.6 -11.4 Q7.4 -3 4.6 4Z", OWL_DARK);
      fill(c, "M-1.6 0.6 Q0.6 -4.4 4.8 -7.4 Q5 -2.6 3 1.6Z", OWL_TIP);
      c.restore();
    }
    fill(c, "M-17 3 C-19.4 -10 -13.4 -22.4 0 -22.4 C13.4 -22.4 19.4 -10 17 3 Q12 16.4 0 16.4 Q-12 16.4 -17 3Z", OWL);
    oval(c, 0, 2, 14.8, 13.6, OWL_PALE);
    // 이마의 동그란 눈과 부리
    for (const s of [-1, 1]) {
      oval(c, s * 5.4, -14.4, 5.3, 5.1, OWL_PALE);
      oval(c, s * 5.2, -14.4, 3.6, 3.6, "#ffc84d");
      oval(c, s * 5, -14.4, 1.9, 1.9, "#3b2614");
      oval(c, s * 5 - 0.7, -15.2, 0.7, 0.7, "#ffffff");
    }
    fill(c, "M-2 -12.8 Q0 -14.2 2 -12.8 L0 -8.8Z", BEAK);
  }),
};

// ---------- 귀함: 물약 머리핀 ----------
/** 둥근 물약병, 거품이 올라온다 */
export const POTION_PIN: HatArt = {
  draw: (c, x, hy, t) => at(c, x + 11, hy - 12.4, () => {
    c.rotate(0.34 + Math.sin(t * 1.7) * 0.06);
    // 병 밖으로 떠오르는 거품
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.5 + i / 3) % 1;
      c.globalAlpha = Math.min(1, k * 5) * (1 - k);
      oval(c, Math.sin(i * 2.2 + t * 2) * 2.4, -10 - k * 10, 1.3 + k, 1.3 + k, "#ff9fd0");
    }
    c.globalAlpha = 1;
    fill(c, "M-2 -8.4 H2 V-4.6 A6.6 6.6 0 1 1 -2 -4.6Z", "#f2fbff");
    c.save();
    c.beginPath();
    c.arc(0, 1.6, 5.4, 0, TAU);
    c.clip();
    const wave = Math.sin(t * 3) * 0.6;
    c.fillStyle = "#f768ae";
    c.beginPath();
    c.moveTo(-7, 0.2 + wave);
    c.quadraticCurveTo(-3, -1.6, 0, 0.2);
    c.quadraticCurveTo(3, 2, 7, 0.2 - wave);
    c.lineTo(7, 9);
    c.lineTo(-7, 9);
    c.fill();
    for (let i = 0; i < 3; i++) oval(c, (i - 1) * 2.4, 6.4 - ((t * 0.8 + i / 3) % 1) * 6, 0.9, 0.9, "#ffd0e8");
    c.restore();
    line(c, "M-3.6 -0.6 Q-3 -2.4 -1.6 -3", "#ffffff", 1.1);
    box(c, -2.5, -10.6, 5, 3.2, 1.2, "#b98250");
  }),
};

// ---------- 아주 귀함: 대마법사 모자 ----------
export const MAGE_HAT: HatArt = {
  draw: (c, x, hy, t) => at(c, x, hy, () => {
    const s = Math.sin(t * 2.3) * 2.2;
    // 뒤쪽 챙 · 꺾인 고깔 · 앞쪽 챙
    oval(c, 0, -9.6, 20.6, 5.8, ROBE_DARK);
    c.fillStyle = ROBE;
    c.beginPath();
    c.moveTo(-12.8, -10);
    c.quadraticCurveTo(-10.4, -24, -2, -31);
    c.quadraticCurveTo(6, -36.4, 16 + s, -28.6 + s * 0.5);
    c.quadraticCurveTo(9 + s * 0.5, -29.4, 7.4, -24);
    c.quadraticCurveTo(10.8, -18, 12.8, -10);
    c.quadraticCurveTo(0, -5.6, -12.8, -10);
    c.fill();
    line(c, "M7.2 -24 Q3.4 -23.4 0.6 -25.2", ROBE_DARK, 1.3);
    fill(c, "M-12.3 -13.8 Q0 -9.4 12 -13.8 L12.9 -9.6 Q0 -5 -12.9 -9.6Z", GOLD);
    oval(c, 0, -9.4, 2.9, 2.9, CREAM);
    oval(c, 0, -9.4, 2, 2, GLOW);
    // 고깔 끝에 매달린 별
    c.translate(16 + s, -28.6 + s * 0.5);
    line(c, "M0 0 V3", GOLD, 1);
    twinkle(c, 0, 5.6, 4.4, "#ffe08a");
  }),
};

// ---------- 전설: 대마법사 로브. 발밑에 마법진이 켜진다 ----------
/** 마법진 반지름 · 굽는 배율: 한 장만 구워 돌리고 눕혀 붙인다 */
const RING = 30;
const RES = 6;
let circle: HTMLCanvasElement | undefined;
function bakeCircle(): HTMLCanvasElement {
  const img = document.createElement("canvas");
  img.width = img.height = RING * 2 * RES;
  const c = img.getContext("2d")!;
  c.scale(RES, RES);
  c.translate(RING, RING);
  oval(c, 0, 0, 27, 27, "rgba(160,112,255,0.4)");
  oval(c, 0, 0, 17, 17, "rgba(214,182,255,0.55)");
  // 밝은 선을 진한 선 위에 겹쳐 빛나 보이게
  for (const [color, w] of [[GLOW, 2.4], [GLOW_PALE, 1]] as const) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.lineJoin = "round";
    for (const r of [27, 21.5]) {
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.stroke();
    }
    // 겹친 네모 둘
    for (const turn of [0, Math.PI / 4]) {
      c.beginPath();
      for (let i = 0; i < 4; i++) c.lineTo(Math.cos(turn + (i * TAU) / 4) * 21.5, Math.sin(turn + (i * TAU) / 4) * 21.5);
      c.closePath();
      c.stroke();
    }
  }
  // 테 사이의 글자 같은 무늬
  for (let i = 0; i < 16; i++) {
    c.save();
    c.rotate((i * TAU) / 16);
    if (i % 4 === 0) twinkle(c, 24.2, 0, 3.6, "#ffffff");
    else line(c, i % 2 ? "M23 -1.2 H25.4 M24.2 -1.2 V1.4" : "M23 0 L24.2 -1.4 L25.4 0 L24.2 1.4Z", "#ffffff", 0.8);
    c.restore();
  }
  return img;
}
/** 발밑(0, 0)의 마법진과 떠오르는 빛 */
function magic(c: Ctx, t: number, front: boolean) {
  if (!front) {
    const s = 1 + Math.sin(t * 2.4) * 0.03;
    c.save();
    c.translate(0, 1);
    c.scale(s, s * 0.42);
    c.rotate(t * 0.7);
    c.drawImage((circle ??= bakeCircle()), -RING, -RING, RING * 2, RING * 2);
    c.restore();
  }
  const alpha = c.globalAlpha;
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    if (Math.sin(a) >= 0 !== front) continue;
    const k = (t * 0.45 + i / 8) % 1;
    c.globalAlpha = alpha * Math.min(1, k * 6, (1 - k) * 2.5);
    twinkle(c, Math.cos(a) * 23, Math.sin(a) * 9 - k * 30, 3.6 * (1 - k * 0.4), i % 3 ? GLOW : "#ffffff");
  }
  c.globalAlpha = alpha;
}
export const MAGE_ROBE: OutfitArt = {
  top: ROBE, sleeve: "#2f978c", legs: "#4a3b52", flare: "long",
  deco: (c, x, ty) => at(c, x, ty, () => {
    // 앞섶과 금빛 밑단
    fill(c, "M-2.6 5 H2.6 L3.8 16.9 Q0 17.6 -3.8 16.9Z", CREAM);
    line(c, "M-2.8 7 L-3.9 16.6 M2.8 7 L3.9 16.6", GOLD, 0.9);
    line(c, "M-10.5 15.9 Q0 18 10.5 15.9", GOLD, 1.7);
    // 어깨를 덮는 짧은 망토
    fill(c, "M-7.6 -0.4 H7.6 Q10.6 3 11.6 8.2 Q6 9.4 0 7.4 Q-6 9.4 -11.6 8.2 Q-10.6 3 -7.6 -0.4Z", ROBE_DARK);
    line(c, "M-11 8 Q-6 9 0 7.2 Q6 9 11 8", GOLD, 1.2);
    oval(c, 0, 5.4, 2.7, 2.7, GOLD);
    oval(c, 0, 5.4, 1.7, 1.7, GLOW);
    oval(c, -0.5, 4.8, 0.6, 0.6, "#ffffff");
  }),
  around: magic,
};
