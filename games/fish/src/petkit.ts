/** 펫 그림 공용 조각 (petart.ts · petdogs.ts 같이 씀) */

/** 걸음(step·stride)·먹기·기쁨. step 은 걸은 거리만큼 늘고, 그릴 때 거꾸로 돌려 발이 앞으로 나간다 (petart.ts 의 drawPet) */
export type PetPose = { step: number; stride: number; eat: boolean; happy: boolean };

/** 발밑 그림자 색 */
export const PET_SHADOW = "rgba(68,87,42,0.16)";

export function fill(ctx: CanvasRenderingContext2D, path: Path2D, color: string) {
  ctx.fillStyle = color;
  ctx.fill(path);
}

export function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}

/** 꼬리 흔들기 각도 (기쁘면 빠르고 크게, 걸으면 walkRate) */
export function tailWag(t: number, pose: PetPose, amount: number, walkRate = 8) {
  return Math.sin(t * (pose.happy ? 16 : pose.stride > 0.3 ? walkRate : 3)) * amount * (pose.happy ? 2 : 1);
}

/** 먹을 때 머리를 숙이는 만큼 */
export function feedingDip(t: number, pose: PetPose) {
  return pose.eat ? 7 + Math.abs(Math.sin(t * 10)) * 1.5 : 0;
}

/** 눈 (기쁘면 웃는 눈썹 모양) */
export function petEye(
  ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, happy: boolean, happyColor = "#51444f",
) {
  if (!happy) {
    oval(ctx, x, y, rx, ry, color);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x - rx, y);
  ctx.quadraticCurveTo(x, y - 2.6, x + rx, y);
  ctx.lineCap = "round";
  ctx.lineWidth = 1.15;
  ctx.strokeStyle = happyColor;
  ctx.stroke();
}
