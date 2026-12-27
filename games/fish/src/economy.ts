import { loadLootTimes, type LootTimes } from "./personalLoot";
import { freshDex, loadDex, type Dex } from "./dex";
import { freshStats, loadStats, noteSold, type Stats } from "./stats";
import { FEATS, featDone, featShown, givesTitle, loadFeats, loadTitle } from "./feats";
import { drawnOnly, GEAR_COUNT, GEAR_OWNED, GEAR_SLOTS, TICKET_GIFT, TICKET_PRICE, TICKETS_MAX, type TicketKind } from "./gacha";
import { HATS, OUTFITS } from "./shop";
import { BOAT_KINDS, RETIRED_BOATS, RETIRED_BOAT_TO, shipIndex } from "./boats";
import { DECO_HOLD, DECO_KINDS, GARDEN_DECO } from "./decos";
import { CROPS, CROP_HOLD } from "./crops";
import { addBond, BOND_FEED, BOND_MAX, cleanName, FOOD_HOLD, FOOD_PRICE, FOOD_SACK, isHungry, PET_KINDS, type Pet } from "./pets";
import { cleanNick } from "./nick";
import { BUGS, bugPrice } from "./bugs";
import { FINDS, findPrice } from "./finds";
import { priceOf, shineBonus, SPECIES, VARIANT_COUNT, variantBonus } from "./fishes";
import { freshQuests, loadQuests, type QuestState } from "./quests";
import { freshShip, loadShips, SHIP_COLORS, type ShipSave } from "./ships";
import { CONDITIONS, DETECTOR_PRICE, digPrice, DIGS, isDirty, isRelic } from "./digs";
import { loadBuried, type Buried } from "./digfield";
import { loadBjHand, type BjHand } from "./blackjack";
import { BOX_HOLD, BOX_KINDS, BOX_TOP, drawCoins, MONEY_BOX } from "./boxes";
import { hasGift, loadMailDone, type Letter, type MailDone } from "./mail";
import { BLUSH_COUNT, COLOR_COUNT, EYE_COUNT, HAIR_COUNT, SHAPE_COUNT, type Catch } from "./types";

/**
 * 돈·가방·상점 셈. 방 서버가 이걸로 계산하고 저장한다 (기기는 결과만 받아 보여 준다 → 기기에서 돈을 고쳐도 소용없음).
 * 화면(DOM) 없이 돈다.
 */

/** 장식품·씨앗·작물 수 (종류마다), 사료 남은 횟수 (food[0]): 가방과 창고가 같은 모양 */
export type Stock = { decos: number[]; seeds: number[]; produce: number[]; food: number[] };
/** 개인 창고: 물고기·곤충·주운 것 + 장식품·씨앗·작물 */
export type Stash = { items: Catch[] } & Stock;

/** 내 것: 돈, 가방, 창고, 낚싯대 단계, 미끼, 가진 머리 장식·쓴 것, 머리 모양·눈·볼·얼굴형 (지금 것) · 산 것들 (styles, 0번은 처음부터 있어 안 적는다), 가진 옷·입은 옷 (-1 기본 옷), 고른 색 (-1 자리 색), 산 배 (종류 번호) · 적용한 배 (-1 없음) · 꾸밀 수 있는 배(중형·대형)의 모양·소장·속도 (ships.ts), 가진 펫 · 데리고 다니는 펫 (종류 번호, -1 없음), 가방의 장식품·씨앗·작물 수 (Stock), 도감 (dex.ts), 기록 (stats.ts, 서버가 센다), 닉네임 ("" 아직 안 정함, nick.ts) */
export type Save = Stock & {
  coins: number;
  bag: Catch[];
  bagMax: number;
  stash: Stash;
  /** 창고 칸 수 (STASH_START 부터 STASH_STEP 칸씩) */
  stashMax: number;
  rod: number;
  bait: number;
  hats: number[];
  lootTimes: LootTimes;
  hat: number;
  hair: number;
  eye: number;
  blush: number;
  shape: number;
  styles: Record<StylePart, number[]>;
  outfits: number[];
  outfit: number;
  color: number;
  boats: number[];
  boat: number;
  ships: ShipSave[];
  pets: Pet[];
  pet: number;
  quests: QuestState;
  dex: Dex;
  stats: Stats;
  nick: string;
  /** 받은 업적 번호 · 단 칭호 (칭호를 준 업적 번호, -1 = 없음): feats.ts */
  feats: number[];
  title: number;
  /** 마지막으로 마을에서 나간 때 (서버 시각 ms, 0 = 없음): 꺼져 있던 동안은 펫이 배고파지지 않게 (pets.ts) */
  away: number;
  /** 금속탐지기 (0 없음 · 1 가짐 · 2 가졌지만 해제: 작은 버튼에 탐지기 모드가 안 나온다) · 내 땅에 묻힌 자리 (digfield.ts, 서버가 정한다) */
  detector: number;
  buried: Buried[];
  /** 금속탐지 다음 하루치가 묻히는 때 (ms, 한국·일본 자정) */
  digDay: number;
  /** 잠근 가방 칸 물건 (장식품·씨앗·작물·사료는 종류마다 "decos:3"처럼, 물고기·곤충·주운 것은 Catch.lock): 못 팔고 못 버린다 */
  locks: string[];
  /** 뽑기권 · 뽑은 낚싯대 모습과 쓰는 것 (-1 처음 낚싯대) · 뽑은 효과와 켠 것 (-1 없음): gacha.ts. 뽑은 옷·장식·머리·볼은 위의 칸에 같이 */
  tickets: number;
  /** 크리스마스 기계에서만 쓰는 이벤트 뽑기권 */
  xmasTickets: number;
  /** 첫 뽑기권 선물을 받았으면 1 (예전 저장은 불러올 때 받는다: loadedSave) */
  ticketGift: number;
  rodSkins: number[];
  rodSkin: number;
  fxs: number[];
  fx: number;
  /** 받은(선물이 없으면 읽은) 우편 번호 → 그 우편이 없어지는 때: mail.ts */
  mail: MailDone;
  /** 안 연 랜덤 상자 수 (종류마다): boxes.ts */
  boxes: number[];
  /** 침몰에서 번 돈을 받을 수 있는 만큼이 차오르기 시작한 때 (서버 시각 ms): wreckpay.ts */
  wreckFrom: number;
  /** 블랙잭 판 중인 것 (건 돈은 이미 뺐다, blackjack.ts). 끝나면 없다 */
  bj?: BjHand;
};

/** 옷가게에서 사는 머리 모양·눈·볼·얼굴형: 종류마다 번호 수 */
export type StylePart = "hair" | "eye" | "blush" | "shape";
export const STYLE_COUNT: Record<StylePart, number> = { hair: HAIR_COUNT, eye: EYE_COUNT, blush: BLUSH_COUNT, shape: SHAPE_COUNT };
export const STYLE_PARTS = Object.keys(STYLE_COUNT) as StylePart[];
/** 옷가게에서 파는 번호들 (뽑기 전용은 빼고) */
export const shopStyles = (part: StylePart): number[] => Array.from({ length: STYLE_COUNT[part] }, (_, i) => i).filter((i) => !drawnOnly(part, i));
/** 가졌나 (0번은 처음부터) */
export const ownsStyle = (s: Save, part: StylePart, id: number): boolean => id === 0 || s.styles[part].includes(id);

export const BAG_START = 20;
export const freshSave = (): Save => ({ coins: 0, bag: [], bagMax: BAG_START, stash: { items: [], decos: [], seeds: [], produce: [], food: [0] }, stashMax: STASH_START, rod: 0, bait: 3, hats: [], lootTimes: {}, hat: -1, hair: 0, eye: 0, blush: 0, shape: 0, styles: { hair: [], eye: [], blush: [], shape: [] }, outfits: [], outfit: -1, color: -1, boats: [], boat: -1, ships: loadShips(null), pets: [], pet: -1, decos: [], seeds: [], produce: [], food: [0], quests: freshQuests(), dex: freshDex(), stats: freshStats(), nick: "", feats: [], title: -1, away: 0, detector: 0, buried: [], digDay: 0, locks: [], tickets: TICKET_GIFT, xmasTickets: 0, ticketGift: 1, rodSkins: [], rodSkin: -1, fxs: [], fx: -1, mail: {}, boxes: BOX_KINDS.map(() => 0), wreckFrom: 0 });

const STOCK_KEYS = ["decos", "seeds", "produce", "food"] as const;
export type StockKey = (typeof STOCK_KEYS)[number];
const STOCK_HOLD: Record<StockKey, number> = { decos: DECO_HOLD, seeds: CROP_HOLD, produce: CROP_HOLD, food: FOOD_HOLD };
/** 씨앗은 한 칸에 12개까지 겹쳐 들고, 4개 묶음으로만 판다 */
export const SEED_STACK = 12;
export const SEED_PACK = 4;
/** 한 칸에 겹치는 수: 씨앗은 SEED_STACK 개, 사료는 한 봉투 (FOOD_SACK 번) */
const perSlot = (key: StockKey) => (key === "seeds" ? SEED_STACK : key === "food" ? FOOD_SACK : 1);
/** 한 종류 n 개가 차지하는 칸들의 개수 (씨앗·사료만 겹친다): 앞 칸부터 가득 */
export const stacksOf = (key: StockKey, n: number): number[] => {
  const per = perSlot(key);
  return Array.from({ length: Math.ceil(n / per) }, (_, j) => Math.min(per, n - j * per));
};
const slotsOf = (key: StockKey, n: number) => Math.ceil(n / perSlot(key));
const stockSlots = (st: Stock) => STOCK_KEYS.reduce((n, k) => n + st[k].reduce((a, c) => a + slotsOf(k, c), 0), 0);

/** 소모품 (씨앗·사료): 가방 칸을 안 쓰고 따로 USE_MAX 칸 (가방 창의 소모품 탭) */
export const USE_KEYS: readonly StockKey[] = ["seeds", "food"];
export const USE_MAX = 10;
const MAIN_KEYS = STOCK_KEYS.filter((k) => !USE_KEYS.includes(k));
const keySlots = (st: Stock, keys: readonly StockKey[]) => keys.reduce((n, k) => n + st[k].reduce((a, c) => a + slotsOf(k, c), 0), 0);

/** 가방 칸 (물고기·곤충·주운 것 + 장식품·작물) · 소모품 칸 (씨앗·사료) */
export const bagUsed = (s: Save): number => s.bag.length + keySlots(s, MAIN_KEYS);
export const bagFull = (s: Save): boolean => bagUsed(s) >= s.bagMax;
export const useUsed = (s: Save): number => keySlots(s, USE_KEYS);
export const useFull = (s: Save): boolean => useUsed(s) >= USE_MAX;
/** 그 종류가 쓰는 칸: 쓴 수 · 상한 */
const roomOf = (s: Save, key: StockKey) => (USE_KEYS.includes(key) ? { used: useUsed(s), max: USE_MAX } : { used: bagUsed(s), max: s.bagMax });
/** 가방에 이 씨앗 k 개가 더 들어가나 (같은 씨앗 칸에 겹치고 남으면 새 소모품 칸) */
export const seedFits = (s: Save, crop: number, k: number): boolean => {
  const n = s.seeds[crop] ?? 0;
  return n + k <= CROP_HOLD && useUsed(s) - slotsOf("seeds", n) + slotsOf("seeds", n + k) <= USE_MAX;
};

/** 가방·창고 칸 i 가 무엇인지: 물고기·곤충·주운 것 다음 장식품 → 씨앗 → 작물 → 사료 (창에 그리는 순서와 같다). n: 그 칸에 든 개수 */
function slotOf(items: Catch[], st: Stock, i: unknown): { item: number } | StockSlot | null {
  if (typeof i !== "number" || !Number.isInteger(i) || i < 0) return null;
  if (i < items.length) return { item: i };
  let left = i - items.length;
  for (const key of STOCK_KEYS) {
    for (let id = 0; id < st[key].length; id++) {
      const stacks = stacksOf(key, st[key][id] ?? 0);
      if (left < stacks.length) return { key, id, n: stacks[left] };
      left -= stacks.length;
    }
  }
  return null;
}

export const itemPrice = (c: Catch) => (c.dig ? digPrice(c) : c.find ? findPrice(c.sp, c.size) : c.bug ? bugPrice(c.sp, c.size) : priceOf(c.sp, c.size) + variantBonus(c.sp, c.v) + shineBonus(c.sp, c.shine));

/** 낚싯대: 다음 단계 값, 단계마다 더 멀리 던짐 */
const ROD_PRICE = [400, 1500, 5000];
export const ROD_RANGE = 25;
export const BAG_STEP = 10;
const BAG_PRICE = [300, 900, 2500];
export const BAIT_PACK = 5;
const BAIT_PRICE = 50;
/** 머리 장식 값 · 옷 값 (이름은 shop.ts, 머리 모양 수는 kid.ts) */
export const HAT_PRICE = [
  200, 350, 600, 900, 3000, 500, 400, 300, 1500, 700,
  undefined, undefined, undefined, undefined, undefined, // 10~14 크리스마스 선물 전용
  3200, 2100, 2400, 1500, 800, 1400,
  undefined, undefined, undefined, undefined, // 21~24 업적 보상 전용 (feats.ts)
  undefined, undefined, undefined, // 25~27 우주 뽑기 전용 (gacha.ts)
  undefined, undefined, undefined, // 28~30 대마법사 뽑기 전용
  undefined, undefined, // 31~32 크리스마스 뽑기 전용
];
/** 머리 모양·눈·볼·얼굴형 하나 값 (한 번 사면 계속 가진다) */
export const STYLE_PRICE = 500;
export const OUTFIT_PRICE = [
  300, 600, 800, 700, 1500, 2000, 900, 500,
  4000, 3000, 2400, 2600, 3500, 1200, 1800, 4000, 900, 2000, 1600,
  undefined, undefined, undefined, // 19~21 우주 뽑기 전용 (gacha.ts)
  undefined, undefined, // 22~23 대마법사 뽑기 전용
  undefined, undefined, undefined, undefined, // 24~27 크리스마스 뽑기 전용
];
const BAG_MAX = BAG_START + BAG_STEP * BAG_PRICE.length;
const BAIT_MAX = 99;
export const COINS_MAX = 9_999_999;

export type Goods = { kind: "rod" } | { kind: "bag" } | { kind: "stash" } | { kind: "bait" } | { kind: "food" } | { kind: "detector" } | { kind: "ticket"; ticket: TicketKind } | { kind: "hat"; hat: number } | { kind: "outfit"; outfit: number } | { kind: "style"; part: StylePart; id: number } | { kind: "boat"; boat: number } | { kind: "pet"; pet: number } | { kind: "deco"; deco: number } | { kind: "seed"; crop: number };

/** 값 (null = 더 살 수 없음, 머리 장식·옷·머리 모양·얼굴·배·펫은 이미 있으면 0) */
export function goodsPrice(s: Save, g: Goods): number | null {
  if (g.kind === "seed") return CROPS[g.crop] && seedFits(s, g.crop, SEED_PACK) ? CROPS[g.crop].seed * SEED_PACK : null;
  if (g.kind === "rod") return ROD_PRICE[s.rod] ?? null;
  if (g.kind === "food") return stockFits(s, { key: "food", id: 0, n: FOOD_SACK }, useUsed(s), USE_MAX, FOOD_HOLD) ? FOOD_PRICE : null;
  if (g.kind === "bag") return BAG_PRICE[(s.bagMax - BAG_START) / BAG_STEP] ?? null;
  if (g.kind === "stash") return s.stashMax + STASH_STEP <= STASH_BUY_MAX ? STASH_PRICE : null;
  if (g.kind === "bait") return s.bait + BAIT_PACK > BAIT_MAX ? null : BAIT_PRICE;
  if (g.kind === "detector") return s.detector ? 0 : DETECTOR_PRICE;
  if (g.kind === "ticket") return s[g.ticket] >= TICKETS_MAX ? null : TICKET_PRICE[g.ticket];
  if (g.kind === "outfit") return s.outfits.includes(g.outfit) ? 0 : (OUTFIT_PRICE[g.outfit] ?? null);
  if (g.kind === "style") return ownsStyle(s, g.part, g.id) ? 0 : drawnOnly(g.part, g.id) ? null : STYLE_PRICE;
  if (g.kind === "boat") return s.boats.includes(g.boat) ? 0 : RETIRED_BOATS.includes(g.boat) ? null : (BOAT_KINDS[g.boat]?.price ?? null);
  if (g.kind === "deco") return bagFull(s) || (s.decos[g.deco] ?? 0) >= DECO_HOLD ? null : (DECO_KINDS[g.deco]?.price ?? null);
  if (g.kind === "pet") return s.pets.some((p) => p.kind === g.pet) ? 0 : (PET_KINDS[g.pet]?.price ?? null);
  return s.hats.includes(g.hat) ? 0 : (HAT_PRICE[g.hat] ?? null);
}

/** 사기. 산 머리 장식·옷·머리 모양·얼굴은 바로 쓴다/입는다. 배는 가지기만 한다 (띄우기는 배 가게에서). 산 펫은 바로 데리고 다닌다 (now: 먹은 때로) */
export function buy(s: Save, g: Goods, now = 0, rand: () => number = Math.random): boolean {
  const price = goodsPrice(s, g);
  if (price === null || price === 0 || s.coins < price) return false;
  s.coins -= price;
  if (g.kind === "rod") s.rod++;
  else if (g.kind === "bag") s.bagMax += BAG_STEP;
  else if (g.kind === "stash") s.stashMax += STASH_STEP;
  else if (g.kind === "bait") s.bait += BAIT_PACK;
  else if (g.kind === "food") s.food[0] += FOOD_SACK;
  else if (g.kind === "detector") s.detector = 1;
  else if (g.kind === "ticket") s[g.ticket]++;
  else if (g.kind === "boat") {
    s.boats.push(g.boat);
    s.boat = g.boat;
    // 처음 산 중형·대형 선박은 선체색·선실색이 제각각 (서버가 한 번 정해 저장한다: 마을 계산에 쓰는 씨앗 값이 아니다)
    const i = shipIndex(g.boat);
    if (i >= 0) {
      const ship = freshShip();
      const n = SHIP_COLORS.length;
      ship.look.color = Math.floor(rand() * n) % n;
      ship.look.roof = (ship.look.color + 1 + (Math.floor(rand() * (n - 1)) % (n - 1))) % n;
      s.ships[i] = ship;
    }
  }
  else if (g.kind === "deco") s.decos[g.deco] = (s.decos[g.deco] ?? 0) + 1;
  else if (g.kind === "seed") s.seeds[g.crop] = (s.seeds[g.crop] ?? 0) + SEED_PACK;
  else if (g.kind === "pet") {
    s.pets.push({ kind: g.pet, name: "", fed: now, bond: 0 });
    s.pet = g.pet;
  }
  else if (g.kind === "outfit") {
    s.outfits.push(g.outfit);
    s.outfit = g.outfit;
  } else if (g.kind === "style") {
    s.styles[g.part].push(g.id);
    s[g.part] = g.id;
  } else {
    s.hats.push(g.hat);
    s.hat = g.hat;
  }
  return true;
}

/** 다시 들어옴: 꺼져 있던 동안 (나간 때 ~ now) 만큼 펫들의 먹은 때를 뒤로 민다 (접속해 있는 동안만 배고파지게). 바뀌었으면 true */
export function shiftFed(s: Save, now: number): boolean {
  const off = s.away > 0 ? now - s.away : 0;
  s.away = 0;
  if (off <= 0) return false;
  for (const p of s.pets) if (p.fed > 0) p.fed = Math.min(now, p.fed + off);
  return true;
}

/** 데리고 다니는 배고픈 펫에게 사료 한 번 (사료가 없거나 배부르면 false). now: 먹은 때 (서버 시각) */
export function feedPet(s: Save, now: number): boolean {
  const pet = s.pets.find((p) => p.kind === s.pet);
  if (!pet || !isHungry(pet, now) || (s.food[0] ?? 0) <= 0) return false;
  s.food[0]--;
  pet.fed = now;
  addBond(pet, BOND_FEED);
  return true;
}

/** 개인 창고 (팔지 않고 모아 두는 곳, 나만 보고 나만 꺼낸다) 칸 수: 처음 STASH_START, 돈으로 STASH_STEP 칸에 STASH_PRICE 씩 STASH_BUY_MAX 까지.
 * 그 위 STASH_CAP 까지는 나중에 과금으로 열 자리 (저장은 받아 둔다) */
export const STASH_START = 30;
export const STASH_STEP = 5;
export const STASH_PRICE = 5000;
export const STASH_BUY_MAX = 100;
const STASH_CAP = 200;
export const stashUsed = (s: Save): number => s.stash.items.length + stockSlots(s.stash);
export const stashFull = (s: Save): boolean => stashUsed(s) >= s.stashMax;

/** 칸 하나 (씨앗은 겹친 개수 다) 를 from → to 로. 받는 쪽 칸 수가 max 를 넘거나 그 종류를 더 못 들면 false */
/** 장식품·씨앗·작물 한 칸 (씨앗은 그 칸에 겹친 n 개) */
export type StockSlot = { key: StockKey; id: number; n: number };

/** to 에 slot 만큼 더 넣을 수 있나 (그 종류 상한, 칸 수 상한) */
const stockFits = (to: Stock, slot: StockSlot, used: number, max: number, hold: number) => {
  const had = to[slot.key][slot.id] ?? 0;
  return had + slot.n <= hold && used - slotsOf(slot.key, had) + slotsOf(slot.key, had + slot.n) <= max;
};

function moveStock(from: Stock, to: Stock, slot: StockSlot, used: number, max: number, hold: number): boolean {
  if (!stockFits(to, slot, used, max, hold)) return false;
  from[slot.key][slot.id] -= slot.n;
  to[slot.key][slot.id] = (to[slot.key][slot.id] ?? 0) + slot.n;
  return true;
}

/** 가방 칸 i → 창고 (창고가 꽉 차면 false) */
export function stashPut(s: Save, i: unknown): boolean {
  const slot = slotOf(s.bag, s, i);
  if (!slot) return false;
  if ("item" in slot) {
    if (stashFull(s)) return false;
    s.stash.items.push(...s.bag.splice(slot.item, 1));
    return true;
  }
  return moveStock(s, s.stash, slot, stashUsed(s), s.stashMax, Infinity);
}

/** 창고 칸 i → 가방 (가방이 꽉 차거나 그 종류를 더 못 들면 false) */
export function stashTake(s: Save, i: unknown): boolean {
  const slot = slotOf(s.stash.items, s.stash, i);
  if (!slot) return false;
  if ("item" in slot) {
    if (bagFull(s)) return false;
    s.bag.push(...s.stash.items.splice(slot.item, 1));
    return true;
  }
  const room = roomOf(s, slot.key);
  return moveStock(s.stash, s, slot, room.used, room.max, STOCK_HOLD[slot.key]);
}

/** 버린 것을 버린 사람만 다시 주울 수 있는 시간 (초) · 한 사람이 그렇게 남겨 두는 수 */
export const DROP_BACK = 5;
export const DROP_BACK_MAX = 8;

/** 잠근 장식품·씨앗·작물·사료 종류 이름표 */
export const lockKey = (key: StockKey, id: number) => `${key}:${id}`;
const LOCKS_MAX = DECO_KINDS.length + CROPS.length * 2 + 1;
/** 가방 칸 i 가 잠겼나 */
export function slotLocked(s: Save, i: unknown): boolean {
  const slot = slotOf(s.bag, s, i);
  if (!slot) return false;
  return "item" in slot ? !!s.bag[slot.item].lock : s.locks.includes(lockKey(slot.key, slot.id));
}

/** 가방 칸 i 잠그기·풀기 (장식품·씨앗·작물·사료는 그 종류 전부) */
export function toggleLock(s: Save, i: unknown): boolean {
  const slot = slotOf(s.bag, s, i);
  if (!slot) return false;
  if ("item" in slot) {
    const c = s.bag[slot.item];
    if (c.lock) delete c.lock;
    else c.lock = true;
    return true;
  }
  const key = lockKey(slot.key, slot.id);
  s.locks = s.locks.includes(key) ? s.locks.filter((k) => k !== key) : [...s.locks, key];
  return true;
}

/** 가방 칸 i 버리기 (씨앗은 그 칸에 겹친 것 다) → 버린 것 (물고기·곤충·주운 것, 또는 장식품·씨앗·작물 칸. null: 없는 칸 · 잠긴 칸) */
export function dropItem(s: Save, i: unknown): Catch | StockSlot | null {
  const slot = slotOf(s.bag, s, i);
  if (!slot || slotLocked(s, i)) return null;
  if ("item" in slot) return s.bag.splice(slot.item, 1)[0];
  s[slot.key][slot.id] -= slot.n;
  return slot;
}

/** 버린 것을 다시 가방에 (가방이 꽉 차거나 그 종류를 더 못 들면 false) */
export function undropItem(s: Save, item: Catch | StockSlot): boolean {
  if ("key" in item) {
    const room = roomOf(s, item.key);
    if (!stockFits(s, item, room.used, room.max, STOCK_HOLD[item.key])) return false;
    s[item.key][item.id] = (s[item.key][item.id] ?? 0) + item.n;
    return true;
  }
  if (bagFull(s)) return false;
  s.bag.push(item);
  return true;
}

/**
 * 우편 받기 (서버): 선물을 주고 받은 번호를 같이 적는다 (선물이 없으면 읽음만).
 * 돈·뽑기권·상자가 상한을 넘으면 선물이 깎이니 안 준다 ("full": 쓰고 나서 다시)
 */
export function takeMail(s: Save, l: Letter): "ok" | "done" | "full" {
  if (Object.hasOwn(s.mail, l.id)) return "done";
  if (hasGift(l)) {
    const boxes = l.boxes ?? 0;
    if ((l.coins && s.coins + l.coins > COINS_MAX) || (l.tickets && s.tickets + l.tickets > TICKETS_MAX) || (boxes && s.boxes[MONEY_BOX] + boxes > BOX_HOLD)) return "full";
    s.coins += l.coins;
    s.tickets += l.tickets;
    s.boxes[MONEY_BOX] += boxes;
  }
  s.mail[l.id] = l.until;
  return "ok";
}

/** 상자를 열 수 있나: 가졌고, 가장 큰 돈이 나와도 들어간다 (다시 눌러 새로 뽑지 못하게) */
export const canOpenBox = (s: Save, kind: number): boolean => Number.isInteger(kind) && s.boxes[kind] > 0 && s.coins + BOX_TOP <= COINS_MAX;
/** 상자 하나 열기 (서버): 나온 돈 (못 열면 null) */
export function openBox(s: Save, kind: number, rnd: () => number = Math.random): number | null {
  if (!canOpenBox(s, kind)) return null;
  s.boxes[kind]--;
  const coins = drawCoins(rnd);
  s.coins += coins;
  return coins;
}

/** 업적 받기 (서버): 다 했고 아직 안 받은 것만 (단계 업적은 앞 단계를 받은 뒤), 보상(냥 · 머리 장식, 칭호는 받은 업적으로 가진다)을 준다 */
export function takeFeat(s: Save, id: number): boolean {
  const f = Number.isInteger(id) ? FEATS[id] : undefined;
  if (!f || s.feats.includes(id) || !featShown(s, id) || !featDone(s, id)) return false;
  const r = f.reward;
  if ("coins" in r) s.coins = Math.min(s.coins + r.coins, COINS_MAX);
  else if ("hat" in r && !s.hats.includes(r.hat)) s.hats.push(r.hat);
  s.feats.push(id);
  return true;
}

/** 칭호 달기 (받은 칭호 업적 번호, -1 = 떼기) */
export function wearTitle(s: Save, id: number): boolean {
  if (id !== -1 && !(s.feats.includes(id) && givesTitle(id))) return false;
  s.title = id;
  return true;
}

// ---------- 밖에서 온 값 검사 (서버) ----------
const int = (v: unknown, lo: number, hi: number): number | null =>
  typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi ? v : null;

function isShopHat(id: unknown): id is number {
  return typeof id === "number" && Number.isInteger(id) && HAT_PRICE[id] !== undefined;
}
function isShopOutfit(id: unknown): id is number {
  return typeof id === "number" && Number.isInteger(id) && OUTFIT_PRICE[id] !== undefined;
}

/** 물건 하나가 말이 되나 */
export function parseGoods(v: unknown): Goods | null {
  const g = v as Goods | null;
  if (!g || typeof g !== "object") return null;
  if (g.kind === "rod" || g.kind === "bag" || g.kind === "stash" || g.kind === "bait" || g.kind === "food" || g.kind === "detector") return { kind: g.kind };
  if (g.kind === "ticket" && (g.ticket === "tickets" || g.ticket === "xmasTickets")) return { kind: "ticket", ticket: g.ticket };
  if (g.kind === "seed" && int(g.crop, 0, CROPS.length - 1) !== null) return { kind: "seed", crop: g.crop };
  if (g.kind === "hat" && isShopHat(g.hat)) return { kind: "hat", hat: g.hat };
  if (g.kind === "outfit" && isShopOutfit(g.outfit)) return { kind: "outfit", outfit: g.outfit };
  if (g.kind === "style" && STYLE_PARTS.includes(g.part) && shopStyles(g.part).includes(g.id)) return { kind: "style", part: g.part, id: g.id };
  if (g.kind === "boat" && int(g.boat, 0, BOAT_KINDS.length - 1) !== null) return { kind: "boat", boat: g.boat };
  if (g.kind === "deco" && int(g.deco, 0, DECO_KINDS.length - 1) !== null) return { kind: "deco", deco: g.deco };
  if (g.kind === "pet" && int(g.pet, 0, PET_KINDS.length - 1) !== null) return { kind: "pet", pet: g.pet };
  return null;
}

/** 가방에 든 것 하나가 말이 되나 (크기는 그 종 범위 안) */
function parseCatch(v: unknown): Catch | null {
  const c = v as Catch | null;
  if (!c || typeof c !== "object") return null;
  if (c.dig) {
    const sp = int(c.sp, 0, DIGS.length - 1);
    if (sp === null) return null;
    const out: Catch = { sp, size: 0, dig: true };
    const cond = int(c.cond, 0, CONDITIONS.length - 1);
    if (cond !== null && isRelic(out)) out.cond = cond;
    if (c.lock === true) out.lock = true;
    return out;
  }
  const list = c.find ? FINDS : c.bug ? BUGS : SPECIES;
  const sp = int(c.sp, 0, list.length - 1);
  if (sp === null) return null;
  const size = int(c.size, list[sp].min, list[sp].max);
  if (size === null) return null;
  const lock = c.lock === true ? { lock: true as const } : {};
  if (c.find) return { sp, size, find: true, ...lock };
  if (c.bug) return { sp, size, bug: true, ...lock };
  const out: Catch = { sp, size, ...lock };
  const variant = int(c.v, 1, VARIANT_COUNT - 1);
  if (variant !== null) out.v = variant;
  if (c.shine === true) out.shine = true;
  return out;
}

/** 예전 기기 저장 옮기기: 말이 되는 값만, 범위 안으로 */
export function importSave(v: unknown): Save {
  const r = (v ?? {}) as Partial<Record<keyof Save, unknown>>;
  const s = freshSave();
  s.coins = int(r.coins, 0, COINS_MAX) ?? 0;
  s.rod = int(r.rod, 0, ROD_PRICE.length) ?? 0;
  s.bait = int(r.bait, 0, BAIT_MAX) ?? s.bait;
  const bagMax = int(r.bagMax, BAG_START, BAG_MAX);
  s.bagMax = bagMax !== null && (bagMax - BAG_START) % BAG_STEP === 0 ? bagMax : BAG_START;
  if (Array.isArray(r.hats)) s.hats = [...new Set(r.hats.filter(isShopHat))];
  const hat = int(r.hat, -1, HAT_PRICE.length - 1);
  s.hat = hat !== null && (hat < 0 || s.hats.includes(hat)) ? hat : -1;
  const styles = r.styles as Partial<Record<StylePart, unknown>> | undefined;
  for (const part of STYLE_PARTS) {
    const shop = shopStyles(part);
    const now = r[part] as number;
    s[part] = shop.includes(now) ? now : 0;
    const had = styles?.[part];
    // 바꿀 때마다 돈을 내던 예전 저장: 지금 하고 있는 것은 산 것으로
    const own = [...(Array.isArray(had) ? had : []), s[part]].filter((id) => id !== 0 && shop.includes(id)) as number[];
    s.styles[part] = [...new Set(own)];
  }
  if (Array.isArray(r.outfits)) s.outfits = [...new Set(r.outfits.filter(isShopOutfit))];
  const outfit = int(r.outfit, -1, OUTFIT_PRICE.length - 1);
  s.outfit = outfit !== null && (outfit < 0 || s.outfits.includes(outfit)) ? outfit : -1;
  s.color = int(r.color, -1, COLOR_COUNT - 1) ?? -1;
  if (Array.isArray(r.boats)) s.boats = [...new Set(r.boats.filter((b) => int(b, 0, BOAT_KINDS.length - 1) !== null) as number[])];
  // 없앤 배(고래호·대형 선박)는 중형 선박으로 바꿔 준다
  if (s.boats.some((b) => RETIRED_BOATS.includes(b))) {
    s.boats = s.boats.filter((b) => !RETIRED_BOATS.includes(b));
    if (!s.boats.includes(RETIRED_BOAT_TO)) s.boats.push(RETIRED_BOAT_TO);
  }
  let boat = int(r.boat, -1, BOAT_KINDS.length - 1);
  if (boat !== null && RETIRED_BOATS.includes(boat)) boat = RETIRED_BOAT_TO;
  s.boat = boat !== null && s.boats.includes(boat) ? boat : -1;
  if (Array.isArray(r.pets)) {
    for (const v of r.pets as Partial<Pet>[]) {
      const kind = int(v?.kind, 0, PET_KINDS.length - 1);
      if (kind === null || s.pets.some((p) => p.kind === kind)) continue;
      s.pets.push({ kind, name: cleanName(v.name) ?? "", fed: typeof v.fed === "number" && Number.isFinite(v.fed) ? v.fed : 0, bond: int(v.bond, 0, BOND_MAX) ?? 0 });
    }
  }
  if (Array.isArray(r.decos)) s.decos = DECO_KINDS.slice(0, GARDEN_DECO).map((_, i) => int((r.decos as unknown[])[i], 0, DECO_HOLD) ?? 0);
  const pet = int(r.pet, -1, PET_KINDS.length - 1);
  s.pet = pet !== null && s.pets.some((p) => p.kind === pet) ? pet : -1;
  if (Array.isArray(r.bag)) s.bag = r.bag.slice(0, s.bagMax).map(parseCatch).filter((c): c is Catch => !!c);
  return s;
}

/** 저장해 둔 것을 다시 읽을 때 (모양이 바뀌었어도 깨지지 않게) */
export function loadedSave(v: unknown): Save {
  const save = importSave(v);
  const stored = v as Partial<Save> | null;
  const counts = (values: unknown, n: number, cap: number) =>
    Array.from({ length: n }, (_, i) => Array.isArray(values) ? int(values[i], 0, cap) ?? 0 : 0);
  save.decos = counts(stored?.decos, DECO_KINDS.length, DECO_HOLD);
  save.seeds = counts(stored?.seeds, CROPS.length, CROP_HOLD);
  save.produce = counts(stored?.produce, CROPS.length, CROP_HOLD);
  save.food = counts(stored?.food, 1, FOOD_HOLD);
  save.boxes = counts(stored?.boxes, BOX_KINDS.length, BOX_HOLD);
  // 이벤트·업적·뽑기 물건과 재수령 시각은 서버 저장에서만 복원한다. 옛 기기 저장 가져오기는 판매품만 허용.
  save.lootTimes = loadLootTimes(stored?.lootTimes);
  const owned = stored?.hats;
  if (Array.isArray(owned)) {
    save.hats = [...new Set(owned.filter(id => int(id, 0, HATS.length - 1) !== null))];
    const equipped = stored?.hat;
    if (equipped !== undefined && save.hats.includes(equipped)) save.hat = equipped;
  }
  const ids = (list: unknown, lo: number, n: number) => (Array.isArray(list) ? [...new Set(list.filter((id): id is number => int(id, lo, n - 1) !== null))] : []);
  save.outfits = ids(stored?.outfits, 0, OUTFITS.length);
  if (save.outfits.includes(stored?.outfit as number)) save.outfit = stored!.outfit!;
  for (const part of STYLE_PARTS) {
    // 예전 저장에서 산 것으로 쳐 준 것(importSave)에 뽑은 것을 더한다
    save.styles[part] = [...new Set([...save.styles[part], ...ids(stored?.styles?.[part], 1, STYLE_COUNT[part])])];
    if (save.styles[part].includes(stored?.[part] as number)) save[part] = stored![part]!;
  }
  save.tickets = Math.min(TICKETS_MAX, (int(stored?.tickets, 0, TICKETS_MAX) ?? 0) + (stored?.ticketGift === 1 ? 0 : TICKET_GIFT));
  save.xmasTickets = int(stored?.xmasTickets, 0, TICKETS_MAX) ?? 0;
  for (const slot of GEAR_SLOTS) {
    const mine = (save[GEAR_OWNED[slot]] = ids(stored?.[GEAR_OWNED[slot]], 0, GEAR_COUNT[slot]));
    if (mine.includes(stored?.[slot] as number)) save[slot] = stored![slot]!;
  }
  save.quests = loadQuests(stored?.quests);
  save.dex = loadDex(stored?.dex);
  save.stats = loadStats(stored?.stats, save.dex);
  save.ships = loadShips(stored?.ships);
  // 닉네임은 서버 저장에서만 (예전 기기 저장 가져오기로는 못 정한다: 겹침을 안 거쳐서)
  save.nick = cleanNick(stored?.nick) ?? "";
  // 업적은 서버 저장에서만 (받을 때 서버가 조건을 다시 센다)
  save.feats = loadFeats(stored?.feats);
  save.title = loadTitle(stored?.title, save.feats);
  // 나간 때는 서버 저장에서만 (서버가 나갈 때 적는다)
  save.away = typeof stored?.away === "number" && Number.isFinite(stored.away) && stored.away > 0 ? stored.away : 0;
  save.wreckFrom = typeof stored?.wreckFrom === "number" && Number.isFinite(stored.wreckFrom) && stored.wreckFrom > 0 ? stored.wreckFrom : 0;
  // 탐지기 · 묻힌 자리는 서버 저장에서만 (빈 자리는 서버가 들어올 때 채운다)
  save.detector = stored?.detector === 1 || stored?.detector === 2 ? stored.detector : 0;
  save.buried = save.detector ? loadBuried(stored?.buried) : [];
  const digDay = stored?.digDay;
  save.digDay = save.detector && typeof digDay === "number" && Number.isFinite(digDay) && digDay > 0 ? Math.round(digDay) : 0;
  // 받은 우편은 서버 저장에서만
  save.mail = loadMailDone(stored?.mail);
  // 블랙잭 판 중인 것은 서버 저장에서만
  const bj = loadBjHand(stored?.bj);
  if (bj) save.bj = bj;
  // 창고 칸 수는 서버 저장에서만
  const stashMax = int(stored?.stashMax, STASH_START, STASH_CAP);
  save.stashMax = stashMax !== null && (stashMax - STASH_START) % STASH_STEP === 0 ? stashMax : STASH_START;
  // 잠금은 서버 저장에서만 (있는 종류 이름표만)
  const lockKeys = new Set([...DECO_KINDS.map((_, i) => lockKey("decos", i)), ...CROPS.flatMap((_, i) => [lockKey("seeds", i), lockKey("produce", i)]), lockKey("food", 0)]);
  save.locks = Array.isArray(stored?.locks) ? [...new Set(stored.locks.filter((k): k is string => typeof k === "string" && lockKeys.has(k)))].slice(0, LOCKS_MAX) : [];
  const cap = save.stashMax;
  const stash = stored?.stash as Partial<Stash> | undefined;
  save.stash = {
    items: Array.isArray(stash?.items) ? stash.items.slice(0, cap).map(parseCatch).filter((c): c is Catch => !!c) : [],
    decos: counts(stash?.decos, DECO_KINDS.length, cap),
    seeds: counts(stash?.seeds, CROPS.length, cap * SEED_STACK),
    produce: counts(stash?.produce, CROPS.length, cap),
    food: counts(stash?.food, 1, cap * FOOD_SACK),
  };
  return save;
}

export type StockKind = "structure" | "seed" | "produce" | "food";
/** 칸 종류 → 저장 칸 이름 (사료는 팔지 않는다: saleStock 에 없다) */
export const STOCK_KEY: Record<StockKind, StockKey> = { structure: "decos", seed: "seeds", produce: "produce", food: "food" };
/** 팔기 (냥이 상점·잡화점 같음): 가방의 물고기·곤충·주운 것 번호 + 장식품·씨앗·작물 종류마다 개수 */
export type Sale = { catches: number[]; stock: { kind: StockKind; id: number; count: number }[] };
/** 장식품·씨앗·작물 파는 값 */
export const saleStock = (s: Save) => [
  { kind: "structure", counts: s.decos, prices: DECO_KINDS.map((d) => Math.floor(d.price / 2)) },
  { kind: "seed", counts: s.seeds, prices: CROPS.map((c) => Math.floor(c.seed / 2)) },
  { kind: "produce", counts: s.produce, prices: CROPS.map((c) => c.sale) },
] as const;

export function sellItems(s: Save, sale: Sale): boolean {
  if (!Array.isArray(sale.catches) || sale.catches.length > s.bag.length ||
      !Array.isArray(sale.stock) || sale.stock.length > DECO_KINDS.length + CROPS.length * 2) return false;
  const catches = new Set(sale.catches);
  if (catches.size !== sale.catches.length) return false;
  let total = 0;
  for (const i of catches) {
    if (int(i, 0, s.bag.length - 1) === null) return false;
    // 감정 전 유물 · 잠근 것은 못 판다
    if ((s.bag[i].dig && isDirty(s.bag[i])) || s.bag[i].lock) return false;
    total += itemPrice(s.bag[i]);
  }
  const groups = saleStock(s);
  const used = new Set<string>();
  const changes: { counts: number[]; id: number; count: number }[] = [];
  for (const item of sale.stock) {
    if (!item || typeof item !== "object") return false;
    const group = groups.find((g) => g.kind === item.kind);
    if (!group || int(item.id, 0, group.prices.length - 1) === null ||
        int(item.count, 1, group.counts[item.id] ?? 0) === null) return false;
    const key = `${item.kind}:${item.id}`;
    if (used.has(key) || s.locks.includes(lockKey(STOCK_KEY[item.kind], item.id))) return false;
    used.add(key);
    changes.push({ counts: group.counts, id: item.id, count: item.count });
    total += group.prices[item.id] * item.count;
  }
  if (total <= 0 || s.coins + total > COINS_MAX) return false;
  s.bag = s.bag.filter((_, i) => !catches.has(i));
  for (const { counts, id, count } of changes) counts[id] -= count;
  s.coins += total;
  noteSold(s.stats, total);
  return true;
}
