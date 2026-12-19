import { getLang, iconEl } from "@party/ui";
import { Check, ChevronRight, Lock, Pencil, Ruler, Sparkles, Zap, type IconNode } from "lucide";
import { discoveryNotice } from "./discovery";
import type { Save } from "./economy";
import { FEATS, givesTitle } from "./feats";
import { RARITY } from "./fishes";
import { kidCanvas, type KidLookPick } from "./kid";
import type { Panels } from "./panels";
import { MASTER_FROM, PERK_FROM, rankGroup, rankNum, rankOf, rankProgress, rankScore } from "./rank";
import "./rank.css";
import { t, type Texts } from "./texts";
import type { FishView } from "./view";

/** 랭크 이름 (색 글자는 이름 묶음마다 물고기 등급 색) */
const rankName = (rank: number) => `${t()[`rank${rankGroup(rank)}` as "rank0"]} ${rankNum(rank)}`;
const rankColor = (rank: number) => RARITY[rankGroup(rank)].color;

/** 보너스: 열리는 랭크 순 (rank.ts 의 PERK_FROM), 명인 3 부터 모두 금색 */
const PERKS: { icon: typeof Zap; name: keyof Texts; from: number }[] = [
  { icon: Zap, name: "perkBite", from: PERK_FROM.bite },
  { icon: Ruler, name: "perkBig", from: PERK_FROM.big },
  { icon: Sparkles, name: "perkRare", from: PERK_FROM.rare },
];

/** 알림 그림 바탕: 연한 크림 원에 색을 옅게 (36×34) */
function tintCanvas(color: string): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const w = 36;
  const h = 34;
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);
  g.beginPath();
  g.arc(w / 2, h / 2, h / 2, 0, Math.PI * 2);
  g.fillStyle = "#fff8e6";
  g.fill();
  g.globalAlpha = 0.25;
  g.fillStyle = color;
  g.fill();
  g.globalAlpha = 1;
  return [c, g];
}

/** 알림 그림: 아이콘 하나 (업적 달성은 트로피) */
export function iconCanvas(node: IconNode, color: string): HTMLCanvasElement {
  const [c, g] = tintCanvas(color);
  const k = (34 * 0.58) / 24;
  g.translate(18 - 12 * k, 17 - 12 * k);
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

/** 알림 그림: 랭크 색 연한 원에 숫자 */
function rankCanvas(rank: number): HTMLCanvasElement {
  const w = 36;
  const h = 34;
  const color = rankColor(rank);
  const [c, g] = tintCanvas(color);
  g.fillStyle = color;
  g.font = `18px ${getComputedStyle(document.documentElement).getPropertyValue("--font")}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(String(rankNum(rank)), w / 2, h / 2 + 1);
  return c;
}

/** 칭호 이름 (칭호를 준 업적 번호) */
export const titleName = (id: number): string => {
  const r = FEATS[id]?.reward;
  return r && "title" in r ? r.title[getLang()] : "";
};

/**
 * 내 정보 창 (오른쪽 위 메뉴): 낚시꾼 카드 (얼굴 · 이름 · 칭호 · 랭크 · 다음 랭크까지 막대) + 랭크 보너스 (열린 것, 닫힌 건 자물쇠).
 * 칭호(›)를 누르면 같은 창 안쪽 화면: 없음 + 받은 칭호 (업적 보상), 고르면 서버에 달고 카드로. 머리 ‹ 로 돌아온다.
 * 점수·효과 수치는 보여 주지 않는다. 랭크 업 알림도 여기서 (내가 잡은 물고기를 손에 들 때).
 */
export function createMe(v: FishView, save: Save, panels: Panels, look: () => KidLookPick & { color: number }, editNick: () => void, wearTitle: (id: number) => void) {
  /** 알린 랭크 (처음 저장을 받을 때 맞춘다) */
  let told = 0;
  let view: "card" | "titles" = "card";
  const show = (next: typeof view) => {
    view = next;
    render();
  };
  v.meBack.onclick = () => show("card");

  /** 칭호 고르기: 없음 + 받은 칭호, 지금 것은 체크 */
  const renderTitles = () => {
    const owned = save.feats.filter(givesTitle).sort((a, b) => a - b);
    const list = document.createElement("div");
    list.className = "title-list";
    list.append(
      ...[-1, ...owned].map((id) => {
        const row = document.createElement("button");
        row.type = "button";
        row.className = `title-row${id === save.title ? " on" : ""}${id < 0 ? " none" : ""}`;
        const name = document.createElement("span");
        name.textContent = id < 0 ? t().noTitle : titleName(id);
        row.append(name);
        if (id === save.title) row.append(iconEl(Check));
        row.onclick = () => {
          if (id !== save.title) wearTitle(id);
          show("card");
        };
        return row;
      }),
    );
    v.meBox.replaceChildren(list);
  };

  const render = () => {
    v.meBack.hidden = view === "card";
    v.meHeads.forEach((h, i) => (h.hidden = (i === 0) !== (view === "card")));
    if (view === "titles") return renderTitles();
    const score = rankScore(save.stats);
    const r = rankOf(score);
    const { color, ...pick } = look();
    const face = kidCanvas(color, pick, 76, 1.6, 42);
    face.className = "me-face";

    const nick = document.createElement("button");
    nick.type = "button";
    nick.className = "me-nick";
    nick.append(save.nick, iconEl(Pencil));
    nick.onclick = editNick;
    const title = document.createElement("button");
    title.type = "button";
    title.className = `me-title${save.title < 0 ? " empty" : ""}`;
    title.append(save.title < 0 ? t().titles : titleName(save.title), iconEl(ChevronRight));
    title.onclick = () => show("titles");
    const who = document.createElement("div");
    who.className = "me-who";
    who.append(nick, title);

    const rank = document.createElement("b");
    rank.className = "me-rank";
    rank.style.setProperty("--c", rankColor(r));
    rank.textContent = rankName(r);
    const bar = document.createElement("span");
    bar.className = "rank-bar";
    const fill = document.createElement("i");
    fill.style.width = `${rankProgress(score) * 100}%`;
    bar.append(fill);
    const level = document.createElement("div");
    level.className = "me-level";
    level.append(rank, bar);

    const info = document.createElement("div");
    info.className = "me-info";
    info.append(who, level);
    const card = document.createElement("div");
    card.className = "me-card";
    card.append(face, info);

    const label = document.createElement("p");
    label.className = "me-label";
    label.textContent = t().rankBonus;
    const perks = document.createElement("div");
    perks.className = "me-perks";
    perks.append(
      ...PERKS.map((k) => {
        const open = r >= k.from;
        const chip = document.createElement("span");
        chip.className = `m-tag${open ? (r >= MASTER_FROM ? " up" : "") : " off"}`;
        chip.append(iconEl(open ? k.icon : Lock), t()[k.name]);
        return chip;
      }),
    );
    v.meBox.replaceChildren(card, label, perks);
  };

  return {
    open() {
      view = "card";
      render();
      panels.open(v.mePanel);
    },
    refresh: () => !v.mePanel.hidden && render(),
    /** 저장을 처음 받을 때: 지금 랭크는 알리지 않는다 */
    sync() {
      told = rankOf(rankScore(save.stats));
    },
    /** 랭크가 올랐으면 알림 (올랐나) */
    noticeRankUp(): boolean {
      const r = rankOf(rankScore(save.stats));
      if (r <= told) return false;
      told = r;
      discoveryNotice(v.discoveries, rankCanvas(r), t().rankUp, rankName(r));
      return true;
    },
  };
}
export type Me = ReturnType<typeof createMe>;
