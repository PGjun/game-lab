import { BOX_KINDS } from "./boxes";
import { BUGS } from "./bugs";
import { CROPS } from "./crops";
import { DEX_LISTS, DEX_TABS } from "./dex";
import { CONDITIONS, DIGS, isDirty } from "./digs";
import { bagUsed, loadedSave, stashUsed, type Stock } from "./economy";
import { FEATS } from "./feats";
import { FINDS } from "./finds";
import { SPECIES } from "./fishes";
import { bondLevel } from "./pets";
import { RANK_NEED, rankOf, rankScore } from "./rank";
import { BOATS, DECOS, FX_NAMES, HATS, OUTFITS, PETS, ROD_SKINS, RODS } from "./shop";
import type { Catch } from "./types";

/**
 * 저장 하나를 운영자가 읽을 글로 (운영자 서버 shared/server/src/admin.ts 가 쓴다, 한국어만, DOM 없음).
 * 종류 이름은 게임 표를 그대로 가져다 쓰니 새 종류를 넣어도 여기는 안 고친다. 새 저장 칸을 보이고 싶을 때만 한 줄 넣는다.
 */
/** facts 의 앞 둘(냥 · 뽑기권)은 화면에서 크게 보인다 (shared/server/admin/admin.js) */
export type SaveView = { title: string; away: number; facts: [string, string][]; lists: [string, string[]][] };

const num = (n: number) => n.toLocaleString("ko");

/** 같은 이름은 묶어서 "송사리 ×3" */
function tally(names: string[]): string[] {
  const n = new Map<string, number>();
  for (const s of names) n.set(s, (n.get(s) ?? 0) + 1);
  return [...n].map(([s, c]) => (c > 1 ? `${s} ×${num(c)}` : s));
}

function itemName(c: Catch): string {
  const { ko } = (c.dig ? DIGS : c.find ? FINDS : c.bug ? BUGS : SPECIES)[c.sp].name;
  const more = [c.v && "색변종", c.shine && "빛남", c.dig && isDirty(c) && "감정 전", c.dig && c.cond !== undefined && CONDITIONS[c.cond]?.name.ko, c.lock && "잠금"].filter(Boolean);
  return more.length ? `${ko} (${more.join("·")})` : ko;
}

const counted = (names: readonly { ko: string }[], counts: readonly number[], tail = "") =>
  counts.flatMap((n, i) => (n > 0 ? [`${names[i].ko}${tail} ×${num(n)}`] : []));
const stock = (s: Stock) => [...counted(DECOS, s.decos), ...counted(CROPS, s.produce), ...counted(CROPS, s.seeds, " 씨앗"), ...(s.food[0] ? [`사료 ${num(s.food[0])}번`] : [])];

export function saveView(raw: unknown): SaveView {
  const s = loadedSave(raw);
  const feat = FEATS[s.title]?.reward;
  const score = rankScore(s.stats);
  const st = s.stats;
  const list = (name: string, items: string[]): [string, string[]] => [`${name} ${items.length}`, items];
  return {
    title: feat && "title" in feat ? feat.title.ko : "",
    away: s.away,
    facts: [
      ["냥", num(s.coins)],
      ["뽑기권", num(s.tickets)],
      ["이벤트 뽑기권", num(s.xmasTickets)],
      ["상자", counted(BOX_KINDS.map((b) => b.name), s.boxes).join(" · ") || "없음"],
      ["랭크", `${rankOf(score) + 1} / ${RANK_NEED.length} (${num(score)}점)`],
      ["낚싯대", RODS[s.rod].ko],
      ["미끼", num(s.bait)],
      ["탐지기", s.detector ? "있음" : "없음"],
      ["도감", DEX_TABS.map((k, i) => `${["물고기", "곤충", "줍는 것"][i]} ${s.dex[k].filter((v) => v > 0).length}/${DEX_LISTS[k].length}`).join(" · ")],
      ["업적", `${s.feats.length} / ${FEATS.length}`],
      ["의뢰", `${num(st.quests)}번`],
      ["판 돈", num(st.sold)],
      ["빙고 슬롯", `${num(st.slotSpins)}번 · 건 돈 ${num(st.slotBet)} · 받은 돈 ${num(st.slotWon)}`],
      ["블랙잭", `${num(st.bjHands)}판 · 건 돈 ${num(st.bjBet)} · 받은 돈 ${num(st.bjWon)}`],
      ["침몰", num(st.wreck)],
    ],
    lists: [
      [`가방 ${bagUsed(s)}/${s.bagMax}`, [...tally(s.bag.map(itemName)), ...stock(s)]],
      [`창고 ${stashUsed(s)}/${s.stashMax}`, [...tally(s.stash.items.map(itemName)), ...stock(s.stash)]],
      list("옷", s.outfits.map((i) => OUTFITS[i].ko)),
      list("머리 장식", s.hats.map((i) => HATS[i].ko)),
      list("낚싯대 모습 · 효과", [...s.rodSkins.map((i) => ROD_SKINS[i].ko), ...s.fxs.map((i) => FX_NAMES[i].ko)]),
      list("배", s.boats.map((i) => BOATS[i].ko)),
      list("펫", s.pets.map((p) => `${PETS[p.kind].ko}${p.name ? ` "${p.name}"` : ""} (친밀도 ${bondLevel(p)})`)),
    ],
  };
}
