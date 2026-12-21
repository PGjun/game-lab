import { DIGS, SHINY } from "./digs";
import type { Catch } from "./types";

/**
 * 금속탐지기로 파낸 것 그림 (digs.ts 번호 순서, 금속탐지기 시안에서 옮김). 줍는 것(findart.ts)처럼 100칸 좌표, 외곽선 없이 어두운 바탕 + 밝은 윗면 + 크림 하이라이트.
 * 상태는 그림 위에 얹는다: 흙 묻음(감정 전) · 낡음(누렇게 바램 + 얼룩) · 깨끗(반짝 점) · 빛남(움직이는 별).
 * 마을에서는 한 번 구운 그림을 붙이고, 빛나는 별만 매 프레임 그린다.
 */

/** 그림에 필요한 것: 번호와 감정 상태 (없으면 감정 전) */
type Dug = Pick<Catch, "sp" | "cond">;

const TAU = Math.PI * 2;
const CREAM = "#fff5d8";

type Pen = {
  shape(d: string, color: string): void;
  stroke(d: string, color: string, w: number): void;
  o(x: number, y: number, rx: number, ry: number, color: string, a?: number): void;
};

function pen(ctx: CanvasRenderingContext2D): Pen {
  return {
    shape(d, color) {
      ctx.fillStyle = color;
      ctx.fill(new Path2D(d));
    },
    stroke(d, color, w) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke(new Path2D(d));
    },
    o(x, y, rx, ry, color, a = 0) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, a, 0, TAU);
      ctx.fill();
    },
  };
}

/** 금괴 한 개 (가운데 u,v, 크기 k) */
function bar(p: Pen, u: number, v: number, k: number): void {
  const pt = (x: number, y: number) => `${(u + x * k).toFixed(1)} ${(v + y * k).toFixed(1)}`;
  p.shape(`M${pt(-30, 4)} L${pt(-22, -12)} L${pt(22, -12)} L${pt(30, 4)} L${pt(30, 14)} L${pt(-30, 14)}Z`, "#c4861b");
  p.shape(`M${pt(-30, 4)} L${pt(30, 4)} L${pt(30, 12)} L${pt(-30, 12)}Z`, "#f0ac22");
  p.shape(`M${pt(-26, 2)} L${pt(-20, -9)} L${pt(20, -9)} L${pt(26, 2)}Z`, "#ffd75a");
  p.o(u - 12 * k, v - 4 * k, 5 * k, 2 * k, CREAM, -0.2);
}

/** 물건 하나 (가운데 0,0, 100칸) */
function drawRaw(ctx: CanvasRenderingContext2D, sp: number): void {
  const p = pen(ctx);
  const { shape, stroke, o } = p;
  switch (sp) {
    case 0: { // 녹슨 깡통
      ctx.rotate(0.12);
      shape("M-27 -30 L27 -30 L30 34 Q0 44 -29 34Z", "#94553a");
      shape("M-27 -30 L23 -30 L20 -4 L26 30 Q0 37 -25 30Z", "#c77a4e");
      shape("M-27 -2 L22 -2 L20 12 L-27 12Z", "#a3593b");
      o(0, -30, 27, 8, "#e2a676");
      o(0, -30, 18, 4.5, "#a8603e");
      o(-12, 21, 4, 4, CREAM);
      break;
    }
    case 1: { // 병뚜껑
      const teeth = Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * TAU, r = i % 2 ? 33 : 40;
        return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r * 0.9).toFixed(1)}`;
      }).join(" ") + "Z";
      shape(teeth, "#b8362f");
      o(-2, -4, 30, 26, "#ea5548");
      o(-2, -4, 17, 15, "#f6e2c2");
      o(-12, -14, 5, 3, CREAM, -0.5);
      break;
    }
    case 2: { // 엉킨 낚싯줄 + 바늘 셋
      stroke("M-34 4 Q-20 -30 4 -14 Q30 4 8 22 Q-16 36 -26 12 Q-30 -6 -6 -4 Q18 -2 24 -22", "#d8d0bf", 4);
      for (const [u, v, a] of [[-30, -8, -0.4], [26, -22, 0.5], [10, 26, 2.6]]) {
        ctx.save();
        ctx.translate(u, v);
        ctx.rotate(a);
        stroke("M0 -16 L0 6 Q0 16 9 14 Q15 11 13 3", "#5f6a74", 6);
        stroke("M-1 -14 L-1 4", "#b8c2ca", 2.4);
        ctx.restore();
      }
      break;
    }
    case 3: { // 굽은 못
      stroke("M-38 -22 L8 -4 Q30 6 22 38", "#6e5949", 11);
      stroke("M-30 -21 L6 -7 Q24 0 22 18", "#a58f7c", 4);
      o(-40, -23, 7, 15, "#5a4638", -0.4);
      break;
    }
    case 4: { // 단추
      o(0, 4, 36, 33, "#b9653a");
      o(-2, 0, 33, 30, "#e38b55");
      o(-2, 0, 22, 20, "#d27744");
      for (const [u, v] of [[-9, -8], [5, -8], [-9, 6], [5, 6]]) o(u, v, 4.5, 4.5, "#7a3f20");
      stroke("M-22 -18 Q-28 -6 -26 6", "#ffc89a", 5);
      break;
    }
    case 5: { // 녹슨 숟가락
      ctx.rotate(-0.6);
      stroke("M0 -6 L0 44", "#7e4f34", 11);
      stroke("M-2 -2 L-2 36", "#b5774f", 4);
      o(0, -24, 18, 23, "#7e4f34");
      o(-2, -26, 14, 18, "#b5774f");
      o(5, -16, 5, 4, "#8f5a3c");
      o(-7, -34, 4, 3, CREAM, -0.4);
      break;
    }
    case 6: { // 놋쇠 나침반: 고리 + 둥근 몸 + 바늘
      stroke("M-8 -40 A8 8 0 1 1 8 -40", "#a8782c", 6);
      o(0, 4, 38, 36, "#a8782c");
      o(-2, 0, 35, 33, "#e3b04f");
      o(-1, 2, 27, 25, "#f6ecd2");
      shape("M-1 -18 L5 2 L-1 22 L-7 2Z", "#8d9ba8");
      shape("M-1 -18 L5 2 L-7 2Z", "#e2574c");
      o(-1, 2, 3, 3, "#5a4638");
      o(-20, -16, 5, 3, CREAM, -0.6);
      break;
    }
    case 7: { // 회중시계: 사슬 + 금빛 몸 + 바늘
      stroke("M-4 -38 Q-30 -46 -40 -24", "#c99a3a", 5);
      o(0, -36, 6, 5, "#b88a2e");
      o(2, 6, 36, 35, "#b88a2e");
      o(0, 3, 33, 32, "#f0c75a");
      o(0, 4, 26, 25, "#fbf3dc");
      stroke("M0 4 L0 -12 M0 4 L12 10", "#5a4638", 4);
      o(-18, -14, 5, 3, CREAM, -0.6);
      break;
    }
    case 8: { // 뱃종: 고리 + 종 몸 + 띠 + 추
      stroke("M-9 -36 A9 9 0 1 1 9 -36", "#7a4c22", 7);
      shape("M-20 -32 Q-26 -6 -36 26 L36 26 Q26 -6 20 -32 Q0 -40 -20 -32Z", "#8a5a2a");
      shape("M-18 -30 Q-23 -6 -31 20 L24 20 Q18 -6 16 -30 Q0 -36 -18 -30Z", "#c98a45");
      shape("M-36 22 L36 22 L38 32 L-38 32Z", "#a86c34");
      o(0, 34, 7, 6, "#6e451f");
      o(-12, -16, 4, 8, CREAM, 0.15);
      break;
    }
    case 9: { // 청자 항아리: 비췻빛 몸 + 흰 구름 무늬
      shape("M-14 -40 L14 -40 L12 -30 Q38 -22 38 6 Q38 34 16 40 L-16 40 Q-38 34 -38 6 Q-38 -22 -12 -30Z", "#4f8a74");
      shape("M-12 -38 L12 -38 L10 -30 Q32 -20 33 4 Q33 28 12 34 L-14 34 Q-34 28 -34 4 Q-33 -20 -10 -30Z", "#86c3a8");
      o(0, -38, 14, 4, "#3e6f5d");
      stroke("M-16 2 q5 -7 10 0 q5 -7 10 0 M2 18 q5 -7 10 0", "#e6f3ec", 3);
      o(-20, -10, 4, 9, CREAM, 0.3);
      break;
    }
    case 10: { // 놋그릇: 넓은 그릇 + 안쪽
      shape("M-40 -6 Q-36 30 0 32 Q36 30 40 -6Z", "#a87d33");
      shape("M-38 -6 Q-32 24 0 26 Q28 24 34 -6Z", "#e2bb5c");
      o(0, -6, 40, 11, "#c79a3e");
      o(0, -5, 33, 7, "#8a6326");
      shape("M-14 30 L14 30 L12 38 L-12 38Z", "#a87d33");
      o(-24, 6, 4, 6, CREAM, 0.4);
      break;
    }
    case 11: { // 옛 등잔: 나무 받침 + 흙 접시 + 심지
      shape("M-5 -10 L5 -10 L7 30 L-7 30Z", "#6e4a2a");
      o(0, 34, 22, 7, "#6e4a2a");
      o(-1, 32, 19, 5, "#94673d");
      shape("M-30 -18 Q-26 -2 0 0 Q26 -2 30 -18Z", "#8a5a3a");
      shape("M-28 -18 Q-22 -6 0 -5 Q20 -6 26 -18Z", "#b97c52");
      o(0, -18, 30, 7, "#a06a44");
      o(0, -18, 23, 4, "#5a3a22");
      stroke("M22 -20 L30 -30", "#f6ecd2", 4);
      o(-16, -10, 4, 2.5, CREAM);
      break;
    }
    case 12: { // 은비녀: 긴 대 + 꽃 머리 + 비췻빛 알
      ctx.rotate(-0.7);
      stroke("M0 -18 L0 46", "#8d9ba8", 7);
      stroke("M-1.5 -14 L-1.5 40", "#e2e9ee", 2.5);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU - Math.PI / 2;
        o(Math.cos(a) * 11, -28 + Math.sin(a) * 11, 8, 8, "#aab6c0");
      }
      o(0, -28, 9, 9, "#4f8a74");
      o(-1, -30, 6, 6, "#86c3a8");
      o(-3, -32, 2, 2, CREAM);
      break;
    }
    case 13: { // 백자 술병: 흰 몸 + 푸른 꽃 무늬
      shape("M-8 -44 L8 -44 L7 -24 Q32 -4 32 18 Q32 40 0 40 Q-32 40 -32 18 Q-32 -4 -7 -24Z", "#cfccc2");
      shape("M-6 -42 L6 -42 L5 -24 Q27 -5 28 16 Q27 34 0 34 Q-27 34 -28 16 Q-27 -5 -5 -24Z", "#f7f4ec");
      o(0, -44, 8, 3, "#b9b5aa");
      stroke("M-14 18 Q-4 4 10 14 M-4 8 L-2 2 M4 10 L8 4", "#4a6fb0", 3);
      o(-6, 22, 3, 3, "#4a6fb0");
      o(-16, -2, 4, 8, CREAM, 0.4);
      break;
    }
    case 14: { // 해적주화: 금화 + 해골
      o(0, 4, 38, 36, "#c4861b");
      o(-2, 0, 35, 33, "#ffcd3e");
      o(-2, 0, 27, 25, "#f0ac22");
      o(-2, -6, 12, 11, "#b77714");
      shape("M-10 0 L6 0 L5 12 L-9 12Z", "#b77714");
      o(-7, -6, 3.5, 3.5, "#f0ac22");
      o(3, -6, 3.5, 3.5, "#f0ac22");
      stroke("M-20 -20 Q-27 -10 -26 2", CREAM, 5);
      break;
    }
    case 15: { // 금괴
      bar(p, 0, 4, 1.35);
      break;
    }
    case 16: { // 금괴더미: 세 개 겹침
      bar(p, -24, 10, 0.9);
      bar(p, 24, 10, 0.9);
      bar(p, 0, -12, 0.9);
      break;
    }
    case 17: { // 밧줄 뭉치 (상자)
      o(0, 6, 40, 26, "#8f6a3c");
      for (const [rx, ry, c] of [[38, 24, "#c9a26a"], [28, 17, "#b58a52"], [18, 11, "#c9a26a"]] as const) {
        ctx.strokeStyle = c;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(0, 4, rx, ry, 0, 0, TAU);
        ctx.stroke();
      }
      o(0, 4, 9, 5, "#6e4f2b");
      stroke("M36 10 Q46 22 38 34 Q32 42 40 46", "#c9a26a", 7);
      stroke("M-30 -6 Q-14 -14 4 -14", "#ead2a0", 2.5);
      break;
    }
    case 18: { // 낡은 장화 (상자)
      ctx.rotate(-0.1);
      shape("M-14 -42 L14 -42 L16 8 Q40 12 42 26 L42 36 L-22 36 L-22 6 Q-20 -20 -14 -42Z", "#4f5a3c");
      shape("M-10 -38 L10 -38 L12 6 Q34 12 36 24 L-16 24 L-16 6 Q-14 -18 -10 -38Z", "#6f7d52");
      shape("M-24 30 L44 30 L44 40 L-24 40Z", "#2e3326");
      shape("M-16 -44 L16 -44 L16 -34 L-16 -34Z", "#3f4830");
      shape("M14 4 L26 6 L24 16 L12 14Z", "#8a6a44");
      stroke("M15 5 l9 9 M24 6 l-9 9", "#5d4528", 1.6);
      stroke("M-8 -30 L-8 0", "#93a26c", 3);
      break;
    }
    case 19: { // 깨진 랜턴 (상자)
      stroke("M-12 -40 Q0 -54 12 -40", "#3c3f46", 5);
      shape("M-22 -36 L22 -36 L18 -26 L-18 -26Z", "#4f535c");
      shape("M-18 -26 L18 -26 L18 26 L-18 26Z", "#e9a94a");
      shape("M-12 -22 L4 -22 L4 22 L-12 22Z", "#f7cf7a");
      stroke("M2 -18 L10 -4 L4 6 L12 18", "#fff2cf", 2);
      stroke("M10 -4 L16 -8", "#fff2cf", 1.6);
      for (const u of [-18, 0, 18]) stroke(`M${u} -26 L${u} 26`, "#3c3f46", 4);
      shape("M-24 26 L24 26 L20 38 L-20 38Z", "#4f535c");
      o(-6, 31, 8, 2, "#7c818b");
      break;
    }
    case 20: { // 돛천 조각 (상자)
      ctx.rotate(0.12);
      shape("M-40 -30 L34 -36 L28 -20 L40 -8 L30 4 L38 20 L22 30 L-36 34 Z", "#d8cba8");
      shape("M-34 -24 L28 -30 L24 -18 L32 -8 L24 4 L30 18 L18 26 L-30 28 Z", "#f0e4c6");
      shape("M-34 -4 L28 -8 L27 2 L-34 6Z", "#c8524a");
      stroke("M-30 -20 L22 -25 M-30 16 L18 12", "#bfae86", 2);
      stroke("M-28 -14 l4 0 M-18 -15 l4 0 M-8 -16 l4 0 M2 -17 l4 0", "#a89770", 1.5);
      break;
    }
    case 21: { // 녹슨 열쇠 (상자)
      ctx.rotate(-0.5);
      o(-28, 0, 18, 18, "#8e4a28");
      o(-28, 0, 9, 9, "#e9d6bd");
      shape("M-12 -5 L40 -5 L40 5 L-12 5Z", "#8e4a28");
      shape("M24 5 L30 5 L30 16 L24 16Z M34 5 L40 5 L40 13 L34 13Z", "#8e4a28");
      shape("M-10 -4 L38 -4 L38 0 L-10 0Z", "#c97a45");
      stroke("M-40 -8 Q-34 -16 -24 -16", "#d99566", 3);
      o(4, 1, 3, 2, "#5e2f17");
      break;
    }
    case 22: { // 낡은 동전 (상자): 네모 구멍 엽전 + 초록 녹
      o(2, 4, 32, 32, "#7a4a2a");
      o(0, 0, 32, 32, "#b8703f");
      o(0, 0, 25, 25, "#d48b55");
      shape("M-9 -9 L9 -9 L9 9 L-9 9Z", "#7a4a2a");
      shape("M-6 -6 L6 -6 L6 6 L-6 6Z", "#e9d6bd");
      o(-16, 12, 6, 4, "#6fa38a");
      o(14, -15, 4, 3, "#6fa38a");
      stroke("M-20 -10 Q-14 -20 -4 -23", "#f2c296", 3);
      break;
    }
    case 23: { // 낡은 은화 (상자): 닻 무늬
      o(2, 4, 34, 34, "#7d8790");
      o(0, 0, 34, 34, "#aeb8c1");
      o(0, 0, 27, 27, "#cfd7de");
      stroke("M0 -16 L0 14 M-9 -10 L9 -10 M-14 4 Q-12 16 0 16 Q12 16 14 4", "#8d98a2", 4);
      o(0, -18, 4, 4, "#8d98a2");
      stroke("M-22 -12 Q-16 -22 -6 -25", "#f4f8fb", 3);
      o(20, 16, 5, 3, "#6f6559");
      break;
    }
  }
}

/** 흙 묻음: 흙빛을 물건에만 덮고 흙덩이를 몇 개 얹는다 (그림 칸에서만: 물건 혼자 그려진 캔버스) */
function dirty(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = "rgba(122,86,52,0.62)";
  ctx.fillRect(-60, -60, 120, 120);
  ctx.restore();
  const p = pen(ctx);
  for (const [u, v, rx, ry] of [[-18, 12, 14, 9], [14, -14, 11, 8], [20, 20, 9, 6], [-10, -24, 7, 5]]) {
    p.o(u, v + 2, rx, ry, "#6b4a2c");
    p.o(u - 1, v, rx - 2, ry - 2, "#93693f");
  }
}

/** 낡음: 누렇게 바래고 얼룩 */
function worn(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = "rgba(110,92,70,0.38)";
  ctx.fillRect(-60, -60, 120, 120);
  const p = pen(ctx);
  for (const [u, v, r] of [[-14, 10, 8], [16, -8, 6], [6, 22, 5]]) p.o(u, v, r, r * 0.8, "rgba(98,64,38,0.45)");
  ctx.restore();
}

/** 반짝 별 (가운데 u,v, 크기 r) */
function glint(ctx: CanvasRenderingContext2D, u: number, v: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(u, v - r);
  ctx.quadraticCurveTo(u, v, u + r, v);
  ctx.quadraticCurveTo(u, v, u, v + r);
  ctx.quadraticCurveTo(u, v, u - r, v);
  ctx.quadraticCurveTo(u, v, u, v - r);
  ctx.fill();
}

const GLINTS = [[-24, -18], [20, -24], [26, 12], [-8, 16], [-30, 8]] as const;

/** 빛나는 것: 별이 돌아가며 반짝 (100칸, t 초) */
function shine(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.fillStyle = "#fffbe6";
  GLINTS.forEach(([u, v], i) => {
    const tw = Math.sin(t * 4 + i * 2.1);
    if (tw > 0.1) glint(ctx, u, v, 3 + 6 * tw);
  });
}

/** 깨끗: 멈춘 반짝 점 둘 */
function clean(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "#ffffff";
  glint(ctx, -22, -20, 7);
  glint(ctx, 22, 10, 4.5);
}

/** 물건 + 상태를 그린다 (가운데 x,y, 길이 s). 흙·낡음은 혼자 그려진 캔버스에서만 맞게 덮인다 */
const shines = (h: Dug) => !!DIGS[h.sp]?.shine || h.cond === SHINY;

function drawHeldRaw(ctx: CanvasRenderingContext2D, h: Dug, x: number, y: number, s: number, t: number | null): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 100, s / 100);
  ctx.save();
  drawRaw(ctx, h.sp);
  ctx.restore();
  const relic = DIGS[h.sp]?.kind === "relic";
  if (relic && h.cond === undefined) dirty(ctx);
  else if (relic && h.cond === 0) worn(ctx);
  else if (relic && h.cond === 2) clean(ctx);
  if (t !== null && shines(h)) shine(ctx, t);
  ctx.restore();
}

const baked = new Map<string, HTMLCanvasElement>();
/** 한 번 구운 그림 (빛남 별 빼고). px: 캔버스 한 변 */
function bakedLoot(h: Dug, px: number): HTMLCanvasElement {
  const key = `${h.sp}.${h.cond ?? "d"}.${px}`;
  let c = baked.get(key);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = px;
    drawHeldRaw(c.getContext("2d")!, h, px / 2, px / 2, px * 0.86, null);
    baked.set(key, c);
  }
  return c;
}

/** 마을에 그리기 (가운데 x,y, 길이 s): 구운 그림 + 빛남 별 */
export function drawDig(ctx: CanvasRenderingContext2D, h: Dug, x: number, y: number, s: number, t: number): void {
  const img = bakedLoot(h, 128);
  const box = s / 0.86;
  ctx.drawImage(img, x - box / 2, y - box / 2, box, box);
  if (shines(h)) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s / 100, s / 100);
    shine(ctx, t);
    ctx.restore();
  }
}

/** 칸·알림용 그림 (화면 w×h px, 기기 배율만큼 크게, 짧은 변에 맞춘다). 빛남 별은 멈춘 때로 */
export function digCanvas(h: Dug, w: number, hgt: number): HTMLCanvasElement {
  const dpr = devicePixelRatio || 1;
  const c = document.createElement("canvas");
  c.width = Math.round(w * dpr);
  c.height = Math.round(hgt * dpr);
  c.style.width = `${w}px`;
  c.style.height = `${hgt}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  drawHeldRaw(ctx, h, w / 2, hgt / 2, Math.min(w, hgt) * 0.86, 0.35);
  return c;
}

/** 감정대 그림: 움직이는 빛남 + 닦인 정도(wipe 0~1)만큼 흙을 걷어 낸다 */
export function drawAppraise(ctx: CanvasRenderingContext2D, h: Dug, x: number, y: number, s: number, t: number, wipe: number): void {
  const result = h.cond !== undefined;
  const dirtyImg = bakedLoot({ sp: h.sp }, 256);
  const box = s / 0.86;
  if (!result || wipe < 1) ctx.drawImage(dirtyImg, x - box / 2, y - box / 2, box, box);
  if (!result) return;
  // 닦인 만큼 왼쪽부터 결과 그림이 드러난다 (천 지나간 자리)
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - box / 2, y - box / 2, box * wipe, box);
  ctx.clip();
  ctx.drawImage(bakedLoot(h, 256), x - box / 2, y - box / 2, box, box);
  if (wipe >= 1 && h.cond === SHINY) {
    ctx.translate(x, y);
    ctx.scale(s / 100, s / 100);
    shine(ctx, t);
  }
  ctx.restore();
}
