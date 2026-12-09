import { W, WALK_SPEED } from "../../games/fish/src/types";
import {
  BEACH_Y, BOATSHOP, BRIDGES, COSTUME, FOREST, HALL, MEADOW, PATHS, PETSHOP, PIER, PLAZA, PONDS, RIVER_HW, RIVER_PTS, SEA_Y, seeded, SHOP, TREES, WEST_PIER,
} from "../../games/fish/src/world";

/**
 * 섬 지도 시안 (새로 그린 그림, 게임 그림 아님):
 * 지금 본섬 배치는 그대로, 위·왼쪽·오른쪽으로만 땅을 넓혀 둥근 섬으로.
 * 물 흐름 하나: 산 위 호수 → 폭포 → 숲 속 강 → 남쪽 바다.
 * 구역마다 "여기서만 잡히는 것"은 지형이 정한다 (물고기·곤충·줍기 사는 곳). 직접 만드는 곳은 동굴 하나.
 * 집·텃밭은 정해진 마을 없이 위·왼쪽·오른쪽 세 집터에 유저가 원하는 대로.
 */
const canvas = document.querySelector<HTMLCanvasElement>("#map")!;
const ctx = canvas.getContext("2d")!;
const stats = document.querySelector<HTMLElement>("#stats")!;
const zoneList = document.querySelector<HTMLOListElement>("#zones")!;

type Vec = { x: number; y: number };
type Ell = { x: number; y: number; rx: number; ry: number };
const TAU = Math.PI * 2;
/** 넓히는 폭 (위·좌·우): 땅이 약 3배 */
const E = 1050;
const PAD = 480;
const C = { x: W / 2, y: (SEA_Y - E) / 2 };
const RX = W / 2 + E;
const RY = (SEA_Y + E) / 2;
const SAND = 100;
const VIEW = { x: -E - PAD, y: -E - PAD, w: W + E * 2 + PAD * 2, h: SEA_Y + E + PAD * 2 + 200 };

/** 해안선: 둥근 네모 + 출렁임 (남쪽 해변은 곧게). inset: 안쪽으로 */
function coast(a: number, inset = 0): Vec {
  const n = 4;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const r = 1 / Math.pow(Math.pow(Math.abs(c) / RX, n) + Math.pow(Math.abs(s) / RY, n), 1 / n);
  const calm = s > 0.55 ? 0.15 : 1;
  const wob = calm * (50 * Math.sin(a * 5 + 0.7) + 30 * Math.sin(a * 11 + 2.1) + 16 * Math.sin(a * 19));
  const k = r + wob - inset;
  return { x: C.x + c * k, y: C.y + s * k };
}
function coastPath(inset = 0) {
  ctx.beginPath();
  for (let i = 0; i <= 360; i++) {
    const p = coast((i / 360) * TAU, inset);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  }
  ctx.closePath();
}
const onLand = (p: Vec, inset = SAND + 40) => {
  const q = coast(Math.atan2(p.y - C.y, p.x - C.x), inset);
  return Math.hypot(p.x - C.x, p.y - C.y) < Math.hypot(q.x - C.x, q.y - C.y);
};
const inEll = (p: Vec, e: Ell, k = 1) => e.rx > 0 && ((p.x - e.x) / (e.rx * k)) ** 2 + ((p.y - e.y) / (e.ry * k)) ** 2 < 1;

/** 산 위 호수 (높은 땅) → 폭포 → 웅덩이 → 지금 강 */
const PLATEAU: Ell = { x: 1680, y: -660, rx: 600, ry: 330 };
const HIGH_LAKE: Ell = { x: 1680, y: -700, rx: 400, ry: 200 };
const FALL = { x: 1690, top: -520, pool: { x: 1690, y: -300, rx: 120, ry: 65 } };
const RIVER: Vec[] = [{ x: 1690, y: -300 }, { x: 1650, y: -40 }, ...RIVER_PTS.slice(1), { x: 1520, y: SEA_Y + 120 }];
/** 꽃밭 연못 가운데 나무 섬 · 동쪽 물가에서 일자 다리 */
const LAKE = PONDS[0];
const ISLET = { x: LAKE.x + 10, y: LAKE.y - 5, r: 62 };
const LAKE_BRIDGE = { x0: ISLET.x + ISLET.r - 10, x1: LAKE.x + LAKE.rx + 30, y: ISLET.y };
/** 숲 속 빈터의 큰 나무 */
const OLD_TREE = { x: 2350, y: -200, r: 170 };
/** 북서 바위 언덕 · 동굴 입구 */
const ROCKS: Ell = { x: -620, y: -230, rx: 470, ry: 280 };
const CAVE = { x: -470, y: 30 };
/** 해안 쪽 한 점 (섬 가운데에서 p 쪽으로 해안선과 만나는 곳) */
const shore = (p: Vec, inset = 0) => coast(Math.atan2(p.y - C.y, p.x - C.x), inset);
/** 해변 볼거리: 서 갯바위 · 북 잔교 · 북동 작은 섬 (모래톱 길) · 동 야자 해변 */
const SEA_ROCKS = shore({ x: -1200, y: -260 }, -60);
const N_PIER = shore({ x: 420, y: -1200 }, 20);
const NE_CORNER = shore({ x: 3400, y: -1200 }, 30);
const TIDE_ISLE = { x: NE_CORNER.x + 260, y: NE_CORNER.y - 240, r: 150 };
const PALMS: Vec[] = [80, 230, 380, 530, 680].map((y, i) => shore({ x: 3500, y }, 45 + (i % 2) * 25));
/** 집터 세 곳 (빈 풀밭, 유저가 집·텃밭을 원하는 대로) */
const LOTS: (Ell & { name: string })[] = [
  { x: 640, y: -520, rx: 400, ry: 260, name: "북" },
  { x: -560, y: 1000, rx: 390, ry: 330, name: "서" },
  { x: 2760, y: 980, rx: 380, ry: 400, name: "동" },
];
/** 남서 해변: 난파선 · 조수 웅덩이 */
const WRECK = { x: -690, y: 2010 };
const TIDE: Vec[] = [{ x: -330, y: 2020 }, { x: -170, y: 2060 }, { x: -440, y: 2080 }];

/** 새 길: 지금 길 끝에서 이어서 */
const NEW_PATHS: Vec[][] = [
  [{ x: 690, y: 640 }, { x: LAKE_BRIDGE.x1 + 20, y: ISLET.y + 60 }, { x: LAKE_BRIDGE.x1, y: ISLET.y }],
  // 북쪽: 꽃밭 길 → 북 집터 → 바위 언덕 동굴
  [{ x: 690, y: 640 }, { x: 760, y: 220 }, { x: 560, y: -120 }, { x: 640, y: -300 }],
  [{ x: 560, y: -120 }, { x: 100, y: -40 }, { x: CAVE.x + 60, y: CAVE.y + 60 }],
  [{ x: 640, y: -300 }, { x: 560, y: -700 }, { x: N_PIER.x + 35, y: N_PIER.y }],
  // 숲: 숲길 끝 → 큰 나무 / 폭포 웅덩이
  [{ x: 2200, y: 660 }, { x: 2270, y: 260 }, { x: 2330, y: -20 }],
  [{ x: 2270, y: 260 }, { x: 1940, y: 0 }, { x: 1860, y: -280 }],
  // 동쪽: 큰길 → 동 집터 → 등대
  [{ x: 2200, y: 1160 }, { x: 2700, y: 1150 }, { x: 3060, y: 1130 }],
  [{ x: 2900, y: 1145 }, { x: 2980, y: 1500 }, { x: 3060, y: 1820 }],
  // 서쪽: 큰길 → 서 집터 · 해변 난파선
  [{ x: 0, y: 1150 }, { x: -380, y: 1150 }, { x: -560, y: 1150 }],
  [{ x: -380, y: 1150 }, { x: -440, y: 1550 }, { x: -480, y: 1900 }],
];

type Zone = Ell & { name: string; what: string; tag: "now" | "new" | "deco" | "lot" };
const ZONES: Zone[] = [
  { x: 1000, y: 1290, rx: 0, ry: 0, name: "지금 마을", what: "그대로", tag: "now" },
  { x: LAKE.x, y: LAKE.y - 150, rx: 0, ry: 0, name: "호수 섬", what: "꽃밭 연못 가운데 나무 · 일자 다리", tag: "deco" },
  { x: HIGH_LAKE.x, y: HIGH_LAKE.y - 90, rx: 0, ry: 0, name: "산 위 호수", what: "송어·산천어 같은 찬물 물고기 · 물가 잠자리", tag: "new" },
  { x: FALL.x + 260, y: FALL.pool.y - 40, rx: 0, ry: 0, name: "폭포", what: "폭포 웅덩이에서만 낚이는 희귀 물고기 1~2종", tag: "new" },
  { x: 2050, y: 150, rx: 700, ry: 600, name: "깊은 숲", what: "밤에만 사슴벌레·반딧불 · 버섯 줍기 · 빈터의 큰 나무", tag: "new" },
  { x: ROCKS.x, y: ROCKS.y - 110, rx: 0, ry: 0, name: "바위 언덕 · 동굴", what: "바위 곤충 · 돌 깨기 · 동굴 안(따로 된 지하 지도): 광석·보석, 동굴 물고기, 박쥐", tag: "new" },
  ...LOTS.map((l) => ({ ...l, rx: 0, ry: 0, name: `집터 (${l.name})`, what: "빈 땅 · 집·텃밭을 원하는 자리에", tag: "lot" as const })),
  { x: SEA_ROCKS.x + 60, y: SEA_ROCKS.y - 190, rx: 0, ry: 0, name: "갯바위", what: "바위 끝 낚시터 · 돔·우럭 같은 바위 물고기", tag: "new" },
  { x: N_PIER.x + 330, y: N_PIER.y + 60, rx: 0, ry: 0, name: "북쪽 잔교", what: "밤낚시 명당 · 밤에만 오징어·갈치", tag: "new" },
  { x: TIDE_ISLE.x - 60, y: TIDE_ISLE.y - 200, rx: 0, ry: 0, name: "작은 섬", what: "모래톱 길로 걸어서 · 여기서만 희귀 소라·조개 줍기", tag: "new" },
  { x: PALMS[2].x - 260, y: PALMS[2].y, rx: 0, ry: 0, name: "야자 해변", what: "코코넛 줍기 · 떠밀려 온 병 편지 줍기", tag: "new" },
  { x: -520, y: 1995, rx: 0, ry: 0, name: "난파선 해변", what: "삽으로 보물 파기 · 조수 웅덩이에서 게·불가사리 (잠자리채)", tag: "new" },
  { x: 3000, y: 1700, rx: 0, ry: 0, name: "등대 곶", what: "방파제 끝에서만 큰 바닷고기", tag: "new" },
];
const FOREST_ZONE = ZONES[4];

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
function tidePool(x: number, y: number) {
  rock(x - 40, y - 8, 0.7);
  rock(x + 46, y - 4, 0.6);
  ctx.fillStyle = "#7fd0ee";
  ctx.beginPath();
  ctx.ellipse(x, y + 18, 54, 26, 0, 0, TAU);
  ctx.fill();
  circle(x - 14, y + 16, 7, "#ff8a5c");
  ctx.fillStyle = "#ffb35c";
  ctx.font = "bold 22px system-ui";
  ctx.fillText("★", x + 18, y + 22);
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
function cave(x: number, y: number) {
  ctx.fillStyle = "#857c71";
  ctx.beginPath();
  ctx.ellipse(x, y, 170, 120, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#3a2e26";
  ctx.beginPath();
  ctx.ellipse(x, y, 60, 70, 0, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = "#a8703f";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(x - 62, y);
  ctx.lineTo(x - 62, y - 70);
  ctx.lineTo(x + 62, y - 70);
  ctx.lineTo(x + 62, y);
  ctx.stroke();
  line([{ x: x - 30, y }, { x: x - 30, y: y + 90 }], 6, "#7a6a5c");
  line([{ x: x + 30, y }, { x: x + 30, y: y + 90 }], 6, "#7a6a5c");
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


function render() {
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
  // 작은 섬 둘레 얕은 물 · 걸어서 건너는 모래톱
  circle(TIDE_ISLE.x, TIDE_ISLE.y, TIDE_ISLE.r + 70, "#b6ebfa");
  line([NE_CORNER, TIDE_ISLE], 150, "#b6ebfa");
  line([NE_CORNER, TIDE_ISLE], 90, "#f3dfae");
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 6;
  for (let k = 0; k < 90; k++) {
    const p = { x: VIEW.x + rnd() * VIEW.w, y: VIEW.y + rnd() * VIEW.h };
    if (onLand(p, -170)) continue;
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
  coastPath(SAND);
  ctx.clip();
  ctx.fillStyle = "#a9db7f";
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, BEACH_Y - VIEW.y);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let y = VIEW.y; y < BEACH_Y; y += 120) for (let x = VIEW.x + ((y / 120) % 2 ? 60 : 0); x < VIEW.x + VIEW.w; x += 120) ctx.fillRect(x, y, 60, 60);
  ell(FOREST_ZONE, "rgba(40,110,60,0.22)");
  // 높은 땅 두 곳 (앞쪽 흙벽): 바위 언덕, 산 위 호수
  ell(ROCKS, "#8c7a68", 60);
  ell(ROCKS, "#b3aa9c");
  ell(PLATEAU, "#9c7a58", 60);
  ell(PLATEAU, "#94cc6c");
  // 집터: 점선 테두리
  ctx.setLineDash([30, 20]);
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 10;
  for (const l of LOTS) {
    ell(l, "rgba(255,255,255,0.18)");
    ctx.beginPath();
    ctx.ellipse(l.x, l.y, l.rx, l.ry, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const flowers = ["#ff8fab", "#ffd166", "#ff6b8a", "#c3a6ff", "#ffffff"];
  for (let k = 0; k < 260; k++) circle(MEADOW.x + rnd() * MEADOW.w, MEADOW.y + rnd() * MEADOW.h, 7, flowers[k % flowers.length]);
  ctx.restore();

  // 물: 연못 · 산 위 호수 · 폭포 · 강
  for (const p of PONDS) {
    ell({ ...p, rx: p.rx + 14, ry: p.ry + 14 }, "#cfc6b4");
    ell(p, "#79c6ee");
  }
  ell({ ...HIGH_LAKE, rx: HIGH_LAKE.rx + 16, ry: HIGH_LAKE.ry + 16 }, "#cfc6b4");
  ell(HIGH_LAKE, "#6bbbe8");
  smooth(RIVER, RIVER_HW * 2 + 14, "#cfc6b4");
  smooth(RIVER, RIVER_HW * 2, "#79c6ee");
  ell(FALL.pool, "#79c6ee");
  const fg = ctx.createLinearGradient(0, FALL.top, 0, FALL.pool.y);
  fg.addColorStop(0, "#e9f8ff");
  fg.addColorStop(1, "#9fdcf5");
  ctx.fillStyle = fg;
  ctx.fillRect(FALL.x - 50, FALL.top, 100, FALL.pool.y - FALL.top);
  for (let k = 0; k < 8; k++) circle(FALL.pool.x - 60 + k * 17, FALL.pool.y - 10 + (k % 2) * 10, 13, "rgba(255,255,255,0.85)");
  // 호수 섬 · 일자 다리
  circle(ISLET.x, ISLET.y, ISLET.r + 10, "#f3dfae");
  circle(ISLET.x, ISLET.y, ISLET.r, "#a9db7f");
  ctx.fillStyle = "#c48b55";
  ctx.fillRect(LAKE_BRIDGE.x0, LAKE_BRIDGE.y - 24, LAKE_BRIDGE.x1 - LAKE_BRIDGE.x0, 48);
  ctx.fillStyle = "#8f5f35";
  for (let x = LAKE_BRIDGE.x0; x < LAKE_BRIDGE.x1; x += 22) ctx.fillRect(x, LAKE_BRIDGE.y - 24, 4, 48);
  // 길 · 광장 · 빈터
  for (const r of [...PATHS, ...NEW_PATHS]) line(r, 50, "#e3c98f");
  for (const r of [...PATHS, ...NEW_PATHS]) line(r, 38, "#efdcae");
  circle(PLAZA.x, PLAZA.y, PLAZA.r + 8, "#e3c98f");
  circle(PLAZA.x, PLAZA.y, PLAZA.r, "#efdcae");
  circle(PLAZA.x, PLAZA.y, 24, "#ff9a5a");
  circle(OLD_TREE.x, OLD_TREE.y, OLD_TREE.r, "#b9e08f");
  for (const b of BRIDGES) {
    ctx.fillStyle = "#c48b55";
    ctx.fillRect(b.x - RIVER_HW - 20, b.y - 28, (RIVER_HW + 20) * 2, 56);
    ctx.fillStyle = "#8f5f35";
    ctx.fillRect(b.x - RIVER_HW - 24, b.y - 32, (RIVER_HW + 24) * 2, 8);
    ctx.fillRect(b.x - RIVER_HW - 24, b.y + 24, (RIVER_HW + 24) * 2, 8);
  }
  // 작은 섬
  circle(TIDE_ISLE.x, TIDE_ISLE.y, TIDE_ISLE.r, "#f3dfae");
  circle(TIDE_ISLE.x - 10, TIDE_ISLE.y - 10, TIDE_ISLE.r - 55, "#a9db7f");
  for (let k = 0; k < 7; k++) circle(TIDE_ISLE.x - 90 + k * 30, TIDE_ISLE.y + 100 - (k % 2) * 16, 8, "#fff3d1");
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
  ctx.fillRect(3080, 1900, 50, 360);

  // 그림 (앞뒤 y 순)
  const items: { y: number; draw: () => void }[] = [];
  for (const [r, c] of [[SHOP, "#ff8f8f"], [HALL, "#c3a6ff"], [PETSHOP, "#ff9db5"], [COSTUME, "#b48ce0"], [BOATSHOP, "#6fb7e0"]] as const) items.push({ y: r.y + r.h, draw: () => building(r, c) });
  for (const t of TREES) items.push({ y: t.y, draw: () => (t.kind === 2 ? (tree(t.x, t.y, 0.8, false), circle(t.x - 8, t.y - 10, 6, "#ff6b6b")) : tree(t.x, t.y, t.s * 0.75, t.kind === 1)) });
  items.push({ y: ISLET.y + 10, draw: () => tree(ISLET.x, ISLET.y + 10, 1.25, false) });
  items.push({ y: OLD_TREE.y, draw: () => bigTree(OLD_TREE.x, OLD_TREE.y) });
  items.push({ y: CAVE.y, draw: () => cave(CAVE.x, CAVE.y) });
  for (let i = 0; i < 16; i++) {
    const a = rnd() * TAU;
    const r = 0.3 + rnd() * 0.6;
    const x = ROCKS.x + Math.cos(a) * ROCKS.rx * r;
    const y = ROCKS.y + Math.sin(a) * ROCKS.ry * r;
    const s = 0.7 + rnd() * 0.6;
    if (Math.hypot(x - CAVE.x, y - CAVE.y) < 200) continue;
    items.push({ y, draw: () => rock(x, y, s) });
  }
  // 갯바위 (바위 언덕이 바다로 이어진 끝)
  for (const [dx, dy, s] of [[0, 0, 1.4], [-120, 60, 1.1], [-60, -110, 1.2], [-210, -20, 0.9], [60, 110, 0.9]] as const) items.push({ y: SEA_ROCKS.y + dy, draw: () => rock(SEA_ROCKS.x + dx, SEA_ROCKS.y + dy, s) });
  // 낚시 명당 표시
  for (const f of [{ x: SEA_ROCKS.x - 260, y: SEA_ROCKS.y - 40 }, { x: N_PIER.x + 35, y: N_PIER.y - 470 }, { x: 3105, y: 2330 }]) items.push({ y: f.y, draw: () => spot(f.x, f.y) });
  items.push({ y: TIDE_ISLE.y, draw: () => palm(TIDE_ISLE.x + 20, TIDE_ISLE.y, 1.1) });
  // 해변: 난파선 · 조수 웅덩이 · 야자수 · 병 편지 · 등대
  items.push({ y: WRECK.y, draw: () => wreck(WRECK.x, WRECK.y) });
  for (const t of TIDE) items.push({ y: t.y, draw: () => tidePool(t.x, t.y) });
  for (const x of [-920, -40, 130]) {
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
  items.push({ y: 1880, draw: () => lighthouse(3105, 1880) });

  // 새 나무: 숲은 빽빽하게, 나머지 넓힌 땅은 듬성듬성 (길·물·집터·빈터 피해서)
  const segNear = (p: Vec, pts: Vec[], m: number) =>
    pts.some((a, i) => {
      if (!i) return false;
      const b = pts[i - 1];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const t = Math.max(0, Math.min(1, ((p.x - b.x) * dx + (p.y - b.y) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(p.x - b.x - dx * t, p.y - b.y - dy * t) < m;
    });
  const oldLand = (p: Vec) => p.x > 0 && p.x < W && p.y > 0;
  const keepClear = (p: Vec) =>
    Math.hypot(p.x - OLD_TREE.x, p.y - OLD_TREE.y) < OLD_TREE.r + 30 ||
    inEll(p, HIGH_LAKE, 1.25) || inEll(p, FALL.pool, 1.8) || inEll(p, ROCKS, 1.05) || LOTS.some((l) => inEll(p, l, 1.05)) ||
    Math.abs(p.x - FALL.x) < 90 && p.y > FALL.top - 40 && p.y < FALL.pool.y ||
    segNear(p, RIVER, RIVER_HW + 60) || [...PATHS, ...NEW_PATHS].some((r) => segNear(p, r, 60)) ||
    PONDS.some((o) => inEll(p, o, 1.25)) || p.y > BEACH_Y - 60;
  for (let k = 0; k < 2800; k++) {
    const p = { x: -E + rnd() * (W + E * 2), y: -E + rnd() * (BEACH_Y + E) };
    if (!onLand(p) || keepClear(p)) continue;
    const deep = inEll(p, FOREST_ZONE) || inEll(p, FOREST) || inEll(p, PLATEAU);
    if (oldLand(p) && !inEll(p, FOREST)) continue;
    if (!deep && rnd() > 0.2) continue;
    const s = 0.85 + rnd() * 0.45;
    const dark = deep ? rnd() > 0.25 : rnd() > 0.7;
    items.push({ y: p.y, draw: () => tree(p.x, p.y, s, dark) });
  }
  for (const it of items.sort((a, b) => a.y - b.y)) it.draw();

  ZONES.forEach((z, i) => label(i + 1, z.name, z.x, z.y - z.ry * 0.2));

  ctx.strokeStyle = "rgba(98,71,62,0.45)";
  ctx.lineWidth = 10;
  ctx.setLineDash([36, 22]);
  ctx.strokeRect(0, 0, W, BEACH_Y);
  ctx.setLineDash([]);

  stats.textContent = `섬 약 ${RX * 2}×${RY * 2} (지금 땅의 약 3배) · 끝에서 끝까지 걸어서 약 ${Math.round((RX * 2) / WALK_SPEED)}초 · 점선 = 지금 땅`;
}

zoneList.replaceChildren(
  ...ZONES.map((z) => {
    const li = document.createElement("li");
    const b = document.createElement("b");
    b.textContent = `${z.name}${z.tag === "new" ? " · 새로" : z.tag === "deco" ? " · 꾸밈" : ""}`;
    li.append(b, ` ${z.what}`);
    return li;
  }),
);
addEventListener("resize", render);
render();
