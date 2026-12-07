import { Award, Gem, Moon, Ruler, Sun, Sunrise, Sunset, BookOpen, type IconNode } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { loadDex } from "./dex";
import { fishCanvas } from "./fishart";
import { RARITY, SPECIES } from "./fishes";
import { AWARDS, awardValue, awardWinner, dayPart, type Award as AwardKind } from "./sim";
import { t } from "./texts";
import { DAY_TIME, type Catch, type State } from "./types";
import type { FishView } from "./view";

const DAY_ICONS: IconNode[] = [Sunrise, Sun, Sunset, Moon];
const AWARD_ICONS: Record<AwardKind, IconNode> = { count: Award, big: Ruler, rare: Gem, kinds: BookOpen };
const CARD_TIME = 2.6;

/** 위쪽 하루·마릿수·도감 버튼, 잡은 물고기 카드, 도감 창, 결과 창 */
export function createHud(v: FishView) {
  let part = -1;
  let count = -1;
  let finalKey = "";
  let cardLeft = 0;

  const rarityLabel = (r: number) => t()[`r${r}` as "r0"];

  const renderDex = () => {
    const dex = loadDex();
    const lang = getLang();
    v.dexGrid.replaceChildren(
      ...SPECIES.map((s, i) => {
        const cell = document.createElement("div");
        const got = dex[i] !== undefined;
        cell.className = got ? "dex-cell" : "dex-cell none";
        const name = document.createElement("span");
        name.textContent = got ? s.name[lang] : "???";
        const best = document.createElement("small");
        best.textContent = got ? `${dex[i]}cm` : rarityLabel(s.rarity);
        cell.append(fishCanvas(i, 80, 40, !got), name, best);
        return cell;
      }),
    );
  };
  v.dexBtn.onclick = () => {
    renderDex();
    v.dexPanel.hidden = false;
  };
  v.dexClose.onclick = () => (v.dexPanel.hidden = true);
  v.dexPanel.onclick = (e) => {
    if (e.target === v.dexPanel) v.dexPanel.hidden = true;
  };
  v.card.onclick = () => (cardLeft = 0);

  const tag = (text: string, color: string) => {
    const el = document.createElement("span");
    el.className = "tag";
    el.style.setProperty("--c", color);
    el.textContent = text;
    return el;
  };

  const awardText = (basket: Catch[], a: AwardKind): string => {
    const val = awardValue(basket, a);
    if (!val) return "-";
    if (a === "big") return `${val}cm`;
    if (a === "rare") {
      const best = basket.reduce((x, c) => (awardValue([c], "rare") > awardValue([x], "rare") ? c : x));
      return SPECIES[best.sp].name[getLang()];
    }
    return String(val);
  };

  const renderFinal = (s: State) => {
    const tx = t();
    v.awards.replaceChildren(
      ...AWARDS.map((a) => {
        const row = document.createElement("div");
        row.className = "award";
        const icon = document.createElement("span");
        icon.className = "award-icon";
        icon.append(iconEl(AWARD_ICONS[a]));
        const name = document.createElement("span");
        name.textContent = tx[`aw_${a}`];
        const w = awardWinner(s, a);
        const vals = ([0, 1] as const).map((i) => {
          const el = document.createElement("span");
          el.className = w === i || w === -1 ? "award-val win" : "award-val";
          el.style.setProperty("--c", i === 0 ? "var(--pink)" : "var(--sky)");
          el.textContent = awardText(s.baskets[i], a);
          return el;
        });
        row.append(icon, name, ...vals);
        return row;
      }),
    );
  };

  return {
    /** 잡은 물고기 카드 */
    showCard(c: Catch, isNew: boolean, isBest: boolean) {
      const tx = t();
      const s = SPECIES[c.sp];
      v.cardFish.replaceChildren(fishCanvas(c.sp, 140, 70));
      v.cardName.textContent = s.name[getLang()];
      v.cardSize.textContent = `${c.size}cm`;
      v.cardTags.replaceChildren(
        tag(rarityLabel(s.rarity), RARITY[s.rarity].color),
        ...(isNew ? [tag(tx.isNew, "var(--danger)")] : []),
        ...(isBest ? [tag(tx.isBest, "var(--gold)")] : []),
      );
      v.card.hidden = false;
      cardLeft = CARD_TIME;
    },
    update(s: State, me: 0 | 1, dt: number) {
      cardLeft = Math.max(0, cardLeft - dt);
      if (cardLeft <= 0) v.card.hidden = true;

      const p = dayPart(s.time);
      if (p !== part) {
        part = p;
        v.dayIcon.replaceChildren(iconEl(DAY_ICONS[p]));
      }
      v.dayFill.style.width = `${Math.min(1, s.time / DAY_TIME) * 100}%`;
      const n = s.baskets[me].length;
      if (n !== count) {
        count = n;
        v.count.textContent = String(n);
      }

      const fk = s.phase === "end" ? `${s.game}|${getLang()}` : "";
      if (fk !== finalKey) {
        finalKey = fk;
        v.final.hidden = !fk;
        if (fk) renderFinal(s);
      }
      if (!v.dexPanel.hidden && fk) v.dexPanel.hidden = true;
    },
  };
}
