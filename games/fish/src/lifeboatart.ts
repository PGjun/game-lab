import type { Boat } from "./boats";
import { cream, fill, line, round } from "./shiputil";

const orange = "#ed9560";
const shade = "#c7774d";
const grey = "#62656b";
/** 그림 크기 (시안 그대로) */
const S = 0.9;

/**
 * 구명보트 (튜브형 모터 구명정, 시안 app/lifeboat-preview.ts 3번). 배 자리가 가운데, 뱃머리가 +x (모터가 뒤).
 * 탄 사람은 핸들 뒤 한 자리 (boats.ts LIFEBOAT 갑판 자리)에 서서 두 번 나눠 그린다:
 * back = 모터 · 튜브 · 바닥 · 핸들 (사람보다 먼저), front = 앞 튜브 (사람 다리를 가린다)
 */
export function drawLifeboatBack(ctx: CanvasRenderingContext2D, b: Pick<Boat, "x" | "y" | "f">, bob: number): void {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(b.f * S, S);
  ctx.translate(0, bob / S);
  round(ctx, -51, -19, 13, 26, 4, "#59616a");
  round(ctx, -53, -24, 15, 12, 4, "#777d82");
  round(ctx, -43, -24, 86, 42, 20, shade);
  round(ctx, -43, -27, 86, 39, 19, orange);
  round(ctx, -31, -17, 62, 20, 10, "#b67e56");
  round(ctx, -25, -13, 50, 13, 6, "#d9aa76");
  line(ctx, "M-28 -22 L-25 -16 M25 -22 L22 -16", cream, 4);
  // 핸들
  round(ctx, 13, -15, 8, 8, 2, grey);
  ctx.strokeStyle = grey;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(17, -18, 5, 0, Math.PI * 2);
  ctx.stroke();
  line(ctx, "M12 -18 H22 M17 -18 V-13", grey, 1.5);
  ctx.restore();
}

export function drawLifeboatFront(ctx: CanvasRenderingContext2D, b: Pick<Boat, "x" | "y" | "f">, bob: number): void {
  ctx.save();
  ctx.translate(b.x, b.y + bob);
  ctx.scale(b.f * S, S);
  fill(ctx, "M-43 -7 Q-40 10 -24 12 H24 Q39 12 43 -7 V0 Q42 18 24 19 H-24 Q-43 18 -43 0 Z", shade);
  fill(ctx, "M-43 -7 Q-39 4 -24 4 H24 Q39 4 43 -7 Q42 12 24 12 H-24 Q-42 12 -43 -7 Z", orange);
  line(ctx, "M-26 5 L-24 11 M24 5 L22 11", cream, 4);
  line(ctx, "M-18 13 Q0 18 18 13", "#9a6749", 1.5);
  ctx.restore();
}
