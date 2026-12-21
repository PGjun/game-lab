import "@party/ui";
import "../../games/fish/src/style.css";
import "../../games/fish/src/digshop.css";
import { iconEl } from "@party/ui";
import { CircleQuestionMark, X } from "lucide";
import { freshSave } from "../../games/fish/src/economy";
import { bjDeal, bjHit, bjStand, handTotal, theory, type BjStep } from "../../games/fish/src/blackjack";
import { createBlackjackSound } from "../../games/fish/src/blackjacksound";
import { t } from "../../games/fish/src/texts";
import { createBlackjack } from "../../games/fish/src/blackjackui";
import { drawPlazaScene } from "./blackjack-preview-plaza";

/**
 * 블랙잭 시안: 게임 창(blackjackui.ts) 그대로.
 * 서버(village.ts bj) 대신 이 페이지가 같은 규칙으로 카드를 뽑고 돈을 셈한다 (처음 10,000냥, 저장 없음).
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

// ---------- 서버 흉내 ----------

const save = { ...freshSave(), coins: START };
/** 시안 보기용: 다음 판에 나올 카드 (나 2장, 딜러 2장 순서) */
let rigged: number[] = [];
const rand = () => {
  const c = rigged.shift();
  return c === undefined ? Math.random() : (c + 0.5) / 52;
};

const bj = createBlackjack(panel, () => save, () => {}, createBlackjackSound(synth), (m) => {
  // 조금 늦게 답한다 (게임처럼 돈은 서버가 먼저 셈)
  if (m.k === "sit" || m.k === "unsit") return;
  window.setTimeout(() => {
    let r: BjStep;
    if (m.k === "bj") {
      if (save.bj || save.coins < m.bet) return bj.rejected();
      save.coins -= m.bet;
      r = bjDeal(m.bet, rand);
    } else {
      if (!save.bj) return bj.rejected();
      r = m.k === "bj-hit" ? bjHit(save.bj, rand) : bjStand(save.bj, rand);
    }
    if (r.hand) save.bj = r.hand;
    else {
      delete save.bj;
      save.coins += r.view.pay;
    }
    bj.got(r.view);
  }, 120);
});
// 시안이라 닫으면 처음 돈으로 다시
panel.querySelector<HTMLButtonElement>(".panel-close")!.onclick = () => {
  if (bj.shownCoins() !== null) return;
  save.coins = START;
  bj.refresh();
};

// 다음 판 고르기 (시안 보기용): A♠ K♥ 블랙잭 · 딜러 블랙잭 · 무승부
// 뽑는 순서: 나 2장 · 딜러 보이는 카드 · 딜러 블랙잭 확인용 1장 (블랙잭이 아니면 버린다) · 펼칠 때 새로 뽑는 엎은 카드
const RIGS: Record<string, number[]> = {
  me: [0, 25, 8, 4],
  dealer: [9, 5, 13, 24],
  push: [9, 22, 35, 48, 48],
  bust: [9, 18, 5, 7, 12],
};
// 구경 (시안 보기용): 남이 앉아 한 판 (한 장 더 · 그만) 하고 일어난다
document.querySelector<HTMLButtonElement>("#watch")!.onclick = () => {
  if (save.bj || bj.shownCoins() !== null) return;
  let r = bjDeal(300);
  while (!r.hand) r = bjDeal(300);
  bj.seat("용감한수달4551");
  const steps: (() => void)[] = [() => bj.see(r.view)];
  if (handTotal(r.hand.p).total < 17) steps.push(() => { r = bjHit(r.hand!); bj.see(r.view); });
  steps.push(() => { if (r.hand) { r = bjStand(r.hand); bj.see(r.view); } });
  steps.forEach((f, i) => window.setTimeout(f, 300 + i * 1600));
  window.setTimeout(() => bj.seat(null), 300 + steps.length * 1600 + 3000);
};
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-rig]")) b.onclick = () => { rigged = [...RIGS[b.dataset.rig!]]; };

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
