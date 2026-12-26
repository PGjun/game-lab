import { iconEl } from "@party/ui";
import { Check, Coins, Ticket } from "lucide";
import type { Goods, Save } from "./economy";
import { costOf, odds, ownsPrize, THEMES, TICKET_PRICE, TICKETS_MAX, type Prize } from "./gacha";
import { createScene } from "./gachascene";
import type { GachaSound } from "./gachasound";
import { GRADES, gradeName, prizeIcon, prizeName, themeTitle } from "./prizeart";
import type { StageLook } from "./stagekid";
import { t } from "./texts";
import type { WorldIn } from "./types";
import "./gacha.css";

/**
 * 뽑기 창 (시안 gacha-draw 에서 옮김): 냥을 뽑기권으로 바꿔 뽑는다. 뒤로 갈수록 한 번에 드는 뽑기권이 는다 (gacha.ts COSTS).
 * 무엇이 나올지와 돈·뽑기권은 서버가 셈한다 (village.ts gacha): 누르면 묻고, 답이 오면 그것이 나오는 장면을 돌린다.
 * 테마와 뽑기권 종류는 연 기계가 정한다 (기계마다 하나, isle/sites.ts GACHAS). 열리기 전에는 상품 칸에 나온 것을 표시하지 않는다. 제목 옆 ? 와 상품 칸은 같은 창 안 확률 화면.
 */

/** 서버 답이 이만큼 안 오면 다시 누를 수 있게 (ms) */
const REPLY_WAIT = 5000;

const fmt = (n: number) => n.toLocaleString();
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const button = (cls: string, text: string, click: () => void) => {
  const b = el("button", cls, text);
  b.type = "button";
  b.onclick = click;
  return b;
};
/** 두 줄 버튼: 이름 · 드는 것 (n 이 0 이면 이름만) */
function priced(cls: string, name: string, icon: Element, n: number, click: () => void) {
  const b = button(cls, "", click);
  b.append(el("span", "", name));
  if (n) {
    const price = el("span", "gacha-cost");
    price.append(icon, el("span", "", fmt(n)));
    b.append(price);
  }
  return b;
}

/** panel: 창 (.gacha-name · .dig-help · .sheet-body 가 든 것), show: 창 열기, wear: 뽑은 것 걸치기 */
export function createGacha(
  panel: HTMLElement, save: Save, show: () => void, sound: GachaSound, myLook: () => StageLook,
  on: { send(m: WorldIn): void; buy(g: Goods): void; wear(p: Prize): void },
) {
  /** 지금 연 기계의 테마 (gacha.ts THEMES) 와 그 상품 */
  let theme = 0;
  let { prizes, ticket } = THEMES[theme];
  const title = panel.querySelector<HTMLElement>(".gacha-name")!;
  const helpBtn = panel.querySelector<HTMLButtonElement>(".dig-help")!;
  const stage = el("div", "gacha-stage");
  const canvas = el("canvas", "gacha-canvas");
  const found = el("div", "gacha-title");
  /** 내 돈 · 뽑기권 */
  const purse = el("div", "gacha-purse");
  stage.append(canvas, found, purse);
  const strip = el("div", "gacha-strip");
  const bar = el("div", "sheet-fixed sell-bar");
  const help = el("div", "panel-content shop-buy gacha-odds");
  const helpBar = el("footer", "sheet-fixed sell-bar det-guide-bar");
  panel.querySelector<HTMLElement>(".sheet-body")!.append(stage, strip, bar, help, helpBar);

  /** 서버에 물어본 때 (0 = 안 기다림) */
  let asked = 0;
  /** 장면에서 나오는 중인 상품 · 열린 상품 (-1 없음) */
  let coming = -1;
  let opened = -1;
  let before = 0;
  const scene = createScene(canvas, sound, () => theme, (prize) => {
    coming = -1;
    opened = prize;
    render();
  });
  const busy = () => scene.busy || asked > 0;
  /** 이 기계에서만 쓰는 뽑기권인가 */
  const event = () => ticket !== "tickets";
  /** 가진 상품 번호 (아직 안 열린 것은 뺀다) */
  const gotNow = () => new Set(prizes.flatMap((p, i) => (i !== coming && ownsPrize(save, p) ? [i] : [])));

  function showHelp(open: boolean) {
    help.hidden = helpBar.hidden = !open;
    for (const e of [stage, strip, bar]) e.hidden = open;
    render();
  }
  helpBtn.onclick = () => { if (!busy()) showHelp(help.hidden); };

  /** 상품마다 지금 확률 */
  function renderOdds(got: ReadonlySet<number>) {
    const now = odds(prizes, (p) => got.has(prizes.indexOf(p)));
    help.replaceChildren(el("p", "gacha-rule", event() ? `${t().gachaRule} ${t().gachaEvent}` : t().gachaRule), ...prizes.map((p, i) => {
      const row = el("div", "buy-row");
      const ic = el("span", "buy-icon");
      ic.append(prizeIcon(p, 46));
      const text = el("span", "buy-text");
      const grade = el("small", "", gradeName(p.grade));
      grade.style.color = GRADES[p.grade].dark;
      text.append(el("b", "", prizeName(p)), grade);
      row.append(ic, text, el("span", "gacha-pct", got.has(i) ? t().have : `${(now[i] * 100).toFixed(1)}%`));
      return row;
    }));
    helpBar.replaceChildren(button("btn mint small", t().ok, () => showHelp(false)));
  }

  function render() {
    title.textContent = themeTitle(theme);
    const got = gotNow();
    if (!help.hidden) return renderOdds(got);
    strip.replaceChildren(...prizes.map((p, i) => {
      const cell = button(got.has(i) && i !== opened ? "gacha-cell got" : "gacha-cell", "", () => { if (!busy()) showHelp(true); });
      cell.setAttribute("aria-label", prizeName(p));
      cell.style.setProperty("--c", GRADES[p.grade].main);
      cell.append(prizeIcon(p, 34));
      if (got.has(i)) cell.append(iconEl(Check));
      return cell;
    }));
    purse.hidden = scene.busy;
    const p = prizes[opened];
    found.hidden = !p;
    if (p) {
      const grade = el("span", "gacha-grade", gradeName(p.grade));
      grade.style.background = GRADES[p.grade].dark;
      found.replaceChildren(grade, el("b", "", prizeName(p)));
      bar.replaceChildren(button("btn ghost gacha-half", t().ok, finish), button("btn mint gacha-half", t().dress, () => {
        on.wear(p);
        finish();
      }));
      return;
    }
    const money = el("span", "pill small coins");
    money.append(iconEl(Coins), el("span", "", fmt(save.coins)));
    const have = el("span", `pill small gacha-tickets${event() ? " event" : ""}`);
    have.append(iconEl(Ticket), el("span", "", fmt(save[ticket])));
    purse.replaceChildren(money, have);
    // 나오는 중에는 이번 것을 뺀 수라 값이 그대로 보인다
    const cost = costOf(got.size);
    const change = priced("btn ghost gacha-half", event() ? t().ticketEvent : t().ticket, iconEl(Coins), TICKET_PRICE[ticket], () => {
      change.disabled = true;
      on.buy({ kind: "ticket", ticket });
    });
    change.disabled = !cost || busy() || save.coins < TICKET_PRICE[ticket] || save[ticket] >= TICKETS_MAX;
    const go = priced("btn mint gacha-half", cost ? t().gacha : t().gachaAll, iconEl(Ticket), cost, () => {
      asked = performance.now();
      on.send({ k: "gacha", theme });
      render();
    });
    go.disabled = !cost || busy() || save[ticket] < cost;
    bar.replaceChildren(change, go);
  }
  /** 결과를 닫고 기계로 */
  function finish() {
    opened = -1;
    scene.done();
    render();
  }
  canvas.onclick = () => scene.skip(performance.now() / 1000);

  return {
    open(at: number) {
      if (!THEMES[at]) return;
      theme = at;
      ({ prizes, ticket } = THEMES[at]);
      show();
      showHelp(false);
    },
    /** 창이 닫힘: 나오는 중이던 것은 이미 내 것이라 장면만 멈춘다 */
    closed() {
      asked = 0;
      coming = opened = -1;
      scene.done();
    },
    refresh: () => !panel.hidden && render(),
    /** 서버가 정한 것 (저장보다 먼저 온다). 창을 닫았으면 장면 없이 가진 것에만 */
    got(from: number, prize: number) {
      asked = 0;
      if (panel.hidden || from !== theme) return;
      coming = prize;
      scene.start(prize, performance.now() / 1000);
      render();
    },
    rejected() {
      asked = 0;
      if (!panel.hidden) render();
    },
    frame(ms: number) {
      if (panel.hidden || stage.hidden) return;
      if (asked && ms - asked > REPLY_WAIT) this.rejected();
      const dt = Math.min(0.05, (ms - before) / 1000);
      before = ms;
      scene.frame(ms / 1000, dt, myLook(), gotNow());
    },
  };
}
