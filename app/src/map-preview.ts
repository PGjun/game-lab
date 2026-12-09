import { fillLawn } from "@party/art";
import { branch, label, lot, plot, road } from "./mapdraft";
import type { Cam } from "../../games/fish/src/camera";
import { drawBoatShop } from "../../games/fish/src/boatshop";
import { drawCostumeShop, drawHall, drawPetShop } from "../../games/fish/src/buildings";
import { drawCampfire } from "../../games/fish/src/plaza";
import { drawShop, drawTree } from "../../games/fish/src/props";
import { drawGround, drawWaterStructures } from "../../games/fish/src/terrain";
import { W, WALK_SPEED } from "../../games/fish/src/types";
import { BEACH_Y, DEEP_Y, PLAZA, SEA_Y, TREES } from "../../games/fish/src/world";

/**
 * 지도 넓히기 시안: 지금 마을(가로 W) 오른쪽에 땅을 붙여 본다.
 * 동쪽 두 길(숲길 y≈660, 큰길 y≈1160)을 늘리고, 그 사이는 집 구역, 큰길 아래는 텃밭 구역, 그 밑은 해변·바다가 이어진다.
 */
const canvas = document.querySelector<HTMLCanvasElement>("#map")!;
const ctx = canvas.getContext("2d")!;
const extSel = document.querySelector<HTMLSelectElement>("#ext")!;
const phone = document.querySelector<HTMLInputElement>("#phone")!;
const stats = document.querySelector<HTMLElement>("#stats")!;
/** 보여 줄 높이 (먼바다는 잘라서) */
const SHOW_H = 2500;
/** 게임 카메라: 짧은 쪽에 보이는 길이 (camera.ts 의 VIEW_SHORT) · 세로 폰 비율 */
const VIEW_SHORT = 470;
const PHONE_RATIO = 19.5 / 9;
const NORTH_ROAD = 660;
const EAST_ROAD = 1160;

function render() {
  const ext = Number(extSel.value);
  const total = W + ext;
  const dpr = devicePixelRatio || 1;
  const cw = canvas.clientWidth;
  const scale = cw / total;
  const ch = Math.round(SHOW_H * scale);
  canvas.style.height = `${ch}px`;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  const k = dpr * scale;
  ctx.setTransform(k, 0, 0, k, 0, 0);

  // 지금 마을 (실제 게임 그림)
  const cam: Cam = { scale, ox: 0, oy: 0, x0: 0, y0: 0, w: W, h: SHOW_H };
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, SHOW_H);
  ctx.clip();
  drawGround(ctx, cam, 0);
  drawWaterStructures(ctx, cam, 0);
  const things: { y: number; draw: () => void }[] = TREES.map((tr) => ({ y: tr.y, draw: () => drawTree(ctx, tr, 0) }));
  things.push({ y: 0, draw: () => drawShop(ctx, 0) }, { y: 0, draw: () => drawHall(ctx, 0, 0) }, { y: 0, draw: () => drawPetShop(ctx, 0, 0) });
  things.push({ y: 0, draw: () => drawCostumeShop(ctx, 0, 0) }, { y: 0, draw: () => drawBoatShop(ctx, 0) }, { y: 0, draw: () => drawCampfire(ctx, 0) });
  for (const it of things.sort((a, b) => a.y - b.y)) it.draw();
  ctx.restore();

  // 새 땅: 풀밭 · 해변 · 바다
  const x0 = W;
  const x1 = total;
  fillLawn(ctx, x0, 0, ext, BEACH_Y + 20);
  ctx.fillStyle = "#f3dfae";
  ctx.fillRect(x0, BEACH_Y, ext, SEA_Y - BEACH_Y);
  const g = ctx.createLinearGradient(0, SEA_Y, 0, SHOW_H);
  g.addColorStop(0, "#9adcf6");
  g.addColorStop((DEEP_Y - SEA_Y) / (SHOW_H - SEA_Y), "#6cbbe8");
  g.addColorStop(1, "#3f86c4");
  ctx.fillStyle = g;
  ctx.fillRect(x0, SEA_Y, ext, SHOW_H - SEA_Y);
  // 이음매 표시
  ctx.strokeStyle = "rgba(98,71,62,0.5)";
  ctx.lineWidth = 6;
  ctx.setLineDash([24, 16]);
  ctx.beginPath();
  ctx.moveTo(x0, 0);
  ctx.lineTo(x0, SHOW_H);
  ctx.stroke();
  ctx.setLineDash([]);

  // 길: 두 동쪽 길을 늘리고, 그 사이를 세로 길로 잇는다
  road(ctx, x0 - 20, x1 - 60, NORTH_ROAD);
  road(ctx, x0 - 20, x1 - 60, EAST_ROAD);
  const mid = x0 + ext / 2;
  branch(ctx, mid, NORTH_ROAD, EAST_ROAD);

  // 집 구역 (두 길 사이): 길 양옆으로 집터
  const lotW = 200;
  const lotH = 170;
  let houses = 0;
  for (let x = x0 + 60; x + lotW <= x1 - 40; x += lotW + 40) {
    if (Math.abs(x + lotW / 2 - mid) < lotW / 2 + 20) continue;
    for (const y of [NORTH_ROAD + 50, NORTH_ROAD + 50 + lotH + 30]) {
      if (y + lotH > EAST_ROAD - 40) continue;
      lot(ctx, x, y, lotW, lotH, houses++);
    }
  }
  // 숲길 위쪽도 집터 (북쪽 끝까지)
  for (let x = x0 + 60; x + lotW <= x1 - 40; x += lotW + 40) {
    if (Math.abs(x + lotW / 2 - mid) < lotW / 2 + 20) continue;
    lot(ctx, x, NORTH_ROAD - 50 - lotH, lotW, lotH, houses++);
  }

  // 텃밭 구역 (큰길 아래 ~ 해변 위)
  const pw = 192;
  const ph = 160;
  let plots = 0;
  for (let y = EAST_ROAD + 60; y + ph <= BEACH_Y - 50; y += ph + 40) {
    for (let x = x0 + 60; x + pw <= x1 - 40; x += pw + 40) {
      plot(ctx, x, y, pw, ph);
      plots++;
    }
  }
  label(ctx, "집 구역", mid, NORTH_ROAD + 26 - 0);
  label(ctx, "텃밭 구역", mid, EAST_ROAD + 50 + ph / 2);

  // 폰 한 화면 (세로로 들었을 때 보이는 넓이)
  if (phone.checked) {
    const pw2 = VIEW_SHORT;
    const ph2 = VIEW_SHORT * PHONE_RATIO * 0.8;
    const px = x0 + ext / 2 - pw2 / 2;
    const py = EAST_ROAD - ph2 / 2;
    ctx.strokeStyle = "#ff6b8a";
    ctx.lineWidth = 8;
    ctx.setLineDash([18, 10]);
    ctx.strokeRect(px, py, pw2, ph2);
    ctx.setLineDash([]);
    ctx.font = "bold 40px system-ui, sans-serif";
    ctx.fillStyle = "#ff6b8a";
    ctx.textAlign = "left";
    ctx.fillText("폰 한 화면", px + 12, py + 46);
  }

  // 숫자: 넓어지는 비율, 광장에서 동쪽 끝까지 걷는 시간
  const walk = Math.round((x1 - 60 - PLAZA.x) / WALK_SPEED);
  const now = Math.round((W - PLAZA.x) / WALK_SPEED);
  stats.textContent = `땅 +${Math.round((ext / W) * 100)}% · 집터 ${houses}곳 · 텃밭 ${plots}판 · 광장에서 동쪽 끝까지 걸어서 ${now}초 → ${walk}초`;
}

extSel.onchange = render;
phone.onchange = render;
addEventListener("resize", render);
render();
