import { BLOB_R } from "@party/art";
import { drawKid, type OutfitArt } from "./kid";
import type { Vec } from "./types";

/**
 * 블랙잭 딜러 차림: 흰 셔츠 + 초록 조끼 + 분홍 나비넥타이, 머리엔 초록 챙 띠(바이저).
 * 딜러 전용이라 옷가게 번호 없이 drawKid 의 draft(옷 시안 자리)로 입히고, 챙 띠는 그린 뒤 머리 위에 (옷가게 표·저장과 상관없다).
 * 그리는 방식은 다른 옷과 같다: 몸통 색(top) 위에 deco, 머리 장식은 머리 가운데(hy) 기준.
 */
const TAU = Math.PI * 2;
const VEST = "#2f7d5c", VEST_DARK = "#205c43", GOLD = "#ffce4b", TIE = "#e8577a";

export const DEALER_OUTFIT: OutfitArt = {
  top: "#fffdf6", sleeve: "#fffdf6", legs: "#4a3a30",
  deco: (ctx, x, ty) => {
    // 조끼: 양쪽 앞판 (가운데 셔츠가 V 로 보인다), 아래 끝은 뾰족
    ctx.fillStyle = VEST;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + side * 3, ty);
      ctx.lineTo(x + side * 8.6, ty + 0.5);
      ctx.quadraticCurveTo(x + side * 9.6, ty + 8, x + side * 8.6, ty + 14.6);
      ctx.lineTo(x + side * 1.2, ty + 15.4);
      ctx.lineTo(x + side * 0.6, ty + 8.5);
      ctx.closePath();
      ctx.fill();
    }
    // 앞판 가장자리 금빛 선 · 단추
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 0.8;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + side * 3, ty + 0.3);
      ctx.lineTo(x + side * 0.6, ty + 8.5);
      ctx.lineTo(x + side * 1.2, ty + 15);
      ctx.stroke();
    }
    ctx.fillStyle = GOLD;
    for (const dy of [10.5, 13.2]) {
      ctx.beginPath(); ctx.arc(x - 2.4, ty + dy, 0.8, 0, TAU); ctx.fill();
    }
    // 주머니
    ctx.fillStyle = VEST_DARK;
    ctx.fillRect(x + 4, ty + 9, 3.4, 1);
    // 나비넥타이
    ctx.fillStyle = TIE;
    ctx.beginPath();
    ctx.moveTo(x, ty + 2);
    ctx.lineTo(x - 4.2, ty - 0.2);
    ctx.lineTo(x - 4.2, ty + 4.2);
    ctx.closePath();
    ctx.moveTo(x, ty + 2);
    ctx.lineTo(x + 4.2, ty - 0.2);
    ctx.lineTo(x + 4.2, ty + 4.2);
    ctx.fill();
    ctx.fillStyle = "#b83a5c";
    ctx.beginPath(); ctx.arc(x, ty + 2, 1.3, 0, TAU); ctx.fill();
  },
};

/** 딜러 챙 띠 (hatArt 와 같은 꼴: 머리 가운데 x, hy) */
export const DEALER_VISOR = {
  draw: (ctx: CanvasRenderingContext2D, x: number, hy: number) => {
    ctx.translate(x, hy);
    // 머리띠
    ctx.fillStyle = VEST_DARK;
    ctx.beginPath();
    ctx.ellipse(0, -9, 15.2, 4.4, 0, Math.PI, TAU);
    ctx.ellipse(0, -7.6, 15.2, 3.4, 0, 0, Math.PI);
    ctx.fill();
    // 앞으로 나온 반투명 초록 챙
    ctx.fillStyle = "rgba(79,174,126,.82)";
    ctx.beginPath();
    ctx.ellipse(0, -6.4, 16.5, 5.2, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.beginPath();
    ctx.ellipse(-4, -5.4, 7, 1.4, -0.08, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = VEST_DARK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, -6.4, 16.5, 5.2, 0, 0, Math.PI);
    ctx.stroke();
  },
};

/** 딜러 얼굴 (머리색 번호 · 긴 단발 · 반짝 속눈썹 · 넓은 볼 · 갸름한 얼굴, 번호 뜻은 kidface.ts · kidhair.ts) */
const FACE = { color: 12, hair: 11, eye: 4, blush: 2, shape: 2 };

/** 딜러 (발 가운데 feet, look: 보는 쪽) */
export function drawDealer(ctx: CanvasRenderingContext2D, feet: Vec, t: number, look: Vec): void {
  const head = drawKid(ctx, { x: feet.x, y: feet.y - BLOB_R }, FACE.color, t, {
    hair: FACE.hair, eye: FACE.eye, blush: FACE.blush, shape: FACE.shape, outfit: -1, hat: -1, draft: DEALER_OUTFIT, step: 0, stride: 0, look,
  });
  ctx.save();
  DEALER_VISOR.draw(ctx, head.x, head.y);
  ctx.restore();
}
