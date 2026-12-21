/**
 * 블랙잭 규칙 (서버도 씀: DOM 금지). 광장 게임장 왼편 딜러 탁자 (자리 world.ts BLACKJACK).
 * 쉬운 규칙만: 한 장 더(히트) · 그만(스탠드). 스플릿·보험·더블·항복은 없다.
 * - 카드는 매번 52장에서 고르게 한 장 (끝없는 덱): 서버가 덱을 들고 있을 필요가 없다.
 * - 처음에 나 2장, 딜러 2장 (1장은 엎어 둠). 내가 그만하면 딜러는 16 이하면 받고 17 이상이면 선다 (부드러운 17도 선다).
 * - 21을 넘으면 버스트(짐). 딜러가 버스트면 내가 이김. 같으면 무승부(건 돈 돌려받음).
 * - 처음 2장이 21(A + 10·J·Q·K)이면 블랙잭: 건 돈의 2.5배를 받는다. 이기면 2배.
 * - 딜러가 블랙잭이면 바로 펼쳐 끝 (나도 블랙잭이면 무승부).
 * 판 중인 것은 사람 저장 Save.bj 에 (방이 잠들어도 이어진다). 숨길 것이 없게 딜러의 엎은 카드는 저장하지 않는다:
 * 처음에 딜러 블랙잭인지만 굴려 보고, 아니면 펼칠 때 "블랙잭이 안 되는 카드" 중에서 새로 뽑는다 (끝없는 덱이라 확률이 같다).
 */

/** 걸 수 있는 돈 (이 중 하나만 받는다) */
export const BJ_BETS = [100, 200, 300, 400, 500];
/** 한 판 시작부터 다음 판 시작까지 (ms, 서버): 몰아 보내기만 막는다 */
export const BJ_GAP = 800;
/** 내 카드 끝 (끝없는 덱에서 21을 안 넘는 가장 긴 손패는 11장) */
export const BJ_MAX_CARDS = 11;
/** 딜러가 서는 수 */
export const DEALER_STAND = 17;
/** 받는 돈 = 건 돈 × 배수 (건 돈 포함) */
export const BJ_PAY = { win: 2, blackjack: 2.5, push: 1, lose: 0 } as const;

/** 카드 0~51: 무늬 = c / 13 (0 스페이드 · 1 하트 · 2 다이아 · 3 클럽), 숫자 = c % 13 (0 A · 1~9 → 2~10 · 10 J · 11 Q · 12 K) */
export type Card = number;
export const suitOf = (c: Card) => Math.floor(c / 13);
export const rankOf = (c: Card) => c % 13;
export const RANK_LABEL = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
/** 카드 점수 (A 는 1, 합에서 11로 올릴 수 있으면 올린다) */
export const cardValue = (c: Card) => Math.min(10, rankOf(c) + 1);

/** 손패 합: soft = A 를 11로 셈 */
export function handTotal(cards: Card[]): { total: number; soft: boolean } {
  let total = 0, ace = false;
  for (const c of cards) {
    total += cardValue(c);
    if (rankOf(c) === 0) ace = true;
  }
  if (ace && total + 10 <= 21) return { total: total + 10, soft: true };
  return { total, soft: false };
}
export const isBlackjack = (cards: Card[]) => cards.length === 2 && handTotal(cards).total === 21;

export type Outcome = "blackjack" | "win" | "push" | "lose";

/** 판 중인 것 (사람 저장 Save.bj): 건 돈 · 내 카드 · 딜러의 보이는 카드 */
export type BjHand = { b: number; p: Card[]; d: Card };
/** 기기에 보내는 모습: o 가 있으면 끝 (d 는 딜러 카드 다), pay 는 받는 돈 (건 돈 포함) */
export type RoundView = { p: Card[]; d: Card[]; o: Outcome | null; pay: number };
/** 한 번 한 결과: hand 는 아직 판 중이면 저장할 것 (끝났으면 null) */
export type BjStep = { hand: BjHand | null; view: RoundView };

export const drawCard = (rand = Math.random): Card => Math.floor(rand() * 52);
/** 딜러 엎은 카드: 보이는 카드와 블랙잭이 안 되는 것 중에서 (처음에 딜러 블랙잭이 아니었으니) */
function holeFor(up: Card, rand: () => number): Card {
  for (;;) {
    const c = drawCard(rand);
    if (!isBlackjack([up, c])) return c;
  }
}

function settle(b: number, p: Card[], d: Card[]): BjStep {
  const pBJ = isBlackjack(p), dBJ = isBlackjack(d);
  const pt = handTotal(p).total, dt = handTotal(d).total;
  const o: Outcome = pBJ && dBJ ? "push" : pBJ ? "blackjack" : dBJ ? "lose" : pt > 21 ? "lose" : dt > 21 || pt > dt ? "win" : pt === dt ? "push" : "lose";
  return { hand: null, view: { p, d, o, pay: Math.round(b * BJ_PAY[o]) } };
}
const going = (h: BjHand): BjStep => ({ hand: h, view: { p: [...h.p], d: [h.d], o: null, pay: 0 } });

/** 새 판: 나 2장, 딜러 2장. 나나 딜러가 블랙잭이면 바로 끝 */
export function bjDeal(b: number, rand = Math.random): BjStep {
  const p = [drawCard(rand), drawCard(rand)];
  const up = drawCard(rand), hole = drawCard(rand);
  if (isBlackjack(p) || isBlackjack([up, hole])) return settle(b, p, [up, hole]);
  return going({ b, p, d: up });
}

/** 그만: 딜러가 엎은 카드를 펼치고 17까지 받고 끝 */
export function bjStand(h: BjHand, rand = Math.random): BjStep {
  const d = [h.d, holeFor(h.d, rand)];
  while (handTotal(d).total < DEALER_STAND) d.push(drawCard(rand));
  return settle(h.b, [...h.p], d);
}

/** 한 장 더: 21을 넘으면 바로 짐 (딜러는 펼치기만), 딱 21이면 저절로 그만 */
export function bjHit(h: BjHand, rand = Math.random): BjStep {
  const p = [...h.p, drawCard(rand)];
  const t = handTotal(p).total;
  if (t > 21) return settle(h.b, p, [h.d, holeFor(h.d, rand)]);
  if (t === 21 || p.length >= BJ_MAX_CARDS) return bjStand({ ...h, p }, rand);
  return going({ ...h, p });
}

/** 판 중인 것의 모습 (다시 들어왔을 때) */
export const handView = (h: BjHand): RoundView => going(h).view;

const isCard = (c: unknown): c is Card => Number.isInteger(c) && (c as number) >= 0 && (c as number) < 52;
/** 저장에서 읽기: 말이 되는 판만 (아직 끝나지 않은 손패) */
export function loadBjHand(v: unknown): BjHand | undefined {
  const h = v as Partial<BjHand> | null;
  if (!h || typeof h !== "object" || !BJ_BETS.includes(h.b as number) || !isCard(h.d) || !Array.isArray(h.p)) return undefined;
  if (h.p.length < 2 || h.p.length >= BJ_MAX_CARDS || !h.p.every(isCard) || isBlackjack(h.p) || handTotal(h.p).total >= 21) return undefined;
  return { b: h.b!, p: [...h.p], d: h.d };
}

// ---------- 이론값 (끝없는 덱이라 정확히 셈한다) ----------

/** 카드 점수(1~10)가 나올 확률 */
const P = (v: number) => (v === 10 ? 4 / 13 : 1 / 13);
const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const add = (total: number, soft: boolean, v: number) => {
  // total 은 A 를 11로 셀 수 있으면 센 값 (soft)
  let t = total + v, s = soft;
  if (v === 1 && t + 10 <= 21) { t += 10; s = true; }
  if (t > 21 && s) { t -= 10; s = false; }
  return { t, s };
};

/** 딜러 끝 모습 확률 (보이는 카드 up 1~10): 17~21 · 블랙잭(22) · 버스트(23) */
function dealerDist(up: number): Map<number, number> {
  const out = new Map<number, number>();
  const put = (k: number, p: number) => out.set(k, (out.get(k) ?? 0) + p);
  const go = (t: number, s: boolean, p: number) => {
    if (t > 21) return put(23, p);
    if (t >= DEALER_STAND) return put(t, p);
    for (const v of VALUES) { const n = add(t, s, v); go(n.t, n.s, p * P(v)); }
  };
  const first = add(0, false, up);
  for (const v of VALUES) {
    const n = add(first.t, first.s, v);
    if (n.t === 21) put(22, P(v));
    else go(n.t, n.s, P(v));
  }
  return out;
}

/** 손패 합 t(블랙잭 아님)로 그만할 때 기대값 (건 돈 1 기준, 받는 돈 - 건 돈) */
function standEV(t: number, dist: Map<number, number>): number {
  let ev = 0;
  for (const [d, p] of dist) ev += p * (d === 23 ? 1 : d === 22 ? -1 : t > d ? 1 : t < d ? -1 : 0);
  return ev;
}

/** 이론 환수율: best = 가장 잘 칠 때, dealer = 딜러처럼 17까지 받을 때, 그리고 블랙잭·이김·무승부 확률 (가장 잘 칠 때) */
export function theory() {
  let best = 0, mimic = 0, bj = 0;
  for (const up of VALUES) {
    const dist = dealerDist(up);
    const dBJ = dist.get(22) ?? 0;
    const memo = new Map<string, number>();
    const play = (t: number, s: boolean): number => {
      if (t > 21) return -1;
      const key = `${t}:${s}`;
      const got = memo.get(key);
      if (got !== undefined) return got;
      let h = 0;
      for (const v of VALUES) { const n = add(t, s, v); h += P(v) * play(n.t, n.s); }
      const ev = t === 21 ? standEV(21, dist) : Math.max(standEV(t, dist), h);
      memo.set(key, ev);
      return ev;
    };
    const copy = (t: number, s: boolean): number => {
      if (t > 21) return -1;
      if (t >= DEALER_STAND) return standEV(t, dist);
      let h = 0;
      for (const v of VALUES) { const n = add(t, s, v); h += P(v) * copy(n.t, n.s); }
      return h;
    };
    for (const a of VALUES)
      for (const b of VALUES) {
        const p = P(up) * P(a) * P(b);
        const n0 = add(0, false, a), n = add(n0.t, n0.s, b);
        if (n.t === 21) {
          const ev = dBJ * 0 + (1 - dBJ) * (BJ_PAY.blackjack - 1);
          best += p * ev;
          mimic += p * ev;
          bj += p;
          continue;
        }
        best += p * play(n.t, n.s);
        mimic += p * copy(n.t, n.s);
      }
  }
  return { rtp: 1 + best, mimic: 1 + mimic, blackjack: bj };
}
