import { drawBaked } from "./bake";
import { drawBug } from "./bugart";
import { BUGS } from "./bugs";
import { drawGlowImage, glowImage } from "./glow";
import { line, round } from "./shiputil";
import type { TankItem } from "./ships";
import { LEG, stand, TRIM, WOOD, type Ctx } from "./tankkit";
import { bugAt } from "./vivmotion";
import { VIV_SCENES } from "./vivscene";

/** 채집통 그림: 상자(안 움직임)는 뒤·앞 두 장으로 구워 붙이고, 매 프레임은 곤충만 (곤충도 날갯짓 몇 장을 구워 돌려 쓴다) */

/** 받침 높이 */
const HEIGHT = 16;
/** 줄이는 배율: 같은 크기 어항보다 한눈에 작게 (폭·키 모두 4분의 3쯤) */
const SCALE = 0.72;

const sizeOf = (size: number) => ({ w: VIV_SCENES[size].w, h: VIV_SCENES[size].h - VIV_SCENES[size].cut });

function pane(ctx: Ctx, w: number, h: number) {
  ctx.beginPath();
  ctx.roundRect(1, 1, w - 2, h - 2, 5);
}

function paintBack(ctx: Ctx, size: number) {
  const { w, h } = sizeOf(size);
  stand(ctx, w, h, HEIGHT - 3);
  ctx.save();
  pane(ctx, w, h);
  ctx.clip();
  ctx.translate(0, -VIV_SCENES[size].cut);
  VIV_SCENES[size].back(ctx);
  ctx.restore();
}

function paintFront(ctx: Ctx, size: number) {
  const { w, h } = sizeOf(size);
  ctx.save();
  pane(ctx, w, h);
  ctx.clip();
  ctx.save();
  ctx.translate(0, -VIV_SCENES[size].cut);
  VIV_SCENES[size].front(ctx);
  ctx.restore();
  // 유리에 비친 빛
  ctx.globalAlpha = 0.5;
  const gx = w * 0.7;
  line(ctx, `M${gx} ${h * 0.4} L${gx + 9} ${h * 0.4 - 15} M${gx + 6} ${h * 0.42} L${gx + 12} ${h * 0.42 - 10}`, "#fff", 2);
  ctx.restore();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2.8;
  pane(ctx, w, h);
  ctx.stroke();
  // 바람구멍 난 나무 뚜껑
  round(ctx, -1, -5, w + 2, 9, 3, WOOD);
  round(ctx, -1, -5, w + 2, 6, 3, TRIM);
  for (let x = 10; x <= w - 14; x += 9) round(ctx, x, -3, 5, 2, 1, LEG);
}

/** 빈 채집통 (가방·가게 작은 그림, 0,0 = 유리 왼쪽 위) */
export function paintVivarium(ctx: Ctx, size: number) {
  paintBack(ctx, size);
  paintFront(ctx, size);
}
/** 받침·뚜껑까지 잰 크기 (top: 유리 위로 솟는 만큼) */
export const vivariumSize = (size: number) => ({ w: sizeOf(size).w, h: sizeOf(size).h + HEIGHT, top: 5 });

/** 채집통 속 곤충 길이 (SCALE 을 곱하면 화면에서 1cm 5 · 15cm 10): 어항의 가장 작은 물고기(9)와 비슷하거나 작게 */
const bugLen = (size: number) => 4.2 + 2.4 * Math.sqrt(Math.max(1, size));

/** 날개를 편 정도 단계 수 (구운 장수) */
const WINGS = 5;
function paintBug(ctx: CanvasRenderingContext2D, sp: number, open: number) {
  const kind = BUGS[sp].kind;
  const wings = kind === "butterfly" || kind === "moth";
  const q = wings ? Math.round(open * (WINGS - 1)) : kind === "dragonfly" ? Math.round(open) : 0;
  const flap = wings ? Math.acos(q / (WINGS - 1)) / (kind === "moth" ? 9 : 7) : (q * Math.PI) / 40;
  drawBaked(ctx, `vivbug${sp}:${q}`, { x: -60, y: -60, w: 120, h: 120 }, (c) => drawBug(c, sp, 0, 0, 100, -Math.PI / 2, flap, true));
}

/** 채집통 하나 (size: 소형 · 가로형 · 전시, foot: 발 자리, 어항 drawTank 와 같은 자리) + 든 곤충 */
export function drawVivarium(ctx: Ctx, size: number, foot: { x: number; y: number }, bugs: readonly TankItem[], t: number) {
  const scene = VIV_SCENES[size];
  const { w, h } = sizeOf(size);
  const box = { x: -4, y: -8, w: w + 8, h: h + HEIGHT + 10 };
  ctx.save();
  ctx.translate(foot.x - (w * SCALE) / 2, foot.y - (h + HEIGHT) * SCALE);
  ctx.scale(SCALE, SCALE);
  drawBaked(ctx, `viv${size}b`, box, (c) => paintBack(c, size));
  ctx.save();
  ctx.translate(0, -scene.cut);
  bugs.map((b, n) => ({ b, n, len: bugLen(b.size) })).sort((p, q) => q.len - p.len).forEach(({ b, n, len }) => {
    const m = bugAt(scene, BUGS[b.sp].kind, n, len, t);
    if (m.glow > 0) {
      const c = BUGS[b.sp].mark;
      drawGlowImage(ctx, glowImage([[0, `${c}e6`], [0.35, `${c}80`], [1, `${c}00`]]), m.x, m.y + 1, 9, m.glow);
    }
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.a + Math.PI / 2);
    ctx.scale(len / 100, len / 100);
    paintBug(ctx, b.sp, m.open);
    ctx.restore();
  });
  ctx.restore();
  drawBaked(ctx, `viv${size}f`, box, (c) => paintFront(c, size));
  ctx.restore();
}
