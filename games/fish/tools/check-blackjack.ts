import { BLOB_R } from "@party/art";
import { BJ_BETS, BJ_MAX_CARDS, bjDeal, bjHit, bjStand, handTotal, isBlackjack, loadBjHand, theory } from "../src/blackjack";
import { freshSave, loadedSave } from "../src/economy";
import { createVillage } from "../src/village";
import { SEAT_IDLE } from "../src/villagetable";
import { SLOT_BETS } from "../src/slot";
import { BENCHES, BJ_GUEST, SLOT, onPath, BLACKJACK, HALL, LANTERNS, nearBlackjack, nearHall, nearSlot, nearSupply, SUPPLY, TREES, walkable } from "../src/world";

/** 블랙잭 검사 (check-map.ts 가 부른다): 탁자·게임장·잡화점 자리 · 규칙 · 서버 심판 (곁에서만 · 건 돈 · 너무 잦음 · 판 이어 하기 · 돈 셈) */
export function checkBlackjack(check: (name: string, ok: boolean, detail?: string) => void): void {
  // 사람 자리는 몸 가운데, 발은 BLOB_R 아래
  check("블랙잭: 손님 자리는 걸을 수 있는 길 위, 탁자·딜러 자리는 못 지나간다",
    walkable(BJ_GUEST) && onPath({ x: BJ_GUEST.x, y: BJ_GUEST.y + BLOB_R }, 10) && nearBlackjack(BJ_GUEST) &&
    !walkable({ x: BLACKJACK.x, y: BLACKJACK.y - 10 }) && !walkable({ x: BLACKJACK.x, y: BLACKJACK.y - 34 }));
  check("블랙잭: 탁자 둘레에 나무·의자·등불이 없다",
    !TREES.some((t) => Math.hypot(t.x - BLACKJACK.x, t.y - BLACKJACK.y) < 90) &&
    BENCHES.every((b) => Math.hypot(b.x - BLACKJACK.x, b.y - BLACKJACK.y) > 70) && LANTERNS.every((l) => Math.hypot(l.x - BLACKJACK.x, l.y - BLACKJACK.y) > 60));
  const ring = (c: { x: number; y: number }) => Array.from({ length: 72 }, (_, i) => [20, 40, 56].map((r) => ({ x: c.x + Math.cos(i / 11.46) * r, y: c.y + Math.sin(i / 11.46) * r }))).flat();
  check("블랙잭: 곁 자리가 게임장 문 앞·슬롯 곁과 안 겹친다", ring(BJ_GUEST).every((p) => !nearBlackjack(p) || (!nearHall(p) && !nearSlot(p))));
  check("게임장·잡화점: 문 앞에 설 수 있고, 둘레 나무가 없다",
    walkable(HALL.front) && nearHall(HALL.front) && walkable(SUPPLY.front) && nearSupply(SUPPLY.front) &&
    !TREES.some((t) => t.x > HALL.x - 40 && t.x < HALL.x + HALL.w + 40 && t.y > HALL.y - 40 && t.y < HALL.y + HALL.h + 40) &&
    !TREES.some((t) => t.x > SUPPLY.x - 40 && t.x < SUPPLY.x + SUPPLY.w + 40 && t.y > SUPPLY.y - 40 && t.y < SUPPLY.y + SUPPLY.h + 40));
  check("게임장: 문까지 길이 닿는다", onPath(HALL.front, 5) && onPath({ x: HALL.front.x, y: HALL.y + HALL.h }, 20));
  check("잡화점: 건물이 길과 안 겹친다", [0, 0.5, 1].every((fx) => [0, 1].every((fy) => !onPath({ x: SUPPLY.x + SUPPLY.w * fx, y: SUPPLY.y + SUPPLY.h * fy }, 20))));

  const th = theory();
  check("블랙잭: 이론 환수율 (가장 잘 칠 때 95~99%, 딜러처럼 칠 때 92~96%)", th.rtp > 0.95 && th.rtp < 0.99 && th.mimic > 0.92 && th.mimic < 0.96,
    `${(th.rtp * 100).toFixed(1)}% · ${(th.mimic * 100).toFixed(1)}%`);
  // 규칙: 여러 판 굴려서 말이 되는지
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let ok = true, back = 0, n = 0;
  for (let i = 0; i < 20000; i++) {
    let r = bjDeal(100, rand);
    while (r.hand) r = handTotal(r.hand.p).total < 17 ? bjHit(r.hand, rand) : bjStand(r.hand, rand);
    const v = r.view;
    const dt = handTotal(v.d).total;
    if (!v.o || v.d.length < 2 || v.p.length > BJ_MAX_CARDS || (handTotal(v.p).total <= 21 && !isBlackjack(v.p) && !isBlackjack(v.d) && dt < 17)) ok = false;
    back += v.pay;
    n += 100;
  }
  check("블랙잭: 판은 늘 끝나고, 딜러는 17까지 받는다 (안 터지고 블랙잭이 아니면)", ok);
  check("블랙잭: 딜러처럼 칠 때 굴려 본 환수율이 이론값 가까이", Math.abs(back / n - th.mimic) < 0.02, `${((back / n) * 100).toFixed(1)}%`);
  check("블랙잭: 저장의 판 읽기 (말이 되는 것만)",
    !!loadBjHand({ b: 100, p: [1, 2], d: 5 }) && !loadBjHand({ b: 77, p: [1, 2], d: 5 }) && !loadBjHand({ b: 100, p: [0, 12], d: 5 }) &&
    !loadBjHand({ b: 100, p: [9, 10, 11], d: 5 }) && !loadBjHand({ b: 100, p: [1], d: 5 }) && !loadBjHand({ b: 100, p: [1, 60], d: 5 }) &&
    !!loadedSave({ ...freshSave(), bj: { b: 200, p: [3, 4], d: 9 } }).bj && !loadedSave({ ...freshSave(), bj: { b: 200, p: [3, 4], d: 99 } }).bj);

  // 서버 심판
  const v = createVillage({ seed: 1, born: 0 }, new Map());
  v.join(0, { ...freshSave(), coins: 1000 }, false, 0, BJ_GUEST);
  const bet = BJ_BETS[1];
  let now = 1000;
  let out = v.take(0, { k: "bj", bet }, now);
  const view = () => { const o = out.find((x) => x.m.k === "bj"); return o?.m.k === "bj" ? o.m.v : null; };
  let first = view();
  check("블랙잭: 서버가 카드를 주고 건 돈을 뺀다 (판 중이면 저장에)", !!first && (first.o ? v.saveOf(0)!.coins === 1000 - bet + first.pay && !v.saveOf(0)!.bj
    : v.saveOf(0)!.coins === 1000 - bet && v.saveOf(0)!.bj?.b === bet && first.d.length === 1));
  // 바로 끝난 판(블랙잭)이면 판 중인 것이 나올 때까지 새로
  while (first?.o) {
    now += 1000;
    out = v.take(0, { k: "bj", bet }, now);
    first = view();
  }
  const coins = v.saveOf(0)!.coins;
  out = v.take(0, { k: "bj", bet }, now + 1000);
  check("블랙잭: 판 중에 다시 시작하면 그 판을 다시 보낸다 (돈 그대로)", JSON.stringify(view()) === JSON.stringify(first) && v.saveOf(0)!.coins === coins);
  out = v.take(0, { k: "bj-stand" }, now + 1200);
  const end = view();
  const st = v.saveOf(0)!.stats;
  check("블랙잭: 그만하면 끝나고 받은 돈을 더하고 기록한다", !!end?.o && end.d.length >= 2 && !v.saveOf(0)!.bj &&
    v.saveOf(0)!.coins === coins + end.pay && st.bjHands >= 1 && st.bjWon >= end.pay);
  const no = (o: ReturnType<typeof v.take>) => o.some((x) => x.m.k === "no") && !o.some((x) => x.m.k === "bj");
  check("블랙잭: 판이 없으면 한 장 더·그만은 거절", no(v.take(0, { k: "bj-hit" }, now + 1300)) && no(v.take(0, { k: "bj-stand" }, now + 1400)));
  const v2 = createVillage({ seed: 1, born: 0 }, new Map());
  v2.join(0, { ...freshSave(), coins: 1000 }, false, 0, BJ_GUEST);
  check("블랙잭: 정한 돈이 아니면 거절", no(v2.take(0, { k: "bj", bet: 77 }, 1000)) && no(v2.take(0, { k: "bj", bet: -100 }, 3000)) && v2.saveOf(0)!.coins === 1000);
  check("블랙잭: 가진 돈보다 많이는 못 건다", no(v2.take(0, { k: "bj", bet: BJ_BETS[0] * 100 }, 5000)) && v2.saveOf(0)!.stats.bjHands === 0);
  const v3 = createVillage({ seed: 1, born: 0 }, new Map());
  v3.join(0, { ...freshSave(), coins: 1000 }, false, 0, BJ_GUEST);
  v3.take(0, { k: "bj", bet }, 1000);
  if (v3.saveOf(0)!.bj) v3.take(0, { k: "bj-stand" }, 1100);
  check("블랙잭: 너무 잦으면 거절", no(v3.take(0, { k: "bj", bet }, 1300)));
  const far = createVillage({ seed: 1, born: 0 }, new Map());
  far.join(0, { ...freshSave(), coins: 1000 }, false, 0);
  check("블랙잭: 탁자에서 먼 곳에서는 못 시작한다", no(far.take(0, { k: "bj", bet }, 1000)) && far.saveOf(0)!.coins === 1000);

  // 한 명만 앉고 나머지는 구경 (villagetable.ts)
  const two = createVillage({ seed: 1, born: 0 }, new Map());
  const slotFront = { x: SLOT.x - 34, y: SLOT.y + 4 };
  two.join(0, { ...freshSave(), coins: 5000 }, false, 0, slotFront);
  two.join(1, { ...freshSave(), coins: 5000 }, false, 0, { x: slotFront.x, y: slotFront.y + 12 });
  const sb = SLOT_BETS[0];
  const a1 = two.take(0, { k: "slot", bet: sb }, 1000);
  check("구경: 슬롯을 돌리면 앉고, 남에게 앉은 사람과 멈출 칸이 간다",
    a1.some((o) => o.to === "all" && o.m.k === "seat" && o.m.g === "slot" && o.m.s === 0) && a1.some((o) => o.to === "others" && o.m.k === "slot-see" && o.m.s === 0));
  const b1 = two.take(1, { k: "slot", bet: sb }, 1500);
  check("구경: 남이 앉은 기계는 못 돌리고 앉은 사람을 알려 준다 (돈 그대로)",
    b1.some((o) => o.m.k === "no" && o.m.why === "taken") && b1.some((o) => o.to === 1 && o.m.k === "seat" && o.m.s === 0) && two.saveOf(1)!.coins === 5000);
  const s1 = two.take(1, { k: "sit", g: "slot" }, 1600);
  check("구경: 남이 앉아 있을 때 창을 열면 구경 (거절 없이 앉은 사람만)", s1.length === 1 && s1[0].m.k === "seat" && s1[0].m.s === 0);
  const u = two.take(0, { k: "unsit", g: "slot" }, 2000);
  check("구경: 창을 닫으면 일어나고 남이 앉을 수 있다", u.some((o) => o.m.k === "seat" && o.m.s === -1) &&
    two.take(1, { k: "slot", bet: sb }, 2600).some((o) => o.m.k === "slot"));
  check("구경: 오래 가만히 있으면 다음 사람이 앉는다",
    two.take(0, { k: "slot", bet: sb }, 3000).some((o) => o.m.k === "no") && two.take(0, { k: "slot", bet: sb }, 2600 + SEAT_IDLE + 10).some((o) => o.m.k === "slot"));
  const left = two.leave(0, 70_000);
  check("구경: 나가면 자리가 빈다", left.some((o) => o.m.k === "seat" && o.m.g === "slot" && o.m.s === -1));

  const duo = createVillage({ seed: 1, born: 0 }, new Map());
  duo.join(0, { ...freshSave(), coins: 5000 }, false, 0, BJ_GUEST);
  duo.join(1, { ...freshSave(), coins: 5000 }, false, 0, { x: BJ_GUEST.x + 14, y: BJ_GUEST.y + 6 });
  let t0 = 1000;
  // 판 중인 것이 나올 때까지 (바로 끝나는 블랙잭이면 다시)
  while (!duo.saveOf(0)!.bj && t0 < 60_000) { duo.take(0, { k: "bj", bet }, t0); t0 += 1000; }
  const sat = duo.take(1, { k: "sit", g: "bj" }, t0);
  const seatV = sat.find((o) => o.m.k === "seat");
  check("구경: 블랙잭 판 중에 창을 열면 앉은 사람과 그 판 모습이 온다", seatV?.m.k === "seat" && seatV.m.s === 0 && !!seatV.m.v && seatV.m.v.p.length === 2);
  check("구경: 남이 앉은 탁자에서는 새 판을 못 한다", duo.take(1, { k: "bj", bet }, t0 + 100).some((o) => o.m.k === "no" && o.m.why === "taken") && duo.saveOf(1)!.coins === 5000);
  const st2 = duo.take(0, { k: "bj-stand" }, t0 + 200);
  check("구경: 블랙잭 판 모습이 남에게도 간다", st2.some((o) => o.to === "others" && o.m.k === "bj-see" && !!o.m.v.o));
  const late = createVillage({ seed: 1, born: 0 }, new Map());
  late.join(0, { ...freshSave(), coins: 5000 }, false, 0, BJ_GUEST);
  late.take(0, { k: "sit", g: "bj" }, 1000);
  check("구경: 늦게 들어온 사람도 앉은 사람을 안다", late.join(1, freshSave(), false, 1100).some((o) => o.to === 1 && o.m.k === "seat" && o.m.s === 0));
}
