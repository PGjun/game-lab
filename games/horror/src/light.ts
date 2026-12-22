import { canvasDpr, type View } from "@party/art";
import { drawGlowImage, glowImage } from "@party/fish/glow";
import type { P, Plan } from "./plan";

/**
 * 어둠과 빛: 벽에 막히는 시야 모양을 구해, 작게 그린 어둠 한 장에서 그 안만 걷어 내고 늘려 붙인다.
 * 손전등 빛살·둥근 빛은 한 번 구워 돌려 붙인다 (매 프레임 그라데이션·흐림 없음).
 */

/** 어둠 한 장의 한 점 = CSS px 몇 칸 */
const SHADE_PX = 3;
/** 시야 모양을 재는 거리 · 벽 안쪽으로 비쳐 드는 두께 */
const REACH = 640;
const RIM = 5;
/** 손전등 빛살: 닿는 거리 · 반각 */
export const BEAM = 290;
const SPREAD = 0.5;

/** 제자리 불빛 (달빛·전등·텔레비전): 시야 안일 때만 보인다 */
export type Lamp = P & { r: number; k: number };

const soft = (t: number) => t * t * (3 - 2 * t);
let beamImg: HTMLCanvasElement | undefined;
/** 손전등 빛살 한 장 (오른쪽을 비춘다): 가운데가 밝고 가장자리로 고르게 옅어진다 */
function beam(): HTMLCanvasElement {
  if (beamImg) return beamImg;
  const n = 192;
  beamImg = document.createElement("canvas");
  beamImg.width = beamImg.height = n;
  const c = beamImg.getContext("2d")!;
  const img = c.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n, y = ((j + 0.5) / n - 0.5) * 2 * Math.sin(SPREAD + 0.16);
    const d = Math.hypot(x, y), a = Math.abs(Math.atan2(y, x));
    const side = soft(Math.max(0, Math.min(1, (SPREAD + 0.14 - a) / 0.3)));
    const core = 0.86 + 0.14 * soft(Math.max(0, 1 - a / 0.26));
    const fall = d >= 1 ? 0 : (1 - d ** 3) * (0.84 + 0.16 * (1 - d));
    img.data[(j * n + i) * 4 + 3] = 255 * side * core * fall;
  }
  c.putImageData(img, 0, 0);
  return beamImg;
}
const round = () => glowImage(Array.from({ length: 9 }, (_, i) => [i / 8, `rgba(0,0,0,${1 - soft(i / 8)})`] as const));

/** eye 에서 보이는 곳의 테두리 */
export function sightShape(house: Pick<Plan<string>, "corners" | "cast">, eye: P): P[] {
  const angles: number[] = [];
  for (let i = 0; i < 48; i++) angles.push((i / 48) * Math.PI * 2 - Math.PI);
  for (const c of house.corners()) {
    const dx = c.x - eye.x, dy = c.y - eye.y;
    if (dx * dx + dy * dy > REACH * REACH) continue;
    const a = Math.atan2(dy, dx);
    angles.push(a - 0.0006, a, a + 0.0006);
  }
  angles.sort((a, b) => a - b);
  return angles.map((a) => {
    const x = Math.cos(a), y = Math.sin(a);
    const d = house.cast(eye.x, eye.y, x, y, REACH) + RIM;
    return { x: eye.x + x * d, y: eye.y + y * d };
  });
}

let shade: CanvasRenderingContext2D | undefined;
export type Shine = {
  eye: P;
  /** 손전등 (손 자리 · 각도 · 세기 0~1) */
  at: P; angle: number; power: number;
  /** 몸 둘레가 희미하게 보이는 정도 · 시야 안이 비쳐 보이는 정도 */
  near: number; base: number;
  lamps: readonly Lamp[];
  /** 남이 비추는 손전등: 그 사람한테서도 보이는 곳(shape)만 밝아진다 */
  beams?: readonly { shape: readonly P[]; at: P; angle: number; power: number }[];
};

/** 화면 전체에 어둠을 덮는다 (마지막에). shape 밖은 완전히 검다 */
export function drawDark(ctx: CanvasRenderingContext2D, view: View, shape: readonly P[], s: Shine): void {
  const { width, height } = ctx.canvas;
  const dpr = canvasDpr(ctx.canvas);
  const q = SHADE_PX * dpr;
  const w = Math.ceil(width / q), h = Math.ceil(height / q);
  const d = (shade ??= document.createElement("canvas").getContext("2d")!);
  if (d.canvas.width !== w || d.canvas.height !== h) {
    d.canvas.width = w;
    d.canvas.height = h;
  }
  d.setTransform(1, 0, 0, 1, 0, 0);
  d.globalCompositeOperation = "copy";
  d.globalAlpha = 1;
  d.fillStyle = "#020306";
  d.fillRect(0, 0, w, h);
  const k = view.scale / SHADE_PX;
  d.save();
  d.setTransform(k, 0, 0, k, view.ox / SHADE_PX, view.oy / SHADE_PX);
  d.beginPath();
  for (const p of shape) d.lineTo(p.x, p.y);
  d.closePath();
  d.clip();
  d.globalCompositeOperation = "destination-out";
  d.globalAlpha = s.base;
  d.fillRect(s.eye.x - REACH, s.eye.y - REACH, REACH * 2, REACH * 2);
  d.globalAlpha = 1;
  const glow = round();
  drawGlowImage(d, glow, s.eye.x, s.eye.y - 16, 84, s.near);
  for (const l of s.lamps) drawGlowImage(d, glow, l.x, l.y, l.r, l.k);
  const cast = (at: P, angle: number, power: number) => {
    d.translate(at.x, at.y);
    d.rotate(angle);
    d.globalAlpha = power;
    const half = BEAM * Math.sin(SPREAD + 0.16);
    d.drawImage(beam(), 0, -half, BEAM, half * 2);
  };
  for (const b of s.beams ?? []) {
    d.save();
    d.beginPath();
    for (const p of b.shape) d.lineTo(p.x, p.y);
    d.closePath();
    d.clip();
    cast(b.at, b.angle, b.power);
    d.restore();
  }
  if (s.power > 0) cast(s.at, s.angle, s.power);
  d.restore();

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(d.canvas, 0, 0, w * q, h * q);
  ctx.restore();
}

const tints = new Map<string, HTMLCanvasElement>();
/** 불빛 색 물들이기 (어둠을 덮기 전에 붙인다: 안 보이는 곳은 어둠이 가린다) */
export function drawTint(ctx: CanvasRenderingContext2D, l: Lamp, rgb: string, alpha: number): void {
  let img = tints.get(rgb);
  if (!img) tints.set(rgb, (img = glowImage([[0, `rgba(${rgb},1)`], [0.4, `rgba(${rgb},0.5)`], [1, `rgba(${rgb},0)`]])));
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  drawGlowImage(ctx, img, l.x, l.y, l.r, alpha);
  ctx.restore();
}
