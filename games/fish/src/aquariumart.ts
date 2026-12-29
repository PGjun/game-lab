import { drawBaked } from "./bake";
import { drawFind } from "./findart";
import { drawFish } from "./fishart";
import { FINDS } from "./finds";
import { fill, line, oval, round } from "./shiputil";
import type { TankItem } from "./ships";
import { stand, type Ctx } from "./tankkit";
import { TANK_LOOKS } from "./tankscene";

/**
 * 어항 그림: 소형 · 가로형 · 전시 (ships.ts 의 FURN 순서). 뒤 (물·풍경·가운데 꾸밈) → 물고기 → 앞 (모래 켜·앞쪽 풀) → 모래 위에 놓인 것.
 * 뒤·앞은 한 번 구워 붙이고 매 프레임은 든 것만.
 * fish: 물고기마다 헤엄치는 자리 (이 둘레를 돈다), floor: 주운 것마다 모래 위 자리 x (앞쪽 풀·돌을 비켜서)
 */
type Aquarium = { width: number; height: number; radius: number; scene: keyof typeof TANK_LOOKS; fish: [x: number, y: number][]; floor: number[] };

const AQUARIUMS: Aquarium[] = [
  { width: 84, height: 43, radius: 9, scene: "pond", fish: [[23, 18], [60, 17], [47, 29]], floor: [30, 60] },
  { width: 122, height: 47, radius: 5, scene: "river", fish: [[27, 18], [63, 17], [99, 16], [46, 34], [86, 32]], floor: [34, 52, 86] },
  { width: 156, height: 57, radius: 7, scene: "reef", fish: [[30, 20], [60, 18], [95, 21], [128, 19], [43, 40], [79, 38], [114, 41]], floor: [30, 53, 115, 135] },
];
/** 받침 높이 · 그리는 배율 */
const HEIGHT = 14;
const SCALE = 0.98;

/** 유리 안쪽 (흰 테 2px) */
function clipGlass(ctx: Ctx, { width, height, radius }: Aquarium) {
  ctx.beginPath();
  ctx.roundRect(2, 2, width - 4, height - 4, radius - 2);
  ctx.clip();
}

function paintBack(ctx: Ctx, tank: Aquarium) {
  const { width: w, height: h, radius, scene } = tank;
  const look = TANK_LOOKS[scene];
  stand(ctx, w, h, HEIGHT - 3);
  round(ctx, 0, 0, w, h, radius, "#fff");
  ctx.save();
  clipGlass(ctx, tank);
  ctx.fillStyle = look.water;
  ctx.fillRect(0, 0, w, h);
  // 뒤쪽 흐린 물속 풍경 두 겹
  fill(ctx, `M0 ${h * 0.55} Q${w * 0.1} ${h * 0.3} ${w * 0.22} ${h * 0.5} Q${w * 0.36} ${h * 0.68} ${w * 0.52} ${h * 0.56} Q${w * 0.68} ${h * 0.44} ${w * 0.8} ${h * 0.5} Q${w * 0.92} ${h * 0.28} ${w} ${h * 0.46} V${h} H0Z`, look.far);
  fill(ctx, `M0 ${h * 0.68} Q${w * 0.14} ${h * 0.5} ${w * 0.3} ${h * 0.7} Q${w * 0.5} ${h * 0.82} ${w * 0.68} ${h * 0.7} Q${w * 0.86} ${h * 0.5} ${w} ${h * 0.64} V${h} H0Z`, look.near);
  // 물낯과 비껴드는 햇살
  let top = "M0 0 V5";
  for (let x = 0, i = 0; x < w; x += 12, i++) top += ` q6 ${i % 2 ? -2 : 2} 12 0`;
  fill(ctx, `${top} V0Z`, look.top);
  ctx.globalAlpha = 0.16;
  fill(ctx, `M${w * 0.4} 4 h${w * 0.07} L${w * 0.38} ${h} h${-w * 0.13}Z M${w * 0.56} 4 h${w * 0.04} L${w * 0.55} ${h} h${-w * 0.08}Z`, "#fff");
  ctx.globalAlpha = 1;
  // 모래 바닥
  const y = h - 8;
  fill(ctx, `M0 ${y - 3} Q${w * 0.2} ${y - 1} ${w * 0.42} ${y + 1} Q${w * 0.7} ${y + 2} ${w} ${y - 4} V${h} H0Z`, look.sand);
  // 유리에 비친 빛 (물고기를 가리지 않게 뒤에)
  ctx.globalAlpha = 0.5;
  const gx = w * 0.7;
  line(ctx, `M${gx} ${h * 0.44} L${gx + 8} ${h * 0.44 - 13} M${gx + 6} ${h * 0.46} L${gx + 11} ${h * 0.46 - 9}`, "#fff", 2);
  ctx.globalAlpha = 1;
  look.back(ctx);
  ctx.restore();
}

function paintFront(ctx: Ctx, tank: Aquarium) {
  const { width: w, height: h, scene } = tank;
  const look = TANK_LOOKS[scene];
  ctx.save();
  clipGlass(ctx, tank);
  // 앞 유리로 보이는 모래 켜와 자갈
  let top = `M0 ${h - 6}`;
  for (let x = 0, i = 0; x < w; x += 13, i++) top += ` q6.5 ${i % 2 ? -2.4 : -1} 13 0`;
  fill(ctx, `${top} V${h} H0Z`, look.grain);
  fill(ctx, `M0 ${h - 4.4} Q${w * 0.25} ${h - 5.6} ${w * 0.5} ${h - 4.4} T${w} ${h - 4.4} V${h} H0Z`, look.layer);
  for (let i = 0; i < w / 8; i++) oval(ctx, 4 + i * 8 + ((i * 37) % 11) * 0.5, h - 3.4 + ((i * 7) % 4) * 0.35, 1 + ((i * 5) % 4) * 0.3, 0.8, i % 4 ? look.sand : "#a9a596");
  look.front(ctx);
  // 물방울
  for (const [x, y, r] of [[w - 15, 12, 1.8], [w - 11, 18, 1.2], [w - 16, 23, 0.9]]) oval(ctx, x, y, r, r, "#def3eb");
  ctx.restore();
}

/** 빈 어항 (가방·가게 작은 그림, 0,0 = 유리 왼쪽 위) */
export function paintTank(ctx: Ctx, kind: number) {
  paintBack(ctx, AQUARIUMS[kind]);
  paintFront(ctx, AQUARIUMS[kind]);
}
/** 받침까지 잰 크기 (top: 유리 위로 솟는 만큼) */
export const tankSize = (kind: number) => ({ w: AQUARIUMS[kind].width, h: AQUARIUMS[kind].height + HEIGHT, top: 0 });

/** 어항 속 물고기 길이 (그림 px): 실제 크기(cm)를 따라 송사리·금붕어는 작게, 고래상어는 어항이 좁아 보이게 (어항 가로의 0.9 까지) */
const tankFishLen = (tank: Aquarium, size: number) => Math.max(9, Math.min(tank.width * 0.9, 10 * (Math.max(1, size) / 8) ** 0.48));

/** 물고기: 저마다 자기 자리 둘레를 천천히 돈다 (큰 것을 뒤에, 물 밖으로 나간 몸은 잘린다) */
function drawSwimmers(ctx: Ctx, tank: Aquarium, fish: readonly TankItem[], t: number) {
  fish.map((c, n) => ({ c, n, len: tankFishLen(tank, c.size) })).sort((a, b) => b.len - a.len).forEach(({ c, n, len }) => {
    const slot = tank.fish[n % tank.fish.length];
    const p = t * 0.7 + n * 1.9;
    // 몸이 어항 안에 들도록 자리를 안쪽으로 (큰 물고기는 덜 움직인다)
    const lo = len / 2 + 3;
    const hi = tank.width - len / 2 - 3;
    const swing = Math.max(0, Math.min(7, (hi - lo) / 2));
    const x = lo > hi ? tank.width / 2 : Math.min(hi - swing, Math.max(lo + swing, slot[0]));
    const top = len * 0.22 + 4;
    const bottom = tank.height - len * 0.22 - 5;
    const y = top > bottom ? tank.height / 2 : Math.min(bottom, Math.max(top, slot[1]));
    ctx.save();
    ctx.translate(x + Math.sin(p) * swing, y + Math.cos(p * 1.3) * Math.min(3, swing));
    if (Math.cos(p) < 0) ctx.scale(-1, 1);
    drawFish(ctx, c.sp, 0, 0, len, c.v, c.shine);
    ctx.restore();
  });
}

/** 모래 위 조개·소라게 길이 (그림 px): 2cm 9 · 15cm 15 */
const tankFindLen = (size: number) => 8 + size * 0.45;
/** 소라게가 한 번 오가는 데 걸리는 시간 (초) · 오가는 거리 (한쪽) */
const CRAWL = 16;
const CRAWL_R = 6;

/** 모래사장에서 주운 것: 앞 모래 위에 놓이고, 걷는 것(소라게)은 제자리 둘레를 가끔 오간다. 그림은 종류마다 한 장 구워 붙인다 */
function drawFloorItems(ctx: Ctx, tank: Aquarium, items: readonly TankItem[], t: number) {
  items.forEach((c, n) => {
    const len = tankFindLen(c.size);
    let x = tank.floor[n % tank.floor.length];
    let y = tank.height - 5 - len * 0.32;
    let face = 1;
    if (FINDS[c.sp].walk) {
      // 반은 걷고 반은 쉰다: 왼쪽 끝 → 오른쪽 끝 → 왼쪽 끝
      const u = (t / CRAWL + n * 0.31) % 1;
      const back = u >= 0.5;
      const k = Math.min(1, ((u * 2) % 1) * 2);
      x += (back ? 1 - 2 * k : 2 * k - 1) * CRAWL_R;
      face = back ? -1 : 1;
      if (k < 1) y -= Math.abs(Math.sin(t * 9 + n)) * 0.5;
    }
    oval(ctx, x, y + len * 0.32, len * 0.42, 1.1, "rgba(90,60,30,0.22)");
    ctx.save();
    ctx.translate(x, y);
    ctx.scale((face * len) / 40, len / 40);
    drawBaked(ctx, `tankfind${c.sp}`, { x: -24, y: -24, w: 48, h: 48 }, (b) => drawFind(b, c.sp, 0, 0, 40));
    ctx.restore();
  });
}

/** 어항 하나 (발 자리 foot, 바닥 칸은 그림 크기에 맞춘다) + 든 물고기·주운 것 */
export function drawTank(ctx: Ctx, kind: number, foot: { x: number; y: number }, held: readonly TankItem[], t: number) {
  const tank = AQUARIUMS[kind];
  const box = { x: -2, y: -2, w: tank.width + 4, h: tank.height + HEIGHT + 4 };
  ctx.save();
  ctx.translate(foot.x - (tank.width * SCALE) / 2, foot.y - (tank.height + HEIGHT) * SCALE);
  ctx.scale(SCALE, SCALE);
  drawBaked(ctx, `tank${kind}b`, box, (c) => paintBack(c, tank));
  ctx.save();
  clipGlass(ctx, tank);
  drawSwimmers(ctx, tank, held.filter((c) => !c.find), t);
  ctx.restore();
  drawBaked(ctx, `tank${kind}f`, box, (c) => paintFront(c, tank));
  drawFloorItems(ctx, tank, held.filter((c) => c.find), t);
  ctx.restore();
}
