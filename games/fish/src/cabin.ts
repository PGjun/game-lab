import { bagFull, type Save } from "./economy";
import { DECO_HOLD, FURN_DECO } from "./decos";
import { FINDS } from "./finds";
import { FURN, FURN_MAX, FURN_STASH, furnFits, holdMax, holdOf, holdUsed, type Furn } from "./ships";
import type { Catch } from "./types";

/**
 * 선실 가구 규칙 (서버와 기기가 같이 쓴다: DOM 넣지 않는다). i 는 꾸밀 수 있는 배 자리 (shipIndex).
 * 가구는 장식품 뒤 종류 (decos.ts FURN_DECO + 가구 번호)라서 사기(배 가게)·팔기·창고·가방 자리는 장식품과 같다.
 * 여기는 가방 ↔ 내 배 선실 칸 옮기기만: 어항·채집통을 치우려면 든 것을 모두 꺼내야 한다. 안 되면 false.
 */
const idx = (v: unknown, hi: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= hi;
const have = (s: Save, f: number) => s.decos[FURN_DECO + f] ?? 0;

export function furnPlace(s: Save, i: number, f: unknown, cx: unknown, cy: unknown): boolean {
  const ship = s.ships[i];
  if (!ship || !idx(f, FURN.length - 1) || !idx(cx, 99) || !idx(cy, 99) || have(s, f) <= 0) return false;
  if (ship.furn.length >= FURN_MAX || !furnFits(i, ship.rooms, ship.furn, f, cx, cy)) return false;
  s.decos[FURN_DECO + f]--;
  ship.furn.push({ kind: f, cx, cy, fish: [] });
  return true;
}

/** 치우기: 가방에 자리가 있어야 한다 */
export function furnLift(s: Save, i: number, cx: unknown, cy: unknown): boolean {
  const ship = s.ships[i];
  const at = ship?.furn.findIndex((o) => o.cx === cx && o.cy === cy) ?? -1;
  if (at < 0 || ship.furn[at].fish.length || bagFull(s) || have(s, ship.furn[at].kind) >= DECO_HOLD) return false;
  while (s.decos.length <= FURN_DECO + ship.furn[at].kind) s.decos.push(0);
  s.decos[FURN_DECO + ship.furn[at].kind]++;
  ship.furn.splice(at, 1);
  return true;
}

/** 이 어항·채집통에 넣는 종류인가 (꽉 찼어도 true): 어항은 물고기와 모래사장에서 주운 것, 채집통은 곤충 */
export const tankTakes = (f: Pick<Furn, "kind">, c: Catch) => !c.dig && holdMax(f, holdOf(c)) > 0 && (!c.find || FINDS[c.sp]?.home === "beach");

/** 가방 물건 (번호 bagAt) → 어항·채집통 */
export function tankPut(s: Save, i: number, cx: unknown, cy: unknown, bagAt: unknown): boolean {
  const f = s.ships[i]?.furn.find((o) => o.cx === cx && o.cy === cy);
  if (!f || !idx(bagAt, s.bag.length - 1)) return false;
  const c = s.bag[bagAt];
  if (!tankTakes(f, c) || holdUsed(f, holdOf(c)) >= holdMax(f, holdOf(c))) return false;
  f.fish.push(...s.bag.splice(bagAt, 1));
  return true;
}

/** 어항·채집통에 든 것 (번호 n) → 가방 (가방이 꽉 차면 false) */
export function tankTake(s: Save, i: number, cx: unknown, cy: unknown, n: unknown): boolean {
  const f = s.ships[i]?.furn.find((o) => o.cx === cx && o.cy === cy);
  if (!f || !idx(n, f.fish.length - 1) || bagFull(s)) return false;
  s.bag.push(...f.fish.splice(n, 1));
  return true;
}

/** 선실에 개인 창고가 놓여 있나 (마을 창고를 배에서도 여는 자리) */
export const hasCabinStash = (s: Save, i: number) => !!s.ships[i]?.furn.some((o) => o.kind === FURN_STASH);
