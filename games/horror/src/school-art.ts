import { drawBaked } from "@party/fish/bake";
import { drawMark, type Mark, seeded } from "./crayon";
import { type Block, BLOCKS, type Door, FACE, H, type P, type R, ROOM_IDS, type RoomId, ROOMS, W } from "./school-map";

/** 밤 학교 그림: 바닥·벽·벽에 붙은 가구는 한 장으로 굽고, 앞뒤로 겹치는 가구와 바뀌는 것(문·뒤진 곳·시계·모형)만 따로 붙인다 */
type C = CanvasRenderingContext2D;
export const rect = (c: C, x: number, y: number, w: number, h: number, f: string, r = 0) => {
  c.fillStyle = f;
  if (!r) return c.fillRect(x, y, w, h);
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
};
export const oval = (c: C, x: number, y: number, rx: number, ry: number, f: string) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
export const line = (c: C, col: string, w: number, ...p: number[]) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.stroke();
};

/** 손전등을 비췄을 때 또렷하도록 구운 그림을 이만큼 밝힌다 (굽기 끝에 한 번만) */
const LIFT = 1.36;
export function lift(c: C): void {
  const { width, height } = c.canvas;
  const img = c.getImageData(0, 0, width, height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) { d[i] *= LIFT; d[i + 1] *= LIFT; d[i + 2] *= LIFT; }
  c.putImageData(img, 0, 0);
}

/** 마루를 까는 방과 장판·타일을 까는 방 (밝은 칸, 어두운 칸) */
const WOOD = new Set<RoomId>(["class", "corr", "music", "art", "library"]);
const FLOOR: Record<RoomId, [string, string]> = {
  class: ["#6b5744", "#5f4c3b"], corr: ["#625140", "#554536"], music: ["#6a4f42", "#5c4438"], art: ["#645546", "#584a3d"], library: ["#594a3e", "#4d4035"],
  infirm: ["#7d8782", "#737d78"], office: ["#76766a", "#6b6b60"], entry: ["#6b6963", "#5f5d58"], toilet: ["#7b8584", "#697372"], science: ["#6e7670", "#636b65"], cast: ["#5a5654", "#504c4b"],
};
/** 벽: 위 칠 · 아래 칠 (옛 학교처럼 허리 아래만 다른 색) */
const WALL: Record<RoomId, [string, string]> = {
  class: ["#85836f", "#56685c"], corr: ["#7f7d6c", "#50625a"], music: ["#7c7468", "#5c4740"], art: ["#81806f", "#5d6455"], library: ["#77705f", "#4d4236"],
  infirm: ["#8d948d", "#6b7f7a"], office: ["#86836f", "#5b5a4c"], entry: ["#7d7c6e", "#4f5f5a"], toilet: ["#89938f", "#6f7c79"], science: ["#818777", "#546a63"], cast: ["#66625f", "#4b4a4c"],
};

function floor(c: C, id: RoomId, r: R, rnd: () => number): void {
  const [a, b] = FLOOR[id];
  c.save();
  c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
  if (WOOD.has(id)) {
    // 짧은 널을 어긋나게
    for (let y = r.y, n = 0; y < r.y + r.h; y += 12, n++) {
      for (let x = r.x - (n % 2) * 32; x < r.x + r.w; x += 64) {
        rect(c, x, y, 64, 12, rnd() > 0.5 ? a : b);
        if (rnd() > 0.72) line(c, "rgba(28,18,12,0.28)", 0.8, x + 6, y + 4 + rnd() * 4, x + 52, y + 4 + rnd() * 4);
        rect(c, x + 63, y, 1.1, 12, "rgba(20,12,8,0.55)");
      }
      rect(c, r.x, y + 11, r.w, 1.1, "rgba(20,12,8,0.5)");
    }
  } else {
    const s = id === "toilet" ? 16 : 32;
    for (let j = 0; j * s < r.h; j++) for (let i = 0; i * s < r.w; i++) {
      rect(c, r.x + i * s, r.y + j * s, s, s, (i + j) % 2 ? b : a);
      if (rnd() > 0.93) line(c, "rgba(20,20,18,0.45)", 0.9, r.x + i * s + 2, r.y + j * s + rnd() * s, r.x + i * s + s * 0.6, r.y + j * s + rnd() * s, r.x + i * s + s - 2, r.y + j * s + rnd() * s);
    }
  }
  for (let i = 0; i < (r.w * r.h) / 6000; i++) oval(c, r.x + rnd() * r.w, r.y + rnd() * r.h, 6 + rnd() * 24, 3 + rnd() * 10, `rgba(16,14,12,${0.08 + rnd() * 0.13})`);
  for (let i = 0; i < (r.w * r.h) / 1900; i++) rect(c, r.x + rnd() * r.w, r.y + rnd() * r.h, 1 + rnd() * 2.4, 1 + rnd() * 1.4, rnd() > 0.5 ? "rgba(196,192,176,0.25)" : "rgba(10,8,8,0.4)");
  // 흩어진 종이
  for (let i = 0; i < (r.w * r.h) / 16000; i++) {
    c.save(); c.translate(r.x + 14 + rnd() * (r.w - 28), r.y + 24 + rnd() * (r.h - 34)); c.rotate(rnd() * 3);
    rect(c, -6, -4.5, 12, 9, "#8d8a7c"); for (let k = 0; k < 3; k++) rect(c, -4, -2.6 + k * 2.2, 5 + rnd() * 3, 0.7, "rgba(40,38,34,0.6)");
    c.restore();
  }
  const g = c.createLinearGradient(0, r.y, 0, r.y + 22);
  g.addColorStop(0, "rgba(0,0,0,0.5)"); g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g; c.fillRect(r.x, r.y, r.w, 22);
  for (const s of [0, 1]) {
    const x = s ? r.x + r.w : r.x;
    const e = c.createLinearGradient(x, 0, x + (s ? -14 : 14), 0);
    e.addColorStop(0, "rgba(0,0,0,0.42)"); e.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = e; c.fillRect(s ? x - 14 : x, r.y, 14, r.h);
  }
  c.restore();
}

function wall(c: C, id: RoomId, r: R, rnd: () => number): void {
  const y = r.y - FACE;
  const [a, b] = WALL[id];
  c.save();
  c.beginPath(); c.rect(r.x, y, r.w, FACE); c.clip();
  rect(c, r.x, y, r.w, FACE, a);
  rect(c, r.x, y + 38, r.w, 26, b);
  rect(c, r.x, y + 37, r.w, 1.6, "rgba(20,24,20,0.55)");
  rect(c, r.x, y + FACE - 5, r.w, 5, "#2c2723");
  if (id === "toilet") { c.strokeStyle = "rgba(40,46,46,0.4)"; c.lineWidth = 0.9; c.beginPath(); for (let x = r.x; x < r.x + r.w; x += 12) { c.moveTo(x, y + 14); c.lineTo(x, y + FACE); } for (let k = 14; k < FACE; k += 12) { c.moveTo(r.x, y + k); c.lineTo(r.x + r.w, y + k); } c.stroke(); }
  // 음악실은 구멍 뚫린 방음벽
  if (id === "music" || id === "cast") for (let k = 5; k < 36; k += 6) for (let x = r.x + 4 + (k % 4); x < r.x + r.w; x += 7) rect(c, x, y + k, 1.6, 1.6, "rgba(18,14,12,0.5)");
  // 벗겨진 칠과 곰팡이
  for (let i = 0; i < r.w / 70; i++) {
    const px = r.x + rnd() * r.w, py = y + 4 + rnd() * 34, s = 4 + rnd() * 9;
    c.fillStyle = "#9b9788"; c.beginPath(); for (let k = 0; k < 7; k++) { const q = (k / 7) * 6.28, m = s * (0.6 + rnd() * 0.5); c.lineTo(px + Math.cos(q) * m * 1.3, py + Math.sin(q) * m); } c.fill();
  }
  for (let i = 0; i < r.w / 44; i++) {
    const x = r.x + rnd() * r.w, h = 14 + rnd() * 40;
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "rgba(14,16,14,0.42)"); g.addColorStop(1, "rgba(14,16,14,0)");
    c.fillStyle = g; c.fillRect(x, y, 4 + rnd() * 14, h);
  }
  const g = c.createLinearGradient(0, y, 0, y + FACE);
  g.addColorStop(0, "rgba(0,0,0,0.5)"); g.addColorStop(0.5, "rgba(0,0,0,0.06)"); g.addColorStop(1, "rgba(0,0,0,0.26)");
  c.fillStyle = g; c.fillRect(r.x, y, r.w, FACE);
  c.restore();
}

/** 벽에 난 창 (밖은 달밤) */
function windowPane(c: C, x: number, y: number, w: number): void {
  rect(c, x - 3, y - 3, w + 6, 34, "#35302b");
  rect(c, x, y, w, 28, "#59697e");
  line(c, "#141a26", 1.3, x + w * 0.16, y + 28, x + w * 0.3, y + 12, x + w * 0.24, y); line(c, "#141a26", 1, x + w * 0.27, y + 15, x + w * 0.48, y + 5);
  rect(c, x + w / 2 - 1.2, y, 2.4, 28, "#35302b"); rect(c, x, y + 13, w, 2, "#35302b");
}
/** 바닥에 떨어진 달빛 */
function moon(c: C, x: number, y: number, w: number, h: number): void {
  c.fillStyle = "rgba(140,165,200,0.17)";
  for (const s of [0, 1]) for (const k of [0, 1]) {
    const px = x + s * (w / 2 + 2), py = y + k * (h / 2 + 2), sk = 14;
    c.beginPath(); c.moveTo(px + (sk * k) / 2, py); c.lineTo(px + w / 2 - 2 + (sk * k) / 2, py); c.lineTo(px + w / 2 + sk / 2 + (sk * k) / 2, py + h / 2 - 2); c.lineTo(px + sk / 2 + (sk * k) / 2, py + h / 2 - 2); c.fill();
  }
}

const wood = ["#4a392d", "#5d493a", "#75604c"];
/** 벽에 붙은 상자꼴 가구: 앞면과 윗면. 앞면 위 y 를 돌려준다 */
function box(c: C, b: R, tall: number, front: string, top: string): number {
  const y = b.y + b.h - tall;
  rect(c, b.x - 2, b.y + b.h - 3, b.w + 4, 6, "rgba(0,0,0,0.42)", 3);
  rect(c, b.x, y, b.w, tall, front, 1.5);
  rect(c, b.x, y - 7, b.w, 9, top, 1.5);
  return y;
}
/** 줄지어 꽂힌 책 */
function books(c: C, x: number, y: number, w: number, h: number, rnd: () => number): void {
  rect(c, x, y, w, h, "#17120f");
  for (let i = x + 1; i < x + w - 3;) {
    const bw = 2.2 + rnd() * 2.6, bh = h * (0.68 + rnd() * 0.28);
    if (rnd() > 0.1) rect(c, i, y + h - bh, bw, bh, ["#6b3d36", "#4b5a4a", "#6d6248", "#3f4c5c", "#7a705f", "#57413b"][Math.floor(rnd() * 6)]);
    i += bw + 0.6;
  }
}

const paintBlock: Record<string, (c: C, b: Block) => void> = {
  podium(c, b) {
    const y = box(c, b, 40, wood[0], wood[2]);
    rect(c, b.x + 5, y + 6, b.w - 10, 27, "#3e2f25", 1); rect(c, b.x + 10, y - 7, 18, 6, "#1d1b1c", 1); rect(c, b.x + 11, y - 6, 7, 4, "#a29c8a");
  },
  locker(c, b) {
    const y = box(c, b, 58, "#59645f", "#6e7a74");
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { rect(c, b.x + 2 + i * 17, y + 3 + j * 18, 15, 16, "#4b5550", 1); for (let k = 0; k < 3; k++) rect(c, b.x + 5 + i * 17, y + 6 + j * 18 + k * 2.4, 9, 1, "#2a302d"); }
  },
  desk(c, b) {
    // 의자(뒤)와 책상 (윗판이 앞을 가린다)
    rect(c, b.x + 2, b.y + 7, 2.4, 13, "#33393a"); rect(c, b.x + 31.6, b.y + 7, 2.4, 13, "#33393a");
    rect(c, b.x - 1, b.y + 18, 38, 3, "rgba(0,0,0,0.35)", 1.5);
    rect(c, b.x, b.y - 6, 36, 17, "#86694c", 2); rect(c, b.x, b.y + 9, 36, 4, "#553f2d", 1);
    line(c, "rgba(38,24,14,0.5)", 0.8, b.x + 7, b.y - 2, b.x + 16, b.y + 1, b.x + 12, b.y + 5);
  },
  sickbed(c, b) {
    rect(c, b.x - 2, b.y + b.h - 3, b.w + 4, 6, "rgba(0,0,0,0.4)", 3);
    rect(c, b.x, b.y - 24, b.w, 26, "#8e9694", 3); rect(c, b.x + 4, b.y - 20, b.w - 8, 19, "#5b6462", 2);
    for (let i = 1; i < 5; i++) rect(c, b.x + 4 + i * 9.6, b.y - 20, 1.8, 19, "#8e9694");
    rect(c, b.x + 1, b.y - 1, b.w - 2, b.h, "#a4a79f", 3); rect(c, b.x + 10, b.y + 3, b.w - 20, 15, "#b5b8b0", 5);
    rect(c, b.x, b.y + 24, b.w, b.h - 26, "#7d8c8a", 3); rect(c, b.x, b.y + 24, b.w, 7, "#a4a79f", 2);
    line(c, "rgba(30,36,36,0.45)", 1.1, b.x + 14, b.y + 38, b.x + 20, b.y + 70); line(c, "rgba(30,36,36,0.45)", 1.1, b.x + 42, b.y + 36, b.x + 36, b.y + 62);
    rect(c, b.x, b.y + b.h - 8, b.w, 9, "#5b6462", 2);
  },
  cabinet(c, b) {
    const y = box(c, b, 62, "#6b706a", "#858a82");
    rect(c, b.x + 3, y + 4, b.w - 6, 30, "#23282a", 1);
    for (let j = 0; j < 2; j++) for (let i = 0; i < Math.floor(b.w / 8); i++) rect(c, b.x + 5 + i * 7.4, y + 8 + j * 14, 4.4, 9, ["#7b5a48", "#8f968d", "#4d6a66"][(i + j) % 3], 1);
    line(c, "rgba(190,205,205,0.3)", 1, b.x + 7, y + 30, b.x + b.w - 10, y + 7);
    rect(c, b.x + b.w / 2 - 0.6, y + 38, 1.2, 20, "#3d423d"); oval(c, b.x + b.w / 2 - 4, y + 48, 1.2, 1.2, "#c0b88f");
  },
  piano(c, spot) {
    const b = { ...spot, y: spot.y + 12, h: spot.h - 12 };
    rect(c, b.x - 3, b.y + b.h - 4, b.w + 6, 8, "rgba(0,0,0,0.45)", 4);
    rect(c, b.x, b.y - 38, b.w, 66, "#1c181a", 3); rect(c, b.x, b.y - 42, b.w, 8, "#302a2c", 2);
    rect(c, b.x + 8, b.y - 28, b.w - 16, 22, "#262123", 2); rect(c, b.x + 30, b.y - 30, 28, 16, "#8f8a78");
    rect(c, b.x - 2, b.y + 2, b.w + 4, 15, "#2a2426", 2); rect(c, b.x + 4, b.y + 4, b.w - 8, 9, "#c3bda9");
    for (let i = 0; i < 20; i++) { rect(c, b.x + 4 + i * 4, b.y + 4, 0.6, 9, "#3a3532"); if (![2, 6].includes(i % 7)) rect(c, b.x + 6.6 + i * 4, b.y + 4, 2.4, 5, "#100d0e"); }
    rect(c, b.x + 22, b.y + 28, 44, 10, "#4a2f2a", 3); rect(c, b.x + 25, b.y + 38, 3, 6, "#221a18"); rect(c, b.x + 60, b.y + 38, 3, 6, "#221a18");
  },
  teachers(c, b) {
    rect(c, b.x - 2, b.y + b.h - 3, b.w + 4, 7, "rgba(0,0,0,0.42)", 3);
    for (const s of [0, 1]) {
      const x = b.x + s * 60;
      rect(c, x, b.y + 14, 59, b.h - 14, "#5e625d", 1); rect(c, x, b.y - 10, 59, 26, "#8a8778", 2);
      rect(c, x + 34, b.y + 19, 21, 8, "#4b4f4a", 1); rect(c, x + 34, b.y + 30, 21, 9, "#4b4f4a", 1);
      rect(c, x + 6, b.y - 5, 15, 11, "#aca894"); rect(c, x + 8, b.y - 8, 15, 11, "#989480"); rect(c, x + 34, b.y - 14, 17, 12, "#4a3a35", 1);
    }
    oval(c, b.x + 90, b.y + 4, 4, 2.6, "#a3a79e");
  },
  files(c, b) {
    const y = box(c, b, 60, "#666a5f", "#7d8174");
    for (let i = 0; i < 4; i++) { rect(c, b.x + 3, y + 3 + i * 14, b.w - 6, 12, "#565a50", 1); rect(c, b.x + b.w / 2 - 5, y + 7 + i * 14, 10, 2.4, "#a7a48e", 1); }
  },
  shoes(c, b) {
    const y = b.y + b.h - 58, rnd = seeded(b.x);
    rect(c, b.x - 2, b.y + b.h - 3, b.w + 4, 6, "rgba(0,0,0,0.42)", 3); rect(c, b.x, y - 6, b.w, 64, wood[1], 1.5);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { rect(c, b.x + 2 + i * 10.4, y - 2 + j * 14.6, 9, 12, "#1c1511"); if (rnd() > 0.35) { rect(c, b.x + 3.4 + i * 10.4, y + 5 + j * 14.6, 6, 4, ["#8d8b82", "#6a4b45", "#7e8790"][Math.floor(rnd() * 3)], 1.5); } }
  },
  stall(c, b) {
    const y = b.y + b.h - 80;
    rect(c, b.x - 1, y, b.w + 2, 78, "#4f5d5b"); rect(c, b.x + 3, y + 5, b.w - 6, 67, "#7a8b87", 1);
    rect(c, b.x + 3, y + 5, 3, 67, "#64746f"); oval(c, b.x + b.w - 8, y + 40, 2, 2, "#c3c6ba"); rect(c, b.x, b.y + b.h - 5, b.w, 5, "rgba(0,0,0,0.6)");
    if (b.x > 110 && b.x < 150) { rect(c, b.x + 3, y + 5, 11, 67, "#0c0f0f"); }
  },
  model(c, b) { rect(c, b.x - 2, b.y + b.h - 3, b.w + 4, 6, "rgba(0,0,0,0.42)", 3); rect(c, b.x, b.y + 6, b.w, 16, "#3a342e", 2); rect(c, b.x, b.y + 2, b.w, 8, "#584f45", 2); },
  bottles(c, b) {
    const y = box(c, b, 60, "#544638", "#6d5c4a");
    rect(c, b.x + 3, y + 3, b.w - 6, 36, "#151a19", 1);
    for (let j = 0; j < 2; j++) { rect(c, b.x + 3, y + 20 + j * 18, b.w - 6, 2, "#6d5c4a"); for (let i = 0; i < 6; i++) { const x = b.x + 6 + i * 8, k = (i * 3 + j) % 4; rect(c, x, y + 9 + j * 18, 5.4, 11, ["#7a8a4d", "#8f8b6c", "#6d4a34", "#5c7f7b"][k], 1.4); rect(c, x + 1.5, y + 6 + j * 18, 2.4, 3.4, "#a7aaa0"); if (k === 1) oval(c, x + 2.7, y + 15 + j * 18, 1.7, 2.6, "#3d2f2c"); } }
    rect(c, b.x + b.w / 2 - 0.6, y + 43, 1.2, 14, "#2e251d");
  },
  lab(c, b) {
    rect(c, b.x - 2, b.y + b.h - 2, b.w + 4, 6, "rgba(0,0,0,0.42)", 3);
    rect(c, b.x, b.y + 6, b.w, b.h - 6, "#4d4a42", 1); rect(c, b.x - 2, b.y - 14, b.w + 4, 28, "#2f3433", 2); rect(c, b.x - 2, b.y + 12, b.w + 4, 3, "#1b1f1e");
    rect(c, b.x + 8, b.y - 9, 20, 13, "#7d8480", 2); rect(c, b.x + 10, b.y - 7, 16, 9, "#3c423f", 2); rect(c, b.x + 17, b.y - 15, 2.4, 8, "#a5aaa4");
    c.fillStyle = "rgba(150,175,170,0.6)"; c.beginPath(); c.moveTo(b.x + 52, b.y - 16); c.lineTo(b.x + 56, b.y - 16); c.lineTo(b.x + 56, b.y - 9); c.lineTo(b.x + 62, b.y + 2); c.lineTo(b.x + 46, b.y + 2); c.lineTo(b.x + 52, b.y - 9); c.fill();
    rect(c, b.x + 66, b.y - 8, 3, 10, "#6f4a42", 1);
  },
  busts(c, b) {
    const y = box(c, b, 34, wood[0], wood[2]);
    for (let i = 0; i < 3; i++) {
      const x = b.x + 11 + i * 19;
      c.fillStyle = "#b2aea1"; c.beginPath(); c.moveTo(x - 9, y - 4); c.quadraticCurveTo(x - 7, y - 13, x - 3, y - 14); c.lineTo(x + 3, y - 14); c.quadraticCurveTo(x + 7, y - 13, x + 9, y - 4); c.fill();
      oval(c, x, y - 21, 6.4, 8, "#c4c0b2"); oval(c, x - 2.4, y - 22, 1.4, 1.2, "#6c685f"); oval(c, x + 2.4, y - 22, 1.4, 1.2, "#6c685f"); line(c, "#8a8679", 1, x, y - 21, x + 0.6, y - 18.5); line(c, "#7a766b", 0.9, x - 1.8, y - 15.8, x + 2, y - 15.8);
      c.fillStyle = "#a29e90"; c.beginPath(); c.ellipse(x, y - 25, 6.8, 5, 0, Math.PI, 0); c.fill();
    }
  },
  easel(c, b) {
    const x = b.x + 14, y = b.y + b.h;
    line(c, "#6a5340", 2.6, x - 11, y, x - 2, y - 58); line(c, "#6a5340", 2.6, x + 11, y, x + 2, y - 58); line(c, "#4a392d", 2, x, y - 6, x, y - 56);
    rect(c, x - 16, y - 52, 32, 36, "#a5a08e", 1); rect(c, x - 14, y - 50, 28, 32, "#7e8078");
    // 그리다 만 초상: 얼굴이 문질러졌다
    oval(c, x, y - 36, 6, 8, "#413b3c"); rect(c, x - 9, y - 29, 18, 11, "#413b3c", 4); oval(c, x, y - 35, 4, 5.4, "#a8a08f"); line(c, "#7e8078", 3.4, x - 6, y - 38, x + 7, y - 33); line(c, "#5b5652", 1.6, x - 5, y - 35, x + 6, y - 31);
  },
  books(c, b) { const y = box(c, b, 74, wood[0], wood[1]), rnd = seeded(b.x); for (let j = 0; j < 4; j++) books(c, b.x + 3, y + 3 + j * 17.4, b.w - 6, 14.6, rnd); },
  stack(c, b) { const y = b.y + b.h - 62, rnd = seeded(b.x + 3); rect(c, b.x - 2, b.y + b.h - 3, b.w + 4, 7, "rgba(0,0,0,0.42)", 3); rect(c, b.x, y - 8, b.w, 70, wood[0], 1.5); rect(c, b.x, y - 8, b.w, 8, wood[1], 1.5); for (let j = 0; j < 3; j++) books(c, b.x + 3, y + 2 + j * 19.4, b.w - 6, 16.6, rnd); },
  mixer(c, b) {
    const y = box(c, b, 30, "#3c3b3e", "#5b5a5d");
    rect(c, b.x + 2, y - 14, b.w - 4, 14, "#2a2a2d", 1); for (let i = 0; i < 6; i++) { rect(c, b.x + 6 + i * 6, y - 11, 1.2, 8, "#0c0c0d"); rect(c, b.x + 5 + i * 6, y - 9 + (i % 3) * 2, 3.2, 2.4, "#a3a199"); }
    line(c, "#8a8986", 1.6, b.x + 22, y - 14, b.x + 24, y - 25, b.x + 18, y - 30); oval(c, b.x + 17, y - 31, 3, 3.6, "#1c1c1e");
    oval(c, b.x + 38, y - 11, 1.4, 1.4, "#c2463c");
  },
};
/** 뒤로 돌아갈 수 있어 사람과 앞뒤를 따지는 가구 */
const LOOSE = new Set(["desk", "sickbed", "piano", "teachers", "lab", "easel", "stack", "podium"]);
export const LOOSE_BLOCKS = BLOCKS.filter((b) => LOOSE.has(b.k));

/** 벽 액자·게시물 */
function pictures(c: C): void {
  // 교실: 칠판과 급훈
  rect(c, 92, 24, 200, 36, "#4f3e30", 2); rect(c, 95, 27, 194, 30, "#2a3f35"); rect(c, 95, 57, 194, 3, "#75604c");
  c.strokeStyle = "rgba(196,206,196,0.32)"; c.lineWidth = 1.1; c.beginPath();
  // 다섯 줄씩 그은 표가 칠판을 메운다
  for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const x = 102 + i * 20, y = 30 + j * 9; for (let k = 0; k < 4; k++) { c.moveTo(x + k * 3, y); c.lineTo(x + k * 3 + 0.6, y + 6); } c.moveTo(x - 2, y + 5); c.lineTo(x + 11, y + 1); }
  c.stroke();
  // 보건실: 시력표 / 음악실: 작곡가 / 과학실: 뼈 그림
  rect(c, 512, 22, 20, 34, "#b0ae9f"); for (let i = 0; i < 5; i++) { const s = 6 - i; rect(c, 522 - s / 2, 25 + i * 6, s, s * 0.7, "#2a2a28"); }
  for (let i = 0; i < 4; i++) { const x = 622 + i * 24; rect(c, x, 21, 17, 20, "#3a2c22"); rect(c, x + 2, 23, 13, 16, "#7d745f"); oval(c, x + 8.5, 29, 3, 3.8, "#b0a48b"); rect(c, x + 4.5, 33.5, 8, 5.5, "#29231f"); oval(c, x + 7.4, 28.6, 0.7, 0.8, "#111"); oval(c, x + 9.6, 28.6, 0.7, 0.8, "#111"); }
  rect(c, 306, 462, 30, 44, "#a49d86"); oval(c, 321, 470, 4, 4.6, "#4b463d"); line(c, "#4b463d", 1.4, 321, 475, 321, 490); for (let i = 0; i < 4; i++) line(c, "#4b463d", 1, 316, 477 + i * 3, 326, 477 + i * 3); line(c, "#4b463d", 1.4, 321, 490, 317, 503); line(c, "#4b463d", 1.4, 321, 490, 325, 503);
  rect(c, 400, 464, 40, 32, "#2a3f35"); rect(c, 398, 494, 44, 3, "#75604c");
  // 복도: 게시판과 졸업 사진 (얼굴이 모두 지워졌다)
  rect(c, 150, 304, 74, 28, "#5a4433", 1); for (const [x, w, k] of [[154, 16, "#9b9681"], [174, 12, "#7f8a86"], [190, 14, "#a08f74"], [208, 12, "#8f8c7c"]] as const) rect(c, x, 308 + (x % 5), w, 17, k);
  for (const x of [390, 560, 800, 1010]) { rect(c, x, 304, 46, 27, "#33271f", 1); rect(c, x + 2.5, 306.5, 41, 22, "#827b68"); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { rect(c, x + 5 + i * 6.4, 315 + j * 8, 5, 4, "#2b2724", 1.5); oval(c, x + 7.5 + i * 6.4, 312.6 + j * 8, 2, 2.4, "#a59a83"); line(c, "#4a433a", 0.9, x + 5.8 + i * 6.4, 311.6 + j * 8, x + 9.2 + i * 6.4, 313.8 + j * 8); } }
  // 도서실: 조용히
  rect(c, 924, 466, 34, 18, "#a49d86", 1); line(c, "#3b352c", 1.6, 930, 472, 952, 472); line(c, "#3b352c", 1.6, 930, 478, 946, 478);
}

/** 방송 스피커 (복도 벽) */
function speaker(c: C, x: number, y: number): void {
  rect(c, x - 11, y - 8, 22, 16, "#4a3d31", 1.5); rect(c, x - 8.5, y - 5.5, 17, 11, "#1b1714", 1);
  for (let i = 0; i < 4; i++) rect(c, x - 7, y - 4 + i * 2.6, 14, 1, "#6f6250");
}

/** 현관 유리문 */
function frontDoor(c: C): void {
  rect(c, 1128, 14, 80, 68, "#2a2622");
  for (const s of [0, 1]) { rect(c, 1132 + s * 37, 18, 35, 62, "#4b4f4c"); rect(c, 1136 + s * 37, 22, 27, 40, "#1a222c"); line(c, "rgba(140,160,180,0.35)", 1.2, 1140 + s * 37, 56, 1158 + s * 37, 28); }
  // 손잡이에 감긴 쇠사슬
  for (let i = 0; i < 9; i++) { c.strokeStyle = "#8d8f8a"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(1150 + i * 4.6, 60 + Math.sin(i * 0.8) * 2.6, 3.2, 2, i % 2 ? 0.9 : -0.4, 0, 7); c.stroke(); }
  rect(c, 1163, 62, 10, 9, "#a08a4c", 1.5);
}

export type Names = Record<RoomId, string>;
/** 복도에서 보이는 방 이름표: 위쪽 방은 문 옆 벽에, 아래쪽 방은 문 앞 바닥에 */
function plates(c: C, doors: readonly Door[], names: Names): void {
  c.textAlign = "center"; c.textBaseline = "middle"; c.font = "600 10px system-ui, sans-serif";
  for (const d of doors) {
    if (d.way !== "ns") continue;
    const north = d.rooms[1] === "corr";
    const text = names[north ? d.rooms[0] : d.rooms[1]], w = c.measureText(text).width + 12;
    const x = d.gap.x + d.gap.w + 8, y = north ? 308 : 424;
    rect(c, x, y, w, 14, north ? "#d2cdb9" : "rgba(196,190,168,0.55)", 1.5);
    c.fillStyle = "#231f1b"; c.fillText(text, x + w / 2, y + 7.5);
  }
}
function school(c: C, doors: readonly Door[], names: Names): void {
  const rnd = seeded(31);
  c.fillStyle = "#050507";
  c.fillRect(0, 0, W, H);
  for (const id of ROOM_IDS) { floor(c, id, ROOMS[id], rnd); wall(c, id, ROOMS[id], rnd); }
  for (const { way, gap: g } of doors) {
    rect(c, g.x, g.y, g.w, g.h, "#4a3e33");
    if (way === "ns") {
      for (let y = g.y; y < g.y + g.h; y += 12) rect(c, g.x, y, g.w, 1.1, "rgba(16,10,8,0.55)");
      for (const x of [g.x - 5, g.x + g.w]) rect(c, x, g.y + 14, 5, 66, "#2f2a25");
      rect(c, g.x, g.y, 5, g.h, "rgba(0,0,0,0.35)"); rect(c, g.x + g.w - 5, g.y, 5, g.h, "rgba(0,0,0,0.35)");
    } else { rect(c, g.x, g.y - 30, g.w, 30, "#2f2a25"); rect(c, g.x, g.y, g.w, 4, "rgba(0,0,0,0.5)"); }
  }
  pictures(c);
  for (const [x, w] of [[24, 56], [384, 50], [840, 44], [1080, 34], [1222, 34]]) windowPane(c, x, 23, w);
  moon(c, 36, 98, 50, 34); moon(c, 846, 104, 40, 40); moon(c, 1084, 110, 34, 60); moon(c, 1220, 110, 34, 60);
  plates(c, doors, names);
  frontDoor(c);
  rect(c, 1128, 96, 80, 30, "#4a4640", 2); rect(c, 1132, 100, 72, 22, "#59544c", 1);
  speaker(c, 640, 312); speaker(c, 330, 34);
  for (const b of BLOCKS) if (!LOOSE.has(b.k)) paintBlock[b.k](c, b);
  // 과학실 바닥에 쏟아진 약품
  oval(c, 438, 690, 34, 14, "rgba(60,74,42,0.55)"); oval(c, 452, 694, 18, 8, "rgba(84,98,56,0.5)");
}

let baked: { img: HTMLCanvasElement; res: number } | undefined;
/** 게임을 나가면 버린다 (폰 메모리) */
export const dropSchool = (): void => { baked = undefined; };
/** 학교 한 장을 붙인다. res 가 바뀔 때만 다시 굽는다 */
export function drawSchool(ctx: C, doors: readonly Door[], res: number, names: Names): void {
  if (baked?.res !== res) {
    const img = document.createElement("canvas");
    img.width = Math.round(W * res);
    img.height = Math.round(H * res);
    const c = img.getContext("2d")!;
    c.scale(res, res);
    school(c, doors, names);
    lift(c);
    baked = { img, res };
  }
  ctx.drawImage(baked.img, 0, 0, W, H);
}
/** 같은 종류는 한 장만 굽는다 (책상 열 개도 한 장). 책장은 꽂힌 책이 자리마다 달라 따로 */
export function drawLoose(ctx: C, b: Block): void {
  const o: Block = b.k === "stack" ? b : { ...b, x: 0, y: 0 };
  ctx.save();
  ctx.translate(b.x - o.x, b.y - o.y);
  drawBaked(ctx, `school-${b.k}${b.k === "stack" ? b.x : ""}`, { x: o.x - 10, y: o.y - 60, w: b.w + 20, h: b.h + 68 }, (c) => { paintBlock[b.k](c, o); lift(c); });
  ctx.restore();
}

/** 미닫이문: 위아래 문은 옆으로 밀려 들어가고, 좌우 문은 벽 속 가는 줄 → 열리면 접힌다 */
export function drawDoor(ctx: C, d: Door): void {
  if (d.arch) return;
  const g = d.gap;
  if (d.way === "ns") {
    if (d.open > 0.97) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(g.x, g.y + 14, g.w, 68); ctx.clip();
    ctx.translate(g.x - g.w * d.open, g.y + 16);
    drawBaked(ctx, "school-leaf", { x: 0, y: 0, w: 48, h: 64 }, leaf);
    ctx.restore();
    return;
  }
  const h = g.h * (1 - d.open);
  if (h < 2) return;
  rect(ctx, g.x + 5, g.y - 26, 7, h + 26, "#564a3e"); rect(ctx, g.x + 5, g.y - 26, 7, 26, "#7a6a59");
}
function leaf(c: C): void {
  rect(c, 0, 0, 48, 64, "#6a5644"); rect(c, 5, 5, 38, 25, "#3a4748", 1); rect(c, 23, 5, 2, 25, "#6a5644"); line(c, "rgba(180,196,196,0.25)", 1.4, 9, 26, 19, 8);
  rect(c, 5, 35, 38, 24, "#574636", 1); rect(c, 40, 32, 4, 8, "#2a221b", 1); rect(c, 0, 0, 2, 64, "rgba(0,0,0,0.4)");
  lift(c);
}

/** 미술실 벽 악보: 다섯 표시가 오선에 걸려 있다 */
export function drawScore(ctx: C, score: readonly Mark[]): void {
  drawBaked(ctx, `school-score-${score.join()}`, { x: 718, y: 466, w: 54, h: 34 }, (c) => { c.translate(718, 466); c.scale(54 / SHEET.w, 34 / SHEET.h); paintScore(c, score); });
}
export const SHEET = { w: 320, h: 200 };
export function paintScore(c: C, score: readonly Mark[]): void {
  const rnd = seeded(17);
  rect(c, 0, 0, SHEET.w, SHEET.h, "#cfc6ad");
  for (let i = 0; i < 18; i++) oval(c, rnd() * SHEET.w, rnd() * SHEET.h, 5 + rnd() * 26, 3 + rnd() * 10, "rgba(92,72,44,0.14)");
  for (let i = 0; i < 5; i++) line(c, "rgba(48,40,34,0.75)", 1.6, 14, 56 + i * 22 + rnd() * 1.4, SHEET.w - 14, 56 + i * 22 + rnd() * 1.4);
  score.forEach((m, i) => { const x = 48 + i * 56; line(c, "#2b2420", 3, x + 21, 100, x + 21, 40 + rnd() * 6); drawMark(c, m, x, 100 + (rnd() - 0.5) * 8, 20, rnd); });
  // 마지막 음 뒤에 난 손자국
  for (let i = 0; i < 4; i++) line(c, "rgba(70,24,20,0.5)", 5, 290 - i * 3, 150 + i * 9, 312, 146 + i * 10);
}

/** 바늘 시계 (가운데 x, y · 반지름) */
export function clockFace(c: C, x: number, y: number, r: number, h: number, m: number, crack: boolean): void {
  oval(c, x, y, r, r, "#2a2420"); oval(c, x, y, r * 0.88, r * 0.88, "#c4bfae");
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, k = i % 3 ? 0.74 : 0.66; line(c, "#2a2420", Math.max(0.6, r * (i % 3 ? 0.03 : 0.06)), x + Math.sin(a) * r * k, y - Math.cos(a) * r * k, x + Math.sin(a) * r * 0.82, y - Math.cos(a) * r * 0.82); }
  const am = (m / 60) * Math.PI * 2, ah = ((h % 12) / 12 + m / 720) * Math.PI * 2;
  line(c, "#1c1714", Math.max(1.2, r * 0.09), x, y, x + Math.sin(ah) * r * 0.46, y - Math.cos(ah) * r * 0.46);
  line(c, "#1c1714", Math.max(0.8, r * 0.05), x, y, x + Math.sin(am) * r * 0.7, y - Math.cos(am) * r * 0.7);
  oval(c, x, y, r * 0.06, r * 0.06, "#7a2a22");
  if (crack) { line(c, "rgba(30,34,36,0.7)", Math.max(0.6, r * 0.018), x + r * 0.1, y - r * 0.14, x + r * 0.7, y - r * 0.5); line(c, "rgba(30,34,36,0.7)", Math.max(0.6, r * 0.018), x + r * 0.1, y - r * 0.14, x - r * 0.3, y - r * 0.76); line(c, "rgba(30,34,36,0.7)", Math.max(0.6, r * 0.018), x + r * 0.1, y - r * 0.14, x + r * 0.34, y + r * 0.66); }
}
/** 보건실의 멈춘 시계 · 교무실의 돌릴 수 있는 시계 */
export function drawClocks(ctx: C, stopped: readonly [number, number], set: boolean): void {
  drawBaked(ctx, `school-stopped-${stopped.join("-")}`, { x: 456, y: 26, w: 24, h: 24 }, (c) => clockFace(c, 468, 38, 11, stopped[0], stopped[1], true));
  const [h, m] = set ? stopped : [12, 0];
  drawBaked(ctx, `school-clock-${h}-${m}`, { x: 924, y: 18, w: 32, h: 32 }, (c) => clockFace(c, 940, 34, 15, h, m, false));
}
/** 뒤진 곳은 문이 열려 있다 */
const RUMMAGED: Record<string, R> = {
  "search-class": { x: 323, y: 63, w: 15, h: 16 }, "search-infirm": { x: 556, y: 80, w: 28, h: 18 }, "search-music": { x: 764, y: 80, w: 40, h: 18 }, "search-office": { x: 1003, y: 74, w: 34, h: 11 },
  "search-toilet": { x: 176, y: 484, w: 26, h: 64 }, "search-science": { x: 451, y: 526, w: 50, h: 13 }, "search-art": { x: 564, y: 514, w: 52, h: 22 }, "search-books": { x: 836, y: 508, w: 30, h: 13 }, "search-shelf": { x: 1024, y: 490, w: 34, h: 13 }, "search-cast": { x: 1228, y: 522, w: 32, h: 16 },
};
export function drawRummaged(ctx: C, id: string): void {
  const r = RUMMAGED[id];
  if (r) { rect(ctx, r.x, r.y, r.w, r.h, "#0f0c0b", 1); rect(ctx, r.x - 2, r.y + r.h - 3, r.w + 4, 4, "#75675a", 1); }
}

/** 과학실 인체 모형: 반은 살갗, 반은 속. 머리는 끼워야 생긴다 */
export function drawModel(ctx: C, pose: number, headed: boolean): void {
  drawBaked(ctx, `school-model-${pose}-${headed ? 1 : 0}`, { x: 240, y: 446, w: 48, h: 84 }, (c) => {
    const x = 264, y = 524;
    for (const [s, k] of [[-1, "#b39a86"], [1, "#8b3f36"]] as const) {
      rect(c, x + (s < 0 ? -6 : 1), y - 30, 5, 29, k, 2);
      c.fillStyle = k; c.beginPath(); c.moveTo(x, y - 56); c.lineTo(x + s * 9, y - 54); c.lineTo(x + s * 7, y - 28); c.lineTo(x, y - 28); c.fill();
      // 자세: 늘어뜨림 · 한 팔을 듦 · 이쪽을 가리킴
      const up = pose === 1 && s > 0, point = pose === 2 && s < 0;
      line(c, k, 3.8, x + s * 9, y - 52, x + s * (up ? 16 : 13), y - (up ? 62 : 40), x + s * (up ? 13 : point ? 4 : 12), y - (up ? 74 : point ? 32 : 26));
    }
    for (let i = 0; i < 4; i++) line(c, "#d3c2a5", 1.1, x + 1, y - 51 + i * 3.6, x + 7.4 - i * 0.4, y - 50 + i * 3.6);
    oval(c, x + 3.4, y - 34, 3, 2.4, "#c08a52"); oval(c, x + 2.2, y - 45, 2, 2.4, "#5c1f1f");
    if (headed) { c.save(); c.translate(x + (pose === 2 ? -1 : 0), y - 65); c.rotate(pose === 1 ? 0.24 : 0); head(c); c.restore(); } else { rect(c, x - 2.4, y - 60, 4.8, 5, "#6d2c27", 1); }
    lift(c);
  });
}
function head(c: C): void {
  oval(c, 0, 0, 7.4, 8.6, "#b39a86");
  c.save(); c.beginPath(); c.rect(0, -10, 10, 20); c.clip(); oval(c, 0, 0, 7.4, 8.6, "#8b3f36"); oval(c, 3, -1, 2.7, 2.7, "#e4dfd0"); oval(c, 3, -1, 1, 1, "#111"); rect(c, 0, 4, 5, 2, "#d9d0ba"); c.restore();
  oval(c, -3, -1, 1.7, 1.2, "#e4dfd0"); oval(c, -3, -1, 0.8, 0.8, "#111"); line(c, "#6b5145", 0.8, -4.6, 5, -0.4, 5);
}
/** 들고 가는 머리 · 이름표 (손에, 바닥에) */
export function drawHead(ctx: C, x: number, y: number): void {
  ctx.save(); ctx.translate(x, y); drawBaked(ctx, "school-head", { x: -10, y: -11, w: 20, h: 22 }, head); ctx.restore();
}
export function drawTag(ctx: C, x: number, y: number, a = 0): void {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  drawBaked(ctx, "school-tag", { x: -9, y: -5, w: 18, h: 10 }, (c) => { rect(c, -8, -3.6, 16, 7.6, "#e6e1cf", 1); rect(c, -8, -3.6, 16, 2, "#a3473c"); rect(c, -5, 0.2, 10, 1.4, "#3b3833"); });
  ctx.restore();
}
/** 열린 현관: 밖은 새벽 */
export function drawOpenDoor(ctx: C): void {
  drawBaked(ctx, "school-open", { x: 1112, y: 10, w: 112, h: 76 }, (c) => {
    const g = c.createLinearGradient(0, 18, 0, 80);
    g.addColorStop(0, "#7f97b4"); g.addColorStop(0.6, "#b9c6cf"); g.addColorStop(1, "#dcd9c9");
    c.fillStyle = g; c.fillRect(1132, 18, 72, 63);
    for (const [x, h] of [[1138, 24], [1150, 34], [1186, 32], [1198, 22]]) { c.fillStyle = "#26303a"; c.beginPath(); c.moveTo(x - 7, 74); c.lineTo(x, 74 - h); c.lineTo(x + 7, 74); c.fill(); }
    for (const s of [-1, 1]) { const x = s < 0 ? 1132 : 1204; c.fillStyle = "#4b4f4c"; c.beginPath(); c.moveTo(x, 18); c.lineTo(x + s * 14, 13); c.lineTo(x + s * 14, 84); c.lineTo(x, 81); c.fill(); }
  });
}
/** 창 달빛이 비추는 자리 */
export const MOONS: readonly (P & { r: number; k: number })[] = [{ x: 64, y: 120, r: 100, k: 0.36 }, { x: 870, y: 124, r: 90, k: 0.32 }, { x: 1106, y: 140, r: 96, k: 0.34 }, { x: 1240, y: 140, r: 96, k: 0.34 }];
/** 복도 비상등 */
export const EXITS: readonly P[] = [{ x: 1168, y: 372 }, { x: 212, y: 372 }];
