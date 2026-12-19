import { drawBaked } from "./bake";
import { drawFish } from "./fishart";
import { fill, line, oval, round } from "./shiputil";
import type { TankFish } from "./ships";

/** 어항 그림 (GPT 시안에서 옮김): 소형 · 가로형 · 전시 (FURN 순서). scene 은 어항 속 꾸밈, fish 는 시안이 채운 물고기 자리·길이 (실제 물고기가 이 자리 둘레에서 헤엄친다) */
export type Aquarium = {
  name: string;
  width: number;
  height: number;
  radius: number;
  scene: "pond" | "river" | "reef";
  fish: Array<[species: number, x: number, y: number, length: number]>;
};

export const AQUARIUMS: Aquarium[] = [
  { name: "소형 어항", width: 84, height: 43, radius: 9, scene: "pond",
    fish: [[7, 23, 18, 19], [1, 60, 17, 19], [0, 47, 29, 15]] },
  { name: "가로형 어항", width: 122, height: 47, radius: 5, scene: "river",
    fish: [[7, 27, 18, 22], [10, 63, 17, 24], [1, 99, 16, 21], [0, 46, 34, 17], [8, 86, 32, 21]] },
  { name: "전시 어항", width: 156, height: 57, radius: 7, scene: "reef",
    fish: [[7, 30, 20, 24], [1, 60, 18, 23], [10, 95, 21, 26], [8, 128, 19, 21],
      [0, 43, 40, 18], [2, 79, 38, 23], [7, 114, 41, 25]] },
];

function aquariumScenery(ctx: CanvasRenderingContext2D, scene: Aquarium["scene"]) {
  switch (scene) {
    case "pond":
      fill(ctx, "M2 30 Q23 34 41 36 Q68 39 82 30 V43 H2Z", "#f1d6a1");
      fill(ctx, "M17 34 Q5 31 8 20 Q15 20 17 30 Q14 18 21 16 Q26 24 20 31 Q25 24 30 26 Q29 33 17 34Z", "#549778");
      oval(ctx, 15, 34, 7, 3, "#88b956");
      oval(ctx, 67, 32, 6, 4, "#8c9c99");
      oval(ctx, 60, 35, 4, 2, "#b1b5a5");
      break;
    case "river":
      fill(ctx, "M0 34 Q34 44 65 40 Q92 35 122 31 V47 H0Z", "#d9bc89");
      fill(ctx, "M6 38 Q12 24 8 11 Q17 16 14 36 Q24 17 17 7 Q31 18 19 38 Q28 26 34 28 L23 40Z", "#478c6f");
      fill(ctx, "M102 36 Q94 26 100 15 Q101 27 107 32 Q114 19 108 10 Q122 16 111 35Z", "#689e63");
      fill(ctx, "M10 40 Q31 36 42 22 L47 20 L43 29 Q56 27 64 23 L61 28 Q44 33 32 41Z", "#916a50");
      oval(ctx, 30, 32, 8, 4, "#86b95e");
      oval(ctx, 106, 36, 10, 4, "#748e86");
      break;
    case "reef":
      fill(ctx, "M0 39 Q40 52 74 49 Q133 49 156 36 V57 H0Z", "#ffe2ad");
      fill(ctx, "M3 45 Q7 29 19 36 Q30 30 35 47Z M122 47 Q127 32 142 36 Q151 25 154 41Z", "#8189a6");
      line(ctx, "M19 43 Q18 29 12 23 M16 32 Q25 32 25 24 M19 39 Q31 39 33 32 M139 41 V25 M139 32 Q130 32 130 26 M139 35 Q148 35 148 19", "#f18376", 4);
      fill(ctx, "M55 50 Q41 45 47 38 L54 44 Q52 34 59 32 L61 43 Q68 36 71 40 L65 49Z", "#bc83b6");
      for (const x of [92, 99, 106]) {
        const y = x === 99 ? 34 : 40;
        round(ctx, x, y, 6, 49 - y, 3, "#edac52");
        oval(ctx, x + 3, y + 1, 3, 1.5, "#ffdc8c");
      }
      break;
  }
}

export function drawAquarium(ctx: CanvasRenderingContext2D, tank: Aquarium, x: number, bottom: number, scale = 1, stocked = true) {
  const { width, height, radius, scene } = tank;
  ctx.save();
  ctx.translate(x - width * scale / 2, bottom - (height + 14) * scale);
  ctx.scale(scale, scale);

  // 양쪽 발과 낮은 상판만 두어 받침 아래로 바닥이 보이게 한다.
  for (const left of [9, width - 21]) round(ctx, left, height + 3, 12, 11, 3, "#a57556");
  round(ctx, 2, height - 2, width - 4, 9, 4, "#bc8960");
  round(ctx, 0, height - 2, width, 6, 3, "#e3b783");

  const water = { pond: "#a4dce0", river: "#8ed1c8", reef: "#7fc4e2" };
  const frame = 2;
  round(ctx, 0, 0, width, height, radius, "#fff");
  round(ctx, frame, frame, width - 2 * frame, height - 2 * frame, radius - frame, water[scene]);
  ctx.clip();
  aquariumScenery(ctx, scene);
  line(ctx, `M12 8 H${Math.min(35, width / 3)}`, "#def3eb");
  oval(ctx, width - 16, 11, 2, 2, "#d7f0ec");
  if (stocked) {
    for (const [species, fx, fy, length] of tank.fish) drawFish(ctx, species, fx, fy, length);
  }
  ctx.restore();
}

/** 어항 속 물고기 길이 (그림 px): 실제 크기(cm)를 따라 송사리·금붕어는 작게, 고래상어는 어항이 좁아 보이게 (어항 가로의 0.9 까지) */
export const tankFishLen = (tank: Aquarium, size: number) => Math.max(9, Math.min(tank.width * 0.9, 10 * (Math.max(1, size) / 8) ** 0.48));

/** 어항 하나 (발 자리 foot, 바닥 칸은 그림 크기에 맞춘다) + 든 물고기가 느리게 헤엄친다 (큰 것을 뒤에, 물 밖으로 나간 몸은 잘린다) */
export function drawTank(ctx: CanvasRenderingContext2D, kind: number, foot: { x: number; y: number }, fish: readonly TankFish[], t: number) {
  const tank = AQUARIUMS[kind];
  const scale = 0.98;
  const frame = 2;
  ctx.save();
  ctx.translate(foot.x, foot.y);
  // 어항 몸은 종류마다 한 번 구워 붙이고, 물고기만 매 프레임
  const bw = tank.width * scale;
  const bh = (tank.height + 14) * scale;
  drawBaked(ctx, `tank${kind}`, { x: -bw / 2 - 2, y: -bh - 2, w: bw + 4, h: bh + 4 }, (c) => drawAquarium(c, tank, 0, 0, scale, false));
  // 어항 안 (시안의 물 칸): 물고기마다 시안의 자리 둘레를 천천히 돈다
  ctx.translate(-tank.width * scale / 2, -(tank.height + 14) * scale);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.roundRect(frame, frame, tank.width - 2 * frame, tank.height - 2 * frame, tank.radius - frame);
  ctx.clip();
  fish.map((c, n) => ({ c, n, len: tankFishLen(tank, c.size) })).sort((a, b) => b.len - a.len).forEach(({ c, n, len }) => {
    const slot = tank.fish[n % tank.fish.length];
    const p = t * 0.7 + n * 1.9;
    // 몸이 어항 안에 들도록 자리를 안쪽으로 (큰 물고기는 덜 움직인다)
    const lo = len / 2 + 3;
    const hi = tank.width - len / 2 - 3;
    const swing = Math.max(0, Math.min(7, (hi - lo) / 2));
    const x = lo > hi ? tank.width / 2 : Math.min(hi - swing, Math.max(lo + swing, slot[1]));
    const top = len * 0.22 + 4;
    const bottom = tank.height - len * 0.22 - 5;
    const y = top > bottom ? tank.height / 2 : Math.min(bottom, Math.max(top, slot[2]));
    ctx.save();
    ctx.translate(x + Math.sin(p) * swing, y + Math.cos(p * 1.3) * Math.min(3, swing));
    if (Math.cos(p) < 0) ctx.scale(-1, 1);
    drawFish(ctx, c.sp, 0, 0, len, c.v, c.shine);
    ctx.restore();
  });
  ctx.restore();
}
