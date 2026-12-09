import { drawFlowers, fillLawn } from "@party/art";
import { drawKid } from "../../games/fish/src/kid";

const crops = [
  { name: "당근", seed: "#bc965d", skin: "#e98d4d", light: "#ffb26b", leaf: "#78a052", shade: "#4f8649",
    roots: "M-10 -3 C-13 -11 10 -12 10 -3 Q7 7 -1 19 Q-5 22 -5 16Z", leafShape: "M0 0 Q-14 -1 -17 -13 Q-11 -11 -8 -14 Q-17 -17 -15 -22 Q-9 -23 -5 -15 Q-8 -23 -4 -26 Q1 -25 2 -14 Q4 -24 9 -23 Q13 -20 6 -12 Q14 -17 17 -12 Q20 -6 0 0Z" },
  { name: "무", seed: "#a36c50", skin: "#f4ecd6", light: "#fff9e9", leaf: "#82a95a", shade: "#54864a",
    roots: "M-11 -5 Q-9 -13 5 -10 C17 -8 13 3 6 10 Q1 17 -3 19 Q-10 17 -11 -5Z", leafShape: "M0 0 C-10 0 -16 -7 -13 -12 Q-23 -15 -20 -21 Q-8 -23 -4 -12 Q-12 -26 -5 -29 Q5 -31 3 -14 Q7 -23 14 -22 Q21 -21 12 -13 Q20 -15 19 -8 Q15 -1 0 0Z" },
  { name: "양파", seed: "#675144", skin: "#d4a15a", light: "#edc681", leaf: "#79a665", shade: "#548c61",
    roots: "M-3 -12 Q-1 -9 1 -12 Q3 -6 8 -3 C20 4 14 16 3 17 C-8 18 -18 9 -11 1 Q-5 -4 -3 -12Z", leafShape: "M0 1 Q-1 -18 -11 -26 C-13 -17 -6 -11 -3 0Z M-1 0 Q-4 -19 2 -32 Q8 -28 4 -14 L2 1Z M2 1 Q5 -19 16 -23 Q20 -18 10 -11 L5 1Z" },
  { name: "감자", seed: "#c99861", skin: "#c8a26b", light: "#e2bf87", leaf: "#7da252", shade: "#537b49",
    roots: "M-16 5 C-15 -5 -4 -11 11 -9 C21 -7 22 2 17 11 Q11 19 -2 17 Q-16 16 -16 5Z", leafShape: "M0 0 Q-7 1 -13 -5 Q-18 -6 -18 -12 Q-18 -18 -12 -18 Q-5 -18 -3 -10 C-9 -20 -4 -25 3 -24 Q11 -23 9 -15 Q16 -20 21 -12 Q22 -5 14 -4 Q10 0 0 0Z" },
  { name: "고구마", seed: "#9c645d", skin: "#ad6466", light: "#d38b7d", leaf: "#85a95d", shade: "#567f4a",
    roots: "M-19 12 Q-14 6 -12 -1 C-9 -14 4 -14 11 -9 Q17 -5 17 4 Q16 11 21 14 Q16 17 7 16 Q-2 17 -10 13 Q-13 12 -19 12Z", leafShape: "M1 0 Q-7 -9 -16 -6 Q-25 -6 -24 -14 Q-23 -20 -16 -17 Q-13 -24 -8 -17 Q-6 -14 -7 -12 L0 -7 Q1 -13 4 -16 Q0 -25 7 -26 Q13 -26 14 -21 Q23 -22 23 -15 Q20 -8 9 -9 L2 0Z" },
] as const;

type Crop = (typeof crops)[number];
type Stage = 0 | 1 | 2 | 3;
type Plant = { crop: Crop; stage: Stage };
const stages = ["씨앗", "새싹", "자라는 중", "수확 가능"] as const;

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fill();
}

function fill(ctx: CanvasRenderingContext2D, color: string, path: string) {
  ctx.fillStyle = color;
  ctx.fill(new Path2D(path));
}

function round(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function drawRoot(ctx: CanvasRenderingContext2D, crop: Crop) {
  fill(ctx, crop.skin, crop.roots);
  if (crop.name === "감자" || crop.name === "고구마") {
    oval(ctx, 1, -1, 10, 4, crop.light, -0.22);
    for (const [x, y] of [[-7, 7], [4, 10], [11, 4]]) oval(ctx, x, y, 1.2, 0.8, crop.seed, -0.2);
  } else if (crop.name === "양파") {
    fill(ctx, crop.light, "M-4 -3 Q-9 5 -5 12 Q-10 10 -10 5 Q-9 0 -4 -3Z M2 -5 Q7 1 6 12 Q5 15 2 15 Q5 6 2 -5Z");
    fill(ctx, crop.seed, "M-4 16 L-7 19 L-3 18 L-1 20 L1 17 L4 19 L5 16Z");
  } else {
    oval(ctx, -3, 1, 3, 6, crop.light, 0.12);
    if (crop.name === "당근") fill(ctx, "#c8743c", "M1 1 L7 2 L6 4 L1 3Z M-6 7 L-2 8 L-2 10 L-6 9Z");
    else fill(ctx, "#d6dcb1", "M-11 -4 Q0 -11 12 -4 Q9 1 -10 0Z");
  }
}

function drawPlant(ctx: CanvasRenderingContext2D, crop: Crop, stage: Stage, x: number, y: number, harvested = false) {
  ctx.save();
  ctx.translate(x, y);
  if (stage === 0) {
    oval(ctx, 0, 2, 10, 5, "#ad805c");
    oval(ctx, -2, 0, 3.3, 1.7, crop.seed, -0.4);
    oval(ctx, 3.4, 2, 1.5, 1.1, crop.seed, 0.5);
  } else if (stage === 1) {
    fill(ctx, crop.shade, "M-0.7 1 Q-1 -4 1 -9 L2 -8 Q1 -4 1 1Z");
    oval(ctx, -2.6, -6.1, 4.8, 2.3, crop.leaf, 0.52);
    oval(ctx, 4.6, -9.2, 4.8, 2.3, crop.shade, -0.58);
  } else {
    if (stage === 3 && !harvested && (crop.name === "당근" || crop.name === "무" || crop.name === "양파")) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-19, -11, 38, 15);
      ctx.clip();
      ctx.scale(0.72, 0.72);
      drawRoot(ctx, crop);
      ctx.restore();
    } else if (harvested) drawRoot(ctx, crop);
    ctx.save();
    if (harvested) { ctx.translate(1, -7); ctx.scale(0.68, 0.68); }
    else if (stage === 2) ctx.scale(0.67, 0.67);
    fill(ctx, crop.leaf, crop.leafShape);
    fill(ctx, crop.shade, "M-1 0 Q0 -9 3 -16 Q4 -16 4 -14 Q2 -6 1 0Z");
    ctx.restore();
    if (stage === 3 && !harvested && crop.name === "감자") {
      oval(ctx, 9, -16, 3, 2.3, "#ecdfed");
      oval(ctx, 9, -16, 1.05, 1.05, "#d6b768");
    }
    if (stage === 3 && !harvested && (crop.name === "감자" || crop.name === "고구마")) {
      oval(ctx, -7, 5, 3.4, 1.2, "#a77852", 0.2);
      oval(ctx, 8, 4, 3, 1.2, "#ac7b51", -0.22);
    }
  }
  ctx.restore();
}

function scene(ctx: CanvasRenderingContext2D, x: number, y: number) {
  fillLawn(ctx, 0, 0, 320, 168);
  drawFlowers(ctx, [
    { x: 44, y: 61, c: "#fff1b4", s: 0.8 }, { x: 74, y: 141, c: "#fff5e6", s: 0.68 },
    { x: 247, y: 46, c: "#fff1b4", s: 0.85 }, { x: 271, y: 119, c: "#ffd9d1", s: 0.86 },
    { x: 282, y: 125, c: "#fff5e6", s: 0.7 },
  ]);
  drawKid(ctx, { x, y }, 0, 0.8, {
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

function drawTent(ctx: CanvasRenderingContext2D) {
  oval(ctx, 171, 128, 89, 14, "#69875354");
  fill(ctx, "#a08162", "M105 126 L161 27 Q163 24 168 25 L240 38 Q245 40 247 45 L266 115 Q266 121 258 123 L183 135Z");
  fill(ctx, "#c99e73", "M164 28 L240 39 Q244 41 246 46 L264 115 L184 128Z");
  fill(ctx, "#e9c795", "M107 123 L160 32 Q163 26 168 30 L185 128 Q185 133 179 133 L110 131 Q103 130 107 123Z");
  fill(ctx, "#f4dcb3", "M109 121 L160 32 Q163 27 167 30 L143 77 L119 126Z");
  fill(ctx, "#7b6054", "M123 125 L155 66 Q159 60 162 68 L176 128Z");
  fill(ctx, "#ad8d72", "M125 126 L156 69 L147 125Z");
  fill(ctx, "#63534c", "M148 125 L158 69 L175 128Z");
  fill(ctx, "#d9ae80", "M158 68 Q161 95 174 109 L176 128 L166 127Z");
  fill(ctx, "#ad8765", "M189 124 L243 114 L263 114 L260 119 L187 132Z");
  fill(ctx, "#e4ba89", "M168 30 L241 39 L244 45 L172 37Z");
  fill(ctx, "#b98563", "M197 68 L231 70 L240 94 L205 95Z");
  fill(ctx, "#8e8069", "M203 73 L228 75 L234 89 L208 90Z");
  fill(ctx, "#cda982", "M217 74 L220 74 L225 90 L222 90Z");
  fill(ctx, "#f2d9ae", "M199 68 L230 69 L232 73 L201 73Z");
  fill(ctx, "#a66d5b", "M159 28 L158 16 Q169 10 176 15 Q167 18 160 21 L161 28Z");
  round(ctx, 132, 127, 28, 8, 4, "#c79b73");
  fill(ctx, "#947b60", "M103 126 L93 138 L92 136 L102 124Z M266 117 L277 129 L275 131 L263 118Z");
  round(ctx, 88, 134, 5, 7, 1, "#937151");
  round(ctx, 275, 127, 5, 7, 1, "#937151");
}

function context(id: string) {
  const ctx = document.querySelector<HTMLCanvasElement>(id)!.getContext("2d")!;
  ctx.scale(2, 2);
  return ctx;
}

const tent = context("#tent");
scene(tent, 75, 112);
drawTent(tent);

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
