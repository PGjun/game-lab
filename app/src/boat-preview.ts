import { getLang } from "@party/ui/lang";
import { BLOB_R } from "@party/art";
import { drawBoatBack, drawBoatFront } from "../../games/fish/src/boat";
import type { ShownBoat } from "../../games/fish/src/boatctl";
import { kindOf } from "../../games/fish/src/boats";
import { drawDeco } from "../../games/fish/src/decoart";
import { BENCH_DECO, TENT_DECO, cellAhead, decoBlocks, decoFoot, decoNear, decoRect, type Deco } from "../../games/fish/src/decos";
import { drawFish } from "../../games/fish/src/fishart";
import { drawKid } from "../../games/fish/src/kid";
import { drawGround, drawWaterStructures } from "../../games/fish/src/terrain";
import type { Vec } from "../../games/fish/src/types";
import { PIERS } from "../../games/fish/src/isle/sites";

const teal = "#4f847b";
const darkTeal = "#386761";
const cream = "#fff0d2";
const wood = "#d9aa76";
const coral = "#e4826f";
const navy = "#2f5d8a";

function canvasContext(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  return ctx;
}

function scene(id: string) {
  return canvasContext(document.querySelector<HTMLCanvasElement>(id)!);
}

function fill(ctx: CanvasRenderingContext2D, d: string, color: string) {
  ctx.fillStyle = color;
  ctx.fill(new Path2D(d));
}

function line(ctx: CanvasRenderingContext2D, d: string, color: string, width = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D(d));
}

function round(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function porthole(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, frame: string) {
  oval(ctx, x, y, r, r, frame);
  oval(ctx, x, y, r - 3, r - 3, "#8bc8d9");
  oval(ctx, x - r * 0.24, y - r * 0.28, r * 0.33, r * 0.14, "#c8e7e9");
}

function helmWheel(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rim: string, hub: string) {
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI / 3;
    const dx = Math.cos(angle) * (r + 2);
    const dy = Math.sin(angle) * (r + 2);
    ctx.moveTo(x - dx, y - dy);
    ctx.lineTo(x + dx, y + dy);
  }
  ctx.stroke();
  oval(ctx, x, y, 2.4, 2.4, hub);
}

function kid(ctx: CanvasRenderingContext2D, x: number, feet: number, look: { x: number; y: number }) {
  drawKid(ctx, { x, y: feet - BLOB_R }, 0, 0, {
    look, hair: 2, eye: 0, blush: 0, shape: 0, outfit: -1, hat: -1, step: 0, stride: 0,
  });
}

function seascape(ctx: CanvasRenderingContext2D, docked = false) {
  const x0 = PIERS[PIERS.length - 1].b.x - 5;
  const y0 = PIERS[PIERS.length - 1].b.y + (docked ? -65 : 20);
  const camera = { x0, y0, w: 540, h: 276, ox: -x0, oy: -y0, scale: 1 };
  ctx.save();
  ctx.translate(-x0, -y0);
  drawGround(ctx, camera, 0);
  if (docked) drawWaterStructures(ctx, camera);
  ctx.restore();
}

function existingBoat(ctx: CanvasRenderingContext2D, kind: number) {
  seascape(ctx);
  const boat: ShownBoat = {
    id: 0, kind, owner: 0, x: 281, y: 151, f: 1, helm: -1, riders: [], vx: 0, vy: 0, moving: false,
  };
  const spot = kindOf(boat).spots.at(-1)!;
  drawBoatBack(ctx, boat, 0, kind !== 2);
  if (kind === 2) {
    // 고래호의 창 아래, 구명환이 있던 자리에 갑판으로 열리는 문을 둔다.
    round(ctx, boat.x - 74, boat.y - 59, 22, 31, 4, navy);
    round(ctx, boat.x - 70, boat.y - 54, 14, 9, 3, "#8bc8d9");
    oval(ctx, boat.x - 57, boat.y - 38, 1.6, 1.6, "#efc981");
    // 고래호의 남색 밑단과 금색 줄무늬를 작은 조종대에도 쓴다.
    round(ctx, boat.x - 44, boat.y - 23, 17, 17, 4, navy);
    round(ctx, boat.x - 43, boat.y - 11, 15, 2, 1, "#efc981");
    helmWheel(ctx, boat.x - 36, boat.y - 26, 6.5, "#9d703f", "#efc981");
  }
  kid(ctx, boat.x + spot.x, boat.y + spot.y + BLOB_R, { x: 1, y: 0.35 });
  drawBoatFront(ctx, boat, 0);
}

function exterior(ctx: CanvasRenderingContext2D) {
  seascape(ctx, true);
  kid(ctx, 106, 120, { x: 1, y: 0.35 });
  oval(ctx, 304, 212, 184, 25, "#263f593b");
  line(ctx, "M118 217 Q158 241 295 242 Q429 240 481 207", "#d9f4f6a6", 2);

  // 선체와 갑판. 뱃머리 쪽 갑판은 낚시하거나 장식할 자리를 남긴다.
  fill(ctx, "M114 151 H411 Q459 149 494 140 Q461 204 408 220 H159 Q123 219 114 193 Z", darkTeal);
  fill(ctx, "M114 151 H411 Q459 149 494 140 Q460 195 410 207 H156 Q130 207 117 189 Z", teal);
  fill(ctx, "M114 151 Q117 128 139 119 Q178 107 225 107 H398 Q459 107 494 140 Q463 179 407 184 H146 Q120 183 114 170 Z", cream);
  fill(ctx, "M123 152 Q127 133 145 127 Q181 115 226 115 H397 Q452 115 482 141 Q453 173 404 176 H147 Q126 175 123 165 Z", wood);
  line(ctx, "M135 145 H471 M128 157 H463 M145 168 H440", "#bf8a5c", 1);
  line(ctx, "M126 194 Q139 200 158 200 H408 Q452 192 478 161", "#f2ce89", 3);
  for (const x of [206, 238, 270, 302]) porthole(ctx, x, 191, 5, darkTeal);

  // 난간은 뱃머리 쪽만 둘러 선실 앞 갑판을 비운다.
  line(ctx, "M335 116 V106 M369 115 V104 M404 115 V104 M438 121 V110 M467 133 V122 M335 106 Q442 96 467 122", cream, 3);
  line(ctx, "M376 174 V164 M411 174 V164 M442 166 V156 M468 151 V141 M376 164 Q436 169 468 141", cream, 3);

  // 선실은 정면만 보이도록 그린다.
  round(ctx, 179, 99, 130, 55, 6, cream);
  round(ctx, 198, 115, 23, 39, 5, teal);
  round(ctx, 203, 121, 13, 12, 3, "#a9dce3");
  oval(ctx, 215, 141, 1.6, 1.6, "#efc981");
  porthole(ctx, 250, 132, 9, "#b99b78");
  porthole(ctx, 279, 132, 9, "#b99b78");
  fill(ctx, "M170 99 Q174 79 194 79 H294 Q314 79 318 99 Q319 104 312 104 H176 Q169 104 170 99 Z", teal);
  line(ctx, "M238 79 V48", "#88694f", 3);
  fill(ctx, "M240 47 Q254 43 272 51 Q257 54 240 61 Z", coral);
  // 물결호의 목재 갑판과 청록색 선실에 맞춘 열린 조종대.
  oval(ctx, 338, 147, 11, 3, "#be8a5d");
  round(ctx, 330, 128, 16, 19, 4, teal);
  round(ctx, 327, 124, 22, 6, 3, "#b98252");
  helmWheel(ctx, 338, 120, 8, "#8f5f35", "#efca81");
}

function lighthouseExterior(ctx: CanvasRenderingContext2D) {
  seascape(ctx);
  // 선체만 키우고 캐릭터와 조종석은 다른 배와 같은 배율로 그린다.
  ctx.save();
  ctx.translate(-94, -29);
  ctx.scale(1.21, 1.21);
  oval(ctx, 303, 220, 204, 23, "#263f593b");
  line(ctx, "M105 219 Q154 250 316 246 Q460 242 506 201", "#d9f4f6a6", 2);

  // 긴 선체 위로 선미의 높은 선실과 낮고 긴 관람창이 이어진다.
  fill(ctx, "M104 146 H431 Q476 147 510 133 Q489 195 434 224 H147 Q116 221 109 194 Z", navy);
  fill(ctx, "M105 147 H430 Q478 147 510 133 Q487 176 438 201 H147 Q124 201 111 186 Z", cream);
  fill(ctx, "M104 146 Q109 119 144 114 H414 Q468 113 510 133 Q482 170 430 180 H145 Q116 177 104 163 Z", "#ead9b7");
  fill(ctx, "M114 146 Q122 125 147 122 H413 Q464 121 499 135 Q473 164 427 172 H146 Q123 169 114 160 Z", wood);
  line(ctx, "M120 151 H479 M136 162 H455", "#bf8a5c", 1);
  line(ctx, "M118 194 Q129 209 153 210 H435 Q473 192 495 158", "#e9b76c", 2);
  for (const x of [162, 192, 222, 252, 282, 312, 342, 372]) porthole(ctx, x, 190, 5, navy);

  round(ctx, 143, 77, 89, 77, 7, cream);
  round(ctx, 133, 69, 109, 15, 7, coral);
  round(ctx, 155, 87, 62, 18, 6, navy);
  round(ctx, 160, 90, 24, 12, 3, "#8bc8d9");
  round(ctx, 188, 90, 24, 12, 3, "#8bc8d9");
  line(ctx, "M169 69 V44", "#88694f", 3);
  fill(ctx, "M171 43 Q185 38 202 47 Q186 50 171 57 Z", "#efc981");
  round(ctx, 224, 107, 173, 47, 6, cream);
  round(ctx, 218, 101, 185, 12, 6, coral);
  round(ctx, 237, 121, 107, 19, 6, navy);
  for (const x of [242, 276, 310]) round(ctx, x, 124, 29, 13, 3, "#8bc8d9");
  round(ctx, 359, 119, 24, 35, 5, navy);
  round(ctx, 364, 124, 14, 11, 3, "#8bc8d9");
  oval(ctx, 377, 143, 1.6, 1.6, "#efc981");
  line(ctx, "M416 122 V112 M443 123 V114 M472 129 V120 M416 112 Q449 111 472 120", cream, 2.5);
  ctx.restore();
  kid(ctx, 414, 162, { x: 1, y: 0.35 });
  // 등대호의 남색 선체와 산호색 지붕을 낮고 넓은 조종대에 반복한다.
  round(ctx, 450, 127, 23, 21, 5, navy);
  round(ctx, 446, 124, 31, 10, 4, cream);
  round(ctx, 451, 126, 20, 4, 2, coral);
  helmWheel(ctx, 457, 122, 8, "#7f533c", "#efca81");
  line(ctx, "M432 178 V166 M461 168 V156 M487 154 V142 M432 166 Q463 161 487 142", cream, 3);
}

function plant(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  fill(ctx, "M-11 -12 H11 L8 0 Q0 4 -8 0 Z", "#c4896c");
  fill(ctx, "M0 -11 Q-18 -13 -15 -27 Q-5 -28 0 -16 Q-5 -35 5 -37 Q13 -29 4 -16 Q11 -28 18 -23 Q18 -15 4 -11 Z", "#779666");
  round(ctx, -12, -14, 24, 5, 2, "#dba082");
  ctx.restore();
}

type Aquarium = {
  name: string;
  width: number;
  height: number;
  radius: number;
  scene: "pond" | "river" | "reef";
  fish: Array<[species: number, x: number, y: number, length: number]>;
};

const aquariums: Aquarium[] = [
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

function drawAquarium(ctx: CanvasRenderingContext2D, tank: Aquarium, x: number, bottom: number, scale = 1, stocked = true) {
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

function roomShell(ctx: CanvasRenderingContext2D, trim: string) {
  ctx.fillStyle = "#e9ded0";
  ctx.fillRect(0, 0, 540, 276);
  fill(ctx, "M77 40 H462 Q490 40 498 69 L510 209 Q512 234 490 249 H48 Q28 249 31 223 L47 68 Q51 40 77 40 Z", "#ae8262");
  fill(ctx, "M76 44 H462 Q483 44 490 65 L502 209 Q505 228 485 238 H51 Q34 238 39 216 L54 69 Q57 44 76 44 Z", "#efd0a4");
  line(ctx, "M52 136 H494 M48 159 H497 M45 182 H499 M42 205 H501 M42 226 H497", "#dab185", 1.5);
  line(ctx, "M115 136 V159 M339 136 V159 M84 159 V182 M461 159 V182 M183 182 V205 M352 182 V205 M119 205 V226 M391 205 V226", "#dab185", 1.5);
  fill(ctx, "M77 28 H462 Q488 28 492 53 L496 118 L467 120 L460 52 H79 L73 120 L47 127 L49 53 Q52 28 77 28 Z", trim);
  round(ctx, 70, 32, 402, 90, 9, cream);
  round(ctx, 73, 103, 396, 20, 4, "#dcb38a");
  round(ctx, 72, 28, 397, 8, 4, trim);
}

function roomEntry(ctx: CanvasRenderingContext2D, trim: string) {
  // 앞 벽을 잘라 본 시점. 계단이 갑판으로 이어지는 출입구다.
  fill(ctx, "M49 238 H96 V246 H49 Z M157 238 H487 V246 H157 Z", trim);
  round(ctx, 100, 232, 53, 24, 4, "#bd8e67");
  line(ctx, "M105 239 H148 M105 247 H148", "#e3bc91", 2);
}

function interior(ctx: CanvasRenderingContext2D, tank: Aquarium) {
  roomShell(ctx, teal);
  porthole(ctx, 115, 68, 16, "#b99b78");
  porthole(ctx, 360, 68, 16, "#b99b78");
  porthole(ctx, 406, 68, 16, "#b99b78");

  // 넓은 통로를 가운데 두고 가구는 뒤쪽 벽을 따라 배치한다.
  round(ctx, 345, 151, 129, 52, 13, "#c2b984");
  round(ctx, 349, 154, 121, 45, 11, "#d7d3a0");
  round(ctx, 358, 108, 93, 58, 11, "#527e70");
  round(ctx, 365, 112, 79, 29, 8, "#78a193");
  round(ctx, 366, 138, 38, 18, 5, "#98b7a2");
  round(ctx, 406, 138, 37, 18, 5, "#98b7a2");
  round(ctx, 370, 122, 16, 15, 4, "#edaf8b");
  round(ctx, 422, 122, 16, 15, 4, "#f1d5a1");
  plant(ctx, 465, 137);
  plant(ctx, 95, 144);
  drawAquarium(ctx, tank, 231, 157, 0.93);
  kid(ctx, 228, 204, { x: 0.15, y: -1 });

  roomEntry(ctx, teal);
}

function whaleInterior(ctx: CanvasRenderingContext2D, tank: Aquarium) {
  ctx.fillStyle = "#e9ded0";
  ctx.fillRect(0, 0, 540, 276);
  // 캐릭터 크기는 큰 선실과 같고, 방 자체는 절반쯤 좁다.
  fill(ctx, "M158 77 Q158 57 183 57 H357 Q382 57 382 77 L390 191 Q391 210 369 216 H171 Q149 210 150 191 Z", navy);
  fill(ctx, "M166 91 H374 L382 188 Q382 204 365 207 H175 Q157 204 158 188 Z", "#efd0a4");
  line(ctx, "M163 142 H377 M161 162 H379 M159 182 H381 M170 201 H372 M204 162 V182 M342 182 V201", "#dab185", 1.5);
  round(ctx, 164, 64, 212, 64, 8, cream);
  round(ctx, 164, 115, 212, 13, 3, "#dcb38a");
  porthole(ctx, 311, 88, 13, "#d5ad66");
  porthole(ctx, 349, 88, 13, "#d5ad66");
  round(ctx, 309, 117, 54, 31, 6, navy);
  round(ctx, 313, 120, 46, 16, 4, "#83a9c4");
  drawAquarium(ctx, tank, 230, 147, 0.7);
  kid(ctx, 247, 189, { x: -0.6, y: -0.7 });
  round(ctx, 254, 203, 39, 16, 3, "#bd8e67");
  line(ctx, "M259 211 H288", "#e3bc91", 2);
}

function lighthouseInterior(ctx: CanvasRenderingContext2D, tank: Aquarium) {
  ctx.save();
  ctx.translate(-22, -13);
  ctx.scale(1.08, 1.1);
  roomShell(ctx, navy);
  round(ctx, 106, 53, 162, 36, 8, navy);
  for (const x of [112, 163, 214]) round(ctx, x, 58, 47, 26, 4, "#8bc8d9");
  line(ctx, "M118 64 H143 M170 64 H194 M222 64 H246", "#c8e7e9", 2);
  round(ctx, 103, 111, 169, 45, 10, "#a66d61");
  round(ctx, 110, 114, 154, 24, 7, "#e3a08c");
  round(ctx, 113, 133, 73, 15, 5, "#efd0a4");
  round(ctx, 189, 133, 73, 15, 5, "#efd0a4");
  drawAquarium(ctx, tank, 367, 149);
  plant(ctx, 468, 147);
  round(ctx, 296, 147, 143, 43, 11, "#d5a17f");
  round(ctx, 301, 152, 133, 33, 8, "#e4b795");
  roomEntry(ctx, navy);
  ctx.restore();
  kid(ctx, 370, 186, { x: 0.3, y: -0.7 });
}

const hullColors = {
  teal: { label: "청록", side: teal, bottom: darkTeal },
  blue: { label: "남색", side: navy, bottom: "#21466a" },
  red: { label: "산호", side: "#c96e61", bottom: "#9c544d" },
  sky: { label: "하늘", side: "#79a9c4", bottom: "#4f7d9b" },
  mint: { label: "민트", side: "#9dc3a5", bottom: "#618c77" },
  green: { label: "올리브", side: "#8e9964", bottom: "#657346" },
  yellow: { label: "겨자", side: "#d8ad59", bottom: "#a5793d" },
  orange: { label: "벽돌", side: "#bd805f", bottom: "#93583f" },
  pink: { label: "장미", side: "#cd92a2", bottom: "#a4667a" },
  purple: { label: "라벤더", side: "#a495bf", bottom: "#77678e" },
  sand: { label: "모래", side: "#dac3a2", bottom: "#a99070" },
  charcoal: { label: "먹색", side: "#67727a", bottom: "#484f57" },
};
type BoatColor = typeof hullColors.teal;

function drawCustomDeck(ctx: CanvasRenderingContext2D, deck: string, finish: string) {
  const dark = finish === "dark";
  fill(ctx, deck, dark ? "#a77a58" : wood);
  ctx.save();
  ctx.clip(new Path2D(deck));
  if (finish === "striped") {
    for (const y of [98, 114, 130, 146, 162]) round(ctx, 100, y, 355, 7, 0, "#ebc38d");
  }
  line(ctx, "M100 107 H455 M100 123 H455 M100 139 H455 M100 155 H455 M100 168 H455", dark ? "#8b6248" : "#b8845b", 1);
  ctx.restore();
}

type HullDesign = {
  name?: { ko: string; ja: string };
  number: number;
  bottom: string;
  side: string;
  rim: string;
  deck: string;
  stripe: string;
  waterY: number;
  portholes?: Array<[x: number, y: number]>;
  windows?: Array<[x: number, y: number]>;
};

const hullDesigns: HullDesign[] = [
  {
    // 둥근 선미에서 뱃머리까지 완만하게 올라가는 유람선.
    number: 1,
    bottom: "M109 139 H422 Q414 210 336 210 H184 Q109 210 109 139Z",
    side: "M109 139 L432 126 Q418 198 333 201 H183 Q111 200 109 154Z",
    rim: "M109 140 Q109 103 159 102 H336 Q394 102 424 114 Q436 119 430 134 Q407 171 306 172 H166 Q109 172 109 140Z",
    deck: "M118 140 Q118 109 159 109 H336 Q390 109 421 129 Q397 162 306 164 H166 Q118 164 118 140Z",
    stripe: "M119 173 Q137 192 187 192 H317 Q387 192 414 160",
    waterY: 210,
    portholes: [[165, 182], [189, 182], [213, 182]],
  },
  {
    // 선수가 도톰하게 솟은 예인선.
    number: 2,
    bottom: "M113 148 H423 Q412 216 349 216 H174 Q122 216 113 148Z",
    side: "M106 140 L434 129 Q421 198 351 205 H170 Q115 205 106 140Z",
    rim: "M106 140 Q106 101 145 101 H321 C352 101 361 93 386 93 Q435 94 434 129 Q433 152 386 161 Q341 173 307 173 H151 Q106 173 106 140Z",
    deck: "M116 140 Q116 109 145 109 H321 C355 109 366 101 386 101 Q424 102 424 129 Q424 144 383 153 Q341 164 307 164 H151 Q116 164 116 140Z",
    stripe: "M121 171 Q135 184 167 184 H314 Q381 184 421 151",
    waterY: 216,
    portholes: [[357, 190], [378, 184]],
  },
  {
    // 평평한 선미와 짧게 꺾이는 선수의 작업선.
    number: 3,
    bottom: "M112 152 H418 L400 195 Q386 213 351 213 H149 Q120 213 115 194Z",
    side: "M103 143 L441 127 L411 176 Q390 202 349 202 H145 Q117 202 111 180Z",
    rim: "M103 140 Q103 114 117 109 L140 101 H363 Q378 101 391 103 L435 118 Q445 122 439 131 L396 161 Q379 173 339 173 H137 Q124 173 117 164 L106 151 Q103 147 103 140Z",
    deck: "M113 141 Q113 120 122 116 L143 109 H363 L426 130 L391 154 Q375 165 339 165 H139 Q130 165 126 160Z",
    stripe: "M118 177 Q125 195 149 195 H345 Q387 195 408 170",
    waterY: 213,
    windows: [[151, 184], [181, 184], [211, 184]],
  },
  {
    // 활처럼 휜 뱃전과 긴 용골.
    number: 4,
    bottom: "M117 139 L439 114 Q422 208 315 208 H218 Q133 208 112 139Z",
    side: "M106 132 L452 105 Q420 199 313 199 H220 Q127 199 106 132Z",
    rim: "M106 132 Q128 98 176 100 L326 104 Q400 104 447 95 Q456 94 451 109 Q418 172 294 175 Q130 175 106 132Z",
    deck: "M119 133 Q140 106 176 108 L326 112 Q394 112 436 109 Q401 164 294 167 Q154 167 119 133Z",
    stripe: "M123 158 Q160 191 229 191 H303 Q404 191 437 130",
    waterY: 208,
  },
  {
    // 넓고 반듯한 선미와 살짝 들린 뱃머리의 소형 어선.
    number: 6,
    bottom: "M119 151 H422 Q399 211 340 211 H153 Q122 211 119 184Z",
    side: "M115 143 L433 125 Q411 200 336 200 H150 Q115 200 115 176Z",
    rim: "M115 143 Q115 104 137 104 H299 Q345 104 373 99 Q403 94 425 111 Q438 122 430 133 Q397 174 324 174 H142 Q115 174 115 158Z",
    deck: "M124 143 Q124 112 138 112 H299 Q345 112 375 107 Q402 102 423 126 Q393 165 324 165 H143 Q124 165 124 156Z",
    stripe: "M121 178 Q129 185 151 185 H328 Q386 185 414 150",
    waterY: 211,
  },
  {
    // 낮고 긴 옆면에서 선수로 부드럽게 좁아지는 모터보트.
    number: 7,
    bottom: "M109 149 H431 Q388 201 309 201 H164 Q125 201 109 149Z",
    side: "M102 141 L448 133 Q397 193 308 193 H161 Q117 193 102 141Z",
    rim: "M102 141 Q102 104 152 104 H310 Q390 104 439 124 Q453 128 443 139 Q398 169 307 169 H162 Q102 169 102 141Z",
    deck: "M112 141 Q112 111 152 111 H310 Q383 111 432 135 Q389 162 307 162 H162 Q112 162 112 141Z",
    stripe: "M125 170 Q144 185 181 185 H295 Q362 185 402 162",
    waterY: 201,
    windows: [[225, 177], [255, 177], [285, 177]],
  },
  {
    number: 8, name: { ko: "고래", ja: "クジラ" },
    bottom: "M113 146 H430 Q416 220 303 220 H240 Q156 220 113 146Z",
    side: "M105 128 Q145 139 174 139 L432 121 Q447 151 416 180 Q381 213 283 213 Q142 213 105 128Z",
    rim: "M105 128 Q108 100 174 100 H349 Q430 100 433 123 Q436 138 419 148 Q362 172 268 172 Q118 172 105 128Z",
    deck: "M116 128 Q121 108 174 108 H348 Q417 108 423 124 Q419 150 340 159 Q295 165 234 162 Q126 160 116 128Z",
    stripe: "M327 201 Q374 197 393 183 Q397 180 396 177",
    waterY: 220,
  },
  {
    number: 9, name: { ko: "외륜선", ja: "外輪船" },
    bottom: "M107 147 H427 Q410 212 352 212 H154 Q118 212 107 147Z",
    side: "M103 140 L439 130 Q420 203 351 203 H149 Q108 203 103 140Z",
    rim: "M103 140 Q103 103 136 103 H363 Q423 103 439 130 Q428 161 361 169 H134 Q103 169 103 140Z",
    deck: "M113 140 Q113 111 137 111 H362 Q410 111 427 134 Q402 158 359 161 H135 Q113 161 113 140Z",
    stripe: "M119 181 Q128 191 151 191 H348 Q397 191 419 159",
    waterY: 212,
    portholes: [[304, 180], [327, 180], [350, 179]],
  },
  {
    number: 10, name: { ko: "백조", ja: "白鳥" },
    bottom: "M116 142 H425 Q410 212 320 212 H230 Q148 212 116 142Z",
    side: "M103 125 Q148 139 240 139 L433 128 Q420 203 314 203 H228 Q137 203 103 125Z",
    rim: "M100 120 Q127 108 174 103 Q257 95 367 103 Q400 105 414 107 L433 128 Q419 176 278 176 Q144 176 100 120Z",
    deck: "M120 130 Q236 102 364 111 Q397 113 414 125 Q391 164 278 166 Q170 168 120 130Z",
    stripe: "M163 177 Q196 192 251 192 H309 Q372 192 399 166",
    waterY: 212,
  },
  {
    number: 11, name: { ko: "바다거북", ja: "ウミガメ" },
    bottom: "M109 149 Q128 218 266 218 Q379 218 407 150Z",
    side: "M103 143 Q105 202 252 207 Q383 209 410 146 L382 128 H139Z",
    rim: "M103 143 C103 69 410 76 410 146 C410 193 103 193 103 143Z",
    deck: "M114 143 C114 80 399 87 399 146 C399 181 114 181 114 143Z",
    stripe: "M184 175 L197 191 L228 196 L249 178 M228 196 L230 205 M249 178 L269 196 L302 193 L317 175 M269 196 L269 206",
    waterY: 218,
  },
  {
    number: 12, name: { ko: "별밤", ja: "星月夜" },
    bottom: "M114 138 Q149 223 264 223 Q394 223 439 121Z",
    side: "M98 111 Q260 153 427 111 Q407 215 264 215 Q133 215 98 111Z",
    rim: "M97 108 C151 114 194 95 265 95 Q393 100 421 99 Q431 102 427 112 C402 194 148 209 96 113 Q93 107 97 108Z",
    deck: "M114 124 Q142 114 210 106 Q241 102 278 103 Q382 107 421 114 C383 181 172 189 114 124Z",
    stripe: "M153 177 Q199 209 283 205 Q361 201 407 158",
    waterY: 223,
  },
  {
    number: 13, name: { ko: "해돋이", ja: "朝日" },
    bottom: "M113 145 H429 Q395 218 320 218 H202 Q135 218 113 145Z",
    side: "M105 137 H438 Q407 207 325 207 H194 Q117 207 105 137Z",
    rim: "M105 137 Q129 93 211 99 H369 Q411 100 438 137 Q415 171 331 171 H182 Q121 171 105 137Z",
    deck: "M118 137 Q147 102 212 107 H369 Q403 107 425 137 Q400 163 330 163 H182 Q137 163 118 137Z",
    stripe: "M140 181 Q164 198 208 198 H320 Q380 198 410 166",
    waterY: 218,
  },
  {
    number: 14, name: { ko: "노을", ja: "夕焼け" },
    bottom: "M111 144 H431 Q381 220 316 220 H212 Q138 220 111 144Z",
    side: "M101 126 L440 118 Q402 208 305 208 H202 Q130 208 101 126Z",
    rim: "M101 126 Q122 88 168 99 H342 Q399 99 440 118 Q420 155 334 171 H161 Q120 166 101 126Z",
    deck: "M113 128 Q131 99 167 107 H341 L425 126 Q402 150 333 162 H162 Q130 158 113 128Z",
    stripe: "M124 160 Q162 197 225 197 H317 Q380 191 418 153",
    waterY: 220,
  },
  {
    number: 15, name: { ko: "제비", ja: "ツバメ" },
    bottom: "M122 156 H418 Q382 202 295 202 H186 Q150 202 122 156Z",
    side: "M95 120 L451 135 Q410 184 307 193 H169 L96 159 L129 156Z",
    rim: "M95 120 Q199 94 329 104 L451 135 Q411 164 298 169 L166 165 L96 159 L134 148Z",
    deck: "M123 126 Q213 103 327 111 L431 137 Q390 157 297 161 L144 155 L153 148Z",
    stripe: "M146 171 Q205 190 294 186 Q370 182 414 158",
    waterY: 202,
  },
  {
    number: 16, name: { ko: "새잎", ja: "若葉" },
    bottom: "M121 145 Q138 215 251 215 Q397 215 429 134Z",
    side: "M104 128 Q245 152 444 111 Q410 206 270 206 Q136 206 104 128Z",
    rim: "M104 128 Q165 89 261 100 Q388 112 444 111 Q401 178 259 176 Q156 176 104 128Z",
    deck: "M120 131 Q184 99 260 108 Q359 118 424 122 Q374 169 260 168 Q173 168 120 131Z",
    stripe: "M147 165 Q279 233 408 151",
    waterY: 215,
  },
  {
    number: 17, name: { ko: "가오리연", ja: "凧" },
    bottom: "M119 150 H410 L366 201 L316 214 H182 L143 195Z",
    side: "M103 143 L438 137 L396 184 L335 204 H174 L129 185Z",
    rim: "M103 143 L169 99 H344 L438 137 L348 172 H163Z",
    deck: "M122 141 L170 107 H343 L414 138 L346 164 H165Z",
    stripe: "M135 179 L175 200 H333 L391 181",
    waterY: 214,
  },
  {
    number: 18, name: { ko: "파도", ja: "波しぶき" },
    bottom: "M114 147 H432 Q382 217 283 217 H211 Q146 217 114 147Z",
    side: "M106 135 L446 116 Q405 208 286 208 H212 Q128 208 106 135Z",
    rim: "M106 135 Q111 92 183 101 H312 Q423 106 446 116 Q411 156 333 166 Q266 178 162 167 Q115 164 106 135Z",
    deck: "M116 136 Q127 103 183 109 H314 Q398 114 425 125 Q378 161 278 163 Q119 168 116 136Z",
    stripe: "M144 174 Q177 198 228 198 H300 Q369 195 400 164",
    waterY: 217,
  },
  {
    number: 19, name: { ko: "줄무늬", ja: "しま模様" },
    bottom: "M114 143 H429 Q406 211 351 211 H172 Q122 211 114 143Z",
    side: "M108 139 L435 130 Q412 201 346 201 H162 Q114 201 108 139Z",
    rim: "M108 139 Q108 99 165 99 H324 Q408 99 435 130 Q415 167 340 173 H157 Q111 173 108 139Z",
    deck: "M118 139 Q119 107 165 107 H324 Q401 107 423 132 Q399 160 340 165 H157 Q123 165 118 139Z",
    stripe: "M123 166 Q142 191 184 191 H332 Q395 191 417 155",
    waterY: 211,
  },
];

function drawHullDetails(ctx: CanvasRenderingContext2D, hull: HullDesign, color: BoatColor) {
  switch (hull.number) {
    case 8:
      fill(ctx, "M245 183 Q230 210 195 213 Q191 199 211 183Z", color.bottom);
      oval(ctx, 368, 174, 5, 5, "#304451");
      oval(ctx, 369, 172, 1.5, 1.5, cream);
      oval(ctx, 353, 181, 7, 3, "#ec9a87");
      break;
    case 9:
      ctx.save();
      ctx.translate(206, 190);
      ctx.scale(0.85, 0.85);
      oval(ctx, 0, 0, 32, 32, "#954e3e");
      oval(ctx, 0, 0, 25, 25, color.bottom);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        round(ctx, -2.5, -29, 5, 30, 2, coral);
        round(ctx, -6, -32, 12, 5, 2, "#f8b584");
      }
      oval(ctx, 0, 0, 10, 10, coral);
      oval(ctx, 0, 0, 5, 5, "#ffe0a3");
      fill(ctx, "M-38 -5 A38 35 0 0 1 38 -5 H32 A32 28 0 0 0 -32 -5Z", cream);
      ctx.restore();
      break;
    case 10:
      fill(ctx, "M366 160 C428 135 388 79 426 79 Q449 79 446 98 Q442 109 427 106 C420 118 446 147 388 166Z", cream);
      fill(ctx, "M443 94 Q458 95 461 102 Q454 106 442 103Z", "#ef9b52");
      oval(ctx, 432, 93, 3, 3, "#483d39");
      fill(ctx, "M258 175 Q223 202 161 174 L189 176 Q161 169 145 153 Q178 162 207 163 Q244 163 258 175Z", cream);
      break;
    case 11:
      fill(ctx, "M172 180 Q158 171 141 181 Q119 191 111 207 Q141 210 172 180Z M316 181 Q346 159 378 184 Q396 197 401 216 Q353 215 316 181Z", "#80b582");
      fill(ctx, "M389 159 Q409 145 406 124 C401 88 464 93 466 127 Q468 149 436 151 Q418 151 402 174 Q395 184 380 183 L383 166Z", "#91c58e");
      oval(ctx, 441, 120, 5, 6, "#334c44");
      oval(ctx, 442, 118, 1.7, 1.7, cream);
      oval(ctx, 428, 133, 7, 3, "#f2b29b");
      line(ctx, "M449 135 Q456 139 464 134", "#497755", 2);
      break;
    case 12:
      fill(ctx, "M448 82 C399 88 405 157 449 151 Q465 149 470 135 C432 146 420 100 448 82Z", "#ffda86");
      fill(ctx, "M452 99 L455 108 L463 111 L455 114 L452 123 L449 114 L441 111 L449 108Z", "#ffda86");
      for (const [x, y, r] of [[163, 172, 5], [198, 183, 9], [238, 191, 5], [285, 191, 9], [334, 183, 5], [371, 169, 9]]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(r, r);
        fill(ctx, "M0 -1 L.32 -.29 L1 0 L.32 .29 L0 1 L-.32 .29 L-1 0 L-.32 -.29Z", "#ffda86");
        ctx.restore();
      }
      break;
    case 13:
      fill(ctx, "M210 195 A37 30 0 0 1 284 195Z", "#ffad55");
      line(ctx, "M181 191 H212 M283 191 H315 M201 182 H217 M279 182 H298", cream, 3);
      break;
    case 14:
      for (let i = 0; i < 6; i++) {
        fill(ctx, `M${182 + i * 23} 176 h22 l-11 16Z`, i % 2 ? "#ffbd75" : coral);
      }
      fill(ctx, "M353 166 Q393 145 402 95 L419 149 L401 141 Q382 164 353 166Z", coral);
      break;
    case 15:
      fill(ctx, "M223 179 Q153 176 83 125 L109 151 L85 148 Q129 186 223 179Z", "#344c74");
      fill(ctx, "M107 153 L134 164 L120 162Z M291 179 L391 158 L336 177Z", cream);
      fill(ctx, "M378 164 L416 151 L397 163Z", coral);
      break;
    case 16:
      fill(ctx, "M104 133 Q91 108 75 116 Q81 135 104 133 Q88 103 112 92 Q123 107 104 133Z", "#90bd72");
      line(ctx, "M102 125 Q113 146 143 162", "#82ad62", 5);
      for (const x of [179, 221, 263, 305]) {
        const y = 198 - ((x - 265) / 24) ** 2;
        fill(ctx, `M${x} ${y} q6 -16 30 -17 q-4 14 -30 17Z`, "#c6df8a");
      }
      break;
    case 17:
      for (let i = 0; i < 4; i++) {
        const x = 184 + 43 * i;
        fill(ctx, `M${x} 185 l16 -11 16 11 -16 12Z`, "#ffc864");
        fill(ctx, `M${x} 185 l16 -11 v11 h16 l-16 12 v-12Z`, "#db6772");
      }
      line(ctx, "M128 157 Q94 181 77 149", "#965d46", 2);
      fill(ctx, "M85 154 L101 176 L108 157 L85 170Z", coral);
      break;
    case 18:
      fill(ctx, "M131 162 Q172 204 231 184 C267 168 290 208 346 174 Q387 158 407 122 Q431 86 462 118 Q437 107 437 135 Q407 177 371 181 Q323 213 276 199 T205 201 Q150 201 131 162Z", "#75cdd3");
      fill(ctx, "M381 161 Q402 143 406 119 C414 90 454 89 463 122 Q448 107 442 120 Q425 109 423 130Z", "#ebfff7");
      break;
    case 19:
      for (const x of [163, 345]) {
        oval(ctx, x, 178, 17, 17, cream);
        line(ctx, `M${x} 164 v28 M${x - 14} 178 h28`, coral, 6);
        oval(ctx, x, 178, 9, 9, color.bottom);
      }
      break;
  }
}


type ShipSize = "medium" | "large";

type CabinDesign = {
  number: number;
  wall: string;
  roof: string;
  doorX?: number;
  helmPostX?: number;
  rightEdge: number;
  windows: Array<[x: number, y: number, width: number, height: number]>;
  portholes?: Array<[x: number, y: number, radius: number]>;
};

const cabinDesigns: CabinDesign[] = [
  {
    number: 1, wall: "M160 109 Q160 95 179 95 H250 Q276 95 285 130 L290 146 Q292 154 282 154 H170 Q160 154 160 144Z",
    roof: "M153 101 L158 95 Q160 93 166 93 H264 L288 98 Q292 99 288 102 L278 105 H156 Q150 105 153 101Z",
    doorX: 174, rightEdge: 290,
    windows: [[215, 114, 27, 23], [246, 114, 26, 23]],
  },
  {
    number: 2, wall: "M165 145 L169 112 H244 Q263 110 296 145 Q303 154 290 154 H175 Q165 154 165 145Z",
    roof: "M165 110 Q165 108 172 108 H234 Q248 108 262 112 Q264 114 258 114 H174 Q168 114 165 110Z",
    doorX: 175, rightEdge: 298,
    windows: [],
  },
  {
    number: 3, wall: "M171 100 H269 V143 Q269 154 258 154 H182 Q171 154 171 143Z",
    roof: "M157 101 Q170 76 220 73 Q270 76 283 101 Q285 107 277 107 H163 Q155 107 157 101Z",
    doorX: 184, rightEdge: 269,
    windows: [], portholes: [[240, 125, 13]],
  },
  {
    number: 4, wall: "M153 96 H227 V115 H262 Q283 115 289 146 Q291 154 281 154 H164 Q153 154 153 144Z",
    roof: "M146 95 L151 90 Q153 89 157 89 H224 L240 92 Q244 93 240 96 L233 99 H148 Q142 99 146 95Z M222 111 H265 Q282 111 287 122 H222Z",
    doorX: 165, rightEdge: 289,
    windows: [[229, 127, 43, 16]], portholes: [[209, 119, 10]],
  },
  {
    number: 5, wall: "M141 97 Q141 88 155 88 H254 Q277 88 284 143 Q286 154 274 154 H154 Q141 154 141 141Z",
    roof: "M132 92 L138 85 Q140 84 144 84 H266 L290 89 Q295 90 291 93 L280 97 H136 Q129 97 132 92Z",
    doorX: 156, rightEdge: 284,
    windows: [], portholes: [[202, 124, 11], [231, 124, 11]],
  },
  {
    number: 6, wall: "M140 105 H244 Q270 105 302 143 Q311 154 293 154 H150 Q140 154 140 144Z",
    roof: "M132 103 L141 97 H246 L280 101 Q284 102 280 105 L272 108 H134 Q128 108 132 103Z",
    doorX: 155, rightEdge: 305,
    windows: [],
  },
  {
    number: 7, wall: "M147 95 Q147 87 161 87 H265 Q279 87 279 102 V142 Q279 154 267 154 H158 Q147 154 147 143Z",
    roof: "M133 97 C140 76 162 66 213 66 C264 66 286 76 293 97 Q295 103 287 103 H139 Q131 103 133 97Z",
    doorX: 161, rightEdge: 279,
    windows: [[193, 109, 77, 36]],
  },
  {
    number: 8, wall: "M160 90 H252 V154 H168 Q160 154 160 146Z",
    roof: "M152 88 Q152 82 160 82 H327 L345 86 Q350 91 342 91 H156 Q152 91 152 88Z",
    doorX: 172, helmPostX: 330.5, rightEdge: 344,
    windows: [[208, 114, 33, 23]],
  },
  {
    number: 9, wall: "M175 104 H264 Q271 104 271 112 V148 Q271 154 264 154 H180 Q174 154 174 148Z",
    roof: "M166 104 Q166 98 174 98 H267 Q276 98 280 105 Q281 108 275 108 H170 Q166 108 166 104Z",
    doorX: 184, rightEdge: 271,
    windows: [[220, 116, 41, 24]],
  },
  {
    number: 10, wall: "M150 150 L162 100 H288 L281 139 Q280 154 269 154 H155 Q150 154 150 150Z",
    roof: "M153 101 L167 94 H295 Q300 94 296 99 L289 104 H156 Q150 104 153 101Z",
    doorX: 166, rightEdge: 285,
    windows: [[201, 112, 36, 25], [241, 112, 34, 25]],
  },
  {
    number: 11, wall: "M165 145 V101 H241 Q260 101 267 129 L271 145 Q273 154 260 154 H175 Q165 154 165 145Z",
    roof: "M157 98 Q168 92 194 92 H233 Q250 92 261 100 Q264 104 257 104 H161 Q153 104 157 98Z",
    doorX: 178, rightEdge: 271,
    windows: [], portholes: [[235, 129, 19]],
  },
  {
    number: 12, wall: "M142 146 L150 108 H276 Q282 108 284 116 L294 146 Q296 154 287 154 H149 Q141 154 142 146Z",
    roof: "M141 105 L161 99 H260 L289 105 Q294 110 284 110 H144 Q137 110 141 105Z",
    doorX: 155, rightEdge: 294,
    windows: [], portholes: [[205, 131, 12], [236, 131, 12], [267, 131, 12]],
  },
  {
    number: 13, wall: "M161 102 H279 V143 Q279 154 266 154 H174 Q161 154 161 143Z",
    roof: "M151 103 Q159 67 220 67 Q281 67 289 103 Q291 107 285 107 H155 Q149 107 151 103Z",
    doorX: 207, rightEdge: 279, windows: [],
  },
  {
    number: 14, wall: "M150 118 Q151 105 172 105 H265 Q287 105 288 123 L283 148 Q282 154 274 154 H164 Q156 154 155 148Z",
    roof: "M139 116 Q145 98 173 86 Q212 71 255 84 Q289 95 299 116 Q300 121 290 120 Q216 107 148 120 Q137 122 139 116Z",
    rightEdge: 288, windows: [],
  },
  {
    number: 15, wall: "M161 100 H260 Q283 103 283 146 Q283 154 271 154 H175 Q162 154 161 142Z",
    roof: "M145 79 Q168 99 210 95 Q271 88 293 111 Q241 104 194 113 Q158 119 145 79Z",
    doorX: 239, rightEdge: 283, windows: [],
  },
  {
    number: 16, wall: "M146 96 H288 V154 H146Z",
    roof: "M133 97 L144 89 H290 L301 97 Q304 101 296 101 H138 Q131 101 133 97Z",
    doorX: 204, rightEdge: 288, windows: [],
  },
  {
    number: 17, wall: "M158 133 Q158 103 188 101 H252 Q274 101 282 131 Q287 154 264 154 H179 Q158 154 158 133Z",
    roof: "M150 119 Q157 92 203 91 Q198 76 183 69 Q212 65 229 91 Q276 93 288 118 Q262 105 231 109 Q181 103 150 119Z",
    doorX: 213, rightEdge: 284,
    windows: [], portholes: [[187, 130, 16], [259, 129, 11]],
  },
  {
    number: 18, wall: "M151 104 H282 V144 Q282 154 270 154 H166 Q151 154 151 142Z",
    roof: "M141 101 Q212 92 292 101 L285 108 H147Z",
    doorX: 247, rightEdge: 282, windows: [[160, 115, 77, 28]],
  },
  {
    number: 19, wall: "M159 103 H279 L285 154 H153Z",
    roof: "M137 89 Q216 112 301 89 Q289 120 219 110 Q151 120 137 89Z",
    rightEdge: 285, windows: [],
  },
  {
    number: 20, wall: "M151 113 L233 105 Q257 104 295 147 Q300 154 285 154 H166Z",
    roof: "M119 93 L215 99 L251 97 L274 109 L173 113 L144 110 L166 106Z",
    doorX: 173, rightEdge: 295, windows: [],
  },
  {
    number: 21, wall: "M166 143 Q166 90 219 88 Q267 87 279 145 Q280 154 265 154 H179 Q165 154 166 143Z",
    roof: "M150 120 Q167 81 221 83 Q259 73 288 112 Q246 114 221 97 Q195 119 150 120Z",
    doorX: 207, rightEdge: 279, windows: [],
  },
  {
    number: 22, wall: "M147 117 L181 92 H259 L289 118 L275 154 H161Z",
    roof: "M138 120 L184 83 H249 L299 120 L260 110 L217 91 L178 110Z",
    rightEdge: 289, windows: [],
  },
  {
    number: 23, wall: "M150 125 Q165 97 206 97 H258 L292 142 Q296 154 284 154 H164 Q150 154 150 125Z",
    roof: "M137 121 C158 75 195 118 228 87 Q257 62 291 103 Q267 91 251 108 Q215 128 187 114 Q162 108 137 121Z",
    doorX: 236, rightEdge: 292, windows: [], portholes: [[183, 133, 12], [214, 135, 10]],
  },
  {
    number: 24, wall: "M152 101 H276 V154 H152Z",
    roof: "M142 105 L164 90 H261 L286 105Z",
    doorX: 166, rightEdge: 276, windows: [[204, 121, 59, 23]],
  },
];


function drawPatternedSail(ctx: CanvasRenderingContext2D, sail: string, color: BoatColor) {
  switch (sail) {
    case "sun":
      line(ctx, "M-9 12 H84", "#946443", 4);
      fill(ctx, "M-4 13 H79 Q66 45 82 81 Q41 94 -4 82 Q10 50 -4 13Z", cream);
      oval(ctx, 40, 49, 17, 19, "#f29958");
      fill(ctx, "M2 57 Q22 50 41 58 T75 57 L77 66 Q56 73 39 66 T0 66Z", "#6bb9bf");
      fill(ctx, "M-1 72 Q16 65 39 72 T79 71 L82 81 Q41 94 -4 82Z", color.side);
      break;
    case "fan":
      fill(ctx, "M3 9 Q32 6 61 25 L79 48 L86 73 L72 91 L3 79Z", "#de7660");
      fill(ctx, "M4 10 Q30 6 61 25 L4 28Z M4 45 L79 48 L86 73 L4 62Z", "#f5a66f");
      line(ctx, "M1 9 L31 9 L61 25 L2 28 M2 45 L79 48 M2 62 L86 73 M2 79 L72 91", "#994f43", 2.5);
      break;
    case "wings":
      fill(ctx, "M-4 8 Q-13 34 -43 43 Q-23 42 -4 53Z", color.side);
      fill(ctx, "M-9 28 Q-16 37 -30 41 L-9 39Z", cream);
      fill(ctx, "M5 8 L83 81 Q52 72 5 89 Q21 48 5 8Z", "#fff4da");
      fill(ctx, "M13 35 L59 72 L35 73 L15 53Z", color.side);
      fill(ctx, "M15 60 L28 74 L12 78Z", coral);
      break;
    case "leaf":
      fill(ctx, "M3 90 Q5 27 81 6 Q74 21 81 40 L69 47 L80 46 Q74 86 3 90Z", "#82b76f");
      fill(ctx, "M4 89 Q5 27 81 6 Q54 55 4 89Z", "#b8d780");
      line(ctx, "M0 92 Q48 60 76 13 M27 71 L31 42 M48 51 L66 54 M25 72 L48 74", "#f4eab1", 3);
      break;
    case "kite":
      line(ctx, "M1 11 L47 3 M2 60 L40 80", "#99714b", 2);
      fill(ctx, "M46 2 L89 33 L40 81 L6 30Z", "#ffc666");
      fill(ctx, "M46 2 L44 32 L6 30Z M44 32 L89 33 L40 81Z", "#df6972");
      fill(ctx, "M44 22 L56 32 L43 45 L32 31Z", cream);
      line(ctx, "M40 80 Q53 94 73 85", "#ffe2a3", 2);
      fill(ctx, "M49 81 L63 93 L65 82 L49 92Z", coral);
      break;
    case "wave":
      fill(ctx, "M4 11 C99 -3 100 60 74 88 Q43 77 4 90 Q24 54 4 11Z", "#39739b");
      fill(ctx, "M12 70 Q30 68 41 42 Q55 13 77 38 Q62 31 58 46 Q53 61 81 60 L79 72 Q53 63 34 76 L8 80Z", "#90deda");
      fill(ctx, "M26 61 Q42 50 43 36 C50 14 77 20 78 42 Q71 30 63 37 Q62 31 55 34 Q57 43 48 45 Q41 60 26 61Z", cream);
      oval(ctx, 30, 35, 3, 3, cream);
      oval(ctx, 36, 25, 2, 2, cream);
      break;
    case "night":
      fill(ctx, "M3 6 Q33 23 79 17 Q55 51 86 82 L52 73 L32 90 L4 80 Q17 44 3 6Z", "#514e89");
      line(ctx, "M18 59 L32 36 L52 52 L65 30", "#b7a9dc", 2);
      for (const [x, y] of [[18, 59], [32, 36], [65, 30]]) oval(ctx, x, y, 3, 3, cream);
      fill(ctx, "M52 35 L56 48 L67 52 L56 56 L52 70 L48 56 L37 52 L48 48Z", "#ffdb79");
      break;
    case "turtle":
      fill(ctx, "M4 9 Q53 2 78 34 L86 65 Q55 91 4 85 L13 49Z", "#dceaa4");
      fill(ctx, "M29 29 L50 25 L64 43 L56 63 L34 67 L20 49Z", "#679d79");
      line(ctx, "M29 29 L20 9 M50 25 L57 17 M64 43 L80 41 M56 63 L65 77 M34 67 L27 85 M20 49 H13", "#89b579", 4);
      break;
    case "swan":
      fill(ctx, "M4 90 Q18 32 90 4 Q87 27 60 43 L85 32 Q81 51 53 62 L72 58 Q55 83 4 90Z", "#fff8eb");
      fill(ctx, "M5 88 Q59 51 74 22 Q36 42 5 88Z", "#f9d4cd");
      line(ctx, "M2 91 Q35 58 62 34", "#ebb357", 3);
      break;
    case "paddle":
      line(ctx, "M-5 9 H80 M-5 48 H88", "#8c563c", 3);
      fill(ctx, "M2 10 H78 L69 41 Q39 36 2 43Z M2 49 H86 L77 89 Q42 80 2 88Z", "#fff0d2");
      fill(ctx, "M16 10 H35 L31 39 L14 41Z M50 10 H67 L60 40 H43Z M17 49 H36 L32 84 L14 86Z M54 49 H74 L66 87 L47 85Z", "#da6355");
      break;
    case "whale":
      fill(ctx, "M5 4 Q101 37 85 84 Q45 70 5 89 Q20 50 5 4Z", "#72cbd8");
      fill(ctx, "M40 72 Q41 54 32 51 Q20 47 21 30 Q39 30 46 45 Q56 34 70 39 Q67 54 54 55 Q48 57 49 70Z", "#345988");
      line(ctx, "M17 71 Q29 64 42 70 T74 69", cream, 4);
      oval(ctx, 43, 30, 4, 4, cream);
      oval(ctx, 51, 23, 2, 2, cream);
      break;
  }
}

function drawSail(ctx: CanvasRenderingContext2D, x: number, sail: string, color: BoatColor) {
  if (sail === "none") return;
  ctx.save();
  ctx.translate(x, 13);
  line(ctx, "M0 121 V0", "#88694f", 4);
  oval(ctx, 0, 0, 3.5, 3.5, "#efc981");
  ctx.scale(1, 0.88);
  if (sail !== "plain" && sail !== "stripe" && sail !== "moon") {
    drawPatternedSail(ctx, sail, color);
    ctx.restore();
    return;
  }
  const cloth = "M4 5 Q65 51 80 87 Q43 80 4 93 Q18 52 4 5Z";
  fill(ctx, cloth, sail === "moon" ? navy : cream);
  ctx.clip(new Path2D(cloth));
  if (sail === "stripe") {
    fill(ctx, "M0 27 Q36 20 63 25 V39 Q32 34 0 41Z M0 55 Q47 44 80 53 V67 Q47 58 0 69Z", color.side);
  } else if (sail === "moon") {
    fill(ctx, "M37 43 A15 15 0 1 0 53 65 Q32 67 37 43Z M51 46 L53 51 L58 53 L53 55 L51 60 L49 55 L44 53 L49 51Z", "#ffe39f");
  }
  fill(ctx, "M0 5 Q27 49 10 91 L0 96Z M0 86 Q46 74 82 84 V98 H0Z", "#74432726");
  ctx.restore();
}

function cabinDetails(ctx: CanvasRenderingContext2D, cabin: CabinDesign, roof: BoatColor, aspect: number) {
  switch (cabin.number) {
    case 1: // 창가 꽃상자
      for (const [x, y, color] of [[220, 131, coral], [235, 128, "#ffc368"], [250, 132, coral], [265, 129, "#ffc368"]] as const) {
        oval(ctx, x, 137, 9, 4, "#779666");
        oval(ctx, x, y, 7, 4, color);
        oval(ctx, x, y, 4, 6, color);
        oval(ctx, x, y, 2, 1.5, cream);
      }
      round(ctx, 212, 138, 62, 9, 4, "#bc8056");
      round(ctx, 209, 137, 68, 4, 2, wood);
      break;
    case 2: // 선체 방향으로 길게 이어지는 조종실 유리
      fill(ctx, "M208 137 V124 Q208 119 214 119 H243 Q255 119 279 139 Q282 142 275 142 H213 Q208 142 208 137Z", roof.bottom);
      fill(ctx, "M212 138 V123 H238 L248 138Z M244 123 Q252 123 271 138 H254Z", "#84cbdc");
      fill(ctx, "M224 123 H233 L222 138 H213Z", "#b9e5ea");
      round(ctx, 209, 146, 44, 3, 1.5, coral);
      break;
    case 3: // 고양이 귀와 얼굴
      fill(ctx, "M166 95 Q160 56 173 61 L203 80 M238 80 L267 61 Q280 56 274 95", roof.side);
      fill(ctx, "M174 83 L173 69 L188 78Z M252 78 L267 69 L266 83Z", "#f3ad98");
      for (const x of [204, 236]) oval(ctx, x, 89, 3, 3, cream);
      line(ctx, "M212 95 Q216 99 220 94 Q224 99 228 95", cream, 2);
      break;
    case 4: // 낚시점의 물고기 간판과 진열대
      fill(ctx, "M238 97 L250 103 Q263 90 282 104 Q269 119 250 108 L238 114Z", coral);
      oval(ctx, 272, 103, 2, 1.5, darkTeal);
      round(ctx, 222, 142, 59, 5, 2, wood);
      for (const x of [238, 250, 262]) {
        round(ctx, x - 3, 131, 6, 10, 3, cream);
        round(ctx, x - 3, 131, 6, 5, 2, coral);
      }
      break;
    case 5: // 증기선 구명환
      ctx.save();
      ctx.translate(258, 126);
      ctx.scale(1, aspect);
      oval(ctx, 0, 0, 14, 14, coral);
      line(ctx, "M0 -11 V11 M-11 0 H11", "#fffaf0", 6);
      oval(ctx, 0, 0, 7, 7, roof.bottom);
      ctx.restore();
      break;
    case 6: // 카페 차양과 커피잔
      round(ctx, 188, 115, 83, 27, 5, "#8f654d");
      for (let i = 0; i < 9; i++) {
        const x = 185 + i * 10;
        const fabric = i % 2 ? cream : coral;
        round(ctx, x, 106, 10, 17, 5, fabric);
        round(ctx, x, 106, 10, 11, 1, fabric);
      }
      round(ctx, 183, 140, 96, 6, 3, wood);
      line(ctx, "M225 130 Q234 130 225 136", cream, 2);
      round(ctx, 212, 128, 13, 12, 4, cream);
      ctx.save();
      ctx.translate(253, 139);
      ctx.scale(0.52, 0.52);
      plant(ctx, 0, 0);
      ctx.restore();
      break;
    case 7: // 유리 온실
      fill(ctx, "M146 97 Q157 74 210 73 V97Z M216 73 Q269 74 280 97 H216Z", "#a9dce3");
      line(ctx, "M174 98 Q177 80 194 71 M252 98 Q249 80 232 71", roof.side, 5);
      for (const [x, scale] of [[206, 0.53], [228, 0.84], [252, 0.65]]) {
        ctx.save();
        ctx.translate(x, 142);
        ctx.scale(scale, scale);
        plant(ctx, 0, 0);
        ctx.restore();
      }
      round(ctx, 191, 143, 79, 5, 2, wood);
      break;
    case 13: // 천체 관측실
      ctx.save();
      ctx.translate(225, 72);
      ctx.rotate(-0.48);
      round(ctx, -7, -5, 42, 10, 3, "#ffc66e");
      round(ctx, 14, -8, 28, 16, 3, roof.bottom);
      round(ctx, 37, -11, 7, 22, 3, "#ffda86");
      round(ctx, 44, -7, 4, 14, 2, "#9adbe5");
      ctx.restore();
      fill(ctx, "M204 75 A13 13 0 1 0 218 93 Q201 94 204 75Z", "#ffda86");
      fill(ctx, "M174 90 l3 -7 3 7 6 2 -6 2 -3 6 -3 -6 -6 -2Z M247 84 l3 -7 3 7 6 2 -6 2 -3 6 -3 -6 -6 -2Z", cream);
      for (const x of [183, 257]) {
        ctx.save();
        ctx.translate(x, 131);
        ctx.scale(1, aspect);
        oval(ctx, 0, 0, 14, 14, navy);
        fill(ctx, "M0 -11 L3 -3 L10 0 L3 3 L0 11 L-3 3 L-10 0 L-3 -3Z", "#ffdc80");
        ctx.restore();
      }
      break;
    case 14: // 등껍질 무늬와 중앙 승강구
      line(ctx, "M173 87 L190 99 L181 114 M190 99 H242 L255 85 M242 99 L252 114", "#bfdaa0", 4);
      fill(ctx, "M197 154 V138 L207 120 H231 L241 138 V154Z", roof.bottom);
      fill(ctx, "M204 154 V139 L211 126 H227 L234 139 V154Z", "#865f47");
      for (const x of [177, 261]) {
        ctx.save();
        ctx.translate(x, 134);
        ctx.scale(1, aspect);
        fill(ctx, "M-15 0 L-8 -13 H8 L15 0 L8 13 H-8Z", "#79aa73");
        fill(ctx, "M-10 0 L-5 -9 H5 L10 0 L5 9 H-5Z", "#a2d9df");
        ctx.restore();
      }
      break;
    case 15: // 깃털 처마와 금빛 왕관
      fill(ctx, "M154 82 Q179 94 216 94 Q182 105 154 82Z M145 94 Q170 106 195 105 Q159 118 145 94Z M149 109 Q167 116 187 111 Q164 126 149 109Z", "#fff9ec");
      fill(ctx, "M218 92 L213 77 L225 83 L232 71 L239 83 L251 77 L246 92Z", "#f0b751");
      oval(ctx, 232, 85, 3, 3.5, coral);
      for (const x of [183, 212]) {
        round(ctx, x - 12, 116, 24, 30, 12, roof.bottom);
        round(ctx, x - 9, 119, 18, 24, 9, "#a3dbe1");
      }
      break;
    case 16: // 외륜 여객선
      for (const x of [175, 259]) {
        round(ctx, x - 9, 58, 18, 32, 2, "#bb6051");
        round(ctx, x - 9, 70, 18, 6, 0, cream);
        round(ctx, x - 13, 54, 26, 8, 3, roof.bottom);
      }
      for (const x of [151, 176, 235, 260]) {
        round(ctx, x, 110, 22, 31, 11, roof.bottom);
        round(ctx, x + 3, 113, 16, 25, 8, "#94cdd8");
        round(ctx, x, 124, 22, 17, 0, roof.bottom);
        round(ctx, x + 3, 124, 16, 17, 0, "#94cdd8");
      }
      for (const x of [144, 232]) {
        round(ctx, x, 141, 58, 5, 2, coral);
        round(ctx, x, 150, 58, 4, 1, roof.side);
      }
      break;
    case 17: // 등지느러미 아래의 흰 무늬와 물방울 창
      fill(ctx, "M167 106 Q181 92 198 97 Q188 106 167 106Z", cream);
      fill(ctx, "M241 98 Q257 96 270 107 Q254 107 241 98Z", cream);
      oval(ctx, 247, 142, 3, 3 * aspect, "#8bc8d9");
      oval(ctx, 254, 146, 2, 2 * aspect, "#8bc8d9");
      break;
    case 8: // 개방형 조타실의 창턱과 처마 아래 황동 종
      round(ctx, 223, 116, 3, 19, 1, roof.bottom);
      round(ctx, 205, 137, 39, 4, 2, "#bc8056");
      round(ctx, 166, 99, 80, 3, 1.5, wood);
      line(ctx, "M264 94 V100", "#88694f", 2.5);
      oval(ctx, 264, 110, 2.5, 2, "#9d673b");
      fill(ctx, "M256 109 Q259 106 259 103 A5 5 0 0 1 269 103 Q269 106 272 109Z", "#ffc768");
      break;
    case 18:
      fill(ctx, "M175 98 A41 28 0 0 1 257 98Z", "#f8a34f");
      line(ctx, "M216 57 V64 M180 65 L186 71 M253 65 L247 71 M163 81 L171 84 M270 81 L262 84", "#ffd071", 5);
      line(ctx, "M185 117 V141 M212 117 V141", roof.bottom, 3);
      break;
    case 19:
      round(ctx, 168, 116, 101, 38, 3, "#875045");
      for (const x of [174, 197, 220, 243]) {
        round(ctx, x, 119, 19, 31, 1, "#ffd492");
        line(ctx, `M${x + 9} 120 v30 M${x} 134 h19`, "#b36a4d", 2);
      }
      for (const x of [148, 290]) {
        line(ctx, `M${x} 101 v28`, "#98503d", 2);
        oval(ctx, x, 118, 7, 9, coral);
      }
      break;
    case 20:
      fill(ctx, "M206 116 L245 112 L277 140 H205Z", "#344c74");
      fill(ctx, "M214 120 L241 117 L264 135 H212Z", "#9ddae2");
      fill(ctx, "M202 145 L277 144 L241 150Z", coral);
      break;
    case 21:
      fill(ctx, "M216 89 Q176 77 182 57 Q207 55 216 89 Q217 55 250 57 Q242 84 216 89Z", "#9bc662");
      line(ctx, "M160 115 L219 90 L275 108", "#c1df89", 3);
      fill(ctx, "M181 142 Q169 125 191 117 Q205 131 181 142Z M257 142 Q233 131 247 117 Q269 125 257 142Z", roof.bottom);
      oval(ctx, 187, 130, 6, 7, "#a7dedd");
      oval(ctx, 251, 130, 6, 7, "#a7dedd");
      break;
    case 22:
      fill(ctx, "M200 154 V129 L218 111 L236 129 V154Z", roof.bottom);
      line(ctx, "M218 117 V154", "#ffc66e", 2);
      for (const x of [179, 257]) {
        fill(ctx, `M${x} 111 l16 15 -16 18 -16 -18Z`, "#e87573");
        fill(ctx, `M${x} 116 l11 10 -11 12 -11 -12Z`, "#ffd071");
      }
      fill(ctx, "M183 84 L218 65 L250 84 L218 96Z", "#ffc66e");
      fill(ctx, "M183 84 L218 65 V84 H250 L218 96 V84Z", "#e87573");
      break;
    case 23:
      fill(ctx, "M151 103 Q167 90 193 98 Q212 103 231 84 Q263 58 290 102 Q268 83 251 95 Q223 116 192 106 Q166 98 151 103Z", "#94e2e2");
      oval(ctx, 212, 83, 5, 5, cream);
      oval(ctx, 198, 90, 3, 3, cream);
      break;
    case 24:
      for (let i = 0; i < 9; i++) {
        round(ctx, 142 + i * 16, 103, 16, 13, 5, i % 2 ? cream : roof.side);
      }
      line(ctx, "M233 123 V143", roof.bottom, 3);
      round(ctx, 200, 144, 67, 5, 2, coral);
      break;
  }
}

function drawCabinExterior(ctx: CanvasRenderingContext2D, cabin: CabinDesign, roof: BoatColor, aspect: number) {
  if (cabin.number === 1 || cabin.number === 5) {
    const steam = cabin.number === 5;
    const x = steam ? 218 : 246;
    const y = steam ? 53 : 78;
    const width = steam ? 24 : 15;
    round(ctx, x, y, width, 36, 3, coral);
    if (steam) round(ctx, x, y + 13, width, 7, 0, cream);
    round(ctx, x - 3, y, width + 6, 7, 3, roof.bottom);
  }
  if (cabin.helmPostX !== undefined) {
    const x = cabin.helmPostX;
    line(ctx, `M${x - 17} 92 L${x} 107`, cream, 5);
    round(ctx, x - 3.5, 90, 7, 64, 2, cream);
    round(ctx, x - 5, 106, 10, 4, 1, roof.side);
    round(ctx, x - 7, 147, 14, 7, 2, roof.bottom);
    round(ctx, x - 7, 147, 14, 2, 1, wood);
  }
  fill(ctx, cabin.wall, cream);
  ctx.save();
  ctx.translate(0, cabin.number === 2 ? 1.5 : 3);
  fill(ctx, cabin.roof, roof.bottom);
  ctx.restore();
  fill(ctx, cabin.roof, roof.side);
  const { doorX } = cabin;
  if (doorX !== undefined) {
    const doorTop = cabin.number === 2 ? 119 : 115;
    round(ctx, doorX, doorTop, 26, 154 - doorTop, 8, roof.bottom);
    ctx.save();
    ctx.translate(doorX + 13, doorTop + 11);
    ctx.scale(1, aspect);
    oval(ctx, 0, 0, 7, 7, "#8bc8d9");
    oval(ctx, -2.4, -2.8, 3.3, 1.4, "#c8e7e9");
    ctx.restore();
    oval(ctx, doorX + 20, 142, 1.6, 1.6, "#efc981");
  }
  for (const [x, y, w, h] of cabin.windows) {
    round(ctx, x, y, w, h, 8, roof.bottom);
    round(ctx, x + 3, y + 3, w - 6, h - 6, 5, "#8bc8d9");
    round(ctx, x + 6, y + 5, Math.min(w - 12, 15), 1.5, 1, "#c8e7e9");
  }
  for (const [x, y, r] of cabin.portholes ?? []) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, aspect);
    porthole(ctx, 0, 0, r, roof.bottom);
    ctx.restore();
  }
  cabinDetails(ctx, cabin, roof, aspect);
}

function customExterior(ctx: CanvasRenderingContext2D, style: FormData, size: ShipSize, scale: number,
  hull: HullDesign, cabin: CabinDesign) {
  seascape(ctx);
  const color = hullColors[style.get("color") as keyof typeof hullColors];
  const roof = hullColors[style.get("roofColor") as keyof typeof hullColors] ?? color;
  ctx.save();
  // 갑판만 넓혀 선실과 조종대 양쪽에 여유를 둔다.
  const hullScale = size === "medium" ? 0.74 : 1.1;
  ctx.translate(270, 153);
  ctx.scale(hullScale, hullScale);
  ctx.translate(-270, -153);
  const whale = hull.number === 8;
  // 옆판과 수면을 함께 내려 높이를 유지하고 갑판 안쪽만 넓힌다.
  ctx.translate(0, size === "medium" ? 11 : 15);
  const { waterY } = hull;
  oval(ctx, 268, waterY, 164, 20, "#263f593b");
  line(ctx, `M104 ${waterY + 4} q40 17 165 19 q128 -3 166 -30`, "#d9f4f6a6", 2);
  fill(ctx, hull.bottom, color.bottom);
  fill(ctx, hull.side, color.side);
  if (whale) {
    // 꼬리자루가 선미 아래로 이어지고 두 갈래 꼬리는 갑판 밖으로 뻗는다.
    fill(ctx, "M166 188 Q112 174 94 126 C73 126 53 114 51 92 Q77 90 95 108 Q98 84 126 76 Q129 104 108 121 Q113 143 158 151Z", color.side);
  }
  ctx.save();
  if (size === "large") {
    ctx.translate(0, 163);
    ctx.scale(1, 59 / 55);
    ctx.translate(0, -163);
  }
  fill(ctx, hull.rim, cream);
  drawCustomDeck(ctx, hull.deck, String(style.get("deck")));
  ctx.restore();
  line(ctx, hull.stripe, cream, 2.5);
  drawHullDetails(ctx, hull, color);
  for (const [x, y] of hull.windows ?? []) round(ctx, x, y - 3, 23, 6, 3, "#92cad2");
  for (const [x, y] of hull.portholes ?? []) porthole(ctx, x, y, 5, color.bottom);
  ctx.restore();

  // 선실 높이는 캐릭터가 사용할 수 있는 문 크기를 기준으로 잡는다.
  const cabinWidthScale = Math.max(0.7, scale);
  const cabinHeightScale = Math.max(0.95, scale);
  const cabinX = 270 + (230 - 270) * scale - (whale ? 19 * hullScale : 0);
  ctx.save();
  ctx.translate(cabinX, 154);
  ctx.scale(cabinWidthScale, cabinHeightScale);
  ctx.translate(-230, -154);
  drawSail(ctx, cabin.rightEdge + 1, String(style.get("sail")), roof);
  // 돛과 캐릭터는 그대로 두고 선실과 조종대만 같은 거리만큼 올린다.
  const lift = 16 * hullScale;
  ctx.translate(0, -lift / cabinHeightScale);
  drawCabinExterior(ctx, cabin, roof, cabinWidthScale / cabinHeightScale);
  ctx.restore();

  if (cabin.helmPostX !== undefined) {
    const helmX = cabinX + (cabin.helmPostX - 230) * cabinWidthScale;
    const helmY = 134 - lift;
    helmWheel(ctx, helmX, helmY, 7, "#865332", "#efca81");
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      oval(ctx, helmX + 9 * Math.cos(angle), helmY + 9 * Math.sin(angle), 1.6, 1.6, "#bd8150");
    }
    oval(ctx, helmX, helmY, 1, 1, "#865332");
    kid(ctx, helmX - 27, 153, { x: 0.8, y: 0.25 });
    return;
  }
  const helmX = cabinX + (cabin.rightEdge - 230) * cabinWidthScale + 12;
  const helmY = 149 - Math.max(16, 19 * scale) - lift;
  round(ctx, helmX - 8, helmY + 4, 16, 18, 3, color.bottom);
  helmWheel(ctx, helmX, helmY, 6.5, "#8f5f35", "#efca81");
  kid(ctx, helmX + (size === "large" ? 46 : 32), 153, { x: -0.8, y: 0.25 });
}


const cabinItems = { bench: "벤치", plant: "화분", table: "탁자", tank: "어항" };
type CabinItem = keyof typeof cabinItems;
type CabinDeco = Deco & { item: CabinItem };
// 어항은 기존 3×2칸 장식품의 배치 범위를 사용한다.
const cabinKinds = { bench: BENCH_DECO, plant: 0, table: -1, tank: TENT_DECO };
const cabinDirections: Record<string, Vec> = {
  left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
};

type CabinBounds = { left: number; right: number; top: number; bottom: number };

type Wallpaper = { label: string; base: string; accent: string; pattern?: "stripe" | "dot" };
type CabinFloor = { label: string; base: string; seam: string; tile?: string };
const wallpapers: Wallpaper[] = [
  { label: "크림", base: cream, accent: "#dcb38a" },
  { label: "세이지", base: "#cad6b6", accent: "#97a784" },
  { label: "하늘 줄무늬", base: "#d7e8ea", accent: "#b5d1d8", pattern: "stripe" },
  { label: "살구 도트", base: "#f0d8c6", accent: "#d4a58c", pattern: "dot" },
  { label: "연보라 줄무늬", base: "#e5deed", accent: "#cfc2da", pattern: "stripe" },
];
const cabinFloors: CabinFloor[] = [
  { label: "밝은 나무", base: "#efd0a4", seam: "#dab185" },
  { label: "꿀빛 나무", base: "#d5a574", seam: "#b4875f" },
  { label: "회갈색 나무", base: "#bea795", seam: "#a08b7a" },
  { label: "청록 타일", base: "#c4d6ce", seam: "#a6beb4", tile: "#abc5bd" },
  { label: "크림 타일", base: "#ecdbc0", seam: "#d4bca0", tile: "#e1c7a8" },
];

function drawCabinFinishes(ctx: CanvasRenderingContext2D, bounds: CabinBounds, wallpaper: Wallpaper, floor: CabinFloor) {
  const { left, right, top, bottom } = bounds;
  const width = right - left;
  const center = (left + right) / 2;
  ctx.fillStyle = "#e9ded0";
  ctx.fillRect(0, 0, 540, 276);
  round(ctx, left - 9, top - 53, width + 14, bottom - top + 66, 20, darkTeal);
  round(ctx, left - 1, top - 45, width - 2, bottom - top + 49, 14, floor.base);
  ctx.save();
  ctx.clip();
  const rowHeight = floor.tile ? 22 : 21;
  const boardWidth = floor.tile ? 28 : 82;
  for (let y = top + 2, row = 0; y < bottom + 4; y += rowHeight, row++) {
    const offset = floor.tile ? 0 : (row % 2) * boardWidth / 2;
    for (let x = left - 1 - offset, col = 0; x < right; x += boardWidth, col++) {
      if (floor.tile && (row + col) % 2) round(ctx, x, y, boardWidth, rowHeight, 0, floor.tile);
      line(ctx, `M${x} ${y} v${rowHeight}`, floor.seam, 1);
    }
    line(ctx, `M${left - 1} ${y} H${right}`, floor.seam, 1);
  }
  ctx.restore();

  round(ctx, left - 1, top - 45, width - 2, 47, 12, wallpaper.base);
  ctx.save();
  ctx.clip();
  for (let x = left + 8; x < right; x += 18) {
    if (wallpaper.pattern === "stripe") round(ctx, x, top - 45, 6, 36, 0, wallpaper.accent);
    if (wallpaper.pattern === "dot") {
      oval(ctx, x, top - 35, 1.6, 1.6, wallpaper.accent);
      oval(ctx, x + 9, top - 22, 1.6, 1.6, wallpaper.accent);
    }
  }
  ctx.restore();
  round(ctx, left - 1, top - 9, width - 2, 11, 0, wallpaper.accent);
  for (const x of [left + 40, center, right - 44]) porthole(ctx, x, top - 26, 11, "#b99b78");
  round(ctx, center - 28, bottom + 1, 52, 21, 4, "#bd8e67");
  line(ctx, `M${center - 23} ${bottom + 9} h42 M${center - 23} ${bottom + 16} h42`, "#e3bc91", 2);
}

function customCabin(ctx: CanvasRenderingContext2D, bounds: CabinBounds, furniture: CabinDeco[], tankStage: number, player: Vec, dir: Vec,
  mark: { deco: Deco; color: string } | null, wallpaper: Wallpaper, floor: CabinFloor) {
  const { left, right, top, bottom } = bounds;
  drawCabinFinishes(ctx, bounds, wallpaper, floor);
  if (mark) {
    const { kind, cx, cy } = mark.deco;
    const r = decoRect(kind, cx, cy);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, right - left, bottom - top);
    ctx.clip();
    ctx.fillStyle = mark.color;
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.roundRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  const drawables = [{ y: player.y + BLOB_R, draw: () => kid(ctx, player.x, player.y + BLOB_R, dir) }];
  for (const deco of furniture) {
    const { x, y } = decoFoot(deco);
    drawables.push({ y, draw: () => {
      if (deco.item === "tank") {
        const tank = aquariums[tankStage - 1];
        const scale = 0.98;
        const { w } = decoRect(deco.kind, deco.cx, deco.cy);
        ctx.save();
        ctx.translate(x, y);
        // 업그레이드한 어항도 이미 배치한 자리를 넘지 않게 한다.
        ctx.scale(Math.min(1, (w - 4) / (tank.width * scale)), 1);
        drawAquarium(ctx, tank, 0, 0, scale, false);
        ctx.restore();
      } else if (deco.item === "table") {
        round(ctx, x - 13, y - 20, 26, 20, 5, "#a87552");
        round(ctx, x - 15, y - 24, 30, 15, 5, wood);
      } else drawDeco(ctx, deco, 0, 0);
    } });
  }
  for (const item of drawables.sort((a, b) => a.y - b.y)) item.draw();
}

function addOptions(form: HTMLFormElement, field: string, options: Array<[value: string, label: string]>) {
  const select = form.querySelector<HTMLSelectElement>(`[name="${field}"]`)!;
  for (const [value, label] of options) select.add(new Option(label, value));
  return select;
}

function mountCustomBoat(sectionId: string, size: ShipSize, scale: number, bounds: CabinBounds, maxTankStage: number) {
  const root = document.getElementById(sectionId)!;
  const template = document.querySelector<HTMLTemplateElement>("#custom-boat-template")!;
  root.append(template.content.cloneNode(true));
  const exteriorCanvas = root.querySelector<HTMLCanvasElement>(".custom-exterior")!;
  const exteriorCtx = canvasContext(exteriorCanvas);
  const form = root.querySelector<HTMLFormElement>(".custom-boat-style")!;
  const hullPicker = addOptions(form, "hullDesign", hullDesigns.map(({ number, name }) => [
    String(number), name ? `${number} · ${name[getLang()]}` : `선체${number}`,
  ]));
  hullPicker.selectedIndex = size === "medium" ? 0 : 1;
  const ja = getLang() === "ja";
  const names = ja
    ? ["花屋", "スポーツ", "猫の家", "釣具店", "蒸気船", "海辺のカフェ", "ガラス温室", "オープン操舵室", "基本型・一枚窓", "基本型・二枚窓", "基本型・大きな丸窓", "基本型・三つの丸窓", "星月夜", "ウミガメ", "白鳥", "外輪船", "クジラ", "朝日", "夕焼け", "ツバメ", "若葉", "凧", "波しぶき", "しま模様"]
    : ["꽃집", "스포츠", "고양이집", "낚시점", "증기선", "바다 카페", "유리 온실", "개방형 조타실", "기본형 · 단창", "기본형 · 두 창", "기본형 · 큰 원형 창", "기본형 · 원형 창 세 개", "별밤", "바다거북", "백조", "외륜선", "고래", "해돋이", "노을", "제비", "새잎", "가오리연", "파도", "줄무늬"];
  const cabinPicker = addOptions(form, "cabinDesign", cabinDesigns.map(({ number }) => [String(number), `${number} · ${names[number - 1]}`]));
  if (size === "large") cabinPicker.value = "5";
  form.querySelector(".sail-label")!.textContent = ja ? "帆" : "돛";
  const sailPicker = addOptions(form, "sail", [
    ["none", ja ? "なし" : "없음"], ["plain", ja ? "白い帆" : "흰 돛"],
    ["stripe", ja ? "しま模様の帆" : "줄무늬 돛"], ["moon", ja ? "三日月の帆" : "초승달 돛"],
    ["sun", ja ? "朝日の四角帆" : "해돋이 사각돛"], ["fan", ja ? "夕焼けの扇帆" : "노을 부채돛"],
    ["wings", ja ? "ツバメの翼" : "제비 날개돛"], ["leaf", ja ? "若葉の帆" : "새잎 돛"],
    ["kite", ja ? "凧の帆" : "가오리연 돛"], ["wave", ja ? "波しぶきの帆" : "파도 돛"],
    ["night", ja ? "星月夜の帆" : "별밤 돛"], ["turtle", ja ? "ウミガメの帆" : "바다거북 돛"],
    ["swan", ja ? "白鳥の帆" : "백조 돛"], ["paddle", ja ? "外輪船の二段帆" : "외륜선 이단돛"],
    ["whale", ja ? "クジラの帆" : "고래 돛"],
  ]);
  const colors = Object.entries(hullColors).map(([id, color]): [string, string] => [id, color.label]);
  addOptions(form, "color", colors);
  addOptions(form, "roofColor", colors);
  const renderExterior = () => {
    const hull = hullDesigns[hullPicker.selectedIndex];
    const cabin = cabinDesigns[cabinPicker.selectedIndex];
    customExterior(exteriorCtx, new FormData(form), size, scale, hull, cabin);
    const boat = ja ? `${size === "medium" ? "中型" : "大型"}船の外観 · 船体${hull.number}`
      : `${size === "medium" ? "중형" : "대형"} 선박 외관 · 선체${hull.number}`;
    exteriorCanvas.setAttribute("aria-label", `${boat} · ${names[cabin.number - 1]} · ${ja ? "帆" : "돛"} ${sailPicker.selectedOptions[0].text}`);
  };
  form.addEventListener("change", renderExterior);
  renderExterior();

  const interiorCanvas = root.querySelector<HTMLCanvasElement>(".custom-interior")!;
  const interiorCtx = canvasContext(interiorCanvas);
  const finishes = root.querySelector<HTMLFormElement>(".custom-cabin-style")!;
  const wallPicker = addOptions(finishes, "wallpaper", wallpapers.map(({ label }, index) => [String(index), label]));
  const floorPicker = addOptions(finishes, "floor", cabinFloors.map(({ label }, index) => [String(index), label]));
  const cabin = root.querySelector<HTMLElement>(".custom-cabin")!;
  const status = root.querySelector(".custom-cabin-status")!;
  const tools = root.querySelector<HTMLSelectElement>(".custom-item")!;
  const purchase = root.querySelector<HTMLButtonElement>(".custom-tank-buy")!;
  const edit = root.querySelector<HTMLButtonElement>(".custom-edit")!;
  const bag = root.querySelector<HTMLButtonElement>(".custom-bag")!;
  const bagPanel = root.querySelector<HTMLElement>(".custom-bag-panel")!;
  const start = root.querySelector<HTMLButtonElement>(".custom-item-start")!;
  const cancel = root.querySelector<HTMLButtonElement>(".custom-place-cancel")!;
  const action = root.querySelector<HTMLButtonElement>(".custom-place-action")!;
  bagPanel.id = `${sectionId}-bag-panel`;
  bag.setAttribute("aria-controls", bagPanel.id);
  let furniture: CabinDeco[] = [];
  let tankStage = 0;
  let editing = false;
  let placing: CabinItem | null = null;
  let player = { x: (bounds.left + bounds.right) / 2, y: bounds.bottom - 32 };
  let direction = cabinDirections.up;
  let nextId = 1;

  function target() {
    if (placing === null) return null;
    const kind = cabinKinds[placing];
    return { item: placing, id: nextId, kind, ...cellAhead(player, direction, kind) };
  }

  function canPlaceInCabin(deco: CabinDeco) {
    const r = decoRect(deco.kind, deco.cx, deco.cy);
    return r.x >= bounds.left && r.y >= bounds.top && r.x + r.w <= bounds.right && r.y + r.h <= bounds.bottom
      && !decoBlocks([deco], player)
      && !furniture.some((other) => {
        const b = decoRect(other.kind, other.cx, other.cy);
        return r.x < b.x + b.w && r.x + r.w > b.x && r.y < b.y + b.h && r.y + r.h > b.y;
      });
  }

  function renderCabin() {
    const ghost = target();
    const lift = editing && !ghost ? decoNear(furniture, player, direction) : null;
    const canPlace = ghost ? canPlaceInCabin(ghost) : false;
    const mark = ghost ? { deco: ghost, color: canPlace ? "rgba(134,219,173,0.45)" : "rgba(255,107,138,0.4)" }
      : lift ? { deco: lift, color: "rgba(255,179,92,0.35)" } : null;
    const wallpaper = wallpapers[wallPicker.selectedIndex];
    const floor = cabinFloors[floorPicker.selectedIndex];
    customCabin(interiorCtx, bounds, furniture, tankStage, player, direction, mark, wallpaper, floor);
    edit.setAttribute("aria-pressed", String(editing));
    cancel.hidden = ghost === null;
    action.hidden = !editing;
    action.textContent = ghost ? "놓기" : "치우기";
    action.disabled = ghost ? !canPlace : lift === null;
  }

  function renderBag() {
    const selected = tools.value;
    tools.replaceChildren();
    for (const [item, name] of Object.entries(cabinItems)) {
      if ((item !== "tank" || tankStage) && !furniture.some((deco) => deco.item === item)) {
        tools.add(new Option(name, item));
      }
    }
    if (Array.from(tools.options).some((option) => option.value === selected)) tools.value = selected;
    start.disabled = tools.options.length === 0;
  }

  function toggleBag(open: boolean) {
    bagPanel.hidden = !open;
    bag.setAttribute("aria-expanded", String(open));
  }

  bag.onclick = () => toggleBag(bagPanel.hidden);
  start.onclick = () => {
    placing = tools.value as CabinItem;
    editing = true;
    toggleBag(false);
    status.textContent = "캐릭터를 움직여 앞 칸을 고른 다음 ‘놓기’를 눌러요.";
    cabin.focus({ preventScroll: true });
    renderCabin();
  };
  edit.onclick = () => {
    editing = !editing;
    placing = null;
    status.textContent = editing
      ? "가방에서 장식품을 고르거나, 가까운 장식품을 치울 수 있어요."
      : "배치 모드를 종료했어요.";
    renderCabin();
  };
  cancel.onclick = () => {
    placing = null;
    status.textContent = "놓기를 취소했어요.";
    renderCabin();
  };
  action.onclick = () => {
    const ghost = target();
    if (ghost && canPlaceInCabin(ghost)) {
      furniture.push(ghost);
      nextId++;
      placing = null;
      status.textContent = `${cabinItems[ghost.item]} 배치 완료.`;
    } else if (editing && !ghost) {
      const lift = decoNear(furniture, player, direction);
      if (lift) {
        furniture = furniture.filter((deco) => deco.id !== lift.id);
        status.textContent = "치운 물건을 가방에 넣었어요.";
      }
    }
    renderBag();
    renderCabin();
  };

  function move(dir: Vec) {
    direction = dir;
    const next = { x: player.x + dir.x * 12, y: player.y + dir.y * 12 };
    if (next.x >= bounds.left + 14 && next.x <= bounds.right - 14
      && next.y >= bounds.top + 1 && next.y <= bounds.bottom - BLOB_R
      && !decoBlocks(furniture, next)) player = next;
    renderCabin();
  }
  for (const button of cabin.querySelectorAll<HTMLButtonElement>("[data-move]")) {
    button.onclick = () => move(cabinDirections[button.dataset.move!]);
  }
  cabin.addEventListener("keydown", (event) => {
    const dir = event.key.startsWith("Arrow") ? cabinDirections[event.key.slice(5).toLowerCase()] : undefined;
    if (!dir) return;
    event.preventDefault();
    move(dir);
  });

  purchase.addEventListener("click", () => {
    tankStage++;
    if (tankStage === 1) {
      renderBag();
      tools.value = "tank";
      toggleBag(true);
      status.textContent = "1단계 어항을 가방에 넣었어요. ‘놓기’를 눌러 배치를 시작할 수 있어요.";
    } else {
      status.textContent = `어항을 ${tankStage}단계로 업그레이드했어요. 최대 ${aquariums[tankStage - 1].fish.length}마리를 넣을 수 있어요.`;
    }
    purchase.disabled = tankStage >= maxTankStage;
    purchase.textContent = purchase.disabled ? `어항 최대 ${maxTankStage}단계` : `어항 ${tankStage + 1}단계로 업그레이드`;
    renderCabin();
  });
  finishes.addEventListener("change", () => {
    interiorCanvas.setAttribute("aria-label", `개인선박의 선실과 배치된 물건 · 벽지 ${wallpapers[wallPicker.selectedIndex].label} · 바닥 ${cabinFloors[floorPicker.selectedIndex].label}`);
    renderCabin();
  });
  renderBag();
  renderCabin();
}

const gallery = document.querySelector("#aquarium-gallery")!;
for (const [index, tank] of aquariums.entries()) {
  const figure = document.createElement("figure");
  const canvas = document.createElement("canvas");
  const caption = document.createElement("figcaption");
  canvas.width = 440;
  canvas.height = 228;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", tank.name);
  caption.textContent = `${index + 1}단계 · ${tank.name} · ${tank.fish.length}마리`;
  figure.append(canvas, caption);
  gallery.append(figure);
  drawAquarium(canvasContext(canvas), tank, 110, 103);
}

function selectableCabin(canvasId: string, selectId: string, initialStage: number, maxStage: number,
  draw: (ctx: CanvasRenderingContext2D, tank: Aquarium) => void) {
  const canvas = document.querySelector<HTMLCanvasElement>(canvasId)!;
  const ctx = canvasContext(canvas);
  const select = document.querySelector<HTMLSelectElement>(selectId)!;
  const cabinLabel = canvas.getAttribute("aria-label");
  for (const [index, tank] of aquariums.slice(0, maxStage).entries()) {
    select.add(new Option(`${index + 1}단계 · ${tank.fish.length}마리`, String(index)));
  }
  select.selectedIndex = initialStage - 1;
  function render() {
    const tank = aquariums[select.selectedIndex];
    ctx.clearRect(0, 0, canvas.width / 2, canvas.height / 2);
    draw(ctx, tank);
    canvas.setAttribute("aria-label", `${cabinLabel}. ${select.selectedIndex + 1}단계 ${tank.name}, 물고기 ${tank.fish.length}마리.`);
  }
  select.addEventListener("change", render);
  render();
}

existingBoat(scene("#tug-exterior"), 0);
existingBoat(scene("#speed-exterior"), 1);
existingBoat(scene("#whale-exterior"), 2);
selectableCabin("#whale-interior", "#whale-tank", 1, 2, whaleInterior);
exterior(scene("#boat-exterior"));
interior(scene("#boat-interior"), aquariums[1]);
lighthouseExterior(scene("#lighthouse-exterior"));
lighthouseInterior(scene("#lighthouse-interior"), aquariums[2]);
mountCustomBoat("custom-medium", "medium", 0.6, { left: 128, right: 416, top: 96, bottom: 224 }, 2);
mountCustomBoat("custom-large", "large", 1, { left: 96, right: 448, top: 96, bottom: 224 }, 3);
