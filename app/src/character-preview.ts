import { drawPastelEyes } from "./pastel-eyes";

const form = document.querySelector("form")!;
const canvas = document.querySelector("canvas")!;
const ctx = canvas.getContext("2d")!;
const skin = "#ffe4d2";
const outline = "#a17e70";

function choose(label: string, names: string[]) {
  const field = document.createElement("label");
  field.textContent = label;
  const select = document.createElement("select");
  names.forEach((name, i) => select.add(new Option(name, String(i))));
  field.append(select);
  form.append(field);
  return select;
}

const hair = choose("머리", ["밤색 단발", "분홍 양갈래", "짧은 갈색 머리"]);
const hat = choose("모자", ["밀짚모자", "살구색 베레모", "없음"]);
const top = choose("상의", ["분홍 블라우스", "하늘색 세일러복", "버터색 후드"]);
const bottom = choose("하의", ["코코아 반바지", "라벤더 치마"]);
const shoes = choose("신발", ["갈색 구두", "노란 장화"]);

const walk = document.createElement("input");
walk.type = "checkbox";
const walkLabel = document.createElement("label");
walkLabel.className = "walk";
walkLabel.append(walk, "걷기 미리보기");
form.append(walkLabel);

function shape(path: Path2D, color: string, edge?: string) {
  ctx.fillStyle = color;
  ctx.fill(path);
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.stroke(path);
  }
}

function oval(x: number, y: number, rx: number, ry: number, color: string, edge?: string) {
  const path = new Path2D();
  path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  shape(path, color, edge);
}

const face = new Path2D("M-14 -1 C-14 -9 -8 -15 0 -15 C8 -15 14 -9 14 -1 C19 -2 19 7 13 7 C10 12 6 14 0 14 C-6 14 -10 12 -13 7 C-19 7 -19 -2 -14 -1 Z");
const bangs = new Path2D("M-15 3 C-18 -3 -14 -13 -8 -16 C-3 -19 7 -18 12 -14 C17 -10 18 -3 15 3 C13 0 11 -3 9 -7 C8 -3 4 -2 1 -4 C-1 -5 -2 -7 -3 -9 C-5 -4 -8 -2 -11 -3 Q-12 1 -15 3 Z");
const shortBangs = new Path2D("M-15 2 Q-17 -2 -15 -7 L-17 -8 Q-13 -9 -12 -13 L-13 -15 Q-9 -14 -6 -17 Q2 -21 10 -16 Q17 -12 16 -6 L18 -5 Q16 -4 15 1 Q11 -1 8 -7 Q6 -4 2 -5 L0 -9 Q-3 -4 -7 -5 L-7 -8 Q-10 -2 -15 2 Z");
const shirt = new Path2D("M-4 0 Q0 3 4 0 Q8 0 10 4 L12 8 Q10 11 7 10 L8 15 Q0 18 -8 15 L-7 10 Q-10 11 -12 8 L-10 4 Q-8 0 -4 0 Z");
const skirt = new Path2D("M-6 0 Q0 1 6 0 L10 9 Q0 13 -10 9 Z");
const shorts = new Path2D("M-7 0 H7 L8 8 Q4 11 1 8 L0 5 L-1 8 Q-4 11 -8 8 Z");
const collar = new Path2D("M-5 0 L0 3 L5 0 L6 3 L2 7 L0 5 L-2 7 L-6 3 Z");
const bow = new Path2D("M0 0 Q-5 -5 -5 -1 Q-6 4 0 1 Q6 4 5 -1 Q5 -5 0 0 Z");

function drawHead(hairId: number, hatId: number, look: { x: number; y: number }) {
  const color = ["#a87b6b", "#dea3ab", "#937267"][hairId];
  if (hairId === 0) {
    oval(-12, 3, 6, 9, color, outline);
    oval(12, 3, 6, 9, color, outline);
  } else if (hairId === 1) {
    for (const side of [-1, 1]) {
      oval(16 * side, 4, 5.5, 6.5, color, outline);
      oval(15 * side, 0, 2.4, 2.2, "#ba7f8d");
    }
  }
  shape(face, skin, outline);
  oval(-9, 7, 3, 2, "#f4aaa0");
  oval(9, 7, 3, 2, "#f4aaa0");
  shape(hairId === 2 ? shortBangs : bangs, color, outline);
  drawPastelEyes(ctx, 0, -2.3, look);

  if (hatId === 0) {
    ctx.rotate(-0.1);
    oval(0, -12, 21, 6, "#edbf84", "#b88b62");
    oval(0, -16, 12, 8, "#f6d39d", "#b88b62");
    oval(0, -13, 12, 2, "#c5877d");
    ctx.translate(12, -15);
    shape(bow, "#e3a5a0", "#ba807a");
  } else if (hatId === 1) {
    ctx.rotate(-0.25);
    oval(0, -15, 16, 6.5, "#d98d83", "#ad7169");
    oval(1, -22, 2, 1.5, "#d98d83", "#ad7169");
  }
}

let look = { x: 0, y: 0 };
canvas.onpointermove = (e) => {
  const box = canvas.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width - 0.5;
  const y = (e.clientY - box.top) / box.height - 0.45;
  const length = Math.max(0.16, Math.hypot(x, y));
  look = { x: x / length, y: y / length };
};

function frame(ms: number) {
  const step = walk.checked ? Math.sin(ms / 95) : 0;
  const bob = Math.abs(step);
  ctx.setTransform(5, 0, 0, 5, 180, 0);
  ctx.clearRect(-36, 0, 72, 72);
  ctx.translate(0, 3);
  ctx.lineWidth = 0.8;
  ctx.lineJoin = "round";
  oval(0, 62, 13, 2.1, "#ebd6c8");

  const boot = shoes.selectedIndex === 1;
  for (const side of [-1, 1]) {
    const y = side * step * 1.6;
    oval(side * 3.8, 54 + y, 2.6, 5.2, skin, outline);
    oval(side * 4, 59 + y - (boot ? 1 : 0), 3.4, boot ? 3.7 : 2.5, boot ? "#edbf7e" : "#a47e6f", outline);
  }
  ctx.save();
  ctx.translate(0, 46 - bob);
  const dress = bottom.selectedIndex === 1;
  shape(dress ? skirt : shorts, dress ? "#b9a5c9" : "#a98675", outline);
  ctx.restore();

  ctx.save();
  ctx.translate(0, 34 - bob);
  const topId = top.selectedIndex;
  for (const side of [-1, 1]) oval(side * 10, 11 + side * step, 2.8, 3.3, skin, outline);
  shape(shirt, ["#e7a5b0", "#aac2db", "#f4d48e"][topId], outline);
  shape(collar, topId === 2 ? "#edbe74" : "#fff4e8");
  ctx.translate(0, 5);
  shape(bow, ["#c78392", "#708bad", "#d59d61"][topId]);
  ctx.restore();

  ctx.save();
  ctx.translate(0, 24 - bob);
  drawHead(hair.selectedIndex, hat.selectedIndex, look);
  ctx.restore();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
