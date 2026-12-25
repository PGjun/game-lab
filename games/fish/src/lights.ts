import type { Vec } from "./types";

/** 불빛 하나: 자리, 반지름, 세기 (0~1, 밤일수록 크다). plain: 노랗게 물들이지 않고 어둠만 걷는다 (색 전구) */
export type LightSpot = readonly [p: Vec, r: number, k: number, plain?: true];
/** 하루 빛 색과 진하기 (r, g, b 0~255, a 0~1) */
export type Tint = readonly [r: number, g: number, b: number, a: number];
/** 늘 그 자리에 고르게 켜 있는 불빛 (세기는 한밤 기준) 과 지금 밤 정도 (0~1) */
export type StillLights = { spots: readonly LightSpot[]; night: number };

/** 불빛이 반지름보다 이만큼 넓게 번진다 */
const LIGHT_SPREAD = 1.6;
/** 불빛 세기 배율: 세기 k 인 빛은 가운데 어둠을 k × HOLE 만큼 걷는다 */
const HOLE = 2.6 * 0.7;
/** 불빛 자리를 노랗게 물들이는 정도 (곱하기라 밝기·대비는 그대로) */
const WARM = 0.4;
/** 남는 주황빛 (더하기, 세면 뿌예진다) */
const GLOW = 0.7 * 0.15;
/** 노랗게 물들일 때 초록·파랑이 줄어드는 몫 (빨강은 그대로) · 더하는 주황빛 색 */
const WARM_G = 1 - 196 / 255, WARM_B = 1 - 110 / 255;
const GLOW_RGB = [1, 200 / 255, 120 / 255] as const;

/**
 * 빛은 CELL(마을 px) 한 칸에 한 점으로 셈해 작은 그림 두 장(곱할 것 · 더할 것)에 담고, 화면에는 그 둘만 늘려 붙인다.
 * 그래서 불빛이 몇 개든 화면을 칠하는 일은 두 번이다
 */
const CELL = 4;
/** 가만히 있는 불빛은 화면보다 이만큼(px) 넓게 셈해 두고, 카메라가 벗어날 때만 다시 */
const AHEAD = 160;
/** 가만히 있는 불빛을 다시 셈하는 밤 정도의 한 단계 (해 질 녘·새벽에만 바뀐다) */
const NIGHT_STEP = 1 / 200;

/** 가운데 1 에서 가장자리 0 까지 부드럽게 (가운데부터 천천히 옅어져 둥근 테두리가 안 보인다). 가운데서 떨어진 몫의 제곱으로 찾는다 */
const FALL_N = 2048;
const FALL = Float32Array.from({ length: FALL_N + 1 }, (_, i) => {
  const u = Math.sqrt(i / FALL_N), s = u * u * (3 - 2 * u);
  return (1 - s) * (1 - s * 0.35);
});
/** 빛의 한 단계(1/255)가 나이테처럼 둥근 줄로 보이지 않게 칸마다 흩뜨리는 값 (마을 자리에 붙어 있어 걸어도 안 어른거린다) */
const NOISE_N = 128;
const NOISE = Float32Array.from({ length: NOISE_N * NOISE_N }, () => Math.random());

/** 칸 네모 (칸 번호) 와 칸마다 네 값: 남은 어둠 · 초록 · 파랑 (모두 곱하는 몫) · 더하는 빛 */
type Field = { x: number; y: number; w: number; h: number; v: Float32Array };
const reuse = (f: Field | undefined, x: number, y: number, w: number, h: number): Field =>
  ({ x, y, w, h, v: f && f.v.length >= w * h * 4 ? f.v : new Float32Array(w * h * 4) });
function clear({ w, h, v }: Field): void {
  for (let i = 0, n = w * h * 4; i < n; i += 4) { v[i] = v[i + 1] = v[i + 2] = 1; v[i + 3] = 0; }
}
/** 불빛 하나를 얹는다 (k: 세기에 곱할 것) */
function put(f: Field, [p, r, k0, plain]: LightSpot, k = 1): void {
  const R = (r * LIGHT_SPREAD) / CELL, cx = p.x / CELL - f.x, cy = p.y / CELL - f.y, power = k0 * k;
  const hole = Math.min(1, power * HOLE), warm = plain ? 0 : Math.min(1, power * HOLE * WARM), g = warm * WARM_G, b = warm * WARM_B, glow = plain ? 0 : power * GLOW;
  const x0 = Math.max(0, Math.ceil(cx - R)), x1 = Math.min(f.w - 1, Math.floor(cx + R)), y1 = Math.min(f.h - 1, Math.floor(cy + R)), scale = FALL_N / (R * R), v = f.v;
  for (let y = Math.max(0, Math.ceil(cy - R)); y <= y1; y++) {
    const dy = (y - cy) * (y - cy);
    for (let x = x0, i = (y * f.w + x0) * 4; x <= x1; x++, i += 4) {
      const q = ((x - cx) * (x - cx) + dy) * scale;
      if (q >= FALL_N) continue;
      const s = FALL[q | 0];
      v[i] *= 1 - hole * s;
      v[i + 1] *= 1 - g * s;
      v[i + 2] *= 1 - b * s;
      v[i + 3] += glow * s;
    }
  }
}

type Layer = { c: CanvasRenderingContext2D; img: ImageData; px: Uint32Array };
function layer(old: Layer | undefined, w: number, h: number): Layer {
  if (old && old.c.canvas.width === w && old.c.canvas.height === h) return old;
  const c = old?.c ?? document.createElement("canvas").getContext("2d")!;
  c.canvas.width = w;
  c.canvas.height = h;
  const img = c.createImageData(w, h);
  return { c, img, px: new Uint32Array(img.data.buffer) };
}
let still: (Field & { spots: readonly LightSpot[]; night: number }) | undefined;
let all: Field | undefined;
let times: Layer | undefined, plus: Layer | undefined;

/**
 * 하루 빛(tint: 아침 살구 · 저녁 주황 · 밤 남색)을 화면에 덮는다. 불빛 자리는 그 빛을 지워(구멍) 원래 색이 또렷하게 보이고,
 * 노랗게 살짝 물들인 뒤 주황빛을 조금 더한다. 겹친 불빛은 구멍이 겹쳐 더 걷힐 뿐 하얗게 뜨지 않는다.
 * spots: 움직이거나 일렁이는 불빛, fixed: 가만히 있는 불빛. ctx 는 마을 좌표로 그리는 중이어야 한다 (돌리지 않은 채).
 */
export function drawNight(ctx: CanvasRenderingContext2D, tint: Tint, spots: readonly LightSpot[], fixed?: StillLights): void {
  const m = ctx.getTransform(), X0 = -m.e / m.a, Y0 = -m.f / m.d, X1 = X0 + ctx.canvas.width / m.a, Y1 = Y0 + ctx.canvas.height / m.d;
  const lit = ([p, r]: LightSpot) => { const R = r * LIGHT_SPREAD; return p.x + R > X0 && p.x - R < X1 && p.y + R > Y0 && p.y - R < Y1; };
  const moving = spots.filter(lit), night = fixed ? Math.round(fixed.night / NIGHT_STEP) * NIGHT_STEP : 0, steady = night > 0 && fixed!.spots.some(lit);
  const dark = tint[3] > 0;
  if (!moving.length && !steady) {
    // 불빛이 안 보이면 하루 빛만 바로 덮는다
    if (!dark) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(${tint[0]},${tint[1]},${tint[2]},${tint[3]})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    return;
  }
  // 낮에는 불빛 둘레만, 하루 빛이 있으면 화면 전체 (가장자리는 한 칸 넉넉히)
  const box = dark || steady ? [X0, Y0, X1, Y1] : moving.reduce(([a, b, c, d], [p, r]) => {
    const R = r * LIGHT_SPREAD;
    return [Math.min(a, p.x - R), Math.min(b, p.y - R), Math.max(c, p.x + R), Math.max(d, p.y + R)];
  }, [Infinity, Infinity, -Infinity, -Infinity]);
  const x = Math.floor(Math.max(X0, box[0]) / CELL) - 1, y = Math.floor(Math.max(Y0, box[1]) / CELL) - 1;
  const w = Math.ceil(Math.min(X1, box[2]) / CELL) + 2 - x, h = Math.ceil(Math.min(Y1, box[3]) / CELL) + 2 - y;

  const f = (all = reuse(all, x, y, w, h));
  if (steady) {
    const s = still;
    if (!s || s.spots !== fixed!.spots || s.night !== night || x < s.x || y < s.y || x + w > s.x + s.w || y + h > s.y + s.h) {
      const a = Math.ceil(AHEAD / CELL);
      still = { ...reuse(s, x - a, y - a, w + a * 2, h + a * 2), spots: fixed!.spots, night };
      clear(still);
      for (const o of fixed!.spots) put(still, o, night);
    }
    const { v, w: sw } = still!, sx = x - still!.x, sy = y - still!.y;
    for (let j = 0; j < h; j++) { const from = ((sy + j) * sw + sx) * 4; f.v.set(v.subarray(from, from + w * 4), j * w * 4); }
  } else clear(f);
  for (const o of moving) put(f, o);

  times = layer(times, w, h);
  plus = layer(plus, w, h);
  const a = tint[3], [tr, tg, tb] = tint, [gr, gg, gb] = GLOW_RGB.map((c) => c * 255), v = f.v, P = times.px, Q = plus.px;
  for (let j = 0, n = 0, i = 0; j < h; j++) {
    const row = ((y + j) & (NOISE_N - 1)) * NOISE_N;
    for (let k = 0; k < w; k++, n++, i += 4) {
      const e = NOISE[row + ((x + k) & (NOISE_N - 1))], o = 1 - e, shade = a * v[i], left = (1 - shade) * 255, glow = v[i + 3];
      P[n] = 0xff000000 | ((left * v[i + 2] + e) << 16) | ((left * v[i + 1] + e) << 8) | (left + e);
      Q[n] = 0xff000000 | (Math.min(255, tb * shade + gb * glow + o) << 16) | (Math.min(255, tg * shade + gg * glow + o) << 8) | Math.min(255, tr * shade + gr * glow + o);
    }
  }
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  for (const [l, mode] of [[times, "multiply"], [plus, "lighter"]] as const) {
    l.c.putImageData(l.img, 0, 0);
    ctx.globalCompositeOperation = mode;
    // 칸 값은 칸의 왼쪽 위 자리에서 잰 것이라 반 칸 당겨 붙인다
    ctx.drawImage(l.c.canvas, (x - 0.5) * CELL, (y - 0.5) * CELL, w * CELL, h * CELL);
  }
  ctx.restore();
}
