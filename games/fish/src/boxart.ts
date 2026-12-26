import { box, type Ctx, fill, line, oval, TAU } from "./paint";

/**
 * 랜덤 상자 그림: 모양은 리본 달린 선물상자 하나로 통일하고, 색과 앞면 딱지 그림으로 종류를 가른다 (번호는 boxes.ts 의 BOX_KINDS).
 * 새 상자는 KINDS 에 한 줄. (0, 0) 은 상자 밑 가운데, 폭 60·높이 60쯤.
 */
type Kind = { main: string; dark: string; lid: string; light: string; deep: string; /** 딱지 바탕 */ plate: string; mark(c: Ctx): void };
const KINDS: readonly Kind[] = [
  { main: "#df6a58", dark: "#c25244", lid: "#ee8270", light: "#f8a493", deep: "#6d2a27", plate: "#8e332c", mark: (c) => coin(c, 0, 0, 8.4) },
  // 꾸미기 상자: 그림만 있고 아직 주는 곳이 없다 (BOX_KINDS 에 없음)
  { main: "#8d7bd3", dark: "#7261b9", lid: "#a595e6", light: "#c2b6f3", deep: "#3f3474", plate: "#fff8e4", mark: shirt },
];
export const BOX_LOOKS = KINDS.length;
const GOLD = "#f6cb5c";
const GOLD_DARK = "#d49a34";

/** 동전 (turn: 도는 정도, 1 앞면 ~ 0 옆면) */
export function coin(c: Ctx, x: number, y: number, r: number, turn = 1) {
  const w = Math.max(0.18, Math.abs(turn)) * r;
  oval(c, x, y, w, r, "#cf8f22");
  oval(c, x, y, w * 0.86, r * 0.86, "#ffd45e");
  if (w < r * 0.4) return;
  c.strokeStyle = "#e0a231";
  c.lineWidth = r * 0.14;
  c.beginPath();
  c.ellipse(x, y, w * 0.62, r * 0.62, 0, 0, TAU);
  c.stroke();
  // 가운데 네모 구멍 (엽전)
  const h = r * 0.24;
  box(c, x - (w / r) * h, y - h, (w / r) * h * 2, h * 2, r * 0.06, "#b87716");
}

function shirt(c: Ctx) {
  fill(c, "M-3.2 -7 Q0 -4.2 3.2 -7 L9 -4 L6.9 0.6 L5 -0.2 V7 H-5 V-0.2 L-6.9 0.6 L-9 -4Z", "#7c69c6");
  line(c, "M-3.2 -7 Q0 -4.2 3.2 -7", "#cfc4f7", 1.4);
}

function lid(c: Ctx, k: Kind) {
  box(c, -30, -11, 60, 13, 5, k.lid);
  box(c, -27, -9, 54, 3, 1.5, k.light);
  box(c, -5, -11, 10, 13, 0, GOLD);
  // 리본
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    fill(c, "M1 -12 Q6 -26 16 -22 Q22 -17 14 -12 Q8 -9 1 -12Z", GOLD);
    fill(c, "M4 -13 Q8 -20 13.5 -18.5 Q16 -16 12 -13.5 Q8 -12 4 -13Z", GOLD_DARK);
    c.restore();
  }
  box(c, -4, -16, 8, 7, 3, "#ffdf8a");
}

/** 상자 뒤쪽: 튀어 올라 옆에 기댄 뚜껑과 상자 속 (내용물은 이 다음에). open 0 닫힘 ~ 1 열림 */
export function boxBack(c: Ctx, kind: number, open: number) {
  if (open <= 0) return;
  const k = KINDS[kind];
  c.save();
  c.translate(39 * open, -34 - 150 * open * (1 - open) + 21 * open);
  c.rotate(1.25 * open);
  lid(c, k);
  c.restore();
  box(c, -24, -38, 48, 12, 4, k.deep);
}

/** 상자 앞쪽: 몸통 · 딱지 · 아직 닫힌 뚜껑. gap: 열기 전에 뚜껑이 들린 만큼, 그 틈은 light 색으로 빛난다 */
export function boxFront(c: Ctx, kind: number, open: number, gap = 0, light = "#fff") {
  const k = KINDS[kind];
  box(c, -26, -35, 52, 35, 5, k.main);
  box(c, -26, -6, 52, 6, 5, k.dark);
  box(c, -5, -35, 10, 35, 0, GOLD);
  if (open <= 0) {
    box(c, -26, -34, 52, 4, 0, k.dark);
    if (gap > 0) {
      box(c, -25, -37 - gap, 50, gap + 5, 1.5, light);
      box(c, -23, -35 - gap * 0.72, 46, gap * 0.72 + 3, 1.2, "#fffdf2");
    }
    c.save();
    c.translate(0, -34 - (gap > 0 ? gap + 3 : 0));
    lid(c, k);
    c.restore();
  }
  // 앞면 딱지
  c.save();
  c.translate(0, -17);
  oval(c, 0, 1.2, 13.4, 13.4, "rgba(70,30,20,0.22)");
  oval(c, 0, 0, 13.4, 13.4, GOLD_DARK);
  oval(c, 0, -0.5, 12.6, 12.6, GOLD);
  oval(c, 0, 0, 10.4, 10.4, k.plate);
  k.mark(c);
  c.restore();
}

/** 담긴 돈 (열린 상자 위로 봉긋하게) */
export function coinHeap(c: Ctx, n: number) {
  const spots = [[-17, 0], [17, 0], [-9, -2], [9, -2], [0, -3], [-13, -5], [13, -5], [-4, -7], [5, -7], [0, -11]];
  for (const [x, dy] of spots.slice(0, n)) coin(c, x, -36 + dy, 6.4);
}

/** 칸 그림 (w×h CSS 크기, scale 상자 크기) */
export function boxCanvas(kind: number, w: number, h: number, scale: number): HTMLCanvasElement {
  const e = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  e.width = w * dpr;
  e.height = h * dpr;
  e.style.width = `${w}px`;
  e.style.height = `${h}px`;
  const c = e.getContext("2d")!;
  c.setTransform(dpr * scale, 0, 0, dpr * scale, (w / 2) * dpr, (h - 2 * scale) * dpr);
  oval(c, 0, 0, 31, 4.5, "rgba(80,50,20,0.16)");
  boxFront(c, kind, 0);
  return e;
}
