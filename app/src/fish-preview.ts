import { drawFish, fishDesignOrder } from "../../games/fish/src/fishart";
import { SPECIES } from "../../games/fish/src/fishes";
import { drawOriginalFish } from "./fish-preview-original";

const grid = document.querySelector(".fish-preview-grid")!;
for (const species of fishDesignOrder) {
  const name = SPECIES[species].name.ko;
  const card = document.createElement("section");
  card.className = "concept";
  const title = document.createElement("h2");
  title.textContent = name;
  const pair = document.createElement("div");
  pair.className = "fish-preview-pair";
  card.append(title, pair);
  grid.append(card);

  for (const label of ["기존", "새 시안"]) {
    const figure = document.createElement("figure");
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 188;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `${name} ${label} 그림`);
    const caption = document.createElement("figcaption");
    caption.textContent = label;
    figure.append(canvas, caption);
    pair.append(figure);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(2, 2);
    if (label === "기존") drawOriginalFish(ctx, species, 88, 47, 126);
    else drawFish(ctx, species, 80, 47, 126);
  }
}
