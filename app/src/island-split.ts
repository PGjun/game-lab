import type { Vec } from "../../games/fish/src/types";
import { SEA_Y } from "../../games/fish/src/world";

/**
 * 세 섬 시안 (섬 지도 시안의 "세 섬"):
 * 강을 넓힌 남북 물길과 서쪽 바다에서 들어오는 물길이 섬 북쪽에서 만나
 * 땅을 마을 섬 · 북쪽 섬 · 동쪽 섬으로 나눈다. 배는 물길로 섬 사이를 지나고,
 * 다리는 높은 아치라서 배가 그 밑으로 간다.
 */
/** 물 폭: 남북은 가장 큰 배(가로 344)가 지나게, 동서는 가장 큰 배(세로 122) 둘이 비켜 가게 */
export const NS_W = 400;
export const WE_W = 260;
/** 물길 양옆 모래 폭 */
export const BANK = 60;

export type Channel = { w: number; pts: Vec[] };
type Bridge = { a: Vec; b: Vec };
type Shore = (p: Vec, inset?: number) => Vec;

/** shore: 섬 가운데에서 p 쪽 물가 (inset 이 음수면 바다 쪽으로) */
export function splitLayout(shore: Shore) {
  /** 두 물길이 만나는 곳 */
  const meet = { x: 1700, y: 95 };
  const channels: Channel[] = [
    {
      w: NS_W,
      pts: [
        shore({ x: 1700, y: -2000 }, -320), { x: 1560, y: -450 }, { x: 1670, y: -180 }, meet, { x: 1730, y: 270 }, { x: 1840, y: 560 },
        { x: 1840, y: 860 }, { x: 1830, y: 1120 }, { x: 1830, y: 1420 }, { x: 1860, y: 1700 }, { x: 1840, y: 1960 }, { x: 1780, y: SEA_Y + 400 },
      ],
    },
    { w: WE_W, pts: [shore({ x: -1600, y: 500 }, -320), { x: -750, y: 360 }, { x: -300, y: 220 }, { x: 200, y: 90 }, { x: 800, y: 60 }, { x: 1400, y: 75 }, meet] },
  ];
  const bridges: Bridge[] = [
    { a: { x: 1570, y: 700 }, b: { x: 2110, y: 700 } }, // 숲 길
    { a: { x: 1560, y: 1172 }, b: { x: 2100, y: 1172 } }, // 동쪽 큰길
    { a: { x: 700, y: 265 }, b: { x: 700, y: -140 } }, // 북쪽 길
  ];
  return {
    channels,
    bridges,
    /** 북쪽 섬으로 가는 길 (다리 양 끝에서 이어서) · 숲 다리 건너 동쪽 섬 */
    paths: [[{ x: 690, y: 640 }, { x: 700, y: 265 }], [{ x: 700, y: -140 }, { x: 640, y: -200 }], [{ x: 2000, y: 690 }, { x: 2170, y: 670 }]] as Vec[][],
    /** 물길에 밀려 옮긴 것: 북 집터 · 깊은 숲 · 큰 나무 · 과수원(동쪽 섬으로) */
    northLot: { y: -310, ry: 150 },
    forest: { x: 2330, y: 120, rx: 520, ry: 560 },
    oldTree: { x: 2300, y: 230, r: 170 },
    orchardDx: 280,
    orchard: { x: 2130, y: 1360, w: 320, h: 420 },
    islands: [
      { name: "마을 섬", x: 250, y: 1480 },
      { name: "북쪽 섬", x: 1150, y: -330 },
      { name: "동쪽 섬", x: 2780, y: -430 },
    ],
    boats: [
      { x: 1820, y: 1560, s: 1.2, f: -1 },
      { x: -260, y: 215, s: 1, f: 1 },
      { x: 1640, y: -330, s: 1, f: -1 },
    ],
    zones: [
      { x: 1830, y: 1270, name: "큰 물길", what: "강을 넓힌 뱃길 · 큰 배도 지나감 · 다리 2곳은 높은 아치 (배가 밑으로)" },
      { x: -720, y: 350, name: "서쪽 물길", what: "서쪽 바다에서 큰 물길까지 · 다리 1곳" },
    ],
  };
}

const curve = (ctx: CanvasRenderingContext2D, pts: Vec[]) => {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
  ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
};
function stroke(ctx: CanvasRenderingContext2D, chans: Channel[], w: (c: Channel) => number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineCap = ctx.lineJoin = "round";
  for (const c of chans) {
    ctx.lineWidth = w(c);
    curve(ctx, c.pts);
    ctx.stroke();
  }
}

/** 물길: 모래 둑 · 흰 물가 줄은 뭍 안에만, 물은 얕은 물 둘레 안에만 (밖은 바다 그대로). clip(inset): 해안선 길 */
export function drawChannels(ctx: CanvasRenderingContext2D, chans: Channel[], clip: (inset: number) => void) {
  ctx.save();
  clip(0);
  ctx.clip();
  stroke(ctx, chans, (c) => c.w + BANK * 2, "#f3dfae");
  stroke(ctx, chans, (c) => c.w + 10, "#ffffff");
  ctx.restore();
  ctx.save();
  clip(-70);
  ctx.clip();
  stroke(ctx, chans, (c) => c.w, "#b6ebfa");
  stroke(ctx, chans, (c) => c.w - 110, "#8fd6f5");
  // 뱃길 점선
  ctx.setLineDash([40, 36]);
  stroke(ctx, chans, () => 8, "rgba(255,255,255,0.75)");
  ctx.setLineDash([]);
  ctx.restore();
}

/** 높은 아치 판자 다리 (물에 비친 그림자는 가운데가 더 멀리) */
export function drawBridge(ctx: CanvasRenderingContext2D, { a, b }: Bridge) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  const down = Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? 1 : 0;
  ctx.fillStyle = "rgba(30,70,110,0.25)";
  ctx.beginPath();
  if (down) {
    ctx.moveTo(0, 30);
    ctx.quadraticCurveTo(len / 2, 120, len, 30);
    ctx.lineTo(len, 0);
    ctx.lineTo(0, 0);
  } else ctx.rect(0, -30, len, 60);
  ctx.fill();
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, "#b07a48");
  g.addColorStop(0.5, "#dcaa70");
  g.addColorStop(1, "#b07a48");
  ctx.fillStyle = g;
  ctx.fillRect(0, -28, len, 56);
  ctx.fillStyle = "rgba(110,70,35,0.45)";
  for (let x = 14; x < len; x += 24) ctx.fillRect(x, -28, 3, 56);
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(0, -36, len, 9);
  ctx.fillRect(0, 27, len, 9);
  for (const x of [0, len]) for (const y of [-32, 32]) {
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** 물길을 지나는 작은 돛단배 (f: 보는 쪽) */
export function drawBoat(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, f: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * f, s);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.ellipse(0, 14, 80, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e07a5f";
  ctx.beginPath();
  ctx.moveTo(-62, -12);
  ctx.lineTo(64, -12);
  ctx.lineTo(42, 16);
  ctx.lineTo(-48, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(-56, -6, 114, 6);
  ctx.fillStyle = "#8a5a2c";
  ctx.fillRect(-4, -118, 7, 106);
  ctx.fillStyle = "#fffaf0";
  ctx.beginPath();
  ctx.moveTo(6, -112);
  ctx.lineTo(58, -22);
  ctx.lineTo(6, -22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** 섬 이름 (지도 글씨) */
export function islandName(ctx: CanvasRenderingContext2D, name: string, x: number, y: number) {
  ctx.save();
  ctx.font = "800 120px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 18;
  ctx.strokeStyle = "rgba(98,71,62,0.6)";
  ctx.strokeText(name, x, y);
  ctx.fillStyle = "#fffaf0";
  ctx.fillText(name, x, y);
  ctx.restore();
}
