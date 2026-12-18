import { BLOB_R } from "@party/art";
import { applyTexts, getLang } from "@party/ui/lang";
import { createCamera, type Cam } from "../../games/fish/src/camera";
import { OLD_TREE, onLawn } from "../../games/fish/src/island";
import { drawKid } from "../../games/fish/src/kid";
import { drawNight as drawGameNight } from "../../games/fish/src/lights";
import { drawTree } from "../../games/fish/src/props";
import { createSnowTracks, snowfall } from "../../games/fish/src/winter";
import { drawGround, drawWaterStructures } from "../../games/fish/src/terrain";
import { walkOn } from "../../games/fish/src/slide";
import { WALK_SPEED, type Vec } from "../../games/fish/src/types";
import { RIVER_HW, RIVER_PTS, TREES, type Tree } from "../../games/fish/src/world";

const labels = getLang() === "ja" ? {
  back: "← テスト一覧", title: "深い森のクリスマスツリー", scene: "森の広場と冬の降雪プレビュー",
  view: "表示範囲", tree: "森の広場", river: "川の両岸", decorate: "クリスマスツリー", snow: "雪",
  night: "夜", dark: "暗さ", glowLabel: "あかり", nightMode: "夜のかけ方", game: "ゲームそのまま", fog: "前 (重ねる)", hole: "穴をあける (調整)",
  warmMode: "黄色い光", warmTint: "黄色く染める", warmAdd: "黄色を足す (いまと同じ)", warm: "黄色さ", spread: "広がり", soft: "ぼかし",
  hint: "矢印キー・WASDか雪の上をタップして歩けます。足跡は3秒間残ります。",
} : {
  back: "← 테스트 목록", title: "깊은 숲의 크리스마스트리", scene: "깊은 숲 빈터와 동쪽 지역의 눈 시안",
  view: "보기 범위", tree: "트리 가까이", river: "강 양쪽 보기", decorate: "크리스마스트리", snow: "눈 내리기",
  night: "밤", dark: "어둡기", glowLabel: "불빛", nightMode: "밤 까는 방식", game: "게임 그대로", fog: "예전 (덮고 더하기)", hole: "구멍 뚫기 (조절)",
  warmMode: "노란빛 방식", warmTint: "노랗게 물들이기", warmAdd: "노랑 더하기 (지금처럼)", warm: "노란빛", spread: "퍼짐", soft: "흐림",
  hint: "방향키나 WASD로 걷거나 눈밭을 눌러 보세요. 발자국은 3초 동안 남아요.",
};
applyTexts(document, labels);
document.title = labels.title;

const canvas = document.querySelector<HTMLCanvasElement>("#winter")!;
const ctx = canvas.getContext("2d")!;
const view = document.querySelector<HTMLSelectElement>("#view")!;
const decorate = document.querySelector<HTMLInputElement>("#decorate")!;
const snow = document.querySelector<HTMLInputElement>("#snow")!;
// 밤: 게임 render.ts 의 밤빛(남색 30,40,100 · 지금 진하기 0.7)과 트리·사람 불빛을 같은 셈으로 얹는다. 어둡기·불빛 세기를 바꿔 본다
const night = document.querySelector<HTMLInputElement>("#night")!;
const dark = document.querySelector<HTMLInputElement>("#dark")!;
const glowK = document.querySelector<HTMLInputElement>("#glow")!;
const nightMode = document.querySelector<HTMLSelectElement>("#night-mode")!;
// 구멍 뚫기에서 불빛 아래 노란 기운: 물들이기(곱하기라 밝기·대비는 그대로) 또는 더하기(지금처럼, 밝아지며 뿌예진다)
const warmMode = document.querySelector<HTMLSelectElement>("#warm-mode")!;
const warm = document.querySelector<HTMLInputElement>("#warm")!;
const showWarm = () => (document.querySelector("#warm-v")!.textContent = warm.value);
warm.oninput = showWarm;
showWarm();
// 구멍 퍼짐(반지름 배율)과 흐림(가운데 또렷한 원을 줄이고 가장자리까지 천천히 옅어지게)
const spread = document.querySelector<HTMLInputElement>("#spread")!;
const soft = document.querySelector<HTMLInputElement>("#soft")!;
const showShape = () => {
  document.querySelector("#spread-v")!.textContent = `${spread.value}배`;
  document.querySelector("#soft-v")!.textContent = soft.value;
};
spread.oninput = soft.oninput = showShape;
showShape();

/** 가운데 a 에서 가장자리 0 까지: 흐림이 클수록 또렷한 가운데가 작고 바깥으로 천천히 (부드러운 곡선) */
function falloff(g: CanvasGradient, rgb: string, a: number) {
  const core = 0.45 * (1 - Number(soft.value));
  for (let i = 0; i <= 10; i++) {
    const x = i / 10;
    const u = x <= core ? 0 : (x - core) / (1 - core);
    const s = u * u * (3 - 2 * u);
    g.addColorStop(x, `rgba(${rgb},${a * (1 - s) * (1 - s * 0.35)})`);
  }
}
/** 구멍 뚫기: 어둠을 따로 한 장에 칠하고 불빛 자리를 지운 뒤 덮는다 */
const shade = document.createElement("canvas");
const sctx = shade.getContext("2d")!;
const showValues = () => {
  document.querySelector("#dark-v")!.textContent = `${dark.value}${dark.value === "0.7" ? " (지금)" : ""}`;
  document.querySelector("#glow-v")!.textContent = `${glowK.value}배`;
};
dark.oninput = glowK.oninput = showValues;
showValues();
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
    if (night.checked) drawNight(cam, t);
    if (snow.checked) snowfall(ctx, breeze, cam);
    frame = requestAnimationFrame(draw);
  }
  draw(last);
}

/** 불빛 자리 (트리·사람): [자리, 반지름, 세기] 게임 render.ts 와 같은 값 */
function lightSpots(t: number): [Vec, number, number][] {
  const spots: [Vec, number, number][] = [[player, 90, 0.22]];
  if (decorate.checked) {
    const pulse = Math.sin(t * 1.25);
    spots.push([{ x: old.x, y: footY - 193 }, 100, 0.45 + 0.05 * pulse], [{ x: old.x, y: footY - 101 }, 124, 0.24]);
    for (const side of [-1, 1]) spots.push([{ x: old.x + side * 48, y: footY - 42 }, 95, 0.17]);
    spots.push([{ x: old.x, y: footY + 8 }, 195, 0.28]);
  }
  return spots;
}

/** 주황 불빛을 더한다 (k0: 세기 배율) */
function addGlow(spots: [Vec, number, number][], k0: number) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const [p, r, k] of spots) {
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `rgba(255,200,120,${k * k0})`);
    g.addColorStop(1, "rgba(255,200,120,0)");
    ctx.fillStyle = g;
    ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }
  ctx.restore();
}

function drawNight(cam: Cam, t: number) {
  const spots = lightSpots(t);
  const k0 = Number(glowK.value);
  if (nightMode.value === "game") {
    // 게임 lights.ts 의 drawNight 그대로 (밤 진하기 0.7, 아래 조절 칸은 안 먹는다)
    drawGameNight(ctx, "rgba(30,40,100,0.7)", spots);
    return;
  }
  if (nightMode.value === "fog") {
    // 예전 게임: 남색을 덮고, 불빛은 더해 밝힌다
    ctx.fillStyle = `rgba(30,40,100,${dark.value})`;
    ctx.fillRect(cam.x0, cam.y0, cam.w, cam.h);
    addGlow(spots, k0);
    return;
  }
  // 구멍 뚫기: 어둠 한 장에서 불빛 자리를 부드럽게 지워 원래 색이 보이게, 그 위에 따뜻한 빛은 살짝만
  if (shade.width !== canvas.width || shade.height !== canvas.height) {
    shade.width = canvas.width;
    shade.height = canvas.height;
  }
  const m = ctx.getTransform();
  sctx.setTransform(1, 0, 0, 1, 0, 0);
  sctx.clearRect(0, 0, shade.width, shade.height);
  sctx.setTransform(m);
  sctx.globalCompositeOperation = "source-over";
  sctx.fillStyle = `rgba(30,40,100,${dark.value})`;
  sctx.fillRect(cam.x0, cam.y0, cam.w, cam.h);
  sctx.globalCompositeOperation = "destination-out";
  for (const [p, r, k] of spots) {
    const a = Math.min(1, k * 2.6 * k0);
    const R = r * Number(spread.value);
    const g = sctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
    falloff(g, "0,0,0", a);
    sctx.fillStyle = g;
    sctx.fillRect(p.x - R, p.y - R, R * 2, R * 2);
  }
  const w = Number(warm.value);
  if (warmMode.value === "tint" && w > 0) {
    // 불빛 자리를 노랗게 곱한다: 흰 눈은 노랗게, 어두운 곳은 그대로 어둡게
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    for (const [p, r, k] of spots) {
      const a = Math.min(1, k * 2.6 * k0) * w;
      const R = r * Number(spread.value);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
      falloff(g, "255,196,110", a);
      ctx.fillStyle = g;
      ctx.fillRect(p.x - R, p.y - R, R * 2, R * 2);
    }
    ctx.restore();
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(shade, 0, 0);
  ctx.restore();
  addGlow(spots, k0 * (warmMode.value === "add" ? w : 0.15));
}

const controls = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyW", "KeyA", "KeyS", "KeyD"];
window.addEventListener("keydown", event => {
  if (!controls.includes(event.code) || event.metaKey || event.ctrlKey || event.altKey || event.target === view || event.target === nightMode || event.target === warmMode || event.target === warm || event.target === spread || event.target === soft || event.target === dark || event.target === glowK) return;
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
