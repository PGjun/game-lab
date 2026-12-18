import { Coins } from "lucide";
import { iconEl } from "@party/ui";
import { drawBug } from "../../games/fish/src/bugart";
import { bugPrice } from "../../games/fish/src/bugs";
import { itemName } from "../../games/fish/src/catalog";
import { drawFind } from "../../games/fish/src/findart";
import { findPrice } from "../../games/fish/src/finds";
import { drawFish } from "../../games/fish/src/fishart";
import { priceOf } from "../../games/fish/src/fishes";
import { drawKid, usesOneHand } from "../../games/fish/src/kid";

const canvas = document.querySelector("canvas")!;
const ctx = canvas.getContext("2d")!;
const selection = document.querySelector("select")!;
const status = document.querySelector("#status")!;
const stats = document.querySelector<HTMLElement>(".catch-stats")!;
const name = document.querySelector<HTMLElement>("#item-name")!;
const lengthValue = document.createTextNode("");
const priceValue = document.createTextNode("");
document.querySelector("#length")!.append(lengthValue);
document.querySelector("#price")!.append(iconEl(Coins), priceValue);
const specimens = {
  small: { species: 8, length: 32, price: priceOf(8, 32), width: 70 },
  boundary: { species: 18, length: 100, price: priceOf(18, 100), width: 145 },
  large: { species: 18, length: 110, price: priceOf(18, 110), width: 170 },
  butterfly: { species: 3, length: 10, price: bugPrice(3, 10), width: 68 },
  shell: { species: 5, length: 10, price: findPrice(5, 10), width: 50 },
};
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let active: keyof typeof specimens = "small";
let started = 0;
let duration = 0;

function show(brag: boolean) {
  active = selection.value as keyof typeof specimens;
  const { species, length, price } = specimens[active];
  const caption = itemName({ sp: species, bug: active === "butterfly", find: active === "shell" });
  started = performance.now();
  duration = brag ? 4500 : 2800;
  name.textContent = caption;
  lengthValue.data = length + " cm";
  priceValue.data = String(price);
  status.textContent = `${caption} ${length}cm · ${price}코인`;
}

document.querySelector<HTMLButtonElement>("#catch")!.onclick = () => show(false);
document.querySelector<HTMLButtonElement>("#brag")!.onclick = () => show(true);

function frame(now: number) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#bfdb92";
  ctx.fillRect(0, 230, canvas.width, 90);
  const age = now - started;
  const holding = age < duration;
  const rise = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, age / 320, (duration - age) / 240));
  const scale = 2.2;
  const x = 240;
  const { species, width, length: centimeters } = specimens[active];
  const butterfly = active === "butterfly";
  const shell = active === "shell";
  const oneHand = usesOneHand(centimeters);
  const length = width / scale;
  const handY = 6 - (oneHand ? 12 : 17) * rise;
  const gripSpread = oneHand ? 15 : Math.min(15, length * 0.24);
  const spread = 11 + rise * (gripSpread - 11);
  const itemX = oneHand ? spread : 0;
  const itemY = handY - length * (shell ? 0.32 : butterfly ? 0.28 : 0.13);
  ctx.save();
  ctx.translate(x, 219);
  ctx.scale(scale, scale);
  drawKid(ctx, { x: 0, y: 0 }, 0, now / 1000, {
    look: { x: holding && oneHand ? 0.8 : 0, y: -0.8 }, hair: 2, eye: 0, blush: 0, shape: 0, outfit: -1, hat: -1, step: 0, stride: 0,
    heldItem: holding ? {
      spread,
      handY,
      oneHand,
      draw: () => {
        if (shell) drawFind(ctx, species, itemX, itemY, length);
        else if (butterfly) drawBug(ctx, species, itemX, itemY, length, -Math.PI / 2, 0);
        else drawFish(ctx, species, itemX, itemY, length);
      },
    } : undefined,
  });
  ctx.restore();

  stats.hidden = !holding;
  if (holding) {
    const clearance = shell || butterfly ? 0.46 : 0.24;
    const bottom = 219 + itemY * scale - width * clearance - 5;
    stats.style.left = (100 * (x + itemX * scale) / canvas.width) + "%";
    stats.style.top = (100 * bottom / canvas.height) + "%";
  }
  requestAnimationFrame(frame);
}

show(false);
requestAnimationFrame(frame);
