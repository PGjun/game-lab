import { iconEl } from "@party/ui";
import { Coins, Eye, Minus, Plus } from "lucide";
import { C } from "./slotart";
import type { Save } from "./economy";
import { BJ_BETS, handTotal, handView, type RoundView } from "./blackjack";
import { cardCanvas } from "./blackjackart";
import type { BlackjackSound } from "./blackjacksound";
import { createTable } from "./blackjacktable";
import { t } from "./texts";
import type { WorldIn } from "./types";
import "./blackjack.css";

/**
 * 블랙잭 창 (시안 blackjack-preview 에서 옮김): 탁자 · 아래 줄 (판 사이: 베팅 −/+ · 시작 버튼 안에 내 돈 / 판 중: 한 장 더 · 그만).
 * 시작·한 장 더·그만을 누르면 서버에 묻고 (village.ts bj), 서버가 보낸 모습(RoundView)에서 새 카드만 탁자에 낸다.
 * 받은 돈은 결과가 다 보인 뒤에 보인다 (그동안 내 돈은 건 돈만 뺀 값: shownCoins, HUD 도 같이). 제목 옆 ? 는 같은 창 안 규칙 화면.
 * 판 중에 나갔다 오면 저장(Save.bj)에서 이어 보인다.
 * 탁자는 한 명만 (villagetable.ts): 창을 열면 앉고 닫으면 일어난다. 남이 앉아 있으면 아래 줄에 그 사람 이름만 두고 구경한다.
 * 남의 판 모습(see)도 같은 탁자에 놓여 광장 탁자에 보인다 (창이 닫혀 있으면 소리 없이).
 */
type BjMsg = Extract<WorldIn, { k: "bj" | "bj-hit" | "bj-stand" | "sit" | "unsit" }>;

/** 서버 답이 이만큼 안 오면 그만 기다린다 (ms) */
const REPLY_WAIT = 5000;

const fmt = (n: number) => n.toLocaleString();
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** panel: 창 (.sheet-body 와 제목 옆 .dig-help 가 든 것), show: 창 열기 */
export function createBlackjack(panel: HTMLElement, getSave: () => Save, show: () => void, sound: BlackjackSound, send: (m: BjMsg) => void) {
  const body = panel.querySelector<HTMLElement>(".sheet-body")!;
  const helpBtn = panel.querySelector<HTMLButtonElement>(".dig-help")!;
  const canvas = el("canvas", "bj-table");
  // 판 사이 줄: 건 돈 − 동전 금액 + 한 덩어리 · 시작 버튼 (아래 줄에 내 돈)
  const bar = el("div", "sheet-fixed sell-bar bj-bar");
  const bet = el("span", "pill small coins bj-stepper");
  const down = el("button");
  down.type = "button";
  down.append(iconEl(Minus));
  const betN = el("span");
  const up = el("button");
  up.type = "button";
  up.append(iconEl(Plus));
  bet.append(down, iconEl(Coins), betN, up);
  const go = el("button", "btn mint bj-go");
  go.type = "button";
  const goLabel = el("span");
  const money = el("span", "bj-go-money");
  const moneyN = el("span");
  money.append(iconEl(Coins), moneyN);
  go.append(goLabel, money);
  bar.append(bet, go);
  // 판 중 줄: 한 장 더 · 그만
  const play = el("div", "sheet-fixed sell-bar bj-bar");
  const hitBtn = el("button", "btn bj-act");
  hitBtn.type = "button";
  const standBtn = el("button", "btn mint bj-act");
  standBtn.type = "button";
  play.append(hitBtn, standBtn);
  // 구경 중 줄: 하는 사람 이름
  const watchBar = el("div", "sheet-fixed sell-bar bj-bar");
  const watch = el("span", "pill bj-watch");
  const watchName = el("span");
  watch.append(iconEl(Eye), watchName);
  watchBar.append(watch);
  // 규칙 화면
  const help = el("div", "panel-content bj-help");
  help.hidden = true;
  const helpTop = el("p");
  const example = el("div", "bj-help-cards");
  example.append(cardCanvas(0, 44), cardCanvas(13 + 12, 44));
  const helpCards = el("p", "bj-help-small");
  const helpEnd = el("p");
  help.append(helpTop, example, helpCards, helpEnd);
  const helpBar = el("footer", "sheet-fixed sell-bar det-guide-bar");
  helpBar.hidden = true;
  const ok = el("button", "btn mint small");
  ok.type = "button";
  helpBar.append(ok);
  body.append(canvas, bar, play, watchBar, help, helpBar);

  const table = createTable(canvas, (e) => (e === "deal" ? sound.deal() : sound.flip()));
  new ResizeObserver(() => table.resize()).observe(canvas);
  let betIx = 0;
  /** 한 판: 건 돈, 걸기 전 내 돈, 서버 답 기다리기(타이머), 카드가 다 놓일 때까지 기다리기, 남의 판(구경) */
  let round: { bet: number; before: number; reply: number; landing: number; end: RoundView | null; see: boolean } | null = null;
  let helpOn = false;
  /** 탁자에 앉은 남의 이름 (내가 앉았거나 비었으면 null) */
  let watching: string | null = null;
  /** 소리는 창이 열려 있을 때만 */
  const loud = () => !panel.hidden;

  const mine = () => !!round && !round.see;
  const coinsNow = () => (mine() ? round!.before - round!.bet : getSave().coins);
  const busy = () => !!round && (!!round.reply || !!round.landing || !!round.end);

  function render() {
    const b = BJ_BETS[betIx];
    const have = coinsNow();
    moneyN.textContent = fmt(have);
    betN.textContent = fmt(b);
    down.disabled = betIx === 0;
    up.disabled = betIx === BJ_BETS.length - 1;
    go.disabled = have < b;
    const seeing = watching !== null || !!round?.see;
    bar.hidden = helpOn || !!round || seeing;
    play.hidden = helpOn || !round || seeing;
    watchBar.hidden = helpOn || !seeing;
    watchName.textContent = watching || t().watch;
    hitBtn.disabled = standBtn.disabled = busy();
  }

  /** 규칙 화면 켜기·끄기 */
  function showHelp(on: boolean) {
    helpOn = on;
    help.hidden = helpBar.hidden = !on;
    canvas.hidden = on;
    render();
  }

  /** 서버에 묻고 답을 기다린다 (안 오면 판을 접는다: 돈은 서버가 이미 셈) */
  function ask(m: BjMsg) {
    if (!round) return;
    round.reply = window.setTimeout(() => { round = null; render(); }, REPLY_WAIT);
    send(m);
    render();
  }

  function deal() {
    const b = BJ_BETS[betIx];
    if (round || watching !== null || getSave().coins < b) return;
    // 저장에 판 중인 것이 있으면 그 판을 이어 한다 (서버도 그 판을 다시 보낸다)
    if (getSave().bj) {
      resume();
      return ask({ k: "bj", bet: b });
    }
    round = { bet: b, before: getSave().coins, reply: 0, landing: 0, end: null, see: false };
    table.clear();
    sound.bet();
    ask({ k: "bj", bet: b });
  }

  /** 서버 모습에서 새 카드만 낸다 */
  function apply(v: RoundView) {
    if (!round) return;
    window.clearTimeout(round.reply);
    round.reply = 0;
    let end = performance.now();
    if (!table.count(1)) {
      end = table.put(1, v.p[0]);
      end = table.put(0, v.d[0]);
      end = table.put(1, v.p[1]);
      end = table.put(0, -1);
    }
    for (let i = table.count(1); i < v.p.length; i++) end = table.put(1, v.p[i]);
    if (v.o) {
      // 끝: 엎은 카드를 뒤집고 딜러가 받은 카드를 하나씩 (조금씩 쉬며)
      if (table.hasHole() && v.d.length > 1) end = table.reveal(v.d[1], 0.25);
      for (let i = table.count(0); i < v.d.length; i++) end = table.put(0, v.d[i], 0.3);
      round.end = v;
    }
    window.clearTimeout(round.landing);
    round.landing = window.setTimeout(landed, Math.max(0, end - performance.now()) + 120);
    render();
  }

  function landed() {
    if (!round) return;
    round.landing = 0;
    if (round.end) finish(round.end);
    else render();
  }

  /** 저장에 판 중인 것이 있으면 이어 보인다 (다시 들어왔을 때) */
  function resume() {
    const h = getSave().bj;
    if (round || !h || watching !== null) return;
    round = { bet: h.b, before: getSave().coins + h.b, reply: 0, landing: 0, end: null, see: false };
    table.clear();
    apply(handView(h));
  }

  function finish(v: RoundView) {
    const see = !!round?.see;
    round = null;
    const noisy = loud();
    const sub = v.pay > 0 && v.o !== "push" ? `+${fmt(v.pay)}` : "";
    if (v.o === "blackjack") {
      table.showStamp({ text: t().bjBlackjack, sub, color: "#ffd84a", dark: "#b8790f" });
      table.burst(40);
      if (noisy) sound.blackjack();
    } else if (v.o === "win") {
      table.showStamp({ text: t().bjWin, sub, color: "#ffffff", dark: C.apricotDark });
      table.burst(14);
      if (noisy) sound.win();
    } else if (v.o === "push") {
      table.showStamp({ text: t().bjPush, sub, color: C.sky, dark: C.skyDark });
      if (noisy) sound.push();
    } else {
      const bust = handTotal(v.p).total > 21;
      table.showStamp({ text: bust ? t().bjBust : t().bjLose, sub, color: C.cream, dark: C.woodDark });
      if (noisy) sound.lose();
    }
    if (v.pay > 0 && !see) {
      money.classList.remove("bump");
      void money.offsetWidth;
      money.classList.add("bump");
    }
    render();
  }

  /** 남의 판 모습: 같은 탁자에 새 카드만 낸다 (새 판이면 탁자를 치우고) */
  function see(v: RoundView) {
    if (mine()) return;
    if (round?.see && (round.end || v.p.length < table.count(1))) {
      // 앞 판이 끝났으면 결과를 바로 내고 새 판으로
      window.clearTimeout(round.landing);
      round.landing = 0;
      if (round.end) finish(round.end);
      round = null;
    }
    if (!round) {
      round = { bet: 0, before: 0, reply: 0, landing: 0, end: null, see: true };
      table.clear();
    }
    apply(v);
  }

  go.onclick = deal;
  hitBtn.onclick = () => { if (round && !busy()) ask({ k: "bj-hit" }); };
  standBtn.onclick = () => { if (round && !busy()) ask({ k: "bj-stand" }); };
  down.onclick = () => { betIx = Math.max(0, betIx - 1); render(); };
  up.onclick = () => { betIx = Math.min(BJ_BETS.length - 1, betIx + 1); render(); };
  helpBtn.onclick = () => showHelp(!helpOn);
  ok.onclick = () => showHelp(false);

  const texts = () => {
    goLabel.textContent = t().bjDeal;
    hitBtn.textContent = t().bjHit;
    standBtn.textContent = t().bjStand;
    down.setAttribute("aria-label", t().betDown);
    up.setAttribute("aria-label", t().betUp);
    helpTop.textContent = t().bjHelp1;
    helpCards.textContent = t().bjHelpCards;
    helpEnd.textContent = t().bjHelp2;
    ok.textContent = t().ok;
    render();
  };
  texts();

  return {
    /** 창 열기: 탁자에 앉는다 (남이 앉아 있으면 서버가 그 사람을 알려 와 구경) */
    open() {
      showHelp(false);
      send({ k: "sit", g: "bj" });
      resume();
      show();
    },
    /** 창이 닫힘: 일어난다. 날아오는 카드는 바로 놓고, 끝난 판이면 결과를 바로 낸다 (판은 서버에 남는다) */
    closed() {
      send({ k: "unsit", g: "bj" });
      table.settle();
      if (round?.landing) {
        window.clearTimeout(round.landing);
        landed();
      }
    },
    /** 서버가 판 모습을 줌 */
    got(v: RoundView) {
      if (mine()) apply(v);
    },
    /** 탁자에 앉은 남의 이름 (내가 앉았거나 비었으면 null), 그 사람 판 중인 모습 v */
    seat(name: string | null, v?: RoundView) {
      // 같은 사람을 다시 알려 옴 (내가 창을 열 때): 보이던 판 그대로
      if (name !== null && name === watching && round?.see) return render();
      watching = name;
      // 앉은 사람이 바뀜: 보이던 판을 접고 (내 판은 저장에 남는다, 끝난 남의 판은 결과까지) 새 사람의 판 중인 모습을 보인다
      if (round && (name !== null || (round.see && !round.end))) {
        window.clearTimeout(round.reply);
        window.clearTimeout(round.landing);
        round = null;
        table.clear();
      }
      if (name !== null && v) see(v);
      if (name === null && !panel.hidden) resume();
      render();
    },
    see,
    /** 서버가 안 받아 줌 (멀다 · 너무 잦다 · 돈 · 남이 앉음) */
    rejected() {
      if (!mine()) return;
      window.clearTimeout(round!.reply);
      round = null;
      table.clear();
      render();
    },
    /** 새 저장이 옴 (돈이 바뀜) */
    refresh() {
      if (!panel.hidden) resume();
      render();
    },
    refreshLang: texts,
    /** 결과가 다 보이기 전에는 받은 돈을 안 보인다 (HUD 도 이 값을): 판 중이 아니면 null */
    shownCoins: () => (mine() ? round!.before - round!.bet : null),
    /** 매 프레임 (창이 열려 있을 때만 그린다) */
    frame(now: number) {
      if (!panel.hidden) table.draw(now);
    },
    /** 광장 탁자에 올릴 내 카드 (탁자에 카드가 없으면 null) */
    look() {
      const h = table.shown();
      return h.dealer.length || h.player.length ? h : null;
    },
  };
}
