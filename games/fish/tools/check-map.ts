/**
 * 맵 검사 (pnpm check): 섬·길·물건을 바꾼 뒤 깨진 데가 없나 숫자로 확인한다. 하나라도 실패하면 끝 코드 1.
 * 화면 모양(그림이 사라짐·어색함)과 속도는 못 본다: 그건 화면으로 확인한다.
 * 새로 지킬 것이 생기면 아래에 check(...) 한 줄을 늘린다.
 */
import {
  BOULDERS, BREAKWATER, HEADLAND, inPoly, LAWN, NORTH_PIER, OLD_TREE, onIsland, polyDist, SAFE, WRECK,
} from "../src/island";
import { CHRISTMAS, claimLoot, lootReady } from "../src/personalLoot";
import { CLOCK_OFFSET, DAY_LEN, DAY_START_HOUR, FISH_COUNT, FISH_SCHOOL, HOUR, schoolFor, WALK_SPEED } from "../src/types";
import { DEX_MOVES, freshDex, noteDex } from "../src/dex";
import { findsAt, FINDS } from "../src/finds";
import { COLOR_PALETTES, fishShine, fishVariant, SIZE_BANDS, sizeRatio, SPECIES, speciesShares, type Zone } from "../src/fishes";
import { MASTER_FROM, PERK_FROM, RANK_NEED, rankCatch, rankOf, rankScore, sizeUp, SKILLS, tierUpTo } from "../src/rank";
import { freshStats, noteStats } from "../src/stats";
import { drawnOnly } from "../src/gacha";
import { FEAT_HATS, FEATS, featShown, featsReady, givesTitle } from "../src/feats";
import { PALETTE_COUNT } from "../src/fishart";
import { BUGS } from "../src/bugs";
import { importSave, itemPrice, parseGoods, bagUsed, buy, DROP_BACK, feedPet, shiftFed, freshSave, goodsPrice, loadedSave, sellItems, HAT_PRICE, OUTFIT_PRICE, ownsStyle, shopStyles, STYLE_COUNT, STYLE_PARTS, STYLE_PRICE, takeFeat, wearTitle, STASH_BUY_MAX, STASH_PRICE, STASH_START, STASH_STEP, stashPut, stashTake, useUsed, USE_MAX, seedFits, toggleLock, dropItem, SEED_STACK } from "../src/economy";
import { addBond, BOND_FEED, BOND_MAX, BOND_NEED, BOND_PAT_GAP, bondLevel, FOOD_PRICE, FOOD_SACK, HUNGRY_AFTER } from "../src/pets";
import { HATS, OUTFITS } from "../src/shop";
import { canPlace, FURN_DECO } from "../src/decos";
import { BOAT_WAIT, boatFits, boatsTouch, canBoard, deckWorld, freeBerth, hullBox, kindOf, launchSpot, LIFEBOAT, lifeboatSpot, RETIRED_BOATS, RETIRED_BOAT_TO } from "../src/boats";
import { createVillage } from "../src/village";
import { checkDig } from "./check-dig";
import { checkGacha } from "./check-gacha";
import { checkSlot } from "./check-slot";
import { checkHaunt } from "./check-haunt";
import { checkBlackjack } from "./check-blackjack";
import { hullDesigns } from "../src/shiphull";
import { DOOR_X, WHALE_HULL } from "../src/shipgeom";
import { cabinDesigns } from "../src/shipcabin";
import { furnLift, furnPlace, tankPut, tankTake } from "../src/cabin";
import { dressShip, FLOOR2_PRICE, FLOOR_DY, FURN, loadShips, lookCost, lookPrice, ROOM_CELL, ROOM_STEPS, shipRoom, SPEED_STEPS, upgradeRoom, upgradeSpeed, type Furn } from "../src/ships";
import type { Vec } from "../src/types";
import { nearWalkable, onPier, SPAWN, TREES, walk, walkable, zoneAreas } from "../src/world";
import { cleanNick, NICK_MAX, NICK_WORDS, nickKey, nickProblem } from "../src/nick";
import { isBanned } from "../src/nickban";
import { findWords } from "../src/saysearch";
import { CATS, HIDDEN, shelfWords } from "../src/sayshelf";
import { cleanSay, DEFAULT_SHORTCUTS, isOldWord, PHRASES, SAY_MAX, sentence, wordChoices, WORDS } from "../src/saywords";

let failed = 0;
function check(name: string, ok: boolean, detail = ""): void {
  if (!ok) failed++;
  console.log(`${ok ? "✓" : "✗"} ${name}${!ok && detail ? ` (${detail})` : ""}`);
}

// SAFE 네모 (빠른 길): 네 변이 모두 잔디 안, 경계에서 20 이상 떨어져야 한다
const safeBad: Vec[] = [];
for (let x = SAFE.x0; x <= SAFE.x1; x += 10) for (const y of [SAFE.y0, SAFE.y1]) safeBad.push({ x, y });
for (let y = SAFE.y0; y <= SAFE.y1; y += 10) for (const x of [SAFE.x0, SAFE.x1]) safeBad.push({ x, y });
const outside = safeBad.filter((p) => !inPoly(p, LAWN) || polyDist(p, LAWN) < 20);
check("SAFE 네모가 잔디 안", outside.length === 0, `밖으로 나간 점 ${outside.length}개, 예: ${JSON.stringify(outside[0])}`);

// 큰 바위·야자는 땅 위
const wet = BOULDERS.filter((b) => !onIsland(b, 30));
check(`큰 바위 ${BOULDERS.length}개 모두 땅 위`, wet.length === 0, `물에 빠짐: ${JSON.stringify(wet)}`);
const palms = TREES.filter((t) => t.kind === 3);
const wetPalms = palms.filter((p) => !onIsland(p, 20));
check(`야자 ${palms.length}그루 모두 땅 위`, wetPalms.length === 0, `물가 밖: ${JSON.stringify(wetPalms)}`);

// 걸어서 닿나: 첫 자리에서 20px 칸으로 칠해 본다
const S = 20;
const seen = new Set<string>();
check("처음 들어오는 자리 모두 걸을 수 있는 땅", SPAWN.every((p) => walkable(p)));
const stack = [[Math.round(SPAWN[0].x / S), Math.round(SPAWN[0].y / S)]];
while (stack.length) {
  const [i, j] = stack.pop()!;
  const k = `${i},${j}`;
  if (seen.has(k) || !walkable({ x: i * S, y: j * S })) continue;
  seen.add(k);
  stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
}
const reach = (p: Vec) => {
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (seen.has(`${Math.round(p.x / S + dx)},${Math.round(p.y / S + dy)}`)) return true;
  return false;
};
const places: [string, Vec][] = [
  ["북쪽 잔교 끝", { x: NORTH_PIER.end.x + 90, y: NORTH_PIER.end.y + 40 }],
  ["방파제 가운데", { x: BREAKWATER.stem.x + 200, y: BREAKWATER.stem.y + 32 }],
  ["방파제 끝(등대 앞)", { x: BREAKWATER.end.x + 30, y: BREAKWATER.end.y + 120 }],
  ["갯바위 끝", HEADLAND],
  ["난파선 옆", { x: WRECK.x + 140, y: WRECK.y }],
  ["깊은 숲 큰 나무", { x: OLD_TREE.x, y: OLD_TREE.y + 80 }],
  ["북동쪽 끝", { x: 3300, y: -900 }],
  ["서 집터", { x: -330, y: 1000 }],
  ["북 집터", { x: 640, y: -300 }],
  ["동 집터", { x: 2530, y: 980 }],
];
for (const [name, p] of places) check(`걸어서 닿음: ${name}`, reach(p), JSON.stringify(p));

// 벽에 비스듬히 밀면 멈추지 않고 미끄러진다 (해안선·강가)
const slides: [string, Vec, Vec][] = [
  ["서쪽 해안", { x: -404, y: 700 }, { x: -0.8, y: -0.6 }],
  ["북동쪽 해안", { x: 2591, y: -691 }, { x: 0.6, y: -0.8 }],
  ["강가", { x: 1820, y: 480 }, { x: -0.8, y: -0.6 }],
];
for (const [name, start, dir] of slides) {
  const p = { ...start };
  for (let f = 0; f < 120; f++) walk(p, dir, 160, 1 / 60);
  const moved = Math.hypot(p.x - start.x, p.y - start.y);
  check(`벽 따라 미끄러짐: ${name}`, walkable(start) && moved > 200, `시작 ${walkable(start) ? "" : "자리가 막힘, "}2초에 ${Math.round(moved)}px`);
}

// 배 꾸미기 (ships.ts): 기본 모양은 공짜 · 산 옵션은 다시 써도 공짜, 색은 바꿀 때마다 값 · 깨진 값은 거절 · 저장 읽기가 깨지지 않음
const wallet = { coins: 100000, ships: loadShips(null) };
const dressed = { ...wallet.ships[0].look, hull: 7, color: 3 };
check("배 꾸미기: 기본 모양은 공짜", lookCost(wallet.ships[0], wallet.ships[0].look) === 0);
check("배 꾸미기: 적용하면 값이 나간다", dressShip(wallet, 0, dressed) && wallet.coins === 100000 - lookPrice("hull", 7) - lookPrice("color", 3), `남은 돈 ${wallet.coins}`);
check("배 꾸미기: 산 선체는 바꿔 써도 공짜", lookCost(wallet.ships[0], { ...dressed, hull: 0 }) === 0);
check("배 꾸미기: 색은 바꿀 때마다 값", lookCost(wallet.ships[0], { ...dressed, color: 0 }) === lookPrice("color", 0) && lookCost(wallet.ships[0], dressed) === 0);
check("배 꾸미기: 범위 밖 값은 거절", !dressShip(wallet, 0, { ...dressed, hull: 99 }) && !dressShip(wallet, 0, { ...dressed, sail: 1.5 }) && !dressShip(wallet, 5, dressed));
check("배 꾸미기: 돈이 모자라면 거절", !dressShip({ coins: 10, ships: loadShips(null) }, 0, dressed));
check("배 꾸미기: 속도 단계는 끝까지", (() => { const w = { coins: 1e9, ships: loadShips(null) }; for (let i = 0; i < SPEED_STEPS.length; i++) if (!upgradeSpeed(w, 1)) return false; return !upgradeSpeed(w, 1) && w.ships[1].speed === SPEED_STEPS.length; })());
check("배 꾸미기: 깨진 저장도 읽힌다", loadShips({ nope: 1 }).length === 2 && loadShips([{ look: { hull: -3 }, own: { hull: "x" }, speed: 99 }])[0].speed === 0);

// 고래 선체 번호는 선실 자리 계산(shipgeom.ts)과 그림(shiphull.ts)이 같아야 한다
check("고래 선체 번호", hullDesigns[WHALE_HULL]?.number === 8);

// 선실 문 자리 표(shipgeom.ts DOOR_X)는 선실 그림과 같다 (문 따로 없는 14·19·22번은 가운데 218)
check("선실 문 자리 표", cabinDesigns.every((c, i) => DOOR_X[i] === (c.doorX !== undefined ? c.doorX + 13 : 218)) && DOOR_X.length === cabinDesigns.length);

// 처음 산 중형·대형 선박은 색이 제각각 (선체색 ≠ 선실색), 두 번 사지 못한다
{
  const w = freshSave();
  w.coins = 999999;
  const rolls = [0.5, 0.2];
  check("선박 첫 구매: 색 정함", buy(w, { kind: "boat", boat: RETIRED_BOAT_TO }, 0, () => rolls.shift() ?? 0) && w.ships[0].look.color === 6 && w.ships[0].look.roof !== 6);
  const all = new Set<string>();
  for (let n = 0; n < 200; n++) {
    const x = freshSave();
    x.coins = 999999;
    buy(x, { kind: "boat", boat: RETIRED_BOAT_TO });
    all.add(`${x.ships[0].look.color},${x.ships[0].look.roof}`);
    if (x.ships[0].look.color === x.ships[0].look.roof) all.add("same");
  }
  check("선박 색은 여러 가지, 선체색과 선실색은 다름", all.size > 20 && !all.has("same"));
}

// 물고기 변종: 저장·어항을 거쳐도 남고, 이상한 번호는 버리고, 색 묶음 그림 수가 맞다
{
  const s = loadedSave({ ...freshSave(), bag: [{ sp: 3, size: 20, v: 2 }, { sp: 3, size: 20, v: 99 }, { sp: 1, size: 5, bug: true, v: 2 }] });
  check("변종: 불러와도 남고 이상한 번호·곤충 변종은 버린다", s.bag[0].v === 2 && s.bag[1].v === undefined && s.bag[2].v === undefined);
  check("변종: 값이 더 비싸다", itemPrice(s.bag[0]) > itemPrice(s.bag[1]));
  const ships = loadShips([{ furn: [{ kind: 1, cx: 5, cy: 3, fish: [{ sp: 3, size: 20, v: 2 }] }] }]);
  check("변종: 어항에서도 남는다", ships[0]?.furn[0]?.fish[0]?.v === 2);
  check("변종: 색 묶음 그림 수 = COLOR_PALETTES", PALETTE_COUNT === COLOR_PALETTES);
  let n = 0;
  for (let i = 0; i < 40000; i++) if (fishVariant(7, `f:1:${i % 50}:${i}`)) n++;
  check("변종: 색변종이 1/44 쯤", n > 750 && n < 1100, `${n} / 40000`);
  let rare = 0;
  for (let i = 0; i < 200000; i++) if (fishVariant(7, `f:2:${i % 50}:${i}`) === 8) rare++;
  check("변종: 백금은 다른 색의 2/3쯤 (1/480)", rare > 330 && rare < 500, `${rare} / 200000`);
  const lit = loadedSave({ ...freshSave(), bag: [{ sp: 3, size: 20, shine: true }, { sp: 3, size: 20, shine: "yes" }, { sp: 1, size: 5, bug: true, shine: true }] });
  check("빛남: 불러와도 남고 이상한 값·곤충 빛남은 버린다", lit.bag[0].shine === true && lit.bag[1].shine === undefined && lit.bag[2].shine === undefined);
  check("빛남: 값이 더 비싸다", itemPrice(lit.bag[0]) > itemPrice(lit.bag[1]));
  const litTank = loadShips([{ furn: [{ kind: 1, cx: 5, cy: 3, fish: [{ sp: 3, size: 20, v: 2, shine: true }] }] }]);
  check("빛남: 어항에서도 남는다", litTank[0]?.furn[0]?.fish[0]?.shine === true);
  let shine = 0;
  for (let i = 0; i < 400000; i++) if (fishShine(7, `f:3:${i % 50}:${i}`, 0)) shine++;
  check("빛남: 보통은 1/800 쯤", shine > 420 && shine < 590, `${shine} / 400000`);
  let shineColor = 0;
  for (let i = 0; i < 20000; i++) if (fishShine(7, `f:4:${i % 50}:${i}`, 2)) shineColor++;
  check("빛남: 색변종이면 1/50 쯤", shineColor > 330 && shineColor < 480, `${shineColor} / 20000`);
  let both = 0;
  for (let i = 0; i < 40000; i++) { const key = `f:5:${i % 50}:${i}`; if (fishShine(7, key, 0) && fishVariant(7, key)) both++; }
  check("빛남: 색 굴림과 따로 (보통 빛남은 색과 상관없다)", both < 5, `${both}`);
}

// 없앤 고래호·대형 선박: 불러올 때 중형 선박이 되고 (이미 있으면 하나만), 더 팔지 않는다
for (const RETIRED_BOAT of RETIRED_BOATS) {
  const a = loadedSave({ ...freshSave(), boats: [0, RETIRED_BOAT], boat: RETIRED_BOAT });
  check(`없앤 배 ${RETIRED_BOAT} → 중형 선박 (끼던 배도)`, !a.boats.includes(RETIRED_BOAT) && a.boats.includes(RETIRED_BOAT_TO) && a.boat === RETIRED_BOAT_TO && a.boats.includes(0));
  const b = loadedSave({ ...freshSave(), boats: [RETIRED_BOAT, RETIRED_BOAT_TO] });
  check(`없앤 배 ${RETIRED_BOAT} + 중형을 다 가졌으면 중형 하나`, b.boats.filter((x) => x === RETIRED_BOAT_TO).length === 1 && !b.boats.includes(RETIRED_BOAT));
  const c = freshSave();
  c.coins = 999999;
  check(`없앤 배 ${RETIRED_BOAT}는 더 팔지 않는다`, !buy(c, { kind: "boat", boat: RETIRED_BOAT }) && buy(c, { kind: "boat", boat: RETIRED_BOAT_TO }) && c.coins === 899999);
}

// 창고 늘리기 (economy.ts): 처음 30칸, 돈으로 5칸씩 100칸까지, 저장은 그 위(과금 자리)도 받는다
{
  const s = freshSave();
  s.coins = 999999;
  check("창고: 처음 칸 수", s.stashMax === STASH_START);
  check("창고: 사면 칸이 늘고 값이 나간다", buy(s, { kind: "stash" }) && s.stashMax === STASH_START + STASH_STEP && s.coins === 999999 - STASH_PRICE);
  while (buy(s, { kind: "stash" }));
  check("창고: 돈으로는 상한까지만", s.stashMax === STASH_BUY_MAX && goodsPrice(s, { kind: "stash" }) === null);
  check("창고: 늘린 칸만큼 넣는다", (() => { const x = freshSave(); x.stashMax = 35; x.bag = Array.from({ length: 36 }, () => ({ sp: 0, size: 20 })); x.bagMax = 50; let n = 0; while (stashPut(x, 0)) n++; return n === 35; })());
  check("창고: 칸 수는 서버 저장에서 5칸 단위로", loadedSave({ ...freshSave(), stashMax: 150 }).stashMax === 150 && loadedSave({ ...freshSave(), stashMax: 33 }).stashMax === STASH_START && loadedSave({ ...freshSave(), stashMax: 999 }).stashMax === STASH_START);
  check("창고: 모자라면 못 산다", (() => { const x = freshSave(); x.coins = STASH_PRICE - 1; return !buy(x, { kind: "stash" }) && x.stashMax === STASH_START; })());
  check("창고: 늘리기 메시지", parseGoods({ kind: "stash" })?.kind === "stash");
}

// 가방 소모품 칸 (씨앗·사료): 가방 칸을 안 쓰고 따로 USE_MAX 칸
{
  const s = freshSave();
  s.seeds[0] = SEED_STACK * 3;
  s.food[0] = 1;
  check("소모품: 씨앗·사료는 가방 칸을 안 쓴다", bagUsed(s) === 0 && useUsed(s) === 4);
  s.seeds[0] = SEED_STACK * (USE_MAX - 1);
  check("소모품: 소모품 칸이 차면 씨앗을 더 못 든다", !seedFits(s, 1, 4) && seedFits({ ...s, food: [0] }, 1, 4));
  const st = freshSave();
  st.bagMax = 0;
  st.stash.seeds[0] = 4;
  check("소모품: 가방이 꽉 차도 창고에서 씨앗은 꺼낸다", stashTake(st, 0) && st.seeds[0] === 4);
}

// 잠금: 잠근 것은 못 팔고 못 버린다, 창고에 갔다 와도 남는다
{
  const s = freshSave();
  s.bag = [{ sp: 0, size: 20 }, { sp: 0, size: 20 }];
  s.decos[0] = 1;
  check("잠금: 물고기 잠그면 못 팔고 못 버린다", toggleLock(s, 0) && s.bag[0].lock === true && !sellItems(s, { catches: [0], stock: [] }) && dropItem(s, 0) === null && s.bag.length === 2);
  check("잠금: 장식품은 종류째 잠근다", toggleLock(s, 2) && !sellItems(s, { catches: [], stock: [{ kind: "structure", id: 0, count: 1 }] }) && dropItem(s, 2) === null);
  check("잠금: 다시 누르면 풀린다", toggleLock(s, 2) && s.locks.length === 0 && dropItem(s, 2) !== null);
  check("잠금: 창고에 갔다 와도 남는다", stashPut(s, 0) && stashTake(s, 0) && s.bag.some((c) => c.lock));
  const kept = loadedSave({ ...freshSave(), bag: [{ sp: 0, size: SPECIES[0].min, lock: true }], locks: ["decos:0", "nope:1", 5] });
  check("잠금: 저장에서 돌아오고 이상한 값은 버린다", kept.bag[0].lock === true && kept.locks.length === 1 && kept.locks[0] === "decos:0");
}

// 배 띄우기 (boats.ts): 크기와 상관없이 해안선에 붙어야 뜬다
{
  const inland = SPAWN.every((p) => [0, 2, 3, 4].every((k) => launchSpot(k, p, []) === null));
  check("배 띄우기: 뭍 안쪽에서는 어떤 배도 안 뜬다", inland);
  let shore = false;
  for (let x = 200; x < 3000 && !shore; x += 24) for (let y = 200; y < 3000 && !shore; y += 24) if (walkable({ x, y }) && launchSpot(4, { x, y }, [])) shore = true;
  check("배 띄우기: 해안선에서는 대형 선박도 뜬다", shore);
  // 상하좌우 물가 끝(바다에서 뭍으로 처음 걸을 수 있는 곳)에서: 어느 배든 뜨고, 띄운 배에 바로 타고, 잔교·방파제 위에는 안 뜬다
  const edge = (x: number, y: number, dx: number, dy: number) => {
    for (let i = 0; i < 900; i++, x += dx * 2, y += dy * 2) if (walkable({ x, y })) return { x, y };
    return null;
  };
  const sides: [string, number[][]][] = [
    ["오른쪽", [[3600, 800, -1, 0], [3600, 1250, -1, 0], [3600, 1700, -1, 0]]],
    ["왼쪽", [[-1500, -100, 1, 0], [-1500, 400, 1, 0], [-1500, 900, 1, 0]]],
    ["위쪽", [[-100, -1500, 0, 1], [500, -1500, 0, 1], [1100, -1500, 0, 1]]],
    ["아래쪽", [[-100, 3500, 0, -1], [500, 3500, 0, -1], [1100, 3500, 0, -1]]],
  ];
  for (const [side, starts] of sides) {
    const bad: string[] = [];
    for (const [x, y, dx, dy] of starts) {
      const p = edge(x, y, dx, dy);
      for (const kind of [0, 1, 3, 4]) {
        const at = p && launchSpot(kind, p, []);
        if (!p || !at || !canBoard({ id: 1, kind, owner: 0, x: at.x, y: at.y, f: 1, helm: -1, riders: [] }, 0, p)) bad.push(`${kind}@${p?.x},${p?.y}`);
      }
    }
    check(`배 띄우기: ${side} 물가 끝에서 뜨고 바로 탄다`, !bad.length, bad.join(" "));
    // 서버 셈으로: 주인이 띄운 배에 같은 물가 끝에 선 친구와 주인이 탄다
    const refused: string[] = [];
    for (const [x, y, dx, dy] of starts) {
      const p = edge(x, y, dx, dy)!;
      for (const kind of [1, 3, 4]) {
        const v = createVillage({ seed: 1, born: 0 }, new Map());
        const owner = freshSave();
        owner.boats.push(kind);
        owner.boat = kind;
        v.join(0, owner, false, 0, p);
        v.join(1, freshSave(), false, 0, p);
        v.take(0, { k: "launch" }, 1000);
        const no = (o: ReturnType<typeof v.take>) => o.some((x) => x.m.k === "no");
        const id = v.rideOf(0)?.id ?? -1;
        if (no(v.take(1, { k: "board", id }, 2000)) || no(v.take(0, { k: "board", id }, 3000))) refused.push(`${kind}@${p.x},${p.y}`);
      }
    }
    check(`배 타기: ${side} 물가 끝에서 띄운 배에 주인·친구가 탄다 (서버)`, !refused.length, refused.join(" "));
  }
  // 잠깐 나갔다 돌아옴 (자리 쪽지·방이 적어 둔 자리·배, 서버): 배는 주인이 나가도 1분 기다리고, 그 안에 돌아오면 다시 탄다
  {
    const p = edge(3600, 1250, -1, 0)!;
    const v = createVillage({ seed: 1, born: 0 }, new Map());
    const owner = freshSave();
    owner.boats.push(1);
    owner.boat = 1;
    v.join(0, owner, false, 0, p);
    v.join(1, freshSave(), false, 0, p);
    v.take(0, { k: "launch" }, 1000);
    const id = v.rideOf(0)!.id;
    v.take(1, { k: "board", id }, 2000);
    v.take(0, { k: "board", id }, 3000);
    const guestRide = v.rideOf(1)!;
    v.leave(1, 3500);
    v.join(5, freshSave(), false, 4000, v.posOf(0), guestRide, null, 1);
    check("돌아옴: 아직 떠 있는 배에 다른 자리 번호로 다시 탄다", v.rideOf(5)?.id === id && !!v.rideOf(5)?.riders.includes(5));
    const ownRide = v.rideOf(0)!, ownAt = v.posOf(0)!, gRide = v.rideOf(5)!, gAt = v.posOf(5)!;
    v.leave(5, 4500);
    v.leave(0, 4600);
    const wait = v.rideOf(5) ?? null;
    v.join(3, freshSave(), false, 5000, gAt, gRide, null, 5);
    check("돌아옴: 주인이 나가 기다리는 배에 손님이 다시 탄다", !wait && v.rideOf(3)?.id === id && v.rideOf(3)?.owner === -1 && v.rideOf(3)?.was === 0);
    v.join(2, owner, false, 6000, ownAt, ownRide, null, 0);
    const back = v.rideOf(2);
    check("돌아옴: 1분 안에 주인이 돌아오면 다시 내 배 (손님도 그대로)", !!back && back.id === id && back.owner === 2 && back.away === undefined && back.riders.includes(2) && back.riders.includes(3));
    // 배포: 배가 없어진 마을에 손님이 먼저 들어오면 주인을 기다리는 배로, 주인이 오면 다시 주인 배
    const d = createVillage({ seed: 1, born: 0 }, new Map());
    d.join(6, freshSave(), false, 0, gAt, gRide, null, 5);
    const first = d.rideOf(6);
    d.join(7, owner, false, 100, ownAt, ownRide, null, 0);
    const own = d.rideOf(7);
    check("배포: 손님이 먼저 오면 배는 주인을 기다리고, 주인이 오면 주인 배", first?.owner === -1 && first.was === 0 && own?.id === id && own.owner === 7 && own.riders.includes(6) && own.riders.includes(7));
    const e = createVillage({ seed: 1, born: 0 }, new Map());
    e.join(2, owner, false, 6000, ownAt, ownRide, null, 0);
    const re = e.rideOf(2);
    check("배포: 없어진 내 배는 그 자리에 다시 띄우고 탄다", !!re && re.owner === 2 && re.riders.includes(2) && re.x === ownRide.x && re.y === ownRide.y);
  }
  // 서버가 잠들었다 깸: 갑판에 서 있던 자리·키 그대로 (처음 서는 자리로 옮겨지면 던져 둔 찌에서 멀어져 낚은 물고기가 도망친다)
  for (const kind of [0, 1, 3]) {
    const p = edge(3600, 1250, -1, 0)!;
    const v = createVillage({ seed: 1, born: 0 }, new Map());
    const owner = freshSave();
    owner.boats.push(kind);
    owner.boat = kind;
    v.join(0, owner, false, 0, p);
    v.join(1, freshSave(), false, 0, p);
    v.take(0, { k: "launch" }, 1000);
    const id = v.rideOf(0)!.id;
    v.take(1, { k: "board", id }, 2000);
    v.take(0, { k: "board", id }, 3000);
    const { deck } = kindOf(v.rideOf(0)!);
    const helm = { ...v.rideOf(0)!, helm: 0 };
    const spots = [{ x: deck.x1, y: deck.y0 }, { x: deck.x0, y: deck.y1 }].map((on) => deckWorld(helm, on));
    const w = createVillage({ seed: 1, born: 0 }, new Map());
    // 손님이 먼저 깨워도
    w.join(1, freshSave(), false, 60_000, spots[1], helm);
    const hello = w.join(0, owner, false, 60_000, spots[0], helm).find((x) => x.m.k === "hello")?.m as { p: { x: number; y: number } };
    const same = [0, 1].every((s) => w.posOf(s)!.x === spots[s].x && w.posOf(s)!.y === spots[s].y);
    check(`잠들었다 깸: ${kind}번 배 갑판에 서 있던 자리와 키가 그대로`, same && hello.p.x === spots[0].x && hello.p.y === spots[0].y && w.rideOf(0)?.helm === 0);
  }
  // 주인이 구명보트로 떠난 배도 잠들었다 깨면 그대로 (혼자든, 손님이 먼저 깨우든)
  for (const guest of [false, true]) {
    const p = edge(3600, 1250, -1, 0)!;
    const v = createVillage({ seed: 1, born: 0 }, new Map());
    const owner = freshSave();
    owner.boats.push(3);
    owner.boat = 3;
    v.join(0, owner, false, 0, p);
    v.join(1, freshSave(), false, 0, p);
    v.take(0, { k: "launch" }, 1000);
    const id = v.rideOf(0)!.id;
    if (guest) v.take(1, { k: "board", id }, 2000);
    v.take(0, { k: "board", id }, 3000);
    const none = v.leftOf(0);
    v.take(0, { k: "lifeboat" }, 4000);
    const raft = v.rideOf(0)!, left = v.leftOf(0), at = v.posOf(0);
    const w = createVillage({ seed: 1, born: 0 }, new Map());
    if (guest) w.join(1, freshSave(), false, 60_000, v.posOf(1), v.rideOf(1));
    w.join(0, owner, false, 60_000, at, raft, null, undefined, left);
    const back = w.leftOf(0);
    check(`잠들었다 깸: 주인이 구명보트로 떠난 배가 남는다 (${guest ? "손님 있음" : "혼자"})`,
      !none && raft.kind === LIFEBOAT && left?.id === id && w.rideOf(0)?.id === raft.id && back?.id === id && back.owner === 0 && back.away === undefined &&
      back.x === left.x && back.y === left.y && back.riders.includes(1) === guest);
  }
  // 주인 자리 하나는 늘 비워 둔다: 주인이 안 탄 동안에도 손님은 한 자리 모자라게만 탄다 (서버)
  for (const [kind, guests] of [[0, 1], [1, 1], [3, 5]]) {
    const p = edge(3600, 1250, -1, 0)!;
    const v = createVillage({ seed: 1, born: 0 }, new Map());
    const owner = freshSave();
    owner.boats.push(kind);
    owner.boat = kind;
    v.join(0, owner, false, 0, p);
    for (let s = 1; s <= guests + 1; s++) v.join(s, freshSave(), false, 0, p);
    v.take(0, { k: "launch" }, 1000);
    const id = v.rideOf(0)!.id;
    const board = (s: number, at: number) => !v.take(s, { k: "board", id }, at).some((x) => x.m.k === "no");
    let on = 0;
    for (let s = 1; s <= guests + 1; s++) if (board(s, 1000 + s * 100)) on++;
    const left = v.rideOf(0)!;
    check(`배 자리: ${kind}번 배는 주인이 안 타면 손님 ${guests}명까지`, on === guests && !v.rideOf(guests + 1) && !canBoard(left, guests + 1, p) && canBoard(left, 0, p));
    check(`배 자리: ${kind}번 배에 손님이 다 차도 주인은 탄다`, board(0, 3000) && v.rideOf(0)!.riders.length === guests + 1 && !board(guests + 1, 3100));
    const ride = v.rideOf(0)!, at = v.posOf(0)!;
    v.leave(0, 4000);
    const late = board(guests + 1, 4100);
    v.join(10, owner, false, 5000, at, ride, null, 0);
    const back = v.rideOf(10);
    check(`배 자리: ${kind}번 배 주인이 나갔다 와도 자리가 있다`, !late && back?.id === id && back.owner === 10 && back.riders.includes(10) && back.riders.length === guests + 1);
  }
  // 주인이 내려도 배는 남는다. 회수·옮기기는 주인만, 그때 탄 손님은 곁의 땅에 내린다. 손님은 언제든 구명보트로 (서버)
  {
    const p = edge(3600, 1250, -1, 0)!;
    const v = createVillage({ seed: 1, born: 0 }, new Map());
    const owner = freshSave();
    owner.boats.push(1);
    owner.boat = 1;
    v.join(0, owner, false, 0, p);
    v.join(1, freshSave(), false, 0, p);
    const no = (o: ReturnType<typeof v.take>) => o.some((x) => x.m.k === "no");
    v.take(0, { k: "launch" }, 1000);
    const id = v.rideOf(0)!.id;
    v.take(1, { k: "board", id }, 2000);
    v.take(0, { k: "board", id }, 3000);
    const off = v.take(0, { k: "off" }, 4000);
    check("배: 주인이 내려도 배는 남고 손님은 그대로", !no(off) && v.rideOf(0)?.id === id && !!v.rideOf(1)?.riders.includes(1) && v.rideOf(1)?.helm === -1);
    check("배: 손님은 회수·띄우기·키를 못 한다", no(v.take(1, { k: "recall" }, 5000)) && no(v.take(1, { k: "launch" }, 5100)) && no(v.take(1, { k: "helm" }, 5200)) && v.rideOf(1)?.id === id);
    v.take(1, { k: "lifeboat" }, 5300);
    const raft = v.rideOf(1);
    check("구명보트: 손님이 타면 혼자 타고 늘 키를 잡는다", raft?.kind === LIFEBOAT && raft.owner === 1 && raft.helm === 1 && raft.riders.length === 1 && v.rideOf(0)?.id === id);
    check("구명보트: 몰기·내리기·배 타기·낚시 말고는 안 받는다", !v.take(1, { k: "helm" }, 5400).length && !v.take(1, { k: "cabin-in" }, 5500).length && v.rideOf(1)?.helm === 1);
    check("구명보트: 낚시는 받는다 (서버가 물고기를 확인)", v.take(1, { k: "catch", key: "없는 물고기" }, 5550).length > 0);
    const again = v.take(1, { k: "board", id }, 5600);
    const rafts = again.find((x) => x.m.k === "boats")?.m as { boats: { kind: number }[] } | undefined;
    check("구명보트: 남의 배에 다시 타면 구명보트는 없어진다", !no(again) && v.rideOf(1)?.id === id && !!rafts && rafts.boats.every((b) => b.kind !== LIFEBOAT));
    const moved = v.take(0, { k: "launch" }, 6000);
    const ride = v.rideOf(0);
    check("배: 주인이 다시 띄우면 있던 배가 옮겨 오고 손님은 곁의 땅에 내린다", !no(moved) && !!ride && ride.id !== id && ride.kind === 1 && !ride.riders.length &&
      !v.rideOf(1) && walkable(v.posOf(1)!) && moved.some((x) => x.to === 1 && x.m.k === "pos"));
    v.take(1, { k: "board", id: ride!.id }, 7000);
    check("배: 회수하면 탄 손님은 내리고 배는 없어진다", !no(v.take(0, { k: "recall" }, 8000)) && !v.rideOf(0) && !v.rideOf(1) && walkable(v.posOf(1)!));
    // 물가 곁 구명보트에서 내리면 구명보트는 없어진다
    const at = launchSpot(0, p, [])!;
    v.join(4, freshSave(), false, 9000, null, { id: 9, kind: LIFEBOAT, owner: 4, x: at.x, y: at.y, f: 1, helm: 4, riders: [4] });
    const land = v.take(4, { k: "off" }, 9100);
    const left = land.find((x) => x.m.k === "boats")?.m as { boats: { kind: number }[] } | undefined;
    check("구명보트: 땅에 내리면 없어진다", !no(land) && !v.rideOf(4) && walkable(v.posOf(4)!) && !!left && left.boats.every((b) => b.kind !== LIFEBOAT));
    // 주인도 내 배에서 구명보트로: 내 배는 그 자리에 남고, 나갔다 1분 안에 돌아오면 둘 다 내 것
    v.take(0, { k: "launch" }, 10000);
    const ship = v.rideOf(0)!;
    v.take(0, { k: "board", id: ship.id }, 10100);
    const own = v.take(0, { k: "lifeboat" }, 10200);
    const both = own.find((x) => x.m.k === "boats")?.m as { boats: { id: number; kind: number; owner: number; helm: number; riders: number[] }[] } | undefined;
    const stay = both?.boats.find((b) => b.id === ship.id);
    check("구명보트: 주인도 타고, 내 배는 그 자리에 남는다", !no(own) && v.rideOf(0)?.kind === LIFEBOAT && !!stay && stay.owner === 0 && stay.helm === -1 && !stay.riders.length);
    const raftRide = v.rideOf(0)!, raftAt = v.posOf(0)!;
    v.leave(0, 11000);
    v.join(6, owner, false, 12000, raftAt, raftRide, null, 0);
    check("구명보트: 주인이 나갔다 돌아오면 기다리던 내 배도 다시 내 것", v.rideOf(6)?.kind === LIFEBOAT && !no(v.take(6, { k: "board", id: ship.id }, 12200)) && v.rideOf(6)?.id === ship.id && v.rideOf(6)?.owner === 6);
  }
  // 먼 바다에서 주인이 나가면 배는 1분 기다리고 (선실 손님은 갑판으로), 지나면 남은 손님은 그 자리 구명보트로 (서버)
  {
    let sea: Vec | null = null;
    for (let x = -1200; x < 3400 && !sea; x += 40) for (let y = -1200; y < 3400 && !sea; y += 40) {
      const q = { x, y };
      if (boatFits(3, q) && !nearWalkable(q, 600)) sea = q;
    }
    // 탈출: 갑판에 선 쪽 뱃전 곁으로 나온다 (위·아래·앞·뒤, 배가 왼쪽을 봐도)
    for (const kind of [0, 1, 3]) {
      const bad: string[] = [];
      for (const f of [1, -1] as const) {
        const b = { id: 1, kind, owner: 0, x: sea!.x, y: sea!.y, f, helm: -1, riders: [0] };
        const d = kindOf(b).deck, h = hullBox(kind, b), mx = (d.x0 + d.x1) / 2, my = (d.y0 + d.y1) / 2;
        const out = (x: number, y: number) => { const q = lifeboatSpot(deckWorld(b, { x, y }), [b], b); return q && !boatsTouch({ kind: LIFEBOAT }, q, b) ? hullBox(LIFEBOAT, q) : null; };
        if (!((out(mx, d.y1)?.y0 ?? -Infinity) >= h.y1)) bad.push(`아래 ${f}`);
        if (!((out(mx, my)?.y0 ?? -Infinity) >= h.y1)) bad.push(`가운데 ${f}`);
        if (!((out(mx, d.y0)?.y1 ?? Infinity) <= h.y0)) bad.push(`위 ${f}`);
        const front = out(d.x1, my), back = out(d.x0, my);
        if (!(front && back && (f === 1 ? front.x0 >= h.x1 && back.x1 <= h.x0 : front.x1 <= h.x0 && back.x0 >= h.x1))) bad.push(`앞뒤 ${f}`);
      }
      check(`구명보트: ${kind}번 배에서 선 쪽으로 나온다${bad.length ? ` (${bad.join(", ")})` : ""}`, !bad.length);
    }
    {
      const v = createVillage({ seed: 1, born: 0 }, new Map());
      const boat = { id: 1, kind: 3, owner: 0, x: sea!.x, y: sea!.y, f: 1 as const, helm: -1, riders: [0, 1, 2, 3] };
      for (const s of boat.riders) v.join(s, freshSave(), false, 0, null, boat);
      for (const s of [1, 2, 3]) v.take(s, { k: "lifeboat" }, 1000 + s * 100);
      const box = (s: number) => hullBox(v.rideOf(s)!.kind, v.rideOf(s)!);
      const h = hullBox(3, boat);
      check("구명보트: 서버에서도 아래에 선 손님은 아래로, 위에 선 손님은 위로", [1, 2, 3].every((s) => v.rideOf(s)?.kind === LIFEBOAT) && box(1).y0 >= h.y1 && box(2).y1 <= h.y0);
    }
    const start = () => {
      const v = createVillage({ seed: 1, born: 0 }, new Map());
      const boat = { id: 1, kind: 3, owner: 0, x: sea!.x, y: sea!.y, f: 1 as const, helm: -1, riders: [0, 1] };
      v.join(0, freshSave(), false, 0, null, boat);
      v.join(1, freshSave(), false, 0, null, boat);
      v.join(2, freshSave(), false, 0, { ...SPAWN[2] });
      v.take(1, { k: "cabin-in" }, 1000);
      return v;
    };
    const v = start();
    const ownRide = v.rideOf(0)!;
    const out = v.leave(0, 2000);
    const seen = out.find((x) => x.to === 2 && x.m.k === "me");
    const w = v.rideOf(1);
    check("배: 먼 바다에서 주인이 나가면 배는 멈춰 기다리고 손님은 선실에서 나온다", !!sea && w?.id === 1 && w.owner === -1 && w.away === 2000 && w.riders.includes(1) &&
      !!seen && !(seen.m as { p: { cabin?: true } }).p.cabin);
    check("배: 주인을 기다리는 배는 선실·키를 못 쓴다", v.take(1, { k: "cabin-in" }, 3000).some((x) => x.m.k === "no") && v.take(1, { k: "helm" }, 3100).some((x) => x.m.k === "no"));
    v.take(2, { k: "helm" }, 2000 + BOAT_WAIT - 1);
    check("배: 1분이 되기 전에는 그대로", v.rideOf(1)?.id === 1);
    const late = v.take(2, { k: "helm" }, 2000 + BOAT_WAIT);
    const raft = v.rideOf(1);
    check("배: 1분이 지나면 배는 없어지고 손님은 그 자리 구명보트로", raft?.kind === LIFEBOAT && raft.helm === 1 && Math.hypot(raft.x - sea!.x, raft.y - sea!.y) < 400 &&
      late.some((x) => x.m.k === "boats" && (x.m as { boats: { id: number }[] }).boats.every((b) => b.id !== 1)));
    const t = 2000 + BOAT_WAIT + 1000;
    const sail = v.take(1, { k: "sail", x: raft!.x + 4, y: raft!.y, f: 1 }, t);
    check("구명보트: 몬다", sail.some((x) => x.m.k === "sail"));
    // 곁의 남의 배와 부딪히고 (뚫고 못 간다), 옮겨 탄다
    const r = v.rideOf(1)!;
    const gap = hullBox(LIFEBOAT, r).x1 + 20;
    v.join(3, freshSave(), false, t, null, { id: 2, kind: 3, owner: 3, x: Math.round(gap + r.x - hullBox(3, r).x0), y: r.y, f: 1, helm: -1, riders: [3] });
    const bump = v.take(1, { k: "sail", x: r.x + 30, y: r.y, f: 1 }, t + 2000);
    check("구명보트: 다른 배를 뚫고 못 간다", !!v.rideOf(3) && !bump.some((x) => x.m.k === "sail") && v.rideOf(1)?.x === r.x);
    const ship = v.rideOf(3)!;
    const spawn = lifeboatSpot(ship, [ship]);
    check("구명보트: 다른 배와 겹치는 곳에는 안 나온다", !!spawn && !boatsTouch({ kind: LIFEBOAT }, spawn, ship));
    const hop = v.take(1, { k: "board", id: 2 }, t + 2100);
    const after = hop.find((x) => x.m.k === "boats")?.m as { boats: { kind: number }[] } | undefined;
    check("구명보트: 남의 배에 옮겨 타면 구명보트는 없어진다", v.rideOf(1)?.id === 2 && !!after && after.boats.every((b) => b.kind !== LIFEBOAT));
    // 1분 안에 주인이 돌아오면 (자리 번호가 바뀌어도) 다시 주인 배, 그사이 들어온 다른 사람은 주인이 못 된다
    const u = start();
    u.leave(0, 2000);
    u.join(0, freshSave(), false, 3000, { ...SPAWN[0] });
    check("배: 기다리는 배는 같은 자리 번호로 새로 들어온 사람의 배가 아니다", u.rideOf(1)?.owner === -1 && !u.rideOf(0));
    u.join(4, freshSave(), false, 30000, sea, ownRide, null, 0);
    u.take(2, { k: "helm" }, 2000 + BOAT_WAIT + 10);
    check("배: 1분 안에 돌아온 주인은 다시 자기 배에, 배는 안 없어진다", u.rideOf(4)?.id === 1 && u.rideOf(4)?.owner === 4 && u.rideOf(1)?.id === 1);
    // 주인을 기다리던 배에서 마지막 손님이 구명보트로 가면 배는 바로 없어지고, 주인이 1분 안에 오면 그 자리에 다시 띄운다
    const e = start();
    const mine = e.rideOf(0)!;
    e.leave(0, 2000);
    const raftOut = e.take(1, { k: "lifeboat" }, 3000);
    const left = raftOut.find((x) => x.m.k === "boats")?.m as { boats: { id: number; kind: number }[] } | undefined;
    check("배: 기다리던 배가 비면 바로 없어진다", e.rideOf(1)?.kind === LIFEBOAT && !!left && left.boats.every((b) => b.id !== 1));
    e.join(4, freshSave(), false, 4000, sea, mine, null, 0);
    const again = e.rideOf(4);
    check("배: 비어 없어진 배도 1분 안에 주인이 오면 그 자리에 다시 띄우고 탄다", again?.id === 1 && again.owner === 4 && again.riders.includes(4) && again.x === mine.x && again.y === mine.y);
  }
  let onDeck = 0;
  for (let x = -700; x <= 3300; x += 24) for (let y = -1300; y <= 2600; y += 24) {
    if (!onPier({ x, y })) continue;
    for (const kind of [0, 3, 4]) {
      const at = launchSpot(kind, { x, y }, []);
      const b = at && hullBox(kind, at);
      if (b) for (let i = 0; i <= 20; i++) for (let j = 0; j <= 6; j++) if (onPier({ x: b.x0 + ((b.x1 - b.x0) * i) / 20, y: b.y0 + ((b.y1 - b.y0) * j) / 6 })) onDeck++;
    }
  }
  check("배 띄우기: 잔교·방파제 위에는 안 뜬다", onDeck === 0, `겹친 점 ${onDeck}`);
}

// 선실 가구 (cabin.ts): 장식품 종류로 사고팔고, 가방 ↔ 선실 칸(섬 장식품처럼 칸)·어항 넣고 빼기·치우기
{
  const w = freshSave();
  w.coins = 200000;
  w.bag = [{ sp: 3, size: 20 }, { sp: 1, size: 5, bug: true }, { sp: 4, size: 30 }];
  const tank = FURN_DECO + 1;
  const small = FURN_DECO;
  check("선실: 사면 값이 나가고 장식품 칸에 담긴다", buy(w, { kind: "deco", deco: tank }) && w.coins === 185000 && w.decos[tank] === 1 && bagUsed(w) === 4);
  check("선실: 놓으면 가방에서 빠진다", furnPlace(w, 0, 1, 5, 3) && w.decos[tank] === 0 && !furnPlace(w, 0, 1, 5, 3) && !furnPlace(w, 0, 0, 99, 99));
  check("선실: 방 밖·문 앞 줄·겹침은 못 놓는다", buy(w, { kind: "deco", deco: small }) && !furnPlace(w, 0, 0, 1, 3) && !furnPlace(w, 0, 0, 7, 6) && !furnPlace(w, 0, 0, 6, 3) && furnPlace(w, 0, 0, 4, 5));
  check("선실: 전시 어항도 중형 선박에 놓는다", (() => { const x = freshSave(); x.coins = 99999; return buy(x, { kind: "deco", deco: FURN_DECO + 2 }) && furnPlace(x, 0, 2, 4, 3); })());
  check("선실: 어항은 소형 < 가로형 < 전시 순으로 바닥을 차지한다", FURN[0].w * FURN[0].h < FURN[1].w * FURN[1].h && FURN[1].w * FURN[1].h < FURN[2].w * FURN[2].h);
  check("선실: 곤충은 어항에 못 넣고 물고기는 넣는다", !tankPut(w, 0, 5, 3, 1) && tankPut(w, 0, 5, 3, 0) && w.bag.length === 2);
  check("선실: 물고기가 든 어항은 못 치운다", !furnLift(w, 0, 5, 3) && tankTake(w, 0, 5, 3, 0) && furnLift(w, 0, 5, 3) && w.decos[tank] === 1);
  check("선실: 섬에는 못 놓고, 팔면 반값", !canPlace([], tank, 30, 30, { x: 960, y: 960 }) && (() => { const c = w.coins; return sellItems(w, { catches: [], stock: [{ kind: "structure", id: tank, count: 1 }] }) && w.coins === c + 7500 && w.decos[tank] === 0; })());
  check("선실: 없는 배·가구는 거절", !tankPut(w, 9, 5, 3, 0) && !furnPlace(w, 0, 7, 4, 3));
}

// 선실 넓히기·2층 (ships.ts): 값을 내고 넓어지고, 2층을 지으면 계단 자리 가구는 옮기고, 예전 자리에 안 맞는 가구는 잃지 않는다
{
  const w = freshSave();
  w.coins = 1e9;
  const r0 = shipRoom(0, w.ships[0].rooms, 0)!;
  check("넓히기: 값이 나가고 가로 2칸·세로 1칸 넓어진다", upgradeRoom(w, 0, 0) && w.coins === 1e9 - ROOM_STEPS[0] && (() => { const r = shipRoom(0, w.ships[0].rooms, 0)!; return r.right - r0.right === 2 * ROOM_CELL && r.bottom - r0.bottom === ROOM_CELL && r.left === r0.left; })());
  for (let i = 1; i < ROOM_STEPS.length; i++) upgradeRoom(w, 0, 0);
  check("넓히기: 끝 단계 다음은 거절", w.ships[0].rooms[0] === ROOM_STEPS.length && !upgradeRoom(w, 0, 0) && !upgradeRoom(w, 0, 2));
  // 1층 왼쪽 위 (계단 자리)에 소형 어항을 놓고 2층을 짓는다
  check("2층: 계단 자리에도 2층 전에는 놓을 수 있다", buy(w, { kind: "deco", deco: FURN_DECO }) && furnPlace(w, 0, 0, 4, 3));
  const coins = w.coins;
  check("2층: 지으면 값이 나가고 계단 자리 가구는 빈 칸으로 옮긴다", upgradeRoom(w, 0, 1) && w.coins === coins - FLOOR2_PRICE && w.ships[0].rooms.length === 2 && w.ships[0].furn.length === 1 && !(w.ships[0].furn[0].cx === 4 && w.ships[0].furn[0].cy === 3));
  const top2 = (96 + FLOOR_DY) / ROOM_CELL;
  check("2층: 계단 자리는 못 놓고 2층 바닥에는 놓는다", buy(w, { kind: "deco", deco: FURN_DECO }) && !furnPlace(w, 0, 0, 4, top2) && furnPlace(w, 0, 0, 6, top2));
  check("2층: 2층도 넓힌다", upgradeRoom(w, 0, 1) && w.ships[0].rooms[1] === 1);
  check("2층: 저장했다 불러와도 그대로", JSON.stringify(loadShips(JSON.parse(JSON.stringify(w.ships)))[0]) === JSON.stringify(w.ships[0]));
  // 예전 크기(3×2)로 놓인 가로형 어항 다섯 (물고기 든 채): 하나도 잃지 않고 안 겹치게
  const old: Furn[] = [[4, 3], [7, 3], [10, 3], [4, 5], [10, 5]].map(([cx, cy]) => ({ kind: 1, cx, cy, fish: [{ sp: 3, size: 20 }] }));
  const moved = loadShips([{ furn: old }])[0];
  const overlap = moved.furn.some((a, i) => moved.furn.some((b, j) => i < j && a.cx < b.cx + FURN[b.kind].w && b.cx < a.cx + FURN[a.kind].w && a.cy < b.cy + FURN[b.kind].h && b.cy < a.cy + FURN[a.kind].h));
  check("선실: 가구 크기가 바뀌어도 예전 어항·물고기는 남는다 (자리가 없으면 넓혀 준다)", moved.furn.length === 5 && moved.furn.every((f) => f.fish.length === 1) && !overlap, `${moved.furn.length}개, 넓이 ${moved.rooms}`);
}

// 같은 선실의 사람끼리 서로 보인다 (선실 안 걸음을 서버가 같은 선실 사람에게만 전한다)
{
  const v = createVillage({ seed: 1, born: 0 }, new Map());
  const A = freshSave();
  A.ships[0].rooms = [0, 0];
  // 배 가게 앞 빈 자리에서 중형 선박이 들어갈 때까지 바다 쪽으로
  const berth = { ...freeBerth(0, [])! };
  while (!boatFits(3, berth)) berth.y += 8;
  const boat = { id: 1, kind: 3, owner: 0, x: berth.x, y: berth.y, f: 1 as const, helm: -1, riders: [0, 1, 2] };
  [0, 1, 2].forEach((s) => v.join(s, s === 0 ? A : freshSave(), false, 0, null, boat));
  const to = (o: ReturnType<typeof v.take>, seat: number) => o.filter((x) => x.to === seat && x.m.k === "cabin-at").map((x) => (x.m as { p: Vec | null }).p);
  v.take(0, { k: "cabin-in" }, 1000);
  v.take(0, { k: "cabin-at", p: { x: 200, y: 150 } }, 1100);
  const enter = v.take(1, { k: "cabin-in" }, 1200);
  check("선실: 들어오면 이미 있던 사람 자리를 받는다", to(enter, 1).length === 1 && to(enter, 1)[0]?.x === 200);
  const walk = v.take(1, { k: "cabin-at", p: { x: 220, y: 160 } }, 1300);
  check("선실: 걸음은 같은 선실 사람에게만 간다", to(walk, 0).length === 1 && to(walk, 2).length === 0 && to(walk, 1).length === 0);
  check("선실: 선실 밖 사람은 걸음을 못 보낸다", v.take(2, { k: "cabin-at", p: { x: 220, y: 160 } }, 1400).length === 0);
  const clamp = v.take(1, { k: "cabin-at", p: { x: 99999, y: -99999 } }, 1500);
  check("선실: 방 밖 자리는 방 안으로 맞춘다", (to(clamp, 0)[0]?.x ?? 99999) < 1000 && (to(clamp, 0)[0]?.y ?? -1) >= 0);
  const up = v.take(1, { k: "cabin-at", p: { x: 300, y: 96 + FLOOR_DY + 60 } }, 3000);
  check("선실: 2층 자리는 2층 바닥 안으로 전한다", (to(up, 0)[0]?.y ?? 0) >= 96 + FLOOR_DY);
  check("선실: 나가면 같은 선실 사람에게 알린다", to(v.take(1, { k: "cabin-out" }, 1600), 0)[0] === null);
}

// 판매품 사이의 이벤트·업적·뽑기 번호는 구매와 기기 저장 가져오기에서 제외한다.
{
  check("옷가게: 이름과 가격 번호 일치", HATS.length === HAT_PRICE.length && OUTFITS.length === OUTFIT_PRICE.length);
  const save = freshSave();
  save.coins = 100000;
  for (const hat of [...CHRISTMAS.hats, ...FEAT_HATS]) {
    check("옷가게: 이벤트·업적 장식 판매 금지", !parseGoods({ kind: "hat", hat }) && !buy(save, { kind: "hat", hat }));
  }
  for (const [kind, prices] of [["hat", HAT_PRICE], ["outfit", OUTFIT_PRICE]] as const) {
    for (const [id, price] of prices.entries()) {
      if (drawnOnly(kind, id) || (kind === "hat" && (CHRISTMAS.hats.includes(id) || FEAT_HATS.includes(id)))) continue;
      const goods = parseGoods({ kind, [kind]: id });
      const before = save.coins;
      check(`옷가게: ${kind} ${id} 구매·착용`, !!goods && !!price && buy(save, goods) && save[kind] === id &&
        !buy(save, goods) && save.coins === before - price);
    }
  }
  const drawnHats = [...HATS.keys()].filter((i) => drawnOnly("hat", i));
  const drawnOutfits = [...OUTFITS.keys()].filter((i) => drawnOnly("outfit", i));
  save.hats.push(...CHRISTMAS.hats, ...FEAT_HATS, ...drawnHats);
  save.outfits.push(...drawnOutfits);
  const restored = loadedSave(save);
  check("옷가게: 구매품과 선물 함께 복원", restored.hats.length === HATS.length && restored.outfits.length === OUTFITS.length &&
    restored.hat === save.hat && restored.outfit === save.outfit);
  // 머리 모양·눈·볼·얼굴형: 한 번 사면 계속 가진다
  for (const part of STYLE_PARTS) {
    const s = { ...freshSave(), coins: STYLE_PRICE * 2 };
    const id = shopStyles(part).at(-1)!;
    const goods = parseGoods({ kind: "style", part, id });
    check(`옷가게: ${part} 사면 바로 바뀌고 두 번 안 산다`, !!goods && buy(s, goods) && s[part] === id && !buy(s, goods) && s.coins === STYLE_PRICE && loadedSave(s).styles[part].includes(id));
    check(`옷가게: ${part} 말이 안 되는 것은 못 산다`, !parseGoods({ kind: "style", part, id: STYLE_COUNT[part] }) && !buy(s, { kind: "style", part, id: 0 }));
    const v = createVillage({ seed: 1, born: 0 }, new Map());
    v.join(0, s, false, 0, { ...SPAWN[0] });
    const bad = (n: number) => v.take(0, { k: "style", part, id: n }, 1000).some((o) => o.m.k === "no");
    check(`옷가게: ${part} 가진 것끼리는 공짜로, 안 산 것은 거절`, !bad(0) && s[part] === 0 && !bad(id) && s[part] === id && bad(1) && s[part] === id && s.coins === STYLE_PRICE);
    // 바꿀 때마다 돈을 내던 예전 저장 (styles 없음)
    const { styles: _, ...old } = { ...freshSave(), [part]: 2 };
    const back = loadedSave(old);
    check(`옷가게: ${part} 예전 저장에서 하고 있던 것은 산 것으로`, back[part] === 2 && ownsStyle(back, part, 2) && !ownsStyle(back, part, 1));
  }
  check("옷가게: 없는 종류는 거절", !parseGoods({ kind: "style", part: "coins", id: 1 }));
  check("옷가게: 기기 저장은 판매 장식만 허용", importSave(save).hats.length === HATS.length - CHRISTMAS.hats.length - FEAT_HATS.length - drawnHats.length &&
    importSave(save).outfits.length === OUTFITS.length - drawnOutfits.length);
}

// 버린 것: 버린 사람만 DROP_BACK 초 안에 다시 줍는다 (서버)
{
  const v = createVillage({ seed: 1, born: 0 }, new Map());
  const a = freshSave(), b = freshSave();
  a.bag.push({ sp: 0, size: 3, bug: true }, { sp: 1, size: 20 });
  a.seeds[0] = 5;
  v.join(0, a, false, 0, { ...SPAWN[0] });
  v.join(1, b, false, 0, { ...SPAWN[0] });
  type Outs = ReturnType<typeof v.take>;
  const kept = (o: Outs) => o.find((x) => x.m.k === "kept");
  const refused = (o: Outs, why: string) => o.some((x) => x.m.k === "no" && x.m.why === why);
  const bug = kept(v.take(0, { k: "drop", i: 0 }, 1000));
  const id = bug?.m.k === "kept" ? bug.m.id : -1;
  check("버린 것: 버린 사람에게만 알린다", bug?.to === 0 && !a.bag.some((c) => c.bug));
  check("버린 것: 남은 못 줍는다", refused(v.take(1, { k: "undrop", id }, 1500), "gone") && !b.bag.length);
  const bugBack = v.take(0, { k: "undrop", id }, 2000);
  check("버린 것: 바로 다시 주우면 가방에, 평소 줍기처럼 모두에게", a.bag.some((c) => c.bug && c.sp === 0) && bugBack.some((x) => x.to === "all" && x.m.k === "found" && !!x.m.bug)
    && refused(v.take(0, { k: "undrop", id }, 2500), "gone"));
  const fish = v.take(0, { k: "drop", i: 0 }, 3000);
  const fishId = kept(fish)?.m.k === "kept" ? (kept(fish)!.m as { id: number }).id : -1;
  const fishBack = v.take(0, { k: "undrop", id: fishId }, 3500);
  check("버린 것: 물고기도 (버린 자리를 알려 바닥 물고기를 치운다)", a.bag.some((c) => !c.bug && c.sp === 1) && fish.some((x) => x.m.k === "dropped") && fishBack.some((x) => x.m.k === "found" && !!x.m.at));
  const seedSlot = a.bag.length + a.decos.reduce((n, c) => n + c, 0);
  const seeds = kept(v.take(0, { k: "drop", i: seedSlot }, 4000));
  check("버린 것: 씨앗 칸", a.seeds[0] === 0 && seeds?.m.k === "kept");
  v.take(0, { k: "undrop", id: seeds?.m.k === "kept" ? seeds.m.id : -1 }, 4500);
  check("버린 것: 씨앗 칸 되돌리기", a.seeds[0] === 5);
  const late = kept(v.take(0, { k: "drop", i: 0 }, 5000));
  check("버린 것: 늦으면 못 줍는다", refused(v.take(0, { k: "undrop", id: late?.m.k === "kept" ? late.m.id : -1 }, 5000 + DROP_BACK * 1000 + 1500), "gone"));
}

// 같은 선물은 각자 받으며 수령 시각과 장식은 개인 저장을 따라간다.
if (CHRISTMAS.enabled) {
  const v = createVillage({ seed: 1, born: 0 }, new Map());
  const a = freshSave(), b = freshSave();
  const spot = { x: CHRISTMAS.at.x, y: CHRISTMAS.at.y + 50 };
  const open = { k: "loot", id: CHRISTMAS.id } as const;
  v.join(0, a, false, 0, spot);
  v.join(1, b, false, 0, spot);
  v.join(2, freshSave(), false, 0);
  check("선물: 멀리서는 거절", v.take(2, open, 1000).some(o => o.m.k === "no" && o.m.why === "far"));
  check("선물: 미등록 ID 거절", !v.take(0, { ...open, id: "__proto__" }, 1000).length);
  const first = v.take(0, open, 2000);
  check("선물: 본인만 알림, 받자마자 착용", first.every(o => o.to === 0) &&
    first.some(o => o.m.k === "loot-result" && o.m.reward === a.hats[0]) && a.hat === a.hats[0] && !b.hats.length);
  v.take(1, open, 2000);
  v.take(0, open, 2100);
  v.take(0, open, 3000);
  check("선물: 각자 하루 한 번", a.hats.length === 1 && b.hats.length === 1);
  const midnight = 15 * 3_600_000; // Unix 시각 0은 한국·일본 오전 9시
  check("출석: 게임 하루가 지나도 다시 받을 수 없음", !lootReady(CHRISTMAS, a.lootTimes, DAY_LEN * 1000 + 2000));
  check("선물: 자정 경계", a.lootTimes[open.id] === midnight && !lootReady(CHRISTMAS, a.lootTimes, midnight - 1)
    && lootReady(CHRISTMAS, a.lootTimes, midnight));
  const hat = a.hats[0];
  const restored = loadedSave(JSON.parse(JSON.stringify(a)));
  check("선물: 착용·소장 복원", restored.hat === hat && restored.hats.includes(hat));
  check("선물: 구매·옛 저장으로 획득 불가", !parseGoods({kind: "hat", hat}) && !importSave(a).hats.includes(hat));
  const other = createVillage({ seed: 2, born: 1000 }, new Map());
  other.join(0, restored, false, 5000, spot);
  other.take(0, open, midnight - 1000);
  check("선물: 방 이동 뒤에도 수령 기록 유지", restored.hats.length === 1);
  for (let i = 0; i < 4; i++) other.take(0, open, midnight + i * 86_400_000);
  check("선물: 다섯 개 중복 없음", restored.hats.length === 5 && CHRISTMAS.hats.every(id => restored.hats.includes(id)));
  check("선물: 기존 장식을 보관하고 새 장식으로 교체", restored.hat === restored.hats[4] && restored.hats.includes(hat));
  other.take(0, { k: "wear", hat: -1 }, midnight + 3 * 86_400_000 + 1000);
  other.take(0, open, midnight + 3 * 86_400_000 + 2000);
  check("선물: 같은 날 다시 눌러도 벗은 상태 유지", restored.hat === -1);
  const done = other.take(0, open, midnight + 4 * 86_400_000);
  check("선물: 완성 후 알림만 보냄", done.length === 1 && done[0].m.k === "loot-result" && done[0].m.reward === null);
  const second = { ...CHRISTMAS, id: "test-independent", clock: "game" as const, days: 2, grant: () => 0 };
  check("개인 루팅: 다른 콘텐츠의 주기와 수령 기록은 독립", claimLoot(second, b, 0, 5000) === 0 &&
    b.lootTimes[second.id] === 2 * DAY_LEN * 1000 - Math.round((DAY_START_HOUR * HOUR + CLOCK_OFFSET) * 1000) && b.lootTimes[open.id] === midnight);
  check("선물: 종료 후 지급 중단", claimLoot({ ...CHRISTMAS, enabled: false }, b, 0, midnight) === undefined);
}

// 도감: 서버가 잡은 것을 적고 저장을 따라간다. 예전 기기 도감은 범위 안 값만, 기기 DEX_MOVES 대까지 합친다.
{
  const d = freshDex();
  const fish = SPECIES[0];
  check("도감: 처음·최고·그대로", noteDex(d, { sp: 0, size: fish.min }) === "new" && noteDex(d, { sp: 0, size: fish.max }) === "best" &&
    noteDex(d, { sp: 0, size: fish.min }) === null && noteDex(d, { sp: 999, size: 5 }) === null && d.fish[0] === fish.max);
  const v = createVillage({ seed: 3, born: 0 }, new Map());
  const s = freshSave();
  const now = 60_000;
  const f = findsAt(3, now / 1000)[0];
  v.join(0, s, false, 0, f);
  const got = v.take(0, { k: "pick", key: f.key }, now);
  check("도감: 주우면 서버가 적는다", s.dex.find[f.sp] === f.size && got.some(o => o.m.k === "found" && o.m.rec === "new"), JSON.stringify(got.map(o => o.m.k)));
  check("도감: 저장을 따라간다", loadedSave(JSON.parse(JSON.stringify(s))).dex.find[f.sp] === f.size);
  const old = { fish: { 0: fish.max, 1: 99999 }, bug: { 2: BUGS[2].min } };
  v.take(0, { k: "dex-import", dex: old }, now + 1000);
  check("도감: 예전 기기 도감을 합친다 (범위 밖은 버림)", s.dex.fish[0] === fish.max && s.dex.fish[1] === 0 && s.dex.bug[2] === BUGS[2].min);
  for (let i = 1; i < DEX_MOVES; i++) v.take(0, { k: "dex-import", dex: old }, now + 1000 + i);
  check("도감: 옮기기는 기기 몇 대까지", s.dex.moved === DEX_MOVES &&
    v.take(0, { k: "dex-import", dex: old }, now + 2000).some(o => o.m.k === "no" && o.m.key === "dex"));
}

// 자리 쪽지 (방 서버 shared/server/src/spot.ts): 도장이 맞는 이 방 쪽지만 받고, 기기가 말한 지금 자리는 몇 걸음 안만
{
  const { claimed, makeSpot, readSpot, spotKey, SPOT_GAP } = await import("../../../shared/server/src/spot");
  const store = new Map<string, unknown>();
  const storage = { get: async (k: string) => store.get(k), put: async (k: string, v: unknown) => void store.set(k, v) } as never;
  const key = await spotKey(storage);
  const again = await spotKey(storage);
  const ride = { id: 3, kind: 1, owner: 0, x: 500, y: 2600, f: 1 as const, helm: 0, riders: [0] };
  const t = await makeSpot(key, { r: "room", a: 1000, s: 0, x: 100, y: 200, b: ride });
  check("자리 쪽지: 열쇠는 방에 한 번만 만들고 다시 읽어도 같다", store.size === 1 && !!(await readSpot(again, t, "room", 2000)));
  const [body, sig] = t.split(".");
  const forged = btoa(JSON.stringify({ r: "room", a: 1000, s: 0, x: 900, y: 900, b: null })) + "." + sig;
  check("자리 쪽지: 고친 쪽지·다른 방·오래된 쪽지는 안 받는다", !(await readSpot(key, forged, "room", 2000)) && !(await readSpot(key, t, "other", 2000))
    && !(await readSpot(key, t, "room", 1000 + 31 * 60_000)) && !(await readSpot(key, `${body}.${sig}.x`, "room", 2000)));
  const s = (await readSpot(key, t, "room", 2000))!;
  const near = claimed(s, { x: 100 + WALK_SPEED * SPOT_GAP / 1000, y: 200 }, { x: 520, y: 2600 });
  const far = claimed(s, { x: 2000, y: 200 }, { x: 3000, y: 2600 });
  check("자리 쪽지: 몇 걸음 안의 지금 자리·배 자리는 받고, 멀면 쪽지 자리", near.at.x > 100 && near.ride?.x === 520 && far.at.x === 100 && far.ride?.x === 500);
}

// 닉네임: 규칙 (기기·서버 같이), 자동 이름 낱말, 저장, 심판 (정하기·바꾸기)
{
  check("닉네임: 금칙어는 빈칸·숫자·가타카나로 피해 가도 막는다", nickProblem("씨 1발") === "banned" && nickProblem("ADMIN") === "banned" && nickProblem("シネ") === "banned" && nickProblem("gm") === "banned");
  check("닉네임: 보통 이름은 되고 짧음·기호는 안 된다", nickProblem("몽글 수달") === null && nickProblem("ふわふわラッコ") === null && nickProblem("Momo2") === null
    && nickProblem("모") === "short" && nickProblem("모모!") === "char" && nickProblem("모모🐟") === "char");
  check("닉네임: 서버가 받는 이름은 다듬고 12자까지", cleanNick("  모모   하루  ") === "모모 하루" && cleanNick("가나다라마바사아자차카타파") === "가나다라마바사아자차카타" && cleanNick(42) === null && cleanNick("관리자") === null);
  // 자동 이름(꾸밈말+동물+숫자 4자리)·주사위(꾸밈말 동물)가 될 수 있는 모든 짝이 규칙을 지나고 글자 수 안에 든다
  const words = Object.values(NICK_WORDS).flatMap((w) => w.a.flatMap((a) => w.b.flatMap((b) => [a + b + "0000", `${a} ${b}`])));
  const badWord = words.find((n) => nickProblem(n) !== null || [...n].length > NICK_MAX);
  check("닉네임: 자동 이름·주사위 낱말은 모두 쓸 수 있는 이름", !badWord, badWord);
  check("닉네임: 겹침은 빈칸·대소문자 없이 본다", nickKey("모 모") === nickKey("모모") && nickKey("Momo") === nickKey("momo") && nickKey("모모") !== nickKey("모모2"));
  const old = { ...freshSave(), nick: "운영자" };
  check("닉네임: 저장을 따라가고, 이상한 이름·예전 기기 저장은 비운다", loadedSave(JSON.parse(JSON.stringify({ ...freshSave(), nick: "모모" }))).nick === "모모"
    && loadedSave(JSON.parse(JSON.stringify(old))).nick === "" && importSave({ ...freshSave(), nick: "모모" }).nick === "");
  const v = createVillage({ seed: 1, born: 0 }, new Map());
  const s = freshSave();
  v.join(0, s, true, 0);
  v.join(1, freshSave(), true, 0);
  const bad = v.nickWant(0, "모모!", 1000);
  const want = v.nickWant(0, " 모모 ", 3000);
  const fast = v.nickWant(0, "하루", 3100);
  const set = Array.isArray(want) ? [] : v.nickSet(0, want.name);
  const other = set.find((o) => o.to === "others" && o.m.k === "me");
  const same = v.nickWant(0, "모모", 9000);
  const again = v.nickWant(0, "하루", 20_000);
  check("닉네임: 심판은 규칙을 보고, 정하면 저장·남에게 알리고, 바꿀 땐 놓아 줄 예전 이름을 준다",
    Array.isArray(bad) && !Array.isArray(want) && want.name === "모모" && want.key === nickKey("모모") && want.old === null && Array.isArray(fast)
    && s.nick === "모모" && other?.m.k === "me" && other.m.p.nick === "모모" && Array.isArray(same) && same.length === 0
    && !Array.isArray(again) && again.name === "하루" && again.old === nickKey("모모"),
    JSON.stringify({ want, fast, set: set.map((o) => o.m.k), same, again }));
  const moved = v.take(0, { k: "me", p: { ...SPAWN[0], x: SPAWN[0].x + 5, on: null, bob: null, hat: -1, hair: 0, eye: 0, blush: 0, shape: 0, outfit: -1, color: 0, fk: null, pet: null, nick: "가짜" } }, 10_000);
  const meOut = moved.find((o) => o.m.k === "me");
  check("닉네임: 걸음에 실어 보낸 이름은 안 믿는다", meOut?.m.k === "me" && meOut.m.p.nick === "모모", JSON.stringify(moved.map((o) => o.m)));
}

// 말풍선: 단어 표 (번호로 주고받는다), 찾기, 받은 말 확인
{
  const id = (ko: string) => WORDS.findIndex((w) => w.ko === ko);
  const twice = (["ko", "ja"] as const).flatMap((l) => WORDS.map((w) => w[l]).filter((v, i, a) => a.indexOf(v) !== i));
  check("말풍선: 단어는 언어마다 하나씩 (같은 글자가 두 번 안 나온다)", twice.length === 0, twice.join(" "));
  const odd = WORDS.filter((w) => !w.ko.trim() || !w.ja.trim() || [...w.ko].length > 8 || [...w.ja].length > 8 || (/\p{Script=Han}/u.test(w.ja) && !w.kana));
  check("말풍선: 단어는 8자까지, 한자 단어는 읽기가 있다", odd.length === 0, odd.map((w) => w.ko).join(" "));
  const bad = WORDS.filter((w) => isBanned(w.ko) || isBanned(w.ja));
  check("말풍선: 단어에 금칙어가 없다", bad.length === 0, bad.map((w) => w.ko).join(" "));
  const shelf = CATS.flatMap(shelfWords);
  const lost = [
    ...shelf.filter((ko, i) => id(ko) < 0 || shelf.indexOf(ko) !== i),
    ...WORDS.flatMap((w, i) => (shelf.includes(w.ko) === (isOldWord(i) || HIDDEN.includes(w.ko)) ? [w.ko] : [])),
  ];
  check("말풍선: 단어마다 탭 한 곳에 있다 (뺀 말·예전 말만 없다)", lost.length === 0, lost.join(" "));
  const kinds = [...SPECIES, ...BUGS, ...FINDS].map((k) => k.name.ko).filter((ko) => !shelfWords("town").includes(ko));
  check("말풍선: 물고기·곤충·줍는 것 이름이 마을 탭에 다 있다", kinds.length === 0, kinds.join(" "));
  check("말풍선: 뺀 말을 찾으면 남긴 말이 나오고, 보낸 말로는 읽힌다",
    [["파이팅", "화이팅"], ["어머니", "엄마"], ["아버지", "아빠"], ["내것", "내꺼"], ["반려동물", "펫"], ["배고프다", "배고파"]]
      .every(([a, b]) => WORDS[findWords(a, "ko")[0] ?? -1]?.ko === b) && HIDDEN.every((ko) => cleanSay({ words: [id(ko)] })?.words[0] === id(ko)),
    HIDDEN.map((ko) => WORDS[findWords(ko, "ko")[0] ?? -1]?.ko).join(" "));
  const s = [id("나"), id("오늘"), id("밥"), id("먹어")];
  check("말풍선: 단어를 이으면 두 언어 문장, ? ! 는 붙여 쓴다",
    sentence(s, "ko") === "나 오늘 밥 먹어" && sentence(s, "ja") === "わたし きょう ごはん たべる" && sentence([id("어디"), id("?")], "ko") === "어디?",
    sentence(s, "ja"));
  const first = (q: string, l: "ko" | "ja") => WORDS[findWords(q, l)[0] ?? -1]?.ko;
  check("말풍선: 기본 숏컷과 예전 기록도 직접 고른 단어 조합으로 표시",
    DEFAULT_SHORTCUTS.length === 49 && DEFAULT_SHORTCUTS.every((p) => p.words.every((n) => wordChoices.includes(n))) &&
    cleanSay({ phrase: 7 })?.words.join() === [id("이거봐")].join() &&
    cleanSay({ words: [id("밥먹자")] })?.words.join() === [id("밥"), id("먹자")].join());
  check("말풍선: 붙인 문장도 최대 다섯 단어까지 검색",
    findWords("나랑같이낚시가자!", "ko").join() === ["나랑", "같이", "낚시", "가자", "!"].map(id).join() &&
    findWords("버튼 눌러", "ko").join() === ["버튼", "눌러"].map(id).join() &&
    findWords("ボタンおして", "ja").join() === ["버튼", "눌러"].map(id).join());
  check("말풍선: 안해·못해는 한 단어로도 고른다",
    first("안해", "ko") === "안해" && first("못해", "ko") === "못해" &&
    sentence([id("못"), id("해")], "ja") === "できない");
  check("말풍선: 예전 표현을 검색하면 두 단어로 나뉘고 기존 기록도 읽는다",
    findWords("따라갈게", "ko").join() === [id("따라"), id("갈게")].join() &&
    findWords("따라", "ko").includes(id("따라와")) &&
    sentence([id("따라"), id("갈게")], "ko") === "따라갈게" &&
    sentence([id("따라갈게")], "ja") === "ついていく" &&
    sentence([id("도와"), id("줄게")], "ja") === "てつだう" &&
    sentence([id("밥"), id("먹자")], "ko") === "밥 먹자");
  check("말풍선: 일본어 부정형과 질문, 지시어 검색",
    sentence(["나는", "안", "먹어"].map(id), "ja") === "わたしは たべない" &&
    sentence(["너도", "갈래", "?"].map(id), "ja") === "きみも いく？" &&
    sentence(["안", "가"].map(id), "ko") === "안 가" &&
    first("이건", "ko") === "이건" && first("거기", "ko") === "거기");
  check("말풍선: ~하는 중은 앞말에 붙고, 자는 재우는 말, 숫자는 전각으로 쳐도 찾는다",
    sentence(["게임", "중"].map(id), "ko") === "게임 중" && sentence(["게임", "중"].map(id), "ja") === "ゲーム中" &&
    sentence(["잘", "자"].map(id), "ja") === "おやすみ" && sentence(["안", "자"].map(id), "ja") === "ねない" && first("３", "ja") === "3");
  check("말풍선: 별칭도 직접 고르고 채팅 표현은 초성 검색보다 먼저 나온다",
    WORDS.every((w) => w.also?.every((a) => WORDS.some((v) => v.ko === a || v.ja === a)) ?? true) &&
    ["ㅎㅎ", "ㅇㅇ", "ㅇㅋ", "ㄴㄴ", "클릭", "눌러"].every((q) => first(q, "ko") === q) &&
    sentence(["버튼", "눌러"].map(id), "ja") === "ボタン おして");
  check("말풍선: 찾기는 치는 중인 글자·초성·비슷한 말·히라가나로도 된다",
    first("머", "ko") === "먹어" && first("ㅂㄱㅍ", "ko") === "배고파" && first("냥이", "ko") === "냥이" && findWords("냥이", "ko").includes(id("고양이")) && first("ねこ", "ja") === "고양이" && first("すなはま", "ja") === "모래사장",
    JSON.stringify([first("머", "ko"), first("ㅂㄱㅍ", "ko"), first("냥이", "ko"), first("ねこ", "ja"), first("すなはま", "ja")]));
  check("말풍선: 일부만 등록된 문장도 검색하고 존댓말은 새 목록에서 제외",
    findWords("멍청이바보ㅋㅋ", "ko").join() === [id("바보"), id("ㅋㅋ")].join() &&
    ["네", "예", "아니요"].every(ko => !wordChoices.includes(id(ko)) && cleanSay({ words: [id(ko)] }) !== null));
  check("말풍선: 받은 말은 번호 범위·단어 수를 본다",
    cleanSay({ k: "say", phrase: 0 }) !== null && cleanSay({ phrase: PHRASES.length }) === null && cleanSay({ words: s }) !== null
    && cleanSay({ words: [] }) === null && cleanSay({ words: Array(SAY_MAX + 1).fill(0) }) === null && cleanSay({ words: [WORDS.length] }) === null
    && cleanSay({ words: [1.5] }) === null && cleanSay("say") === null);
}

{
  // 숙련도 (rank.ts): 랭크마다 효과 하나, 이름마다 하나씩 열리고 줄지 않는다
  check("숙련: 랭크 점수·효과 표 수가 같고 점수는 오르기만",
    SKILLS.length === RANK_NEED.length && RANK_NEED.every((n, i) => i === 0 || n > RANK_NEED[i - 1]));
  check("숙련: 효과는 랭크가 올라도 줄지 않는다",
    SKILLS.every((s, i) => i === 0 || (Object.keys(s) as (keyof typeof s)[]).every((k) => s[k] >= SKILLS[i - 1][k])));
  check("숙련: 견습 입질 → 숙련 큰 물고기 → 전문 귀한 물고기 → 명인 강화",
    PERK_FROM.bite === 3 && PERK_FROM.big === 6 && PERK_FROM.rare === 9 && MASTER_FROM === 12, JSON.stringify(PERK_FROM));
  check("숙련: 기록 없으면 초보 3, 점수 끝이면 명인 1", rankOf(rankScore(freshStats())) === 0 && rankOf(RANK_NEED[RANK_NEED.length - 1]) === RANK_NEED.length - 1);
  const legend = SPECIES.findIndex((s) => s.rarity === 4);
  const bad = SPECIES.flatMap((s, sp) => ([0, 1, 2, 3] as const).flatMap((part) => {
    if (!speciesShares(s.zone, part).some(([i]) => i === sp)) return [];
    const to = tierUpTo(sp, s.max, part, 0.5);
    if (!to) return s.rarity === 4 ? [] : speciesShares(s.zone, part).some(([i]) => SPECIES[i].rarity === s.rarity + 1) ? [s.name.ko] : [];
    const u = SPECIES[to[0]];
    return u.zone === s.zone && u.rarity === s.rarity + 1 && (!u.when || u.when.includes(part)) && to[1] === u.max ? [] : [s.name.ko];
  }));
  check("숙련: 등급업은 같은 곳·같은 때 한 등급 위, 크기는 같은 자리, 전설은 그대로", bad.length === 0 && tierUpTo(legend, SPECIES[legend].min, 1, 0.5) === null, bad.join(","));
  const mid = SPECIES[1];
  const sz = Math.round(mid.min + (mid.max - mid.min) * 0.3);
  check("숙련: 크기 업은 한 구간 위, 맨 위 구간은 그대로",
    sizeRatio(1, sizeUp(1, sz)) > SIZE_BANDS[0].to && sizeRatio(1, sizeUp(1, sz)) <= SIZE_BANDS[1].to && sizeUp(1, mid.max) === mid.max);
  check("숙련: 효과 없으면 잡은 그대로", (() => { const r = rankCatch(1, "f:1:2", 1, SKILLS[0], 3, 20); return r.sp === 3 && r.size === 20 && !r.up; })());
}

{
  // 업적 (feats.ts): 진행은 저장에서 세고, 받기·칭호는 서버가 다시 본다 (economy.ts 의 takeFeat·wearTitle)
  check("업적: 이름·보상이 있고 할 수는 1 이상", FEATS.every((f) => f.need >= 1 && !!f.name.ko && !!f.name.ja));
  const titles = FEATS.flatMap((f) => ("title" in f.reward ? [f.reward.title.ko] : []));
  check("업적: 칭호 이름이 겹치지 않는다", new Set(titles).size === titles.length);
  check("업적: 색변종마다 칭호 업적 하나", FEATS.filter((f) => f.name.ko.endsWith(" 색변종 낚기")).length === COLOR_PALETTES);
  check("업적: 보상 장식은 값 없이 업적으로만, 겹치지 않는다",
    new Set(FEAT_HATS).size === FEAT_HATS.length && FEAT_HATS.every((h) => !!HATS[h] && HAT_PRICE[h] === undefined && !CHRISTMAS.hats.includes(h)));
  const save = freshSave();
  check("업적: 새 저장은 받을 것이 없다", featsReady(save).length === 0);
  const first = FEATS.findIndex((_, id) => givesTitle(id));
  const hundred = FEATS.findIndex((f) => f.name.ko === "물고기 100마리");
  save.stats.fish[0] = 100;
  const hidden = featsReady(save).join() === String(first) && !featShown(save, hundred) && !takeFeat(save, hundred);
  const noTitle = !wearTitle(save, first);
  check("업적: 단계 업적은 앞 단계를 받아야 다음이 보이고 받는다", hidden && takeFeat(save, first) && featsReady(save).includes(hundred));
  save.stats.fish[0] = 99;
  const early = !takeFeat(save, hundred);
  save.stats.fish[0] = 100;
  check("업적: 다 해야 받고, 냥은 한 번만", early && takeFeat(save, hundred) && save.coins === 3000 && !takeFeat(save, hundred) && save.coins === 3000);
  const hatFeat = FEATS.findIndex((f) => "hat" in f.reward && f.need <= 1000);
  save.stats.fish[0] = 1000;
  check("업적: 장식 업적은 장식을 준다", takeFeat(save, hatFeat) && save.hats.includes(FEAT_HATS[0]));
  check("업적: 칭호는 받은 칭호 업적만 단다", noTitle && wearTitle(save, first) && save.title === first &&
    !wearTitle(save, hundred) && wearTitle(save, -1) && save.title === -1 && !takeFeat(save, "0" as unknown as number));
  wearTitle(save, first);
  const back = loadedSave({ ...save, feats: [...save.feats, first, "x", FEATS.length, -1, 1.5] });
  check("업적: 받은 것·칭호가 저장에서 돌아오고 이상한 값은 버린다",
    back.feats.length === save.feats.length && back.title === first && loadedSave({ ...save, title: hundred }).title === -1 && importSave(save).feats.length === 0);
  const v = createVillage({ seed: 1, born: 0 }, new Map());
  v.join(0, loadedSave(save), false, 0);
  const joined = v.join(1, freshSave(), false, 0).find((o) => o.m.k === "hello");
  const seen = joined?.m.k === "hello" && joined.m.players.find((o) => o.s === 0)?.p.title === first;
  const off = v.take(0, { k: "title", id: -1 }, 1000).find((o) => o.to === "others" && o.m.k === "me");
  check("업적: 단 칭호는 방 사람들에게 보이고, 떼면 알린다 (이름 위)", seen && off?.m.k === "me" && off.m.p.title === undefined);
  const st = freshStats();
  noteStats(st, { sp: 0, size: SPECIES[0].min, v: 3 });
  check("기록: 색변종은 번호마다도 센다", st.color === 1 && st.variant[2] === 1 && st.variant.length === COLOR_PALETTES);
}

{
  // 떼 크기는 성김(물고기 한 마리당 넓이) ÷ SCHOOL_AREA 를 버림한 것 (아주 성긴 곳만 뭉친다)
  const want = (z: Zone) => schoolFor(zoneAreas()[z] / FISH_COUNT[z]);
  check("떼 크기: 아주 성긴 곳만 뭉친다 (FISH_SCHOOL)", (Object.keys(FISH_COUNT) as Zone[]).every((z) => FISH_SCHOOL[z] === want(z)));
}

{
  // 사료: 펫샵에서 한 봉투 (FOOD_SACK 번), 가방 한 칸, 배고픈 데리고 다니는 펫에게만 한 번씩 (서버가 먹은 때를 정한다)
  const s = { ...freshSave(), coins: FOOD_PRICE * 3 };
  buy(s, { kind: "pet", pet: 5 }, 0);
  s.coins = FOOD_PRICE * 2;
  const bought = buy(s, { kind: "food" }) && s.food[0] === FOOD_SACK && useUsed(s) === 1 && s.coins === FOOD_PRICE;
  check("사료: 한 봉투가 소모품 한 칸", bought && buy(s, { kind: "food" }) && useUsed(s) === 2 && bagUsed(s) === 0);
  const full = !feedPet(s, HUNGRY_AFTER - 1);
  const ate = feedPet(s, HUNGRY_AFTER + 1) && s.food[0] === FOOD_SACK * 2 - 1 && s.pets[0].fed === HUNGRY_AFTER + 1 && useUsed(s) === 2;
  check("사료: 배고플 때만 한 번 먹고 그때를 적는다", full && ate && !feedPet(s, HUNGRY_AFTER + 2));
  s.food[0] = 0;
  check("사료: 없으면 못 준다", !feedPet(s, HUNGRY_AFTER * 3));
  const packed = { ...freshSave(), coins: FOOD_PRICE, seeds: [SEED_STACK * USE_MAX] };
  check("사료: 소모품 칸이 꽉 차면 못 산다", goodsPrice(packed, { kind: "food" }) === null && !buy(packed, { kind: "food" }));
  check("사료: 저장에서 돌아오고 이상한 값은 버린다", loadedSave({ ...freshSave(), food: [30] }).food[0] === 30 && loadedSave({ ...freshSave(), food: [-1] }).food[0] === 0);
  // 접속해 있는 동안만 배고파진다: 나간 때부터 다시 들어온 때까지는 안 센다
  const away = { ...freshSave(), pets: [{ kind: 0, name: "", fed: 1000 }, { kind: 1, name: "", fed: 0 }], away: 5000 };
  const moved = shiftFed(away, 9000) && away.pets[0].fed === 5000 && away.pets[1].fed === 0 && away.away === 0;
  check("펫: 꺼져 있던 동안은 배고파지지 않는다", moved && !shiftFed(away, 20000) && away.pets[0].fed === 5000 &&
    loadedSave({ ...freshSave(), away: "x" }).away === 0 && loadedSave({ ...freshSave(), away: 7 }).away === 7);
  check("친밀도: 먹이를 먹으면 쌓인다", s.pets[0].bond === BOND_FEED && bondLevel(s.pets[0]) === 1);
  const top = { kind: 0, name: "", fed: 0, bond: BOND_NEED[3] - 1 };
  check("친밀도: 단계가 오르면 알리고 끝 점수에서 멈춘다", addBond(top, 1) && bondLevel(top) === 4 && !addBond(top, 1) &&
    (addBond(top, 9999), top.bond === BOND_MAX && bondLevel(top) === BOND_NEED.length));
  const kept = loadedSave({ ...freshSave(), pets: [{ kind: 0, name: "", fed: 0, bond: 50 }, { kind: 1, name: "", fed: 0, bond: 99999 }, { kind: 2, name: "", fed: 0 }], pet: 0 });
  check("친밀도: 저장에서 돌아오고 이상한 값은 버린다", kept.pets[0].bond === 50 && kept.pets[1].bond === 0 && kept.pets[2].bond === 0);
  // 서버: 지시 없이 데리고 다닌 시간 1분마다, 쓰다듬기는 간격마다 (메시지가 올 때 센다)
  const v = createVillage({ seed: 1, born: 0 }, new Map());
  v.join(0, loadedSave({ ...freshSave(), pets: [{ kind: 0, name: "", fed: 0, bond: 0 }], pet: 0 }), false, 0);
  const me = (x: number, po?: { m: 1 | 2; x: number; y: number; t: number }) => ({ k: "me" as const, p: { ...SPAWN[0], x, on: null, bob: null, hat: -1, hair: 0, eye: 0, blush: 0, shape: 0, outfit: -1, color: 0, fk: null, pet: null, po } });
  v.take(0, me(SPAWN[0].x), 125_000);
  const walked = v.saveOf(0)!.pets[0].bond;
  v.take(0, me(SPAWN[0].x, { m: 1, x: SPAWN[0].x, y: SPAWN[0].y, t: 1 }), 126_000);
  const ordered = v.saveOf(0)!.pets[0].bond;
  v.take(0, me(SPAWN[0].x, { m: 1, x: SPAWN[0].x, y: SPAWN[0].y, t: 1 }), 500_000);
  const waited = v.saveOf(0)!.pets[0].bond;
  check("친밀도: 데리고 다닌 1분마다 · 따른 지시 · 기다리게 한 동안은 안 센다", walked === 2 && ordered === 3 && waited === 3);
  v.take(0, { k: "pet-pat" }, 600_000);
  v.take(0, { k: "pet-pat" }, 601_000);
  v.take(0, { k: "pet-pat" }, 600_000 + BOND_PAT_GAP);
  check("친밀도: 쓰다듬기는 간격마다 한 번", v.saveOf(0)!.pets[0].bond === 5);
  check("사료: 팔 수 없다", !sellItems({ ...freshSave(), food: [12] }, { catches: [], stock: [{ kind: "food" as never, id: 0, count: 12 }] }));
}

checkDig(check);
checkGacha(check);
checkSlot(check);
checkHaunt(check);
checkBlackjack(check);

console.log(failed ? `\n실패 ${failed}개` : "\n모두 통과");
process.exit(failed ? 1 : 0);
