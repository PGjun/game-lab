import { getLang, mountIcons } from "@party/ui";
import "../../games/fish/src/style.css";
import "./preview.css";
import { X } from "lucide";
import { BUGS } from "../../games/fish/src/bugs";
import { tankPut, tankTake } from "../../games/fish/src/cabin";
import { drawRoomView } from "../../games/fish/src/cabinroom";
import { decoRect, FURN_DECO } from "../../games/fish/src/decos";
import { freshSave } from "../../games/fish/src/economy";
import { FINDS } from "../../games/fish/src/finds";
import { SPECIES } from "../../games/fish/src/fishes";
import { furnCanvas } from "../../games/fish/src/furnart";
import { createPanels } from "../../games/fish/src/panels";
import { FURN, FURN_VIV } from "../../games/fish/src/ships";
import { FURN_NAMES } from "../../games/fish/src/shop";
import { createTank } from "../../games/fish/src/tankui";
import type { Catch } from "../../games/fish/src/types";
import type { FishView } from "../../games/fish/src/view";

/** 채집통과 어항: 게임 그림(cabinroom.ts)·창(tankui.ts) 그대로, 서버 대신 이 페이지가 게임 규칙(cabin.ts)으로 옮긴다 (저장 없음) */
const mid = (s: { min: number; max: number }) => Math.round((s.min + s.max) / 2);
const fish = (sp: number): Catch => ({ sp, size: mid(SPECIES[sp]) });
const bug = (sp: number): Catch => ({ sp, size: mid(BUGS[sp]), bug: true });
const find = (sp: number): Catch => ({ sp, size: mid(FINDS[sp]), find: true });

const save = freshSave();
const ship = save.ships[0];
ship.rooms = [2];
ship.furn = [
  { kind: 2, cx: 4, cy: 3, fish: [fish(1), fish(7), fish(10), find(11), fish(8), fish(0), find(5), find(8), find(19)] },
  { kind: 0, cx: 4, cy: 6, fish: [fish(7), fish(1), find(3), find(14)] },
  { kind: 1, cx: 4, cy: 7, fish: [fish(7), fish(10), find(4), fish(1), fish(0), find(16)] },
  { kind: FURN_VIV + 2, cx: 12, cy: 3, fish: [5, 19, 13, 4, 14, 18, 10].map(bug) },
  { kind: FURN_VIV + 1, cx: 13, cy: 6, fish: [3, 21, 9, 17].map(bug) },
  { kind: FURN_VIV, cx: 10, cy: 6, fish: [1, 16].map(bug) },
];
save.bag = [bug(6), fish(3), find(11), find(0), bug(0), find(7), { ...bug(20), lock: true }, fish(14), find(17), bug(15), fish(9), find(18)];

const canvas = document.getElementById("room") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const fit = () => {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientWidth * 0.66 * dpr);
};
new ResizeObserver(fit).observe(canvas);
const frame = (ms: number) => {
  requestAnimationFrame(frame);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#e9ded0";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawRoomView(ctx, canvas.width, canvas.height, 1, 0, ship.look, ship.furn, ship.rooms, 0, ms / 1000 + 40);
};
requestAnimationFrame(frame);

mountIcons(document.body, { X });
const $ = (sel: string) => document.querySelector<HTMLElement>(sel)!;
const view = {
  tankPanel: $(".tank-panel"), tankTitle: $(".tank-title"), tankTabs: $(".tank-tabs"), tankGrid: $(".tank-grid"),
  tankBagHead: $(".tank-bag-head"), tankBag: $(".tank-bag"), tankDetail: $(".tank-detail"),
} as unknown as FishView;
const tank = createTank(view, save, createPanels([view.tankPanel], () => {}), () => 0, (m) => {
  // 서버 흉내: 조금 늦게 옮긴다
  window.setTimeout(() => {
    if (m.k === "tank-put") tankPut(save, 0, m.cx, m.cy, m.i);
    else if (m.k === "tank-take") tankTake(save, 0, m.cx, m.cy, m.i);
    tank.refresh();
  }, 80);
});
canvas.onclick = (e) => {
  const r = canvas.getBoundingClientRect();
  const p = ctx.getTransform().inverse().transformPoint({ x: ((e.clientX - r.left) * canvas.width) / r.width, y: ((e.clientY - r.top) * canvas.height) / r.height });
  // 그림은 칸보다 위로 솟는다
  const hit = ship.furn.filter((f) => {
    const box = decoRect(FURN_DECO + f.kind, f.cx, f.cy);
    return p.x > box.x && p.x < box.x + box.w && p.y > box.y + box.h - 72 && p.y < box.y + box.h;
  }).sort((a, b) => a.cy + FURN[a.kind].h - b.cy - FURN[b.kind].h)[0];
  if (hit) tank.open(hit.cx, hit.cy);
};

// 가방·가게 작은 그림
document.getElementById("icons")!.append(...FURN.map((_, i) => {
  const box = document.createElement("div");
  box.append(furnCanvas(i, 44, 30), FURN_NAMES[i][getLang()]);
  return box;
}));
