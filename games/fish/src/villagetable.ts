import { BJ_BET_WAIT, BJ_BETS, BJ_GAP, BJ_SEATS, BJ_SLACK, bjBet, bjDealerPlay, bjDealRound, bjHitHand, seatView, type BjHand, type Card, type SeatView } from "./blackjack";
import { COINS_MAX } from "./economy";
import { evaluate, SLOT_BETS, SLOT_GAP, spinStops } from "./slot";
import { noteBj, noteSlot } from "./stats";
import type { NoWhy, WorldIn, WorldOut } from "./types";
import type { Mate, Out } from "./village";
import { NEAR_SLACK } from "./villagemove";
import { nearBlackjack, nearSlot } from "./world";

/** 앉는 놀이: 빙고 슬롯 기계 (한 자리) · 블랙잭 탁자 (BJ_SEATS 자리), 자리가 차면 나머지는 구경 */
export type TableGame = "slot" | "bj";
const GAMES: TableGame[] = ["slot", "bj"];
export const isTableGame = (g: unknown): g is TableGame => g === "slot" || g === "bj";
/** 앉은 사람이 이만큼 아무것도 안 하면 다음 사람이 앉을 수 있다 (ms) */
export const SEAT_IDLE = 60_000;

type Deps = {
  mates: Map<number, Mate>;
  no: (seat: number, why: NoWhy, key?: string) => Out[];
  changed: (seat: number, m: Mate) => Out;
  boatOf: (seat: number) => unknown;
};
type Held = { s: number; m: Mate; h: BjHand };

/**
 * 마을 심판의 슬롯·블랙잭 (규칙은 slot.ts · blackjack.ts). 기계는 한 명, 블랙잭 탁자는 두 명이 앉고 남은 구경한다:
 * 앉은 사람이 한 것(멈출 칸·탁자 모습)은 방 사람 모두에게 간다 (광장 기계·탁자에 보이고 구경 창에도).
 * 자리는 방 메모리만 (저장 안 함, 타이머 없음): 창을 닫거나 나가면 비고, 멀어지거나 SEAT_IDLE 동안 가만히 있으면 다음 사람이 앉을 때 비켜 준다.
 * 블랙잭 판은 사람 저장(Save.bj)에만 있다 (판 이름표 r 이 같은 손패끼리 한 판): 방이 잠들어도 이어지고, 자리를 비켜도 판에 남아 때가 되면 저절로 그만
 * (같이 하던 판이면 창을 닫을 때 바로 그만: 남은 사람이 기다리지 않게).
 * 서버는 시계를 돌리지 않는다: 메시지가 올 때(기기가 때가 되면 보내는 bj-tick 포함) 때가 지났는지만 본다.
 */
export function createTableJudge({ mates, no, changed, boatOf }: Deps) {
  const tables: Record<TableGame, ({ s: number; at: number } | null)[]> = { slot: [null], bj: Array(BJ_SEATS).fill(null) };
  const near = (g: TableGame, m: Mate) => (g === "slot" ? nearSlot : nearBlackjack)(m.p, NEAR_SLACK);
  const canUse = (g: TableGame, seat: number, m: Mate) => !boatOf(seat) && !m.p.cabin && near(g, m);

  /** 자리마다 앉은 사람 (없거나 떠났거나 오래 가만히 있으면 -1) */
  function holders(g: TableGame, now: number): number[] {
    return tables[g].map((t) => {
      if (!t) return -1;
      const h = mates.get(t.s);
      return h && canUse(g, t.s, h) && now - t.at <= SEAT_IDLE ? t.s : -1;
    });
  }

  // ---------- 블랙잭 판 (저장에 있는 손패를 판 이름표로 모은다) ----------

  /** 판 r 의 손패들 (방에 있는 사람만). 판 이름표가 없던 예전 저장(r 0)은 그 사람 혼자 (by) */
  const handsOf = (r: number, by = -1): Held[] =>
    [...mates].flatMap(([s, m]) => (m.save.bj?.r === r && (r !== 0 || s === by) ? [{ s, m, h: m.save.bj }] : []));
  /** 탁자의 판: 앉은 사람(but 빼고) 손패의 판 (없으면 null) */
  function tableRound(now: number, but = -1): number | null {
    for (const s of holders("bj", now)) {
      const h = s >= 0 && s !== but ? mates.get(s)?.save.bj : undefined;
      if (h) return h.r;
    }
    return null;
  }
  /** 탁자 모습: 끝난 판은 ends 의 결과로 */
  function bjTable(now: number, ends?: Map<number, SeatView>): WorldOut {
    const s = holders("bj", now);
    return {
      k: "bjt",
      s,
      h: s.map((x) => {
        const h = x >= 0 ? mates.get(x)?.save.bj : undefined;
        return ends?.get(x) ?? (h ? seatView(h, now, undefined, handsOf(h.r, x).map((y) => y.h)) : null);
      }),
    };
  }
  /** 판 끝: 딜러 카드 d 와 겨뤄 돈을 넣고 기록하고 저장에서 지운다 */
  function finish(list: Held[], d: Card[], now: number, ends: Map<number, SeatView>, outs: Out[]) {
    for (const { s, m, h } of list) {
      const v = seatView(h, now, d);
      ends.set(s, v);
      delete m.save.bj;
      m.save.coins = Math.min(COINS_MAX, m.save.coins + v.pay);
      noteBj(m.save.stats, h.b, v.pay);
      outs.push(changed(s, m));
    }
  }
  /**
   * 판 r 을 때에 맞춰 나아가게: 돌리기 전이면 (앉은 사람이 다 걸었거나 걸 때가 지나면) 돌리고, 정할 때가 지난 손패는 저절로 그만,
   * 다 정했으면 딜러가 받고 끝. 바뀐 게 있으면 그 사람들 저장 알림을 outs 에 넣고 true
   */
  function advance(r: number, by: number, now: number, ends: Map<number, SeatView>, outs: Out[]): boolean {
    const list = handsOf(r, by);
    if (!list.length) return false;
    const hands = list.map((x) => x.h);
    let moved = false;
    if (hands[0].d < 0) {
      const allIn = holders("bj", now).every((s) => s < 0 || mates.get(s)?.save.bj?.r === r);
      if (!allIn && now < r + BJ_BET_WAIT) return false;
      const dealerBJ = bjDealRound(hands, now, Math.random);
      if (dealerBJ) {
        finish(list, dealerBJ, now, ends, outs);
        return true;
      }
      moved = true;
    } else {
      for (const h of hands)
        if (!h.s && now >= h.t + BJ_SLACK) {
          h.s = 1;
          moved = true;
        }
    }
    if (hands.every((h) => h.s)) {
      finish(list, bjDealerPlay(hands[0].d, hands, Math.random), now, ends, outs);
      return true;
    }
    if (moved) for (const { s, m } of list) outs.push(changed(s, m));
    return moved;
  }
  /** 블랙잭 판이 바뀜: 바뀐 저장들 (사람마다 마지막 것만) · 탁자 모습을 모두에게 */
  function bjChanged(now: number, ends: Map<number, SeatView>, outs: Out[]): Out[] {
    const last = new Map<Out["to"], Out>();
    for (const o of outs) if (o.m.k === "save") last.set(o.to, o);
    return [...outs.filter((o) => o.m.k !== "save" || last.get(o.to) === o), { to: "all", m: bjTable(now, ends) }];
  }

  // ---------- 자리 ----------

  const seatMsg = (g: TableGame, now: number): WorldOut => (g === "slot" ? { k: "seat", g, s: holders(g, now)[0] } : bjTable(now));
  /** 앉기: 내 자리가 있거나 빈자리가 있으면 앉는다 (바뀌면 모두에게). 자리가 다 찼으면 나에게 지금 자리 모습 (구경으로) */
  function sit(g: TableGame, seat: number, now: number): { ok: boolean; out: Out[] } {
    const hs = holders(g, now);
    const mine = hs.indexOf(seat);
    if (mine >= 0) {
      tables[g][mine] = { s: seat, at: now };
      return { ok: true, out: [] };
    }
    const free = hs.indexOf(-1);
    if (free < 0) return { ok: false, out: [{ to: seat, m: seatMsg(g, now) }] };
    // 떠난 사람 자리를 비우며 앉는다 (같은 사람이 두 자리에 있지 않게)
    tables[g] = tables[g].map((t, i) => (i === free ? { s: seat, at: now } : t && hs[i] < 0 ? null : t));
    return { ok: true, out: [{ to: "all", m: seatMsg(g, now) }] };
  }
  /** 일어나기: 내가 앉아 있었으면 비우고 남에게 (블랙잭 판은 저장에 남는다) */
  function rise(g: TableGame, seat: number, now: number): Out[] {
    const i = tables[g].findIndex((t) => t?.s === seat);
    if (i < 0) return [];
    tables[g][i] = null;
    return [{ to: "others", m: seatMsg(g, now) }];
  }

  // ---------- 블랙잭 메시지 ----------

  /** 탁자에서 판 r 을 하는 앉은 사람 (seat 빼고, 없으면 -1) */
  const playerOf = (r: number, now: number, but = -1) => holders("bj", now).find((x) => x >= 0 && x !== but && mates.get(x)?.save.bj?.r === r) ?? -1;

  /** 일어나기 (창을 닫음): 남과 같이 하던 판이면 바로 그만으로 치고, 남은 사람만으로 나아갈 수 있으면 나아간다. 혼자 하던 판은 저장에 그대로 */
  function quit(seat: number, m: Mate, now: number): Out[] {
    const up = rise("bj", seat, now);
    if (!up.length) return up;
    const ends = new Map<number, SeatView>();
    const outs: Out[] = [];
    const h = m.save.bj;
    if (h && h.d >= 0 && !h.s && handsOf(h.r, seat).length > 1) {
      h.s = 1;
      outs.push(changed(seat, m));
    }
    const r = tableRound(now);
    const moved = r !== null && advance(r, playerOf(r, now), now, ends, outs);
    return moved || outs.length ? bjChanged(now, ends, outs) : up;
  }

  /** 걸기 */
  function bet(seat: number, m: Mate, b: number, now: number): Out[] {
    if (!canUse("bj", seat, m)) return no(seat, "far", "bj");
    const st = sit("bj", seat, now);
    if (!st.ok) return [...no(seat, "taken", "bj"), ...st.out];
    const ends = new Map<number, SeatView>();
    const outs: Out[] = [...st.out];
    const cur = tableRound(now, seat);
    const h = m.save.bj;
    // 판 중인 게 있으면 그 판을 다시 보낸다 (창을 다시 열었을 때·답을 못 받았을 때). 탁자에서 다른 판이 돌고 있으면 내 판은 때가 지난 셈 (저절로 그만)
    if (h) {
      if (cur !== null && cur !== h.r) h.t = Math.min(h.t, now - BJ_SLACK);
      advance(h.r, seat, now, ends, outs);
      return bjChanged(now, ends, outs);
    }
    if (now - (m.bjAt ?? -Infinity) < BJ_GAP) return no(seat, "fast", "bj");
    if (!BJ_BETS.includes(b) || m.save.coins < b) return no(seat, "bad", "bj");
    // 탁자에서 판이 돌고 있으면: 아직 돌리기 전이면 같이, 돌렸으면 끝날 때까지 기다린다
    const open = cur !== null ? handsOf(cur, playerOf(cur, now, seat))[0]?.h : undefined;
    if (open && (open.d >= 0 || now >= open.r + BJ_BET_WAIT)) return [...no(seat, "taken", "bj"), { to: seat, m: bjTable(now) }];
    m.bjAt = now;
    m.save.coins -= b;
    const mine = bjBet(b, open ? open.r : now);
    m.save.bj = mine;
    outs.push(changed(seat, m));
    advance(mine.r, seat, now, ends, outs);
    return bjChanged(now, ends, outs);
  }

  /** 한 장 더 · 그만 */
  function play(seat: number, m: Mate, hit: boolean, now: number): Out[] {
    const h = m.save.bj;
    if (!h || h.d < 0 || h.s) return no(seat, "bad", "bj");
    if (!canUse("bj", seat, m)) return no(seat, "far", "bj");
    const st = sit("bj", seat, now);
    if (!st.ok) return [...no(seat, "taken", "bj"), ...st.out];
    const ends = new Map<number, SeatView>();
    const outs: Out[] = [...st.out];
    // 정할 때가 지났으면 (조금 늦게 온 것까지는 받는다) 저절로 그만
    if (hit && now < h.t + BJ_SLACK) bjHitHand(h, now, Math.random);
    else h.s = 1;
    outs.push(changed(seat, m));
    advance(h.r, seat, now, ends, outs);
    return bjChanged(now, ends, outs);
  }

  /** 때가 됨 (기기가 알림): 내 판, 없으면 탁자의 판을 나아가게. 아무것도 안 바뀌면 답 없음 */
  function tick(seat: number, m: Mate, now: number): Out[] {
    if (!canUse("bj", seat, m)) return [];
    const r = m.save.bj?.r ?? tableRound(now);
    if (r === null) return [];
    const ends = new Map<number, SeatView>();
    const outs: Out[] = [];
    const by = m.save.bj ? seat : playerOf(r, now);
    return advance(r, by, now, ends, outs) ? bjChanged(now, ends, outs) : [];
  }

  return {
    /** 슬롯·블랙잭 메시지 (아니면 null) */
    act(seat: number, m: Mate, msg: WorldIn, now: number): Out[] | null {
      switch (msg.k) {
        case "sit": {
          if (!isTableGame(msg.g) || !canUse(msg.g, seat, m)) return [];
          const st = sit(msg.g, seat, now);
          // 블랙잭: 이미 앉아 있었어도 지금 탁자 모습을 (창을 다시 열었을 때 내 판이 이어지는 중일 수 있다)
          return msg.g === "bj" && st.ok && !st.out.length ? [{ to: seat, m: bjTable(now) }] : st.out;
        }
        case "unsit":
          if (!isTableGame(msg.g)) return [];
          return msg.g === "bj" ? quit(seat, m, now) : rise(msg.g, seat, now);
        case "slot": {
          if (!canUse("slot", seat, m)) return no(seat, "far", "slot");
          if (now - (m.slotAt ?? -Infinity) < SLOT_GAP) return no(seat, "fast", "slot");
          if (!SLOT_BETS.includes(msg.bet) || m.save.coins < msg.bet) return no(seat, "bad", "slot");
          const st = sit("slot", seat, now);
          if (!st.ok) return [...no(seat, "taken", "slot"), ...st.out];
          m.slotAt = now;
          const stops = spinStops(Math.random);
          const won = evaluate(stops).pay * msg.bet;
          m.save.coins = Math.min(COINS_MAX, m.save.coins - msg.bet + won);
          noteSlot(m.save.stats, msg.bet, won);
          return [...st.out, { to: seat, m: { k: "slot", stops } }, { to: "others", m: { k: "slot-see", s: seat, stops } }, changed(seat, m)];
        }
        case "bj":
          return bet(seat, m, msg.bet, now);
        case "bj-hit":
        case "bj-stand":
          return play(seat, m, msg.k === "bj-hit", now);
        case "bj-tick":
          return tick(seat, m, now);
        default:
          return null;
      }
    },
    /** 들어온 사람에게 지금 앉은 사람 (구경할 수 있게) */
    join(seat: number, now: number): Out[] {
      const out: Out[] = [];
      if (holders("slot", now)[0] >= 0) out.push({ to: seat, m: seatMsg("slot", now) });
      if (holders("bj", now).some((s) => s >= 0)) out.push({ to: seat, m: bjTable(now) });
      return out;
    },
    /** 나감: 앉아 있던 자리를 비운다 */
    leave: (seat: number, now: number): Out[] => GAMES.flatMap((g) => rise(g, seat, now)),
  };
}
