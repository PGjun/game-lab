import { applyTexts, getLang } from "@party/ui/lang";
import { discoveryNotice } from "../../games/fish/src/discovery";
import "../../games/fish/src/style.css";
import { OLD_TREE } from "../../games/fish/src/island";
import { drawKid } from "../../games/fish/src/kid";
import { drawTree } from "../../games/fish/src/props";
import { drawParcel, treeDecorations } from "../../games/fish/src/christmasArt";
import { CHRISTMAS } from "../../games/fish/src/personalLoot";
import { HATS } from "../../games/fish/src/shop";
import { drawGround } from "../../games/fish/src/terrain";
import { Fx } from "@party/art";
import { realDay } from "../../games/fish/src/calendar";
import { snowfall } from "../../games/fish/src/winter";
import { TREES } from "../../games/fish/src/world";

const ja = getLang() === "ja";
const labels = ja ? {
  back: "← テスト一覧", title: "クリスマスツリーの贈り物", open: "プレゼントを開ける",
  shop: "服屋へ", hats: "服屋 · かざり", close: "閉じる", empty: "まだ持っているかざりはありません。",
  player: "プレイヤー", one: "プレイヤー 1", two: "プレイヤー 2", next: "翌日へ", reset: "最初から",
  hint: "真ん中の大きな赤い箱をタップしてみよう。", wait: "今日の分は受け取りました。また明日！",
  done: "すべて集めました。もう受け取れるものはありません。", wear: "つける", remove: "装着中 · 外す",
} : {
  back: "← 테스트 목록", title: "크리스마스트리의 선물", open: "선물상자 열기",
  shop: "옷가게 가기", hats: "옷가게 · 장식", close: "닫기", empty: "아직 보유한 장식이 없어요.",
  player: "플레이어", one: "플레이어 1", two: "플레이어 2", next: "다음 날", reset: "처음부터",
  hint: "가운데 큰 빨간 선물상자를 눌러 보세요.", wait: "오늘 선물은 받았어요. 내일 다시 만나요!",
  done: "선물을 모두 모았어요. 더 이상 얻을 장식이 없어요.", wear: "착용", remove: "착용 중 · 벗기",
};
applyTexts(document, labels);
document.title = labels.title;
const names = CHRISTMAS.hats.map(id => HATS[id][getLang()]);
const get = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const scene = get<HTMLCanvasElement>("#scene");
const ctx = scene.getContext("2d")!;
const gift = get("#gift");
const dialog = get<HTMLDialogElement>("dialog");
const player = get<HTMLSelectElement>("#player");
const tree = TREES.find(p => p.x === OLD_TREE.x && p.y === OLD_TREE.y)!;
const foot = tree.y + 28 * tree.s;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function character(c: CanvasRenderingContext2D, x: number, y: number, id: number) {
  drawKid(c, {x,y}, player.selectedIndex, 0, {
    hair: 2, eye: 0, blush: 0, shape: 0, outfit: -1, hat: CHRISTMAS.hats[id] ?? -1,
    step: 0, stride: 0, look: {x:0, y:0.3},
  });
}

function parcel(t: number) {
  const c = get<HTMLCanvasElement>("#gift canvas").getContext("2d")!;
  c.setTransform(3,0,0,3,96,96);
  c.clearRect(-32,-32,64,64);
  drawParcel(c,t);
}

// 실제 저장과 분리된 시안용 두 사람의 소장 목록과 게임 시계
const fresh = () => ({ owned: [] as number[], worn: -1, last: 0 });
let players = [fresh(), fresh()];
const me = () => players[player.selectedIndex];
const fx = new Fx();
let lastFrame = 0;
const attendance = ja ? "出席チェック！" : "출석체크!";
let start = realDay(Date.now());
let day = 1;
function clearNotice() {
  fx.clear();
  get("#notice").replaceChildren();
}
function giftNotice(id?: number) {
  const icon = document.createElement("canvas");
  icon.width = icon.height = 108;
  const c = icon.getContext("2d")!;
  if (id === undefined) {
    c.drawImage(get<HTMLCanvasElement>("#gift canvas"), 0, 0, 108, 108);
    discoveryNotice(get("#notice"), icon, attendance, labels.done);
    return;
  }
  c.scale(1.5, 1.5);
  character(c, 36, 54, id);
  const particle = (names[id].charCodeAt(names[id].length - 1) - 44032) % 28 ? "을" : "를";
  const message = ja ? names[id] + "を手に入れた" : names[id] + particle + " 얻었다";
  discoveryNotice(get("#notice"), icon, attendance, message);
}
function refresh() {
  const p = me();
  get("#day").textContent = ja ? day + "日目" : day + "일차";
  get("#hint").textContent = p.last === day ? (p.owned.length === names.length ? labels.done : labels.wait) : labels.hint;
}
function tick() {
  const now = 1 + realDay(Date.now()) - start;
  if (day !== now) {
    day = now;
    clearNotice();
    refresh();
  }
}
gift.onclick = () => {
  tick();
  const p = me();
  if (p.last === day) {
    fx.clear();
    fx.float(Math.min(tree.x + 79, cam.x0 + cam.w - 86), foot - 24, ja ? "また明日来よう…" : "내일 다시오자...", "#ffd1e3");
    return;
  }
  const pool = names.map((_, i) => i).filter(i => !p.owned.includes(i));
  if (!pool.length) return giftNotice();
  const id = pool[Math.floor(Math.random() * pool.length)];
  p.owned.push(id);
  p.worn = id;
  p.last = day;
  refresh();
  giftNotice(id);
};
function wardrobe() {
  const items = get("#items");
  items.replaceChildren();
  const p = me();
  get("#empty").hidden = p.owned.length > 0;
  for (const id of p.owned) {
    const button = document.createElement("button");
    const worn = id === p.worn;
    button.classList.toggle("worn", worn);
    button.setAttribute("aria-pressed", String(worn));
    const icon = document.createElement("canvas");
    icon.width = icon.height = 240;
    const c = icon.getContext("2d")!;
    c.scale(3,3);
    character(c,40,56,id);
    const action = document.createElement("small");
    action.textContent = worn ? labels.remove : labels.wear;
    button.append(icon, names[id], action);
    button.onclick = () => {
      p.worn = worn ? -1 : id;
      dialog.close();
    };
    items.append(button);
  }
}
get("#shop").onclick = () => {
  clearNotice();
  wardrobe();
  dialog.showModal();
};
get("#close").onclick = () => dialog.close();
player.onchange = () => { clearNotice(); refresh(); };
get("#next").onclick = () => { start--; tick(); };
get("#reset").onclick = () => {
  players = [fresh(), fresh()];
  start = realDay(Date.now());
  day = 1;
  player.selectedIndex = 0;
  clearNotice();
  refresh();
};

const trees = [...TREES].sort((a,b) => a.y + 28*a.s - b.y - 28*b.s);
function layout() {
  const dpr = devicePixelRatio || 1;
  const scale = Math.min(scene.clientHeight / 360, scene.clientWidth / 230);
  const w = scene.clientWidth / scale, h = scene.clientHeight / scale;
  scene.width = Math.round(scene.clientWidth * dpr);
  scene.height = Math.round(scene.clientHeight * dpr);
  const x0 = tree.x - w/2, y0 = foot - 78 - h/2;
  const ox = -x0 * scale, oy = -y0 * scale;
  gift.style.width = 64 * scale + "px";
  gift.style.left = (tree.x - x0) * scale + "px";
  gift.style.top = (foot + 13 - y0) * scale + "px";
  ctx.setTransform(scale*dpr,0,0,scale*dpr,ox*dpr,oy*dpr);
  return { x0, y0, w, h, ox, oy, scale };
}
let cam = layout();
new ResizeObserver(() => { cam = layout(); }).observe(scene);
function draw(ms: number) {
  tick();
  const t = reduced.matches ? 0 : ms / 1000;
  drawGround(ctx, cam, t);
  for (const tr of trees) {
    if (tr.x > cam.x0-100 && tr.x < cam.x0+cam.w+100 && tr.y > cam.y0-100 && tr.y < cam.y0+cam.h+180) drawTree(ctx,tr,t);
  }
  treeDecorations(ctx);
  character(ctx,tree.x+79,foot+16,me().worn);
  snowfall(ctx,t,cam);
  parcel(t);
  fx.update((ms - lastFrame) / 1000);
  lastFrame = ms;
  ctx.save();
  fx.draw(ctx);
  ctx.restore();
  requestAnimationFrame(draw);
}
refresh();
draw(0);
