// 색변종·빛나는 물고기를 잡았을 때와 가방에서 어떻게 보이는지 (게임 코드를 그대로 불러 쓴다: 손에 들기 sprites.ts, 칸 bag.ts, 표 cards.ts)
import { Fx, PETALS } from "@party/art";
import "@party/ui";
import "../../games/fish/src/style.css";
import { slotEl } from "../../games/fish/src/bag";
import { catchNotice, itemCanvas, priceTag, rarityTag, variantTags } from "../../games/fish/src/cards";
import { discoveryNotice } from "../../games/fish/src/discovery";
import { itemColor, itemName } from "../../games/fish/src/catalog";
import { COLOR_PALETTES, SPECIES } from "../../games/fish/src/fishes";
import { t } from "../../games/fish/src/texts";
import { drawKid } from "../../games/fish/src/kid";
import { heldPose, holdItem, type Held } from "../../games/fish/src/sprites";
import type { Catch } from "../../games/fish/src/types";

const CATCH_TIME = 2.8;

const speciesBox = document.querySelector<HTMLSelectElement>(".vc-species")!;
const variantBox = document.querySelector<HTMLSelectElement>(".vc-variant")!;
const shineBox = document.querySelector<HTMLInputElement>(".vc-shine")!;
SPECIES.forEach((s, i) => speciesBox.add(new Option(s.name.ko, String(i))));
variantBox.add(new Option("보통", "0"));
for (let v = 1; v <= COLOR_PALETTES; v++) variantBox.add(new Option(t()[`v${v}` as "v1"], String(v)));
speciesBox.value = "13";
variantBox.value = "8";

const pick = (): Catch => {
  const sp = Number(speciesBox.value);
  const v = Number(variantBox.value);
  const size = Math.round((SPECIES[sp].min + SPECIES[sp].max) / 2);
  const c: Catch = { sp, size };
  if (v) c.v = v;
  if (shineBox.checked) c.shine = true;
  return c;
};

// ---------- 잡을 때 (play.ts 의 holdUp 과 같은 순서: 꽃잎 → 손에 든다) ----------
const canvas = document.querySelector<HTMLCanvasElement>(".vc-stage")!;
const ctx = canvas.getContext("2d")!;
const fx = new Fx();
fx.font = getComputedStyle(document.documentElement).getPropertyValue("--font") || "sans-serif";
const at = { x: 180, y: 205 };
let held: Held | null = null;

// 변종 알림 (시안 안에서만): 게임 처음·최고 알림과 같은 틀에 제목만 바꾸고, 이름 아래 변종 표를 붙인다
const notices = document.querySelector<HTMLElement>(".discovery-notices")!;
const NOTICE = { color: "색변종을 낚았어요!", shine: "빛나는 물고기를 낚았어요!", both: "빛나는 색변종이에요!" };
function variantNotice(c: Catch) {
  // 보통 물고기는 비교용으로 게임 "처음 잡았어요!" 알림 그대로
  if (!c.v && !c.shine) return catchNotice(notices, c, "isNew");
  const title = c.v && c.shine ? NOTICE.both : c.shine ? NOTICE.shine : NOTICE.color;
  const n = discoveryNotice(notices, itemCanvas(c, 36, 34), title, itemName(c), c.size);
  n.classList.add("variant-notice");
  const tags = document.createElement("div");
  tags.className = "tags";
  tags.append(...variantTags(c));
  n.lastElementChild!.append(tags);
}

function catchIt() {
  const c = pick();
  variantNotice(c);
  fx.burst(at.x, at.y - 30, [...PETALS, itemColor(c)], 14);
  held = holdItem(c, CATCH_TIME);
  bag.unshift(c);
  if (bag.length > 12) bag.pop();
  renderBag(0);
}
document.querySelector<HTMLButtonElement>(".vc-catch")!.onclick = catchIt;

let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  fx.update(dt);
  if (held && (held.left -= dt) <= 0) held = null;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#bfdb92";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  // 게임 화면 배율쯤으로 키워 본다 (가운데 아래 기준)
  ctx.translate(at.x, at.y);
  ctx.scale(1.7, 1.7);
  ctx.translate(-at.x, -at.y);
  drawKid(ctx, at, 3, now / 1000, {
    look: { x: 0, y: 1 }, hair: 2, eye: 0, blush: 0, shape: 0, outfit: -1, hat: -1, step: 0, stride: 0,
    heldItem: held ? heldPose(ctx, at, held, fx.font, false) : undefined,
  });
  fx.draw(ctx);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- 가방 (bag.ts 의 칸·고른 물건 아래 칸과 같은 모양) ----------
const grid = document.querySelector<HTMLElement>(".bag-grid")!;
const detail = document.querySelector<HTMLElement>(".bag-detail")!;
const bag: Catch[] = [{ sp: 0, size: 4 }, { sp: 0, size: 4, v: 8 }, { sp: 7, size: 10, v: 7 }, { sp: 7, size: 10 }, { sp: 2, size: 25, v: 1 }, { sp: 13, size: 60, v: 5 }, { sp: 13, size: 60, shine: true }, { sp: 31, size: 900, v: 8, shine: true }];

function showDetail(c: Catch) {
  const art = document.createElement("div");
  art.className = "detail-art";
  art.append(itemCanvas(c, 44, 28));
  const info = document.createElement("div");
  info.className = "detail-info";
  const name = document.createElement("b");
  name.className = "card-name";
  name.textContent = itemName(c);
  const size = document.createElement("span");
  size.className = "card-size";
  size.textContent = `${c.size}cm`;
  const tags = document.createElement("div");
  tags.className = "tags";
  tags.append(rarityTag(c), ...variantTags(c), priceTag(c));
  info.append(name, size, tags);
  detail.replaceChildren(art, info);
}

function renderBag(on: number) {
  grid.replaceChildren(...bag.map((c, i) => {
    const b = slotEl(c);
    if (i === on) b.classList.add("on");
    b.onclick = () => renderBag(i);
    return b;
  }));
  showDetail(bag[on]);
}
renderBag(1);
