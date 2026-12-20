import { getLang, iconEl, mountIcons } from "@party/ui";
import { applyTexts } from "@party/ui/lang";
import { BookOpen, Check, ChevronLeft, ChevronRight, Coins, CircleQuestionMark, Crown, Lock, Menu, Pencil, User, Ruler, Settings, Sparkles, Tag, Trophy, X, Zap } from "lucide";
import "../../games/fish/src/style.css";
import "./style.css";
import { discoveryNotice } from "../../games/fish/src/discovery";
import { fishCanvas } from "../../games/fish/src/fishart";
import { RARITY, SPECIES } from "../../games/fish/src/fishes";
import { kidCanvas } from "../../games/fish/src/kid";
import { createNick } from "../../games/fish/src/nickui";
import { previewFeats, type Feat } from "./rank-preview-feats";

/**
 * 숙련도·업적 시안 (숫자는 안 보이고 체감으로). 메인 화면엔 버튼을 안 두고 오른쪽 위 햄버거 메뉴에 도감 · 업적.
 *  숙련도는 메뉴 "내 정보"의 낚시꾼 카드 (바탕·테두리는 랭크와 상관없이 창과 같은 크림·나무 톤 하나, 얼굴 테두리도 같은 색): 얼굴 · 이름 · 칭호 · 랭크 (이름마다 색 글자) · 다음 랭크까지 막대,
 *   아래 보너스 (랭크가 오르면 하나씩 열린다: 견습 3 입질 → 숙련 3 큰 물고기 → 전문 3 귀한 물고기 → 명인 3 모두 금색, 닫힌 것은 자물쇠만).
 *   랭크가 어디까지 있는지는 보여 주지 않는다.
 *   이름 (연필) 을 누르면 게임 이름 바꾸기 창 (nickui.ts 그대로, 설정 창의 이름 줄은 뺄 것).
 *   칭호 (›) 를 누르면 같은 창 안쪽 화면 (머리 ‹ 로 돌아온다, 설정 창 소리 화면과 같은 방식): 받은 칭호 목록 + 없음, 고르면 바로 카드로.
 *  알림 그림: 랭크 업은 그 랭크 색 원에 숫자, 업적 달성은 트로피.
 *  업적 창: 한 줄에 이름(할 일)·막대·보상, 다 하면 받기. 받을 게 있으면 햄버거 버튼과 업적 줄에 빨간 점.
 *  알림 (게임 discoveryNotice 그대로): 랭크 업!, 등급업! (잡은 물고기가 한 등급 위로), 업적 달성!. 크기 업은 알리지 않는다.
 * 랭크는 기록(stats) 점수로 셈하고 (한 마리 1점, 전설·초대물·색변종·빛남은 더), 업적은 받은 것만 새로 저장한다.
 */
const ja = getLang() === "ja";
const tx = ja ? {
  back: "← テスト一覧", one: "1匹 +1", tierUp: "等級アップ", featDone: "実績達成", nextRank: "次のランク", reset: "最初から",
  me: "マイ情報", dex: "図鑑", feats: "実績", help: "ガイド", settings: "設定",
  rankUp: "ランクアップ！", tierUpTitle: "等級アップ！", featTitle: "実績達成！", take: "受け取る", titles: "称号", none: "なし", bonus: "ランクボーナス",
} : {
  back: "← 테스트 목록", one: "한 마리 +1", tierUp: "등급업", featDone: "업적 달성", nextRank: "다음 랭크", reset: "처음으로",
  me: "내 정보", dex: "도감", feats: "업적", help: "가이드", settings: "설정",
  rankUp: "랭크 업!", tierUpTitle: "등급업!", featTitle: "업적 달성!", take: "받기", titles: "칭호", none: "없음", bonus: "랭크 보너스",
};
applyTexts(document, tx);
document.title = ja ? "ランク・実績試案" : "숙련도·업적 시안";
mountIcons(document, { Menu, User, BookOpen, Trophy, CircleQuestionMark, Settings });

/** 이름 다섯 × 3·2·1 (1 이 그 이름의 끝), 이름마다 색 (물고기 등급 색) */
const GROUPS = ja ? ["初心者", "見習い", "熟練", "玄人", "名人"] : ["초보", "견습", "숙련", "전문", "명인"];
const GROUP_COLOR = RARITY.map((r) => r.color);
const NUMS = ["3", "2", "1"];
/** 랭크마다 누적 점수 (뒤에 붙여 늘릴 수 있다) */
const NEED = [0, 80, 250, 600, 1200, 2500, 4500, 7500, 12000, 18000, 27000, 40000, 60000, 100000, 150000];
/** 보너스: 열리는 랭크 (0 초보 3 … 14 명인 1), 명인 3 부터 모두 금색 */
const PERKS = [
  { icon: Zap, name: ja ? "アタリ" : "입질", from: 3 },
  { icon: Ruler, name: ja ? "大物" : "큰 물고기", from: 6 },
  { icon: Sparkles, name: ja ? "レア" : "귀한 물고기", from: 9 },
];
const MASTER = 12;
const rankName = (r: number) => `${GROUPS[Math.floor(r / 3)]} ${NUMS[r % 3]}`;
const rankOf = (score: number) => NEED.reduce((r, need, i) => (score >= need ? i : r), 0);

const FEATS: Feat[] = previewFeats(ja);
const REWARD_ICON = { coins: Coins, hat: Crown, title: Tag };
/** 받은 칭호 (업적 보상 중 칭호를 받은 것) */
const ownTitles = () => FEATS.filter((f) => f.reward === "title" && f.took).map((f) => f.prize);
let myTitle: string | null = FEATS[0].prize;
/** 내 모습 (얼굴·이름 바꾸기 창 그림), 내 이름 */
const LOOK = { hair: 0, eye: 0, blush: 0, shape: 0, outfit: 0, hat: -1 };
let myNick = ja ? "ゆうかんなラッコ4551" : "용감한수달4551";
/** 내 정보 창: 카드 또는 칭호 고르기 (안쪽 화면) */
let meView: "card" | "titles" = "card";
const claimable = () => FEATS.some((f) => f.got >= 1 && !f.took);

/** 알림 그림 바탕: 연한 색 원 */
function tintCanvas(color: string, w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);
  const d = Math.min(w, h);
  g.beginPath();
  g.arc(w / 2, h / 2, d / 2, 0, Math.PI * 2);
  g.fillStyle = "#fff8e6";
  g.fill();
  g.globalAlpha = 0.25;
  g.fillStyle = color;
  g.fill();
  g.globalAlpha = 1;
  return [c, g];
}
/** 랭크 업 알림: 랭크 색 원에 숫자 (도감 막대의 이름 색과 같다) */
function numCanvas(color: string, text: string): HTMLCanvasElement {
  const [c, g] = tintCanvas(color, 36, 34);
  g.fillStyle = color;
  g.font = "18px Jua, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 18, 18);
  return c;
}
/** 업적 알림: 연한 색 원 안에 선 아이콘 */
function iconCanvas(node: typeof Trophy, color: string, w: number, h = w): HTMLCanvasElement {
  const [c, g] = tintCanvas(color, w, h);
  const d = Math.min(w, h);
  const k = (d * 0.58) / 24;
  g.translate(w / 2 - 12 * k, h / 2 - 12 * k);
  g.scale(k, k);
  g.strokeStyle = color;
  g.lineWidth = 2.2;
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const [tag, attrs] of node) {
    const a = attrs as Record<string, string>;
    if (tag === "path") g.stroke(new Path2D(a.d));
    else if (tag === "circle") {
      g.beginPath();
      g.arc(+a.cx, +a.cy, +a.r, 0, Math.PI * 2);
      g.stroke();
    }
  }
  return c;
}
/** 막대 (0~1) */
function bar(v: number): HTMLSpanElement {
  const b = document.createElement("span");
  b.className = "rank-bar";
  const fill = document.createElement("i");
  fill.style.width = `${Math.min(1, v) * 100}%`;
  b.append(fill);
  return b;
}

/** 창 하나 (게임 view.ts 의 sheet 와 같은 모양) */
function sheet(cls: string, title: string): { root: HTMLElement; body: HTMLElement } {
  const root = document.createElement("section");
  root.className = `overlay under panel-overlay ${cls}`;
  root.hidden = true;
  root.innerHTML = `
    <div class="panel panel-window sheet fixed" role="dialog">
      <header class="panel-header"><h2 class="panel-title">${title}</h2><button class="icon-btn panel-close"><i data-icon="x"></i></button></header>
      <div class="sheet-body"></div>
    </div>`;
  mountIcons(root, { X });
  root.querySelector<HTMLButtonElement>(".panel-close")!.onclick = () => (root.hidden = true);
  root.addEventListener("click", (e) => e.target === root && (root.hidden = true));
  document.querySelector(".g-fish")!.append(root);
  return { root, body: root.querySelector(".sheet-body")! };
}
const dex = sheet("dex-panel", tx.dex);
const feats = sheet("feat-panel", tx.feats);
const me = sheet("me-panel", tx.me);
const meBack = document.createElement("button");
meBack.type = "button";
meBack.className = "icon-btn panel-back";
meBack.hidden = true;
meBack.append(iconEl(ChevronLeft));
meBack.onclick = () => {
  meView = "card";
  refresh();
};
me.root.querySelector(".panel-header")!.prepend(meBack);
const sheets = { me, dex, feats };

let score = 4320;

function renderDex() {
  const grid = document.createElement("div");
  grid.className = "dex-grid";
  grid.append(
    ...SPECIES.slice(0, 12).map((s, i) => {
      const cell = document.createElement("div");
      cell.className = "dex-cell";
      const nm = document.createElement("span");
      nm.textContent = s.name[ja ? "ja" : "ko"];
      const size = document.createElement("small");
      size.textContent = `${s.max}cm`;
      const dot = document.createElement("span");
      dot.className = "dot-r";
      dot.style.setProperty("--c", RARITY[s.rarity].color);
      cell.append(dot, fishCanvas(i, 80, 40), nm, size);
      return cell;
    }),
  );
  const content = document.createElement("div");
  content.className = "panel-content";
  content.append(grid);
  dex.body.replaceChildren(content);
}

/** 내 정보: 낚시꾼 카드 + 보너스, 또는 칭호 고르기 */
function renderMe() {
  meBack.hidden = meView === "card";
  me.root.querySelector(".panel-title")!.textContent = meView === "card" ? tx.me : tx.titles;
  if (meView === "titles") return renderTitles();
  const r = rankOf(score);
  const g = Math.floor(r / 3);
  const p = r >= NEED.length - 1 ? 1 : (score - NEED[r]) / (NEED[r + 1] - NEED[r]);
  const face = kidCanvas(0, LOOK, 76, 1.6, 42);
  face.className = "me-face";
  const nick = document.createElement("button");
  nick.type = "button";
  nick.className = "me-nick";
  nick.append(myNick, iconEl(Pencil));
  nick.onclick = () => nickUi.open();
  const title = document.createElement("button");
  title.type = "button";
  title.className = `me-title${myTitle ? "" : " empty"}`;
  title.append(myTitle ?? tx.titles, iconEl(ChevronRight));
  title.onclick = () => {
    meView = "titles";
    refresh();
  };
  const rank = document.createElement("b");
  rank.className = "me-rank";
  rank.textContent = rankName(r);
  const who = document.createElement("div");
  who.className = "me-who";
  who.append(nick, title);
  const level = document.createElement("div");
  level.className = "me-level";
  level.append(rank, bar(p));
  const info = document.createElement("div");
  info.className = "me-info";
  info.append(who, level);
  const card = document.createElement("div");
  card.className = "me-card";
  card.style.setProperty("--c", GROUP_COLOR[g]);
  card.append(face, info);

  const perks = document.createElement("div");
  perks.className = "me-perks";
  perks.append(
    ...PERKS.map((k) => {
      const open = r >= k.from;
      const chip = document.createElement("span");
      chip.className = `m-tag${open ? (r >= MASTER ? " up" : "") : " off"}`;
      chip.append(iconEl(open ? k.icon : Lock), k.name);
      return chip;
    }),
  );
  const label = document.createElement("p");
  label.className = "me-label";
  label.textContent = tx.bonus;

  const box = document.createElement("div");
  box.className = "panel-content me-box";
  box.append(card, label, perks);
  me.body.replaceChildren(box);
}

/** 칭호 고르기: 없음 + 받은 칭호, 지금 것은 체크 */
function renderTitles() {
  const list = document.createElement("div");
  list.className = "panel-content title-list";
  list.append(
    ...[null, ...ownTitles()].map((t) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = `title-row${t === myTitle ? " on" : ""}${t ? "" : " none"}`;
      const nm = document.createElement("span");
      nm.textContent = t ?? tx.none;
      row.append(nm);
      if (t === myTitle) row.append(iconEl(Check));
      row.onclick = () => {
        myTitle = t;
        meView = "card";
        refresh();
      };
      return row;
    }),
  );
  me.body.replaceChildren(list);
}

/** 업적 창: 받을 것 → 하는 중 → 받은 것 순 */
function renderFeats() {
  const order = (f: Feat) => (f.got >= 1 && !f.took ? 0 : f.took ? 2 : 1);
  const list = document.createElement("div");
  list.className = "panel-content feat-list";
  list.append(
    ...[...FEATS].sort((a, b) => order(a) - order(b)).map((f) => {
      const row = document.createElement("div");
      row.className = `feat-row${f.took ? " took" : ""}`;
      const icon = document.createElement("span");
      icon.className = `feat-icon${f.got >= 1 ? " done" : ""}`;
      icon.append(iconEl(f.took ? Check : Trophy));
      const text = document.createElement("div");
      text.className = "feat-text";
      const nm = document.createElement("strong");
      nm.textContent = f.name;
      const prize = document.createElement("small");
      prize.append(iconEl(REWARD_ICON[f.reward]), f.prize);
      text.append(nm, prize);
      row.append(icon, text);
      if (f.got >= 1 && !f.took) {
        const take = document.createElement("button");
        take.type = "button";
        take.className = "btn small mint";
        take.textContent = tx.take;
        take.onclick = () => {
          f.took = true;
          refresh();
        };
        row.append(take);
      } else if (!f.took) {
        row.append(bar(f.got));
      }
      return row;
    }),
  );
  feats.body.replaceChildren(list);
}

const menuBtn = document.querySelector<HTMLButtonElement>(".menu-btn")!;
const menuPop = document.querySelector<HTMLElement>(".menu-pop")!;
const featItem = document.querySelector<HTMLElement>('[data-open="feats"]')!;
menuBtn.onclick = () => (menuPop.hidden = !menuPop.hidden);
menuPop.querySelectorAll<HTMLButtonElement>(".menu-item").forEach((b) => {
  b.onclick = () => {
    menuPop.hidden = true;
    const key = b.dataset.open as keyof typeof sheets | undefined;
    if (!key) return;
    for (const s of Object.values(sheets)) s.root.hidden = true;
    meView = "card";
    sheets[key].root.hidden = false;
    refresh();
  };
});

/** 이름 바꾸기: 게임 창 그대로, 서버 대신 바로 받아 준다 */
const nickUi = createNick(document.querySelector<HTMLElement>(".g-fish")!, () => ({ ...LOOK, color: 0 }), () => getComputedStyle(document.documentElement).getPropertyValue("--font"), (name) => {
  setTimeout(() => {
    myNick = name;
    nickUi.saved(name);
    refresh();
  }, 250);
});
nickUi.saved(myNick);

const notices = document.querySelector<HTMLElement>(".rank-notices")!;
function refresh() {
  if (!me.root.hidden) renderMe();
  if (!dex.root.hidden) renderDex();
  if (!feats.root.hidden) renderFeats();
  const dot = claimable();
  menuBtn.classList.toggle("has-dot", dot);
  featItem.classList.toggle("has-dot", dot);
}
/** 점수를 더하고, 랭크가 오르면 알림 */
function gain(v: number) {
  const was = rankOf(score);
  score = Math.min(score + v, NEED[NEED.length - 1]);
  const now = rankOf(score);
  if (now > was) discoveryNotice(notices, numCanvas(GROUP_COLOR[Math.floor(now / 3)], NUMS[now % 3]), tx.rankUp, rankName(now));
  refresh();
}

/** 등급업: 먼바다 전설 (고래상어) */
const to = SPECIES.findIndex((s) => s.zone === "open" && s.rarity === 4);

document.querySelector<HTMLButtonElement>("#one")!.onclick = () => gain(1);
document.querySelector<HTMLButtonElement>("#up")!.onclick = () => {
  discoveryNotice(notices, fishCanvas(to, 36, 34), tx.tierUpTitle, SPECIES[to].name[ja ? "ja" : "ko"]);
  gain(11);
};
document.querySelector<HTMLButtonElement>("#feat")!.onclick = () => {
  const f = FEATS.find((o) => o.got < 1);
  if (!f) return;
  f.got = 1;
  discoveryNotice(notices, iconCanvas(Trophy, GROUP_COLOR[4], 36, 34), tx.featTitle, f.name);
  refresh();
};
document.querySelector<HTMLButtonElement>("#next")!.onclick = () => {
  const r = rankOf(score);
  if (r < NEED.length - 1) gain(NEED[r + 1] - score);
};
document.querySelector<HTMLButtonElement>("#reset")!.onclick = () => {
  score = 0;
  FEATS.forEach((f, i) => {
    f.got = i === 0 ? 1 : 0;
    f.took = false;
  });
  refresh();
};

const style = document.createElement("style");
style.textContent = `
.g-fish .corner { top: max(12px, env(safe-area-inset-top)); }
.g-fish .has-dot { position: relative; }
.g-fish .has-dot::after {
  content: ""; position: absolute; top: 6px; right: 6px; width: 10px; height: 10px; border-radius: 50%;
  background: var(--danger); box-shadow: 0 0 0 2px var(--cream);
}
.g-fish .menu-item.has-dot::after { top: 50%; right: 8px; translate: 0 -50%; }
.g-fish .rank-bar { display: block; height: 10px; border-radius: 999px; background: var(--cream); overflow: hidden; }
.g-fish .rank-bar i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--apricot), var(--gold)); }
.g-fish .m-tag {
  display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 999px;
  background: var(--cream-dark); font-size: 14px; white-space: nowrap;
}
.g-fish .m-tag svg { width: 15px; height: 15px; color: var(--apricot-dark); }
.g-fish .m-tag.off { opacity: 0.55; }
.g-fish .m-tag.off svg { color: var(--muted); }
.g-fish .m-tag.up { background: color-mix(in srgb, var(--gold) 35%, var(--cream)); }
.g-fish .me-panel .sheet.fixed { height: auto; }
.g-fish .me-box { display: flex; flex-direction: column; padding-bottom: 12px; }
.g-fish .me-card {
  display: flex; align-items: center; gap: 18px; margin-bottom: 6px; padding: 20px 20px 20px 18px; border-radius: 22px;
  --edge: var(--line);
  background: color-mix(in srgb, var(--cream-dark) 55%, var(--cream)); box-shadow: 0 0 0 3px var(--edge) inset, 0 6px 0 var(--edge);
}
.g-fish .me-card .rank-bar { background: var(--cream); }
.g-fish .me-face { flex: none; border-radius: 50%; background: var(--cream); box-shadow: 0 0 0 4px var(--edge); }
.g-fish .me-info { flex: 1; display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.g-fish .me-who { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
.g-fish .me-nick {
  display: inline-flex; align-items: center; gap: 4px; max-width: 100%; padding: 0; border: 0; background: none;
  color: var(--text); font: inherit; font-size: 19px; line-height: 1.1; cursor: pointer;
}
.g-fish .me-nick svg { flex: none; width: 14px; height: 14px; color: var(--muted); }
.g-fish .me-level { display: flex; flex-direction: column; gap: 7px; }
.g-fish .me-rank { color: var(--c); font-size: 16px; font-weight: normal; line-height: 1; filter: brightness(0.85); }
.g-fish .me-label { margin: 26px 0 10px 4px; color: var(--muted); font-size: 14px; line-height: 1; }
.g-fish .me-perks { display: flex; flex-wrap: wrap; gap: 8px; }
.g-fish .me-title {
  align-self: flex-start; display: inline-flex; align-items: center; gap: 4px; min-height: 26px; padding: 0 10px; border: 0; border-radius: 999px;
  background: var(--cream); color: var(--apricot-dark); font: inherit; font-size: 13px; cursor: pointer;
}
.g-fish .me-title svg { width: 12px; height: 12px; color: var(--muted); }
.g-fish .me-title.empty { color: var(--muted); }
.g-fish .title-list { display: flex; flex-direction: column; gap: 6px; }
.g-fish .title-row {
  display: flex; align-items: center; justify-content: space-between; min-height: 48px; padding: 0 16px; border: 0; border-radius: 16px;
  background: var(--cream-dark); color: var(--text); font: inherit; font-size: 16px; text-align: left; cursor: pointer;
}
.g-fish .title-row.none { color: var(--muted); }
.g-fish .title-row.on { box-shadow: 0 0 0 3px var(--gold) inset; }
.g-fish .title-row svg { width: 18px; height: 18px; color: var(--apricot-dark); }
.g-fish .feat-list { display: flex; flex-direction: column; gap: 6px; }
.g-fish .feat-row {
  display: grid; grid-template-columns: 36px minmax(0, 1fr) minmax(56px, 28%); align-items: center; gap: 10px;
  padding: 8px 10px; border-radius: 16px; background: var(--cream-dark);
}
.g-fish .feat-row .btn.small { justify-self: end; }
.g-fish .feat-row.took { opacity: 0.6; }
.g-fish .feat-icon { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--cream); color: var(--muted); }
.g-fish .feat-icon.done { background: var(--gold); color: #fff; }
.g-fish .feat-icon svg { width: 18px; height: 18px; }
.g-fish .feat-text { display: flex; flex-direction: column; min-width: 0; line-height: 1.25; }
.g-fish .feat-text strong { font-size: 16px; font-weight: normal; }
.g-fish .feat-text small { display: flex; align-items: center; gap: 4px; color: var(--muted); font-size: 13px; }
.g-fish .feat-text small svg { width: 14px; height: 14px; color: var(--apricot-dark); }
`;
document.head.append(style);

me.root.hidden = false;
refresh();
