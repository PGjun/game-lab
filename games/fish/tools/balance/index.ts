/**
 * 밸런스 표: `pnpm balance`. 게임 코드의 값·확률·나오는 수를 그대로 가져다 셈한다 (값을 바꾸면 표도 바뀐다).
 * 늘 같은 마을 씨앗·같은 시각으로 셈하니 바꾸기 전·후를 나란히 비교할 수 있다.
 */
import { BAG_START } from "../../src/economy";
import { bugValue, FIND_HOMES, FIND_HOME_NAMES, findValue, fishValue, HABITATS, HABITAT_NAMES, PART_NAMES, PARTS, ZONE_NAMES, ZONES } from "./values";
import { FISH_ZONES, fishJobs, fishRows, type FishAvg } from "./fishing";
import { rankGroup, rankNum, SKILLS } from "../../src/rank";
import { runJobs } from "./pool";
import { baitEach, detectorPrice, digDayInfo, digRows, farmRows, gardenPrice, questRows, rerollPrice, shopRows } from "./extras";

/** 마을 씨앗 · 셈을 시작하는 마을 시계 (초) · 줍기·곤충을 흉내 내는 시간 (초, 귀한 것 운이 고르게 섞이게 길게) */
const SEED = 1;
const T0 = 20_000;
const GATHER_TIME = 12 * 3600;

const n = (v: number | null) => (v === null ? "-" : Math.round(v).toLocaleString("ko-KR"));
const d1 = (v: number) => (Math.round(v * 10) / 10).toString();
function table(head: string[], rows: (string | number)[][]) {
  console.log(`| ${head.join(" | ")} |`);
  console.log(`|${head.map(() => "---").join("|")}|`);
  for (const r of rows) console.log(`| ${r.join(" | ")} |`);
  console.log();
}
const started = Date.now();

console.log("# 밸런스 표\n");
console.log(`마을 씨앗 ${SEED}. 시간당은 혼자, 실수 없이 할 때의 최대치이고 가방 팔러 가는 시간은 뺐다. 가방 ${BAG_START}칸 기준으로 몇 분마다 팔러 가야 하는지 같이 적었다.\n`);

console.log("## 하나 기대값 (냥)\n");
table(["물고기", ...PART_NAMES], ZONES.map((z) => [ZONE_NAMES[z], ...PARTS.map((p) => n(fishValue(z, p)))]));
table(["곤충", ...PART_NAMES], HABITATS.map((h) => [HABITAT_NAMES[h], ...PARTS.map((p) => n(bugValue(h, p)))]));
table(["줍는 것", "한 개"], FIND_HOMES.map((h) => [FIND_HOME_NAMES[h], n(findValue(h))]));

console.log("## 시간당 수입\n");
// 오래 걸리는 줍기·곤충을 먼저 넣고, 낚시는 곳·방법마다 따로 (코어마다 나눠 셈)
// 숙련: 대표 랭크 (견습 1 · 숙련 1 · 전문 1 · 명인 1) 의 효과로 큰 것 위주·미끼 없이 (한 자리 · 따라다님)
const RANKS = [5, 8, 11, 14];
const BIG_MODES = [{ bait: false, moving: false, big: true }, { bait: false, moving: true, big: true }];
const rankJobs = RANKS.flatMap((r) => FISH_ZONES.flatMap((zone) => BIG_MODES.map((m) => ({ kind: "fish" as const, seed: SEED, t0: T0, job: { zone, ...m, skill: SKILLS[r] } }))));
const plainJobs = fishJobs(SEED, T0);
// 깊은 바다를 배(중형 선박)로 돌 때: 다 잡기 · 찾아서만 · 큰 것 · 큰 것 찾아서만
const DEEP_BOAT = [{ big: false, quiet: true }, { big: false, quiet: false }, { big: true, quiet: true }, { big: true, quiet: false }];
const deepBoatJobs = DEEP_BOAT.map((m) => ({ kind: "fish" as const, seed: SEED, t0: T0, job: { zone: "deep" as const, bait: false, moving: true, boat: true, ...m } }));
// 먼바다 새 떼(어군)만 쫓을 때: 큰 것 위주 · 찾아서만
const flockJob = { kind: "fish" as const, seed: SEED, t0: T0, job: { zone: "open" as const, bait: false, moving: true, big: true, quiet: false, flock: true } };
// 먼바다 낚시 (큰 것 · 찾아서만) + 곁에 보이는 나무 상자 들르기
const openCrateJob = { kind: "fish" as const, seed: SEED, t0: T0, job: { zone: "open" as const, bait: false, moving: true, big: true, quiet: false, crates: true } };
const [finds, bugs, crate, ...fishAvgs] = await runJobs([
  { kind: "finds", seed: SEED, t0: T0, dur: GATHER_TIME },
  { kind: "bugs", seed: SEED, t0: T0, dur: GATHER_TIME },
  { kind: "crate", seed: SEED, t0: T0, dur: GATHER_TIME },
  ...plainJobs,
  ...rankJobs,
  ...deepBoatJobs,
  openCrateJob,
  flockJob,
]);
const fishing = fishRows(fishAvgs.slice(0, plainJobs.length) as FishAvg[]);
const rankAvgs = fishAvgs.slice(plainJobs.length, plainJobs.length + rankJobs.length) as FishAvg[];
const deepBoat = fishAvgs.slice(plainJobs.length + rankJobs.length, plainJobs.length + rankJobs.length + deepBoatJobs.length) as FishAvg[];
const openCrate = fishAvgs[fishAvgs.length - 2] as FishAvg;
const flockAvg = fishAvgs[fishAvgs.length - 1] as FishAvg;
const bagMin = (perHour: number) => (perHour > 0 ? d1((BAG_START / perHour) * 60) : "-");
console.log("낚시는 두 방법 중 더 버는 쪽: '따라다님'은 찌 곁에 물고기가 없으면 가까운 물고기 곁으로 옮겨 다시 던질 때, '한 자리'는 한 곳에서 기다릴 때 (조용한 입질). 줍기·곤충은 가장 빨리 닿는 것부터 쫓을 때 (장애물 없이 곧게 걷는다고 셈).\n");
table(
  ["활동", "시간당 냥", "시간당 개수", "하나", "가방 참 (분)", "방법"],
  [
    ...fishing.map((f) => {
      const roam = f.roam.coins >= f.stay.coins;
      const b = roam ? f.roam : f.stay;
      return [`낚시 · ${ZONE_NAMES[f.zone]}`, n(b.coins), n(b.fish), n(b.coins / Math.max(1, b.fish)), bagMin(b.fish), roam ? "따라다님" : "한 자리"];
    }),
    ["줍기 (마을 전체)", n(finds.coins), n(finds.n), n(finds.coins / Math.max(1, finds.n)), bagMin(finds.n), "쫓기"],
    ["곤충 (마을 전체)", n(bugs.coins), n(bugs.n), n(bugs.coins / Math.max(1, bugs.n)), bagMin(bugs.n), "쫓기"],
    ["나무 상자 (먼바다, 중형 선박)", n(crate.coins), n(crate.n), n(crate.coins / Math.max(1, crate.n)), bagMin(crate.n * 2.5), "배로 쫓기, 상자마다 1~4개"],
  ],
);

console.log("## 큰 것 위주 낚시\n");
console.log("그림자가 그 곳 가운데값 이상인 물고기만 노리고 작은 것은 지나칠 때 (두 방법 중 더 버는 쪽, 조용한 입질은 못 고르니 그대로).\n");
table(
  ["곳", "그림자 기준", "다 잡기 시간당", "큰 것 위주 시간당", "시간당 개수", "하나", "방법", "+ 미끼 시간당", "미끼 값 빼고"],
  fishing.map((f) => {
    const all = Math.max(f.roam.coins, f.stay.coins);
    const roam = f.bigRoam.coins >= f.bigStay.coins;
    const b = roam ? f.bigRoam : f.bigStay;
    const bb = f.bigBait.coins >= f.bigBaitStay.coins ? f.bigBait : f.bigBaitStay;
    const net = bb.coins - bb.fish * baitEach();
    return [ZONE_NAMES[f.zone], `${Math.round(f.cut)} 이상`, n(all), n(b.coins), n(b.fish), n(b.coins / Math.max(1, b.fish)), roam ? "따라다님" : "한 자리", n(bb.coins), n(net)];
  }),
);

console.log("## 찾아서만 낚시\n");
console.log("조용한 입질을 기다리지 않고, 보이는 물고기를 찾아 옮겨 다니며 낚을 때 (미끼 없이). 깊은 바다(배)는 중형 선박으로 깊은 바다를 돌 때.\n");
table(
  ["곳", "조용한 입질 포함 (다 잡기)", "찾아서만 (다 잡기)", "조용한 입질 포함 (큰 것)", "찾아서만 (큰 것)"],
  fishing.map((f) => {
    const big = Math.max(f.bigRoam.coins, f.bigStay.coins);
    return [ZONE_NAMES[f.zone], n(Math.max(f.roam.coins, f.stay.coins)), n(f.findRoam.coins), n(big), n(f.findBig.coins)];
  }).concat([["깊은 바다(배)", ...deepBoat.map((a) => n(a.coins))]]),
);
console.log(`먼바다 새 떼(어군)만 쫓기 (큰 것 · 찾아서만): ${n(flockAvg.coins)} 냥 · ${n(flockAvg.fish)} 마리\n`);
console.log(`먼바다 낚시 + 곁에 보이는 나무 상자 들르기 (큰 것 · 찾아서만): ${n(openCrate.coins)} 냥 (물고기 ${n(openCrate.coins - (openCrate.crateCoins ?? 0))} · 상자 ${n(openCrate.crateCoins ?? 0)}, 상자 ${n(openCrate.crates ?? 0)}개) · ${n(openCrate.fish)} 마리\n`);

const RANK_NAMES = ["초보", "견습", "숙련", "전문", "명인"];
console.log("## 숙련 (랭크 효과, 큰 것 위주·미끼 없이)\n");
console.log("랭크 효과(rank.ts)를 켜고 큰 것 위주로 낚을 때 시간당 냥 (괄호는 초보 3 보다 늘어난 만큼, 두 방법 중 더 버는 쪽).\n");
table(
  ["곳", "초보 3", ...RANKS.map((r) => `${RANK_NAMES[rankGroup(r)]} ${rankNum(r)}`)],
  fishing.map((f, z) => {
    const base = Math.max(f.bigRoam.coins, f.bigStay.coins);
    return [
      ZONE_NAMES[f.zone],
      n(base),
      ...RANKS.map((_, k) => {
        const i = (k * FISH_ZONES.length + z) * BIG_MODES.length;
        const v = Math.max(rankAvgs[i].coins, rankAvgs[i + 1].coins);
        return `${n(v)} (${v >= base ? "+" : ""}${Math.round((v / base - 1) * 100)}%)`;
      }),
    ];
  }),
);

console.log(`## 미끼 (낚을 때마다 하나, 하나에 ${n(baitEach())}냥, 따라다님 기준)\n`);
table(
  ["곳", "안 쓰면 시간당", "쓰면 시간당", "미끼 값 시간당", "남는 돈"],
  fishing.map((f) => {
    const cost = f.bait.fish * baitEach();
    return [ZONE_NAMES[f.zone], n(f.roam.coins), n(f.bait.coins), n(cost), n(f.bait.coins - cost - f.roam.coins)];
  }),
);

console.log(`## 농사 (텃밭 하나 ${n(gardenPrice())}냥, 다 자라면 바로 다시 심을 때)\n`);
table(
  ["작물", "다 자라기 (분)", "칸 하나 남는 돈", "텃밭 하나 시간당", "텃밭 값 뽑는 수확"],
  farmRows().map((r) => [r.name, d1(r.minutes), n(r.net), n(r.perHour), d1(r.payback)]),
);

const dig = digDayInfo();
console.log(`## 금속탐지 (탐지기 ${n(detectorPrice)}냥, 하나 값은 유물을 감정한 평균)\n`);
console.log(`메인 돈벌이가 아니라 하루 한 번 운을 보는 놀이: 사람마다 하루 ${dig.spots}개(모래사장 ${dig.zones[0]} · 잔디 ${dig.zones[1]})만 묻히고 자정에 새로 묻힌다. 평균보다 대박이 날 수 있는지를 본다 (다 못 찾아도 된다: 멀리 흩어진 나머지는 찾기 어렵다).\n`);
table(
  ["곳", "하나", "잡템 %", "유물 %", "해적주화 %", "금괴 %"],
  digRows().map((r) => [r.name, n(r.ev), d1(r.share.junk), d1(r.share.relic), d1(r.share.coin), d1(r.share.gold)]),
);
table(
  ["하루에 찾은 수", "기대 수입", "금괴 나오는 날 %", "금괴더미 나오는 날 %", "탐지기 값 뽑는 날"],
  [10, 15, dig.spots].map((k) => [k, n(dig.ev * k), d1((1 - (1 - dig.gold) ** k) * 100), d1((1 - (1 - dig.pile) ** k) * 100), d1(detectorPrice / (dig.ev * k))]),
);

console.log(`## 수집가 의뢰 (보너스는 물건값 위에 더 준다, 다시 고르기 ${n(rerollPrice)}냥)\n`);
table(["등급", "보너스", "하루 횟수"], questRows().map((q) => [q.name, `${n(q.min)} ~ ${n(q.max)}`, q.daily === null ? "제한 없음" : q.daily]));

const best = (z: string) => {
  const f = fishing.find((o) => o.zone === z);
  return f ? Math.max(f.roam.coins, f.stay.coins) : 0;
};
const beach = best("sea");
const deep = best("deep");
console.log("## 살 것: 몇 시간 벌어야 사나\n");
table(
  ["물건", "값", "바닷가 낚시 (시간)", "깊은 바다 낚시 (시간)"],
  shopRows().map((r) => [r.name, n(r.price), beach ? d1(r.price / beach) : "-", deep ? d1(r.price / deep) : "-"]),
);

console.log(`(셈 ${d1((Date.now() - started) / 1000)}초)`);
