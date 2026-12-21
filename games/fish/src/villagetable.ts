import { BJ_BETS, BJ_GAP, bjDeal, bjHit, bjStand, handView, type BjStep } from "./blackjack";
import { COINS_MAX } from "./economy";
import { evaluate, SLOT_BETS, SLOT_GAP, spinStops } from "./slot";
import { noteBj, noteSlot } from "./stats";
import type { NoWhy, WorldIn, WorldOut } from "./types";
import type { Mate, Out } from "./village";
import { NEAR_SLACK } from "./villagemove";
import { nearBlackjack, nearSlot } from "./world";

/** 앉는 놀이: 빙고 슬롯 기계 · 블랙잭 탁자 (하나에 한 명, 나머지는 구경) */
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

/**
 * 마을 심판의 슬롯·블랙잭 (규칙은 slot.ts · blackjack.ts). 기계·탁자마다 한 명만 앉고, 남은 구경한다:
 * 앉은 사람이 한 것(멈출 칸·판 모습)은 방 사람 모두에게 간다 (광장 기계·탁자에 보이고 구경 창에도).
 * 자리는 방 메모리만 (저장 안 함, 타이머 없음): 창을 닫거나 나가면 비고, 멀어지거나 SEAT_IDLE 동안 가만히 있으면 다음 사람이 앉을 때 비켜 준다.
 * 블랙잭 판 중인 것은 사람 저장(Save.bj)에 있어 자리를 비켜도 남고, 다시 앉으면 이어 한다.
 */
export function createTableJudge({ mates, no, changed, boatOf }: Deps) {
  const tables: Record<TableGame, { s: number; at: number } | null> = { slot: null, bj: null };
  const near = (g: TableGame, m: Mate) => (g === "slot" ? nearSlot : nearBlackjack)(m.p, NEAR_SLACK);
  const canUse = (g: TableGame, seat: number, m: Mate) => !boatOf(seat) && !m.p.cabin && near(g, m);

  /** 지금 앉은 사람 (없거나 떠났거나 오래 가만히 있으면 -1) */
  function holder(g: TableGame, now: number): number {
    const t = tables[g];
    if (!t) return -1;
    const h = mates.get(t.s);
    return h && canUse(g, t.s, h) && now - t.at <= SEAT_IDLE ? t.s : -1;
  }
  /** 자리 알림: 블랙잭은 앉은 사람 판 중인 모습도 (구경하는 사람이 탁자를 그린다) */
  const seatMsg = (g: TableGame, s: number): WorldOut => {
    const h = g === "bj" && s >= 0 ? mates.get(s)?.save.bj : undefined;
    return h ? { k: "seat", g, s, v: handView(h) } : { k: "seat", g, s };
  };
  /** 앉기: 비었거나 내 자리면 앉는다 (앉은 사람이 바뀌면 모두에게). 남이 앉았으면 그 사람 자리를 나에게 (구경으로) */
  function sit(g: TableGame, seat: number, now: number): { ok: boolean; out: Out[] } {
    const h = holder(g, now);
    if (h >= 0 && h !== seat) return { ok: false, out: [{ to: seat, m: seatMsg(g, h) }] };
    const was = tables[g]?.s;
    tables[g] = { s: seat, at: now };
    return { ok: true, out: was === seat ? [] : [{ to: "all", m: seatMsg(g, seat) }] };
  }
  /** 일어나기: 내가 앉아 있었으면 비우고 모두에게 */
  function rise(g: TableGame, seat: number): Out[] {
    if (tables[g]?.s !== seat) return [];
    tables[g] = null;
    return [{ to: "others", m: seatMsg(g, -1) }];
  }

  /** 블랙잭 한 번 한 결과: 판 중이면 저장에 두고, 끝났으면 받은 돈을 넣고 기록한다. 판 모습은 나에게 · 구경하는 사람에게 */
  const bjStep = (seat: number, m: Mate, bet: number, r: BjStep): Out[] => {
    if (r.hand) m.save.bj = r.hand;
    else {
      delete m.save.bj;
      m.save.coins = Math.min(COINS_MAX, m.save.coins + r.view.pay);
      noteBj(m.save.stats, bet, r.view.pay);
    }
    return [{ to: seat, m: { k: "bj", v: r.view } }, { to: "others", m: { k: "bj-see", s: seat, v: r.view } }, changed(seat, m)];
  };

  return {
    /** 슬롯·블랙잭 메시지 (아니면 null) */
    act(seat: number, m: Mate, msg: WorldIn, now: number): Out[] | null {
      switch (msg.k) {
        case "sit": {
          if (!isTableGame(msg.g) || !canUse(msg.g, seat, m)) return [];
          return sit(msg.g, seat, now).out;
        }
        case "unsit":
          return isTableGame(msg.g) ? rise(msg.g, seat) : [];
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
        case "bj": {
          if (!canUse("bj", seat, m)) return no(seat, "far", "bj");
          // 판 중이면 그 판을 다시 보낸다 (창을 다시 열었을 때·답을 못 받았을 때)
          if (m.save.bj) {
            const st = sit("bj", seat, now);
            return st.ok ? [...st.out, { to: seat, m: { k: "bj", v: handView(m.save.bj) } }] : [...no(seat, "taken", "bj"), ...st.out];
          }
          if (now - (m.bjAt ?? -Infinity) < BJ_GAP) return no(seat, "fast", "bj");
          if (!BJ_BETS.includes(msg.bet) || m.save.coins < msg.bet) return no(seat, "bad", "bj");
          const st = sit("bj", seat, now);
          if (!st.ok) return [...no(seat, "taken", "bj"), ...st.out];
          m.bjAt = now;
          m.save.coins -= msg.bet;
          return [...st.out, ...bjStep(seat, m, msg.bet, bjDeal(msg.bet, Math.random))];
        }
        case "bj-hit":
        case "bj-stand": {
          // 판은 저장에 있다: 탁자에 앉아야 이어 한다 (돈은 이미 걸었으니 남이 앉아 있으면 비킬 때까지 기다린다)
          const h = m.save.bj;
          if (!h) return no(seat, "bad", "bj");
          if (!canUse("bj", seat, m)) return no(seat, "far", "bj");
          const st = sit("bj", seat, now);
          if (!st.ok) return [...no(seat, "taken", "bj"), ...st.out];
          return [...st.out, ...bjStep(seat, m, h.b, msg.k === "bj-hit" ? bjHit(h, Math.random) : bjStand(h, Math.random))];
        }
        default:
          return null;
      }
    },
    /** 들어온 사람에게 지금 앉은 사람 (구경할 수 있게) */
    join(seat: number, now: number): Out[] {
      return GAMES.flatMap((g) => {
        const h = holder(g, now);
        return h >= 0 ? [{ to: seat, m: seatMsg(g, h) }] : [];
      });
    },
    /** 나감: 앉아 있던 자리를 비운다 */
    leave: (seat: number): Out[] => GAMES.flatMap((g) => rise(g, seat)),
  };
}
