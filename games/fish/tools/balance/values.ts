/**
 * 하나 잡을·주울 때 기대값 (냥): 게임의 고르기·크기 함수를 그대로 돌려서 고르게 나눈 평균.
 * 무작위 대신 0~1 을 촘촘히 훑으니 늘 같은 값이 나온다.
 */
import { priceOf, rollSize, rollSpecies, variantGain, type DayPart, type Zone } from "../../src/fishes";
import { bugPrice, rollBug, rollBugSize, type Habitat } from "../../src/bugs";
import { findPrice, rollFind, rollFindSize, type FindHome } from "../../src/finds";

export const PARTS: DayPart[] = [0, 1, 2, 3];
export const PART_NAMES = ["아침", "낮", "저녁", "밤"];
export const ZONES: Zone[] = ["river", "pond", "sea", "deep", "open"];
export const ZONE_NAMES: Record<Zone, string> = { river: "강", pond: "연못", sea: "바닷가", deep: "깊은 바다", open: "먼바다(배)" };
export const HABITATS: Habitat[] = ["field", "water", "light", "forest"];
export const HABITAT_NAMES: Record<Habitat, string> = { field: "꽃밭", water: "물가", light: "불빛", forest: "숲" };
/** 야자수(코코넛)는 겨울이라 안 나와서 뺀다 */
export const FIND_HOMES: FindHome[] = ["orchard", "beach", "shore", "rock"];
export const FIND_HOME_NAMES: Record<FindHome, string> = { orchard: "과수원", beach: "모래사장", shore: "밤 물가", palm: "야자수", rock: "갯바위" };

/** 크기를 훑는 칸 수 · 종류 고르기를 훑는 칸 수 (아주 드문 것도 몫이 맞게 촘촘히) */
const STEPS = 400;
const PICKS = 4000;
const grid = (f: (u: number) => number) => {
  let a = 0;
  for (let i = 0; i < STEPS; i++) a += f((i + 0.5) / STEPS);
  return a / STEPS;
};
/** 고르기 함수가 u 에서 무엇을 고르나 → 종류마다 나올 몫 */
function shares(pick: (u: number) => number): Map<number, number> {
  const out = new Map<number, number>();
  for (let i = 0; i < PICKS; i++) {
    const sp = pick((i + 0.5) / PICKS);
    if (sp >= 0) out.set(sp, (out.get(sp) ?? 0) + 1 / PICKS);
  }
  return out;
}
const mean = (m: Map<number, number>, value: (sp: number) => number) => [...m].reduce((a, [sp, w]) => a + w * value(sp), 0);

/** 이 곳·때 물고기 한 마리 (없으면 null) */
export function fishValue(zone: Zone, part: DayPart): number | null {
  const m = shares((u) => rollSpecies(zone, part, () => u));
  if (!m.size) return null;
  return mean(m, (sp) => grid((r) => priceOf(sp, rollSize(sp, () => r))) + variantGain(sp));
}

/** 이 곳·때 곤충 한 마리 (안 나오면 null) */
export function bugValue(home: Habitat, part: DayPart): number | null {
  const m = shares((u) => rollBug(home, part, () => u));
  if (!m.size) return null;
  return mean(m, (sp) => grid((r) => bugPrice(sp, rollBugSize(sp, () => r))));
}

/** 이 곳 줍는 것 한 개 */
export function findValue(home: FindHome): number {
  const m = shares((u) => rollFind(home, () => u));
  return mean(m, (sp) => grid((r) => findPrice(sp, rollFindSize(sp, () => r))));
}
