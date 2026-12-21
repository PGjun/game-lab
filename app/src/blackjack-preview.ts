import "@party/ui";
import "../../games/fish/src/style.css";
import "../../games/fish/src/digshop.css";
import { iconEl } from "@party/ui";
import { CircleQuestionMark, X } from "lucide";
import { freshSave } from "../../games/fish/src/economy";
import { handTotal, theory } from "../../games/fish/src/blackjack";
import type { WorldIn } from "../../games/fish/src/types";
import { createVillage } from "../../games/fish/src/village";
import { BJ_GUEST } from "../../games/fish/src/world";
import { createBlackjackSound } from "../../games/fish/src/blackjacksound";
import { t } from "../../games/fish/src/texts";
import { createBlackjack, type BjTable } from "../../games/fish/src/blackjackui";
import { drawPlazaScene } from "./blackjack-preview-plaza";

/**
 * 블랙잭 시안: 게임 창(blackjackui.ts) 그대로.
 * 서버 대신 이 페이지가 게임 마을 심판(village.ts)을 그대로 돌린다 (처음 10,000냥, 저장 없음). 친구·구경은 봇이 한다.
 */
const START = 10_000;

// ---------- 창 (게임 view.ts 의 sheet 와 같은 틀) ----------

const root = document.getElementById("bj")!;
root.innerHTML = `<div class="bj-panel"><div class="panel panel-window sheet">
  <header class="panel-header">
    <h2 class="panel-title"><span></span><button type="button" class="dig-help" aria-label="${t().bjRules}"></button></h2>
    <button class="icon-btn panel-close" aria-label="${t().shut}"></button>
  </header>
  <div class="sheet-body"></div>
</div></div>`;
const panel = root.querySelector<HTMLElement>(".bj-panel")!;
panel.querySelector(".panel-title span")!.textContent = t().bj;
panel.querySelector(".dig-help")!.append(iconEl(CircleQuestionMark));
panel.querySelector(".panel-close")!.append(iconEl(X));

// 게임 소리와 같은 합성음 (시안엔 소리 설정이 없어 늘 켠다)
let ac: AudioContext | null = null;
const noiseBufs = new Map<number, AudioBuffer>();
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
  noise(len: number, cut: number, vol: number, type: BiquadFilterType = "lowpass") {
    ac ??= new AudioContext();
    let buf = noiseBufs.get(len);
    if (!buf) {
      buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
      noiseBufs.set(len, buf);
    }
    const src = ac.createBufferSource();
    const f = ac.createBiquadFilter();
    const g = ac.createGain();
    src.buffer = buf;
    f.type = type;
    f.frequency.value = cut;
    g.gain.value = vol;
    src.connect(f).connect(g).connect(ac.destination);
    src.start();
  },
};

// ---------- 서버 흉내: 게임 마을 심판(village.ts)을 이 페이지에서 그대로 돌린다 ----------

const village = createVillage({ seed: 1, born: 0 }, new Map());
const ME = 0;
/** 남 (시안만): 1 친구 · 2 구경할 때 둘째 손님. 탁자 곁에 서 있다 */
const NAMES: Record<number, string> = { 0: "개발중", 1: "용감한수달4551", 2: "졸린고양이2210" };
village.join(ME, { ...freshSave(), coins: START }, false, 0, BJ_GUEST);
village.join(1, { ...freshSave(), coins: 1_000_000 }, false, 0, { x: BJ_GUEST.x + 14, y: BJ_GUEST.y + 6 });
village.join(2, { ...freshSave(), coins: 1_000_000 }, false, 0, { x: BJ_GUEST.x - 14, y: BJ_GUEST.y + 6 });
const mySave = () => village.saveOf(ME)!;

/** 시안 보기용: 다음 판에 나올 카드 (딜러 보이는 카드 · 딜러 블랙잭 확인용 1장 · 나 2장 · 그다음 뽑는 것) */
let rigged: number[] = [];
/** 서버에 보내기 (조금 늦게 답한다, 카드는 서버가 Math.random 으로 뽑으니 시안 보기용 카드를 그때만 끼운다) */
function post(seat: number, m: WorldIn) {
  window.setTimeout(() => {
    const real = Math.random;
    if (seat === ME && m.k === "bj") Math.random = () => { const c = rigged.shift(); return c === undefined ? real() : (c + 0.5) / 52; };
    let out: ReturnType<typeof village.take>;
    try { out = village.take(seat, m, Date.now()); } finally { Math.random = real; }
    deliver(seat, out);
  }, 120);
}
/** 서버가 보낸 것: 나에게 오는 것만 창에, 탁자 모습은 남(봇)도 본다 */
function deliver(from: number, out: ReturnType<typeof village.take>) {
  for (const o of out) {
    const toMe = o.to === ME || o.to === "all" || (o.to === "others" && from !== ME);
    if (o.m.k === "bjt" && (o.to === "all" || o.to === "others")) bots(o.m);
    if (!toMe) continue;
    if (o.m.k === "bjt") bj.table(o.m);
    else if (o.m.k === "no" && o.m.key === "bj") bj.rejected();
    else if (o.m.k === "save") bj.refresh();
  }
}

const bj = createBlackjack(panel, mySave, () => {}, createBlackjackSound(synth), (m) => post(ME, m), () => ME, (s) => NAMES[s] ?? "");

// ---------- 남 (봇): 내가 걸면 같이 걸고, 카드를 받으면 조금 생각하고 17까지 받는다 ----------

/** 앉아 있는 봇 · 구경 놀이 중 (봇 둘이 탁자를 차지하고 번갈아 판을 연다) */
const seatedBots = new Set<number>();
let watchMode = false;
const botBusy = new Map<number, string>();
function bots(m: BjTable) {
  for (const b of seatedBots) {
    const v = m.h[m.s.indexOf(b)] ?? null;
    if (!m.s.includes(b)) continue;
    // 걸기: 남이 막 걸었으면 같이 (구경 놀이면 첫 봇이 판을 연다)
    const open = m.h.find((x) => x && !x.o && !x.p.length);
    const free = m.h.every((x) => !x || x.o);
    if ((!v || v.o) && (open || (watchMode && b === 1 && free))) think(b, "bet", open ? 900 : 2500, () => post(b, { k: "bj", bet: 200 }));
    // 정하기
    else if (v && !v.o && v.p.length && !v.s) {
      const total = handTotal(v.p).total;
      think(b, `p${v.r}:${v.p.length}`, 1200 + Math.random() * 2500, () => post(b, { k: total < 17 ? "bj-hit" : "bj-stand" }));
    }
  }
}
/** 같은 생각은 한 번만 (key), ms 뒤에 */
function think(b: number, key: string, ms: number, f: () => void) {
  if (botBusy.get(b) === key) return;
  botBusy.set(b, key);
  window.setTimeout(() => { if (seatedBots.has(b)) f(); botBusy.delete(b); }, ms);
}
function sitBot(b: number, on: boolean) {
  if (on) seatedBots.add(b);
  else seatedBots.delete(b);
  post(b, { k: on ? "sit" : "unsit", g: "bj" });
}

// 처음엔 창이 열린 채 (탁자에 앉는다)
bj.open();
// 시안이라 닫으면 처음 돈으로 다시
panel.querySelector<HTMLButtonElement>(".panel-close")!.onclick = () => {
  if (bj.shownCoins() !== null) return;
  mySave().coins = START;
  bj.refresh();
};

// 다음 판 고르기 (시안 보기용): 뽑는 순서는 딜러 보이는 카드 · 딜러 블랙잭 확인용 1장 (블랙잭이 아니면 버린다) · 나 2장 · 한 장 더 · 펼칠 때 새로 뽑는 엎은 카드
const RIGS: Record<string, number[]> = {
  me: [8, 4, 0, 25],
  dealer: [13, 24, 9, 5],
  push: [35, 48, 9, 22, 48],
  bust: [5, 7, 9, 18, 12],
};
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-rig]")) b.onclick = () => { rigged = [...RIGS[b.dataset.rig!]]; };
// 친구: 옆자리에 앉아 내가 걸면 같이 건다
const friendBtn = document.querySelector<HTMLButtonElement>("#friend")!;
friendBtn.onclick = () => {
  if (watchMode) return;
  const on = !seatedBots.has(1);
  sitBot(1, on);
  friendBtn.classList.toggle("on", on);
};
// 구경: 남 둘이 두 자리를 차지하고 판을 한다 (나는 일어났다 다시 앉으려 해서 구경)
const watchBtn = document.querySelector<HTMLButtonElement>("#watch")!;
watchBtn.onclick = () => {
  watchMode = !watchMode;
  watchBtn.classList.toggle("on", watchMode);
  friendBtn.classList.toggle("on", watchMode);
  if (watchMode) {
    post(ME, { k: "unsit", g: "bj" });
    sitBot(1, true);
    sitBot(2, true);
    window.setTimeout(() => post(ME, { k: "sit", g: "bj" }), 300);
  } else {
    sitBot(1, false);
    sitBot(2, false);
    window.setTimeout(() => post(ME, { k: "sit", g: "bj" }), 300);
  }
};

const th = theory();
document.querySelector("#odds")!.textContent =
  `이론 환수율 ${(th.rtp * 100).toFixed(1)}% (가장 잘 칠 때) · ${(th.mimic * 100).toFixed(1)}% (딜러처럼 17까지 받을 때) · 블랙잭 ${Math.round(1 / th.blackjack)}판에 1번`;

const scene = document.querySelector<HTMLCanvasElement>("#plaza")!;

function frame(now: number) {
  bj.frame(now);
  drawPlazaScene(scene, now, bj.look());
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
