import type { HatArt } from "./costumeart";
import type { OutfitArt } from "./kid";
import { at, fill, line, oval, TAU } from "./paint";

/**
 * 우주 뽑기의 옷·머리 장식 그림 (gacha.ts, 시안 gacha-preview 에서 옮김). 번호는 costumeart.ts, 이름은 shop.ts. 우주 낚싯대는 rodart.ts, 별 효과는 fxart.ts.
 * 등급의 차이는 보이는 움직임이다: 보통 없음 · 귀함부터 움직임 · 전설은 몸 전체.
 */
const SUIT = "#f5f6fa";
const SUIT_SHADE = "#c9d3e4";
const NAVY = "#4d6aa0";
const ORANGE = "#f59b4c";

// ---------- 보통: 꽈배기 스웨터 ----------
export const SWEATER: OutfitArt = {
  top: "#f3e4c6", sleeve: "#f3e4c6", legs: "#566a8c",
  deco: (c, x, ty) => at(c, x, ty, () => {
    const knit = "#d9c096";
    // 가운데 꽈배기: 마주 기운 코 세 쌍, 양옆 골
    for (const y of [6.6, 8.9, 11.2]) for (const s of [-1, 1]) oval(c, s * 1.35, y, 1.9, 0.95, knit, -s * 0.7);
    line(c, "M-5 6 V11.6 M5 6 V11.6", knit, 1);
    // 밑단 · 도톰하게 접은 목
    fill(c, "M-8.8 12.6 H8.8 Q8.4 15 4 15 H-4 Q-8.4 15 -8.8 12.6Z", knit);
    fill(c, "M-6.4 0 H6.4 Q7.4 2.6 6 4.8 Q0 6.8 -6 4.8 Q-7.4 2.6 -6.4 0Z", knit);
    fill(c, "M-6.4 0 H6.4 Q7.2 2 6.5 3.6 Q0 5.6 -6.5 3.6 Q-7.2 2 -6.4 0Z", "#fff6e2");
  }),
};

// ---------- 귀함: 문어 옷 · 문어 모자 (따로 뽑는다) ----------
const OCTO = "#ee7a68";
const OCTO_DARK = "#cf5750";
const OCTO_PALE = "#ffc9b4";
/** 다리: 뿌리 자리 · 끝 자리 · 말리는 쪽 · 흔들림 어긋남 */
const LEGS = [[-3.6, -4.4, -1, 1.1], [3.6, 4.4, 1, 2.9], [-8, -12, -1, 0], [8, 12, 1, 4.2], [0, 0.4, 1, 5.4]];
export const OCTOPUS: OutfitArt = {
  top: OCTO, sleeve: OCTO, legs: "#a8474b", flare: "short",
  deco: (c, bx, ty, _col, t) => at(c, bx, ty, () => {
    // 옷자락에서 갈라진 다리: 저마다 어긋나게 꼬물거린다
    c.lineCap = "round";
    for (const [root, tip, side, off] of LEGS) {
      const w = Math.sin(t * 3.2 + off);
      const x = tip + w * 1.3;
      const y = 19.4 - Math.abs(tip) * 0.12 + w * 0.5;
      c.strokeStyle = Math.abs(root) === 3.6 ? OCTO_DARK : OCTO;
      c.lineWidth = 4.4;
      c.beginPath();
      c.moveTo(root, 11.6);
      c.quadraticCurveTo(root + side * 0.6 - w * 0.8, 17, x, y);
      c.stroke();
      // 살짝 말려 올라간 끝
      c.lineWidth = 2.9;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + side * 3, y + 0.6, x + side * 3.2, y - 2.4 - w * 0.7);
      c.stroke();
      oval(c, x, y, 0.95, 0.95, OCTO_PALE);
      oval(c, (root + x) / 2 + side * 0.2, 15.8, 0.95, 0.95, OCTO_PALE);
    }
  }),
};

/** 머리카락 대신 머리를 다 덮고, 모자에 달린 눈이 깜빡인다 */
export const OCTOPUS_HAT: HatArt = {
  hood: (c, hx, hy, t) => at(c, hx, hy, () => {
    // 위로 둥글게 부푼 머리와 얼굴 둘레의 밝은 테
    fill(c, "M-16.6 5 C-20.5 -4 -20.5 -28 0 -28 C20.5 -28 20.5 -4 16.6 5 Q11 16.5 0 16.5 Q-11 16.5 -16.6 5Z", OCTO);
    for (const [x, y, r] of [[-12.6, -13, 1.9], [-9, -20.4, 1.5], [12.8, -12, 1.7], [8.6, -21.4, 1.9]]) oval(c, x, y, r, r, OCTO_DARK);
    oval(c, 0, 2, 14.8, 13.6, OCTO_PALE);
    const shut = t % 2.8 > 2.62;
    for (const s of [-1, 1]) {
      if (shut) {
        line(c, `M${s * 5.2 - 2.6} -16 Q${s * 5.2} -14.2 ${s * 5.2 + 2.6} -16`, "#4a2a2c", 1.3);
        continue;
      }
      oval(c, s * 5.2, -16.4, 3.1, 3.5, "#fffaf2");
      oval(c, s * 4.7, -15.9, 1.6, 2, "#4a2a2c");
    }
  }),
};

// ---------- 전설: 우주복 (모자 없이도 입는다). 둥둥 떠다닌다 ----------
export const SPACE_SUIT: OutfitArt = {
  top: SUIT, sleeve: SUIT, legs: SUIT_SHADE,
  deco: (c, x, ty, _col, t) => at(c, x, ty, () => {
    fill(c, "M-8.8 11.4 H8.8 Q8.4 15 4 15 H-4 Q-8.4 15 -8.8 11.4Z", SUIT_SHADE);
    // 모자를 끼우는 목 테
    oval(c, 0, 1.4, 9.4, 3.6, ORANGE);
    // 가슴 조종판: 불빛 셋이 차례로 켜진다
    c.fillStyle = NAVY;
    c.beginPath();
    c.roundRect(-5.4, 6, 10.8, 5.4, 1.8);
    c.fill();
    const lit = Math.floor(t * 2.4) % 3;
    ["#ff7a59", "#ffd75e", "#7be0a8"].forEach((col, i) => {
      c.globalAlpha = lit === i ? 1 : 0.45;
      oval(c, (i - 1) * 3.2, 8.7, 1.15, 1.15, col);
    });
    c.globalAlpha = 1;
  }),
  float: { lift: 9, bob: 2.6, tilt: 0.06 },
};

/** 아주 귀함: 안테나가 깜빡이고 유리창에 빛이 지나간다 */
export const SPACE_HELMET: HatArt = {
  hood: (c, x, hy, t) => at(c, x, hy, () => {
    line(c, "M13 -12 L16.4 -21", SUIT_SHADE, 1.6);
    oval(c, 16.6, -21.8, 2.2, 2.2, t % 1.6 < 0.8 ? "#ff7a59" : "#b9584a");
    for (const s of [-1, 1]) oval(c, s * 17.4, 1, 3.2, 5.4, ORANGE);
    oval(c, 0, -0.6, 18.2, 17.8, SUIT);
    fill(c, "M-14.6 10.2 Q0 21.6 14.6 10.2 Q9 17.4 0 17.2 Q-9 17.4 -14.6 10.2Z", SUIT_SHADE);
    oval(c, 0, 1.6, 15, 13.8, NAVY);
  }),
  draw: (c, x, hy, t) => at(c, x, hy, () => {
    const k = (t % 3.4) / 0.8;
    if (k < 1) {
      c.save();
      c.beginPath();
      c.ellipse(0, 1.6, 15, 13.8, 0, 0, TAU);
      c.clip();
      c.translate(-26 + k * 52, 0);
      line(c, "M5 -18 L-5 20", "rgba(255,255,255,0.3)", 4);
      c.restore();
    }
    c.globalAlpha = 0.75;
    line(c, "M-11.4 -3.4 Q-9.6 -8 -5.4 -9.8", "#ffffff", 1.9);
    line(c, "M11.8 5.4 Q11 8.2 8.8 10.2", "#ffffff", 1.3);
    c.globalAlpha = 1;
  }),
};

/** 귀함: 고리 두른 행성, 작은 달이 돈다 */
export const PLANET_PIN: HatArt = {
  draw: (c, x, hy, t) => at(c, x, hy, () => {
    c.save();
    c.translate(10.4, -11);
    c.rotate(-0.38);
    const a = t * 1.8;
    const moon = () => oval(c, Math.cos(a) * 9.4, Math.sin(a) * 3.6, 1.7, 1.7, "#fff6d8");
    const ring = (from: number) => {
      c.strokeStyle = "#ffd06b";
      c.lineWidth = 1.7;
      c.beginPath();
      c.ellipse(0, 0, 8.4, 2.7, 0, from, from + Math.PI);
      c.stroke();
    };
    if (Math.sin(a) < 0) moon();
    ring(Math.PI);
    oval(c, 0, 0, 5.3, 5.3, "#a78be6");
    fill(c, "M5 1.8 A5.3 5.3 0 0 1 -4 3.5 Q1.4 4.4 5 1.8Z", "#8468cf");
    ring(0);
    if (Math.sin(a) >= 0) moon();
    c.restore();
  }),
};
