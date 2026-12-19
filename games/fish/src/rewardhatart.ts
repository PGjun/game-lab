import { drawGlowImage, glowImage } from "./glow";
import type { HatArt } from "./costumeart";
import { oval, round } from "./shiputil";

/**
 * 업적 보상 머리 장식 21~24 (옷·얼굴 시안 outfit-preview.ts 에서 옮김, 이름은 shop.ts, 값 없음: 업적으로만 받는다 feats.ts).
 * 길(Path2D)은 글자마다 한 번만 만들어 두고, 티아라 반짝임 번짐은 구운 빛(glow.ts)을 붙인다 (폰에서 매 프레임 새로 만들지 않게).
 */
const paths = new Map<string, Path2D>();
const path = (d: string) => {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
};
const fill = (c: CanvasRenderingContext2D, d: string, color: string) => {
  c.fillStyle = color;
  c.fill(path(d));
};
const line = (c: CanvasRenderingContext2D, d: string, color: string, width = 2) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke(path(d));
};
const glintGlow = () => glowImage([[0, "rgba(236,250,255,0.82)"], [1, "rgba(173,225,255,0)"]]);

export const REWARD_HAT_ART: Record<number, HatArt> = {
  21: { // 스노클 마스크
    draw: (c, x, hy) => {
      c.translate(x, hy);

      // 얼굴 바깥으로 올라가는 호흡관과 상단 마개.
      const tube = "M15 6 Q19 6 19 0 L19 -15";
      line(c, tube, "#669ddd", 5.2);
      line(c, "M15.1 4.8 Q17.8 4.8 17.8 0 L17.8 -15", "#8bbbea", 1.7);
      round(c, 16, -21, 6, 6.5, 2.2, "#e86f56");
      round(c, 16.3, -21, 5.4, 3.3, 1.5, "#ffaf80");
      oval(c, 18.7, -20.2, 1.7, 0.7, "#fff2c9");
      round(c, 14, -2.2, 5.5, 4.5, 1.5, "#f2be62");

      // 둥근 통유리 안에 눈이 비치고 코까지 같은 실루엣으로 감싼다.
      const edge = "M-10.5 -6.8 C-15.7 -6.8 -16.3 -2.4 -14.6 2.1 Q-13 6.8 -7 6.8 Q-4 6.8 -2.9 8.3 Q0 11 2.9 8.3 Q4 6.8 7 6.8 Q13 6.8 14.6 2.1 C16.3 -2.4 15.7 -6.8 10.5 -6.8 Q0 -7.5 -10.5 -6.8Z";
      const glass = "M-10.1 -4.1 Q0 -5 10.1 -4.1 Q13 -4 12.5 0 Q12 4.1 7.5 4.1 Q3.5 4.1 1.6 6.1 Q0 7.6 -1.6 6.1 Q-3.5 4.1 -7.5 4.1 Q-12 4.1 -12.5 0 Q-13 -4 -10.1 -4.1Z";
      fill(c, glass, "rgba(113,199,240,0.17)");
      const rim = path(edge + " " + glass);
      c.fillStyle = "#345984";
      c.fill(rim, "evenodd");
      c.save();
      c.clip(rim, "evenodd");
      fill(c, "M-17 -9 H17 V2 Q8 8 0 7 Q-8 8 -17 2Z", "#6baadf");
      line(c, "M-10.5 -6 Q0 -6.9 10.5 -6", "#b5e9f8", 1.1);
      c.restore();
      // 겉으로 튀어나오는 밴드와 입 주변의 호스 없이 렌즈에만 작은 빛을 그린다.
      oval(c, -10, -2, 1.4, 0.8, "#f5ffff");
      oval(c, 9.9, -2.6, 1, 0.65, "#f5ffff");
    },
  },
  22: { // 선장 모자
    draw: (c, x, hy) => {
      c.translate(x, hy - 1);
      c.rotate(-0.05);
      // 흰 제복 모자의 넓은 윗부분과 짙은 남색 챙
      fill(c, "M-13 -11 Q-21 -15 -19 -20 Q-18 -25 -8 -25 Q0 -29 10 -25 Q20 -25 20 -19 Q20 -15 13 -11Z", "#c6dce4");
      fill(c, "M-15 -13 Q-20 -17 -18 -21 Q-16 -25 -7 -25 Q0 -28 9 -25 Q19 -25 19 -19 Q18 -15 13 -13Z", "#fffdf5");
      fill(c, "M-15 -13 Q0 -15 15 -13 L13 -7 Q0 -4 -13 -7Z", "#384256");
      fill(c, "M-14 -8 Q0 -6 14 -8 Q21 -4 14 -1 Q0 2 -14 -1 Q-21 -4 -14 -8Z", "#29364f");
      fill(c, "M-15 -7 Q0 -5 15 -7 Q18 -4 13 -3 Q0 0 -13 -3 Q-19 -4 -15 -7Z", "#465b76");
      line(c, "M-13 -9 Q0 -7 13 -9", "#edb94f", 1.7);
      oval(c, -13, -10, 1.35, 1.35, "#ffe48a");
      oval(c, 13, -10, 1.35, 1.35, "#ffe48a");
      // 닻이 새겨진 금빛 선장 배지
      oval(c, 0, -17, 5.2, 5.4, "#c48c38");
      oval(c, 0, -17.5, 4.6, 4.8, "#ffdc74");
      oval(c, 0, -17.5, 3.5, 3.8, "#526d87");
      line(c, "M0 -19.3 V-15 M-1.6 -18 H1.6 M-2 -16 Q0 -13 2 -16", "#fff3b5", 0.9);
      oval(c, 0, -19.9, 0.8, 0.8, "#fff3b5");
    },
  },
  23: { // 고래 모자
    draw: (c, x, hy) => {
      c.translate(x, hy);
      // 정면에서 보이는 등지느러미와 양쪽의 넓적한 가슴지느러미.
      fill(c, "M-4 -23 Q-3 -30 1 -34 Q6 -32 5 -24Z", "#518aaa");
      fill(c, "M-3 -24 Q-2 -30 1 -32 Q3 -29 3 -25Z", "#85b9d5");
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        fill(c, "M13 -10 Q18 -15 24 -10 Q21 -5 16 -5Z", "#4f8eaf");
        fill(c, "M15 -11 Q19 -13 23 -10 Q20 -8 16 -7Z", "#7ebbd8");
        c.restore();
      }

      // 둥근 고래 이마에서 턱까지 이어지는 후드. 입 안으로 얼굴을 드러낸다.
      const hood = "M-18 -7 C-19 -20 -12 -27 0 -27 C12 -27 19 -20 18 -7 Q20 5 15 11 Q10 15.5 0 15.5 Q-10 15.5 -15 11 Q-20 5 -18 -7Z";
      const mouth = "M-12 -2 Q-8 -5 0 -4 Q8 -5 12 -2 Q14 1 12.5 7 Q9.5 13.8 0 14 Q-9.5 13.8 -12.5 7 Q-14 1 -12 -2Z";
      const ring = path(hood + " " + mouth);
      c.fillStyle = "#4f8eaf";
      c.fill(ring, "evenodd");
      c.save();
      c.clip(ring, "evenodd");
      fill(c, "M-20 -6 Q-20 -24 0 -27 Q20 -24 20 -6 Q12 1 0 -3 Q-12 1 -20 -6Z", "#85bfdc");
      fill(c, "M-20 8 Q0 13 20 8 L20 22 H-20Z", "#e0f2f4");
      line(c, "M-10.5 -3.8 Q0 -6 10.5 -3.8", "#a4d7e8", 1.2);
      c.restore();

      // 고래 얼굴은 캐릭터의 눈보다 위에 놓인다.
      for (const side of [-1, 1]) {
        const sx = side * 9.1;
        oval(c, sx, -12.5, 2.25, 2.75, "#384256");
        oval(c, sx - 0.6, -13.5, 0.8, 0.8, "#ffffff");
        oval(c, side * 12, -8.7, 2.8, 1.3, "#f0b2c0");
      }
      oval(c, 0, -22.2, 2.4, 0.9, "#5f98b8");
      oval(c, -5.3, -21, 5, 1.6, "#a4d7e8");
    },
  },
  24: { // 보석 티아라
    draw: (c, x, hy, t) => {
      c.translate(x, hy);
      const silver = "#94b0c7";
      const frost = "#edfbff";

      // 이마를 따라 얇게 휜 밴드와 중심에서 양옆으로 낮아지는 보석 가지.
      const band = "M-13 -10 Q0 -6.8 13 -10";
      line(c, band, silver, 1.65);
      line(c, band, frost, 0.85);
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        const branches = "M0 -9 Q5 -10.5 8 -14 L11 -16 M3 -10.5 Q4 -14 5 -17 M7 -12.5 L8.5 -11 M8 -14 L9 -17.5 M11 -15.5 L13 -13";
        line(c, branches, silver, 1.15);
        line(c, branches, frost, 0.55);

        // 작은 잎 모양의 투명 보석. 각각 다른 방향으로 가지에 달린다.
        for (const [px, py, angle, rx, ry] of [
          [4.8, -17.4, -0.7, 1.55, 2.3],
          [9.1, -17.5, 0.47, 1.5, 2.1],
          [11.7, -15.9, 0.83, 1.35, 1.85],
          [8.3, -11.7, 1.05, 1.5, 1.95],
          [13, -12.9, -0.85, 1.25, 1.7],
          [3.6, -12.5, -0.92, 1.25, 1.6],
        ]) {
          c.save();
          c.translate(px, py);
          c.rotate(angle);
          oval(c, 0, 0, rx, ry, silver);
          oval(c, -0.12, -0.1, rx * 0.78, ry * 0.8, frost);
          fill(c, "M0 -1.35 L0.85 0 L0 1.3 L-0.65 0Z", "#c1e4f3");
          oval(c, -0.4, -0.65, 0.45, 0.55, "#ffffff");
          c.restore();
        }
        c.restore();
      }

      // 사진처럼 가운데 위쪽에만 짙은 푸른 사파이어를 둔다.
      line(c, "M0 -10 V-20", silver, 1.3);
      line(c, "M0 -10 V-20", frost, 0.6);
      fill(c, "M0 -24.7 Q-3.5 -24.7 -3.5 -21.4 Q-3.2 -18.5 0 -16.5 Q3.2 -18.5 3.5 -21.4 Q3.5 -24.7 0 -24.7Z", "#a6bfd4");
      fill(c, "M0 -24 Q-2.9 -24 -2.9 -21.3 Q-2.6 -19 0 -17.2 Q2.6 -19 2.9 -21.3 Q2.9 -24 0 -24Z", "#345db4");
      fill(c, "M0 -24 L-2.5 -21.7 L0 -21 L2.5 -21.7Z", "#80b6f1");
      fill(c, "M0 -21 L-2.5 -21.7 L-1.7 -19.2 L0 -17.2Z", "#5289d7");
      fill(c, "M0 -21 L2.5 -21.7 L1.7 -19.2 L0 -17.2Z", "#233e91");
      oval(c, -1.3, -22.9, 0.6, 0.5, "#eefbff");
      oval(c, 0, -12.1, 1.65, 2.0, silver);
      oval(c, 0, -12.3, 1.25, 1.5, frost);
      for (let i = -4; i <= 4; i++) {
        const px = i * 2.5;
        const py = -8.15 - 1.1 * Math.pow(px / 13, 2);
        oval(c, px, py, 0.8, 0.8, silver);
        oval(c, px - 0.1, py - 0.15, 0.58, 0.58, frost);
      }

      // 보석마다 짧게 빛이 피어났다가 사라지며 반사가 순서대로 옮겨간다.
      const glints = [[-9.1,-17.5,0], [0,-22,0.8], [8.3,-11.7,1.65], [-3.6,-12.5,2.5], [11.7,-15.9,3.2]];
      for (const [gx, gy, offset] of glints) {
        const phase = (t + 4.5 - offset) % 4.5;
        const pulse = phase < 0.66 ? Math.sin(Math.PI * phase / 0.66) : 0;
        if (pulse <= 0) continue;
        c.save();
        c.translate(gx, gy);
        c.globalAlpha *= pulse;
        const r = 2.7 * (0.5 + 0.5 * pulse);
        drawGlowImage(c, glintGlow(), 0, 0, r * 1.8);
        c.scale(r, r);
        fill(c, "M0 -1 Q0.12 -0.12 1 0 Q0.12 0.12 0 1 Q-0.12 0.12 -1 0 Q-0.12 -0.12 0 -1Z", "#ffffff");
        c.restore();
      }
    },
  },
};
