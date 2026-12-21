import { Archive, Backpack, BookOpen, Bug, Cherry, Eye, Spade, CircleDot, Dices, Fish, FishingRod, Hammer, Hand, Shovel, HandHeart, LogOut, Moon, PackageOpen, PawPrint, Sailboat, Ship, Shirt, StairsArrowDownLeft, StairsArrowUpRight, Store, Sun, Sunrise, Sunset, Undo2, UserPlus, Zap, type IconNode } from "lucide";
import { bump, iconEl } from "@party/ui";
import { dayPart } from "./ambient";
import { bagFull, bagUsed, type Save } from "./economy";
import { t } from "./texts";
import { DAY_LEN, DAY_START_HOUR } from "./types";
import type { FishView } from "./view";

/** 아침 · 낮 · 저녁 · 밤 아이콘 (위 시계, 도감의 나오는 때) */
export const DAY_ICONS: IconNode[] = [Sunrise, Sun, Sunset, Moon];

/** 행동 버튼 모양: 던지기 · 걷기 · 챔질 · 멈추기 · 가게 · 게임장 · 옷가게 · 배 가게 · 유물가게 · 배 타기 · 펫샵 · 창고 · 펫 쓰다듬기 · 가방 꽉 · 곤충 잡기 · 줍기 · 파티 요청 · 장식 놓기(못 놓는 칸이면 못 누름) · 치우기 · 금속탐지기 파기(못 파는 곳이면 못 누름) · 할 것 없음 · 잠깐 */
export type ActKind = "cast" | "reel" | "hook" | "stop" | "shop" | "supply" | "plant" | "water" | "watering" | "harvest" | "tent" | "tentExit" | "stairsUp" | "stairsDown" | "hall" | "costume" | "boatshop" | "digshop" | "board" | "petshop" | "collector" | "stash" | "slot" | "bj" | "slotSee" | "bjSee" | "tank" | "pat" | "full" | "net" | "loot" | "crate" | "pick" | "party" | "place" | "placeNo" | "lift" | "edit" | "dig" | "digNo" | "none" | "busy";
const ACT: Record<ActKind, { icon: IconNode; label: string; cls?: string; off?: boolean }> = {
  cast: { icon: FishingRod, label: "act_cast" },
  reel: { icon: Undo2, label: "act_reel" },
  hook: { icon: Zap, label: "act_hook", cls: "hot" },
  stop: { icon: CircleDot, label: "act_stop", cls: "stop" },
  shop: { icon: Store, label: "act_shop", cls: "shop" },
  supply: { icon: Store, label: "supply", cls: "shop" },
  plant: { icon: Hand, label: "plant", cls: "pick" },
  water: { icon: Hand, label: "water", cls: "pick" },
  watering: { icon: Hand, label: "water", off: true },
  harvest: { icon: Hand, label: "harvest", cls: "pick" },
  tent: { icon: Hand, label: "tentEnter", cls: "pick" },
  tentExit: { icon: LogOut, label: "tentExit", cls: "pick" },
  stairsUp: { icon: StairsArrowUpRight, label: "stairsUp", cls: "pick" },
  stairsDown: { icon: StairsArrowDownLeft, label: "stairsDown", cls: "pick" },
  hall: { icon: Dices, label: "act_hall", cls: "hall" },
  costume: { icon: Shirt, label: "act_costume", cls: "costume" },
  boatshop: { icon: Sailboat, label: "act_boatshop", cls: "boat" },
  digshop: { icon: Store, label: "digShop", cls: "shop" },
  board: { icon: Ship, label: "act_board", cls: "boat" },
  petshop: { icon: PawPrint, label: "act_petshop", cls: "pet" },
  collector: { icon: BookOpen, label: "act_collector", cls: "shop" },
  stash: { icon: Archive, label: "stash", cls: "shop" },
  slot: { icon: Cherry, label: "slot", cls: "hall" },
  bj: { icon: Spade, label: "bj", cls: "hall" },
  // 남이 앉아 있는 슬롯 기계·블랙잭 탁자: 구경
  slotSee: { icon: Eye, label: "watch", cls: "hall" },
  bjSee: { icon: Eye, label: "watch", cls: "hall" },
  tank: { icon: Fish, label: "act_tank", cls: "shop" },
  pat: { icon: HandHeart, label: "act_pat", cls: "pet" },
  full: { icon: Backpack, label: "act_full" },
  net: { icon: Bug, label: "act_net", cls: "net" },
  loot: { icon: PackageOpen, label: "act_loot", cls: "pick" },
  crate: { icon: PackageOpen, label: "act_crate", cls: "pick" },
  pick: { icon: Hand, label: "act_pick", cls: "pick" },
  party: { icon: UserPlus, label: "act_party", cls: "party" },
  place: { icon: Hammer, label: "act_place", cls: "pick" },
  placeNo: { icon: Hammer, label: "act_place", off: true },
  lift: { icon: PackageOpen, label: "act_lift", cls: "pick" },
  /** 배치 모드인데 놓을 것도 치울 것도 없을 때 (치우기와 같은 상자 아이콘) */
  edit: { icon: PackageOpen, label: "editMode", off: true },
  dig: { icon: Shovel, label: "act_dig", cls: "pick" },
  digNo: { icon: Shovel, label: "act_dig", off: true },
  none: { icon: Hand, label: "act_none", off: true },
  busy: { icon: FishingRod, label: "act_cast", off: true },
};

/** 시계를 누르면 시각이 보이는 시간 (ms) */
const CLOCK_SHOW = 3000;

/** 시계 글자: 하루 0 = 아침 7시 반 */
export function clockText(time: number): string {
  const min = Math.floor(((time / DAY_LEN) * 24 * 60 + DAY_START_HOUR * 60) / 10) * 10 % (24 * 60);
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
}

/** 위 시계·돈·미끼, 가방 칸 수, 행동 버튼 */
export function createHud(v: FishView) {
  let part = -1;
  let clock = "";
  let coins = -1;
  let bait = -1;
  let bag = "";
  let act = "";

  // 시계는 아이콘만: 누르면 시각을 잠깐 보인다
  let clockShut = 0;
  const showClock = (open: boolean) => {
    v.clockText.hidden = !open;
    v.clock.setAttribute("aria-expanded", String(open));
    clearTimeout(clockShut);
    if (open) clockShut = window.setTimeout(() => showClock(false), CLOCK_SHOW);
  };
  v.clock.onclick = () => showClock(v.clockText.hidden);

  return {
    /** 행동 버튼 바꾸기 (언어가 바뀌어도 다시) */
    setAct(kind: ActKind, force = false) {
      const key = `${kind}`;
      if (key === act && !force) return;
      act = key;
      const a = ACT[kind];
      v.act.className = `act ${a.cls ?? ""}`;
      v.act.disabled = !!a.off;
      v.actIcon.replaceChildren(iconEl(a.icon));
      v.actLabel.textContent = t()[a.label as "act_cast"];
    },
    refreshLang() {
      const k = act as ActKind;
      act = "";
      if (k) this.setAct(k);
    },
    /** shown: 보일 돈 (빙고 슬롯·블랙잭이 다 보이기 전에는 받은 돈을 아직 안 보인다) */
    update(time: number, save: Save, shown = save.coins) {
      const p = dayPart(time);
      if (p !== part) {
        part = p;
        v.clockIcon.replaceChildren(iconEl(DAY_ICONS[p]));
      }
      const c = clockText(time);
      if (c !== clock) v.clockText.textContent = clock = c;
      if (shown !== coins) {
        if (coins >= 0) bump(v.coinsPill, "bump");
        v.coins.textContent = String((coins = shown));
      }
      if (save.bait !== bait) {
        bait = save.bait;
        v.bait.hidden = bait <= 0;
        v.baitNum.textContent = String(bait);
      }
      const b = `${bagUsed(save)}/${save.bagMax}`;
      if (b !== bag) {
        v.bagCount.textContent = bag = b;
        v.bagCount.classList.toggle("full", bagFull(save));
      }
    },
  };
}
