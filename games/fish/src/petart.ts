/** 외곽선 없는 반측면 펫 그림. 발 가운데가 (x, y). 새 개 3종은 petdogs.ts, 공용 조각은 petkit.ts */
import { bichon, curlyDog, jindoDog, poodle } from "./petdogs";
import { feedingDip, fill, oval, PET_SHADOW, petEye, tailWag, type PetPose } from "./petkit";

export type { PetPose };

const calico = {
  fur: "#fff0d9", shade: "#e7ceaf", bib: "#fff8e8", ear: "#e5a5a2",
  patch: "#e0a16e", dark: "#84737c",
  coat: new Path2D("M-18 -12 Q-19 -21 -8 -22 Q4 -21 8 -13 Q10 -7 3 -5 Q-12 -3 -18 -12Z"),
  tail: new Path2D("M-15 -12 C-25 -8 -32 -13 -30 -22 Q-28 -27 -25 -24 C-23 -22 -28 -17 -22 -16 L-14 -18Z"),
  head: new Path2D("M-11 -6 Q-10 -14 1 -15 Q11 -15 15 -8 Q22 -1 16 5 Q10 10 -3 7 Q-13 5 -11 -6Z"),
};
const fluffy = {
  fur: "#a4a4b5", shade: "#85869a", bib: "#e8dce5", ear: "#c699af",
  patch: "#9595a8", dark: "#85869a",
  coat: new Path2D("M-21 -13 Q-23 -22 -13 -24 C-7 -28 7 -26 10 -20 Q16 -17 12 -10 Q5 -4 -9 -5 Q-19 -5 -21 -13Z"),
  tail: new Path2D("M-14 -12 C-22 -7 -33 -11 -37 -22 Q-40 -30 -32 -30 Q-27 -28 -27 -23 Q-21 -24 -22 -19 L-14 -18Z"),
  head: new Path2D("M-13 -6 Q-13 -16 0 -17 Q13 -17 16 -8 Q20 -6 21 -2 L19 0 L22 3 L17 5 L16 9 L10 8 Q3 12 -6 8 L-9 9 L-11 6 L-15 4 L-13 1 L-16 -1Z"),
};
const nearEar = new Path2D("M-11 -7 Q-17 -20 -12 -23 Q-9 -24 0 -14Z");
const farEar = new Path2D("M5 -14 Q13 -23 16 -21 Q19 -18 16 -7Z");
const innerEar = new Path2D("M-11 -12 Q-14 -20 -11 -20 Q-8 -19 -5 -15Z");
const calicoMask = new Path2D("M-11 -6 Q-10 -14 1 -15 Q5 -15 6 -12 Q6 -8 0 -6 Q-5 -3 -11 -6Z");
const calicoBack = new Path2D("M-18 -12 Q-19 -20 -9 -22 Q-4 -22 -3 -19 Q-3 -15 -7 -15 Q-11 -15 -11 -10 Q-14 -8 -18 -12Z");

function paw(ctx: CanvasRenderingContext2D, x: number, y: number, step: number, stride: number, color: string, footColor = color) {
  const swing = Math.cos(step) * 4 * stride;
  const lift = Math.max(0, Math.sin(step)) * 3 * stride;
  ctx.save();
  ctx.translate(x + swing / 2, y - lift);
  ctx.rotate(-swing * 0.085);
  oval(ctx, 0, -3, 2.6, 5.7, color);
  oval(ctx, 1, 0.5, 3.3, 2.3, footColor);
  ctx.restore();
}

function cat(ctx: CanvasRenderingContext2D, coat: typeof calico, t: number, pose: PetPose, blink: boolean) {
  const { step, stride } = pose;
  const bob = Math.cos(2 * step) * 0.65 * stride;
  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(tailWag(t, pose, 0.09));
  fill(ctx, coat.tail, coat.dark);
  ctx.restore();

  paw(ctx, -12, -4, step + 1.4, stride, coat.shade);
  paw(ctx, 11, -5, step + 4.5, stride, coat.shade);
  ctx.save();
  ctx.translate(0, bob);
  fill(ctx, coat.coat, coat.fur);
  if (coat === calico) fill(ctx, calicoBack, coat.dark);
  oval(ctx, 8, -12, 7, 6, coat.bib);
  ctx.restore();
  paw(ctx, -12, 0, step + 3.1, stride, coat.fur);
  paw(ctx, 9, -1, step, stride, coat.bib);

  ctx.save();
  ctx.translate(11, (coat === calico ? -19 : -22) + bob + feedingDip(t, pose));
  fill(ctx, farEar, coat.shade);
  fill(ctx, nearEar, coat.patch);
  fill(ctx, innerEar, coat.ear);
  fill(ctx, coat.head, coat.fur);
  if (coat === calico) fill(ctx, calicoMask, coat.patch);
  oval(ctx, 11, 4, 7.6, 3.8, coat.bib);
  oval(ctx, -1, 3, 3.2, 1.5, coat.ear);
  petEye(ctx, 3, -2, 1.55, blink ? 0.45 : 2.15, "#51444f", pose.happy);
  petEye(ctx, 14, -3, 1.15, blink ? 0.4 : 1.75, "#51444f", pose.happy);
  oval(ctx, 13, 2.4, 1.35, 0.95, "#b77a83");
  ctx.restore();
}

/** 랙돌 (바이컬러): 회갈색 얼굴·귀에 이마에서 코까지 흰 줄, 흰 가슴·앞발 */
const ragdoll = {
  fur: "#f5efe7", white: "#fff9ef", shade: "#ded4c9", point: "#a59691",
  tailColor: "#95817b", ear: "#796b6c", nose: "#c17d88", eye: "#526f85",
  backMark: new Path2D("M-21 -13 Q-23 -22 -13 -24 Q-8 -26 -3 -23 Q-9 -20 -9 -16 Q-10 -12 -17 -11Z"),
  chest: new Path2D("M1 -19 Q9 -21 13 -16 Q17 -12 12 -8 L9 -6 Q5 -8 2 -6 Q-3 -9 -3 -13 Q-2 -17 1 -19Z"),
  tail: new Path2D("M-15 -13 C-25 -8 -38 -14 -42 -23 Q-48 -32 -39 -33 Q-32 -34 -29 -28 Q-27 -24 -22 -22 L-15 -20Z"),
  mask: new Path2D("M-13 -7 Q-13 -17 0 -18 Q13 -19 17 -9 Q19 -5 20 0 Q19 4 13 4 L7 5 Q1 6 -6 5 Q-13 3 -13 -7Z"),
  blaze: new Path2D("M5 -18 Q9 -18 10 -15 Q8 -11 10 -8 Q11 -4 14 -1 Q17 1 20 4 Q15 10 5 9 Q0 8 -4 4 Q1 1 4 -3 Q7 -8 5 -12Z"),
};

function ragdollCat(ctx: CanvasRenderingContext2D, t: number, pose: PetPose, blink: boolean) {
  const { step, stride } = pose;
  const r = ragdoll;
  const bob = Math.cos(2 * step) * 0.65 * stride;
  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(tailWag(t, pose, 0.09));
  fill(ctx, r.tail, r.tailColor);
  ctx.restore();

  paw(ctx, -12, -4, step + 1.4, stride, r.shade);
  paw(ctx, 11, -5, step + 4.5, stride, r.shade);
  ctx.save();
  ctx.translate(0, bob);
  fill(ctx, fluffy.coat, r.fur);
  fill(ctx, r.backMark, r.shade);
  fill(ctx, r.chest, r.white);
  ctx.restore();
  paw(ctx, -12, 0, step + 3.1, stride, r.white);
  paw(ctx, 9, -1, step, stride, r.white);

  ctx.save();
  ctx.translate(11, -22 + bob + feedingDip(t, pose));
  fill(ctx, farEar, r.ear);
  fill(ctx, nearEar, r.ear);
  fill(ctx, innerEar, r.point);
  fill(ctx, fluffy.head, r.fur);
  ctx.save();
  ctx.clip(fluffy.head);
  fill(ctx, r.mask, r.point);
  fill(ctx, r.blaze, r.white);
  ctx.restore();
  oval(ctx, 10.5, 4, 8, 3.8, r.white);
  petEye(ctx, 2.8, -2.5, 1.65, blink ? 0.45 : 2.2, r.eye, pose.happy);
  petEye(ctx, 14.3, -3, 1.25, blink ? 0.4 : 1.75, r.eye, pose.happy);
  oval(ctx, 12.6, 2.2, 1.5, 1.05, r.nose);
  ctx.restore();
}

const retriever = {
  fur: "#e6ae68", shade: "#c89154", light: "#f7d8a3", ear: "#ca8d52",
  hip: -15, shoulder: 12, footY: -2, legScale: 1.32, headX: 16, headY: -27,
  tail: new Path2D("M-17 -18 C-25 -20 -32 -27 -41 -25 Q-45 -23 -39 -19 Q-40 -15 -34 -16 Q-33 -12 -27 -14 L-18 -12Z"),
  body: new Path2D("M-22 -15 C-26 -22 -20 -28 -10 -27 Q1 -24 8 -26 C19 -31 24 -23 21 -14 Q20 -8 12 -7 L9 -10 Q-2 -7 -13 -10 L-18 -8Z"),
  chest: new Path2D("M9 -25 Q18 -28 22 -21 Q23 -13 17 -8 L13 -6 L11 -10 L7 -12 Q9 -17 9 -25Z"),
  head: new Path2D("M-12 -2 C-15 -12 -6 -17 4 -15 Q13 -14 14 -6 Q16 -3 22 -2 Q26 0 22 5 Q18 10 8 8 Q-5 10 -12 -2Z"),
  muzzle: new Path2D("M7 0 Q12 -4 18 -3 Q25 -3 24 2 Q21 9 10 8 Q6 6 7 0Z"),
  nearEar: new Path2D("M-8 -12 C-16 -11 -16 1 -12 5 Q-6 10 -3 1 Q-1 -11 -8 -12Z"),
  farEar: new Path2D("M7 -13 Q17 -15 18 -3 Q17 1 13 -2Z"),
  eyeX: 5, noseX: 22,
};

const dachshund = {
  fur: "#38363d", shade: "#29272f", light: "#be8960", ear: "#49434b",
  hip: -18, shoulder: 11, footY: -1, legScale: 0.7, headX: 17, headY: -19,
  tail: new Path2D("M-22 -16 Q-32 -16 -38 -25 Q-40 -28 -42 -26 Q-41 -16 -24 -11Z"),
  body: new Path2D("M-25 -12 C-26 -21 -19 -22 -9 -20 Q4 -19 11 -21 Q21 -22 21 -12 Q20 -6 12 -5 Q7 -8 -2 -8 Q-11 -8 -16 -6 Q-25 -7 -25 -12Z"),
  chest: new Path2D("M13 -19 Q21 -20 21 -13 Q20 -7 13 -6 L10 -9Z"),
  head: new Path2D("M-11 -4 C-13 -12 -6 -16 3 -14 Q9 -13 13 -6 Q18 -4 24 -3 Q28 -2 25 3 Q21 7 13 7 L1 6 Q-8 7 -11 -4Z"),
  muzzle: new Path2D("M7 0 Q13 -4 24 -3 Q28 -2 25 3 Q21 7 13 7 Q7 6 7 0Z"),
  nearEar: new Path2D("M-7 -12 C-15 -11 -14 -2 -13 6 Q-11 14 -5 11 Q0 8 -1 -5 Q-1 -12 -7 -12Z"),
  farEar: new Path2D("M3 -13 Q13 -16 14 -5 Q15 2 11 4 L7 -3Z"),
  eyeX: 5, noseX: 24,
};

const chihuahua = {
  fur: "#dbaf88", shade: "#b78767", light: "#f4dcc2", ear: "#c59577",
  hip: -10, shoulder: 5, footY: -1, legScale: 0.96, headX: 10, headY: -21,
  tail: new Path2D("M-13 -14 Q-23 -13 -24 -23 Q-24 -29 -30 -26 Q-32 -23 -27 -23 Q-26 -10 -15 -10Z"),
  body: new Path2D("M-16 -12 Q-18 -20 -9 -20 Q0 -19 5 -21 Q13 -22 13 -14 Q13 -8 7 -7 Q4 -10 -4 -8 Q-13 -5 -16 -12Z"),
  chest: new Path2D("M6 -20 Q14 -20 13 -14 Q13 -8 7 -7 Q4 -12 6 -20Z"),
  head: new Path2D("M-11 -4 C-15 -13 -7 -18 2 -16 Q10 -16 13 -8 Q13 -4 18 -2 Q20 2 16 5 Q11 8 2 7 Q-8 7 -11 -4Z"),
  muzzle: new Path2D("M7 -1 Q13 -4 18 -2 Q20 2 16 5 Q10 8 6 4 Q5 2 7 -1Z"),
  nearEar: new Path2D("M-10 -9 Q-19 -19 -17 -28 Q-15 -33 -3 -24 Q2 -20 1 -15 Q-2 -12 -10 -9Z"),
  farEar: new Path2D("M4 -14 Q9 -27 16 -28 Q20 -27 17 -19 Q15 -13 12 -10Z"),
  eyeX: 4, noseX: 17,
};
const chihuahuaInnerEar = new Path2D("M-11 -14 Q-17 -23 -15 -27 Q-13 -28 -5 -22 Q-2 -19 -4 -17Z");

function dog(ctx: CanvasRenderingContext2D, look: typeof retriever, t: number, pose: PetPose, blink: boolean) {
  const { step, stride } = pose;
  const small = look === chihuahua;
  const isDachshund = look === dachshund;
  const bob = Math.cos(2 * step) * 0.65 * stride;
  function foot(x: number, y: number, phase: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, look.legScale);
    paw(ctx, 0, 0, phase, stride, isDachshund ? look.fur : color, isDachshund ? look.light : color);
    ctx.restore();
  }

  ctx.save();
  if (isDachshund) ctx.translate(2, 0);
  ctx.translate(-18, -15 + bob);
  ctx.rotate(tailWag(t, pose, 0.14));
  ctx.translate(18, 15);
  fill(ctx, look.tail, look.shade);
  ctx.restore();
  foot(look.hip + 4, look.footY - 3, step + 1.4, look.shade);
  foot(look.shoulder + 4, look.footY - 4, step + 4.5, look.shade);
  ctx.save();
  ctx.translate(0, bob);
  fill(ctx, look.body, look.fur);
  fill(ctx, look.chest, isDachshund ? look.fur : look.light);
  ctx.restore();
  foot(look.hip, look.footY, step + Math.PI, look.fur);
  foot(look.shoulder, look.footY, step, look.light);

  ctx.save();
  ctx.translate(look.headX, look.headY + bob + feedingDip(t, pose));
  fill(ctx, look.farEar, look.shade);
  fill(ctx, look.head, look.fur);
  fill(ctx, look.muzzle, look.light);
  ctx.save();
  ctx.rotate(Math.sin(step) * 0.075 * stride);
  fill(ctx, look.nearEar, look.ear);
  if (small) fill(ctx, chihuahuaInnerEar, "#dda39a");
  ctx.restore();
  const eye = isDachshund ? "#161419" : "#503d37";
  const happyEye = isDachshund ? eye : undefined;
  if (isDachshund) {
    oval(ctx, look.eyeX, -9, 2.15, 1.75, look.light);
    oval(ctx, 10.8, -9.2, 1.3, 1.1, look.light);
  }
  petEye(ctx, look.eyeX, -4, small ? 2.2 : 1.8, blink ? 0.45 : (small ? 2.65 : 2.05), eye, pose.happy, happyEye);
  petEye(ctx, small ? 11.5 : 12.5, -6, 1.05, blink ? 0.4 : 1.45, eye, pose.happy, happyEye);
  oval(ctx, look.noseX, -1, small ? 1.9 : 2.7, 1.8, "#59423c");
  oval(ctx, look.noseX - 4, 4.3, 2.6, 0.85, look.ear);
  ctx.restore();
}

type Draw = (ctx: CanvasRenderingContext2D, t: number, pose: PetPose, blink: boolean) => void;
const asDog = (look: typeof retriever): Draw => (ctx, t, pose, blink) => dog(ctx, look, t, pose, blink);
const asCat = (coat: typeof calico): Draw => (ctx, t, pose, blink) => cat(ctx, coat, t, pose, blink);

// PET_KINDS 순서. 저장된 종류 번호는 유지한다. shadow: 발밑 그림자 너비 (0 = 없음)
const looks: { draw: Draw; scale: number; width: number; height: number; shadow: number }[] = [
  { draw: asDog(retriever), scale: 1, width: 86, height: 44, shadow: 22 },
  { draw: asDog(chihuahua), scale: 0.7, width: 62, height: 53, shadow: 22 },
  { draw: asDog(dachshund), scale: 1, width: 88, height: 36, shadow: 0 },
  { draw: ragdollCat, scale: 0.82, width: 89, height: 47, shadow: 22 },
  { draw: asCat(fluffy), scale: 0.8, width: 77, height: 47, shadow: 22 },
  { draw: asCat(calico), scale: 0.76, width: 66, height: 44, shadow: 22 },
  { draw: (ctx, t, pose, blink) => curlyDog(ctx, poodle, t, pose, blink), scale: 0.78, width: 68, height: 56, shadow: 22 },
  { draw: (ctx, t, pose, blink) => curlyDog(ctx, bichon, t, pose, blink), scale: 0.72, width: 79, height: 61, shadow: 22 },
  { draw: jindoDog, scale: 0.82, width: 86, height: 65, shadow: 26 },
];

const lookFor = (kind: number) => looks[kind] ?? looks[0];
export const petLen = (kind: number) => lookFor(kind).width * lookFor(kind).scale;
export const petTop = (kind: number) => lookFor(kind).height * lookFor(kind).scale;

export function drawPet(ctx: CanvasRenderingContext2D, kind: number, x: number, y: number, f: number, t: number, pose: PetPose): void {
  const look = lookFor(kind);
  const hop = pose.happy ? -Math.abs(Math.sin(t * 9)) * 3 : 0;
  const blink = pose.eat || (t > 0 && (t + kind * 1.7) % 4 < 0.12);

  ctx.save();
  ctx.translate(x, y);
  if (look.shadow) oval(ctx, 0, 1, look.shadow * look.scale, 4 * look.scale, PET_SHADOW);
  ctx.translate(0, hop);
  ctx.scale(f * look.scale, look.scale);
  // 다리는 step 을 거꾸로 돌려 움직인다 (펫 시안에서 정한 걸음새)
  look.draw(ctx, t, { step: -pose.step, stride: pose.stride, eat: pose.eat, happy: pose.happy }, blink);
  ctx.restore();
}
