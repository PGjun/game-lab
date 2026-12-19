import type { Save } from "./economy";
import { SPECIES, type Zone } from "./fishes";
import type { Stats } from "./stats";

/**
 * 업적 (서버도 씀): 이름이 곧 할 일, 다 하면 받기로 보상 하나 (냥 · 칭호 · 머리 장식).
 * 진행은 저장(기록 stats.ts · 도감 · 배 · 펫 · 선실)에서 늘 다시 세고, 받은 업적 번호만 저장한다 (Save.feats, 단 칭호 Save.title).
 * 종류(물고기·곤충·줍는 것)는 계속 늘어나니 "전부 모으기"는 두지 않고 정한 수로 센다.
 * 같은 셈의 단계 업적(chain, 예: 물고기 1 → 100 → 1,000 → 5,000)은 앞 단계를 받아야 다음 단계가 보이고 받을 수 있다.
 * 저장이 번호를 쓰므로 새 업적은 맨 뒤에만 붙인다. 받기 셈은 economy.ts 의 takeFeat, 창은 featsui.ts
 */
type Name = { ko: string; ja: string };
export type FeatReward = { coins: number } | { title: Name } | { hat: number };
/** chain: 단계 업적 묶음 (같은 묶음은 표 순서대로 하나씩) */
export type Feat = { name: Name; need: number; count: (s: Save) => number; reward: FeatReward; chain?: string };

const LEGEND = 4;
const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
const fishWhere = (st: Stats, keep: (i: number) => boolean) => sum(st.fish.filter((_, i) => keep(i)));
const zoneFish = (zone: Zone) => (s: Save) => fishWhere(s.stats, (i) => SPECIES[i]?.zone === zone);
const kinds = (list: readonly number[]) => list.filter((size) => size > 0).length;

const fish = (s: Save) => sum(s.stats.fish);
const legend = (s: Save) => fishWhere(s.stats, (i) => SPECIES[i]?.rarity === LEGEND);
const variant = (v: number) => (s: Save) => s.stats.variant[v - 1] ?? 0;
const title = (ko: string, ja: string): FeatReward => ({ title: { ko, ja } });
const coins = (n: number): FeatReward => ({ coins: n });
const hat = (n: number): FeatReward => ({ hat: n });
const feat = (ko: string, ja: string, need: number, count: (s: Save) => number, reward: FeatReward, chain?: string): Feat => ({ name: { ko, ja }, need, count, reward, chain });

/** 색변종 이름 (texts.ts 의 v1~v8 과 같게, 칭호로 준다) */
const VARIANT_TITLES: [string, string][] = [
  ["노을", "ゆうやけ"], ["얼음", "こおり"], ["보라", "すみれ"], ["숲", "もり"],
  ["벚꽃", "さくら"], ["깊은 바다", "しんかい"], ["흑요", "こくよう"], ["백금", "プラチナ"],
];

export const FEATS: readonly Feat[] = [
  // 낚시
  feat("첫 물고기", "はじめての魚", 1, fish, title("새내기 낚시꾼", "新米釣り人"), "fish"),
  feat("물고기 100마리", "魚 100匹", 100, fish, coins(3000), "fish"),
  feat("물고기 1,000마리", "魚 1,000匹", 1000, fish, hat(21), "fish"),
  feat("물고기 5,000마리", "魚 5,000匹", 5000, fish, title("베테랑 낚시꾼", "ベテラン釣り人"), "fish"),
  // 곳마다
  feat("강 물고기 300마리", "川の魚 300匹", 300, zoneFish("river"), title("강 낚시꾼", "川の釣り人")),
  feat("연못 물고기 300마리", "池の魚 300匹", 300, zoneFish("pond"), title("연못 낚시꾼", "池の釣り人")),
  feat("바닷가 물고기 300마리", "海辺の魚 300匹", 300, zoneFish("sea"), title("바닷가 낚시꾼", "海辺の釣り人")),
  feat("깊은 바다 물고기 300마리", "深い海の魚 300匹", 300, zoneFish("deep"), title("선착장 낚시꾼", "桟橋の釣り人")),
  feat("먼바다 물고기 300마리", "沖の魚 300匹", 300, zoneFish("open"), title("배 낚시꾼", "船釣り人")),
  // 귀한 것
  feat("전설 물고기 낚기", "伝説の魚を釣る", 1, legend, coins(5000), "legend"),
  feat("전설 물고기 10마리", "伝説の魚 10匹", 10, legend, hat(23), "legend"),
  feat("전설 물고기 50마리", "伝説の魚 50匹", 50, legend, title("전설", "伝説"), "legend"),
  feat("월척 낚기", "大物を釣る", 1, (s) => s.stats.huge, coins(5000), "huge"),
  feat("월척 30마리", "大物 30匹", 30, (s) => s.stats.huge, title("월척", "大物"), "huge"),
  feat("빛나는 물고기 낚기", "かがやく魚を釣る", 1, (s) => s.stats.shine, title("빛나는", "かがやく"), "shine"),
  feat("빛나는 물고기 10마리", "かがやく魚 10匹", 10, (s) => s.stats.shine, hat(24), "shine"),
  feat("색변종 20마리", "色ちがい 20匹", 20, (s) => s.stats.color, title("무지개", "にじ")),
  // 색변종마다 (변종 번호 순)
  ...VARIANT_TITLES.map(([ko, ja], i) => feat(`${ko} 색변종 낚기`, `${ja}の色ちがいを釣る`, 1, variant(i + 1), title(ko, ja))),
  // 도감 (정한 종 수, 종류가 늘면 뒤에 단계를 붙인다)
  feat("물고기 20종", "魚 20種", 20, (s) => kinds(s.dex.fish), coins(5000), "fishKinds"),
  feat("물고기 40종", "魚 40種", 40, (s) => kinds(s.dex.fish), title("물고기 수집가", "魚コレクター"), "fishKinds"),
  feat("곤충 10종", "むし 10種", 10, (s) => kinds(s.dex.bug), coins(3000)),
  feat("줍는 것 10종", "ひろいもの 10種", 10, (s) => kinds(s.dex.find), coins(3000)),
  // 곤충·줍기
  feat("곤충 500마리", "むし 500匹", 500, (s) => sum(s.stats.bug), title("곤충 채집꾼", "むしとりっ子")),
  feat("줍기 500개", "ひろいもの 500個", 500, (s) => sum(s.stats.find), title("부지런한 손", "はたらき者")),
  // 의뢰·돈
  feat("의뢰 10번", "依頼 10回", 10, (s) => s.stats.quests, coins(5000), "quests"),
  feat("의뢰 100번", "依頼 100回", 100, (s) => s.stats.quests, title("해결사", "なんでも屋"), "quests"),
  feat("판 돈 100만", "売り上げ 100万", 1_000_000, (s) => s.stats.sold, title("큰손", "お大尽")),
  // 배·펫
  feat("첫 배 사기", "はじめての船", 1, (s) => s.boats.length, title("선장", "船長")),
  feat("첫 펫 데려오기", "はじめてのペット", 1, (s) => s.pets.length, title("집사", "飼い主")),
  feat("선실 2층 짓기", "船室を2階に", 1, (s) => (s.ships.some((ship) => ship.rooms.length >= 2) ? 1 : 0), hat(22)),
];

/** 업적 보상 머리 장식 번호들 (값 없이 업적으로만 받는다) */
export const FEAT_HATS: readonly number[] = FEATS.flatMap((f) => ("hat" in f.reward ? [f.reward.hat] : []));

/** 진행 (0~1) */
export const featProgress = (s: Save, id: number): number => Math.min(1, FEATS[id].count(s) / FEATS[id].need);
/** 다 했나 */
export const featDone = (s: Save, id: number): boolean => FEATS[id].count(s) >= FEATS[id].need;
/** 보이나: 받은 것, 묶음 없는 것, 묶음에서 앞 단계를 모두 받은 첫 단계 (뒤 단계는 숨긴다) */
export function featShown(s: Save, id: number): boolean {
  const chain = FEATS[id].chain;
  if (!chain || s.feats.includes(id)) return true;
  return FEATS.every((f, i) => i >= id || f.chain !== chain || s.feats.includes(i));
}
/** 보이고 다 했는데 아직 안 받은 업적 번호들 */
export const featsReady = (s: Save): number[] => FEATS.flatMap((_, id) => (featShown(s, id) && featDone(s, id) && !s.feats.includes(id) ? [id] : []));
/** 칭호를 주는 업적인가 */
export const givesTitle = (id: number): boolean => !!FEATS[id] && "title" in FEATS[id].reward;

const isId = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < FEATS.length;
/** 저장에서 읽기: 받은 업적 번호 (겹침 없이) · 단 칭호 (받은 칭호 업적만, 없으면 -1) */
export const loadFeats = (v: unknown): number[] => (Array.isArray(v) ? [...new Set(v.filter(isId))] : []);
export const loadTitle = (v: unknown, feats: readonly number[]): number => (isId(v) && feats.includes(v) && givesTitle(v) ? v : -1);
