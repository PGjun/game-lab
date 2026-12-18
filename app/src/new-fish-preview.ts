import { drawFish } from "../../games/fish/src/fishart";

function drawClownfish(ctx: CanvasRenderingContext2D, x: number, y: number, len: number) {
  const profile = new Path2D("M-35 0 Q-23 -20 -2 -25 C22 -29 42 -16 49 -4 Q55 3 48 10 C33 27 6 29 -12 20 Q-26 14 -35 7Z");
  const fill = (color: string, path: string) => {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(len / 126, len / 126);
  fill("#bb6650", "M-33 0 Q-49 -15 -61 -13 Q-65 -7 -59 3 Q-65 14 -60 19 Q-46 18 -33 7Z M-24 -15 Q-17 -32 -5 -32 Q10 -34 20 -23Z M-12 18 Q-17 29 -5 30 L9 24Z");
  ctx.fillStyle = "#e69a59";
  ctx.fill(profile);
  ctx.save();
  ctx.clip(profile);
  fill("#f4b67b", "M-35 7 Q-9 12 9 9 Q34 12 52 5 Q42 29 5 28 Q-21 24 -35 7Z");
  fill("#995e4a", "M-29 -22 Q-17 -6 -25 17 L-13 26 Q-4 1 -15 -29Z M6 -30 Q19 -11 11 28 L25 28 Q33 0 19 -30Z");
  fill("#f6e6c8", "M-26 -24 Q-14 -6 -22 19 L-16 23 Q-8 1 -19 -29Z M10 -30 Q23 -10 15 29 L22 29 Q30 0 16 -30Z");
  fill("#c97a50", "M28 3 Q16 2 12 13 Q23 16 32 8Z");
  ctx.restore();
  for (const [ex, ey, r, color] of [[37, -7, 5.2, "#fff1d3"], [37.5, -7, 3.3, "#423842"], [38.3, -8.2, 1.1, "#fffaf0"]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ex, ey, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const design = document.querySelector<HTMLCanvasElement>("#design")!.getContext("2d")!;
design.scale(2, 2);
drawClownfish(design, 80, 47, 126);

const scale = document.querySelector<HTMLCanvasElement>("#scale")!.getContext("2d")!;
scale.scale(2, 2);
drawFish(scale, 7, 43, 47, 48);
drawClownfish(scale, 113, 47, 48);

type FishDesign = {
  name: string;
  comparison: number;
  body: string;
  fin: string;
  belly: string;
  profile: string;
  fins: string;
  underside: string;
  marks: readonly [string, string][];
  details?: readonly [string, string][];
  eye: readonly [number, number];
};

const newDesigns: FishDesign[] = [
  {
    name: "나비고기", comparison: 14,
    body: "#e5bd6b", fin: "#baa05b", belly: "#f3dfa1",
    profile: "M-32 0 Q-24 -20 -6 -34 Q6 -40 22 -28 Q36 -17 40 -5 L54 0 Q58 4 53 7 L40 9 Q27 32 7 33 Q-15 31 -32 7Z",
    fins: "M-30 -1 Q-47 -14 -57 -16 Q-62 -4 -56 3 Q-60 13 -56 22 Q-42 19 -30 7Z M-22 -16 L-19 -26 L-14 -23 L-9 -36 L-3 -31 L6 -41 L13 -32 L23 -29Z M-19 20 Q-12 40 9 35 L18 28Z",
    underside: "M-31 8 Q-9 12 5 10 Q33 12 52 5 Q39 27 17 32 Q-10 37 -31 8Z",
    marks: [["#f6e7b4", "M-23 -19 Q-4 -8 -3 5 L-10 27 L-19 22 Q-12 7 -22 -8Z M0 -34 Q19 -21 16 -6 Q13 8 7 28 L-1 32 Q9 9 8 -6 Q7 -20 -4 -29Z"], ["#786d57", "M29 -33 Q39 -16 37 -3 L35 16 L25 25 Q30 7 27 -5 Q24 -17 20 -27Z M-22 -18 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0"], ["#d0a45d", "M23 3 Q8 3 1 13 Q15 18 26 8Z"]],
    eye: [33, -9],
  },
  {
    name: "연어", comparison: 6,
    body: "#9baeb4", fin: "#75898d", belly: "#e2ddd0",
    profile: "M-43 0 Q-27 -8 -9 -18 C15 -27 38 -17 53 -8 Q62 -5 61 -1 L55 2 L63 5 Q56 12 46 13 C18 23 -12 16 -43 6Z",
    fins: "M-41 0 Q-54 -10 -63 -17 L-59 -3 L-55 3 L-64 20 Q-51 19 -41 7Z M-12 -15 Q-6 -29 3 -29 L16 -20Z M-34 -6 L-30 -13 Q-25 -14 -23 -10Z M6 15 Q-3 27 -12 25 L-7 16Z",
    underside: "M-44 6 Q-20 9 0 8 Q32 12 60 3 Q53 15 29 18 Q0 19 -24 12Z",
    marks: [["#c58e91", "M-36 2 Q-9 -5 13 -4 Q35 -5 52 1 Q36 9 10 8 Q-18 7 -36 2Z"], ["#637e86", "M-31 -3 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M-17 -10 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M-5 -15 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M8 -8 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M19 -16 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M31 -9 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0"], ["#84999c", "M28 4 Q15 2 7 13 Q21 15 31 8Z"]],
    eye: [48, -7],
  },
  {
    name: "아귀", comparison: 5,
    body: "#9e8977", fin: "#76665c", belly: "#d3baa0",
    profile: "M-37 3 Q-26 -8 -13 -18 Q11 -31 33 -20 Q54 -16 59 -5 L47 1 Q55 3 61 9 Q51 20 34 23 Q-1 26 -24 15 L-37 9Z",
    fins: "M-35 3 Q-49 -9 -59 -5 Q-65 0 -59 7 Q-63 16 -55 17 Q-44 15 -34 9Z M-21 -12 L-18 -25 L-11 -20 L-3 -30 L5 -24Z M-8 15 Q-24 22 -17 30 Q-6 34 9 23Z M22 -21 Q17 -39 32 -43 Q52 -43 52 -31 L48 -31 Q46 -40 34 -39 Q24 -37 28 -21Z",
    underside: "M-37 9 Q-13 7 3 13 Q26 11 46 6 L60 9 Q45 26 19 25 Q-13 24 -37 9Z",
    marks: [["#73665c", "M-25 3 Q-21 -4 -15 0 Q-11 5 -18 8 Q-25 8 -25 3Z M-10 -13 Q-4 -20 4 -15 Q8 -9 1 -8 Q-7 -7 -10 -13Z M10 2 Q16 -4 23 1 Q27 7 19 10 Q13 11 10 2Z M33 2 Q42 0 59 5 L53 9 Q39 7 33 4Z"]],
    details: [["#f1d4a1", "M46 -33 Q50 -38 55 -33 Q59 -28 53 -25 Q47 -24 46 -33Z"]],
    eye: [36, -11],
  },
  {
    name: "철갑상어", comparison: 24,
    body: "#82968e", fin: "#667e77", belly: "#cbd4bd",
    profile: "M-43 3 Q-20 -6 -5 -14 Q15 -22 37 -13 Q47 -8 53 -4 L67 2 Q71 5 64 7 L45 8 Q29 18 7 14 Q-18 12 -43 8Z",
    fins: "M-42 3 Q-52 -11 -62 -29 Q-66 -21 -62 -10 L-54 5 Q-64 15 -60 22 Q-49 15 -42 8Z M-26 -4 L-19 -21 Q-16 -26 -10 -20 L-5 -14Z M16 10 Q2 17 -5 25 Q8 26 22 15Z M-25 11 L-31 20 Q-21 20 -17 12Z",
    underside: "M-44 8 Q-18 7 0 8 Q26 11 43 3 Q58 5 69 3 Q60 12 42 10 Q25 18 6 15 Q-14 15 -44 8Z",
    marks: [["#aebba3", "M-32 2 L-27 -4 L-22 1 L-27 4Z M-19 -2 L-13 -8 L-7 -3 L-13 1Z M-4 -6 L3 -12 L9 -7 L3 -3Z M12 -8 L19 -13 L25 -8 L19 -4Z M28 -6 L34 -10 L39 -5 L34 0Z"], ["#627870", "M-27 7 L-21 4 L-16 8 L-21 11Z M-11 7 L-4 4 L2 8 L-4 12Z M7 7 L14 4 L20 8 L14 12Z M25 6 L31 3 L36 6 L31 10Z M26 9 Q11 13 4 22 Q16 22 28 13Z"], ["#8c9b84", "M49 7 Q52 13 51 17 L49 17 Q49 12 47 9Z M56 7 Q59 12 58 15 L56 15 Q55 11 54 8Z"]],
    eye: [44, -5],
  },
  {
    name: "대구", comparison: 20,
    body: "#aaa688", fin: "#827f69", belly: "#e5ddba",
    profile: "M-42 2 Q-25 -4 -11 -15 C9 -26 36 -22 49 -12 Q58 -8 61 -2 L53 2 Q62 5 58 9 C44 20 16 22 -6 15 Q-28 10 -42 8Z",
    fins: "M-40 2 Q-50 -9 -62 -11 Q-66 -3 -60 5 Q-65 12 -60 19 Q-49 15 -40 8Z M-35 -2 Q-28 -14 -20 -14 L-15 -10Z M-13 -14 Q-8 -28 3 -29 L13 -22Z M17 -21 Q24 -30 33 -26 L39 -18Z M-27 11 Q-20 20 -10 18 L-7 14Z M0 16 Q7 27 20 23 L27 18Z",
    underside: "M-42 8 Q-18 8 1 10 Q29 15 58 5 Q52 20 26 21 Q0 21 -18 12Z",
    marks: [["#827f69", "M-30 0 Q-25 -6 -22 -3 Q-19 0 -23 4 Q-29 5 -30 0Z M-14 -8 Q-10 -14 -6 -10 Q-3 -6 -8 -4 Q-13 -4 -14 -8Z M0 -14 Q5 -19 10 -16 Q13 -12 7 -10 Q2 -9 0 -14Z M17 -8 Q22 -13 27 -9 Q29 -4 24 -2 Q18 -2 17 -8Z M35 -14 Q39 -17 43 -13 Q45 -9 40 -8 Q36 -9 35 -14Z M-7 3 Q-1 -1 2 3 Q3 7 -3 8 Q-8 7 -7 3Z"], ["#d4c6a0", "M-37 5 Q-12 0 12 0 Q30 3 46 -1 Q30 5 12 5 Q-12 3 -37 7Z"], ["#928d72", "M28 5 Q15 4 7 14 Q20 17 32 9Z"]],
    details: [["#827f69", "M51 10 Q53 14 51 18 Q49 20 49 17 L49 11Z"]],
    eye: [45, -8],
  },
  {
    name: "병어", comparison: 21,
    body: "#afc4cc", fin: "#859fac", belly: "#e3ece7",
    profile: "M-38 0 Q-25 -13 -15 -27 Q-2 -39 16 -34 C32 -30 46 -18 52 -5 Q57 -1 54 4 Q49 16 34 24 Q15 37 -4 30 Q-24 22 -38 7Z",
    fins: "M-35 1 Q-49 -11 -64 -24 Q-63 -12 -57 -4 L-52 4 Q-60 14 -65 26 Q-48 20 -35 7Z M-32 -9 Q-23 -27 -9 -36 Q5 -44 24 -46 Q12 -36 10 -29 Q-9 -29 -32 -9Z M-31 10 Q-21 29 -8 36 Q7 44 24 46 Q13 35 11 28 Q-8 28 -31 10Z",
    underside: "M-37 7 Q-16 10 1 8 Q28 13 54 1 Q51 19 29 30 Q6 38 -13 27 Q-30 18 -37 7Z",
    marks: [["#8da9b5", "M-29 -2 Q-12 -27 8 -29 Q26 -27 37 -19 Q17 -29 0 -19 Q-15 -10 -29 -2Z"], ["#9db4bf", "M24 3 Q10 -1 -4 15 Q9 19 28 9Z"], ["#cbdcdc", "M-12 -10 Q-3 -17 9 -17 Q4 -11 -12 -10Z M-6 0 Q3 -7 13 -7 Q9 -2 -6 0Z"]],
    eye: [42, -8],
  },
];

function drawNewFish(ctx: CanvasRenderingContext2D, fish: FishDesign, x: number, y: number, len: number) {
  const profile = new Path2D(fish.profile);
  const fill = (color: string, path: string) => {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(len / 126, len / 126);
  fill(fish.fin, fish.fins);
  ctx.fillStyle = fish.body;
  ctx.fill(profile);
  ctx.save();
  ctx.clip(profile);
  fill(fish.belly, fish.underside);
  for (const [color, path] of fish.marks) fill(color, path);
  ctx.restore();
  for (const [color, path] of fish.details ?? []) fill(color, path);
  const [ex, ey] = fish.eye;
  for (const [dx, dy, r, color] of [[0, 0, 5.2, "#fff1d3"], [0.5, 0, 3.3, "#423842"], [1.3, -1.2, 1.1, "#fffaf0"]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ex + dx, ey + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const grid = document.querySelector(".fish-preview-grid")!;
for (const fish of newDesigns) {
  const card = document.createElement("section");
  card.className = "concept";
  const title = document.createElement("h2");
  title.textContent = "새 어종 · " + fish.name;
  const pair = document.createElement("div");
  pair.className = "fish-preview-pair";
  card.append(title, pair);
  grid.append(card);

  for (const enlarged of [true, false]) {
    const figure = document.createElement("figure");
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 188;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", fish.name + (enlarged ? " 확대 그림" : " 기존 어종과 비교"));
    const caption = document.createElement("figcaption");
    caption.textContent = enlarged ? "확대 그림" : "기존 어종과 비교";
    figure.append(canvas, caption);
    pair.append(figure);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(2, 2);
    if (enlarged) {
      drawNewFish(ctx, fish, 80, 47, 126);
    } else {
      drawFish(ctx, fish.comparison, 43, 47, 48);
      drawNewFish(ctx, fish, 113, 47, 48);
    }
  }
}
