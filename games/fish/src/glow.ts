/**
 * 둥근 빛 번짐을 한 번만 구워 두고 붙인다: 매 프레임 그라데이션을 새로 만들어 칠하는 것보다 훨씬 가볍다 (폰).
 * 부드러운 번짐이라 크게 늘려 붙여도 티가 안 난다.
 */

/** 구워 두는 그림 반지름 (px) */
const R = 128;
const baked = new Map<string, HTMLCanvasElement>();

/** 가운데(0)에서 가장자리(1)까지 색 멈춤으로 구운 둥근 빛 (stops 가 같으면 한 번만 굽는다) */
export function glowImage(stops: readonly (readonly [at: number, color: string])[]): HTMLCanvasElement {
  const key = stops.map(([a, c]) => `${a}:${c}`).join("|");
  let c = baked.get(key);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = c.height = R * 2;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(R, R, 0, R, R, R);
  for (const [a, col] of stops) g.addColorStop(a, col);
  x.fillStyle = g;
  x.fillRect(0, 0, R * 2, R * 2);
  baked.set(key, c);
  return c;
}

/** 구운 빛을 (x, y) 가운데 반지름 r 로, 진하기 alpha 를 곱해 붙인다 (지금 globalAlpha 에 곱한다) */
export function drawGlowImage(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, y: number, r: number, alpha = 1): void {
  if (alpha <= 0) return;
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * Math.min(1, alpha);
  ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = a;
}
