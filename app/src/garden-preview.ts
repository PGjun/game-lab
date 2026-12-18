import { drawFlowers, fillLawn, PLAYER_COLORS } from "@party/art";
import { drawKid } from "../../games/fish/src/kid";
import { cropArt as crops, drawPlant, drawTent, oval, type Stage } from "../../games/fish/src/gardenart";

type Plant = { crop: (typeof crops)[number]; stage: Stage };
const stages = ["씨앗", "새싹", "자라는 중", "수확 가능"] as const;

function scene(ctx: CanvasRenderingContext2D, x: number, y: number, color = 0) {
  fillLawn(ctx, 0, 0, 320, 168);
  drawFlowers(ctx, [
    { x: 44, y: 61, c: "#fff1b4", s: 0.8 }, { x: 74, y: 141, c: "#fff5e6", s: 0.68 },
    { x: 247, y: 46, c: "#fff1b4", s: 0.85 }, { x: 271, y: 119, c: "#ffd9d1", s: 0.86 },
    { x: 282, y: 125, c: "#fff5e6", s: 0.7 },
  ]);
  drawKid(ctx, { x, y }, color, 0.8, {
    look: { x: 0.7, y: 0.5 }, hair: 2, eye: 0, blush: 0, shape: 0, outfit: -1, hat: -1, step: 0, stride: 0,
  });
}

const TILE = 28;
const BED = { x: 130, y: 79 };
const plantingSpots = [[0, 0], [1, 0], [0, 1], [1, 1]] as const;

const soilColors = [
  { soil: "#cdb087", grain: "#b5956d", light: "#dfc69d" },
  { soil: "#bb926b", grain: "#a78160", light: "#cdab82" },
  { soil: "#af8c70", grain: "#97765f", light: "#c0a081" },
];

const darkSoils = [
  { soil: "#795641", shade: "#684836", light: "#926b50", marks: 80, size: 1.0, depth: 0.54, turn: 0.9 },
  { soil: "#76523d", shade: "#5c3e2e", light: "#956c4e", marks: 26, size: 2.7, depth: 0.64, turn: 1.7 },
  { soil: "#60473b", shade: "#4e382f", light: "#77564a", marks: 34, size: 2.1, depth: 0.82, turn: 1.4 },
  { soil: "#78533c", shade: "#5e3e2d", light: "#94684b", marks: 29, size: 2.5, depth: 0.28, turn: 0.42 },
  { soil: "#6f4e3b", shade: "#573a2c", light: "#886246", marks: 42, size: 1.1, depth: 0.48, turn: 0.8 },
  { soil: "#70513f", shade: "#5a4234", light: "#8e7058", marks: 42, size: 1.5, depth: 0.68, turn: 1.8 },
];

function drawDarkSoil(ctx: CanvasRenderingContext2D, w: number, variant: number) {
  const { shade, light, marks, size, depth, turn } = darkSoils[variant];
  if (variant === 4) {
    ctx.lineCap = "round";
    for (const y of [12, 27, 43]) {
      const groove = new Path2D();
      groove.moveTo(5, y);
      groove.bezierCurveTo(w * 0.28, y - 2, w * 0.66, y + 3, w - 5, y - 1);
      ctx.strokeStyle = light;
      ctx.lineWidth = 7;
      ctx.stroke(groove);
      ctx.strokeStyle = shade;
      ctx.lineWidth = 2;
      ctx.stroke(groove);
    }
  }

  const count = Math.round(marks * w / (2 * TILE));
  for (let i = 0; i < count; i++) {
    const x = 4 + (i * 17.13 + i * i * 0.29) % (w - 8);
    const y = 4 + (i * 10.81 + i * i * 0.37) % 48;
    const radius = size * (0.55 + (i % 7) * 0.14);
    const angle = variant === 3 ? -0.55 + (i % 5 - 2) * turn / 4 : (i % 7 - 3) * turn / 3;
    oval(ctx, x, y, radius, radius * depth, i % 4 === 0 ? light : shade, angle);
    if (variant === 1 || variant === 3) {
      oval(ctx, x - 0.35, y - 0.85, radius * 0.76, radius * depth * 0.56, light, angle);
    }
    if (variant === 5 && i % 8 === 0) {
      oval(ctx, x, y - 0.4, radius * 1.35, radius * 0.72, "#a49376", angle);
    }
  }
}

function drawBed(ctx: CanvasRenderingContext2D, style: number, joined: boolean) {
  const w = (joined ? 4 : 2) * TILE;
  const darkVariant = style - soilColors.length;
  const { soil } = darkSoils[darkVariant] ?? soilColors[style];
  const edge = new Path2D();
  edge.moveTo(2, 7);
  edge.quadraticCurveTo(2, 2, 9, 2);
  edge.bezierCurveTo(w * 0.33, 1, w * 0.7, 3, w - 8, 2);
  edge.quadraticCurveTo(w - 2, 2, w - 2, 8);
  edge.bezierCurveTo(w - 3, 19, w - 1, 37, w - 2, 48);
  edge.quadraticCurveTo(w - 2, 54, w - 9, 54);
  edge.bezierCurveTo(w * 0.68, 55, w * 0.35, 53, 9, 54);
  edge.quadraticCurveTo(2, 54, 2, 48);
  edge.bezierCurveTo(3, 35, 0, 19, 2, 7);
  edge.closePath();

  ctx.save();
  ctx.translate(BED.x, BED.y);
  ctx.fillStyle = soil;
  ctx.fill(edge);
  ctx.clip(edge);

  if (darkVariant >= 0) {
    drawDarkSoil(ctx, w, darkVariant);
    ctx.restore();
    return;
  }

  const { grain, light } = soilColors[style];
  if (style === 1) {
    for (const y of [16, 40]) {
      ctx.lineCap = "round";
      ctx.strokeStyle = light;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(7, y);
      ctx.bezierCurveTo(w * 0.32, y - 2, w * 0.7, y + 2, w - 7, y);
      ctx.stroke();
      ctx.strokeStyle = "#ac845e";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(8, y + 5);
      ctx.bezierCurveTo(w * 0.32, y + 4, w * 0.7, y + 7, w - 8, y + 5);
      ctx.stroke();
    }
  }

  const dots = style === 2 ? 26 : 18;
  for (let i = 0; i < dots * (joined ? 2 : 1); i++) {
    const x = 5 + (i * 17.13 + i * i * 0.29) % (w - 10);
    const y = 4 + (i * 10.81 + i * i * 0.37) % 47;
    const size = style === 2 ? 1.1 + (i % 4) * 0.42 : 0.7 + (i % 3) * 0.4;
    oval(ctx, x, y, size, size * 0.48, i % 3 ? light : grain, (i % 5 - 2) * 0.38);
  }
  ctx.restore();
}

function context(id: string) {
  const ctx = document.querySelector<HTMLCanvasElement>(id)!.getContext("2d")!;
  ctx.scale(2, 2);
  return ctx;
}

const tent = context("#tent");
const tentColor = document.querySelector<HTMLSelectElement>("#tent-color")!;
const colorNames = ["분홍", "하늘", "노랑", "민트", "보라", "주황", "연두", "크림", "빨강", "파랑", "청록", "자주", "갈색", "회색", "남색", "초록"];
PLAYER_COLORS.forEach((_, index) => tentColor.add(new Option(colorNames[index], String(index))));
function renderTent() {
  const color = tentColor.selectedIndex;
  scene(tent, 94, 103, color);
  drawTent(tent, color);
}
tentColor.onchange = renderTent;
renderTent();

const garden = context("#garden");
const seed = document.querySelector<HTMLSelectElement>("#crop")!;
crops.forEach(({ name }, i) => seed.add(new Option(name, String(i))));
const status = document.querySelector<HTMLElement>("#garden-status")!;
const grow = document.querySelector<HTMLButtonElement>("#grow")!;
const reset = document.querySelector<HTMLButtonElement>("#reset-garden")!;
const grid = document.querySelector(".garden-cells")!;
const choices = [...document.querySelectorAll<HTMLButtonElement>(".garden-choices button")];
const joinBeds = document.querySelector<HTMLInputElement>("#join-beds")!;
let bedStyle = choices.findIndex((button) => button.getAttribute("aria-pressed") === "true");
const plots: (Plant | null)[] = [
  { crop: crops[0], stage: 0 }, { crop: crops[1], stage: 1 },
  { crop: crops[2], stage: 2 }, { crop: crops[4], stage: 3 },
];
const buttons = plots.map((_, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.onclick = () => {
    const current = plots[index];
    if (!current) {
      const crop = crops[seed.selectedIndex];
      plots[index] = { crop, stage: 0 };
      status.textContent = `${crop.name} 씨앗을 심었어요.`;
    } else if (current.stage === 3) {
      plots[index] = null;
      status.textContent = `${current.crop.name} 수확 완료!`;
    } else {
      status.textContent = `아직 ${current.crop.name} 재배 중이에요. ‘한 단계 자라기’를 눌러 보세요.`;
    }
    renderGarden();
  };
  grid.append(button);
  return button;
});

function renderGarden() {
  scene(garden, 103, 112);
  drawBed(garden, bedStyle, joinBeds.checked);
  plots.forEach((plant, index) => {
    const [column, row] = plantingSpots[index];
    if (plant) {
      garden.save();
      garden.translate(BED.x + (column + 0.5) * TILE, BED.y + (row + 0.63) * TILE);
      garden.scale(0.73, 0.73);
      drawPlant(garden, plant.crop, plant.stage, 0, 0);
      garden.restore();
    }
    const name = plant ? `${plant.crop.name} · ${stages[plant.stage]}` : "빈 칸 · 씨앗 심기";
    buttons[index].setAttribute("aria-label", `${index + 1}번 ${name}`);
    buttons[index].title = name;
  });
  grow.disabled = !plots.some((plant) => plant && plant.stage < 3);
  reset.disabled = plots.every((plant) => !plant);
}

choices.forEach((button, index) => {
  button.onclick = () => {
    choices[bedStyle].setAttribute("aria-pressed", "false");
    bedStyle = index;
    button.setAttribute("aria-pressed", "true");
    renderGarden();
  };
});
joinBeds.onchange = renderGarden;

grow.onclick = () => {
  plots.forEach((plant) => { if (plant && plant.stage < 3) plant.stage = (plant.stage + 1) as Stage; });
  status.textContent = plots.some((plant) => plant?.stage === 3) ? "다 자란 칸은 눌러서 수확할 수 있어요." : "채소가 한 단계 자랐어요.";
  renderGarden();
};
reset.onclick = () => {
  plots.fill(null);
  status.textContent = "채소를 고르고 빈 칸을 눌러 씨앗을 심어 보세요.";
  renderGarden();
};
renderGarden();

const gallery = document.querySelector(".crop-gallery")!;
for (const crop of crops) {
  const card = document.createElement("article");
  card.className = "concept";
  const title = document.createElement("h2");
  title.textContent = crop.name;
  const row = document.createElement("div");
  row.className = "crop-stages";
  card.append(title, row);
  for (const stage of [0, 1, 2, 3] as const) {
    const figure = document.createElement("figure");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 120;
    canvas.setAttribute("role", "img");
    const label = stage === 3 ? "수확한 모습" : stages[stage];
    canvas.setAttribute("aria-label", `${crop.name} ${label}`);
    const caption = document.createElement("figcaption");
    caption.textContent = label;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(2, 2);
    if (stage < 3) oval(ctx, 30, 43, 18, 7, "#c7996e");
    drawPlant(ctx, crop, stage, 30, stage === 3 ? 34 : 42, stage === 3);
    figure.append(canvas, caption);
    row.append(figure);
  }
  gallery.append(card);
}
