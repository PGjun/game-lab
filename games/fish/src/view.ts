import { Backpack, BookOpen, Coins, Smile, Sun, Worm, X } from "lucide";
import { mountIcons } from "@party/ui";
import "./style.css";

/** 창 하나 (가방·상점·옷가게·도감 같은 모양) */
const sheet = (cls: string, title: string, body: string) => `
  <section class="overlay under sheet-wrap ${cls}" hidden>
    <div class="panel sheet">
      <button class="icon-btn panel-close" data-t-label="shut"><i data-icon="x"></i></button>
      <h2 class="panel-title">${title}</h2>
      ${body}
    </div>
  </section>`;

/** 게임 화면 DOM: 캔버스, 위 시계·돈·미끼, 오른쪽 아래 감정·도감·가방·행동 버튼, 알림 카드, 창들 */
export function buildView(root: HTMLElement) {
  root.classList.add("g-fish");
  root.innerHTML = `
    <canvas class="stage"></canvas>
    <div class="hud">
      <div class="pill clock"><span class="clock-icon"><i data-icon="sun"></i></span><span class="clock-text"></span></div>
      <div class="hud-right">
        <div class="pill coins"><i data-icon="coins"></i><span class="coins-num">0</span></div>
        <div class="pill bait" hidden><i data-icon="worm"></i><span class="bait-num">0</span></div>
      </div>
    </div>
    <div class="toasts"></div>
    <div class="side">
      <div class="emote-pop" hidden></div>
      <button class="icon-btn emote-btn" data-t-label="emote"><i data-icon="smile"></i></button>
      <button class="icon-btn dex-btn" data-t-label="dex"><i data-icon="book-open"></i></button>
      <button class="icon-btn bag-btn" data-t-label="bag"><i data-icon="backpack"></i><span class="bag-count"></span></button>
      <button class="act"><span class="act-icon"></span><span class="act-label"></span></button>
    </div>
    ${sheet("bag-panel", `<span data-t="bag"></span> <small class="bag-title-count"></small>`, `
      <div class="slots bag-grid"></div>
      <div class="detail bag-detail" hidden></div>`)}
    ${sheet("shop-panel", `<span data-t="shop"></span>`, `
      <div class="shop-top">
        <div class="seg shop-tabs"><button class="on" data-tab="sell" data-t="sell"></button><button data-tab="buy" data-t="buy"></button></div>
        <div class="pill coins small"><i data-icon="coins"></i><span class="shop-coins"></span></div>
      </div>
      <div class="shop-sell">
        <div class="slots sell-grid"></div>
        <div class="sell-bar">
          <button class="btn ghost small sell-all" data-t="all"></button>
          <span class="sell-sum"></span>
          <button class="btn mint small sell-go" data-t="sell"></button>
        </div>
      </div>
      <div class="shop-buy" hidden></div>`)}
    ${sheet("costume-panel", `<span data-t="costume"></span>`, `
      <div class="shop-top">
        <div class="seg costume-tabs"><button class="on" data-tab="hair" data-t="hairs"></button><button data-tab="outfit" data-t="outfits"></button><button data-tab="hat" data-t="hats"></button><button data-tab="color" data-t="colors"></button></div>
        <div class="pill coins small"><i data-icon="coins"></i><span class="costume-coins"></span></div>
      </div>
      <div class="shop-buy costume-list"></div>`)}
    ${sheet("dex-panel", `<span data-t="dex"></span> <small class="dex-count"></small>`, `
      <div class="seg dex-tabs"><button class="on" data-tab="fish" data-t="fishes"></button><button data-tab="bug" data-t="bugs"></button></div>
      <div class="dex-grid"></div>`)}`;
  mountIcons(root, { Backpack, BookOpen, Coins, Smile, Sun, Worm, X });
  const q = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  return {
    root,
    canvas: q<HTMLCanvasElement>(".stage"),
    clockIcon: q(".clock-icon"),
    clockText: q(".clock-text"),
    coins: q(".coins-num"),
    coinsPill: q(".hud .coins"),
    bait: q(".hud .bait"),
    baitNum: q(".bait-num"),
    toasts: q(".toasts"),
    emoteBtn: q<HTMLButtonElement>(".emote-btn"),
    emotePop: q(".emote-pop"),
    dexBtn: q<HTMLButtonElement>(".dex-btn"),
    bagBtn: q<HTMLButtonElement>(".bag-btn"),
    bagCount: q(".bag-count"),
    act: q<HTMLButtonElement>(".act"),
    actIcon: q(".act-icon"),
    actLabel: q(".act-label"),
    bagPanel: q(".bag-panel"),
    bagTitleCount: q(".bag-title-count"),
    bagGrid: q(".bag-grid"),
    bagDetail: q(".bag-detail"),
    shopPanel: q(".shop-panel"),
    shopTabs: q(".shop-tabs"),
    shopCoins: q(".shop-coins"),
    shopSell: q(".shop-sell"),
    sellGrid: q(".sell-grid"),
    sellAll: q<HTMLButtonElement>(".sell-all"),
    sellSum: q(".sell-sum"),
    sellGo: q<HTMLButtonElement>(".sell-go"),
    shopBuy: q(".shop-panel .shop-buy"),
    costumePanel: q(".costume-panel"),
    costumeTabs: q(".costume-tabs"),
    costumeCoins: q(".costume-coins"),
    costumeList: q(".costume-list"),
    dexPanel: q(".dex-panel"),
    dexCount: q(".dex-count"),
    dexTabs: q(".dex-tabs"),
    dexGrid: q(".dex-grid"),
  };
}

export type FishView = ReturnType<typeof buildView>;
