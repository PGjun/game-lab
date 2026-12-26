import type { FloatArt } from "./floating";
import type { OutfitArt } from "./kid";
import { MAGE_HAT, MAGE_ROBE, OWL_HAT, OWL_SUIT, POTION_PIN } from "./mageart";
import { REWARD_HAT_ART } from "./rewardhatart";
import { OCTOPUS, OCTOPUS_HAT, PLANET_PIN, SPACE_HELMET, SPACE_SUIT, SWEATER } from "./spaceart";
import { CANE_PIN, RUDOLPH_SUIT, SANTA_COAT, SNOW_SWEATER, SNOWMAN_SUIT, WREATH_BAND } from "./xmasart";

const TAU = Math.PI * 2;
const SKIN = "#ffe2cc";
const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};
function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
  ctx.fill();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.fillStyle = "#ffdc72";
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = TAU * i / 10;
    const r = i % 2 ? size * 0.53 : size;
    ctx.lineTo(x + r * Math.sin(a), y - r * Math.cos(a));
  }
  ctx.fill();
}

/** shop.ts의 옷 번호. 기본 옷과 기존 0~7번은 kid.ts에서 그린다. */
export const outfitArt: Partial<Record<number, OutfitArt>> = {
  // 19~21 우주 뽑기 전용 (spaceart.ts)
  19: SWEATER,
  20: OCTOPUS,
  21: SPACE_SUIT,
  // 22~23 대마법사 뽑기 전용 (mageart.ts)
  22: OWL_SUIT,
  23: MAGE_ROBE,
  // 24~27 크리스마스 뽑기 전용 (xmasart.ts)
  24: SNOW_SWEATER,
  25: RUDOLPH_SUIT,
  26: SNOWMAN_SUIT,
  27: SANTA_COAT,
  8: { // 곰돌이 후드
    top: "#c88049", sleeve: "#c88049", legs: "#715044",
    hood: (ctx, x, hy) => {
      const fur = "#d99255";
      const ink = "#573427";
      for (const side of [-1, 1]) {
        dot(ctx, x + side * 13, hy - 13, 6.5, fur);
        dot(ctx, x + side * 13, hy - 13, 3.8, "#914e34");
      }
      const oval = (dy: number, rx: number, ry: number, fill: string) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.ellipse(x, hy + dy, rx, ry, 0, 0, TAU);
        ctx.fill();
      };
      oval(-1.5, 17.8, 18.5, fur);
      oval(2, 14.6, 13.4, "#fff0cd");
      oval(-13, 4, 3, "#ffe5b5");
      oval(-13.8, 1.8, 1.2, ink);
      for (const side of [-1, 1]) dot(ctx, x + side * 6, hy - 13.5, 1.2, ink);
    },
    deco: (ctx, x, ty, col) => {
      ctx.fillStyle = "#ffebc6";
      ctx.beginPath();
      ctx.roundRect(x - 6, ty + 5, 12, 9, 4);
      ctx.fill();
      ctx.fillStyle = "#a36139";
      ctx.fillRect(x - 0.6, ty + 6, 1.2, 8);
      for (const side of [-1, 1]) {
        ctx.fillStyle = "#f4bb76";
        ctx.beginPath();
        ctx.roundRect(x + side * 5 - 2.5, ty + 9, 5, 4, 1.5);
        ctx.fill();
      }
      ctx.fillStyle = col[0];
      ctx.beginPath();
      ctx.roundRect(x - 8, ty + 2, 16, 4, 2);
      ctx.fill();
      dot(ctx, x, ty + 6.5, 1.7, "#ffce4b");
    },
  },
  9: { // 마법사 로브
    top: "#51478e", sleeve: "#7466c2", legs: "#403864", flare: "long",
    deco: (ctx, x, ty) => {
      ctx.fillStyle = "#a799fa";
      ctx.beginPath();
      ctx.moveTo(x - 6, ty + 17);
      ctx.lineTo(x, ty + 4);
      ctx.lineTo(x + 6, ty + 17);
      ctx.quadraticCurveTo(x, ty + 18, x - 6, ty + 17);
      ctx.fill();
      for (const side of [-1, 1]) {
        oval(ctx, x + side * 4, ty + 4, 5, 3, "#786acd", -side * 0.35);
        dot(ctx, x + side * 7, ty + 13, 1, "#ffdc72");
      }
      star(ctx, x, ty + 5, 4);
    },
  },
  10: { // 딸기 드레스
    top: "#f26779", sleeve: "#fff4d9", legs: SKIN, flare: "short",
    deco: (ctx, x, ty) => {
      for (const side of [-1, 1]) {
        oval(ctx, x + side * 3, ty + 3, 3.5, 2.5, "#fff4d9", -side * 0.4);
      }
      dot(ctx, x, ty + 4, 1.5, "#ffc456");
      ctx.fillStyle = "#b83b58";
      ctx.fillRect(x - 8, ty + 7, 16, 2);
      for (let i = -2; i <= 2; i++) {
        const y = ty + 15 - Math.abs(i) * 0.45;
        dot(ctx, x + i * 4.3, y, 2.35, "#fff4d9");
        dot(ctx, x + i * 4.3, y - 3.8, 0.8, "#ffcfbd");
      }
    },
  },
  11: { // 비행 재킷
    top: "#99543b", sleeve: "#b96a42", legs: "#435574",
    deco: (ctx, x, ty) => {
      ctx.save();
      ctx.translate(x, ty);
      ctx.fillStyle = "#ec5143";
      ctx.beginPath();
      ctx.moveTo(-5, 2);
      ctx.bezierCurveTo(-12, 5, -13, -2, -20, 1);
      ctx.lineTo(-17, 3);
      ctx.lineTo(-19, 6);
      ctx.quadraticCurveTo(-14, 4, -7, 8);
      ctx.fill();
      ctx.fillStyle = "#ffe7b8";
      ctx.fillRect(-0.6, 5, 1.2, 9);
      for (const side of [-1, 1]) {
        oval(ctx, side * 4, 4, 4.8, 2.3, "#fff1ce", -side * 0.65);
      }
      oval(ctx, 0, 2, 7, 2.1, "#ff624a");
      ctx.fillStyle = "#fff7df";
      ctx.beginPath();
      ctx.roundRect(1.6, 7, 5.8, 4.2, 0.8);
      ctx.fill();
      ctx.strokeStyle = "#d87751";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(2, 7.6);
      ctx.lineTo(4.5, 9.4);
      ctx.lineTo(7, 7.6);
      ctx.stroke();
      ctx.restore();
    },
  },
  12: { // 꽃잎 드레스
    top: "#368f83", sleeve: "#a9edcb", legs: SKIN, flare: "long",
    deco: (ctx, x, ty) => {
      for (const side of [-1, 1]) {
        oval(ctx, x + side * 6.5, ty + 11, 3.5, 6.7, "#75d6ad", -side * 0.48);
        oval(ctx, x + side * 3.4, ty + 3, 4.4, 2.3, "#e6ffdf", -side * 0.52);
      }
      oval(ctx, x, ty + 11.5, 4.2, 6.7, "#b1efbe");
      oval(ctx, x, ty + 6, 7.6, 1.4, "#ffdc80");
      dot(ctx, x, ty + 6, 2.5, "#fff5d4");
      dot(ctx, x, ty + 6, 1.6, "#ef82a7");
    },
  },
  13: { // 야구 점퍼
    top: "#355996", sleeve: "#fff1d5", legs: "#414862",
    deco: (ctx, x, ty) => {
      ctx.save();
      ctx.translate(x, ty);
      ctx.strokeStyle = "#ffbb48";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.quadraticCurveTo(0, 7, 5, 0);
      ctx.moveTo(-6.5, 13);
      ctx.quadraticCurveTo(0, 14, 6.5, 13);
      ctx.stroke();
      for (const y of [5, 8, 11]) dot(ctx, 0, y, 0.75, "#fff1d5");
      // 가슴의 숫자 7 패치
      ctx.strokeStyle = "#fff1d5";
      ctx.lineWidth = 1.7;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(2.5, 5);
      ctx.lineTo(6.3, 5);
      ctx.lineTo(3.8, 10);
      ctx.stroke();
      ctx.restore();
    },
  },
  14: { // 캠핑 셔츠
    top: "#50866b", sleeve: "#70aa83", legs: "#bc9160",
    deco: (ctx, x, ty) => {
      ctx.save();
      ctx.translate(x, ty);
      ctx.fillStyle = "#fff0ce";
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(0, 6);
      ctx.lineTo(4, 0);
      ctx.fill();
      for (const side of [-1, 1]) {
        ctx.fillStyle = "#8bc49a";
        ctx.beginPath();
        ctx.moveTo(side * 5, 0);
        ctx.lineTo(side * 5, 5);
        ctx.lineTo(0, 3);
        ctx.fill();
      }
      ctx.strokeStyle = "#654536";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(6, 1);
      ctx.lineTo(-5, 11);
      ctx.stroke();
      ctx.translate(-4, 11);
      ctx.rotate(0.16);
      ctx.fillStyle = "#ca6c32";
      ctx.beginPath();
      ctx.roundRect(-5, -3, 10, 7, 2);
      ctx.fill();
      ctx.fillStyle = "#ffb54a";
      ctx.beginPath();
      ctx.roundRect(-5, -3.5, 10, 4.5, 1.8);
      ctx.fill();
      ctx.fillStyle = "#fff1c5";
      ctx.fillRect(-1, -0.5, 2, 2);
      ctx.restore();
    },
  },
  15: { // 개구리 우비
    top: "#83cb63", sleeve: "#74bf59", legs: "#ffba43", flare: "long",
    hood: (ctx, x, hy) => {
      dot(ctx, x, hy, 17, "#83cb63");
      for (const side of [-1, 1]) {
        const cx = x + side * 9;
        dot(ctx, cx, hy - 14, 4.8, "#83cb63");
        dot(ctx, cx, hy - 14, 3.1, "#fffdee");
        dot(ctx, cx, hy - 14, 1.65, "#39442e");
      }
    },
    deco: (ctx, x, ty) => {
      ctx.fillStyle = "#50a65b";
      ctx.fillRect(x - 0.7, ty + 4, 1.4, 13);
      for (const side of [-1, 1]) {
        const px = x + side * 5.6;
        ctx.fillStyle = "#50a65b";
        ctx.beginPath();
        ctx.roundRect(px - 2.8, ty + 9, 5.6, 5.5, 1.8);
        ctx.fill();
        oval(ctx, px, ty + 9.5, 3, 1.2, "#bdea87");
      }
      for (const dy of [6, 10, 14]) dot(ctx, x, ty + dy, 1.15, "#ffde66");
    },
  },
  16: { // 체크 셔츠
    top: "#e8584f", sleeve: "#e8584f", legs: "#5c8fd0",
    deco: (ctx, x, ty) => {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x - 9, ty, 18, 15, 6);
      ctx.clip();
      ctx.fillStyle = "rgba(60,20,20,0.35)";
      for (const dx of [-6, 0, 6]) ctx.fillRect(x + dx - 1, ty, 2, 15);
      for (const dy of [4, 10]) ctx.fillRect(x - 9, ty + dy, 18, 2);
      ctx.restore();
      ctx.fillStyle = "#fffaf2";
      ctx.beginPath();
      ctx.moveTo(x - 4, ty);
      ctx.lineTo(x, ty + 4);
      ctx.lineTo(x + 4, ty);
      ctx.fill();
    },
  },
  17: { // 턱시도
    top: "#3a3f4a", sleeve: "#3a3f4a", legs: "#3a3f4a",
    deco: (ctx, x, ty) => {
      ctx.fillStyle = "#fffaf2";
      ctx.beginPath();
      ctx.moveTo(x - 3.5, ty);
      ctx.lineTo(x + 3.5, ty);
      ctx.lineTo(x, ty + 13);
      ctx.fill();
      ctx.fillStyle = "#e8463c";
      ctx.beginPath();
      ctx.moveTo(x, ty + 2);
      ctx.lineTo(x - 3.5, ty);
      ctx.lineTo(x - 3.5, ty + 4);
      ctx.closePath();
      ctx.moveTo(x, ty + 2);
      ctx.lineTo(x + 3.5, ty);
      ctx.lineTo(x + 3.5, ty + 4);
      ctx.fill();
      for (const dy of [7, 10]) dot(ctx, x, ty + dy, 0.8, "#3a3f4a");
    },
  },
  18: { // 세일러복
    top: "#fffdf6", sleeve: "#fffdf6", legs: "#353e60",
    deco: (ctx, x, ty) => {
      ctx.save();
      ctx.translate(x, ty);
      const navy = "#293d70";

      // 블라우스 아래 허리선에서 펼쳐지는 맞주름 치마
      ctx.fillStyle = navy;
      ctx.beginPath();
      ctx.moveTo(-8, 10);
      ctx.lineTo(8, 10);
      ctx.lineTo(12, 16);
      ctx.quadraticCurveTo(0, 18.5, -12, 16);
      ctx.fill();
      ctx.fillStyle = "#465d91";
      for (const i of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.moveTo(i * 5 - 1.6, 11);
        ctx.lineTo(i * 5 + 1.6, 11);
        ctx.lineTo(i * 7 + 2.5, 17 - Math.abs(i) * 0.5);
        ctx.lineTo(i * 7 - 2.5, 17 - Math.abs(i) * 0.5);
        ctx.fill();
      }

      // 흰 가슴판을 감싸는 남색 세일러 칼라
      ctx.fillStyle = navy;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(-4, 0);
      ctx.lineTo(0, 4.8);
      ctx.lineTo(4, 0);
      ctx.lineTo(8, 0);
      ctx.lineTo(8, 4);
      ctx.lineTo(0, 8);
      ctx.lineTo(-8, 4);
      ctx.fill();
      ctx.strokeStyle = "#fffdf6";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-7.5, 2.5);
      ctx.lineTo(0, 6.5);
      ctx.lineTo(7.5, 2.5);
      ctx.stroke();

      ctx.fillStyle = "#ed394a";
      ctx.beginPath();
      ctx.moveTo(-1, 6);
      ctx.lineTo(-2, 11);
      ctx.lineTo(0, 13);
      ctx.lineTo(2, 11);
      ctx.lineTo(1, 6);
      ctx.fill();
      ctx.fillStyle = "#ff6164";
      ctx.beginPath();
      ctx.roundRect(-2, 4.5, 4, 3, 1);
      ctx.fill();
      ctx.restore();
    },
  },
};

/** 머리 장식 그림 하나 (hy: 머리 가운데 높이, t: 시각 초, 반짝임처럼 움직이는 것만 쓴다). hood 가 있으면 머리카락 대신 머리를 다 덮고, draw 는 얼굴 위에 */
export type HatArt = {
  hood?: (ctx: CanvasRenderingContext2D, x: number, hy: number, t: number) => void;
  draw?: (ctx: CanvasRenderingContext2D, x: number, hy: number, t: number) => void;
  /** 적으면 쓴 사람이 둥둥 떠다닌다 (floating.ts) */
  float?: FloatArt;
};

/** 장식 10~14번은 크리스마스 선물 전용, 21~24번은 업적 보상 전용 (rewardhatart.ts), 25~27번은 우주 뽑기 전용 (spaceart.ts), 28~30번은 대마법사 뽑기 전용 (mageart.ts), 31~32번은 크리스마스 뽑기 전용 (xmasart.ts). */
export const hatArt: Partial<Record<number, HatArt>> = {
  ...REWARD_HAT_ART,
  25: OCTOPUS_HAT,
  26: PLANET_PIN,
  27: SPACE_HELMET,
  28: OWL_HAT,
  29: POTION_PIN,
  30: MAGE_HAT,
  31: CANE_PIN,
  32: WREATH_BAND,
  15: { // 별빛 모자
    draw: (ctx, x, hy) => {
      ctx.translate(x, hy);
      ctx.rotate(-0.09);
      ctx.fillStyle = "#6355ad";
      ctx.beginPath();
      ctx.moveTo(-15, -10);
      ctx.bezierCurveTo(-8, -28, -3, -36, 15, -24);
      ctx.quadraticCurveTo(6, -25, 15, -10);
      ctx.fill();
      ctx.fillStyle = "#9d91ed";
      ctx.beginPath();
      ctx.moveTo(-13, -14);
      ctx.quadraticCurveTo(0, -18, 12, -15);
      ctx.lineTo(15, -10);
      ctx.lineTo(-15, -9);
      ctx.fill();
      oval(ctx, 0, -9, 19, 4, "#463d84");
      oval(ctx, 0, -10, 19, 3.3, "#7567c8");
      star(ctx, 14, -23, 4.6);
      star(ctx, -7, -15, 3.6);
      dot(ctx, 0, -21, 1, "#fff4bb");
    },
  },
  16: { // 딸기 베레모
    draw: (ctx, x, hy) => {
      ctx.translate(x, hy);
      ctx.rotate(0.16);
      oval(ctx, 0, -13, 15, 5, "#c9425b");
      oval(ctx, 0, -16, 17, 8, "#f65c71");
      for (const [x, y] of [[-12, -16], [-7, -19], [-3, -15], [3, -19], [7, -15], [12, -17]]) {
        oval(ctx, x, y, 0.8, 1.25, "#ffe29c", x * 0.04);
      }
      for (const side of [-1, 1]) oval(ctx, side * 3, -23, 4.5, 1.9, "#529561", side * 0.3);
      oval(ctx, 0, -24, 1.8, 3.1, "#6cb566", 0.35);
      for (const dx of [-3, 3]) oval(ctx, -10 + dx, -10, 3.6, 2.8, "#fff4d9", dx * -0.16);
      dot(ctx, -10, -10, 1.8, "#ffcb65");
    },
  },
  17: { // 비행 고글
    draw: (ctx, x, hy) => {
      ctx.translate(x, hy - 11);
      ctx.rotate(-0.08);
      ctx.fillStyle = "#834632";
      ctx.beginPath();
      ctx.roundRect(-16, -2, 32, 4, 2);
      ctx.fill();
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          oval(ctx, side * (15 - i), -4 + i * 2.4, 4.7 - i * 0.8, 1.75, "#fff8df", -side * 0.55);
        }
        const cx = side * 6.4;
        dot(ctx, cx, 0, 6.3, "#965433");
        dot(ctx, cx, -0.5, 5.8, "#ffca61");
        dot(ctx, cx, -0.5, 4.3, "#4788a7");
        oval(ctx, cx, 0.5, 3.8, 3, "#76d9ed");
        oval(ctx, cx - 1.3, -2, 1.8, 0.9, "#edffff", -0.65);
      }
    },
  },
  18: { // 수련 머리핀
    draw: (ctx, x, hy) => {
      ctx.translate(x + 10, hy - 10);
      ctx.rotate(0.42);
      for (const side of [-1, 1]) {
        oval(ctx, side * 5, 0, 5.6, 2.6, "#419e80", -side * 0.26);
      }
      for (let i = -2; i <= 2; i++) {
        const angle = i * 0.61;
        oval(ctx, 4.6 * Math.sin(angle), -4.6 * Math.cos(angle), 2.5, 5.4,
          i % 2 ? "#ff94b7" : "#ffd0de", angle);
      }
      for (const side of [-1, 1]) oval(ctx, side * 2.8, -1, 3.8, 1.9, "#fff2e8", -side * 0.32);
      dot(ctx, 0, 0, 2.2, "#ffca55");
      dot(ctx, 7, 3, 1.6, "#fff6dc");
      dot(ctx, 8, 6.5, 1.2, "#fff6dc");
    },
  },
  19: { // 데님 볼캡
    draw: (ctx, x, hy) => {
      ctx.translate(x, hy);
      ctx.rotate(-0.1);
      ctx.fillStyle = "#527ebc";
      ctx.beginPath();
      ctx.moveTo(-15, -8);
      ctx.bezierCurveTo(-15, -25, 14, -25, 15, -8);
      ctx.quadraticCurveTo(0, -11, -15, -8);
      ctx.fill();
      oval(ctx, 0, -20.3, 2.1, 1.2, "#344e83");
      oval(ctx, -5, -8, 14, 2.8, "#344e83", -0.06);
      oval(ctx, -5, -8.9, 14, 2.3, "#4268a5", -0.06);
      ctx.strokeStyle = "#fff5dc";
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-7, -13.5);
      ctx.bezierCurveTo(-3, -18.5, -2, -10.5, 2, -15);
      ctx.stroke();
      dot(ctx, 3.5, -16.5, 1.4, "#ffcf65");
    },
  },
  20: { // 민트 헤드폰
    draw: (ctx, x, hy) => {
      ctx.translate(x, hy);
      ctx.strokeStyle = "#39435f";
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.ellipse(0, 1, 16, 19, 0, Math.PI, TAU);
      ctx.stroke();
      ctx.strokeStyle = "#77dfcb";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 1, 16.8, 19.8, 0, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      for (const side of [-1, 1]) {
        oval(ctx, side * 15, 1, 4, 6.6, "#39435f");
        oval(ctx, side * 16.7, 1, 3.3, 5.3, "#77dfcb");
        oval(ctx, side * 17.4, 1, 1.5, 3, "#fff6dc");
      }
    },
  },
};
