import { iconEl } from "@party/ui";
import { Coins, Eye, Minus, Plus } from "lucide";
import { board, evaluate, GOLD, LINES, PAY, SEVEN, SLOT_BETS, STRIPS, SYMBOL_N, type SpinResult } from "./slot";
import { C, symbolCanvas } from "./slotart";
import { createMachine } from "./slotmachine";
import type { SlotSound } from "./slotsound";
import { t } from "./texts";
import type { Save } from "./economy";
import type { WorldIn } from "./types";
import "./slot.css";

/**
 * 빙고 슬롯 창 (시안 slot-preview 에서 옮김): 큰 기계 · 배당 칩 한 줄 · 베팅 −/+ · 돌리기 버튼 (아래 줄에 내 돈).
 * 누르면 바로 돌고 서버에 묻는다 (village.ts slot). 서버가 멈출 칸을 주면 순서대로 멈추고, 받은 돈은 다 멈춘 뒤에 보인다
 * (그동안 내 돈은 건 돈만 뺀 값으로 멈춰 둔다: shownCoins, HUD 도 같이). 제목 옆 ? 는 같은 창 안 규칙 화면.
 * 기계는 한 명만 (villagetable.ts): 창을 열면 앉고 닫으면 일어난다. 남이 앉아 있으면 아래 줄에 그 사람 이름만 두고 구경한다.
 * 남이 돌린 것(see)도 같은 기계로 돌아 광장 기계에 보인다 (창이 닫혀 있으면 소리 없이 릴만 돈다).
 */

/** 서버 답이 이만큼 안 오면 그냥 멈춘다 (ms) */
const REPLY_WAIT = 5000;

const fmt = (n: number) => n.toLocaleString();
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** 기대: 앞 두 릴로 금괴·7 줄이 한 칸만 남았으면 마지막 릴을 더 돌린다 */
function teaseFor(stops: number[]): number {
  const g = board(stops);
  for (const cells of LINES) {
    const two = cells.filter(([r]) => r < 2);
    if (two.length !== 2) continue;
    const [a, b] = two.map(([r, row]) => g[r][row]);
    if (a === b && a >= GOLD) return 2;
  }
  return -1;
}

/** 빙고 없이 멈출 칸 (서버가 안 받아 줬을 때 그냥 멈추는 자리) */
function blankStops(): number[] {
  for (;;) {
    const stops = STRIPS.map((s) => Math.floor(Math.random() * s.length));
    if (!evaluate(stops).bingos.length) return stops;
  }
}

/** panel: 창 (.sheet-body 와 제목 옆 .dig-help 가 든 것), show: 창 열기 */
export function createSlot(panel: HTMLElement, getSave: () => Save, show: () => void, sound: SlotSound, toWorld: (m: WorldIn) => void) {
  const body = panel.querySelector<HTMLElement>(".sheet-body")!;
  const helpBtn = panel.querySelector<HTMLButtonElement>(".dig-help")!;
  const canvas = el("canvas", "slot-machine");
  const pays = el("div", "slot-pays");
  for (let s = SYMBOL_N - 1; s >= 0; s--) {
    const chip = el("div", "slot-pay");
    chip.append(symbolCanvas(s, 22), el("b", "", `×${PAY[s]}`));
    pays.append(chip);
  }
  const bar = el("div", "sheet-fixed sell-bar slot-bar");
  // 건 돈: − 동전 금액 + 를 한 덩어리로 (돌리기 버튼이 줄 아래로 밀리지 않게)
  const bet = el("span", "pill small coins slot-stepper");
  const down = el("button");
  down.type = "button";
  down.append(iconEl(Minus));
  const betN = el("span");
  const up = el("button");
  up.type = "button";
  up.append(iconEl(Plus));
  bet.append(down, iconEl(Coins), betN, up);
  // 돌리기 버튼 안 아래 줄에 내 돈 (돈 줄을 따로 두지 않아 창 높이를 줄인다)
  const go = el("button", "btn mint slot-go");
  go.type = "button";
  const goLabel = el("span");
  const money = el("span", "slot-go-money");
  const moneyN = el("span");
  money.append(iconEl(Coins), moneyN);
  go.append(goLabel, money);
  // 구경 중: 베팅·돌리기 대신 돌리는 사람 이름
  const watch = el("span", "pill slot-watch");
  const watchName = el("span");
  watch.append(iconEl(Eye), watchName);
  bar.append(bet, go, watch);
  const help = el("div", "panel-content slot-help");
  help.hidden = true;
  const helpTop = el("p");
  const lines = el("div", "slot-help-lines");
  for (const cells of LINES) {
    const g = el("div", "slot-mini");
    for (let row = 0; row < 3; row++)
      for (let r = 0; r < 3; r++) g.append(el("i", cells.some(([a, b]) => a === r && b === row) ? "on" : ""));
    lines.append(g);
  }
  const helpEnd = el("p");
  help.append(helpTop, lines, helpEnd);
  // 규칙 화면 아래 확인: 기계로 돌아간다 (금속탐지기 쓰는 법 창과 같은 줄)
  const helpBar = el("footer", "sheet-fixed sell-bar det-guide-bar");
  helpBar.hidden = true;
  const ok = el("button", "btn mint small");
  ok.type = "button";
  helpBar.append(ok);
  body.append(canvas, pays, bar, help, helpBar);
  /** 규칙 화면 켜기·끄기 */
  const showHelp = (on: boolean) => {
    help.hidden = helpBar.hidden = !on;
    for (const e of [canvas, pays, bar]) e.hidden = on;
  };

  const machine = createMachine(canvas, onReelStop);
  new ResizeObserver(() => machine.resize()).observe(canvas);
  let betIx = 0;
  /** 돌리는 중: 건 돈, 돌리기 전 내 돈(보여 줄 돈은 여기서 건 돈만 뺀 값), 멈출 칸·결과(서버), 기대 릴, 답 기다리는 타이머, 남이 돌린 것 */
  let spin: { bet: number; before: number; stops: number[] | null; result: SpinResult | null; tease: number; timer: number; see: boolean } | null = null;
  let hot = 0;
  /** 기계에 앉은 남의 이름 (내가 앉았거나 비었으면 null) */
  let watching: string | null = null;
  /** 소리는 창이 열려 있을 때만 (광장에서 남의 슬롯이 돌 때는 조용히) */
  const loud = () => !panel.hidden;

  const coinsNow = () => (spin && !spin.see ? spin.before - spin.bet : getSave().coins);

  function render() {
    const b = SLOT_BETS[betIx];
    const have = coinsNow();
    moneyN.textContent = fmt(have);
    betN.textContent = fmt(b);
    down.disabled = betIx === 0;
    up.disabled = betIx === SLOT_BETS.length - 1;
    go.disabled = !!spin || have < b;
    bet.hidden = go.hidden = watching !== null;
    watch.hidden = watching === null;
    watchName.textContent = watching || t().watch;
  }

  function pull() {
    const b = SLOT_BETS[betIx];
    if (spin || machine.spinning || watching !== null || getSave().coins < b) return;
    spin = { bet: b, before: getSave().coins, stops: null, result: null, tease: -1, timer: window.setTimeout(() => land(blankStops(), null), REPLY_WAIT), see: false };
    toWorld({ k: "slot", bet: b });
    machine.start();
    sound.pull();
    sound.startSpin();
    render();
  }

  /** 멈출 칸이 정해짐: result 없으면 서버가 안 받아 줌 (돈 그대로, 빙고 없는 칸에 멈춘다) */
  function land(stops: number[], result: SpinResult | null) {
    if (!spin || spin.stops) return;
    window.clearTimeout(spin.timer);
    spin.stops = stops;
    spin.result = result;
    if (!result) spin.bet = 0;
    spin.tease = result ? teaseFor(stops) : -1;
    machine.land(stops, spin.tease);
  }

  function onReelStop(r: number) {
    if (loud()) sound.stop(r);
    if (r === 1 && spin?.tease === 2 && loud()) sound.tease();
    if (!machine.spinning) finish();
  }

  function finish() {
    sound.stopSpin();
    const done = spin;
    spin = null;
    if (!done?.result) return render();
    const { result, bet: b, see } = done;
    machine.showResult(result);
    const noisy = loud();
    const n = result.bingos.length;
    if (n > 0) {
      const sub = see ? "" : `+${fmt(result.pay * b)}`;
      if (result.bingos.some((x) => x.sym === SEVEN)) {
        machine.showStamp({ text: t().slotJackpot, sub, color: "#ffd84a", dark: "#b8790f" });
        machine.burst(60);
        if (noisy) sound.big();
      } else if (n >= 3) {
        machine.showStamp({ text: t().slotTriple, sub, color: C.sky, dark: C.skyDark });
        machine.burst(40);
        if (noisy) sound.big();
      } else if (n === 2) {
        machine.showStamp({ text: t().slotDouble, sub, color: C.pink, dark: C.pinkDark });
        machine.burst(20);
        if (noisy) sound.big();
      } else {
        machine.showStamp({ text: t().slotBingo, sub, color: "#ffffff", dark: C.apricotDark });
        if (result.pay >= 5) machine.burst(10);
        if (noisy) sound.win();
      }
      hot = performance.now() + 2500;
      if (!see) {
        money.classList.remove("bump");
        void money.offsetWidth;
        money.classList.add("bump");
      }
    }
    render();
  }

  go.onclick = pull;
  down.onclick = () => { betIx = Math.max(0, betIx - 1); render(); };
  up.onclick = () => { betIx = Math.min(SLOT_BETS.length - 1, betIx + 1); render(); };
  canvas.addEventListener("pointerdown", (e) => { if (machine.hitLever(e.clientX, e.clientY)) pull(); });
  helpBtn.onclick = () => showHelp(help.hidden);
  ok.onclick = () => showHelp(false);

  const texts = () => {
    goLabel.textContent = t().slotGo;
    down.setAttribute("aria-label", t().betDown);
    up.setAttribute("aria-label", t().betUp);
    helpTop.textContent = t().slotHelp1;
    helpEnd.textContent = t().slotHelp2;
    ok.textContent = t().ok;
    render();
  };
  texts();

  return {
    /** 창 열기: 기계에 앉는다 (남이 앉아 있으면 서버가 그 사람을 알려 와 구경) */
    open() {
      showHelp(false);
      toWorld({ k: "sit", g: "slot" });
      render();
      show();
    },
    /** 창이 닫힘: 일어난다. 내가 돌리던 것이면 바로 멈춘다 (돈은 서버가 이미 셈), 남이 돌린 것은 광장 기계로 이어 돈다 */
    closed() {
      toWorld({ k: "unsit", g: "slot" });
      sound.stopSpin();
      if (!spin || spin.see) return;
      window.clearTimeout(spin.timer);
      machine.halt(spin.stops);
      spin = null;
    },
    /** 기계에 앉은 남의 이름 (내가 앉았거나 비었으면 null) */
    seat(name: string | null) {
      watching = name;
      render();
    },
    /** 남이 돌림: 같은 기계로 돌다가 멈춘다 (돈은 상관없다) */
    see(stops: number[]) {
      if (spin && !spin.see) return;
      if (spin) {
        machine.halt(spin.stops);
        spin = null;
      }
      spin = { bet: 0, before: 0, stops: null, result: null, tease: -1, timer: 0, see: true };
      machine.start();
      if (loud()) sound.startSpin();
      land(stops, evaluate(stops));
      render();
    },
    /** 서버가 멈출 칸을 줌 */
    got(stops: number[]) {
      if (spin) land(stops, evaluate(stops));
    },
    /** 서버가 안 받아 줌 (멀다 · 너무 잦다 · 돈) */
    rejected() {
      land(blankStops(), null);
    },
    /** 새 저장이 옴 (돈이 바뀜) */
    refresh: render,
    refreshLang: texts,
    /** 다 멈추기 전에는 받은 돈을 안 보인다 (HUD 도 이 값을): 돌리는 중이 아니면 null */
    shownCoins: () => (spin && !spin.see ? spin.before - spin.bet : null),
    /** 매 프레임 (창이 열려 있으면 그리고, 닫혀 있으면 릴만 돌린다: 광장 기계) */
    frame(now: number) {
      if (!panel.hidden) machine.draw(now);
      else if (machine.spinning) machine.tick(now);
    },
    /** 광장 기계 그림에 쓸 지금 모습 */
    look: () => ({ grid: machine.grid(), spinning: machine.spinningReels(), hot: performance.now() < hot }),
  };
}
