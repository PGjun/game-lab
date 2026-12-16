import { BLOB_R } from "@party/art";
import { applyTexts, getLang } from "@party/ui/lang";
import { createCamera, type Cam } from "../../games/fish/src/camera";
import { OLD_TREE, onLawn } from "../../games/fish/src/island";
import { drawKid } from "../../games/fish/src/kid";
import { drawTree } from "../../games/fish/src/props";
import { createSnowTracks, snowfall } from "../../games/fish/src/winter";
import { drawGround, drawWaterStructures } from "../../games/fish/src/terrain";
import { walkOn } from "../../games/fish/src/slide";
import { WALK_SPEED, type Vec } from "../../games/fish/src/types";
import { RIVER_HW, RIVER_PTS, TREES, type Tree } from "../../games/fish/src/world";

const labels = getLang() === "ja" ? {
  back: "← テスト一覧", title: "深い森のクリスマスツリー", scene: "森の広場と冬の降雪プレビュー",
  view: "表示範囲", tree: "森の広場", river: "川の両岸", decorate: "クリスマスツリー", snow: "雪",
  hint: "矢印キー・WASDか雪の上をタップして歩けます。足跡は3秒間残ります。",
} : {
  back: "← 테스트 목록", title: "깊은 숲의 크리스마스트리", scene: "깊은 숲 빈터와 동쪽 지역의 눈 시안",
  view: "보기 범위", tree: "트리 가까이", river: "강 양쪽 보기", decorate: "크리스마스트리", snow: "눈 내리기",
  hint: "방향키나 WASD로 걷거나 눈밭을 눌러 보세요. 발자국은 3초 동안 남아요.",
};
applyTexts(document, labels);
document.title = labels.title;

const canvas = document.querySelector<HTMLCanvasElement>("#winter")!;
const ctx = canvas.getContext("2d")!;
const view = document.querySelector<HTMLSelectElement>("#view")!;
const decorate = document.querySelector<HTMLInputElement>("#decorate")!;
const snow = document.querySelector<HTMLInputElement>("#snow")!;
const old = TREES.find(tr => tr.x === OLD_TREE.x && tr.y === OLD_TREE.y)!;
const footY = old.y + 28 * old.s;
function bankX(y: number) {
  for (let i = 1; i < RIVER_PTS.length; i++) {
    const a = RIVER_PTS[i - 1], b = RIVER_PTS[i];
    if (y > b.y) continue;
    const slope = (b.x - a.x) / (b.y - a.y);
    return a.x + (y - a.y) * slope + (RIVER_HW + 4) * Math.hypot(1, slope);
  }
  return Infinity;
}

const start = { x: old.x + 56, y: footY + 29 - BLOB_R };
const player = { ...start };
let look = { x: -0.6, y: 0.3 };
let distance = 0;
const tracks = createSnowTracks();
const keys = new Set<string>();
let target: Vec | undefined;

function move(dt: number, trees: Tree[], cam: Cam) {
  const down = (arrow: string, key: string) => Number(keys.has(arrow) || keys.has(key));
  const dx = target ? target.x - player.x : down("ArrowRight", "KeyD") - down("ArrowLeft", "KeyA");
  const dy = target ? target.y - player.y : down("ArrowDown", "KeyS") - down("ArrowUp", "KeyW");
  const length = Math.hypot(dx, dy);
  if (!length || (target && length < 2)) {
    target = undefined;
    return false;
  }
  look = { x: dx / length, y: dy / length };
  const before = { ...player };
  walkOn(player, look, WALK_SPEED, target ? Math.min(dt, length / WALK_SPEED) : dt, p => {
    const feet = p.y + BLOB_R;
    return p.x > cam.x0 + 20 && p.x < cam.x0 + cam.w - 20 &&
      feet > cam.y0 + 55 && feet < cam.y0 + cam.h - 10 &&
      p.x > bankX(feet) + 10 && onLawn({ x: p.x, y: feet }) &&
      !trees.some(tr => Math.hypot(p.x - tr.x, feet - tr.y - 28 * tr.s) < 10 + 9 * tr.s);
  });
  const walked = Math.hypot(player.x - before.x, player.y - before.y);
  if (walked < 0.01) return false;
  distance += walked;
  return true;
}

let frame = 0;
let activeCam: Cam;
function render() {
  cancelAnimationFrame(frame);
  const river = view.value === "river";
  const focus = { x: river ? 1830 : old.x, y: footY - 50 };
  const cam = createCamera(focus)(canvas, focus, 0);
  const dpr = devicePixelRatio || 1;
  if (river) {
    cam.scale = Math.min(cam.scale, canvas.clientWidth / 1160);
    cam.w = canvas.clientWidth / cam.scale;
    cam.h = canvas.clientHeight / cam.scale;
    cam.x0 = focus.x - cam.w / 2;
    cam.y0 = focus.y - cam.h / 2;
    cam.ox = -cam.x0 * cam.scale;
    cam.oy = -cam.y0 * cam.scale;
  }
  activeCam = cam;
  const { x0, y0, w, h, scale } = cam;
  if (player.x < x0 + 20 || player.x > x0 + w - 20 || player.y < y0 + 45 || player.y > y0 + h - 25) {
    Object.assign(player, start);
    target = undefined;
  }
  const trees = TREES.filter(tr => tr.x > x0 - 100 && tr.x < x0 + w + 100 && tr.y > y0 - 120 && tr.y < y0 + h + 220)
    .sort((a, b) => a.y + 28 * a.s - b.y - 28 * b.s);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = performance.now();
  function draw(ms: number) {
    const t = ms / 1000;
    const walking = move(Math.min(0.05, Math.max(0, ms - last) / 1000), trees, cam);
    last = ms;
    const breeze = reduced ? 0 : t;
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, cam.ox * dpr, cam.oy * dpr);
    drawGround(ctx, cam, breeze);
    tracks.step(0, player, t);
    drawWaterStructures(ctx, cam, breeze);
    tracks.draw(ctx, t);
    const drawPlayer = () => drawKid(ctx, player, 0, breeze, {
      look, hair: 2, eye: 0, blush: 0, shape: 0, outfit: -1, hat: -1,
      step: distance * Math.PI / 15, stride: walking ? 1 : 0,
    });
    let drawn = false;
    for (const tr of trees) {
      if (!drawn && player.y + BLOB_R < tr.y + 28 * tr.s) {
        drawPlayer();
        drawn = true;
      }
      drawTree(ctx, tr, breeze, decorate.checked);
    }
    if (!drawn) drawPlayer();
    if (snow.checked) snowfall(ctx, breeze, cam);
    frame = requestAnimationFrame(draw);
  }
  draw(last);
}

const controls = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyW", "KeyA", "KeyS", "KeyD"];
window.addEventListener("keydown", event => {
  if (!controls.includes(event.code) || event.metaKey || event.ctrlKey || event.altKey || event.target === view) return;
  event.preventDefault();
  keys.add(event.code);
  target = undefined;
});
window.addEventListener("keyup", event => keys.delete(event.code));
window.addEventListener("blur", () => { keys.clear(); target = undefined; });
function aim(event: PointerEvent) {
  const rect = canvas.getBoundingClientRect();
  target = {
    x: activeCam.x0 + (event.clientX - rect.left) / activeCam.scale,
    y: activeCam.y0 + (event.clientY - rect.top) / activeCam.scale - BLOB_R,
  };
}
canvas.onpointerdown = event => {
  canvas.focus({ preventScroll: true });
  canvas.setPointerCapture(event.pointerId);
  aim(event);
};
canvas.onpointermove = event => {
  if (canvas.hasPointerCapture(event.pointerId)) aim(event);
};
canvas.onpointercancel = () => { target = undefined; };
view.onchange = () => {
  target = undefined;
  render();
  canvas.focus({ preventScroll: true });
};
new ResizeObserver(render).observe(canvas);
window.addEventListener("pagehide", () => cancelAnimationFrame(frame));
window.addEventListener("pageshow", render);
