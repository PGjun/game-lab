import { drawBaked } from "@party/fish/bake";
import { box, type Ctx, el, grain, line, path, poly, rr, TAU } from "./brush";
import {
  BOW,
  DOOR,
  FLIGHT,
  FORE,
  H,
  HALL,
  LEVER,
  MID,
  NOSE,
  type P,
  type Prop,
  type Room,
  type RoomKind,
  SHAFT,
  type Ship,
  type Stair,
  STERN,
  THICK,
} from "./map";

/** 버려진 여객선: 한때 고왔던 벽지와 가구가 젖고 벗겨졌다. 안 움직이는 것은 방마다 한 장으로 굽는다 */
type Pal = { wall: string; stripe: string; dado: string; trim: string };
const PAL: Record<RoomKind, Pal> = {
  lobby: { wall: "#57495b", stripe: "#615268", dado: "#40303a", trim: "#8a7048" },
  dining: { wall: "#46564f", stripe: "#50625a", dado: "#42302a", trim: "#8a7048" },
  pantry: { wall: "#565349", stripe: "#605d52", dado: "#3b352e", trim: "#5d564a" },
  cabin: { wall: "#434f64", stripe: "#4d5a70", dado: "#40302d", trim: "#7d6a4c" },
  bath: { wall: "#4f6668", stripe: "#597174", dado: "#3a5054", trim: "#7f9492" },
  ball: { wall: "#653641", stripe: "#72404b", dado: "#41262f", trim: "#a0814c" },
  lounge: { wall: "#3b5548", stripe: "#456153", dado: "#3a2a22", trim: "#8a7048" },
  kitchen: { wall: "#5b5c53", stripe: "#66675d", dado: "#43433f", trim: "#70706a" },
  engine: { wall: "#43454d", stripe: "#4c4f58", dado: "#303138", trim: "#6b5340" },
  hold: { wall: "#4f4034", stripe: "#594a3d", dado: "#372b23", trim: "#5f4c3a" },
  vault: { wall: "#424b57", stripe: "#4c5663", dado: "#2c333d", trim: "#8a7048" },
  boiler: { wall: "#543c36", stripe: "#60463f", dado: "#322424", trim: "#7a5138" },
  theater: { wall: "#4a2f4a", stripe: "#563856", dado: "#2f2030", trim: "#a0814c" },
  sick: { wall: "#5d6a62", stripe: "#67756c", dado: "#475750", trim: "#93a398" },
  laundry: { wall: "#4d5a66", stripe: "#576571", dado: "#3a4550", trim: "#74818c" },
  nursery: { wall: "#66564a", stripe: "#725f4f", dado: "#4a3b40", trim: "#9a7f58" },
  stairs: { wall: "#59393f", stripe: "#65444a", dado: "#3a262d", trim: "#a0814c" },
};
/** 아래층 계단홀은 벽지 대신 철판 */
const palOf = (r: Room): Pal => (r.kind === "stairs" && r.deck > 5 ? PAL.engine : PAL[r.kind]);
const WOOD = ["#6d4a35", "#855c41", "#4a3125"],
  IRON = ["#48505c", "#5c6673", "#333943"];
/** 벽을 가리는 키 큰 가구 */
const TALL: Partial<Record<Prop["kind"], true>> = { shelf: true, bunk: true, wardrobe: true, boiler: true, pillar: true, engine: true };
/** 벽에 거는 것끼리·키 큰 가구·승강기 손잡이와 겹치지 않는 자리인가 (used 는 이미 건 것들) */
function free(s: Ship, r: Room, x: number, half: number, used: readonly (readonly [number, number])[]): boolean {
  return (
    x - half > r.x + 12 &&
    x + half < r.x + r.w - 12 &&
    !(r.x + r.w >= STERN && x + half > LEVER - 24) &&
    !s.props.some((p) => TALL[p.kind] && p.deck === r.deck && x + half > p.x - 6 && x - half < p.x + p.w + 6) &&
    !used.some(([a, b]) => Math.abs(a - x) < half + b + 8)
  );
}
/** 방 뒷벽의 둥근 창 자리 (번개가 비친다) */
export function windows(s: Ship, r: Room): P[] {
  if (r.deck > 5 || r.kind === "engine" || r.kind === "stairs") return [];
  const n = Math.max(1, Math.floor(r.w / 210)),
    out: P[] = [];
  for (let i = 0; i < n; i++)
    for (const o of [0, 44, -44, 80, -80]) {
      const x = r.x + (r.w / n) * (i + 0.5) + o;
      if (
        free(
          s,
          r,
          x,
          22,
          out.map((q) => [q.x, 22] as const),
        )
      ) {
        out.push({ x, y: r.deck * H - 100 });
        break;
      }
    }
  return out;
}
function wall(c: Ctx, s: Ship, r: Room, i: number, used: [number, number][]): void {
  const p = palOf(r),
    y0 = (r.deck - 1) * H + THICK,
    y1 = r.deck * H,
    w = r.w,
    x = r.x,
    tile = r.kind === "bath" || r.kind === "kitchen" || r.kind === "laundry",
    iron = r.deck > 5 && !tile;
  box(c, x, y0, w, y1 - y0, p.wall);
  if (tile) {
    c.strokeStyle = p.stripe;
    c.lineWidth = 1.6;
    c.beginPath();
    for (let a = x; a < x + w; a += 17) {
      c.moveTo(a, y0);
      c.lineTo(a, y1);
    }
    for (let b = y0; b < y1; b += 17) {
      c.moveTo(x, b);
      c.lineTo(x + w, b);
    }
    c.stroke();
    for (let k = 0; k < w / 70; k++) box(c, x + Math.floor((grain(k, i) * w) / 17) * 17, y0 + Math.floor(grain(i, k) * 8) * 17, 16, 16, p.dado);
  } else if (iron) {
    for (let a = x; a < x + w; a += 74) {
      box(c, a, y0, 3, y1 - y0, p.dado);
      for (let b = y0 + 12; b < y1; b += 22) el(c, a + 9, b, 1.7, 1.7, p.stripe);
    }
  } else
    for (let a = x + 6; a < x + w; a += 26) {
      box(c, a, y0, 11, y1 - y0, p.stripe);
      for (let b = y0 + 22; b < y1 - 46; b += 34) el(c, a + 18.5, b + ((a / 26) % 2) * 14, 2.3, 3.6, p.stripe);
    }
  if (!iron) {
    box(c, x, y1 - 42, w, 42, p.dado);
    box(c, x, y1 - 45, w, 4, p.trim);
    for (let a = x + 10; a < x + w - 30; a += 52) {
      c.strokeStyle = "rgba(255,255,255,0.05)";
      c.lineWidth = 2;
      c.strokeRect(a, y1 - 34, 40, 26);
    }
  }
  box(c, x, y0, w, 7, iron ? p.dado : p.trim);
  box(c, x, y0 + 7, w, 9, "rgba(8,6,14,0.35)");
  // 둥근 창
  for (const q of windows(s, r)) {
    used.push([q.x, 22]);
    el(c, q.x, q.y, 21, 21, iron ? IRON[1] : "#86704a");
    el(c, q.x, q.y, 16, 16, "#0c1626");
    path(c, "rgba(130,170,200,0.12)", `M${q.x - 12} ${q.y - 4} Q${q.x - 8} ${q.y - 13} ${q.x + 3} ${q.y - 13} L${q.x - 6} ${q.y + 6}z`);
    for (let k = 0; k < 6; k++) el(c, q.x + Math.cos((k * TAU) / 6) * 18.6, q.y + Math.sin((k * TAU) / 6) * 18.6, 1.5, 1.5, "#4b3d2b");
  }
  // 물 얼룩 · 벗겨진 벽지 · 긁힌 자국
  for (let k = 0; k < w / 95; k++) {
    const a = x + grain(k, i + 7) * w,
      l = 24 + grain(i, k + 3) * 70;
    path(
      c,
      "rgba(12,10,18,0.22)",
      `M${a - 12} ${y0} Q${a - 9} ${y0 + l * 0.6} ${a - 3} ${y0 + l} Q${a + 3} ${y0 + l * 0.7} ${a + 5} ${y0 + l * 0.5} Q${a + 12} ${y0 + l * 0.6} ${a + 16} ${y0}z`,
    );
  }
}
/** 벗겨져 말린 벽지 · 긁힌 자국: 빈 벽에만 */
function worn(c: Ctx, s: Ship, r: Room, i: number, used: [number, number][]): void {
  const p = palOf(r),
    y0 = (r.deck - 1) * H + THICK,
    y1 = r.deck * H,
    tile = r.kind === "bath" || r.kind === "kitchen" || r.kind === "laundry",
    iron = r.deck > 5 && !tile;
  if (!iron && !tile)
    for (let k = 0; k < r.w / 240; k++) {
      const a = r.x + 40 + grain(k + 9, i) * (r.w - 80),
        l = 34 + grain(i + 2, k) * 26;
      if (!free(s, r, a, 20, used)) continue;
      used.push([a, 20]);
      path(
        c,
        "#2f2a33",
        `M${a - 15} ${y0 + 16} L${a - 11} ${y0 + 16 + l * 0.7} L${a - 5} ${y0 + 12 + l * 0.6} L${a} ${y0 + 16 + l} L${a + 6} ${y0 + 14 + l * 0.75} L${a + 10} ${y0 + 18 + l * 0.85} L${a + 17} ${y0 + 16}z`,
      );
      path(
        c,
        p.stripe,
        `M${a} ${y0 + 16 + l} L${a + 6} ${y0 + 14 + l * 0.75} L${a + 10} ${y0 + 18 + l * 0.85} Q${a + 15} ${y0 + 30 + l} ${a + 9} ${y0 + 34 + l} Q${a + 1} ${y0 + 33 + l} ${a} ${y0 + 16 + l}z`,
      );
      path(
        c,
        "rgba(255,255,255,0.09)",
        `M${a + 1} ${y0 + 18 + l} L${a + 6} ${y0 + 16 + l * 0.8} L${a + 8} ${y0 + 31 + l} Q${a + 1} ${y0 + 31 + l} ${a + 1} ${y0 + 18 + l}z`,
      );
    }
  if (grain(i, 5) > 0.45) {
    const a = r.x + r.w * (0.3 + grain(i, 8) * 0.4),
      b = y1 - 92;
    if (free(s, r, a + 18, 24, used))
      for (let k = 0; k < 4; k++)
        path(
          c,
          "rgba(10,7,12,0.5)",
          `M${a + k * 8} ${b - 6 + k * 2} q8 17 ${12 + (k % 2) * 2} ${38 + (k % 2) * 7} q-9 -16 ${-12 - (k % 2) * 2} ${-38 - (k % 2) * 7}z`,
        );
  }
}
const last = (r: Room): boolean => r.x + r.w >= STERN;
function dress(c: Ctx, s: Ship, r: Room, i: number, used: [number, number][]): void {
  const y0 = (r.deck - 1) * H + THICK,
    y1 = r.deck * H,
    x = r.x,
    w = r.w,
    g = (k: number) => grain(i * 3 + k, r.deck);
  const frame = (a: number, b: number, s: number, tilt: number) => {
    c.save();
    c.translate(a, b);
    c.rotate(tilt);
    rr(c, -14 * s, -18 * s, 28 * s, 36 * s, 2, "#7a6240");
    box(c, -10 * s, -14 * s, 20 * s, 28 * s, "#23202c");
    el(c, 0, -3 * s, 5 * s, 6 * s, "#4c4652");
    path(c, "#4c4652", `M${-8 * s} ${14 * s} Q0 ${-2 * s} ${8 * s} ${14 * s}z`);
    c.restore();
  };
  if (r.kind === "bath") {
    const at = [0.5, 0.3, 0.72, 0.16, 0.86].map((k) => x + w * k).find((a) => free(s, r, a, 20, used));
    if (at !== undefined) {
      used.push([at, 20]);
      const a = at;
      rr(c, a - 18, y1 - 92, 36, 44, 16, "#6f8a8d");
      rr(c, a - 14, y1 - 88, 28, 36, 13, "#223139");
      line(c, "#8fa5a8", 1.4, a - 8, y1 - 82, a + 1, y1 - 68, a - 5, y1 - 58);
      line(c, "#8fa5a8", 1.2, a + 1, y1 - 68, a + 10, y1 - 72);
    }
  }
  if (["lobby", "dining", "cabin", "ball", "lounge", "nursery"].includes(r.kind))
    for (let k = 0; k < w / 200; k++) {
      const a = x + 50 + k * 200 + g(k) * 70;
      if (free(s, r, a, 20, used)) {
        used.push([a, 20]);
        frame(a, y1 - 96 + g(k + 4) * 10, 0.9 + g(k + 2) * 0.35, (g(k + 6) - 0.5) * 0.5);
      }
    }
  // 천장 등: 꺼진 채 매달려 있다. 놋쇠 고리에 초, 아래로 유리 방울
  if (["dining", "ball", "lobby"].includes(r.kind))
    for (let k = 0; k < (r.kind === "ball" ? 2 : 1); k++) {
      const b = y0 + 26,
        a = [0, 50, -50, 90, -90].map((o) => x + w * (r.kind === "ball" ? 0.28 + k * 0.46 : 0.5) + o).find((q) => free(s, r, q, 32, used));
      if (a === undefined) continue;
      used.push([a, 32]);
      line(c, "#6b5637", 2.4, a, y0 + 6, a, b);
      line(c, "#6b5637", 1.4, a, y0 + 8, a - 26, b);
      line(c, "#6b5637", 1.4, a, y0 + 8, a + 26, b);
      for (let q = -2; q <= 2; q++) rr(c, a + q * 13 - 2, b - 11, 4, 11, 1, "#a89d86");
      rr(c, a - 31, b, 62, 4.5, 2, "#8a7048");
      rr(c, a - 17, b + 9, 34, 3.5, 1.7, "#7a6240");
      line(c, "#6b5637", 1.4, a - 26, b + 4, a - 14, b + 10);
      line(c, "#6b5637", 1.4, a + 26, b + 4, a + 14, b + 10);
      for (let q = -2; q <= 2; q++) el(c, a + q * 13, b + 8.5, 1.8, 2.8, "#8499a0");
      for (let q = -1; q <= 1; q++) el(c, a + q * 11, b + 16, 1.8, 3, "#8499a0");
    }
  if (r.kind === "engine" || r.kind === "boiler" || r.kind === "hold" || r.kind === "vault") {
    for (const [b, f, h] of [
      [16, "#6b5340", 9],
      [30, IRON[1], 6],
    ] as const) {
      box(c, x, y0 + b, w, h, f);
      box(c, x, y0 + b, w, 2, "rgba(255,255,255,0.09)");
      for (let a = x + 40; a < x + w; a += 120) rr(c, a, y0 + b - 2, 8, h + 4, 1, IRON[2]);
    }
    for (let k = 0; k < w / 210; k++) {
      const a = x + 80 + k * 210;
      if (!free(s, r, a, 14, used)) continue;
      used.push([a, 14]);
      el(c, a, y0 + 62, 13, 13, "#7a6240");
      el(c, a, y0 + 62, 10, 10, "#c9c0a8");
      line(c, "#7c2f2b", 1.8, a, y0 + 62, a + 6, y0 + 57);
    }
  }
  if (r.kind === "kitchen" || r.kind === "pantry") {
    line(c, IRON[1], 3, x + 40, y0 + 34, x + w - 60, y0 + 34);
    for (let a = x + 60, k = 0; a < x + w - 80; a += 34, k++)
      if (g(k) > 0.35 && !windows(s, r).some((q) => Math.abs(q.x - a) < 30)) {
        line(c, IRON[1], 2, a, y0 + 34, a, y0 + 42);
        if (k % 3) {
          el(c, a, y0 + 53, 10, 10, "#3c3a3e");
          el(c, a - 2, y0 + 51, 6, 6, "#4d4a4e");
        } else path(c, "#8d979c", `M${a - 4} ${y0 + 42} h8 l-1 24 q-4 5 -6 0z`);
      }
  }
  if (r.kind === "vault") {
    const a = x + w * 0.55;
    el(c, a, y1 - 74, 50, 50, IRON[2]);
    el(c, a, y1 - 74, 43, 43, IRON[1]);
    el(c, a, y1 - 74, 30, 30, IRON[0]);
    c.save();
    c.translate(a, y1 - 74);
    for (let k = 0; k < 4; k++) {
      c.rotate(TAU / 8);
      line(c, "#8a7048", 4, -21, 0, 21, 0);
    }
    c.restore();
    el(c, a, y1 - 74, 6, 6, "#a0814c");
  }
  if (r.kind === "theater") {
    path(
      c,
      "#6b2632",
      `M${x + 7} ${y0 + 7} H${x + w - (last(r) ? 92 : 7)} V${y0 + 26} ${Array.from(
        { length: Math.floor((w - 40) / 44) },
        (_, k) => `Q${x + w - (last(r) ? 92 : 7) - 22 - k * 44} ${y0 + 44} ${x + w - (last(r) ? 92 : 7) - 44 - k * 44} ${y0 + 26}`,
      )
        .slice(0, last(r) ? -2 : undefined)
        .join(" ")} L${x + 7} ${y0 + 26}z`,
    );
    for (const [a, q] of [
      [x + 6, 1],
      [x + w - (last(r) ? 190 : 6), -1],
    ] as const) {
      path(c, "#7a2c39", `M${a} ${y0 + 8} h${40 * q} q${8 * q} 70 ${-8 * q} 146 h${-32 * q}z`);
      for (let k = 0; k < 3; k++) line(c, "#5a1f2a", 2, a + (10 + k * 11) * q, y0 + 14, a + (8 + k * 9) * q, y1 - 4);
    }
  }
  if (r.kind === "sick") {
    line(c, "#93a398", 2, x + 30, y0 + 22, x + w - 120, y0 + 22);
    for (let k = 0; k < Math.floor(w / 190); k++) {
      const a = x + 60 + k * 190;
      used.push([a + 26, 32]);
      path(
        c,
        "#8b9a92",
        `M${a} ${y0 + 23} H${a + 52} L${a + 48} ${y1 - 34 - g(k) * 26} L${a + 39} ${y1 - 26} L${a + 30} ${y1 - 38} L${a + 19} ${y1 - 24} L${a + 6} ${y1 - 33}z`,
      );
      for (let q = 0; q < 4; q++) line(c, "#76857d", 1.8, a + 8 + q * 12, y0 + 26, a + 9 + q * 11, y1 - 46);
      path(c, "rgba(74,30,28,0.45)", `M${a + 20} ${y1 - 88} q10 4 8 22 q-3 12 -9 4 q-6 -14 1 -26z`);
    }
  }
  if (r.kind === "laundry") {
    line(c, "#8a8f93", 1.6, x + 20, y0 + 26, x + w * 0.4, y0 + 36, x + w - 110, y0 + 24);
    for (let k = 0; k < w / 80; k++) {
      const a = x + 44 + k * 74;
      if (a > x + w - 150) continue;
      const b = y0 + 30;
      if (k % 3 === 1) path(c, "#a7a595", `M${a} ${b} h26 l3 40 q-15 6 -32 0z`);
      else if (k % 3) path(c, "#6f8191", `M${a} ${b} h22 l7 12 l-7 5 l1 24 h-24 l1 -24 l-7 -5z`);
      else {
        path(c, "#8d6f74", `M${a} ${b} h20 l2 38 h-8 l-4 -24 l-4 24 h-8z`);
      }
    }
  }
  if (r.kind === "nursery") {
    for (let k = 0; k < w / 150; k++) {
      const a = x + 70 + k * 150 + g(k) * 20;
      if (!free(s, r, a, 14, used)) continue;
      used.push([a, 16]);
      line(c, "#9a7f58", 1.4, a, y0 + 6, a, y0 + 30);
      if (k % 2) {
        path(c, "#a9975f", `M${a - 11} ${y0 + 34} a12 12 0 1 0 15 -9 a10 10 0 0 1 -15 9z`);
      } else {
        for (let q = 0; q < 5; q++) {
          const e = (q * TAU) / 5 - TAU / 4;
          path(
            c,
            "#a9975f",
            `M${a} ${y0 + 40} L${a + Math.cos(e - 0.5) * 6} ${y0 + 40 + Math.sin(e - 0.5) * 6} L${a + Math.cos(e) * 13} ${y0 + 40 + Math.sin(e) * 13} L${a + Math.cos(e + 0.5) * 6} ${y0 + 40 + Math.sin(e + 0.5) * 6}z`,
          );
        }
      }
    }
    const a = [0.3, 0.6, 0.8, 0.15].map((k) => x + w * k).find((q) => free(s, r, q, 30, used));
    if (a !== undefined) {
      used.push([a, 30]);
      const b = y1 - 78;
      c.save();
      c.translate(a, b);
      for (const [q, h] of [
        [-20, 24],
        [-4, 20],
        [12, 14],
      ] as const) {
        line(c, "rgba(226,216,190,0.55)", 1.6, q, 0, q, -h + 7);
        el(c, q, -h + 3, 4, 4, "rgba(226,216,190,0.55)");
        line(c, "rgba(226,216,190,0.55)", 1.6, q - 5, -h + 14, q + 5, -h + 11);
        line(c, "rgba(226,216,190,0.55)", 1.6, q, 0, q - 4, 7);
        line(c, "rgba(226,216,190,0.55)", 1.6, q, 0, q + 4, 7);
      }
      line(c, "rgba(150,50,44,0.7)", 1.8, 24, 8, 24, -38, 27, -44);
      line(c, "rgba(150,50,44,0.7)", 1.8, 24, -26, 34, -14);
      line(c, "rgba(150,50,44,0.7)", 1.8, 24, -26, 15, -12);
      c.restore();
    }
  }
  if (r.kind === "ball") {
    path(c, "#4b2029", `M${x + 6} ${y0 + 8} h34 q4 60 -16 96 q-12 12 -18 6z`);
    path(c, "#4b2029", `M${x + w - 6} ${y0 + 8} h-34 q-4 60 16 96 q12 12 18 6z`);
  }
}
function prop(c: Ctx, p: Prop): void {
  const y = p.deck * H,
    x = p.x,
    w = p.w;
  el(c, x + w / 2, y, w * 0.52, 4, "rgba(5,4,10,0.4)");
  switch (p.kind) {
    case "table":
      for (const a of [x + 8, x + w - 14]) rr(c, a, y - 32, 6, 32, 2, WOOD[1]);
      box(c, x + 11, y - 13, w - 22, 4, WOOD[0]);
      rr(c, x - 3, y - 36, w + 6, 6, 2, WOOD[1]);
      path(c, "#a79d8b", `M${x + 12} ${y - 36} H${x + w - 12} V${y - 23} q-6 5 -12 0 t-12 0 t-11 0 t-11 0 t-11 0 t-11 0z`);
      box(c, x + 12, y - 37, w - 24, 3, "#c4baa5");
      el(c, x + w * 0.7, y - 38, 9, 2, "#8a96a0");
      break;
    case "sofa":
      rr(c, x, y - 52, w, 40, 13, "#5a2c38");
      rr(c, x + 5, y - 47, w - 10, 26, 9, "#6d3845");
      rr(c, x - 3, y - 34, 15, 29, 7, "#4b2430");
      rr(c, x + w - 12, y - 34, 15, 29, 7, "#4b2430");
      rr(c, x + 8, y - 27, w - 16, 15, 6, "#7a4250");
      for (const a of [x + 6, x + w - 11]) rr(c, a, y - 7, 5, 7, 1, WOOD[2]);
      path(c, "#b3a68f", `M${x + w * 0.6} ${y - 25} l9 -3 l3 6 l-7 4z`);
      break;
    case "shelf":
      rr(c, x, y - 92, w, 92, 3, WOOD[2]);
      box(c, x + 5, y - 86, w - 10, 38, "#271b1a");
      box(c, x + 5, y - 42, w - 10, 38, "#271b1a");
      box(c, x - 2, y - 91, w + 4, 6, WOOD[1]);
      box(c, x, y - 47, w, 6, WOOD[1]);
      for (let k = 0; k < 5; k++)
        rr(c, x + 8 + k * 7, y - 30 + (k % 2) * 4, 5.4, 26 - (k % 2) * 4, 1, ["#6b3b3f", "#46604f", "#8a7048", "#4a5670", "#6d5a6b"][k]);
      break;
    case "bunk":
      for (const a of [x, x + w - 6]) rr(c, a, y - 104, 6, 104, 2, WOOD[1]);
      for (const b of [26, 78]) {
        box(c, x + 3, y - b + 2, w - 6, 9, WOOD[0]);
        rr(c, x + 5, y - b - 4, w - 10, 9, 4, "#9a968c");
        path(c, "#4a5670", `M${x + 26} ${y - b - 5} H${x + w - 6} V${y - b + 7} q-14 7 -26 1 t-30 0z`);
        rr(c, x + 7, y - b - 8, 17, 8, 4, "#b4ae9f");
      }
      break;
    case "crate":
    case "crates": {
      const one = (a: number, b: number, s: number, h: number) => {
        rr(c, a, b - h, s, h, 2, WOOD[0]);
        box(c, a + 4, b - h + 4, s - 8, h - 8, WOOD[2]);
        for (let q = 0; q < 3; q++) box(c, a + 4, b - h + 6 + q * ((h - 8) / 3), s - 8, (h - 8) / 3 - 2.4, WOOD[0]);
        line(c, WOOD[1], 5, a + 5, b - 5, a + s - 5, b - h + 5);
      };
      one(x, y, 44, p.kind === "crate" ? 40 : 42);
      if (p.kind === "crates") one(x + 44, y, 44, 42);
      break;
    }
    case "counter":
      rr(c, x, y - 40, w, 40, 2, WOOD[2]);
      for (let k = 0; k < 4; k++) rr(c, x + 6 + (k * (w - 8)) / 4, y - 34, (w - 32) / 4, 28, 2, WOOD[0]);
      box(c, x - 4, y - 45, w + 8, 7, WOOD[1]);
      el(c, x + w - 20, y - 47, 6, 2, "#8a96a0");
      break;
    case "stove":
      rr(c, x, y - 46, w, 46, 3, "#2d2c33");
      box(c, x - 2, y - 47, w + 4, 5, IRON[1]);
      rr(c, x + 8, y - 33, w - 16, 21, 3, "#1a191f");
      line(c, "#8a96a0", 2.4, x + 12, y - 37, x + w - 12, y - 37);
      box(c, x + w - 18, y - 154, 11, 108, "#38373f");
      break;
    case "engine":
      rr(c, x, y - 58, w, 58, 5, IRON[2]);
      rr(c, x + 5, y - 54, w - 10, 22, 4, IRON[0]);
      for (let k = 0; k < 4; k++) {
        rr(c, x + 10 + k * 37, y - 84, 26, 30, 4, IRON[0]);
        box(c, x + 10 + k * 37, y - 77, 26, 4, "#7a6240");
      }
      el(c, x + w - 34, y - 22, 19, 19, "#6b5340");
      el(c, x + w - 34, y - 22, 12, 12, IRON[2]);
      box(c, x - 3, y - 60, w + 6, 6, IRON[1]);
      path(c, "rgba(110,60,34,0.5)", `M${x + 22} ${y - 54} h12 l-3 30 l-5 -8z`);
      break;
    case "boiler":
      rr(c, x, y - 128, w, 128, 26, IRON[2]);
      rr(c, x + 6, y - 122, w - 30, 116, 22, IRON[0]);
      for (const b of [96, 52]) {
        box(c, x, y - b, w, 5, "#6b5340");
        for (let k = 0; k < 6; k++) el(c, x + 8 + k * 14, y - b + 2.5, 1.6, 1.6, "#9a7a58");
      }
      el(c, x + w / 2, y - 27, 17, 17, "#1b1719");
      el(c, x + w / 2, y - 27, 11, 11, "#3b1a16");
      break;
    case "tub":
      path(c, "#8fa0a0", `M${x} ${y - 28} H${x + w} Q${x + w - 3} ${y - 6} ${x + w - 16} ${y - 6} H${x + 16} Q${x + 3} ${y - 6} ${x} ${y - 28}z`);
      box(c, x - 3, y - 31, w + 6, 6, "#aebbb9");
      for (const a of [x + 14, x + w - 20]) rr(c, a, y - 7, 6, 7, 2, "#8a7048");
      path(c, "rgba(60,28,24,0.6)", `M${x + 16} ${y - 26} q5 14 1 20 q7 -3 6 -20z`);
      break;
    case "wardrobe":
      rr(c, x, y - 112, w, 112, 3, p.deck > 4 ? IRON[2] : WOOD[2]);
      rr(c, x + 4, y - 106, w / 2 - 6, 98, 2, p.deck > 4 ? IRON[0] : WOOD[0]);
      for (let k = 0; k < 4; k++) rr(c, x + 8, y - 98 + k * 9, w / 2 - 14, 3, 1, "#0b090e");
      path(c, "#0b090e", `M${x + w / 2 + 1} ${y - 106} h${w / 2 - 5} v98 h${-(w / 2 - 5)}z`);
      el(c, x + w / 2 - 6, y - 55, 2, 2, "#a0814c");
      break;
    case "seats":
      for (let k = 0; k < 3; k++) {
        const a = x + 2 + k * 39;
        rr(c, a, y - 50, 32, 36, 9, "#5a2230");
        rr(c, a + 3, y - 46, 26, 22, 7, "#722d3c");
        rr(c, a - 2, y - 24, 36, 11, 4, "#843847");
        rr(c, a + 4, y - 14, 5, 14, 1, "#2a2129");
        rr(c, a + 23, y - 14, 5, 14, 1, "#2a2129");
      }
      break;
    case "bed":
      for (const a of [x, x + w - 5]) rr(c, a, y - (a === x ? 56 : 40), 5, a === x ? 56 : 40, 2, "#8d9a9c");
      line(c, "#8d9a9c", 3, x + 2, y - 54, x + 2, y - 30);
      box(c, x + 3, y - 24, w - 6, 5, "#74818a");
      rr(c, x + 4, y - 34, w - 8, 12, 5, "#b9b8a8");
      rr(c, x + 8, y - 41, 24, 11, 5, "#cfcdbd");
      path(c, "#7f9591", `M${x + 38} ${y - 35} H${x + w - 4} V${y - 14} q-10 5 -18 0 t-18 1 t-18 -3z`);
      el(c, x + 9, y - 2, 3, 3, "#4a535a");
      el(c, x + w - 9, y - 2, 3, 3, "#4a535a");
      break;
    case "washer":
      rr(c, x, y - 52, w, 52, 5, "#7d8a92");
      box(c, x + 3, y - 50, w - 6, 10, "#929fa6");
      el(c, x + w / 2, y - 21, 16, 16, "#5a666e");
      el(c, x + w / 2, y - 21, 12, 12, "#16202a");
      path(c, "rgba(150,180,190,0.25)", `M${x + w / 2 - 9} ${y - 24} q3 -8 10 -8 l-5 12z`);
      for (const a of [9, 18]) el(c, x + a, y - 45, 2.4, 2.4, "#4a535a");
      el(c, x + w - 10, y - 45, 2.6, 2.6, "#8f3a34");
      break;
    case "pillar":
      rr(c, x - 4, y - 152, w + 8, 10, 2, "#8d8272");
      box(c, x, y - 142, w, 132, "#777063");
      box(c, x + 4, y - 142, 5, 132, "#8d8574");
      box(c, x + w - 7, y - 142, 4, 132, "#5f594f");
      rr(c, x - 5, y - 11, w + 10, 11, 2, "#8d8272");
      break;
  }
}
/** 바닥판: 아래에서 본 쪽은 들보, 위는 널. 뚫린 자리는 부러진 널 */
export function floor(c: Ctx, s: Ship, d: number, x0: number, x1: number): void {
  const y = d * H,
    iron = d > 5;
  for (const q of s.solids) {
    if (q.y !== y || q.h !== THICK) continue;
    const a = Math.max(x0, q.x),
      b = Math.min(x1, q.x + q.w);
    if (b <= a) continue;
    box(c, a, y, b - a, THICK, iron ? "#2b3038" : "#38261f");
    box(c, a, y, b - a, 5, iron ? "#525b67" : d ? "#7b563d" : "#8a7256");
    for (let k = Math.ceil(a / 46) * 46; k < b; k += 46) box(c, k, y, 1.6, 5, "rgba(8,6,12,0.45)");
    for (let k = Math.ceil(a / 92) * 92; k < b - 9; k += 92) box(c, k, y + 5, 9, THICK - 5, iron ? "#3b424c" : "#4a3329");
  }
  for (const h of s.holes)
    if (h.y === y && h.x + h.w > x0 && h.x < x1)
      for (const side of [0, 1])
        for (let k = 0; k < 3; k++) {
          const a = side ? h.x + h.w : h.x,
            l = (6 + grain(k, h.x) * 10) * (side ? -1 : 1);
          poly(c, k % 2 ? "#6d4a35" : "#55392b", a, y + k * 4, a + l, y + 2 + k * 5, a, y + 5 + k * 4);
        }
}
export function drawRoom(c: Ctx, s: Ship, seed: number, i: number): void {
  const r = s.rooms[i],
    y0 = (r.deck - 1) * H,
    last = r.x + r.w >= STERN,
    w = last ? SHAFT.x - r.x : r.w;
  drawBaked(c, `wreck:${seed}:${STERN}:${i}`, { x: r.x - 8, y: y0, w: w + 16, h: H + THICK }, (g) => {
    g.save();
    g.beginPath();
    g.rect(r.x, y0, w, H + THICK);
    g.clip();
    const used: [number, number][] = [];
    wall(g, s, r, i, used);
    dress(g, s, r, i, used);
    worn(g, s, r, i, used);
    // 문간: 벽 두께만큼 어둡고 양쪽에 나무 문틀
    for (const [a, on] of [
      [r.x, r.x > BOW[r.deck]],
      [r.x + r.w, !last],
    ] as const)
      if (on) {
        box(g, a - 7, y0 + H - DOOR, 14, DOOR, "#2a2129");
        for (const q of [-9, 6]) box(g, a + q, y0 + H - DOOR, 3, DOOR, "#6b5637");
      }
    if (r.kind === "stairs") {
      const l = s.stairs.find((q) => q.d === r.deck - 1 && q.x > r.x && q.x < r.x + r.w),
        top = s.stairs.find((q) => q.d === r.deck && q.x > r.x && q.x < r.x + r.w);
      if (l) {
        rail(g, l);
        flight(g, l, r);
        if (top) {
          mouth(g, top);
          posts(g, top, r);
        }
      } else if (top) well(g, top, r);
    }
    for (const p of s.props) if (p.deck === r.deck && p.x >= r.x - 1 && p.x < r.x + r.w) prop(g, p);
    g.restore();
    floor(g, s, r.deck, r.x - 8, r.x + w + 8);
    if (r.deck > 1) floor(g, s, r.deck - 1, r.x - 8, r.x + w + 8);
    if (!last) {
      box(g, r.x + w - 7, y0 + THICK, 14, H - THICK - DOOR, "#231c22");
      box(g, r.x + w - 9, y0 + H - DOOR - 5, 18, 5, "#6b5637");
    }
  });
}
/** 계단 한 줄: 뒷벽에 붙은 넓은 계단. 위쪽은 붉은 카펫, 아래층은 철판 */
function flight(c: Ctx, l: Stair, r: Room): void {
  const n = 14,
    top = l.d * H,
    dir = Math.sign(l.x2 - l.x),
    w = (FLIGHT * 2) / n,
    h = H / n,
    iron = r.deck > 5,
    line_ = (o: number) => `M${l.x - dir * 6} ${top + o} L${l.x2} ${top + H + o}`;
  // 벽에 비친 그늘과 계단 밑 어둠
  path(c, "rgba(10,7,12,0.4)", `${line_(-2)} H${l.x - dir * 6}z`);
  for (let k = 0; k < 3; k++) {
    const slim = r.w < 300,
      a = (l.x + l.x2) / 2 + (k - 1) * (slim ? 76 : 96),
      b = top + THICK + 14;
    if (iron) continue;
    c.strokeStyle = "rgba(160,129,76,0.35)";
    c.lineWidth = 2;
    c.strokeRect(a - (slim ? 31 : 36), b, slim ? 62 : 72, 78);
  }
  path(c, iron ? "#262b33" : "#4a3129", `${line_(10)} L${l.x2} ${top + H} L${l.x2 - dir * 30} ${top + H} L${l.x - dir * 6} ${top + 30}z`);
  for (let k = 0; k < n; k++) {
    const a = l.x + dir * k * w,
      x = dir > 0 ? a : a - w,
      y = top + k * h + h * 0.55;
    box(c, x - 1, y, w + 2, h + 9, iron ? "#3a424d" : "#6b4937");
    box(c, x - 1, y, w + 2, 4, iron ? "#6b7683" : "#8f3340");
    box(c, x - 1, y + 4, w + 2, 1.6, iron ? "#262b33" : "#5a1f2a");
    if (!iron) {
      box(c, x + (dir > 0 ? w - 2 : 0), y + 4, 2, h - 3, "#7a2c39");
    }
  }
}
/** 난간: 벽 쪽에 있어서 오르는 사람을 가리지 않는다 */
function rail(g: Ctx, l: Stair): void {
  const dir = Math.sign(l.x2 - l.x),
    iron = l.d > 4;
  g.save();
  g.translate((l.x + l.x2) / 2, l.d * H);
  g.scale(dir, 1);
  const at = (x: number) => ((x + FLIGHT) / (FLIGHT * 2)) * H,
    wood = iron ? "#6b7683" : "#a0814c",
    thin = iron ? "#48505c" : "#7a6240";
  for (let x = -FLIGHT + 34; x < FLIGHT - 4; x += 14.3) line(g, thin, 2.2, x, at(x) - 28, x, at(x) + 2);
  line(g, wood, 4.2, -FLIGHT + 22, at(-FLIGHT + 22) - 29, FLIGHT - 2, H - 31);
  rr(g, FLIGHT - 5, H - 40, 8, 40, 2, iron ? "#5c6673" : "#855c41");
  el(g, FLIGHT - 1, H - 43, 5.4, 5.4, wood);
  el(g, FLIGHT - 2.4, H - 44.6, 1.8, 1.8, "rgba(255,240,200,0.5)");
  g.restore();
}
/** 계단으로 다니는 사람을 가리는 위층 복도 바닥 */
export function drawFlightFront(c: Ctx, s: Ship, seed: number, l: Stair): void {
  const m = (l.x + l.x2) / 2,
    half = m < FORE ? FORE - NOSE : HALL,
    a = m - half + 8,
    b = m + half - 8;
  drawBaked(c, `wreck:${seed}:${STERN}:front${l.d}:${l.x}`, { x: a, y: l.d * H, w: b - a, h: THICK }, (g) => floor(g, s, l.d, a - 8, b + 8));
}
/** 내려가는 계단 어귀: 바닥의 어두운 구멍과 붉은 카펫 끝 (아래층은 철판) · 양옆 난간 기둥 */
function mouth(c: Ctx, l: Stair): void {
  const y = l.d * H,
    a = l.x,
    iron = l.d > 5;
  path(c, "#120d12", `M${a - 26} ${y} V${y - 9} H${a + 26} V${y}z`);
  path(c, iron ? "#6b7683" : "#8f3340", `M${a - 26} ${y - 9} H${a + 26} V${y - 5} H${a - 26}z`);
  path(c, iron ? "#262b33" : "#5a1f2a", `M${a - 18} ${y - 4} H${a + 18} V${y} H${a - 18}z`);
}
function posts(c: Ctx, l: Stair, r: Room): void {
  const y = l.d * H,
    iron = l.d > 5;
  for (const x of [l.x - 30, l.x + 30])
    if (x > r.x + 5 && x < r.x + r.w - 16) {
      rr(c, x - 4, y - 40, 8, 40, 2, iron ? "#5c6673" : "#855c41");
      el(c, x, y - 43, 5.4, 5.4, iron ? "#6b7683" : "#a0814c");
    }
}
/** 맨 위 계단참: 큰 시계(뱃머리는 놋쇠 닻)와, 아래로 내려가는 계단 앞 난간 기둥 */
function well(c: Ctx, l: Stair, r: Room): void {
  const y = l.d * H,
    a = l.x,
    end = r.x + r.w - 16,
    bow = r.x < FORE,
    m = bow ? NOSE + 24 : MID + 30;
  if (bow) {
    c.strokeStyle = "rgba(160,129,76,0.35)";
    c.lineWidth = 2;
    c.strokeRect(m - 40, y - 138, 80, 92);
    c.strokeStyle = "#8a7048";
    c.lineWidth = 6;
    c.lineCap = "round";
    c.beginPath();
    c.arc(m, y - 80, 23, 0.25, Math.PI - 0.25);
    c.stroke();
    line(c, "#8a7048", 6, m, y - 114, m, y - 58);
    line(c, "#8a7048", 5, m - 13, y - 106, m + 13, y - 106);
    c.lineWidth = 4;
    c.beginPath();
    c.arc(m, y - 121, 6, 0, TAU);
    c.stroke();
    for (const q of [-1, 1]) path(c, "#8a7048", `M${m + q * 16} ${y - 74} L${m + q * 30} ${y - 86} L${m + q * 28} ${y - 68}z`);
    line(c, "#c79a48", 1.6, m - 1.4, y - 110, m - 1.4, y - 62);
  } else {
    for (let k = 0; k < 2; k++) {
      c.strokeStyle = "rgba(160,129,76,0.35)";
      c.lineWidth = 2;
      c.strokeRect(m - 104 + k * 136, y - 124, 72, 78);
    }
    el(c, m, y - 96, 27, 27, "#8a7048");
    el(c, m, y - 96, 22, 22, "#d8cdb0");
    for (let k = 0; k < 12; k++) el(c, m + Math.cos((k * TAU) / 12) * 18, y - 96 + Math.sin((k * TAU) / 12) * 18, 1.2, 1.2, "#5c4630");
    line(c, "#3b2a2a", 2.2, m, y - 96, m - 7, y - 104);
    line(c, "#3b2a2a", 1.6, m, y - 96, m + 4, y - 81);
    el(c, m, y - 96, 2, 2, "#7c2f2b");
  }
  mouth(c, l);
  for (const [p, q] of [
    [Math.max(r.x + 14, a - 120), a - 30],
    [a + 30, end],
  ])
    if (q > p) {
      for (let x = p + 8; x < q - 3; x += 13) line(c, "#7a6240", 2.2, x, y - 28, x, y);
      line(c, "#a0814c", 4.2, p, y - 30, q, y - 30);
    }
  posts(c, l, r);
}
