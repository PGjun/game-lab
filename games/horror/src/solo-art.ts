import { drawBaked } from "@party/fish/bake";
import { drawMark, type Mark, paintDrawing, PAPER, seeded } from "./crayon";
import { type Block, BLOCKS, type Door, FACE, H, type P, type R, ROOM_IDS, type RoomId, ROOMS, W } from "./house";
import type { Drawing } from "./puzzle";

/** 버려진 집 그림: 바닥·벽·벽에 붙은 가구는 한 장으로 굽고, 앞뒤로 겹치는 가구와 바뀌는 것(문·서랍·텔레비전)만 따로 붙인다 */
type C = CanvasRenderingContext2D;
const rect = (c: C, x: number, y: number, w: number, h: number, f: string, r = 0) => {
  c.fillStyle = f;
  if (!r) return c.fillRect(x, y, w, h);
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
};
const oval = (c: C, x: number, y: number, rx: number, ry: number, f: string) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
const line = (c: C, col: string, w: number, ...p: number[]) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.stroke();
};

/** 손전등을 비췄을 때 또렷하도록 구운 그림을 이만큼 밝힌다 (검은 데는 그대로) */
const LIFT = 1.36;
/** 굽는 판에 그린 것을 밝힌다: 굽기 끝에 한 번만 */
function lift(c: C): void {
  const { width, height } = c.canvas;
  const img = c.getImageData(0, 0, width, height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) { d[i] *= LIFT; d[i + 1] *= LIFT; d[i + 2] *= LIFT; }
  c.putImageData(img, 0, 0);
}

const PLANK: Partial<Record<RoomId, [string, string]>> = {
  child: ["#6d5a4a", "#5f4d3f"], hall: ["#5c4b3f", "#503f35"], bed: ["#665446", "#59483b"], corr: ["#5b493c", "#4e3e33"], living: ["#5f4e42", "#524338"],
};
const TILE: Partial<Record<RoomId, [string, string]>> = { bath: ["#76807d", "#69736f"], kitchen: ["#7b766a", "#5c5850"], store: ["#5b5854", "#54514d"] };
const PAPERS: Record<RoomId, [string, string, string]> = {
  child: ["#7d7f8a", "#737581", "#564a42"], hall: ["#6b6a58", "#616050", "#453830"], bed: ["#7a666a", "#6f5b60", "#4b3c36"], corr: ["#6d6858", "#635e4f", "#46392f"],
  living: ["#5f6d67", "#56635e", "#44372f"], bath: ["#89928f", "#7d8683", "#6b7471"], kitchen: ["#83806d", "#787562", "#4f463b"], store: ["#625f5a", "#5a5752", "#4c4945"],
};

function floor(c: C, id: RoomId, r: R, rnd: () => number): void {
  c.save();
  c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
  const wood = PLANK[id];
  if (wood) {
    for (let y = r.y, n = 0; y < r.y + r.h; y += 14, n++) {
      for (let x = r.x - rnd() * 70; x < r.x + r.w;) {
        const w = 60 + rnd() * 60;
        rect(c, x, y, w, 14, rnd() > 0.5 ? wood[0] : wood[1]);
        if (rnd() > 0.6) line(c, "rgba(30,20,14,0.25)", 0.8, x + 6, y + 4 + rnd() * 6, x + w - 14, y + 4 + rnd() * 6);
        rect(c, x + w - 1, y, 1.2, 14, "rgba(20,12,8,0.6)");
        x += w;
      }
      rect(c, r.x, y + 13, r.w, 1.2, "rgba(20,12,8,0.55)");
    }
  } else {
    const t = TILE[id]!;
    const s = id === "store" ? 54 : 22;
    for (let j = 0; j * s < r.h; j++) for (let i = 0; i * s < r.w; i++) {
      rect(c, r.x + i * s, r.y + j * s, s, s, (i + j) % 2 && id !== "store" ? t[1] : t[0]);
      if (rnd() > 0.9) line(c, "rgba(20,18,16,0.5)", 0.9, r.x + i * s + 2, r.y + j * s + rnd() * s, r.x + i * s + s * 0.6, r.y + j * s + rnd() * s, r.x + i * s + s - 2, r.y + j * s + rnd() * s);
    }
    c.strokeStyle = "rgba(24,22,20,0.45)"; c.lineWidth = 1;
    c.beginPath();
    for (let x = r.x; x <= r.x + r.w; x += s) { c.moveTo(x, r.y); c.lineTo(x, r.y + r.h); }
    for (let y = r.y; y <= r.y + r.h; y += s) { c.moveTo(r.x, y); c.lineTo(r.x + r.w, y); }
    c.stroke();
  }
  // 얼룩과 부스러기
  for (let i = 0; i < (r.w * r.h) / 5200; i++) oval(c, r.x + rnd() * r.w, r.y + rnd() * r.h, 6 + rnd() * 26, 3 + rnd() * 11, `rgba(18,14,12,${0.08 + rnd() * 0.14})`);
  for (let i = 0; i < (r.w * r.h) / 1500; i++) rect(c, r.x + rnd() * r.w, r.y + rnd() * r.h, 1 + rnd() * 2.4, 1 + rnd() * 1.4, rnd() > 0.5 ? "rgba(190,180,160,0.25)" : "rgba(10,8,8,0.45)");
  // 벽 아래 그늘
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

function face(c: C, id: RoomId, r: R, rnd: () => number): void {
  const y = r.y - FACE;
  const [a, b, low] = PAPERS[id];
  c.save();
  c.beginPath(); c.rect(r.x, y, r.w, FACE); c.clip();
  rect(c, r.x, y, r.w, FACE, a);
  if (id === "bath") {
    c.strokeStyle = "rgba(40,46,46,0.45)"; c.lineWidth = 1; c.beginPath();
    for (let x = r.x; x < r.x + r.w; x += 14) { c.moveTo(x, y); c.lineTo(x, y + FACE); }
    for (let k = 0; k < FACE; k += 14) { c.moveTo(r.x, y + k); c.lineTo(r.x + r.w, y + k); }
    c.stroke();
  } else if (id !== "store") {
    for (let x = r.x; x < r.x + r.w; x += 16) rect(c, x, y, 8, FACE, b);
    rect(c, r.x, y + FACE - 19, r.w, 19, low);
    rect(c, r.x, y + FACE - 20, r.w, 2, "rgba(0,0,0,0.4)");
    for (let x = r.x + 10; x < r.x + r.w; x += 24) rect(c, x, y + FACE - 16, 1, 12, "rgba(0,0,0,0.3)");
    // 뜯긴 벽지
    for (let i = 0; i < r.w / 90; i++) {
      const px = r.x + rnd() * r.w, ph = 12 + rnd() * 24;
      c.fillStyle = "#8f8777"; c.beginPath(); c.moveTo(px, y); c.lineTo(px + 13, y); c.lineTo(px + 9, y + ph * 0.6); c.lineTo(px + 4, y + ph); c.fill();
      c.fillStyle = b; c.beginPath(); c.moveTo(px + 4, y + ph); c.lineTo(px + 9, y + ph * 0.6); c.lineTo(px + 13, y + ph * 0.9); c.fill();
    }
  }
  for (let i = 0; i < r.w / 40; i++) {
    const x = r.x + rnd() * r.w, h = 14 + rnd() * 40;
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "rgba(16,12,10,0.42)"); g.addColorStop(1, "rgba(16,12,10,0)");
    c.fillStyle = g; c.fillRect(x, y, 4 + rnd() * 16, h);
  }
  const g = c.createLinearGradient(0, y, 0, y + FACE);
  g.addColorStop(0, "rgba(0,0,0,0.5)"); g.addColorStop(0.5, "rgba(0,0,0,0.08)"); g.addColorStop(1, "rgba(0,0,0,0.3)");
  c.fillStyle = g; c.fillRect(r.x, y, r.w, FACE);
  c.restore();
}

/** 벽에 난 창 (밖은 달밤) */
function windowPane(c: C, x: number, y: number, w: number): void {
  rect(c, x - 3, y - 3, w + 6, 40, "#3a302a");
  rect(c, x, y, w, 34, "#7e93ad");
  rect(c, x, y, w, 34, "rgba(20,30,48,0.35)");
  line(c, "#141a26", 1.4, x + w * 0.2, y + 34, x + w * 0.42, y + 12, x + w * 0.3, y);
  line(c, "#141a26", 1, x + w * 0.36, y + 18, x + w * 0.7, y + 4);
  rect(c, x + w / 2 - 1.2, y, 2.4, 34, "#3a302a"); rect(c, x, y + 16, w, 2.4, "#3a302a");
  rect(c, x - 5, y + 36, w + 10, 4, "#4a3d34");
}
/** 바닥에 떨어진 달빛 */
function moon(c: C, x: number, y: number, w: number, h: number): void {
  c.fillStyle = "rgba(150,178,214,0.2)";
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const px = x + i * (w / 2 + 3) - j * 8, py = y + j * (h / 2 + 3);
    c.beginPath(); c.moveTo(px, py); c.lineTo(px + w / 2, py); c.lineTo(px + w / 2 - 8, py + h / 2); c.lineTo(px - 8, py + h / 2); c.fill();
  }
}

// ---------- 가구 (발자리 b, 바닥에서 위로 그린다) ----------
const wood = ["#4c3a2e", "#3a2b22", "#5d4838"];
/** 앞이 보이는 상자 가구: 키 h */
function box(c: C, b: R, h: number, front = wood[0], top = wood[2]): number {
  const y = b.y + b.h - h;
  rect(c, b.x - 2, b.y + b.h - 2, b.w + 4, 5, "rgba(0,0,0,0.4)", 2);
  rect(c, b.x, y, b.w, h, front, 2);
  rect(c, b.x - 1.5, y - 9, b.w + 3, 10, top, 2);
  rect(c, b.x, y + h - 3, b.w, 3, "rgba(0,0,0,0.4)");
  return y;
}
const paintBlock: Record<string, (c: C, b: Block) => void> = {
  closet(c, b) {
    const y = box(c, b, 74, "#47362b", "#5a4637");
    for (const s of [0, 1]) {
      const x = b.x + 3 + s * (b.w / 2 - 1), w = b.w / 2 - 5;
      rect(c, x, y + 5, w, 62, "#3b2c23", 1.5);
      rect(c, x + 2.5, y + 8, w - 5, 24, "#4a392d");
      rect(c, x + 2.5, y + 36, w - 5, 28, "#4a392d");
      for (let i = 0; i < 5; i++) rect(c, x + 3, y + 11 + i * 4, w - 6, 1.4, "#231913");
    }
    rect(c, b.x + b.w / 2 - 0.8, y + 4, 1.6, 64, "#17100c");
    for (const s of [-1, 1]) oval(c, b.x + b.w / 2 + s * 4, y + 38, 1.5, 1.5, "#a08a5c");
  },
  desk(c, b) {
    const y = box(c, b, 30, "#54402f", "#6d5440");
    rect(c, b.x + 5, y + 4, 20, 20, "#443325", 1); rect(c, b.x + 30, y + 4, 21, 26, "#1b1410");
    rect(c, b.x + 6, y - 8, 14, 4, "#8b8673"); rect(c, b.x + 8, y - 10, 12, 3, "#7a4b45");
  },
  shoes(c, b) {
    const y = box(c, b, 26);
    for (let i = 0; i < 3; i++) { rect(c, b.x + 3 + i * 16, y + 4, 13, 18, "#1c1511"); oval(c, b.x + 9 + i * 16, y + 20, 5, 2.4, ["#6a4a40", "#4a4f58", "#5b5246"][i]); }
  },
  drawers(c, b) {
    const y = box(c, b, 46, "#5a4636", "#6c5542");
    for (let i = 0; i < 3; i++) { rect(c, b.x + 4, y + 4 + i * 13.5, b.w - 8, 11, "#493729", 1.5); oval(c, b.x + b.w / 2, y + 9.5 + i * 13.5, 3.4, 1.4, "#a08a5c"); }
    oval(c, b.x + 40, y - 9, 6, 8, "#7d8890"); oval(c, b.x + 40, y - 9, 4.4, 6.2, "#2b3138");
  },
  bed2(c, b) {
    rect(c, b.x - 2, b.y - 34, b.w + 4, 40, "#46342a", 4); rect(c, b.x + 5, b.y - 28, b.w - 10, 26, "#3a2a21", 3);
    rect(c, b.x, b.y - 2, b.w, b.h + 1, "#8d8576", 3);
    for (const s of [0, 1]) rect(c, b.x + 7 + s * 43, b.y + 3, 38, 17, "#a9a18f", 6);
    rect(c, b.x - 2, b.y + 24, b.w + 4, b.h - 24, "#5c4c56", 4);
    rect(c, b.x - 2, b.y + 24, b.w + 4, 8, "#8d8576", 3);
    rect(c, b.x - 2, b.y + b.h - 13, b.w + 4, 13, "#43363e", 3);
    line(c, "rgba(20,12,18,0.4)", 1.2, b.x + 18, b.y + 40, b.x + 26, b.y + 74); line(c, "rgba(20,12,18,0.4)", 1.2, b.x + 72, b.y + 38, b.x + 62, b.y + 70);
  },
  clock(c, b) {
    const y = box(c, b, 58, "#3d2d23", "#523f31");
    oval(c, b.x + 16, y + 11, 10, 10, "#b9ae94"); line(c, "#1a1310", 1.4, b.x + 16, y + 11, b.x + 16, y + 4); line(c, "#1a1310", 1.4, b.x + 16, y + 11, b.x + 11, y + 13);
    rect(c, b.x + 8, y + 25, 16, 26, "#1a1310", 1); line(c, "#8f7c4e", 1.4, b.x + 16, y + 26, b.x + 16, y + 42); oval(c, b.x + 16, y + 43, 3.6, 3.6, "#8f7c4e");
  },
  console(c, b) {
    const y = b.y + b.h - 26;
    rect(c, b.x, y, b.w, 5, wood[2], 1); rect(c, b.x + 3, y + 5, 3, 21, wood[1]); rect(c, b.x + b.w - 6, y + 5, 3, 21, wood[1]);
    rect(c, b.x + 22, y - 15, 11, 15, "#55616a", 4);
    line(c, "#4d4430", 1.4, b.x + 27, y - 15, b.x + 21, y - 30); line(c, "#4d4430", 1.4, b.x + 28, y - 15, b.x + 35, y - 27, b.x + 42, y - 22);
  },
  cabinet(c, b) {
    const y = box(c, b, 40, "#4e3c30", "#614c3c");
    for (const s of [0, 1]) rect(c, b.x + 3 + s * 19, y + 4, 17, 31, "#3e2f25", 1.5);
    for (const s of [-1, 1]) oval(c, b.x + 21 + s * 3.4, y + 20, 1.3, 1.3, "#a08a5c");
  },
  tv(c, b) {
    box(c, b, 22, "#40322a", "#57453a");
    const y = b.y + b.h - 62;
    rect(c, b.x + 8, y, 44, 34, "#2a2522", 4); rect(c, b.x + 12, y + 4, 29, 25, "#15181a", 5);
    oval(c, b.x + 46.5, y + 9, 2, 2, "#77705f"); oval(c, b.x + 46.5, y + 16, 2, 2, "#77705f");
    line(c, "#555", 1.2, b.x + 28, y, b.x + 17, y - 13); line(c, "#555", 1.2, b.x + 31, y, b.x + 43, y - 12);
  },
  toilet(c, b) {
    rect(c, b.x + 3, b.y - 14, 22, 18, "#969c97", 3); oval(c, b.x + 14, b.y + 18, 12, 11, "#8b918c"); oval(c, b.x + 14, b.y + 14, 10, 8, "#a5aaa4"); oval(c, b.x + 14, b.y + 14, 6.4, 5, "#26251f");
  },
  sink(c, b) {
    const y = box(c, b, 32, "#5e6460", "#9aa09a");
    for (const s of [0, 1]) rect(c, b.x + 4 + s * 18, y + 5, 16, 22, "#4f5551", 1.5);
    oval(c, b.x + 21, y - 4, 13, 3.6, "#5b605c"); rect(c, b.x + 19.5, y - 13, 3, 7, "#81857f", 1);
    const m = b.y - 58;
    rect(c, b.x + 5, m, 32, 27, "#3b423f", 2); rect(c, b.x + 7, m + 2, 28, 23, "#5f6d70", 1);
    line(c, "#22292b", 1, b.x + 20, m + 12, b.x + 9, m + 4); line(c, "#22292b", 1, b.x + 20, m + 12, b.x + 33, m + 7); line(c, "#22292b", 1, b.x + 20, m + 12, b.x + 24, m + 24); line(c, "#22292b", 1, b.x + 20, m + 12, b.x + 10, m + 21);
  },
  counter(c, b) {
    const y = box(c, b, 34, "#5d594b", "#85816f");
    for (let i = 0; i < 4; i++) { rect(c, b.x + 4 + i * 36, y + 4, 33, 7, "#4c493d", 1); oval(c, b.x + 20 + i * 36, y + 7.5, 3, 1.1, "#a39a7d"); rect(c, b.x + 4 + i * 36, y + 13, 33, 17, "#4c493d", 1); }
    rect(c, b.x + 78, y - 8, 30, 7, "#46443b", 2); rect(c, b.x + 91, y - 19, 2.6, 12, "#77766c");
    for (const s of [0, 1]) oval(c, b.x + 122 + s * 15, y - 4, 6, 2.6, "#1e1c19");
    oval(c, b.x + 122, y - 11, 8, 7, "#3c3a38"); rect(c, b.x + 128, y - 13, 12, 2.4, "#2a2826");
    for (let i = 0; i < 4; i++) line(c, "#7b776b", 1.6, b.x + 22 + i * 9, y - 44, b.x + 22 + i * 9, y - 34 + (i % 2) * 4);
    line(c, "#4a463b", 2, b.x + 16, y - 44, b.x + 56, y - 44);
  },
  fridge(c, b) {
    const y = box(c, b, 70, "#7c8079", "#949890");
    rect(c, b.x, y + 24, b.w, 1.6, "#3b3e3a"); rect(c, b.x + 4, y + 10, 2.4, 11, "#4b4e49"); rect(c, b.x + 4, y + 29, 2.4, 16, "#4b4e49");
    line(c, "rgba(70,46,30,0.6)", 3, b.x + 34, y + 66, b.x + 36, y + 50);
  },
  bin(c, b) { rect(c, b.x + 3, b.y - 8, 20, 26, "#4a4c49", 3); oval(c, b.x + 13, b.y - 8, 10, 3.4, "#1d1e1c"); },
  rack(c, b) {
    const y = b.y + b.h - 66;
    rect(c, b.x, y, b.w, 66, "#1a1715");
    for (let i = 0; i < 3; i++) { rect(c, b.x, y + 18 + i * 21, b.w, 3, "#5b4a3b"); for (let j = 0; j < 3; j++) rect(c, b.x + 4 + j * 14, y + 7 + i * 21 + (j % 2) * 3, 10, 11 - (j % 2) * 3, ["#5e5243", "#475056", "#6a5a48"][(i + j) % 3], 1); }
    rect(c, b.x, y, 2.5, 66, "#5b4a3b"); rect(c, b.x + b.w - 2.5, y, 2.5, 66, "#5b4a3b");
  },
  bed1(c, b) {
    rect(c, b.x - 2, b.y + b.h - 3, b.w + 4, 6, "rgba(0,0,0,0.4)", 3);
    rect(c, b.x - 1, b.y - 18, b.w + 2, 24, "#6b5645", 5);
    rect(c, b.x, b.y - 1, b.w, b.h, "#8f8a80", 4);
    rect(c, b.x + 10, b.y + 3, 40, 17, "#aaa598", 6);
    rect(c, b.x - 1.5, b.y + 25, b.w + 3, b.h - 27, "#586476", 4); rect(c, b.x - 1.5, b.y + 25, b.w + 3, 7, "#8f8a80", 3);
    for (let i = 0; i < 8; i++) oval(c, b.x + 10 + (i % 3) * 20, b.y + 42 + Math.floor(i / 3) * 16, 2.4, 2.4, "#7f8a99");
    rect(c, b.x - 1, b.y + b.h - 10, b.w + 2, 11, "#5a4738", 3);
  },
  sofa(c, b) {
    const y = b.y + b.h - 38;
    rect(c, b.x - 3, b.y + b.h - 3, b.w + 6, 7, "rgba(0,0,0,0.4)", 3);
    rect(c, b.x - 5, y + 4, 16, 34, "#46332f", 6); rect(c, b.x + b.w - 11, y + 4, 16, 34, "#46332f", 6);
    rect(c, b.x + 2, y - 4, b.w - 4, 14, "#6a4d46", 6); rect(c, b.x, y + 4, b.w, 34, "#573f3a", 5);
    line(c, "#2f211e", 1.2, b.x + b.w / 2, y + 8, b.x + b.w / 2, y + 36);
    c.fillStyle = "#a89d86"; c.beginPath(); c.moveTo(b.x + 20, y + 12); c.lineTo(b.x + 30, y + 16); c.lineTo(b.x + 23, y + 24); c.fill();
  },
  tub(c, b) {
    rect(c, b.x - 2, b.y + b.h - 3, b.w + 4, 6, "rgba(0,0,0,0.4)", 3);
    rect(c, b.x, b.y - 8, b.w, b.h + 8, "#8f9692", 14); rect(c, b.x + 7, b.y - 3, b.w - 14, 20, "#2a2f2e", 9);
    // 반쯤 쳐진 비닐 커튼
    line(c, "#5a5d59", 2.4, b.x - 4, b.y - 52, b.x + b.w + 4, b.y - 52);
    c.fillStyle = "rgba(150,156,142,0.9)";
    c.beginPath(); c.moveTo(b.x + 36, b.y - 52);
    for (let i = 0; i <= 8; i++) c.lineTo(b.x + 36 + i * 8.5, b.y + 14 + (i % 2) * 4);
    c.lineTo(b.x + b.w + 2, b.y - 52); c.fill();
    for (let i = 1; i < 8; i++) line(c, "rgba(70,76,66,0.55)", 1.4, b.x + 36 + i * 8.5, b.y - 50, b.x + 36 + i * 8.5, b.y + 13);
  },
  table(c, b) {
    rect(c, b.x - 2, b.y + b.h - 2, b.w + 4, 6, "rgba(0,0,0,0.45)", 3);
    // 바닥까지 늘어진 식탁보
    rect(c, b.x - 3, b.y - 20, b.w + 6, 40, "#8c8573", 4);
    c.fillStyle = "#6f6959"; c.beginPath(); c.moveTo(b.x - 3, b.y + 18);
    for (let i = 0; i <= 10; i++) c.lineTo(b.x - 3 + i * 11, b.y + b.h - (i % 2) * 5);
    c.lineTo(b.x + b.w + 3, b.y + 18); c.fill();
    for (let i = 1; i < 10; i++) line(c, "rgba(40,36,28,0.4)", 1.2, b.x - 3 + i * 11, b.y + 21, b.x - 3 + i * 11, b.y + b.h - 6);
    oval(c, b.x + 26, b.y - 3, 11, 5, "#b0aa98"); oval(c, b.x + 26, b.y - 3, 7, 3, "#8f8977"); oval(c, b.x + 78, b.y, 11, 5, "#b0aa98");
    line(c, "#4a453a", 1.6, b.x + 48, b.y - 6, b.x + 58, b.y + 4);
  },
  boxes(c, b) {
    rect(c, b.x, b.y - 6, 44, 50, "#6c5a45", 1); rect(c, b.x, b.y - 18, 44, 14, "#82705a", 1); rect(c, b.x + 19, b.y - 18, 6, 62, "#8e7f69");
    rect(c, b.x + 8, b.y - 40, 30, 24, "#5e4e3c", 1); rect(c, b.x + 8, b.y - 47, 30, 8, "#75644f", 1);
  },
};
/** 뒤로 돌아갈 수 있어 사람과 앞뒤를 따지는 가구 */
const LOOSE = new Set(["bed1", "sofa", "tub", "table", "boxes"]);
export const LOOSE_BLOCKS = BLOCKS.filter((b) => LOOSE.has(b.k));

function house(c: C, doors: readonly Door[]): void {
  const rnd = seeded(77);
  c.fillStyle = "#050507";
  c.fillRect(0, 0, W, H);
  for (const id of ROOM_IDS) { floor(c, id, ROOMS[id], rnd); face(c, id, ROOMS[id], rnd); }
  for (const { way, gap: g } of doors) {
    rect(c, g.x, g.y, g.w, g.h, "#43362c");
    if (way === "ns") {
      for (let y = g.y; y < g.y + g.h; y += 14) rect(c, g.x, y, g.w, 1.2, "rgba(16,10,8,0.6)");
      for (const x of [g.x - 5, g.x + g.w]) rect(c, x, g.y + 14, 5, 66, "#33271f");
      rect(c, g.x, g.y, 5, g.h, "rgba(0,0,0,0.35)"); rect(c, g.x + g.w - 5, g.y, 5, g.h, "rgba(0,0,0,0.35)");
    } else {
      rect(c, g.x, g.y - 30, g.w, 30, "#33271f"); rect(c, g.x, g.y, g.w, 4, "rgba(0,0,0,0.5)");
    }
  }
  // 아이 방: 창 · 깔개 · 장난감
  windowPane(c, 98, 24, 44); moon(c, 100, 104, 60, 74);
  oval(c, 170, 200, 58, 30, "#5d5560"); oval(c, 170, 200, 46, 23, "#6b616b");
  for (const [x, y, k] of [[214, 222, "#7a5148"], [226, 216, "#4f6170"], [219, 211, "#7d7046"]] as const) rect(c, x, y, 11, 11, k, 1);
  // 현관: 문 · 옆 창 · 깔개
  moon(c, 396, 104, 44, 60);
  rect(c, 386, 120, 60, 30, "#4d4640", 3); rect(c, 390, 124, 52, 22, "#5b534b", 2);
  exitDoor(c);
  // 안방: 창 두 쪽 · 액자
  windowPane(c, 622, 22, 22); moon(c, 604, 108, 34, 62);
  // 복도: 액자들
  for (const [x, w] of [[90, 26], [126, 20], [276, 24], [480, 30], [660, 22], [698, 28]]) {
    rect(c, x, 306, w, 24, "#2f241d", 1); rect(c, x + 3, 309, w - 6, 18, "#6f6654"); oval(c, x + w / 2, 317, 4, 5, "#3a332b"); rect(c, x + w / 2 - 6, 321, 12, 6, "#3a332b");
    // 얼굴만 긁혔다
    line(c, "#b5aa92", 1, x + w / 2 - 5, 313, x + w / 2 + 5, 320); line(c, "#b5aa92", 1, x + w / 2 + 5, 313, x + w / 2 - 4, 321);
  }
  rect(c, 60, 384, 740, 34, "#5a3f3d"); rect(c, 60, 387, 740, 2, "#7b6350"); rect(c, 60, 413, 740, 2, "#7b6350");
  // 거실: 깔개 · 뜯긴 액자 자국
  rect(c, 130, 572, 160, 52, "#4d4a45", 4); rect(c, 136, 577, 148, 42, "#5a5650", 3);
  rect(c, 270, 462, 46, 40, "rgba(200,190,160,0.12)");
  // 두꺼비집 전선
  line(c, "#23211f", 2.4, 952, 456, 952, 470); line(c, "#23211f", 2, 966, 456, 966, 480, 976, 492);
  for (const b of BLOCKS) if (!LOOSE.has(b.k)) paintBlock[b.k](c, b);
}

/** 현관문 (벽면에) */
function exitDoor(c: C): void {
  rect(c, 386, 14, 60, 68, "#2b211b");
  rect(c, 391, 19, 50, 61, "#5b2f2a");
  for (const [x, y, w, h] of [[396, 24, 18, 20], [418, 24, 18, 20], [396, 50, 18, 25], [418, 50, 18, 25]]) rect(c, x, y, w, h, "#4a2521", 1);
  oval(c, 435, 48, 2.6, 2.6, "#b79a55"); rect(c, 433.6, 53, 2.8, 5, "#120c0a", 1);
  // 문틈으로 새는 달빛
  rect(c, 391, 79, 50, 1.6, "#9db3cf");
}

let baked: { img: HTMLCanvasElement; res: number } | undefined;
/** 게임을 나가면 버린다 (폰 메모리) */
export const dropHouse = (): void => { baked = undefined; };
/** 집 한 장을 붙인다. res 가 바뀔 때만 다시 굽는다 */
export function drawHouse(ctx: C, doors: readonly Door[], res: number): void {
  if (baked?.res !== res) {
    const img = document.createElement("canvas");
    img.width = Math.round(W * res);
    img.height = Math.round(H * res);
    const c = img.getContext("2d")!;
    c.scale(res, res);
    house(c, doors);
    lift(c);
    baked = { img, res };
  }
  ctx.drawImage(baked.img, 0, 0, W, H);
}

export function drawLoose(ctx: C, b: Block): void {
  drawBaked(ctx, `horror-${b.k}`, { x: b.x - 10, y: b.y - 60, w: b.w + 20, h: b.h + 68 }, (c) => { paintBlock[b.k](c, b); lift(c); });
}

/** 문짝: 위아래 문은 벽면에 (왼쪽 경첩으로 접힌다), 좌우 문은 벽 속 가는 줄 → 열리면 벽면처럼 펼쳐진다 */
export function drawDoor(ctx: C, d: Door): void {
  if (d.arch) return;
  const g = d.gap;
  if (d.way === "ns") {
    const top = g.y + 16, k = 1 - d.open * 0.82;
    ctx.save();
    ctx.translate(g.x, top);
    ctx.scale(k, 1);
    drawBaked(ctx, "horror-leaf", { x: 0, y: 0, w: 48, h: 64 }, leaf);
    ctx.restore();
    return;
  }
  if (d.open < 0.5) {
    rect(ctx, g.x + 5, g.y - 26, 7, g.h + 26, "#4e3a2d"); rect(ctx, g.x + 5, g.y - 26, 7, 26, "#6a5240");
    if (d.locked) { rect(ctx, g.x + 1, g.y + 14, 7, 11, "#8a8272", 1.5); rect(ctx, g.x + 3, g.y + 18, 2, 4, "#15110e"); }
    return;
  }
  ctx.save();
  ctx.translate(g.x + 14, g.y - 60);
  ctx.scale((d.open - 0.5) * 1.8, 1);
  drawBaked(ctx, "horror-leaf", { x: 0, y: 0, w: 48, h: 64 }, leaf);
  ctx.restore();
}
function leaf(c: C): void {
  rect(c, 0, 0, 48, 64, "#5a4535"); rect(c, 5, 5, 38, 24, "#493729", 1); rect(c, 5, 34, 38, 25, "#493729", 1);
  line(c, "rgba(20,12,8,0.5)", 1, 12, 8, 14, 26); line(c, "rgba(20,12,8,0.5)", 1, 33, 38, 31, 56);
  rect(c, 0, 0, 2, 64, "rgba(0,0,0,0.4)"); oval(c, 41, 32, 2.2, 2.2, "#a08a5c");
  lift(c);
}

/** 벽에 붙은 크레파스 그림 자리 (가운데 x, 위 y) */
const HUNG: Record<string, P> = { "draw-child": { x: 58, y: 24 }, "draw-bed": { x: 770, y: 24 }, "draw-bath": { x: 516, y: 464 }, "draw-kitchen": { x: 834, y: 486 } };
export function drawHung(ctx: C, at: string, d: Drawing, gone: boolean): void {
  const p = HUNG[at];
  const w = at === "draw-kitchen" ? 26 : 34;
  const h = (w * PAPER.h) / PAPER.w;
  drawBaked(ctx, `horror-${at}-${d.seed}-${gone ? 1 : 0}`, { x: p.x - w / 2, y: p.y, w, h }, (c) => {
    c.translate(p.x - w / 2, p.y);
    c.scale(w / PAPER.w, h / PAPER.h);
    paintDrawing(c, d.mark, d.count, d.near, gone, d.seed);
  });
}

/** 거실 벽 금고. on: 전기가 들어와 불이 켜졌다 */
export function drawSafe(ctx: C, slots: readonly Mark[], on: boolean, open: boolean): void {
  drawBaked(ctx, `horror-safe-${slots.join()}-${on ? 1 : 0}${open ? 1 : 0}`, { x: 268, y: 460, w: 50, h: 46 }, (c) => {
    rect(c, 270, 464, 46, 38, "#23262a", 3);
    if (open) { rect(c, 275, 469, 36, 28, "#08090a", 1); rect(c, 311, 462, 6, 42, "#565c62", 1); return; }
    rect(c, 273, 467, 40, 32, "#50565c", 2);
    slots.forEach((m, i) => drawMark(c, m, 279 + i * 9.2, 474, 3.2, seeded(i + 3)));
    rect(c, 276, 480, 25, 8, on ? "#7fd6a0" : "#15181a", 1);
    oval(c, 307, 486, 3.6, 3.6, "#2c3034"); oval(c, 307, 486, 1.6, 1.6, "#7d848a");
  });
}
export function drawFuseBox(ctx: C, fuses: readonly boolean[], open: boolean): void {
  drawBaked(ctx, `horror-fuse-${fuses.map(Number).join("")}${open ? 1 : 0}`, { x: 934, y: 468, w: 38, h: 36 }, (c) => {
    rect(c, 936, 470, 34, 32, "#6a6d69", 2); rect(c, 939, 473, 28, 26, "#2b2d2b", 1);
    fuses.forEach((f, i) => { rect(c, 941 + i * 5, 479, 3.6, 13, "#11120f"); rect(c, 941 + i * 5, f ? 479 : 486, 3.6, 6, f ? "#8fd3a0" : "#a5584a"); });
  });
}
/** 켜진 텔레비전 화면: 지지직 무늬 네 장을 돌려 쓴다 */
export function drawTv(ctx: C, t: number): void {
  const n = Math.floor(t * 9) % 4;
  drawBaked(ctx, `horror-static-${n}`, { x: 192, y: 482, w: 29, h: 25 }, (c) => {
    const rnd = seeded(n + 40);
    rect(c, 192, 482, 29, 25, "#7f93a0", 5);
    for (let i = 0; i < 170; i++) rect(c, 193 + rnd() * 26, 483 + rnd() * 22, 1.6, 1, rnd() > 0.5 ? "#c7d6de" : "#47545d");
  });
}
/** 뒤진 서랍은 열려 있다 */
export function drawRummaged(ctx: C, id: string): void {
  if (id === "search-bed") { rect(ctx, 562, 73, 52, 9, "#17100c", 1); rect(ctx, 561, 80, 54, 9, "#5d4838", 1); }
  else if (id === "search-living") rect(ctx, 126, 504, 34, 31, "#120d0a", 1);
  else if (id === "search-bath") rect(ctx, 402, 511, 34, 22, "#121514", 1);
  else { rect(ctx, 677, 514, 32, 7, "#15140f", 1); rect(ctx, 676, 520, 34, 8, "#66624f", 1); }
}
/** 안방 이불 속에 누군가 누운 듯한 모양 (나중에 없어진다) */
export function drawLump(ctx: C): void {
  drawBaked(ctx, "horror-lump", { x: 690, y: 72, w: 52, h: 94 }, (c) => {
    c.fillStyle = "#66555f"; c.beginPath(); c.ellipse(716, 130, 20, 34, 0, 0, 7); c.fill();
    c.fillStyle = "#74626c"; c.beginPath(); c.ellipse(712, 116, 12, 17, 0, 0, 7); c.fill();
    line(c, "rgba(20,12,18,0.5)", 1.4, 700, 146, 726, 156);
  });
}
/** 책상 위 손전등 */
export function drawTorchItem(ctx: C, t: number): void {
  rect(ctx, 176, 63, 14, 4.6, "#2d3136", 1.6); rect(ctx, 188, 61.6, 5, 7.4, "#a9b0b5", 1);
  const k = Math.max(0, Math.sin(t * 2)) ** 6;
  if (k > 0.05) { ctx.globalAlpha = k; line(ctx, "#fff", 1.2, 191, 58, 191, 50); line(ctx, "#fff", 1.2, 187, 54, 195, 54); ctx.globalAlpha = 1; }
}
/** 손에 쥔 손전등 (손 자리 · 비추는 쪽) */
export function drawTorch(ctx: C, x: number, y: number, a: number, on: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  rect(ctx, -4, -2.2, 12, 4.4, "#2d3136", 1.6);
  rect(ctx, 7, -3.6, 4.4, 7.2, "#8d949a", 1);
  if (on) rect(ctx, 11, -3, 1.6, 6, "#fffbe6", 0.8);
  ctx.restore();
}
/** 켜진 천장등이 있는 자리 (복도 셋 · 현관) */
export const BULBS: readonly P[] = [{ x: 180, y: 392 }, { x: 430, y: 392 }, { x: 690, y: 392 }, { x: 416, y: 170 }];
/** 창 달빛이 비추는 자리 */
export const MOONS: readonly (P & { r: number; k: number })[] = [{ x: 128, y: 130, r: 120, k: 0.42 }, { x: 420, y: 118, r: 96, k: 0.34 }, { x: 620, y: 130, r: 96, k: 0.36 }];
