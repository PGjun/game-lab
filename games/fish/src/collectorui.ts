import { Bug, Fish, Package } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { itemName } from "./catalog";
import { COINS_MAX, itemPrice, type Save } from "./economy";
import type { Panels } from "./panels";
import { isDaily, QUEST_DAILY, QUEST_REROLL_PRICE, questDoneToday, QUESTS, questItemIndex, questOpen, type QuestMessage } from "./quests";
import { t } from "./texts";
import type { FishView } from "./view";

export function createCollector(v: FishView, save: Save, panels: Panels, now: () => number, send: (msg: QuestMessage) => void) {
  let confirming = false;
  let shownSeconds = -1;
  let status: { paid: number } | "questFar" | "questFailed" | null = null;
  const number = (n: number) => n.toLocaleString(getLang());
  const seconds = () => Math.max(0, Math.ceil((save.quests.until - now()) / 1000));
  const visible = () => panels.current() === v.collectorPanel;

  function button(label: string, action: () => void, style = "ghost", disabled = false) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = `btn small ${style}`;
    el.textContent = label;
    el.disabled = disabled;
    el.onclick = action;
    return el;
  }

  function request(msg: QuestMessage) {
    status = null;
    renderStatus();
    send(msg);
  }

  function renderStatus() {
    const tx = t();
    v.collectorStatus.textContent = typeof status === "string" ? tx[status] :
      status ? tx.questPaid.replace("{amount}", number(status.paid)) : "";
  }

  function card(id: number, active: boolean): HTMLDivElement {
    const quest = QUESTS[id];
    const tx = t();
    const row = document.createElement("div");
    row.className = "collector-card";
    const icon = document.createElement("span");
    icon.className = "buy-icon";
    icon.append(iconEl(quest.item.find ? Package : quest.item.bug ? Bug : Fish));
    const details = document.createElement("div");
    details.className = "buy-text";
    const label = document.createElement("small");
    const tierName = { easy: tx.questEasy, size: tx.questSize, rare: tx.questRare }[quest.tier];
    // 크기·희귀는 오늘 납품한 수 (하루 QUEST_DAILY 번까지)
    const today = isDaily(quest.tier)
      ? ` · ${tx.questToday.replace("{n}", String(questDoneToday(save.quests, quest.tier, now()))).replace("{max}", String(QUEST_DAILY))}`
      : "";
    label.textContent = active ? tx.questActive : tierName + today;
    const name = document.createElement("b");
    const minimum = quest.min ? ` · ${tx.questMin.replace("{size}", String(quest.min))}` : "";
    name.textContent = itemName(quest.item) + minimum;
    const reward = document.createElement("small");
    reward.textContent = tx.questReward.replace("{bonus}", number(quest.bonus));
    details.append(label, name, reward);
    row.append(icon, details);
    if (!active) {
      const rev = save.quests.rev;
      const open = questOpen(save.quests, id, now());
      row.append(button(open ? tx.questPick : tx.questTomorrow, () => request({ k: "quest-accept", rev, id }), "mint", !open));
    }
    return row;
  }

  function render() {
    if (!visible()) return;
    const tx = t();
    const { active, offers, rev } = save.quests;
    shownSeconds = seconds();
    v.collectorCoins.textContent = number(save.coins);
    v.collectorList.replaceChildren();
    v.collectorActions.replaceChildren();
    renderStatus();

    if (active !== null) {
      const quest = QUESTS[active];
      v.collectorList.append(card(active, true));
      const pick = questItemIndex(save.bag, quest);
      const message = document.createElement("p");
      if (confirming) {
        message.textContent = tx.questCancelWarning;
        v.collectorList.append(message);
        v.collectorActions.append(
          button(tx.questCancel, () => { confirming = false; request({ k: "quest-cancel", rev }); }),
          button(tx.questKeep, () => { confirming = false; render(); }),
        );
      } else {
        const canDeliver = pick >= 0 && save.coins + itemPrice(save.bag[pick]) + quest.bonus <= COINS_MAX;
        if (pick < 0) {
          message.textContent = tx.questMissing;
          v.collectorList.append(message);
        }
        v.collectorActions.append(
          button(tx.questCancel, () => { confirming = true; render(); }),
          button(tx.questDeliver, () => request({ k: "quest-deliver", rev }), "mint", !canDeliver),
        );
      }
    } else if (shownSeconds > 0) {
      const time = `${Math.floor(shownSeconds / 60)}:${String(shownSeconds % 60).padStart(2, "0")}`;
      const message = document.createElement("p");
      message.textContent = tx.questWait.replace("{time}", time);
      v.collectorList.append(message);
    } else if (offers.length) {
      v.collectorList.append(...offers.map((id) => card(id, false)));
      v.collectorActions.append(button(
        tx.questReroll.replace("{price}", number(QUEST_REROLL_PRICE)),
        () => request({ k: "quest-reroll", rev }), "ghost", save.coins < QUEST_REROLL_PRICE,
      ));
    } else {
      v.collectorActions.append(button(tx.questLoad, () => request({ k: "quest-open" }), "mint"));
    }
  }

  return {
    open() {
      confirming = false;
      status = null;
      panels.open(v.collectorPanel);
      render();
      if (save.quests.active === null && !save.quests.offers.length && shownSeconds === 0) request({ k: "quest-open" });
    },
    refresh: render,
    tick() {
      if (visible() && shownSeconds > 0 && shownSeconds !== seconds()) render();
    },
    paid(amount: number) {
      status = { paid: amount };
      renderStatus();
    },
    rejected(far: boolean) {
      status = far ? "questFar" : "questFailed";
      renderStatus();
    },
  };
}
