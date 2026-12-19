import { getLang, iconEl } from "@party/ui";
import { Check, Coins, Crown, Tag, Trophy } from "lucide";
import { discoveryNotice } from "./discovery";
import type { Save } from "./economy";
import { FEATS, featProgress, featShown, featsReady, type FeatReward } from "./feats";
import { RARITY } from "./fishes";
import type { Panels } from "./panels";
import "./feats.css";
import { iconCanvas, titleName } from "./rankui";
import { HATS } from "./shop";
import { t } from "./texts";
import type { FishView } from "./view";

/** 보상 한 줄: 아이콘 + 냥 · 머리 장식 이름 · 칭호 */
function prize(id: number, r: FeatReward): HTMLElement {
  const lang = getLang();
  const el = document.createElement("small");
  if ("coins" in r) el.append(iconEl(Coins), r.coins.toLocaleString(lang));
  else if ("hat" in r) el.append(iconEl(Crown), HATS[r.hat][lang]);
  else el.append(iconEl(Tag), titleName(id));
  return el;
}

/**
 * 업적 창 (오른쪽 위 메뉴): 한 줄에 이름(할 일) · 보상 · 막대, 다 하면 받기 (서버가 다시 세고 준다, feats.ts).
 * 받을 것 → 하는 중 → 받은 것 순, 단계 업적은 앞 단계를 받아야 다음이 보인다. 받을 게 있으면 메뉴 버튼과 업적 줄에 빨간 점.
 * 새로 다 한 업적은 "업적 달성!" 알림 (잡은 것은 손에 들 때, 팔기·의뢰·사기 같은 건 저장이 올 때).
 */
export function createFeats(v: FishView, save: Save, panels: Panels, take: (id: number) => void, menuDot: (on: boolean) => void) {
  /** 알린 업적 (처음 저장을 받을 때 맞춘다: 이미 다 한 것은 알리지 않고 점만) */
  let told: Set<number> | null = null;

  const render = () => {
    const ready = featsReady(save);
    const order = (id: number) => (ready.includes(id) ? 0 : save.feats.includes(id) ? 2 : 1);
    const ids = FEATS.flatMap((_, id) => (featShown(save, id) ? [id] : [])).sort((a, b) => order(a) - order(b) || a - b);
    v.featList.replaceChildren(
      ...ids.map((id) => {
        const took = save.feats.includes(id);
        const done = took || ready.includes(id);
        const row = document.createElement("div");
        row.className = `feat-row${took ? " took" : ""}`;
        const icon = document.createElement("span");
        icon.className = `feat-icon${done ? " done" : ""}`;
        icon.append(iconEl(took ? Check : Trophy));
        const text = document.createElement("div");
        text.className = "feat-text";
        const name = document.createElement("strong");
        name.textContent = FEATS[id].name[getLang()];
        text.append(name, prize(id, FEATS[id].reward));
        row.append(icon, text);
        if (done && !took) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn small mint";
          btn.textContent = t().take;
          btn.onclick = () => {
            btn.disabled = true;
            take(id);
          };
          row.append(btn);
        } else if (!took) {
          const bar = document.createElement("span");
          bar.className = "rank-bar";
          const fill = document.createElement("i");
          fill.style.width = `${featProgress(save, id) * 100}%`;
          bar.append(fill);
          row.append(bar);
        }
        return row;
      }),
    );
  };

  const mark = () => {
    const any = featsReady(save).length > 0;
    v.featBtn.classList.toggle("has-dot", any);
    menuDot(any);
  };

  return {
    open() {
      render();
      panels.open(v.featPanel);
    },
    /** 저장이 바뀔 때: 점 · 열린 창 */
    refresh() {
      mark();
      if (!v.featPanel.hidden) render();
    },
    /** 저장을 처음 받을 때 */
    sync() {
      told = new Set(featsReady(save));
      mark();
    },
    /** 새로 다 한 업적이 있으면 알림 (알렸나) */
    noticeDone(): boolean {
      if (!told) return false;
      const seen = told;
      const fresh = featsReady(save).filter((id) => !seen.has(id));
      if (!fresh.length) return false;
      for (const id of fresh) told.add(id);
      discoveryNotice(v.discoveries, iconCanvas(Trophy, RARITY[RARITY.length - 1].color), t().featDone, FEATS[fresh[0]].name[getLang()]);
      return true;
    },
  };
}
export type Feats = ReturnType<typeof createFeats>;
