import { iconEl } from "@party/ui";
import { Coins, Eye, Minus, Plus } from "lucide";
import { C } from "./slotart";
import type { Save } from "./economy";
import { BJ_BET_WAIT, BJ_BETS, BJ_SLACK, BJ_TURN, handTotal, type SeatView } from "./blackjack";
import { cardCanvas } from "./blackjackart";
import type { BlackjackSound } from "./blackjacksound";
import { createTable } from "./blackjacktable";
import { t } from "./texts";
import type { WorldIn } from "./types";
import "./blackjack.css";

/**
 * 블랙잭 창 (시안 blackjack-preview 에서 옮김): 탁자 · 아래 줄 (판 사이: 베팅 −/+ · 시작 버튼 안에 내 돈 / 판 중: 한 장 더 · 그만).
 * 탁자는 두 자리 (villagetable.ts): 창을 열면 앉고 닫으면 일어난다. 딜러 패 하나로 같이 하고, 옆자리 사람은 오른쪽에 작게.
 * 자리가 다 차 있으면 아래 줄에 앉은 사람 이름만 두고 구경한다 (첫 자리가 크게, 둘째가 작게).
 * 서버는 탁자가 바뀔 때마다 탁자 모습(bjt)을 모두에게 보내고, 여기서 새 카드만 탁자에 낸다 (광장 탁자에도 보인다, 창이 닫혀 있으면 소리 없이).
 * 같이 걸 때·정할 때는 탁자 아래 줄어드는 막대로 보이고, 지나면 서버에 bj-tick 을 한 번 보낸다 (서버는 시계를 안 돌린다).
 * 받은 돈은 결과가 다 보인 뒤에 보인다 (그동안 내 돈은 건 돈만 뺀 값: shownCoins, HUD 도 같이). 제목 옆 ? 는 같은 창 안 규칙 화면.
 */
type BjMsg = Extract<WorldIn, { k: "bj" | "bj-hit" | "bj-stand" | "bj-tick" | "sit" | "unsit" }>;
/** 탁자 모습 (서버 bjt): 자리마다 앉은 사람 · 그 자리 판 모습 */
export type BjTable = { s: number[]; h: (SeatView | null)[] };

/** 서버 답이 이만큼 안 오면 그만 기다린다 (ms) */
const REPLY_WAIT = 5000;
/** 때가 지났다고 알렸는데 탁자가 그대로면 이만큼 뒤 다시 (ms) */
const TICK_AGAIN = 2000;

const fmt = (n: number) => n.toLocaleString();
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** panel: 창 (.sheet-body 와 제목 옆 .dig-help 가 든 것), show: 창 열기, me: 내 자리 번호, nameOf: 자리 번호 → 이름 */
export function createBlackjack(panel: HTMLElement, getSave: () => Save, show: () => void, sound: BlackjackSound, send: (m: BjMsg) => void,
  me: () => number, nameOf: (seat: number) => string) {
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
  // 같이 걸 때·정할 때 남은 시간 (줄어드는 막대, 자리는 늘 차지해 줄이 안 흔들린다)
  const time = el("div", "bj-time");
  const timeFill = el("i");
  time.append(timeFill);
  body.append(canvas, time, bar, play, watchBar, help, helpBar);

  const table = createTable(canvas, (e) => (e === "deal" ? sound.deal() : sound.flip()));
  new ResizeObserver(() => table.resize()).observe(canvas);
  let betIx = 0;
  let helpOn = false;
  /** 서버가 보낸 마지막 탁자 모습 · 받은 때 (performance.now) */
  let tbl: BjTable = { s: [-1, -1], h: [null, null] };
  let gotAt = 0;
  /** 탁자에 보이는 판: 판 이름표 · 크게 보이는 자리 · 작게 보이는 자리 (없으면 -1) · 끝난 판 결과 (카드가 다 놓이면 글자) · 다 놓일 때까지 타이머 */
  let shown: { r: number | null; big: number; side: number; end: [SeatView | null, SeatView | null] | null; landing: number } = { r: null, big: -1, side: -1, end: null, landing: 0 };
  /** 내 판: 걸기 전 내 돈 · 건 돈 (결과가 다 보일 때까지 받은 돈을 안 보인다) */
  let mine: { before: number; bet: number } | null = null;
  /** 서버 답 기다리기 (타이머) · 물을 때 내 판 모습 (남이 누른 소식은 내 답이 아니다) */
  let asking = 0;
  let askedFrom = "";
  /** 내 카드가 날아오는 중 (타이머): 그동안만 내 버튼을 잠근다 (옆자리 카드가 올 때는 누를 수 있다) */
  let hold = 0;
  /** 때가 지났다고 알린 탁자 (같은 탁자면 TICK_AGAIN 뒤에만 다시) */
  let ticked = { key: "", at: 0 };
  /** 그릴 때 시작 버튼이 막혔었나 (매 프레임 다시 그리지 않게) */
  let busyShown = false;
  /** 소리는 창이 열려 있을 때만 */
  const loud = () => !panel.hidden;

  const seated = () => tbl.s.includes(me());
  const myView = () => (seated() ? tbl.h[tbl.s.indexOf(me())] : null);
  /** 내 판이 돌고 있다 (끝난 판은 결과가 담긴 모습이 다음 소식까지 남아 있으니 뺀다) */
  const inRound = () => live(myView());
  const myKey = () => { const v = myView(); return v ? `${v.r},${v.p.length},${v.s},${v.o}` : ""; };
  /** 크게 보일 자리: 나 (앉았으면), 아니면 첫 자리부터 */
  const bigSeat = () => (seated() ? me() : tbl.s.find((s) => s >= 0) ?? -1);
  const viewOf = (seat: number) => (seat >= 0 ? tbl.h[tbl.s.indexOf(seat)] ?? null : null);
  /** 남은 ms 를 지금 기준으로 (받은 뒤 흐른 만큼 빼서) */
  const left = (v: SeatView, now = performance.now()) => v.w - (now - gotAt);
  /** 아직 안 끝난 판 */
  const live = (v: SeatView | null) => !!v && !v.o;
  const coinsNow = () => (mine ? mine.before - mine.bet : getSave().coins);
  /** 탁자에서 남의 판이 돌고 있다 (돌렸거나 같이 걸 때가 지남): 그 판이 끝날 때까지 못 건다 */
  const tableBusy = () => tbl.h.some((v) => live(v) && (v!.p.length > 0 || left(v!) <= 0));

  /** 막대가 보일 남은 시간 (ms) · 전체: 내 판이면 내 것 (다 정했으면 서버가 남이 정할 때까지를 준다, 자리를 뜬 사람까지 쳐서) → 같이 걸 때 → 남의 판 */
  function timer(): { ms: number; of: number } | null {
    const v = myView();
    if (v && live(v)) return { ms: left(v), of: v.p.length ? BJ_TURN : BJ_BET_WAIT };
    const others = tbl.h.filter(live) as SeatView[];
    const open = others.find((x) => !x.p.length);
    if (open) return { ms: left(open), of: BJ_BET_WAIT };
    if (others.length) return { ms: Math.max(...others.map((x) => left(x))), of: BJ_TURN };
    return null;
  }

  function render() {
    const b = BJ_BETS[betIx];
    const have = coinsNow();
    moneyN.textContent = fmt(have);
    betN.textContent = fmt(b);
    down.disabled = betIx === 0;
    up.disabled = betIx === BJ_BETS.length - 1;
    const v = myView();
    // 내 판 중 (끝났어도 결과가 다 보일 때까지)
    const playing = inRound() || (!!shown.end && shown.big === me());
    const seeing = !seated() && tbl.s.every((s) => s >= 0 && s !== me());
    go.disabled = have < b || !!asking || tableBusy();
    bar.hidden = helpOn || playing || seeing;
    // 둘이 앉았는데 내가 아직 안 걸었으면: 시작을 눌러야 판에 든다고 알린다
    const two = seated() && tbl.s.every((s) => s >= 0);
    table.setHint(two && !playing && !shown.end && !go.disabled ? t().bjReady : null);
    play.hidden = helpOn || !playing || seeing;
    watchBar.hidden = helpOn || !seeing;
    watchName.textContent = seeing ? nameOf(bigSeat()) : t().watch;
    hitBtn.disabled = standBtn.disabled = !!asking || !v || !v.p.length || v.s || !!hold;
    time.hidden = helpOn;
    busyShown = tableBusy();
  }

  /** 규칙 화면 켜기·끄기 */
  function showHelp(on: boolean) {
    helpOn = on;
    help.hidden = helpBar.hidden = !on;
    canvas.hidden = on;
    render();
  }

  /** 서버에 묻고 답을 기다린다 (안 오면 그만 기다린다: 돈은 서버가 이미 셈) */
  function ask(m: BjMsg) {
    window.clearTimeout(asking);
    askedFrom = myKey();
    asking = window.setTimeout(() => { asking = 0; if (!inRound()) mine = null; render(); }, REPLY_WAIT);
    send(m);
    render();
  }

  function deal() {
    const b = BJ_BETS[betIx];
    if (asking || inRound() || shown.end || getSave().coins < b || tableBusy()) return;
    mine = { before: getSave().coins, bet: b };
    sound.bet();
    ask({ k: "bj", bet: b });
  }

  /** 끝난 판의 결과 글자 · 동전 · 소리 (크게 보이는 자리 것만 소리) */
  function stamp(v: SeatView, onSide: boolean) {
    const noisy = !onSide && loud();
    const sub = !onSide && v.pay > 0 && v.o !== "push" ? `+${fmt(v.pay)}` : "";
    if (v.o === "blackjack") {
      table.showStamp({ text: t().bjBlackjack, sub, color: "#ffd84a", dark: "#b8790f" }, onSide);
      if (!onSide) table.burst(40);
      if (noisy) sound.blackjack();
    } else if (v.o === "win") {
      table.showStamp({ text: t().bjWin, sub, color: "#ffffff", dark: C.apricotDark }, onSide);
      if (!onSide) table.burst(14);
      if (noisy) sound.win();
    } else if (v.o === "push") {
      table.showStamp({ text: t().bjPush, sub, color: C.sky, dark: C.skyDark }, onSide);
      if (noisy) sound.push();
    } else {
      const bust = handTotal(v.p).total > 21;
      table.showStamp({ text: bust ? t().bjBust : t().bjLose, sub, color: C.cream, dark: C.woodDark }, onSide);
      if (noisy) sound.lose();
    }
  }

  /** 카드가 다 놓임: 끝난 판이면 결과 글자, 내 판이었으면 받은 돈을 보인다 */
  function landed() {
    window.clearTimeout(shown.landing);
    shown.landing = 0;
    const end = shown.end;
    if (end) {
      shown.end = null;
      if (end[0]) stamp(end[0], false);
      if (end[1]) stamp(end[1], true);
      if (shown.big === me() && mine) {
        mine = null;
        if (end[0] && end[0].pay > 0) {
          money.classList.remove("bump");
          void money.offsetWidth;
          money.classList.add("bump");
        }
      }
    }
    render();
  }

  /** 탁자 모습에서 새 카드만 낸다 (새 판·앉은 사람이 바뀌면 탁자를 치우고) */
  function apply() {
    const big = bigSeat();
    const side = tbl.s.find((s) => s >= 0 && s !== big) ?? -1;
    const vb = viewOf(big), vs = viewOf(side);
    const r = vb?.r ?? vs?.r ?? null;
    // 새 판이거나 크게 보이는 사람이 바뀜: 앞 판 결과를 바로 내고 치운다
    if ((r !== null && r !== shown.r) || big !== shown.big) {
      if (shown.landing) landed();
      table.clear();
      shown = { r, big, side, end: null, landing: 0 };
    } else if (side !== shown.side) {
      table.drop(2);
      // 나간 사람의 결과 글자도 안 띄운다
      if (shown.end) shown.end[1] = null;
      shown.side = side;
    }
    table.setSide(side >= 0 ? nameOf(side) : null);
    if (r === null) return render();
    // 같은 판만 (옆자리가 다른 판이면 안 보인다)
    const a = vb?.r === r ? vb : null, c = vs?.r === r ? vs : null;
    const d = (a ?? c)!.d;
    if (!d.length) return render();
    let end = performance.now();
    /** 내 카드가 다 놓일 때 (새 카드가 없으면 0) */
    let mineAt = 0;
    if (!table.count(0)) {
      // 돌리기: 나 · 옆 · 딜러 · 나 · 옆 · 딜러(엎어서)
      if (a) end = table.put(1, a.p[0]);
      if (c) end = table.put(2, c.p[0]);
      end = table.put(0, d[0]);
      if (a) end = table.put(1, a.p[1]);
      if (c) end = table.put(2, c.p[1]);
      mineAt = end = table.put(0, -1);
    }
    if (a) for (let i = table.count(1); i < a.p.length; i++) mineAt = end = table.put(1, a.p[i]);
    if (c) for (let i = table.count(2); i < c.p.length; i++) end = table.put(2, c.p[i]);
    if ((a ?? c)!.o && !shown.end) {
      // 끝: 엎은 카드를 뒤집고 딜러가 받은 카드를 하나씩 (조금씩 쉬며)
      if (table.hasHole() && d.length > 1) end = table.reveal(d[1], 0.25);
      for (let i = table.count(0); i < d.length; i++) end = table.put(0, d[i], 0.3);
      shown.end = [a?.o ? a : null, c?.o ? c : null];
    }
    if (mineAt) {
      window.clearTimeout(hold);
      hold = window.setTimeout(() => { hold = 0; render(); }, Math.max(0, mineAt - performance.now()) + 120);
    }
    window.clearTimeout(shown.landing);
    shown.landing = window.setTimeout(landed, Math.max(0, end - performance.now()) + 120);
    render();
  }

  go.onclick = deal;
  hitBtn.onclick = () => { if (!hitBtn.disabled) ask({ k: "bj-hit" }); };
  standBtn.onclick = () => { if (!standBtn.disabled) ask({ k: "bj-stand" }); };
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
    /** 창 열기: 탁자에 앉는다 (서버가 탁자 모습을 보내 온다, 자리가 차 있으면 구경) */
    open() {
      showHelp(false);
      send({ k: "sit", g: "bj" });
      show();
    },
    /** 창이 닫힘: 일어난다. 날아오는 카드는 바로 놓고, 끝난 판이면 결과를 바로 낸다 (혼자 하던 판은 서버에 남고, 같이 하던 판은 바로 그만) */
    closed() {
      send({ k: "unsit", g: "bj" });
      table.settle();
      if (shown.landing) landed();
    },
    /** 서버가 탁자 모습을 줌 */
    table(m: BjTable) {
      tbl = m;
      gotAt = performance.now();
      if (myKey() !== askedFrom) {
        window.clearTimeout(asking);
        asking = 0;
      }
      // 내 판이 이어지는 중인데 걸기 전 돈을 모르면 (다시 열었을 때): 지금 돈 + 건 돈
      const v = myView();
      if (v && inRound() && !mine) mine = { before: getSave().coins + v.b, bet: v.b };
      apply();
      // 내 판이 자리를 비운 사이 끝났으면 (창을 닫음) 가려 둔 돈을 푼다
      if (mine && !asking && !inRound() && !(shown.end && shown.big === me())) {
        mine = null;
        render();
      }
    },
    /** 서버가 잠들었다 깨서 다시 들어옴: 서버는 자리를 잊었으니 창이 열려 있으면 다시 앉는다 */
    rejoined() {
      if (!panel.hidden) send({ k: "sit", g: "bj" });
    },
    /** 서버가 안 받아 줌 (멀다 · 너무 잦다 · 돈 · 자리가 참) */
    rejected() {
      window.clearTimeout(asking);
      asking = 0;
      if (!inRound()) mine = null;
      render();
    },
    /** 새 저장이 옴 (돈이 바뀜) */
    refresh: render,
    refreshLang: texts,
    /** 결과가 다 보이기 전에는 받은 돈을 안 보인다 (HUD 도 이 값을): 내 판 중이 아니면 null */
    shownCoins: () => (mine ? mine.before - mine.bet : null),
    /** 매 프레임 (창이 열려 있을 때만): 그리기 · 남은 시간 막대 · 때가 지나면 서버에 알림 */
    frame(now: number) {
      if (panel.hidden) return;
      table.draw(now);
      const tm = timer();
      timeFill.style.transform = `scaleX(${tm ? Math.max(0, Math.min(1, tm.ms / tm.of)) : 0})`;
      time.classList.toggle("low", !!tm && tm.ms < 3000);
      if (tm && tm.ms < -BJ_SLACK) {
        const key = JSON.stringify(tbl);
        if (key !== ticked.key || now - ticked.at > TICK_AGAIN) {
          ticked = { key, at: now };
          send({ k: "bj-tick" });
        }
      }
      // 같이 걸 때가 지나 시작 버튼이 막히는 때만 다시 그린다
      if (tableBusy() !== busyShown) render();
    },
    /** 광장 탁자에 올릴 카드 (탁자에 카드가 없으면 null) */
    look() {
      const h = table.shown();
      return h.dealer.length || h.player.length || h.side.length ? h : null;
    },
  };
}
