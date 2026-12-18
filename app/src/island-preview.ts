import { W, WALK_SPEED } from "../../games/fish/src/types";
import {
  BEACH_Y, BOATSHOP, BRIDGES, COSTUME, FOREST, HALL, LILY_PONDS, MEADOW, PATHS as ALL_PATHS, PETSHOP, PIER, PLAZA, PONDS as ALL_PONDS, RIVER_HW, RIVER_PTS, SEA_Y, seeded, SHOP,
  TREES as ALL_TREES, WEST_PIER,
} from "../../games/fish/src/world";
import { NEW_PATHS as GAME_PATHS } from "../../games/fish/src/island";
import { BANK, type Channel, drawBoat, drawBridge, drawChannels, islandName, NS_W, splitLayout, WE_W } from "./island-split";

/**
 * 섬 지도 시안 (새로 그린 그림, 게임 그림 아님):
 * 지금 본섬 배치는 그대로, 위·왼쪽·오른쪽으로만 땅을 넓혀 둥근 섬으로.
 * 강 하나가 북쪽 바다에서 숲을 지나 남쪽 바다로.
 * 구역마다 "여기서만 잡히는 것"은 지형이 정한다 (물고기·곤충·줍기 사는 곳).
 * 집·텃밭은 정해진 마을 없이 위·왼쪽·오른쪽 세 집터에 유저가 원하는 대로.
 * "세 섬": 강을 넓힌 물길로 섬을 셋으로 나눠 본 것 (island-split.ts).
 */
const canvas = document.querySelector<HTMLCanvasElement>("#map")!;
const ctx = canvas.getContext("2d")!;
const stats = document.querySelector<HTMLElement>("#stats")!;
const zoneList = document.querySelector<HTMLOListElement>("#zones")!;
const modeBtns = [...document.querySelectorAll<HTMLButtonElement>("[data-mode]")];

type Vec = { x: number; y: number };
type Ell = { x: number; y: number; rx: number; ry: number };
const TAU = Math.PI * 2;
/** 넓히는 폭 (위·좌·우) */
const E = 650;
const PAD = 480;
const C = { x: W / 2, y: (SEA_Y - E) / 2 };
const RX = W / 2 + E;
const RY = (SEA_Y + E) / 2;
/** 남쪽은 SEA_Y 아래까지 둥글게 그린 뒤 물가 줄로 잘라 해변을 만든다 */
const RY_S = RY + 120;

/** 오른쪽 위 (북동) 방향 */
const NE_A = Math.atan2(-E - C.y, W + E - C.x);
/** 해안 혹·만 (방향, 얼마나 밖으로(+)·안으로(-), 폭): 네모가 아닌 불규칙한 섬 */
const BUMPS: [number, number, number][] = [
  [NE_A, 900, 0.36], // 북동으로 크게 넓힌 땅
  [NE_A - 0.42, 380, 0.13], // 그 북쪽 곶
  [NE_A + 0.34, -150, 0.17], // 그 동쪽 만
  [NE_A - 0.78, -120, 0.2], // 북쪽 만
  [Math.PI + 0.45, 220, 0.16], // 서북 곶
  [Math.PI - 0.05, -120, 0.22], // 서쪽 만
  [0.35, 130, 0.14], // 동쪽 혹
];
const angDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** 마을 앞(0)에서 바깥(1)으로 */
const wildness = (x: number) => Math.max(0, Math.min(1, (Math.abs(x - 1050) - 700) / 500));
/** 남쪽 물가 출렁임 (마을 앞은 안쪽으로만 살짝: 선착장 지키기) */
const southWave = (x: number) => {
  const m = wildness(x);
  return m * (26 * Math.sin(x * 0.0045 + 1.1) + 12 * Math.sin(x * 0.013)) + (1 - m) * (-12 + 11 * Math.sin(x * 0.009 + 0.4));
};
/** 남쪽 풀밭 끝 출렁임 (마을 밖은 크게: 모래가 넓은 곳·좁은 곳) */
const lawnWave = (x: number) => {
  const m = wildness(x);
  return m * (-35 + 60 * Math.sin(x * 0.0032 + 0.6) + 24 * Math.sin(x * 0.0091 + 2.2)) + (1 - m) * (16 * Math.sin(x * 0.006 + 2) + 8 * Math.sin(x * 0.017 + 0.5));
};
/** 모래 폭 (각도별): 넓은 모래사장이 많고 군데군데 좁은 곳 */
const sandW = (a: number) => {
  const w = Math.max(80, Math.min(260, 175 + 70 * Math.sin(a * 3 + 0.9) + 40 * Math.sin(a * 7 + 2.3) + 18 * Math.sin(a * 13 + 0.4)));
  // 북동 넓힌 땅 · 서쪽은 해변도 넓게 (조금씩 들쭉날쭉)
  const ne = Math.max(Math.exp(-((angDiff(a, NE_A) / 0.55) ** 2)), Math.exp(-((angDiff(a, Math.PI) / 0.6) ** 2)));
  return w + (Math.max(w, 225 + 30 * Math.sin(a * 9 + 1.2)) - w) * ne;
};

type Inset = number | ((a: number) => number);
/** 해안선: 둥근 네모 + 출렁임 + 혹·만, 남쪽은 floor + wave 로 자른 해변. inset: 안쪽으로 */
/** 섬 가운데에서 물가까지 (각도별): 둥근 네모 + 출렁임 + 혹·만 */
function radius(a: number): number {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const ry = s < 0 ? RY : RY_S;
  const r = 1 / Math.pow(Math.pow(Math.abs(c) / RX, 4) + Math.pow(Math.abs(s) / ry, 4), 0.25);
  const calm = s > 0.25 ? Math.max(0, 1 - (s - 0.25) / 0.3) : 1;
  const wob = calm * (70 * Math.sin(a * 3 + 1.3) + 50 * Math.sin(a * 5 + 0.7) + 30 * Math.sin(a * 11 + 2.1) + 16 * Math.sin(a * 19));
  const bump = calm * BUMPS.reduce((n, [b, h, w]) => n + h * Math.exp(-((angDiff(a, b) / w) ** 2)), 0);
  return r + wob + bump;
}
/** 부드럽게 섞을 이웃 각도와 무게 */
const SMOOTH: [number, number][] = [[-0.09, 1], [-0.06, 2], [-0.03, 3], [0, 4], [0.03, 3], [0.06, 2], [0.09, 1]].map(([d, w]) => [d, w / 16]);
function coast(a: number, inset: Inset = 0, floor = SEA_Y - (typeof inset === "number" ? inset : 0), wave = southWave): Vec {
  const c = Math.cos(a);
  const s = Math.sin(a);
  // 둘레 반지름을 이웃 각도와 섞어 부드럽게 (모서리가 뾰족한 V 로 꺾이지 않게)
  const r = SMOOTH.reduce((n, [d, wt]) => n + wt * radius(a + d), 0);
  const k = r - (typeof inset === "number" ? inset : inset(a));
  const x = C.x + c * k;
  return { x, y: Math.min(C.y + s * k, floor + wave(x)) };
}
/** 풀밭 끝 (모래 안쪽) */
const lawnPt = (a: number, more = 0) => coast(a, (b) => sandW(b) + more, BEACH_Y - more, lawnWave);
function coastPath(inset = 0, at: (a: number) => Vec = (a) => coast(a, inset)) {
  ctx.beginPath();
  for (let i = 0; i <= 360; i++) {
    const p = at((i / 360) * TAU);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  }
  ctx.closePath();
}
/** 보이는 곳: 섬 둘레 + 바다 */
const VIEW = (() => {
  const pts = Array.from({ length: 360 }, (_, i) => coast((i / 360) * TAU, -80));
  const x0 = Math.min(...pts.map((p) => p.x)) - PAD;
  const y0 = Math.min(...pts.map((p) => p.y)) - PAD;
  return { x: x0, y: y0, w: Math.max(...pts.map((p) => p.x)) + PAD - x0, h: SEA_Y + PAD + 200 - y0 };
})();
/** 풀밭 안쪽인가 (more: 더 안쪽) */
const onLand = (p: Vec, more = 40) => {
  const q = lawnPt(Math.atan2(p.y - C.y, p.x - C.x), more);
  return Math.hypot(p.x - C.x, p.y - C.y) < Math.hypot(q.x - C.x, q.y - C.y);
};
/** 깊은 숲 한가운데 빈터의 큰 나무 (길 없음) */
const OLD_TREE = { x: 2050, y: 300, r: 170 };
/** 지금 마을 것만 (게임에 넣어 본 섬 땅은 빼고) */
const PATHS = ALL_PATHS.filter((r) => !GAME_PATHS.includes(r));
const PONDS = ALL_PONDS.slice(0, LILY_PONDS);
const TREES = ALL_TREES.filter((t) => t.x > 0 && t.x < W && t.y > 0 && Math.hypot(t.x - OLD_TREE.x, t.y - OLD_TREE.y) > OLD_TREE.r + 30);
const inEll = (p: Vec, e: Ell, k = 1) => e.rx > 0 && ((p.x - e.x) / (e.rx * k)) ** 2 + ((p.y - e.y) / (e.ry * k)) ** 2 < 1;

/** 꽃밭 연못 가운데 나무 섬 · 동쪽 물가에서 일자 다리 */
const LAKE = PONDS[0];
const ISLET = { x: LAKE.x + 10, y: LAKE.y - 5, r: 62 };
const LAKE_BRIDGE = { x0: ISLET.x + ISLET.r - 10, x1: LAKE.x + LAKE.rx + 30, y: ISLET.y };
/** 해안 쪽 한 점 (섬 가운데에서 p 쪽으로 해안선과 만나는 곳) */
const shore = (p: Vec, inset = 0) => coast(Math.atan2(p.y - C.y, p.x - C.x), inset);
/** 강: 북쪽 바다 → 숲 → 지금 강 → 남쪽 바다 */
const RIVER: Vec[] = [shore({ x: 1700, y: -2000 }, -120), { x: 1690, y: -330 }, { x: 1650, y: -40 }, ...RIVER_PTS.filter((p) => p.y >= 260), { x: 1520, y: SEA_Y + 120 }];
/** 해변 볼거리: 서 갯바위 · 북 잔교 · 동 야자 해변 */
const SEA_ROCKS = shore({ x: -1200, y: -260 }, -60);
const N_PIER = shore({ x: 420, y: -1200 }, 20);
const PALMS: Vec[] = [80, 230, 380, 530, 680].map((y, i) => shore({ x: 3500, y }, 45 + (i % 2) * 25));
/** 집터 세 곳 (빈 풀밭, 유저가 집·텃밭을 원하는 대로) */
const LOTS: (Ell & { name: string })[] = [
  { x: 640, y: -300, rx: 340, ry: 180, name: "북" },
  { x: -330, y: 1000, rx: 200, ry: 300, name: "서" },
  { x: 2530, y: 980, rx: 200, ry: 320, name: "동" },
];
/** 남서 해변: 난파선 */
const WRECK = { x: -380, y: 2010 };
/** 동쪽 해안에서 3시 방향(동쪽)으로 뻗은 방파제 · 끝에 등대 */
const LH = shore({ x: 4200, y: 1450 }, 60);
const BW_LEN = 420;

/** 북쪽: 꽃밭 길 → 북 집터 (세 섬에서는 다리로 바뀐다) */
const NORTH_PATH: Vec[] = [{ x: 690, y: 640 }, { x: 760, y: 220 }, { x: 560, y: -80 }, { x: 640, y: -200 }];
/** 새 길: 지금 길 끝에서 이어서 */
const NEW_PATHS: Vec[][] = [
  [{ x: 690, y: 640 }, { x: LAKE_BRIDGE.x1 + 20, y: ISLET.y + 60 }, { x: LAKE_BRIDGE.x1, y: ISLET.y }],
  // 북쪽: 꽃밭 길 → 북 집터 → 북쪽 잔교
  NORTH_PATH,
  [{ x: 640, y: -200 }, { x: 560, y: -420 }, { x: N_PIER.x + 35, y: N_PIER.y }],
  // 동쪽: 큰길 → 동 집터 → 등대
  [{ x: 2200, y: 1160 }, { x: 2530, y: 1150 }, { x: 2660, y: 1140 }],
  [{ x: 2530, y: 1150 }, { x: 2600, y: LH.y }, LH],
  // 서쪽: 큰길 → 서 집터
  [{ x: 0, y: 1150 }, { x: -300, y: 1150 }],
];

type Zone = Ell & { name: string; what: string; tag: "now" | "new" | "deco" | "lot" };
const ZONES: Zone[] = [
  { x: 1000, y: 1290, rx: 0, ry: 0, name: "지금 마을", what: "그대로", tag: "now" },
  { x: LAKE.x, y: LAKE.y - 150, rx: 0, ry: 0, name: "호수 섬", what: "꽃밭 연못 가운데 나무 · 일자 다리", tag: "deco" },
  { x: 2050, y: 150, rx: 700, ry: 600, name: "깊은 숲", what: "밤에만 사슴벌레·반딧불 · 버섯 줍기 · 빈터의 큰 나무", tag: "new" },
  ...LOTS.map((l) => ({ ...l, rx: 0, ry: 0, name: `집터 (${l.name})`, what: "빈 땅 · 집·텃밭을 원하는 자리에", tag: "lot" as const })),
  { x: SEA_ROCKS.x + 260, y: SEA_ROCKS.y - 190, rx: 0, ry: 0, name: "갯바위", what: "바위 끝 낚시터 · 돔·우럭 같은 바위 물고기", tag: "new" },
  { x: N_PIER.x + 330, y: N_PIER.y + 60, rx: 0, ry: 0, name: "북쪽 잔교", what: "밤낚시 명당 · 밤에만 오징어·갈치", tag: "new" },
  { x: PALMS[2].x - 260, y: PALMS[2].y, rx: 0, ry: 0, name: "야자 해변", what: "코코넛 줍기 · 떠밀려 온 병 편지 줍기", tag: "new" },
  { x: WRECK.x + 120, y: WRECK.y - 140, rx: 0, ry: 0, name: "난파선 해변", what: "삽으로 보물 파기", tag: "new" },
  { x: LH.x + BW_LEN / 2, y: LH.y - 300, rx: 0, ry: 0, name: "등대 곶", what: "등대 · 방파제", tag: "deco" },
];
const FOREST_ZONE = ZONES.find((z) => z.name === "깊은 숲")!;

/** 한 섬 · 세 섬 배치 (세 섬은 물길에 밀린 것만 옮긴다) */
type Layout = {
  lots: typeof LOTS; forest: Ell; oldTree: typeof OLD_TREE; paths: Vec[][]; zones: Zone[]; channels: Channel[];
  orchardDx: number; orchard?: { x: number; y: number; w: number; h: number };
};
const ONE: Layout = { lots: LOTS, forest: FOREST_ZONE, oldTree: OLD_TREE, paths: NEW_PATHS, zones: ZONES, channels: [], orchardDx: 0 };
const SPLIT = splitLayout(shore);
const THREE: Layout = {
  lots: LOTS.map((l) => (l.name === "북" ? { ...l, ...SPLIT.northLot } : l)),
  forest: { ...FOREST_ZONE, ...SPLIT.forest },
  oldTree: SPLIT.oldTree,
  paths: [...NEW_PATHS.filter((r) => r !== NORTH_PATH), ...SPLIT.paths],
  zones: [
    ...ZONES.map((z) => (z.name === "깊은 숲" ? { ...z, x: SPLIT.forest.x, y: SPLIT.forest.y } : z.name === "집터 (북)" ? { ...z, y: SPLIT.northLot.y } : z)),
    ...SPLIT.zones.map((z) => ({ ...z, rx: 0, ry: 0, tag: "new" as const })),
  ],
  channels: SPLIT.channels,
  orchardDx: SPLIT.orchardDx,
  orchard: SPLIT.orchard,
};
let split = location.hash === "#split";
const layout = () => (split ? THREE : ONE);

const circle = (x: number, y: number, r: number, c: string) => {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};

function line(pts: Vec[], w: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
}
function smooth(pts: Vec[], w: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const m = { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 };
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, m.x, m.y);
  }
  const l = pts[pts.length - 1];
  ctx.lineTo(l.x, l.y);
  ctx.stroke();
}
function tree(x: number, y: number, s: number, dark: boolean) {
  ctx.fillStyle = "rgba(60,90,40,0.25)";
  ctx.beginPath();
  ctx.ellipse(x + 6, y + 20 * s, 26 * s, 10 * s, 0, 0, TAU);
  ctx.fill();
  if (dark) {
    ctx.fillStyle = "#3f8a4f";
    ctx.beginPath();
    ctx.moveTo(x, y - 46 * s);
    ctx.lineTo(x + 26 * s, y + 14 * s);
    ctx.lineTo(x - 26 * s, y + 14 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    circle(x, y - 8 * s, 28 * s, "#6fbf5a");
    circle(x - 8 * s, y - 16 * s, 14 * s, "#8fd16f");
  }
}

function rock(x: number, y: number, s: number) {
  ctx.fillStyle = "#9b9389";
  ctx.beginPath();
  ctx.ellipse(x, y, 46 * s, 32 * s, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#b9b2a4";
  ctx.beginPath();
  ctx.ellipse(x - 10 * s, y - 10 * s, 26 * s, 16 * s, 0, 0, TAU);
  ctx.fill();
}
function lighthouse(x: number, y: number) {
  ctx.fillStyle = "#fffaf0";
  ctx.beginPath();
  ctx.moveTo(x - 30, y);
  ctx.lineTo(x - 18, y - 150);
  ctx.lineTo(x + 18, y - 150);
  ctx.lineTo(x + 30, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e07a5f";
  ctx.fillRect(x - 26, y - 60, 52, 24);
  ctx.fillRect(x - 21, y - 120, 42, 22);
  ctx.fillStyle = "#ffd86b";
  ctx.fillRect(x - 20, y - 180, 40, 30);
  ctx.fillStyle = "#e07a5f";
  ctx.beginPath();
  ctx.moveTo(x - 26, y - 180);
  ctx.lineTo(x, y - 210);
  ctx.lineTo(x + 26, y - 180);
  ctx.fill();
}
function label(n: number, name: string, x: number, y: number) {
  ctx.font = "bold 64px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = ctx.measureText(name).width;
  ctx.fillStyle = "rgba(255,250,240,0.92)";
  ctx.beginPath();
  ctx.roundRect(x - w / 2 - 70, y - 44, w + 110, 88, 44);
  ctx.fill();
  circle(x - w / 2 - 26, y, 30, "#62473e");
  ctx.fillStyle = "#fff";
  ctx.font = "bold 40px system-ui, sans-serif";
  ctx.fillText(String(n), x - w / 2 - 26, y + 2);
  ctx.fillStyle = "#62473e";
  ctx.font = "bold 64px system-ui, sans-serif";
  ctx.fillText(name, x + 18, y + 2);
}

function building(r: { x: number; y: number; w: number; h: number }, roof: string) {
  ctx.fillStyle = "rgba(60,40,20,0.2)";
  ctx.fillRect(r.x + 8, r.y + r.h - 6, r.w, 16);
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(r.x, r.y + r.h * 0.35, r.w, r.h * 0.65);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.roundRect(r.x - 10, r.y, r.w + 20, r.h * 0.42, 10);
  ctx.fill();
  ctx.fillStyle = "#a8703f";
  ctx.fillRect(r.x + r.w / 2 - 12, r.y + r.h - 34, 24, 34);
}

function spot(x: number, y: number) {
  circle(x, y, 44, "rgba(255,255,255,0.85)");
  ctx.font = "56px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🎣", x, y + 4);
}
function palm(x: number, y: number, s: number) {
  ctx.fillStyle = "rgba(120,90,40,0.22)";
  ctx.beginPath();
  ctx.ellipse(x + 20 * s, y + 6, 40 * s, 10 * s, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#a8703f";
  ctx.lineWidth = 11 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 16 * s, y - 50 * s, x + 6 * s, y - 100 * s);
  ctx.stroke();
  ctx.fillStyle = "#4fae5a";
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + 0.3;
    ctx.beginPath();
    ctx.ellipse(x + 6 * s + Math.cos(a) * 30 * s, y - 100 * s + Math.sin(a) * 14 * s, 34 * s, 10 * s, a, 0, TAU);
    ctx.fill();
  }
  circle(x + 6 * s, y - 94 * s, 7 * s, "#8a5a2c");
}
function wreck(x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.22);
  ctx.fillStyle = "#7a4f2c";
  ctx.beginPath();
  ctx.moveTo(-170, -30);
  ctx.lineTo(150, -40);
  ctx.lineTo(200, -5);
  ctx.lineTo(130, 50);
  ctx.lineTo(-140, 45);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5b3a20";
  for (let k = -130; k < 150; k += 46) ctx.fillRect(k, -36, 10, 82);
  ctx.strokeStyle = "#5b3a20";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(10, -36);
  ctx.lineTo(-20, -200);
  ctx.stroke();
  ctx.fillStyle = "rgba(240,230,210,0.85)";
  ctx.beginPath();
  ctx.moveTo(-18, -190);
  ctx.lineTo(70, -120);
  ctx.lineTo(-6, -90);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
function bigTree(x: number, y: number) {
  ctx.fillStyle = "rgba(40,70,30,0.3)";
  ctx.beginPath();
  ctx.ellipse(x + 14, y + 30, 120, 34, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#8a5a2c";
  ctx.fillRect(x - 22, y - 60, 44, 90);
  circle(x, y - 110, 100, "#3f8a4f");
  circle(x - 60, y - 80, 60, "#4f9f5c");
  circle(x + 64, y - 84, 62, "#4f9f5c");
  circle(x - 20, y - 150, 50, "#66b86a");
  for (let k = 0; k < 9; k++) circle(x - 80 + ((k * 53) % 170), y - 170 + ((k * 37) % 120), 6, "#fff7a8");
}
function bottle(x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.6);
  ctx.fillStyle = "rgba(120,200,170,0.9)";
  ctx.fillRect(-14, -6, 28, 12);
  ctx.fillRect(14, -3, 8, 6);
  ctx.fillStyle = "#fff";
  ctx.fillRect(-8, -3, 14, 6);
  ctx.restore();
}


/** 꺾인 선 pts 에서 m 안인가 */
const segNear = (p: Vec, pts: Vec[], m: number) =>
  pts.some((a, i) => {
    if (!i) return false;
    const b = pts[i - 1];
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const t = Math.max(0, Math.min(1, ((p.x - b.x) * dx + (p.y - b.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p.x - b.x - dx * t, p.y - b.y - dy * t) < m;
  });
/** 물길 (모래 둑까지) 위인가: 꺾인 선이라 굽은 곳은 조금 넉넉히 */
const inChannel = (p: Vec, chans: Channel[]) => chans.some((c) => segNear(p, c.pts, c.w / 2 + BANK + 50));

function render() {
  const L = layout();
  const dpr = devicePixelRatio || 1;
  const cw = canvas.clientWidth;
  const scale = cw / VIEW.w;
  canvas.style.height = `${Math.round(VIEW.h * scale)}px`;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(VIEW.h * scale * dpr);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, -VIEW.x * dpr * scale, -VIEW.y * dpr * scale);
  const rnd = seeded(11);
  const ell = (e: Ell, fill: string, k = 0) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + k, e.rx, e.ry, 0, 0, TAU);
    ctx.fill();
  };

  // 바다 · 물결
  const g = ctx.createRadialGradient(C.x, C.y, RY * 0.9, C.x, C.y, VIEW.w * 0.62);
  g.addColorStop(0, "#8fd6f5");
  g.addColorStop(1, "#3f86c4");
  ctx.fillStyle = g;
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 6;
  for (let k = 0; k < 90; k++) {
    const p = { x: VIEW.x + rnd() * VIEW.w, y: VIEW.y + rnd() * VIEW.h };
    if (Math.hypot(p.x - C.x, p.y - C.y) < Math.hypot(coast(Math.atan2(p.y - C.y, p.x - C.x), -170).x - C.x, coast(Math.atan2(p.y - C.y, p.x - C.x), -170).y - C.y)) continue;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  // 얕은 물 · 모래 · 풀밭
  coastPath(-70);
  ctx.fillStyle = "#b6ebfa";
  ctx.fill();
  coastPath(0);
  ctx.fillStyle = "#f3dfae";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.save();
  coastPath(0, (a) => lawnPt(a));
  ctx.clip();
  ctx.fillStyle = "#a9db7f";
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, SEA_Y - VIEW.y);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let y = VIEW.y; y < SEA_Y; y += 120) for (let x = VIEW.x + ((y / 120) % 2 ? 60 : 0); x < VIEW.x + VIEW.w; x += 120) ctx.fillRect(x, y, 60, 60);
  ell(L.forest, "rgba(40,110,60,0.22)");
  // 집터: 점선 테두리
  ctx.setLineDash([30, 20]);
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 10;
  for (const l of L.lots) {
    ell(l, "rgba(255,255,255,0.18)");
    ctx.beginPath();
    ctx.ellipse(l.x, l.y, l.rx, l.ry, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const flowers = ["#ff8fab", "#ffd166", "#ff6b8a", "#c3a6ff", "#ffffff"];
  for (let k = 0; k < 260; k++) circle(MEADOW.x + rnd() * MEADOW.w, MEADOW.y + rnd() * MEADOW.h, 7, flowers[k % flowers.length]);
  ctx.restore();

  // 물: 연못 · 강
  for (const p of PONDS) {
    ell({ ...p, rx: p.rx + 14, ry: p.ry + 14 }, "#cfc6b4");
    ell(p, "#79c6ee");
  }
  if (!split) {
    smooth(RIVER, RIVER_HW * 2 + 14, "#cfc6b4");
    smooth(RIVER, RIVER_HW * 2, "#79c6ee");
  }
  // 호수 섬 · 일자 다리
  circle(ISLET.x, ISLET.y, ISLET.r + 10, "#f3dfae");
  circle(ISLET.x, ISLET.y, ISLET.r, "#a9db7f");
  ctx.fillStyle = "#c48b55";
  ctx.fillRect(LAKE_BRIDGE.x0, LAKE_BRIDGE.y - 24, LAKE_BRIDGE.x1 - LAKE_BRIDGE.x0, 48);
  ctx.fillStyle = "#8f5f35";
  for (let x = LAKE_BRIDGE.x0; x < LAKE_BRIDGE.x1; x += 22) ctx.fillRect(x, LAKE_BRIDGE.y - 24, 4, 48);
  // 길 · 광장 · 빈터
  for (const r of [...PATHS, ...L.paths]) line(r, 50, "#e3c98f");
  for (const r of [...PATHS, ...L.paths]) line(r, 38, "#efdcae");
  circle(PLAZA.x, PLAZA.y, PLAZA.r + 8, "#e3c98f");
  circle(PLAZA.x, PLAZA.y, PLAZA.r, "#efdcae");
  circle(PLAZA.x, PLAZA.y, 24, "#ff9a5a");
  circle(L.oldTree.x, L.oldTree.y, L.oldTree.r, "#b9e08f");
  // 세 섬: 물길이 길을 끊고, 그 위로 아치 다리
  if (split) {
    drawChannels(ctx, L.channels, (inset) => coastPath(inset));
    for (const b of SPLIT.bridges) drawBridge(ctx, b);
  } else {
    for (const b of BRIDGES) {
      ctx.fillStyle = "#c48b55";
      ctx.fillRect(b.x - RIVER_HW - 20, b.y - 28, (RIVER_HW + 20) * 2, 56);
      ctx.fillStyle = "#8f5f35";
      ctx.fillRect(b.x - RIVER_HW - 24, b.y - 32, (RIVER_HW + 24) * 2, 8);
      ctx.fillRect(b.x - RIVER_HW - 24, b.y + 24, (RIVER_HW + 24) * 2, 8);
    }
  }
  // 북쪽 잔교 (해변에서 바다로)
  ctx.fillStyle = "#c48b55";
  ctx.fillRect(N_PIER.x, N_PIER.y - 300, 70, 300);
  ctx.fillRect(N_PIER.x - 50, N_PIER.y - 370, 170, 80);
  circle(N_PIER.x + 35, N_PIER.y - 390, 16, "#ffd86b");
  // 선착장 · 서쪽 판자길 · 등대 방파제
  ctx.fillStyle = "#c48b55";
  ctx.fillRect(PIER.x, PIER.top, PIER.w, PIER.end.y - PIER.top);
  ctx.fillRect(PIER.end.x, PIER.end.y, PIER.end.w, PIER.end.h);
  for (const r of [WEST_PIER.stem, WEST_PIER.link]) ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillRect(LH.x - 20, LH.y - 25, BW_LEN, 50);

  // 그림 (앞뒤 y 순)
  const items: { y: number; draw: () => void }[] = [];
  for (const [r, c] of [[SHOP, "#ff8f8f"], [HALL, "#c3a6ff"], [PETSHOP, "#ff9db5"], [COSTUME, "#b48ce0"], [BOATSHOP, "#6fb7e0"]] as const) items.push({ y: r.y + r.h, draw: () => building(r, c) });
  for (const t0 of TREES) {
    // 세 섬: 과수원은 물길 건너 동쪽 섬으로, 물길·큰 나무 빈터에 걸린 나무는 뺀다
    const t = t0.kind === 2 ? { ...t0, x: t0.x + L.orchardDx } : t0;
    if (inChannel(t, L.channels) || (split && Math.hypot(t.x - L.oldTree.x, t.y - L.oldTree.y) < L.oldTree.r + 30)) continue;
    items.push({ y: t.y, draw: () => (t.kind === 2 ? (tree(t.x, t.y, 0.8, false), circle(t.x - 8, t.y - 10, 6, "#ff6b6b")) : tree(t.x, t.y, t.s * 0.75, t.kind === 1)) });
  }
  items.push({ y: ISLET.y + 10, draw: () => tree(ISLET.x, ISLET.y + 10, 1.25, false) });
  items.push({ y: L.oldTree.y, draw: () => bigTree(L.oldTree.x, L.oldTree.y) });
  if (split) for (const b of SPLIT.boats) items.push({ y: b.y, draw: () => drawBoat(ctx, b.x, b.y, b.s, b.f) });
  // 갯바위
  for (const [dx, dy, s] of [[0, 0, 1.4], [-120, 60, 1.1], [-60, -110, 1.2], [-210, -20, 0.9], [60, 110, 0.9]] as const) items.push({ y: SEA_ROCKS.y + dy, draw: () => rock(SEA_ROCKS.x + dx, SEA_ROCKS.y + dy, s) });
  // 낚시 명당 표시
  for (const f of [{ x: SEA_ROCKS.x - 260, y: SEA_ROCKS.y - 40 }, { x: N_PIER.x + 35, y: N_PIER.y - 470 }]) items.push({ y: f.y, draw: () => spot(f.x, f.y) });
  // 해변: 난파선 · 야자수 · 병 편지 · 등대
  items.push({ y: WRECK.y, draw: () => wreck(WRECK.x, WRECK.y) });
  for (const x of [-560, -40, 130]) {
    const y = BEACH_Y + 30 + rnd() * 30;
    const s = 0.9 + rnd() * 0.3;
    items.push({ y, draw: () => palm(x, y, s) });
  }
  // 동쪽 야자 해변
  for (const p of PALMS) {
    const s = 0.95 + rnd() * 0.25;
    items.push({ y: p.y, draw: () => palm(p.x, p.y, s) });
  }
  for (const [dx, dy] of [[-30, 90], [10, 420]]) items.push({ y: PALMS[0].y + dy, draw: () => bottle(PALMS[0].x + dx, PALMS[0].y + dy) });
  items.push({ y: LH.y + 20, draw: () => lighthouse(LH.x + BW_LEN - 50, LH.y + 20) });

  // 새 나무: 숲은 빽빽하게, 나머지 넓힌 땅은 듬성듬성 (길·물·집터·빈터 피해서)
  const oldLand = (p: Vec) => p.x > 0 && p.x < W && p.y > 0;
  const orch = L.orchard;
  const keepClear = (p: Vec) =>
    Math.hypot(p.x - L.oldTree.x, p.y - L.oldTree.y) < L.oldTree.r + 30 ||
    L.lots.some((l) => inEll(p, l, 1.05)) ||
    (split ? inChannel(p, L.channels) : segNear(p, RIVER, RIVER_HW + 60)) || [...PATHS, ...L.paths].some((r) => segNear(p, r, 60)) ||
    (orch !== undefined && p.x > orch.x && p.x < orch.x + orch.w && p.y > orch.y && p.y < orch.y + orch.h) ||
    PONDS.some((o) => inEll(p, o, 1.25)) || p.y > BEACH_Y - 60;
  for (let k = 0; k < 2800; k++) {
    const p = { x: VIEW.x + rnd() * VIEW.w, y: VIEW.y + rnd() * (BEACH_Y - VIEW.y) };
    if (!onLand(p) || keepClear(p)) continue;
    const deep = inEll(p, L.forest) || inEll(p, FOREST);
    if (oldLand(p) && !inEll(p, FOREST)) continue;
    if (!deep && rnd() > 0.2) continue;
    const s = 0.85 + rnd() * 0.45;
    const dark = deep ? rnd() > 0.25 : rnd() > 0.7;
    items.push({ y: p.y, draw: () => tree(p.x, p.y, s, dark) });
  }
  for (const it of items.sort((a, b) => a.y - b.y)) it.draw();

  if (split) for (const s of SPLIT.islands) islandName(ctx, s.name, s.x, s.y);
  L.zones.forEach((z, i) => label(i + 1, z.name, z.x, z.y - z.ry * 0.2));

  ctx.strokeStyle = "rgba(98,71,62,0.45)";
  ctx.lineWidth = 10;
  ctx.setLineDash([36, 22]);
  ctx.strokeRect(0, 0, W, BEACH_Y);
  ctx.setLineDash([]);

  const size = `섬 약 ${RX * 2}×${RY * 2} (지금 땅의 약 ${(((W + E * 2) * (BEACH_Y + E)) / (W * BEACH_Y)).toFixed(1)}배)`;
  stats.textContent = split
    ? `${size} · 물길 폭 남북 ${NS_W} · 동서 ${WE_W} (가장 큰 배 344×122) · 다리 ${SPLIT.bridges.length}곳 · 점선 = 지금 땅`
    : `${size} · 끝에서 끝까지 걸어서 약 ${Math.round((RX * 2) / WALK_SPEED)}초 · 점선 = 지금 땅`;
  zoneList.replaceChildren(
    ...L.zones.map((z) => {
      const li = document.createElement("li");
      const b = document.createElement("b");
      b.textContent = `${z.name}${z.tag === "new" ? " · 새로" : z.tag === "deco" ? " · 꾸밈" : ""}`;
      li.append(b, ` ${z.what}`);
      return li;
    }),
  );
  for (const b of modeBtns) b.setAttribute("aria-pressed", String((b.dataset.mode === "split") === split));
}

for (const b of modeBtns) {
  b.onclick = () => {
    split = b.dataset.mode === "split";
    history.replaceState(null, "", split ? "#split" : location.pathname);
    render();
  };
}
addEventListener("resize", render);
render();
