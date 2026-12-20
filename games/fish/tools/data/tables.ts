/**
 * 물고기 데이터 표: 게임 코드(fishes.ts·ambient.ts·types.ts)를 그대로 읽어 밸런스 지표를 한 곳에 모은다 (값을 바꾸면 표도 바뀐다).
 * DOM 없이 표만 만든다: 시안 목록의 데이터 페이지(app/src/fish-data.ts)와 명령 `pnpm fish-data`(index.ts)가 같이 쓴다.
 */
import { FISH_GAP, FISH_LIFE } from "../../src/ambient";
import {
  COLOR_PALETTES,
  FISH_PRICE,
  FISH_TIER_SHARE,
  PALETTE_RATE,
  priceOf,
  RARE_PALETTE,
  RARE_PALETTES,
  RARITY,
  rollSize,
  SHINE_BONUS,
  SHINE_RATE,
  SHINE_RATE_COLOR,
  SIZE_BANDS,
  SIZE_FLOOR,
  SPECIES,
  speciesShares,
  timePrice,
  variantGain,
  VARIANT_BONUS,
  type DayPart,
  type Zone,
} from "../../src/fishes";
import { DAY_LEN, DAY_START_HOUR, FISH_COUNT, FISH_SCHOOL, HOUR, PART_START, SCHOOL_AREA, SCHOOL_MOVE, SCHOOL_R, shadowLen } from "../../src/types";
import { zoneAreas } from "../../src/world";

/** 칸: 글자 · 등급 표시 · 물고기 (그림 칸, 이름 글자) · 문제 칸 (빈 등급 등, 페이지는 빨갛게) */
export type Cell = string | number | { tier: number } | { fish: number } | { bad: string };
export type Table = { title: string; note: string; head: string[]; rows: Cell[][] };

const ZONES: { zone: Zone; name: string }[] = [
  { zone: "river", name: "강" },
  { zone: "pond", name: "연못" },
  { zone: "sea", name: "바닷가" },
  { zone: "deep", name: "깊은 바다 (선착장 끝)" },
  { zone: "open", name: "먼바다 (배)" },
];
const PARTS: DayPart[] = [0, 1, 2, 3];
const PART_NAMES = ["아침", "낮", "저녁", "밤"];
export const TIERS = ["흔함", "보통", "귀함", "아주 귀함", "전설"];
const LEGEND = 4;
/** 곳마다 반드시 있어야 하는 가장 흔한 등급 (깊은 바다·먼바다는 흔함 없이 보통부터) */
const FIRST_TIER: Record<Zone, number> = { river: 0, pond: 0, sea: 0, deep: 1, open: 1 };

/** 때마다 길이 (게임 시간 초) → 하루 중 몫 */
const PART_LEN = PARTS.map((p) => (p < 3 ? PART_START[p + 1] : DAY_LEN) - PART_START[p]);
const PART_SHARE = PART_LEN.map((l) => l / DAY_LEN);

/** 혼자 낚을 때 시간당 잡는 수: `pnpm balance` 시간당 수입 표의 "시간당 개수"를 옮긴 것 (입질·걷기 빠르기를 바꾸면 다시 옮긴다) */
const CATCH_PER_HOUR: Record<Zone, number> = { river: 159, pond: 141, sea: 151, deep: 105, open: 146 };
/** 하루(현실 DAY_LEN초) 내내 그 곳에서 낚을 때 이 물고기를 한 번이라도 잡을 확률: 때마다 잡는 수만큼 굴린다 */
const dayCatch = (zone: Zone, m: Map<number, number>[], sp: number) =>
  1 - m.reduce((a, s, p) => a * (1 - (s.get(sp) ?? 0)) ** ((CATCH_PER_HOUR[zone] * DAY_LEN * PART_SHARE[p]) / 3600), 1);

const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
const won = (v: number) => Math.round(v).toLocaleString("ko-KR");
const clock = (h: number) => {
  const m = Math.round((((h % 24) + 24) % 24) * 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
};
const partClock = (p: DayPart) => `${clock(DAY_START_HOUR + PART_START[p] / HOUR)}~${clock(DAY_START_HOUR + (PART_START[p] + PART_LEN[p]) / HOUR)}`;
const oneIn = (r: number) => `1/${Math.round(1 / r).toLocaleString("ko-KR")}`;
const realTime = (s: number) => (s >= 60 ? `${+(s / 60).toFixed(1)}분` : `${Math.round(s)}초`);

/** 크기 굴림을 고르게 훑은 칸 (rollSize 를 그대로 돌린다) */
const STEPS = 400;
const meanPrice = (sp: number) => {
  let a = 0;
  for (let i = 0; i < STEPS; i++) a += priceOf(sp, rollSize(sp, () => (i + 0.5) / STEPS));
  return a / STEPS;
};
/** 한 마리 기대값 (크기 평균 값 + 변종·빛남 기대 보너스) */
const fishMean = (sp: number) => meanPrice(sp) + variantGain(sp);
const sharesOf = (zone: Zone) => PARTS.map((p) => new Map(speciesShares(zone, p)));
const dayShare = (m: Map<number, number>[], sp: number) => m.reduce((a, s, p) => a + (s.get(sp) ?? 0) * PART_SHARE[p], 0);
const tierShare = (m: Map<number, number>, k: number) => [...m].filter(([sp]) => SPECIES[sp].rarity === k).reduce((a, [, w]) => a + w, 0);

export function fishTables(): Table[] {
  const out: Table[] = [];

  out.push({
    title: "하루",
    note: `게임 하루는 실제 ${realTime(DAY_LEN)}, 게임 1시간은 실제 ${realTime(HOUR)}. 때마다 나오는 물고기가 다르다.`,
    head: ["때", "게임 시각", "게임 시간", "실제", "하루 중"],
    rows: PARTS.map((p) => [PART_NAMES[p], partClock(p), `${(PART_LEN[p] / HOUR).toFixed(1)}시간`, realTime(PART_LEN[p]), pct(PART_SHARE[p], 0)]),
  });

  const allShare = FISH_TIER_SHARE.reduce((a, w) => a + w, 0);
  out.push({
    title: "등급",
    note: "몫: 어느 곳·때든 물고기가 하나 생길 때 이 등급일 확률 (등급을 먼저 뽑고 그 안에서 종류를 고른다). 그 때 등급이 비면 몫은 가장 흔한 등급으로 간다. 실제 값 = 기본값 × 물고기 배율 × 때 배율 × 크기 배율 (곳과 상관없다).",
    head: ["등급", "몫", "기본값", "원 안 나옴", "원 수", "칸 (도)", "바늘 (도/초)", "봐주는 횟수", "색변종 보너스", "빛남 보너스"],
    rows: RARITY.map((g, k) => [{ tier: k }, pct(FISH_TIER_SHARE[k] / allShare), g.price, pct(g.noRing, 0), `${g.rings[0]}~${g.rings[1]}`, g.zone, g.speed, g.misses, `+${VARIANT_BONUS[k]}`, `+${SHINE_BONUS[k]}`]),
  });

  let from = 0;
  let price: number = SIZE_FLOOR;
  out.push({
    title: "크기 구간",
    note: "모든 곳 같다. 위치는 그 물고기 크기 범위(최소~최대) 안 어디쯤인가. 구간 안에서 값 배율은 곧게 오른다. 그림자 길이는 크기로 정해지고 2m쯤부터 모두 같다.",
    head: ["구간", "범위 안 위치", "나올 확률", "값 배율"],
    rows: SIZE_BANDS.map((b, i) => {
      const row = [["작음~보통", "큼", "아주 큼", "대물", "초대물"][i] ?? `${i + 1}`, `${pct(from, 0)}~${pct(b.to, 0)}`, pct(b.odds), `${price.toFixed(2)} → ${b.price.toFixed(2)}`];
      from = b.to;
      price = b.price;
      return row;
    }),
  });

  const rareRate = PALETTE_RATE / RARE_PALETTE;
  const colorAll = PALETTE_RATE * (COLOR_PALETTES - RARE_PALETTES.length) + rareRate * RARE_PALETTES.length;
  out.push({
    title: "변종",
    note: "잡을 때 서버가 정한다. 보너스는 원래 값에 더한다 (등급표). 빛남은 색과 따로 굴려 겹칠 수 있다.",
    head: ["종류", "확률", "보너스"],
    rows: [
      [`색변종 하나 (보통 색 ${COLOR_PALETTES - RARE_PALETTES.length}개)`, oneIn(PALETTE_RATE), "등급 보너스"],
      [`색변종 하나 (드문 색 ${RARE_PALETTES.length}개)`, oneIn(rareRate), `등급 보너스 × ${RARE_PALETTE}`],
      ["색변종 아무거나", oneIn(colorAll), ""],
      ["빛남 (보통 색)", oneIn(SHINE_RATE), "빛남 보너스"],
      ["빛남 (색변종일 때)", oneIn(SHINE_RATE_COLOR), "빛남 보너스"],
    ],
  });

  out.push({
    title: "곳",
    note: `값은 곳과 상관없이 물고기 배율 ×${FISH_PRICE}. 물고기 하나는 ${FISH_LIFE[0]}~${FISH_LIFE[1]}초 살다 사라지고 리스폰 틈만큼 비었다가 새로 나온다 (잡으면 남은 삶 + 틈 동안 빈다). 넓이는 100×100 칸 수, 한 마리당 넓이 = 넓이 ÷ 물고기 수. 떼: 한 마리당 넓이 ÷ ${SCHOOL_AREA} 를 버림한 수만큼 한 무리로 생긴다 (1 이면 안 뭉침, 무리 자리는 ${SCHOOL_MOVE / 60}분마다 바뀌고 반경 ${SCHOOL_R} 안에서 생긴다). 한 마리 기대값: 그 때 나올 확률 × 크기 평균 값 + 변종 기대 보너스. 시간당 수입은 pnpm balance.`,
    head: ["곳", "물고기 수", "넓이", "한 마리당 넓이", "떼", "리스폰 틈", "종류", ...PART_NAMES.map((n) => `한 마리 · ${n}`), "한 마리 · 하루"],
    rows: ZONES.map(({ zone, name }) => {
      const per = sharesOf(zone).map((s) => [...s].reduce((a, [sp, w]) => a + w * fishMean(sp), 0));
      return [
        name,
        FISH_COUNT[zone],
        Math.round(zoneAreas()[zone]),
        (Math.round((zoneAreas()[zone] / FISH_COUNT[zone]) * 10) / 10).toString(),
        FISH_SCHOOL[zone],
        `${FISH_GAP[zone]}초`,
        SPECIES.filter((s) => s.zone === zone).length,
        ...per.map(won),
        won(per.reduce((a, v, p) => a + v * PART_SHARE[p], 0)),
      ];
    }),
  });

  out.push({
    title: "곳·때마다 등급 몫",
    note: "그 곳·그 때 물고기가 하나 생길 때 등급마다 확률. 문제 칸(페이지 빨강, 글자 표 ✗): 흔함(깊은 바다·먼바다는 보통)~아주 귀함 중 빈 등급 (몫이 가장 흔한 등급으로 넘어감). 전설은 시간대마다 비어도 된다.",
    head: ["곳", "때", ...TIERS, "전설 하루 평균"],
    rows: ZONES.flatMap(({ zone, name }) => {
      const m = sharesOf(zone);
      const legendDay = m.reduce((a, s, p) => a + tierShare(s, LEGEND) * PART_SHARE[p], 0);
      return PARTS.map((p, i): Cell[] => [
        i ? "" : name,
        PART_NAMES[p],
        ...RARITY.map((_, k): Cell => {
          const w = tierShare(m[p], k);
          return w ? pct(w) : k < LEGEND && k >= FIRST_TIER[zone] ? { bad: "-" } : "-";
        }),
        i ? "" : pct(legendDay, 2),
      ]);
    }),
  });

  for (const { zone, name } of ZONES) {
    const list = SPECIES.map((_, i) => i).filter((i) => SPECIES[i].zone === zone).sort((a, b) => SPECIES[a].rarity - SPECIES[b].rarity || a - b);
    const m = sharesOf(zone);
    out.push({
      title: `${name} · ${list.length}종`,
      note: `하루 잡을 확률: 하루(${realTime(DAY_LEN)}) 내내 혼자 여기서 낚을 때 (시간당 ${CATCH_PER_HOUR[zone]}마리) 한 번이라도 잡을 확률.`,
      head: ["이름", "등급", "더·덜 나옴", "크기 (cm)", "그림자", "나오는 때", "때 배율", ...PART_NAMES, "하루", "하루 잡을 확률", "값 (최소~최대)", "평균 값"],
      rows: list.map((sp) => {
        const s = SPECIES[sp];
        return [
          { fish: sp },
          { tier: s.rarity },
          s.odds === undefined ? "" : `×${s.odds}`,
          `${s.min}~${s.max}`,
          `${Math.round(shadowLen(s.min))}~${Math.round(shadowLen(s.max))}`,
          s.when ? s.when.map((p) => PART_NAMES[p]).join("·") : "하루 종일",
          timePrice(sp) === 1 ? "" : `×${timePrice(sp).toFixed(2)}`,
          ...m.map((x) => (x.has(sp) ? pct(x.get(sp)!) : "-")),
          pct(dayShare(m, sp), 2),
          pct(dayCatch(zone, m, sp)),
          `${won(priceOf(sp, s.min))}~${won(priceOf(sp, s.max))}`,
          won(meanPrice(sp)),
        ];
      }),
    });
  }
  return out;
}
