import "@party/ui";
import "../../games/fish/src/style.css";
import "../../games/fish/src/digshop.css";
import { BLOB_R } from "@party/art";
import { iconEl } from "@party/ui";
import { CircleQuestionMark, X } from "lucide";
import { freshSave } from "../../games/fish/src/economy";
import { evaluate, spinStops, theory } from "../../games/fish/src/slot";
import { createSlotSound } from "../../games/fish/src/slotsound";
import { createSlot } from "../../games/fish/src/slotui";
import { t } from "../../games/fish/src/texts";
import { SLOT } from "../../games/fish/src/world";
import { drawIsle, fitCam, standing } from "./isle-scene";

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
  const W = 460, H = 300;
  // 기계 왼쪽 옆에서 돌리는 사람 (기계가 가려지지 않게)
  const kid = standing({ x: SLOT.x - 34, y: SLOT.y + 4 - BLOB_R }, { x: 1, y: 0 });
  drawIsle(scene.getContext("2d")!, fitCam(scene, { x: SLOT.x - 170, y: SLOT.y - 200 }, W, H), now / 1000, { slot: slot.look(), chars: [kid] });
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
