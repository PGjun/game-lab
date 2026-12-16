import { fillLawn } from "@party/art";
import { drawKid } from "../../games/fish/src/kid";
import { getLang } from "@party/ui/lang";
import { BUGS } from "../../games/fish/src/bugs";
import { bugLen, drawBug } from "../../games/fish/src/bugart";
import { drawOriginalBug } from "./bug-preview-art";

const lang = getLang();
const ja = lang === "ja";
document.documentElement.lang = lang;
document.querySelector("a")!.textContent = ja ? "← テスト一覧" : "← 테스트 목록";
document.title = document.querySelector("h1")!.textContent = ja ? "昆虫デザイン案 22種" : "곤충 디자인 시안 22종";
const grid = document.querySelector(".fish-preview-grid")!;
const label = document.querySelector("output")!;
const preview = document.querySelector<HTMLCanvasElement>(".bug-scale canvas")!.getContext("2d")!;
let selected: HTMLButtonElement | undefined;
let redraw: () => void;
new ResizeObserver(() => redraw()).observe(preview.canvas);
const moonStag = BUGS.findIndex(b => b.look === "moonStag");
const designs = [moonStag, ...BUGS.keys()].filter((sp, i) => i === 0 || sp !== moonStag);
for (const sp of designs) {
  const name = BUGS[sp].name[lang];
  const card = document.createElement("section");
  card.className = "concept";
  const title = document.createElement("h2");
  title.textContent = name;
  const pair = document.createElement("div");
  pair.className = "fish-preview-pair";
  const select = document.createElement("button");
  select.type = "button";
  select.setAttribute("aria-label", name + (ja ? "をゲーム内の大きさで見る" : " 인게임 크기로 보기"));
  select.setAttribute("aria-pressed", "false");
  const drawScene = () => {
    const length = bugLen(sp, (BUGS[sp].min + BUGS[sp].max) / 2);
    const sizeLabel = ja ? "ゲーム内の大きさ" : "인게임 크기";
    label.textContent = name + " · " + sizeLabel;
    const { clientWidth: width, clientHeight: height } = preview.canvas;
    preview.canvas.width = width * 2;
    preview.canvas.height = height * 2;
    preview.setTransform(2, 0, 0, 2, 0, 0);
    fillLawn(preview, 0, 0, width, height);
    drawKid(preview, { x: width / 2 - 34, y: height / 2 + 12 }, 0, 0, {
      look: { x: 0.9, y: -0.2 }, hair: 2, eye: 0, blush: 0, shape: 0,
      outfit: -1, hat: -1, step: 0, stride: 0,
    });
    preview.translate(width / 2 + 34, height / 2);
    drawBug(preview, sp, 0, 0, length, -Math.PI / 2, 0);
  };
  const show = () => {
    selected?.setAttribute("aria-pressed", "false");
    selected = select;
    select.setAttribute("aria-pressed", "true");
    redraw = drawScene;
    redraw();
  };
  select.addEventListener("click", show);
  if (sp === moonStag) show();
  card.append(title, pair, select);
  grid.append(card);
  for (const original of [true, false]) {
    const figure = document.createElement("figure");
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 330;
    const caption = document.createElement("figcaption");
    caption.textContent = !original ? (ja ? "新デザイン" : "새 시안") :
      sp === moonStag ? (ja ? "縮小版" : "작은 크기") : (ja ? "現在" : "기존");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", name + " " + caption.textContent);
    figure.append(canvas, caption);
    pair.append(figure);
    const ctx = canvas.getContext("2d")!;
    ctx.translate(240, 165);
    if (original && sp !== moonStag) drawOriginalBug(ctx, sp, 0, 0, 270, -Math.PI / 2, 0);
    else drawBug(ctx, sp, 0, 0, original ? 90 : 270, -Math.PI / 2, 0);
  }
}
