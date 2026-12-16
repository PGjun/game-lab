import { drawFish } from "./fishart";
import { cream, darkTeal, fill, line, oval, round } from "./shiputil";
import type { TankFish } from "./ships";

/** 어항 그림 (GPT 시안에서 옮김): 소형 · 가로형 · 전시 (FURN 순서). fish 는 시안이 채운 물고기 자리·길이 (실제 물고기가 이 자리 둘레에서 헤엄친다) */
export type Aquarium = {
  name: string;
  width: number;
  height: number;
  radius: number;
  doors: number;
  split?: boolean;
  fish: Array<[species: number, x: number, y: number, length: number]>;
};

export const AQUARIUMS: Aquarium[] = [
  { name: "소형 어항", width: 84, height: 43, radius: 9, doors: 1,
    fish: [[7, 23, 18, 19], [1, 60, 17, 19], [0, 47, 29, 15]] },
  { name: "가로형 어항", width: 122, height: 47, radius: 5, doors: 2,
    fish: [[7, 27, 18, 22], [10, 63, 17, 24], [1, 99, 16, 21], [0, 46, 34, 17], [8, 86, 32, 21]] },
  { name: "전시 어항", width: 156, height: 57, radius: 7, doors: 3,
    fish: [[7, 30, 20, 24], [1, 60, 18, 23], [10, 95, 21, 26], [8, 128, 19, 21],
      [0, 43, 40, 18], [2, 79, 38, 23], [7, 114, 41, 25]] },
];

export function drawAquarium(ctx: CanvasRenderingContext2D, tank: Aquarium, x: number, bottom: number, scale = 1, stocked = true) {
  const { width, height, radius, doors, split } = tank;
  ctx.save();
  ctx.translate(x - width * scale / 2, bottom - (height + 28) * scale);
  ctx.scale(scale, scale);
  round(ctx, 3, height - 3, width - 6, 31, 5, "#a87552");
  const doorWidth = (width - 14) / doors;
  for (let i = 0; i < doors; i++) {
    const left = 7 + i * doorWidth;
    round(ctx, left + 2, height + 5, doorWidth - 4, 17, 3, "#c28f63");
    oval(ctx, left + doorWidth / 2, height + 13, 1.5, 1.5, "#f1ca8c");
  }
  round(ctx, 0, 0, width, height, radius, darkTeal);
  round(ctx, 4, 4, width - 8, height - 8, radius - 3, "#92cad2");
  round(ctx, 4, height - 11, width - 8, 7, radius - 3, "#e9ce9c");
  fill(ctx, `M13 ${height - 7} q-7 -12 -3 -15 q6 3 6 13 q-1 -15 4 -17 q5 5 0 18 q8 -11 12 -7 q0 5 -8 8 Z`, "#60917b");
  oval(ctx, width - 15, height - 9, 7, 3, "#91a697");
  line(ctx, `M12 8 H${Math.min(35, width / 3)}`, "#def3eb");
  oval(ctx, width - 16, 11, 2, 2, "#d7f0ec");
  if (stocked) {
    for (const [species, fx, fy, length] of tank.fish) drawFish(ctx, species, fx, fy, length);
  }
  if (split) {
    round(ctx, width / 2 - 2, 3, 4, height - 6, 1, darkTeal);
    line(ctx, `M${width / 2 + 8} 8 h20`, "#def3eb");
  }
  ctx.restore();
}

/** 어항 하나 (발 자리 foot, 가로 w 칸 폭에 맞춘다) + 든 물고기가 느리게 헤엄친다 */
export function drawTank(ctx: CanvasRenderingContext2D, kind: number, foot: { x: number; y: number }, w: number, fish: readonly TankFish[], t: number) {
  const tank = AQUARIUMS[kind];
  const scale = 0.98;
  ctx.save();
  ctx.translate(foot.x, foot.y);
  ctx.scale(Math.min(1, (w - 4) / (tank.width * scale)), 1);
  drawAquarium(ctx, tank, 0, 0, scale, false);
  // 어항 안 (시안의 물 칸): 물고기마다 시안의 자리 둘레를 천천히 돈다
  ctx.translate(-tank.width * scale / 2, -(tank.height + 28) * scale);
  ctx.scale(scale, scale);
  fish.forEach((c, n) => {
    const slot = tank.fish[n % tank.fish.length];
    const p = t * 0.7 + n * 1.9;
    ctx.save();
    ctx.translate(slot[1] + Math.sin(p) * 7, slot[2] + Math.cos(p * 1.3) * 3);
    if (Math.cos(p) < 0) ctx.scale(-1, 1);
    drawFish(ctx, c.sp, 0, 0, slot[3]);
    ctx.restore();
  });
  ctx.restore();
}
