import "@party/ui";
import "../../games/fish/src/style.css";
import "../../games/fish/src/digshop.css";
import { BLOB_R } from "@party/art";
import { iconEl } from "@party/ui";
import { CircleQuestionMark, X } from "lucide";
import { freshSave } from "../../games/fish/src/economy";
import { drawWorldTable, WORLD_TABLE } from "../../games/fish/src/blackjackart";
import { drawHall } from "../../games/fish/src/buildings";
import { drawDealer } from "../../games/fish/src/dealerart";
import { drawKid } from "../../games/fish/src/kid";
import { drawLantern } from "../../games/fish/src/plaza";
import { evaluate, spinStops, theory } from "../../games/fish/src/slot";
import { drawWorldMachine } from "../../games/fish/src/slotart";
import { createSlotSound } from "../../games/fish/src/slotsound";
import { createSlot } from "../../games/fish/src/slotui";
import { drawGround } from "../../games/fish/src/terrain";
import { t } from "../../games/fish/src/texts";
import { BLACKJACK, HALL, LANTERNS, SLOT } from "../../games/fish/src/world";

/**
 * 빙고 슬롯 시안: 게임 창(slotui.ts) 그대로 + 광장에 놓인 모습.
 * 서버 대신 이 페이지가 멈출 칸을 뽑고 돈을 셈한다 (처음 10,000냥, 저장 없음).
 */
const START = 10_000;
const fmt = (n: number) => n.toLocaleString("ko-KR");

// ---------- 창 (게임 view.ts 의 sheet 와 같은 틀) ----------

const root = document.getElementById("slot")!;
root.innerHTML = `<div class="slot-panel"><div class="panel panel-window sheet">
  <header class="panel-header">
    <h2 class="panel-title"><span></span><button type="button" class="dig-help" aria-label="${t().slotRules}"></button></h2>
    <button class="icon-btn panel-close" aria-label="${t().shut}"></button>
  </header>
  <div class="sheet-body"></div>
</div></div>`;
const panel = root.querySelector<HTMLElement>(".slot-panel")!;
panel.querySelector(".panel-title span")!.textContent = t().slot;
panel.querySelector(".dig-help")!.append(iconEl(CircleQuestionMark));
panel.querySelector(".panel-close")!.append(iconEl(X));

// 게임 소리와 같은 합성음 (시안엔 소리 설정이 없어 늘 켠다)
let ac: AudioContext | null = null;
const synth = {
  tone(freq: number, delay: number, len: number, vol: number, type: OscillatorType = "triangle") {
    ac ??= new AudioContext();
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    const at = ac.currentTime + delay;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.005);
    g.gain.setValueAtTime(vol, at + len - 0.015);
    g.gain.linearRampToValueAtTime(0, at + len);
    o.connect(g).connect(ac.destination);
    o.start(at);
    o.stop(at + len + 0.02);
  },
  noise() {},
};

const save = { ...freshSave(), coins: START };
const slot = createSlot(panel, () => save, () => {}, createSlotSound(synth), (m) => {
  if (m.k !== "slot") return;
  // 서버 흉내: 조금 늦게 멈출 칸을 주고 돈을 셈한다 (게임처럼 멈출 칸 먼저, 돈은 그다음)
  window.setTimeout(() => {
    if (save.coins < m.bet) return slot.rejected();
    const stops = spinStops();
    save.coins += evaluate(stops).pay * m.bet - m.bet;
    slot.got(stops);
    slot.refresh();
  }, 120);
});
// 구경 (시안 보기용): 남이 앉아 한 번 돌리고 일어난다
document.querySelector<HTMLButtonElement>("#watch")!.onclick = () => {
  slot.seat("용감한수달4551");
  window.setTimeout(() => slot.see(spinStops()), 400);
  window.setTimeout(() => slot.seat(null), 6000);
};
// 시안이라 닫으면 처음 돈으로 다시
panel.querySelector<HTMLButtonElement>(".panel-close")!.onclick = () => {
  if (slot.shownCoins() !== null) return;
  save.coins = START;
  slot.refresh();
};

// ---------- 광장 ----------

const scene = document.querySelector<HTMLCanvasElement>("#plaza")!;
function drawPlaza(now: number) {
  const width = 460, height = 300;
  const ratio = (scene.clientWidth * Math.min(2, devicePixelRatio || 1)) / width;
  if (scene.width !== Math.round(width * ratio)) {
    scene.width = Math.round(width * ratio);
    scene.height = Math.round(height * ratio);
  }
  const ctx = scene.getContext("2d")!;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const x0 = SLOT.x - 170, y0 = SLOT.y - 200;
  ctx.translate(-x0, -y0);
  const time = now / 1000;
  drawGround(ctx, { x0, y0, w: width, h: height, scale: scene.clientWidth / width, ox: 0, oy: 0 }, time);
  const items: { y: number; draw: () => void }[] = [];
  for (const l of LANTERNS) if (Math.abs(l.x - SLOT.x) < 400 && Math.abs(l.y - SLOT.y) < 300) items.push({ y: l.y, draw: () => drawLantern(ctx, l, 0) });
  items.push({ y: HALL.y + HALL.h, draw: () => drawHall(ctx, time, 0) });
  // 오른편 블랙잭 탁자와 딜러
  const feet = { x: BLACKJACK.x, y: BLACKJACK.y - WORLD_TABLE.d + 8 };
  items.push({ y: feet.y, draw: () => drawDealer(ctx, feet, time, { x: 0, y: 0.6 }) });
  items.push({ y: BLACKJACK.y + WORLD_TABLE.h, draw: () => drawWorldTable(ctx, BLACKJACK.x, BLACKJACK.y, null) });
  const look = slot.look();
  items.push({ y: SLOT.y, draw: () => drawWorldMachine(ctx, SLOT.x, SLOT.y, time, look.grid, look.spinning, look.hot) });
  // 기계 왼쪽 옆에서 돌리는 사람 (기계가 가려지지 않게)
  const kid = { x: SLOT.x - 34, y: SLOT.y + 4 };
  items.push({ y: kid.y, draw: () => drawKid(ctx, { x: kid.x, y: kid.y - BLOB_R }, 0, time, {
    hair: 1, eye: 0, blush: 0, shape: 0, outfit: 2, hat: -1, step: 0, stride: 0, look: { x: 1, y: 0 },
  }) });
  items.sort((a, b) => a.y - b.y).forEach((item) => item.draw());
}

const th = theory();
document.querySelector("#odds")!.textContent =
  `이론 환수율 ${(th.rtp * 100).toFixed(1)}% · 빙고 ${(1 / th.hit).toFixed(1)}번에 1번 · 두 줄 이상 ${Math.round(1 / th.multi)}번에 1번 · 7 빙고 ${fmt(Math.round(1 / th.seven))}번에 1번`;

function frame(now: number) {
  slot.frame(now);
  drawPlaza(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
