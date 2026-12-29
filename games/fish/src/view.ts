import { Backpack, Bone, BookOpen, ChevronDown, ChevronLeft, ChevronRight, CircleQuestionMark, Coins, Fish, Hand, HandHeart, Mail, Menu, MessageCircle, Minus, PackageOpen, PawPrint, Plus, ShipWheel, Shirt, Shuffle, Smile, Sun, Trophy, User, Worm, X } from "lucide";
import { iconEl, mountIcons } from "@party/ui";
import { MAP_ICON } from "./mapart";
import "./style.css";

/** 창 하나 (가방·상점·옷가게·도감 같은 모양). fixed: 내용이 바뀌는 창은 크기 고정 (공용 .fixed) */
const sheet = (cls: string, title: string, body: string, fixed = true) => `
  <section class="overlay under panel-overlay ${cls}" hidden>
    <div class="panel panel-window sheet${fixed ? " fixed" : ""}" role="dialog" aria-labelledby="fish-${cls}-title">
      <header class="panel-header">
        <h2 class="panel-title" id="fish-${cls}-title">${title}</h2>
        <button class="icon-btn panel-close" data-t-label="shut"><i data-icon="x"></i></button>
      </header>
      <div class="sheet-body">${body}</div>
    </div>
  </section>`;

/**
 * 게임 화면 DOM: 캔버스, 위 시계·지도·돈·미끼, 오른쪽 아래 말풍선·감정(접기)·가방·행동 버튼, 배에 타면 아래 가운데 배 버튼 (순서: 배 · 뿅망치 · 파티 · 펫, 같은 것끼리 붙고 나가기·그만이 왼쪽, 쓰다듬기가 맨 오른쪽), 알림 카드, 창들.
 * menu: 오른쪽 위 메뉴의 게임 자리 (내 정보 · 옷장 · 도감 · 업적 · 우편)
 */
export function buildView(root: HTMLElement, menu: HTMLElement) {
  root.classList.add("g-fish");
  root.innerHTML = `
    <canvas class="stage"></canvas>
    <div class="loading" role="status">
      <div class="loading-float" aria-hidden="true"><span></span></div>
      <p data-t="loading"></p>
    </div>
    <div class="hud">
      <button class="pill clock" data-t-label="clock" aria-expanded="false"><span class="clock-icon"><i data-icon="sun"></i></span><span class="clock-text" hidden></span></button>
      <button class="pill map-btn" data-t-label="map">${MAP_ICON}</button>
      <div class="hud-right">
        <div class="pill coins"><i data-icon="coins"></i><span class="coins-num">0</span></div>
        <div class="pill bait" hidden><i data-icon="worm"></i><span class="bait-num">0</span></div>
      </div>
      <div class="hud-notices">
        <div class="brag-notices" aria-live="polite"></div>
        <div class="discovery-notices" role="status" aria-atomic="true"></div>
      </div>
    </div>
    <div class="side">
      <div class="quick-tools" id="fish-quick-tools">
        <div class="quick-tool">
          <button class="icon-btn speech-btn" data-t-label="speech" aria-expanded="false" aria-controls="fish-speech"><i data-icon="message-circle"></i></button>
        </div>
        <div class="quick-tool">
          <div class="emote-pop" hidden></div>
          <button class="icon-btn emote-btn" data-t-label="emote"><i data-icon="smile"></i></button>
        </div>
      </div>
      <button class="icon-btn quick-toggle" data-t-label="quickHide" aria-expanded="true" aria-controls="fish-quick-tools"><i data-icon="chevron-down"></i><i data-icon="chevron-down"></i></button>
      <button class="icon-btn bag-btn" data-t-label="bag"><i data-icon="backpack"></i><span class="bag-count"></span></button>
      <div class="act-controls">
        <button class="act"><span class="act-icon"></span><span class="act-label"></span></button>
        <button type="button" class="icon-btn edit-btn"></button>
      </div>
    </div>
    <div class="boat-bar place-bar" hidden>
      <button class="btn small ghost place-cancel"><i data-icon="x"></i><span data-t="cancel"></span></button>
    </div>
    <div class="boat-bar" hidden>
      <button class="btn small ghost boat-off" data-t="getOff"></button>
      <button class="btn small ghost boat-life" data-t="lifeboat" hidden></button>
      <button class="btn small ghost boat-recall" data-t="recallBoat" hidden></button>
      <button class="btn small sky boat-board" data-t="act_board" hidden></button>
      <button class="btn small boat-helm"><i data-icon="ship-wheel"></i><span data-t="helmOn"></span></button>
      <button class="btn small sky boat-cabin" data-t="cabin" hidden></button>
      <button class="btn small mint crate-open" hidden><i data-icon="package-open"></i><span data-t="act_crate"></span></button>
      <button class="btn small boat-launch" data-t="launchBoat" hidden></button>
      <button class="btn small sit-btn" data-t="sit" hidden></button>
      <button class="btn small cocoa-btn" data-t="drink" hidden></button>
      <button class="btn small snow-btn" data-t="act_pick" hidden></button>
      <button class="btn small bar-icon bonk-btn" data-t-label="bonk" hidden></button>
      <button class="btn small pink party-btn" data-t="act_party" hidden></button>
      <button class="btn small bar-icon pet-feed" data-t-label="petFeed" hidden><i data-icon="bone" class="pet-feed-dog"></i><i data-icon="fish" class="pet-feed-cat"></i></button>
      <button class="btn small bar-icon pet-wait" data-t-label="petWait" hidden><i data-icon="hand"></i></button>
      <button class="btn small bar-icon pet-free" data-t-label="petFree" hidden><i data-icon="shuffle"></i></button>
      <button class="btn small bar-icon pet-call" data-t-label="petCall" hidden><i data-icon="paw-print"></i></button>
      <button class="btn small pink bar-icon pet-pat" data-t-label="act_pat" hidden><i data-icon="hand-heart"></i></button>
    </div>
    ${sheet("bag-panel", `<span data-t="bag"></span> <small class="bag-title-count"></small>`, `
      <div class="sheet-fixed seg bag-tabs"></div>
      <div class="panel-content"><div class="slots bag-grid"></div></div>
      <footer class="sheet-fixed bag-detail"></footer>`)}
    ${sheet("shop-panel", `<span data-t="shop"></span>`, `
      <div class="sheet-fixed shop-top">
        <div class="seg shop-tabs"><button class="on" data-tab="sell" data-t="sell"></button><button data-tab="buy" data-t="buy"></button></div>
        <div class="pill coins small"><i data-icon="coins"></i><span class="shop-coins"></span></div>
      </div>
      <div class="shop-sell">
        <div class="panel-content">
          <div class="slots sell-grid"></div>
        </div>
        <footer class="sheet-fixed sell-bar">
          <button class="btn ghost small sell-all" data-t="all"></button>
          <button class="btn mint small sell-go"></button>
        </footer>
      </div>
      <div class="panel-content shop-buy" hidden></div>`)}
    ${sheet("supply-panel", `<span data-t="supply"></span>`, `
      <div class="sheet-fixed shop-top">
        <div class="seg supply-tabs">
          <button type="button" class="on" aria-pressed="true" data-tab="buy" data-t="buy"></button>
          <button type="button" aria-pressed="false" data-tab="sell" data-t="sell"></button>
        </div>
        <div class="pill coins small"><i data-icon="coins"></i><span class="supply-coins"></span></div>
      </div>
      <div class="panel-content shop-buy supply-list"></div>
      <div class="shop-sell supply-sell" hidden>
        <div class="panel-content"><div class="slots supply-sell-grid"></div></div>
        <footer class="sheet-fixed sell-bar">
          <button type="button" class="btn ghost small supply-sell-all" data-t="all"></button>
          <button type="button" class="btn mint small supply-sell-go"></button>
        </footer>
      </div>
      <div class="sheet-fixed supply-status" role="status"></div>`)}
    ${sheet("costume-panel", `<span data-t="costume"></span><button type="button" class="dig-help" data-t-label="costumeHelp"><i data-icon="circle-question-mark"></i></button>`, `
      <div class="sheet-fixed shop-top">
        <div class="seg costume-tabs"><button class="on" data-tab="outfit" data-t="outfits"></button><button data-tab="hat" data-t="hats"></button><button data-tab="hair" data-t="hairs"></button><button data-tab="eye" data-t="eyes"></button><button data-tab="blush" data-t="blushes"></button><button data-tab="shape" data-t="shapes"></button><button data-tab="color" data-t="colors"></button></div>
        <div class="pill coins small"><i data-icon="coins"></i><span class="costume-coins"></span></div>
      </div>
      <div class="panel-content shop-buy costume-list"></div>
      <div class="panel-content costume-help" hidden>
        <p data-t="costumeHelp1"></p>
        <div class="costume-help-way"><span class="icon-btn"><i data-icon="menu"></i></span><i data-icon="chevron-right"></i><span class="menu-item"><i data-icon="shirt"></i><span data-t="wardrobe"></span></span></div>
        <p data-t="costumeHelp2"></p>
      </div>
      <footer class="sheet-fixed sell-bar det-guide-bar costume-help-bar" hidden><button type="button" class="btn mint small" data-t="ok"></button></footer>`)}
    ${sheet("boatshop-panel", `<span data-t="boatShop"></span>`, `
      <div class="sheet-fixed shop-top">
        <div class="seg boatshop-tabs">
          <button type="button" class="on" aria-pressed="true" data-tab="boat" data-t="tabBoat"></button>
          <button type="button" aria-pressed="false" data-tab="furn" data-t="tabInner"></button>
          <button type="button" aria-pressed="false" data-tab="sell" data-t="sell"></button>
        </div>
        <div class="pill coins small"><i data-icon="coins"></i><span class="boatshop-coins"></span></div>
      </div>
      <div class="panel-content shop-buy boatshop-list"></div>
      <div class="shop-sell boatshop-sell" hidden>
        <div class="panel-content"><div class="slots boatshop-sell-grid"></div></div>
        <footer class="sheet-fixed sell-bar">
          <button type="button" class="btn ghost small boatshop-sell-all" data-t="all"></button>
          <button type="button" class="btn mint small boatshop-sell-go"></button>
        </footer>
      </div>`)}
    ${sheet("dress-panel", `<span class="dress-title"></span>`, `
      <div class="sheet-fixed boat-view"><canvas class="boat-canvas"></canvas></div>
      <div class="sheet-fixed dress-nav"><div class="seg dress-tabs"></div><div class="dress-subs"></div></div>
      <div class="panel-content dress-content"></div>
      <div class="sheet-fixed sell-bar dress-bar">
        <button class="btn ghost small dress-undo" data-t="dressUndo"></button>
        <span class="dress-sum"></span>
        <button class="btn mint small dress-apply" data-t="dressApply"></button>
      </div>`, false)}
    ${sheet("tank-panel", `<span class="tank-title"></span>`, `
      <div class="sheet-fixed shop-top tank-tabs"><div class="seg"></div></div>
      <div class="panel-content stash-box"><div class="slots tank-grid"></div></div>
      <h3 class="sheet-fixed stash-head tank-bag-head"></h3>
      <div class="panel-content stash-box"><div class="slots tank-bag"></div></div>
      <footer class="sheet-fixed bag-detail tank-detail"></footer>`, false)}
    ${sheet("petshop-panel", `<span data-t="act_petshop"></span>`, `
      <div class="sheet-fixed shop-top end">
        <div class="pill coins small"><i data-icon="coins"></i><span class="petshop-coins"></span></div>
      </div>
      <div class="panel-content shop-buy petshop-list"></div>`, false)}
    ${sheet("collector-panel", `<span data-t="collector"></span>`, `
      <div class="sheet-fixed shop-top end">
        <div class="pill coins small"><i data-icon="coins"></i><span class="collector-coins"></span></div>
      </div>
      <div class="panel-content shop-buy collector-list"></div>
      <div class="sheet-fixed collector-status" role="status"></div>
      <footer class="sheet-fixed collector-actions"></footer>`)}
    ${sheet("digshop-panel", `<span data-t="digShop"></span><button type="button" class="dig-help" data-t-label="detHelp"><i data-icon="circle-question-mark"></i></button>`, `
      <div class="sheet-fixed shop-top">
        <div class="seg digshop-tabs">
          <button type="button" class="on" aria-pressed="true" data-tab="appraise" data-t="appraise"></button>
          <button type="button" aria-pressed="false" data-tab="sell" data-t="sell"></button>
          <button type="button" aria-pressed="false" data-tab="buy" data-t="buy"></button>
        </div>
        <div class="pill coins small"><i data-icon="coins"></i><span class="digshop-coins"></span></div>
      </div>
      <div class="shop-sell dig-appraise">
        <div class="sheet-fixed dig-stage">
          <canvas></canvas>
          <b class="dig-result-name"></b>
          <div class="tags dig-result-tags"></div>
        </div>
        <div class="panel-content"><div class="slots dig-relics"></div></div>
        <footer class="sheet-fixed sell-bar">
          <button type="button" class="btn ghost small dig-sell-one"></button>
          <button type="button" class="btn mint small dig-go" data-t="appraise"></button>
        </footer>
      </div>
      <div class="shop-sell dig-sell" hidden>
        <div class="panel-content"><div class="slots dig-sell-grid"></div></div>
        <footer class="sheet-fixed sell-bar">
          <button type="button" class="btn ghost small dig-sell-all" data-t="all"></button>
          <button type="button" class="btn mint small dig-sell-go"></button>
        </footer>
      </div>
      <div class="panel-content shop-buy dig-buy" hidden></div>`)}
    ${sheet("detguide-panel", `<span data-t="detector"></span>`, `
      <ol class="panel-content det-steps">
        <li data-t="detStep1"></li><li data-t="detStep2"></li><li data-t="detStep3"></li><li data-t="detStep4"></li><li data-t="detStep5"></li>
      </ol>
      <footer class="sheet-fixed sell-bar det-guide-bar"><button type="button" class="btn mint small det-ok" data-t="ok"></button></footer>`, false)}
    ${sheet("stash-panel", `<span data-t="stash"></span> <small class="stash-count"></small> <span class="pill coins small stash-coins"><i data-icon="coins"></i><span class="stash-coins-num"></span></span>`, `
      <div class="panel-content stash-box"><div class="slots stash-grid"></div></div>
      <h3 class="sheet-fixed stash-head"><span data-t="bag"></span> <small class="stash-bag-count"></small></h3>
      <div class="panel-content stash-box"><div class="slots stash-bag"></div></div>
      <footer class="sheet-fixed bag-detail stash-detail" hidden></footer>`, false)}
    ${sheet("crate-panel", `<span data-t="crate"></span>`, `
      <div class="panel-content stash-box"><div class="slots crate-grid"></div></div>
      <h3 class="sheet-fixed stash-head"><span data-t="bag"></span> <small class="crate-bag-count"></small></h3>
      <div class="panel-content stash-box"><div class="slots crate-bag"></div></div>`, false)}
    ${sheet("dex-panel", `<span data-t="dex"></span> <small class="dex-count"></small>`, `
      <div class="sheet-fixed seg dex-tabs"><button class="on" data-tab="fish" data-t="fishes"></button><button data-tab="bug" data-t="bugs"></button><button data-tab="find" data-t="finds"></button></div>
      <div class="panel-content"><div class="dex-grid"></div></div>`)}
    ${sheet("me-panel", `<span class="me-head" data-t="me"></span><span class="me-head" data-t="titles" hidden></span>`, `<div class="panel-content me-box"></div>`, false)}
    ${sheet("ward-panel", `<span data-t="wardrobe"></span>`, `
      <div class="ward-stage"><canvas></canvas><div class="ward-picked"></div></div>
      <div class="sheet-fixed shop-top">
        <div class="seg ward-tabs"><button class="on" data-tab="outfit" data-t="outfits"></button><button data-tab="hat" data-t="hats"></button><button data-tab="hair" data-t="hairs"></button><button data-tab="eye" data-t="eyes"></button><button data-tab="blush" data-t="blushes"></button><button data-tab="shape" data-t="shapes"></button><button data-tab="color" data-t="colors"></button><button data-tab="rodSkin" data-t="rods"></button><button data-tab="fx" data-t="fxs"></button></div>
      </div>
      <div class="panel-content"><div class="slots ward-grid"></div></div>`)}
    ${sheet("feat-panel", `<span data-t="feats"></span>`, `<div class="panel-content feat-list"></div>`)}
    ${sheet("mail-panel", `<span class="mail-title"></span>`, `
      <div class="panel-content mail-box"></div>
      <div class="sheet-fixed mail-gifts" hidden></div>
      <footer class="sheet-fixed sell-bar mail-bar"><span class="mail-note" role="status"></span><button type="button" class="btn mint small mail-get"></button></footer>`)}
    ${sheet("slot-panel", `<span data-t="slot"></span><button type="button" class="dig-help" data-t-label="slotRules"><i data-icon="circle-question-mark"></i></button>`, "", false)}
    ${sheet("gacha-panel", `<span class="gacha-name"></span><button type="button" class="dig-help" data-t-label="gachaOdds"><i data-icon="circle-question-mark"></i></button>`, "", false)}
    ${sheet("bj-panel", `<span data-t="bj"></span><button type="button" class="dig-help" data-t-label="bjRules"><i data-icon="circle-question-mark"></i></button>`, "", false)}
    <section class="overlay under panel-overlay map-panel" hidden>
      <div class="panel panel-window" role="dialog" data-t-label="map">
        <button class="icon-btn panel-close" data-t-label="shut"><i data-icon="x"></i></button>
        <div class="map-box">
          <canvas></canvas>
          <div class="map-pins"></div>
          <div class="map-zoom"><button data-t-label="mapOut"><i data-icon="minus"></i></button><button data-t-label="mapIn"><i data-icon="plus"></i></button></div>
        </div>
      </div>
    </section>`;
  mountIcons(root, { Backpack, Bone, ChevronDown, ChevronRight, CircleQuestionMark, Coins, Fish, Hand, HandHeart, Menu, MessageCircle, Minus, PackageOpen, PawPrint, Plus, ShipWheel, Shirt, Shuffle, Smile, Sun, Worm, X });
  const meBtn = document.createElement("button");
  meBtn.className = "menu-item";
  meBtn.innerHTML = `<i data-icon="user"></i><span data-t="me"></span>`;
  const wardBtn = document.createElement("button");
  wardBtn.className = "menu-item";
  wardBtn.innerHTML = `<i data-icon="shirt"></i><span data-t="wardrobe"></span>`;
  const dexBtn = document.createElement("button");
  dexBtn.className = "menu-item";
  dexBtn.innerHTML = `<i data-icon="book-open"></i><span data-t="dex"></span>`;
  const featBtn = document.createElement("button");
  featBtn.className = "menu-item";
  featBtn.innerHTML = `<i data-icon="trophy"></i><span data-t="feats"></span>`;
  const mailBtn = document.createElement("button");
  mailBtn.className = "menu-item";
  mailBtn.innerHTML = `<i data-icon="mail"></i><span data-t="mail"></span>`;
  menu.append(meBtn, wardBtn, dexBtn, featBtn, mailBtn);
  mountIcons(menu, { BookOpen, Mail, Shirt, Trophy, User });
  // 안쪽 화면에서 돌아오기 (설정 창 소리 화면과 같은 머리 ‹): 내 정보의 칭호 고르기 → 카드, 우편의 편지 → 목록
  const backBtn = (panel: string) => {
    const b = document.createElement("button");
    b.className = "icon-btn panel-back";
    b.hidden = true;
    b.append(iconEl(ChevronLeft));
    root.querySelector(`${panel} .panel-header`)!.prepend(b);
    return b;
  };
  const meBack = backBtn(".me-panel");
  const mailBack = backBtn(".mail-panel");
  const q = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  return {
    root,
    canvas: q<HTMLCanvasElement>(".stage"),
    loading: q(".loading"),
    editBtn: q<HTMLButtonElement>(".edit-btn"),
    supplyPanel: q(".supply-panel"),
    supplyList: q(".supply-list"),
    supplyTabs: q(".supply-tabs"),
    supplySell: q(".supply-sell"),
    supplySellGrid: q(".supply-sell-grid"),
    supplySellAll: q<HTMLButtonElement>(".supply-sell-all"),
    supplySellGo: q<HTMLButtonElement>(".supply-sell-go"),
    supplyCoins: q(".supply-coins"),
    supplyStatus: q(".supply-status"),
    clock: q<HTMLButtonElement>(".hud .clock"),
    clockIcon: q(".clock-icon"),
    clockText: q(".clock-text"),
    mapBtn: q<HTMLButtonElement>(".map-btn"),
    coins: q(".coins-num"),
    coinsPill: q(".hud .coins"),
    bait: q(".hud .bait"),
    baitNum: q(".bait-num"),
    discoveries: q(".discovery-notices"),
    brags: q(".brag-notices"),
    emoteBtn: q<HTMLButtonElement>(".emote-btn"),
    emotePop: q(".emote-pop"),
    speechBtn: q<HTMLButtonElement>(".speech-btn"),
    quickTools: q(".quick-tools"),
    quickToggle: q<HTMLButtonElement>(".quick-toggle"),
    meBtn,
    dexBtn,
    featBtn,
    mailBtn,
    meBack,
    mailBack,
    bagBtn: q<HTMLButtonElement>(".bag-btn"),
    bagCount: q(".bag-count"),
    act: q<HTMLButtonElement>(".act"),
    actIcon: q(".act-icon"),
    actLabel: q(".act-label"),
    boatBar: q(".boat-bar:not(.place-bar)"),
    bonkBtn: q<HTMLButtonElement>(".bonk-btn"),
    sitBtn: q<HTMLButtonElement>(".sit-btn"),
    cocoaBtn: q<HTMLButtonElement>(".cocoa-btn"),
    snowBtn: q<HTMLButtonElement>(".snow-btn"),
    partyBtn: q<HTMLButtonElement>(".party-btn"),
    petPat: q<HTMLButtonElement>(".pet-pat"),
    crateOpen: q<HTMLButtonElement>(".crate-open"),
    boatBoard: q<HTMLButtonElement>(".boat-board"),
    boatHelm: q<HTMLButtonElement>(".boat-helm"),
    boatOff: q<HTMLButtonElement>(".boat-off"),
    boatLaunch: q<HTMLButtonElement>(".boat-launch"),
    boatRecall: q<HTMLButtonElement>(".boat-recall"),
    boatLife: q<HTMLButtonElement>(".boat-life"),
    petFeed: q<HTMLButtonElement>(".pet-feed"),
    petWait: q<HTMLButtonElement>(".pet-wait"),
    petFree: q<HTMLButtonElement>(".pet-free"),
    petCall: q<HTMLButtonElement>(".pet-call"),
    bagPanel: q(".bag-panel"),
    bagTitleCount: q(".bag-title-count"),
    bagTabs: q(".bag-tabs"),
    bagGrid: q(".bag-grid"),
    bagDetail: q(".bag-detail"),
    placeBar: q(".place-bar"),
    placeCancel: q<HTMLButtonElement>(".place-cancel"),
    shopPanel: q(".shop-panel"),
    shopTabs: q(".shop-tabs"),
    shopCoins: q(".shop-coins"),
    shopSell: q(".shop-sell"),
    sellGrid: q(".sell-grid"),
    sellAll: q<HTMLButtonElement>(".sell-all"),
    sellGo: q<HTMLButtonElement>(".sell-go"),
    shopBuy: q(".shop-panel .shop-buy"),
    costumePanel: q(".costume-panel"),
    costumeTabs: q(".costume-tabs"),
    costumeCoins: q(".costume-coins"),
    costumeTop: q(".costume-panel .shop-top"),
    costumeList: q(".costume-list"),
    costumeHelpBtn: q<HTMLButtonElement>(".costume-panel .dig-help"),
    costumeHelp: q(".costume-help"),
    costumeHelpBar: q(".costume-help-bar"),
    wardBtn,
    wardPanel: q(".ward-panel"),
    wardCanvas: q<HTMLCanvasElement>(".ward-stage canvas"),
    wardPicked: q(".ward-picked"),
    wardTabs: q(".ward-tabs"),
    wardGrid: q(".ward-grid"),
    boatShopPanel: q(".boatshop-panel"),
    boatShopCoins: q(".boatshop-coins"),
    boatShopList: q(".boatshop-list"),
    boatShopTabs: q(".boatshop-tabs"),
    boatShopSell: q(".boatshop-sell"),
    boatShopSellGrid: q(".boatshop-sell-grid"),
    boatShopSellAll: q<HTMLButtonElement>(".boatshop-sell-all"),
    boatShopSellGo: q<HTMLButtonElement>(".boatshop-sell-go"),
    boatCabin: q<HTMLButtonElement>(".boat-cabin"),
    tankPanel: q(".tank-panel"),
    tankTitle: q(".tank-title"),
    tankTabs: q(".tank-tabs"),
    tankGrid: q(".tank-grid"),
    tankBagHead: q(".tank-bag-head"),
    tankBag: q(".tank-bag"),
    tankDetail: q(".tank-detail"),
    dressPanel: q(".dress-panel"),
    dressCanvas: q<HTMLCanvasElement>(".dress-panel .boat-canvas"),
    dressTabs: q(".dress-tabs"),
    dressSubs: q(".dress-subs"),
    dressContent: q(".dress-content"),
    dressBar: q(".dress-bar"),
    dressUndo: q<HTMLButtonElement>(".dress-undo"),
    dressSum: q(".dress-sum"),
    dressApply: q<HTMLButtonElement>(".dress-apply"),
    petShopPanel: q(".petshop-panel"),
    petShopCoins: q(".petshop-coins"),
    petShopList: q(".petshop-list"),
    collectorPanel: q(".collector-panel"),
    collectorCoins: q(".collector-coins"),
    collectorList: q(".collector-list"),
    collectorStatus: q(".collector-status"),
    collectorActions: q(".collector-actions"),
    stashPanel: q(".stash-panel"),
    digShopPanel: q(".digshop-panel"),
    digTabs: q(".digshop-tabs"),
    digCoins: q(".digshop-coins"),
    digAppraise: q(".dig-appraise"),
    digStage: q<HTMLCanvasElement>(".dig-stage canvas"),
    digResultName: q(".dig-result-name"),
    digResultTags: q(".dig-result-tags"),
    digRelics: q(".dig-relics"),
    digGo: q<HTMLButtonElement>(".dig-go"),
    digSellOne: q<HTMLButtonElement>(".dig-sell-one"),
    digSell: q(".dig-sell"),
    digSellGrid: q(".dig-sell-grid"),
    digSellAll: q<HTMLButtonElement>(".dig-sell-all"),
    digSellGo: q<HTMLButtonElement>(".dig-sell-go"),
    digBuy: q(".dig-buy"),
    detGuidePanel: q(".detguide-panel"),
    detGuideOk: q<HTMLButtonElement>(".det-ok"),
    digHelp: q<HTMLButtonElement>(".digshop-panel .dig-help"),
    stashCount: q(".stash-count"),
    stashCoins: q(".stash-coins-num"),
    stashDetail: q(".stash-detail"),
    stashGrid: q(".stash-grid"),
    stashBagCount: q(".stash-bag-count"),
    stashBag: q(".stash-bag"),
    cratePanel: q(".crate-panel"),
    crateGrid: q(".crate-grid"),
    crateBag: q(".crate-bag"),
    crateBagCount: q(".crate-bag-count"),
    dexPanel: q(".dex-panel"),
    dexCount: q(".dex-count"),
    dexTabs: q(".dex-tabs"),
    dexGrid: q(".dex-grid"),
    mePanel: q(".me-panel"),
    meBox: q(".me-box"),
    meHeads: [...root.querySelectorAll<HTMLElement>(".me-head")],
    featPanel: q(".feat-panel"),
    featList: q(".feat-list"),
    mailPanel: q(".mail-panel"),
    mailTitle: q(".mail-title"),
    mailBox: q(".mail-box"),
    mailGifts: q(".mail-gifts"),
    mailBar: q(".mail-bar"),
    mailNote: q(".mail-note"),
    mailGet: q<HTMLButtonElement>(".mail-get"),
    slotPanel: q(".slot-panel"),
    gachaPanel: q(".gacha-panel"),
    bjPanel: q(".bj-panel"),
    mapPanel: q(".map-panel"),
    mapBox: q(".map-box"),
  };
}

export type FishView = ReturnType<typeof buildView>;
