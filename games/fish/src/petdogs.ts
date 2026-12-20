import { feedingDip, fill, oval, petEye, tailWag, type PetPose } from "./petkit";

/**
 * 새 개 3종 (푸들·비숑·진돗개) 그림. drawPet 이 발 가운데로 옮기고 크기를 맞춘 뒤 부른다.
 * 시안 pet-preview 의 그림을 그대로 옮겼다.
 */

const poodle = {
  fur: "#b67d52", shade: "#925e40", ink: "#50362d",
  body: new Path2D("M-19 -17 Q-23 -21 -18 -25 Q-17 -29 -11 -28 Q-7 -31 -2 -27 Q4 -29 8 -26 Q15 -29 19 -23 Q23 -22 20 -16 Q21 -10 14 -10 Q10 -7 5 -12 Q-5 -10 -13 -12 Q-20 -10 -19 -17Z"),
  tail: new Path2D("M-17 -19 Q-23 -23 -25 -30 Q-30 -29 -31 -34 Q-35 -37 -31 -41 Q-31 -45 -26 -44 Q-21 -46 -18 -41 Q-14 -37 -19 -33 Q-20 -31 -23 -31 Q-22 -24 -15 -23Z"),
  head: new Path2D("M-13 -7 Q-16 -12 -11 -16 Q-12 -22 -6 -22 Q-2 -27 4 -23 Q10 -25 13 -20 Q19 -19 18 -13 Q20 -9 16 -5 Q19 -1 16 4 Q12 9 4 8 Q-4 9 -10 4 Q-15 2 -13 -7Z"),
  ear: new Path2D("M-10 -14 Q-16 -16 -17 -9 Q-21 -5 -17 0 Q-20 5 -14 8 Q-13 12 -7 10 Q-2 8 -5 3 Q-2 -1 -5 -6 Q-4 -12 -10 -14Z"),
  farEar: new Path2D("M11 -15 Q20 -17 21 -10 Q24 -7 20 -2 Q23 3 18 7 Q15 9 12 5Z"),
  headX: 13, headY: -31, hip: -13, shoulder: 11,
  muzzleX: 14, muzzleRx: 8, noseX: 20, eyeX: 6, farEyeX: 15,
};
const bichon = {
  fur: "#fff8ea", shade: "#e5d9cc", ink: "#51444f",
  body: new Path2D("M-23 -16 Q-27 -20 -23 -24 Q-24 -29 -17 -29 Q-13 -34 -7 -30 Q-2 -33 4 -29 Q12 -33 16 -28 Q22 -29 23 -23 Q28 -18 23 -14 Q24 -8 17 -8 Q13 -4 7 -8 Q1 -5 -5 -8 Q-11 -4 -16 -8 Q-24 -8 -23 -16Z"),
  tail: new Path2D("M-21 -19 Q-31 -18 -34 -27 Q-38 -30 -34 -35 Q-35 -41 -29 -43 Q-25 -48 -19 -44 Q-12 -46 -10 -39 Q-6 -35 -10 -30 Q-13 -26 -18 -29 Q-23 -27 -25 -33 Q-30 -33 -28 -27 Q-26 -23 -20 -24Z"),
  head: new Path2D("M-18 -9 Q-22 -14 -17 -19 Q-19 -25 -12 -27 Q-10 -33 -3 -31 Q2 -36 8 -31 Q15 -34 19 -28 Q26 -27 26 -20 Q32 -17 27 -11 Q31 -6 26 -2 Q27 5 20 6 Q17 12 10 9 Q4 13 -2 9 Q-10 12 -14 6 Q-21 6 -20 -1 Q-24 -5 -18 -9Z"),
  ear: new Path2D("M-15 -17 Q-21 -13 -18 -8 Q-23 -4 -18 1 Q-19 6 -13 7 Q-7 7 -7 1 Q-5 -3 -9 -7 Q-7 -13 -15 -17Z"),
  farEar: new Path2D("M20 -17 Q27 -18 27 -11 Q31 -6 26 -2 Q27 4 21 6 L18 -1Z"),
  headX: 9, headY: -26, hip: -14, shoulder: 10,
  muzzleX: 12, muzzleRx: 6.5, noseX: 15, eyeX: 5, farEyeX: 19,
};
export type CurlyLook = typeof poodle;
export { bichon, poodle };

/** 곱슬 털 개 (푸들은 긴 다리, 비숑은 털에 묻힌 짧은 발) */
export function curlyDog(ctx: CanvasRenderingContext2D, look: CurlyLook, t: number, pose: PetPose, blink: boolean) {
  const { step, stride } = pose;
  const isPoodle = look === poodle;
  const bob = Math.cos(2 * step) * 0.65 * stride;

  function poodleLeg(px: number, py: number, phase: number, color: string, hind: boolean) {
    const swing = Math.cos(phase) * 4 * stride;
    const lift = Math.max(0, Math.sin(phase)) * 3 * stride;
    const legScale = 1.2;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, legScale);
    ctx.translate(swing / 2, -lift);
    ctx.rotate(-swing * 0.085);
    ctx.scale(1, 1 / legScale);
    ctx.translate(-px, -py);
    const top = -20 + bob;
    const kneeX = px + (hind ? 2 : 0);
    ctx.beginPath();
    ctx.moveTo(px - 3.2, top);
    ctx.quadraticCurveTo(px - 4, -13 + bob, kneeX - 2.5, -8 + py);
    ctx.quadraticCurveTo(px - 3.3, py - 5, px - 3.5, py - 2);
    ctx.quadraticCurveTo(px - 4, py + 2.5, px + 0.8, py + 2.5);
    ctx.quadraticCurveTo(px + 5, py + 2.5, px + 4.8, py - 1);
    ctx.quadraticCurveTo(px + 4.4, py - 4, px + 2.5, py - 5);
    ctx.quadraticCurveTo(kneeX + 2.7, -10 + py, px + 3.3, top);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function fluffyPaw(px: number, py: number, phase: number, color: string) {
    const swing = Math.cos(phase) * 4 * stride;
    const lift = Math.max(0, Math.sin(phase)) * 3 * stride;
    ctx.save();
    ctx.translate(px + swing / 2, py - lift);
    ctx.rotate(-swing * 0.085);
    oval(ctx, 0, -5, 3.8, 6, color);
    oval(ctx, 0.8, -2, 4.8, 3.6, color);
    oval(ctx, 2, 0.5, 4, 2.4, color);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(-17, -20 + bob);
  ctx.rotate(tailWag(t, pose, 0.12));
  ctx.translate(17, 20);
  fill(ctx, look.tail, look.shade);
  ctx.restore();
  if (isPoodle) {
    poodleLeg(look.hip + 5, -3, step + 1.4, look.shade, true);
    poodleLeg(look.shoulder + 5, -3, step + 4.5, look.shade, false);
    poodleLeg(look.hip, 0, step + Math.PI, look.fur, true);
    poodleLeg(look.shoulder, -1, step, look.fur, false);
  } else {
    fluffyPaw(look.hip + 4, -3, step + 1.4, look.shade);
    fluffyPaw(look.shoulder + 4, -4, step + 4.5, look.shade);
    fluffyPaw(look.hip, 0, step + Math.PI, look.fur);
    fluffyPaw(look.shoulder, -1, step, look.fur);
  }

  ctx.save();
  ctx.translate(0, bob);
  fill(ctx, look.body, look.fur);
  ctx.translate(look.headX, look.headY + feedingDip(t, pose));
  fill(ctx, look.farEar, look.shade);
  fill(ctx, look.head, look.fur);
  ctx.save();
  ctx.rotate(Math.sin(step) * 0.075 * stride);
  fill(ctx, look.ear, look.shade);
  ctx.restore();
  oval(ctx, look.muzzleX, 2, look.muzzleRx, 5, look.fur);
  petEye(ctx, look.eyeX, -5, 1.9, blink ? 0.45 : 2.25, look.ink, pose.happy, look.ink);
  petEye(ctx, look.farEyeX, -7, 1.25, blink ? 0.4 : 1.7, look.ink, pose.happy, look.ink);
  oval(ctx, look.noseX, 0, 2.4, 1.7, look.ink);
  oval(ctx, look.noseX - 3, 4.2, 1.9, 0.7, look.ink);
  ctx.restore();
}

const jindo = {
  fur: "#554a45", brindle: "#765d4c", shade: "#413b3a", ink: "#302b2c",
  body: new Path2D("M-27 -26 C-31 -34 -25 -39 -17 -38 Q-4 -37 8 -38 Q16 -38 21 -43 Q25 -47 30 -40 Q32 -33 27 -25 Q25 -18 20 -16 Q15 -16 10 -18 Q-1 -19 -12 -18 Q-24 -16 -27 -26Z"),
  markings: new Path2D(
    "M-27 -39 Q-22 -35 -24 -31 Q-25 -27 -21 -25 Q-19 -23 -21 -20 Q-27 -23 -27 -29 Q-27 -33 -30 -35Z " +
    "M-19 -39 Q-13 -36 -15 -32 Q-18 -28 -12 -24 Q-11 -22 -12 -20 Q-19 -23 -19 -29 Q-16 -34 -22 -38Z " +
    "M-8 -39 Q-3 -37 -6 -33 Q-8 -31 -6 -28 Q-11 -29 -10 -33 Q-8 -36 -12 -38Z " +
    "M1 -39 Q5 -35 1 -31 Q-3 -27 3 -23 Q5 -21 3 -18 Q-3 -21 -4 -26 Q-2 -31 -2 -34 Q-3 -37 -6 -39Z " +
    "M10 -38 Q14 -35 10 -31 Q7 -28 11 -25 L10 -22 Q4 -24 6 -29 Q10 -34 6 -37Z " +
    "M18 -40 Q19 -36 16 -32 Q14 -28 18 -24 Q20 -22 17 -20 Q12 -22 12 -28 Q14 -33 15 -36Z " +
    "M27 -44 Q29 -39 25 -35 Q22 -32 25 -28 Q23 -24 22 -25 Q18 -30 22 -35 Q25 -39 22 -42Z " +
    "M-10 -25 Q-7 -23 -7 -19 L-10 -17 Q-11 -21 -14 -23Z M5 -26 Q7 -24 5 -21 L3 -22Z",
  ),
  tail: new Path2D("M-25 -29 C-35 -33 -38 -39 -37 -46 C-36 -53 -32 -59 -30 -61 Q-28 -61 -29 -55 C-28 -50 -31 -45 -28 -40 Q-26 -36 -21 -36Z"),
  head: new Path2D("M-13 -5 C-15 -13 -9 -19 -1 -19 Q7 -20 12 -12 Q15 -8 22 -5 Q25 -3 23 1 Q21 5 14 6 Q10 8 4 7 Q-3 10 -10 5 Q-14 2 -13 -5Z"),
  mask: new Path2D("M-5 -13 Q1 -17 6 -15 Q11 -12 13 -9 Q16 -7 22 -5 Q25 -3 23 1 Q21 5 14 6 Q9 8 4 7 Q-1 5 -2 0 Q2 -4 -5 -13Z"),
  nearEar: new Path2D("M-12 -10 Q-14 -18 -10 -26 Q-9 -28 -7 -25 Q-3 -21 1 -16 Q-3 -13 -12 -10Z"),
  innerEar: new Path2D("M-10 -15 Q-11 -20 -9 -23 Q-6 -21 -3 -16Z"),
  farEar: new Path2D("M6 -16 Q10 -23 15 -26 Q17 -28 17 -24 Q17 -18 13 -12Z"),
  cheek: new Path2D("M-11 -8 Q-6 -6 -7 0 Q-6 4 -1 6 Q-7 8 -11 3 Q-14 -2 -11 -8Z"),
};

/** 진돗개 (호구 무늬): 허벅지·어깨는 몸통 안에 붙이고 발만 움직인다 */
export function jindoDog(ctx: CanvasRenderingContext2D, t: number, pose: PetPose, blink: boolean) {
  const { step, stride } = pose;
  const bob = Math.cos(2 * step) * 0.6 * stride;

  function leg(px: number, py: number, phase: number, hind: boolean, color: string) {
    const swing = Math.cos(phase) * 4 * stride;
    const lift = Math.max(0, Math.sin(phase)) * 3 * stride;
    const legScale = 1.4;
    const angle = -swing * 0.085;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const moved = (lx: number, ly: number): [number, number] => {
      const dx = lx - px;
      const dy = (ly - py) / legScale;
      return [px + swing / 2 + dx * cos - dy * sin, py + (dx * sin + dy * cos - lift) * legScale];
    };
    const top = -26 + bob;
    const jointX = px + (hind ? 1.8 : 0);
    const jointY = -10 + py;
    const hockX = px - (hind ? 1.4 : 0);
    const width = hind ? 3.4 : 2.9;
    ctx.beginPath();
    ctx.moveTo(px - width, top);
    ctx.quadraticCurveTo(px - width - 1, -18 + bob, ...moved(jointX - 2.7, jointY));
    ctx.quadraticCurveTo(...moved(hockX - 2.7, py - 5), ...moved(px - 2.5, py - 1));
    ctx.quadraticCurveTo(...moved(px - 2.6, py + 2), ...moved(px + 1, py + 2));
    ctx.quadraticCurveTo(...moved(px + 3.7, py + 2), ...moved(px + 3.2, py - 0.2));
    ctx.quadraticCurveTo(...moved(px + 3, py - 1.7), ...moved(hockX + 2.1, py - 4.5));
    ctx.quadraticCurveTo(...moved(jointX + 3, jointY - 1), px + width, top);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  ctx.save();
  ctx.translate(-24, -32 + bob);
  ctx.rotate(tailWag(t, pose, 0.08, 7));
  ctx.translate(24, 32);
  fill(ctx, jindo.tail, jindo.fur);
  ctx.restore();

  leg(-16, -3, step + 1.4, true, jindo.shade);
  leg(23, -4, step + 4.5, false, jindo.shade);
  leg(-22, 0, step + Math.PI, true, jindo.fur);
  leg(17, 0, step, false, jindo.fur);
  ctx.save();
  ctx.translate(0, bob);
  fill(ctx, jindo.body, jindo.fur);
  ctx.save();
  ctx.clip(jindo.body);
  fill(ctx, jindo.markings, jindo.brindle);
  ctx.restore();

  ctx.translate(27, -42 + feedingDip(t, pose));
  ctx.scale(0.84, 0.84);
  fill(ctx, jindo.farEar, jindo.shade);
  fill(ctx, jindo.nearEar, jindo.fur);
  fill(ctx, jindo.innerEar, jindo.brindle);
  fill(ctx, jindo.head, jindo.fur);
  fill(ctx, jindo.cheek, jindo.brindle);
  fill(ctx, jindo.mask, jindo.shade);
  petEye(ctx, 5, -7, 1.85, blink ? 0.45 : 2.05, jindo.ink, pose.happy, jindo.ink);
  petEye(ctx, 13, -9, 1, blink ? 0.4 : 1.2, jindo.ink, pose.happy, jindo.ink);
  oval(ctx, 22, -3, 2.45, 1.7, jindo.ink);
  oval(ctx, 17.5, 2.5, 2.3, 0.65, jindo.ink);
  ctx.restore();
}
