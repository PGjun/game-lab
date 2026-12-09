import { kidColors } from "./kid";
import type { Vec } from "./types";

export const WATER_ANIM_TIME = 0.75;
export type Watering = { started: number; left: boolean };

/** 같은 물 주기 동작을 손에 맞춰 좌우로 뒤집는다. */
export function drawWatering(ctx: CanvasRenderingContext2D, hand: Vec, age: number, still: boolean, left: boolean) {
  const side = left ? -1 : 1;
  const tilt = still ? 0.45 : 0.58 * Math.min(1, age / 0.17, (WATER_ANIM_TIME - age) / 0.18);
  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.scale(side, 1);
  ctx.rotate(tilt);
  ctx.strokeStyle = "#568c86";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(-5, -2, 5, 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  fill(ctx, "#568c86", "M3 1 L13 -7 L15 -4 L7 6Z");
  fill(ctx, "#83b7a8", "M-5 -2 Q0 -4 6 -2 L6 5 Q6 8 3 8 L-3 8 Q-6 8 -6 5Z");
  oval(ctx, 0, -2, 5.2, 1.5, "#568c86");
  oval(ctx, 14, -6, 1.9, 2.8, "#83b7a8", -0.55);
  ctx.restore();

  if (age < 0.12 || age >= WATER_ANIM_TIME - 0.1) return;
  const tip = { x: hand.x + side * (14 * Math.cos(tilt) + 6 * Math.sin(tilt)),
    y: hand.y + 14 * Math.sin(tilt) - 6 * Math.cos(tilt) };
  for (let i = 0; i < 8; i++) {
    const u = ((still ? 0.4 : age * 3.1) + i * 0.151) % 1;
    const x = tip.x + side * (10 + (i % 3 - 1) * 4) * u;
    const y = tip.y + 21 * u * u - Math.sin(Math.PI * u) * 4;
    oval(ctx, x, y, u > 0.9 ? 2.2 : 1.25, u > 0.9 ? 0.8 : 1.75, "#a6ddf3");
  }
}

export function drawSeedPacket(ctx: CanvasRenderingContext2D, crop: number, x: number, y: number) {
  ctx.fillStyle = "#f1dcad";
  ctx.beginPath();
  ctx.roundRect(x - 5, y - 9, 10, 12, 2);
  ctx.fill();
  oval(ctx, x, y - 3, 2.7, 2.1, cropArt[crop].skin);
  oval(ctx, x + 0.7, y - 5.3, 1.6, 0.9, cropArt[crop].leaf, -0.3);
}

export const cropArt = [
  { name: "당근", seed: "#bc965d", skin: "#e98d4d", light: "#ffb26b", leaf: "#78a052", shade: "#4f8649",
    roots: "M-10 -3 C-13 -11 10 -12 10 -3 Q7 7 -1 19 Q-5 22 -5 16Z", leafShape: "M0 0 Q-14 -1 -17 -13 Q-11 -11 -8 -14 Q-17 -17 -15 -22 Q-9 -23 -5 -15 Q-8 -23 -4 -26 Q1 -25 2 -14 Q4 -24 9 -23 Q13 -20 6 -12 Q14 -17 17 -12 Q20 -6 0 0Z" },
  { name: "무", seed: "#a36c50", skin: "#f4ecd6", light: "#fff9e9", leaf: "#82a95a", shade: "#54864a",
    roots: "M-11 -5 Q-9 -13 5 -10 C17 -8 13 3 6 10 Q1 17 -3 19 Q-10 17 -11 -5Z", leafShape: "M0 0 C-10 0 -16 -7 -13 -12 Q-23 -15 -20 -21 Q-8 -23 -4 -12 Q-12 -26 -5 -29 Q5 -31 3 -14 Q7 -23 14 -22 Q21 -21 12 -13 Q20 -15 19 -8 Q15 -1 0 0Z" },
  { name: "양파", seed: "#675144", skin: "#d4a15a", light: "#edc681", leaf: "#79a665", shade: "#548c61",
    roots: "M-3 -12 Q-1 -9 1 -12 Q3 -6 8 -3 C20 4 14 16 3 17 C-8 18 -18 9 -11 1 Q-5 -4 -3 -12Z", leafShape: "M0 1 Q-1 -18 -11 -26 C-13 -17 -6 -11 -3 0Z M-1 0 Q-4 -19 2 -32 Q8 -28 4 -14 L2 1Z M2 1 Q5 -19 16 -23 Q20 -18 10 -11 L5 1Z" },
  { name: "감자", seed: "#c99861", skin: "#c8a26b", light: "#e2bf87", leaf: "#7da252", shade: "#537b49",
    roots: "M-16 5 C-15 -5 -4 -11 11 -9 C21 -7 22 2 17 11 Q11 19 -2 17 Q-16 16 -16 5Z", leafShape: "M0 0 Q-7 1 -13 -5 Q-18 -6 -18 -12 Q-18 -18 -12 -18 Q-5 -18 -3 -10 C-9 -20 -4 -25 3 -24 Q11 -23 9 -15 Q16 -20 21 -12 Q22 -5 14 -4 Q10 0 0 0Z" },
  { name: "고구마", seed: "#9c645d", skin: "#ad6466", light: "#d38b7d", leaf: "#85a95d", shade: "#567f4a",
    roots: "M-19 12 Q-14 6 -12 -1 C-9 -14 4 -14 11 -9 Q17 -5 17 4 Q16 11 21 14 Q16 17 7 16 Q-2 17 -10 13 Q-13 12 -19 12Z", leafShape: "M1 0 Q-7 -9 -16 -6 Q-25 -6 -24 -14 Q-23 -20 -16 -17 Q-13 -24 -8 -17 Q-6 -14 -7 -12 L0 -7 Q1 -13 4 -16 Q0 -25 7 -26 Q13 -26 14 -21 Q23 -22 23 -15 Q20 -8 9 -9 L2 0Z" },
] as const;

type Crop = (typeof cropArt)[number];
export type Stage = 0 | 1 | 2 | 3;

export function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fill();
}

export function fill(ctx: CanvasRenderingContext2D, color: string, path: string) {
  ctx.fillStyle = color;
  ctx.fill(new Path2D(path));
}

function drawRoot(ctx: CanvasRenderingContext2D, crop: Crop) {
  fill(ctx, crop.skin, crop.roots);
  if (crop.name === "감자" || crop.name === "고구마") {
    oval(ctx, 1, -1, 10, 4, crop.light, -0.22);
    for (const [x, y] of [[-7, 7], [4, 10], [11, 4]]) oval(ctx, x, y, 1.2, 0.8, crop.seed, -0.2);
  } else if (crop.name === "양파") {
    fill(ctx, crop.light, "M-4 -3 Q-9 5 -5 12 Q-10 10 -10 5 Q-9 0 -4 -3Z M2 -5 Q7 1 6 12 Q5 15 2 15 Q5 6 2 -5Z");
    fill(ctx, crop.seed, "M-4 16 L-7 19 L-3 18 L-1 20 L1 17 L4 19 L5 16Z");
  } else {
    oval(ctx, -3, 1, 3, 6, crop.light, 0.12);
    if (crop.name === "당근") fill(ctx, "#c8743c", "M1 1 L7 2 L6 4 L1 3Z M-6 7 L-2 8 L-2 10 L-6 9Z");
    else fill(ctx, "#d6dcb1", "M-11 -4 Q0 -11 12 -4 Q9 1 -10 0Z");
  }
}

export function drawPlant(ctx: CanvasRenderingContext2D, crop: Crop, stage: Stage, x: number, y: number, harvested = false) {
  ctx.save();
  ctx.translate(x, y);
  if (stage === 0) {
    oval(ctx, 0, 2, 10, 5, "#ad805c");
    oval(ctx, -2, 0, 3.3, 1.7, crop.seed, -0.4);
    oval(ctx, 3.4, 2, 1.5, 1.1, crop.seed, 0.5);
  } else if (stage === 1) {
    fill(ctx, crop.shade, "M-0.7 1 Q-1 -4 1 -9 L2 -8 Q1 -4 1 1Z");
    oval(ctx, -2.6, -6.1, 4.8, 2.3, crop.leaf, 0.52);
    oval(ctx, 4.6, -9.2, 4.8, 2.3, crop.shade, -0.58);
  } else {
    if (stage === 3 && !harvested && (crop.name === "당근" || crop.name === "무" || crop.name === "양파")) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-19, -11, 38, 15);
      ctx.clip();
      ctx.scale(0.72, 0.72);
      drawRoot(ctx, crop);
      ctx.restore();
    } else if (harvested) drawRoot(ctx, crop);
    ctx.save();
    if (harvested) { ctx.translate(1, -7); ctx.scale(0.68, 0.68); }
    else if (stage === 2) ctx.scale(0.67, 0.67);
    fill(ctx, crop.leaf, crop.leafShape);
    fill(ctx, crop.shade, "M-1 0 Q0 -9 3 -16 Q4 -16 4 -14 Q2 -6 1 0Z");
    ctx.restore();
    if (stage === 3 && !harvested && crop.name === "감자") {
      oval(ctx, 9, -16, 3, 2.3, "#ecdfed");
      oval(ctx, 9, -16, 1.05, 1.05, "#d6b768");
    }
    if (stage === 3 && !harvested && (crop.name === "감자" || crop.name === "고구마")) {
      oval(ctx, -7, 5, 3.4, 1.2, "#a77852", 0.2);
      oval(ctx, 8, 4, 3, 1.2, "#ac7b51", -0.22);
    }
  }
  ctx.restore();
}

export function drawTent(ctx: CanvasRenderingContext2D, color: number) {
  const [cloth, shade] = kidColors(color);
  oval(ctx, 178, 119, 51, 8, "#69875354");
  fill(ctx, shade, "M151 59 Q172 52 194 54 Q198 54 201 59 L226 108 Q228 112 223 113 L176 122Z");
  fill(ctx, cloth, "M127 115 L149 62 Q153 54 157 62 L181 116 Q183 121 178 122 L131 121 Q125 121 127 115Z");
  fill(ctx, "#594839", "M140 120 L151 90 Q153 85 156 90 L169 121Z");
  fill(ctx, shade, "M151 90 Q151 107 142 120 L135 120Z");
  fill(ctx, "#c2a280", "M140 120 L170 121 L174 124 L138 123Z");
}

