import { drawFish } from "../../games/fish/src/fishart";
import { drawPastelEyes } from "./pastel-eyes";

const designs = [
  {
    head: new Path2D("M-15 1 C-16 -8 -10 -13 -3 -13 C5 -15 15 -10 15 -3 C18 5 12 11 3 11 C-7 12 -15 9 -15 1 Z"),
    mouth: new Path2D("M-1 5 q2 1 4 0"),
    face: "#f6d2a2", shirt: "#8ea3ba", jaw: 1,
  },
  {
    head: new Path2D("M-15 3 Q-16 -7 -6 -10 Q-1 -18 5 -17 Q4 -14 8 -11 Q17 -6 15 4 Q14 11 1 12 Q-12 12 -15 3 Z"),
    mouth: new Path2D("M-1 6 h3"),
    face: "#ccdda2", shirt: "#e6bd78", jaw: 3,
  },
  {
    head: new Path2D("M-13 -10 Q-3 -12 9 -13 Q14 -13 15 -7 L16 4 Q16 9 11 10 L-8 12 Q-14 12 -15 6 L-16 -4 Q-17 -8 -13 -10 Z"),
    mouth: new Path2D("M-2 4 q1 2 3 1"),
    face: "#edb4a4", shirt: "#a8a0ca", jaw: 0,
  },
];
type Design = (typeof designs)[number];
type Look = { x: number; y: number };

const walk = document.querySelector<HTMLInputElement>("#walk")!;
const carry = document.querySelector<HTMLInputElement>("#carry")!;
const cards = [...document.querySelectorAll<HTMLElement>(".concept")].map((card, index) => ({
  design: designs[index % designs.length],
  humanBody: index >= designs.length,
  contexts: [...card.querySelectorAll("canvas")].map((canvas) => canvas.getContext("2d")!),
  look: { x: 0, y: 0 },
}));
const outline = "#614939";

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, edged = true) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  if (edged) ctx.stroke();
}

function drawConceptHead(ctx: CanvasRenderingContext2D, design: Design, look: Look, x = 0, y = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.fillStyle = design.face;
  ctx.fill(design.head);
  ctx.stroke(design.head);
  drawPastelEyes(ctx, 0, -5 + design.jaw, look);
  ctx.stroke(design.mouth);
  ctx.restore();
}

function drawConcept(ctx: CanvasRenderingContext2D, design: Design, look: Look, step: number, holding: boolean) {
  const scale = ctx.canvas.width / 64;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, 64, 64);
  ctx.translate(holding ? 25 : 32, 27 - Math.abs(step) * 1.4);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  oval(ctx, 0, 22 + Math.abs(step), 13, 2.1, "#61493929", false);
  oval(ctx, -4, 19 + step * 2, 4, 3, outline, false);
  oval(ctx, 4, 19 - step * 2, 4, 3, outline, false);
  oval(ctx, 0, 13, 9, 8, design.shirt);
  oval(ctx, -9, 13 + step, 2.4, 2.7, design.face);

  drawConceptHead(ctx, design, look);
  if (holding) {
    ctx.beginPath();
    ctx.moveTo(7, 13);
    ctx.lineTo(14, 9);
    ctx.stroke();
    drawFish(ctx, 7, 18, 5, 22);
    oval(ctx, 14, 9, 2.4, 2.7, design.face);
  } else {
    oval(ctx, 9, 13 - step, 2.4, 2.7, design.face);
  }
}

const tunic = new Path2D("M-5 8 Q-8.5 8 -9 12 L-8 21 Q0 24 8 21 L9 12 Q8.5 8 5 8 Z");
const collar = new Path2D("M-3 10 Q0 12 3 10 L2 12 Q0 13.5 -2 12 Z");

function drawHumanConcept(ctx: CanvasRenderingContext2D, design: Design, look: Look, step: number, holding: boolean) {
  const scale = ctx.canvas.width / 64;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, 64, 64);
  const bounce = Math.abs(step) * 1.3;
  ctx.translate(holding ? 25 : 32, 24 - bounce);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  oval(ctx, 0, 32 + bounce, 13, 2.1, "#61493929", false);

  for (const side of [-1, 1]) {
    const y = side * step * 2;
    oval(ctx, side * 4, 24 + y, 2.7, 5, design.face);
    oval(ctx, side * 4.4, 29 + y, 3.4, 2.4, "#795b4b");
  }

  const handX = holding ? 14 : 10.5;
  const handY = holding ? 10 : 18 - step;
  ctx.beginPath();
  ctx.moveTo(-7, 11);
  ctx.lineTo(-10.5, 18 + step);
  ctx.moveTo(7, 11);
  ctx.lineTo(handX, handY);
  ctx.lineWidth = 5.5;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = design.shirt;
  ctx.stroke();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;

  ctx.fillStyle = design.shirt;
  ctx.fill(tunic);
  ctx.stroke(tunic);
  ctx.fillStyle = "#fff0d9";
  ctx.fill(collar);
  oval(ctx, -10.5, 18 + step, 2.3, 2.6, design.face);
  drawConceptHead(ctx, design, look);
  if (holding) drawFish(ctx, 7, handX + 4, handY - 4, 22);
  oval(ctx, handX, handY, 2.3, 2.6, design.face);
}

let frameId = 0;
function render(now: number) {
  const step = walk.checked ? Math.sin(now / 90) : 0;
  for (const card of cards) {
    for (const ctx of card.contexts) {
      if (card.humanBody) drawHumanConcept(ctx, card.design, card.look, step, carry.checked);
      else drawConcept(ctx, card.design, card.look, step, carry.checked);
    }
  }
  frameId = walk.checked ? requestAnimationFrame(render) : 0;
}
function refresh() {
  if (!frameId) frameId = requestAnimationFrame(render);
}

for (const card of cards) {
  for (const { canvas } of card.contexts) {
    canvas.addEventListener("pointermove", (e) => {
      const bounds = canvas.getBoundingClientRect();
      const x = (e.clientX - bounds.left) / bounds.width - 0.5;
      const y = (e.clientY - bounds.top) / bounds.height - 0.42;
      const length = Math.max(0.2, Math.hypot(x, y));
      card.look = { x: x / length, y: y / length };
      refresh();
    });
    canvas.addEventListener("pointerleave", () => {
      card.look = { x: 0, y: 0 };
      refresh();
    });
  }
}
walk.addEventListener("change", refresh);
carry.addEventListener("change", refresh);
refresh();
