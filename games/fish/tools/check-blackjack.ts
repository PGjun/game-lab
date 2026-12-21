import { BLOB_R } from "@party/art";
import { BJ_BET_WAIT, BJ_BETS, BJ_MAX_CARDS, BJ_SLACK, BJ_TURN, bjBet, bjDealerPlay, bjDealRound, bjHitHand, bjResult, handTotal, isBlackjack, loadBjHand, theory } from "../src/blackjack";
import { freshSave, loadedSave } from "../src/economy";
import { createVillage } from "../src/village";
import { SEAT_IDLE } from "../src/villagetable";
import { SLOT_BETS } from "../src/slot";
import { BENCHES, BJ_GUEST, SLOT, onPath, BLACKJACK, HALL, LANTERNS, nearBlackjack, nearHall, nearSlot, nearSupply, SUPPLY, TREES, walkable } from "../src/world";

/** 블랙잭 검사 (check-map.ts 가 부른다): 탁자·게임장·잡화점 자리 · 규칙 · 서버 심판 (곁에서만 · 건 돈 · 너무 잦음 · 판 이어 하기 · 돈 셈 · 두 자리 · 때) */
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
  // 규칙: 여러 판 굴려서 말이 되는지 (혼자 하는 판)
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let ok = true, back = 0, n = 0;
  for (let i = 0; i < 20000; i++) {
    const h = bjBet(100, 0);
    let d = bjDealRound([h], 0, rand);
    while (!d && !h.s && handTotal(h.p).total < 17) bjHitHand(h, 0, rand);
    d ??= bjDealerPlay(h.d, [h], rand);
    const r = bjResult(h, d);
    const dt = handTotal(d).total;
    if (d.length < 2 || h.p.length > BJ_MAX_CARDS || (handTotal(h.p).total <= 21 && !isBlackjack(h.p) && !isBlackjack(d) && dt < 17)) ok = false;
    back += r.pay;
    n += 100;
  }
  check("블랙잭: 판은 늘 끝나고, 딜러는 17까지 받는다 (안 터지고 블랙잭이 아니면)", ok);
  check("블랙잭: 딜러처럼 칠 때 굴려 본 환수율이 이론값 가까이", Math.abs(back / n - th.mimic) < 0.02, `${((back / n) * 100).toFixed(1)}%`);
  check("블랙잭: 저장의 판 읽기 (말이 되는 것만)",
    !!loadBjHand({ b: 100, p: [1, 2], d: 5, r: 1, t: 2 }) && !!loadBjHand({ b: 100, p: [], d: -1, r: 1, t: 2 }) && !loadBjHand({ b: 100, p: [], d: 5, r: 1, t: 2 }) &&
    !loadBjHand({ b: 77, p: [1, 2], d: 5 }) && loadBjHand({ b: 100, p: [0, 12], d: 5, r: 1, t: 2 })?.s === 1 &&
    // 터진 손패도 옆자리를 기다리는 동안 저장에 있다 (다 정함)
    loadBjHand({ b: 100, p: [9, 10, 11], d: 5, r: 1, t: 2 })?.s === 1 && !loadBjHand({ b: 100, p: [1], d: 5 }) && !loadBjHand({ b: 100, p: [1, 60], d: 5 }) &&
    // 예전 저장 (판 이름표·때 없음)도 읽는다: 때가 지나 있어 곧 저절로 그만
    loadBjHand({ b: 200, p: [3, 4], d: 9 })?.t === 0 &&
    !!loadedSave({ ...freshSave(), bj: { b: 200, p: [3, 4], d: 9, r: 5, t: 6 } }).bj && !loadedSave({ ...freshSave(), bj: { b: 200, p: [3, 4], d: 99, r: 5, t: 6 } }).bj);

  // 서버 심판 (혼자)
  const v = createVillage({ seed: 1, born: 0 }, new Map());
  v.join(0, { ...freshSave(), coins: 1000 }, false, 0, BJ_GUEST);
  const bet = BJ_BETS[1];
  let now = 1000;
  let out = v.take(0, { k: "bj", bet }, now);
  const view = (o = out, seat = 0) => { const x = o.findLast((y) => y.m.k === "bjt"); return x?.m.k === "bjt" ? x.m.h[x.m.s.indexOf(seat)] : null; };
  let first = view();
  check("블랙잭: 혼자면 걸자마자 카드를 주고 건 돈을 뺀다 (판 중이면 저장에)", !!first && first.p.length >= 2 && (first.o ? v.saveOf(0)!.coins === 1000 - bet + first.pay && !v.saveOf(0)!.bj
    : v.saveOf(0)!.coins === 1000 - bet && v.saveOf(0)!.bj?.b === bet && first.d.length === 1 && first.w === BJ_TURN));
  // 바로 끝난 판(블랙잭)이면 판 중인 것이 나올 때까지 새로
  while (first?.o || first?.s) {
    if (first.s && !first.o) v.take(0, { k: "bj-stand" }, now);
    now += 1000;
    out = v.take(0, { k: "bj", bet }, now);
    first = view();
  }
  const coins = v.saveOf(0)!.coins;
  out = v.take(0, { k: "bj", bet }, now + 1000);
  check("블랙잭: 판 중에 다시 걸면 그 판을 다시 보낸다 (돈 그대로)", JSON.stringify({ ...view(), w: 0 }) === JSON.stringify({ ...first, w: 0 }) && v.saveOf(0)!.coins === coins);
  out = v.take(0, { k: "bj-stand" }, now + 1200);
  const end = view();
  const st = v.saveOf(0)!.stats;
  check("블랙잭: 그만하면 끝나고 받은 돈을 더하고 기록한다", !!end?.o && end.d.length >= 2 && !v.saveOf(0)!.bj &&
    v.saveOf(0)!.coins === coins + end.pay && st.bjHands >= 1 && st.bjWon >= end.pay);
  const no = (o: ReturnType<typeof v.take>) => o.some((x) => x.m.k === "no") && !o.some((x) => x.m.k === "bjt" && x.to === "all");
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
  // 정할 때가 지나면 (기기가 때가 됨을 알릴 때) 저절로 그만
  const slow = createVillage({ seed: 1, born: 0 }, new Map());
  slow.join(0, { ...freshSave(), coins: 100_000 }, false, 0, BJ_GUEST);
  let ts = 1000;
  while (!slow.saveOf(0)!.bj && ts < 60_000) { slow.take(0, { k: "bj", bet }, ts); ts += 1000; }
  const early = slow.take(0, { k: "bj-tick" }, ts + BJ_TURN - 2000);
  const due = slow.take(0, { k: "bj-tick" }, ts + BJ_TURN + BJ_SLACK + 100);
  check("블랙잭: 정할 때 전에 때가 됐다 해도 그대로, 지나면 저절로 그만하고 끝", early.length === 0 && !!view(due)?.o && !slow.saveOf(0)!.bj);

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

  // 두 자리: 딜러 패 하나로 같이
  const duo = createVillage({ seed: 1, born: 0 }, new Map());
  duo.join(0, { ...freshSave(), coins: 100_000 }, false, 0, BJ_GUEST);
  duo.join(1, { ...freshSave(), coins: 100_000 }, false, 0, { x: BJ_GUEST.x + 14, y: BJ_GUEST.y + 6 });
  duo.join(2, { ...freshSave(), coins: 100_000 }, false, 0, { x: BJ_GUEST.x - 14, y: BJ_GUEST.y + 6 });
  duo.take(0, { k: "sit", g: "bj" }, 1000);
  duo.take(1, { k: "sit", g: "bj" }, 1000);
  const w3 = duo.take(2, { k: "sit", g: "bj" }, 1000);
  check("두 자리: 셋째는 앉지 못하고 탁자 모습만 받는다 (구경)", w3.length === 1 && w3[0].to === 2 && w3[0].m.k === "bjt" && !w3[0].m.s.includes(2));
  check("두 자리: 셋째는 못 건다", no(duo.take(2, { k: "bj", bet }, 1100)) && duo.saveOf(2)!.coins === 100_000);
  let tt = 2000, together = 0, solo = 0, same = true, hitOk = true, hitTried = 0;
  for (let i = 0; i < 40; i++, tt += 30_000) {
    const a = duo.take(0, { k: "bj", bet }, tt);
    const va = view(a, 0);
    // 옆자리가 앉아 있으면 기다린다 (같이 걸 때)
    if (!va || va.p.length) { same = false; break; }
    if (i % 2 === 0) {
      // 같이: 옆자리가 걸면 바로 돌린다 · 딜러 보이는 카드가 같다
      const b = duo.take(1, { k: "bj", bet }, tt + 1000);
      const x = b.findLast((y) => y.m.k === "bjt");
      if (x?.m.k !== "bjt") { same = false; break; }
      const [h0, h1] = x.m.h;
      if (!h0 || !h1 || !h0.p.length || h0.r !== h1.r || h0.d[0] !== h1.d[0]) same = false;
      together++;
    } else {
      // 혼자: 같이 걸 때가 지나 때가 됨을 알리면 돌린다
      const before = duo.take(0, { k: "bj-tick" }, tt + BJ_BET_WAIT - 500);
      const after = duo.take(0, { k: "bj-tick" }, tt + BJ_BET_WAIT + 10);
      if (before.length || !view(after, 0)?.p.length || view(after, 1)) same = false;
      solo++;
    }
    // 판 중엔 남도 못 끼어든다 (옆자리가 안 건 판)
    const going = duo.saveOf(0)!.bj;
    if (i % 2 === 1 && going && !going.s) {
      if (!no(duo.take(1, { k: "bj", bet }, tt + BJ_BET_WAIT + 20)) || duo.saveOf(1)!.bj) hitOk = false;
      hitTried++;
    }
    // 각자 정한다: 0 은 한 장 더 하고 그만, 1 은 바로 그만 → 다 정하면 끝 (딜러 카드가 같다)
    if (duo.saveOf(0)!.bj && !duo.saveOf(0)!.bj!.s) duo.take(0, { k: "bj-hit" }, tt + 6000);
    if (duo.saveOf(1)!.bj && !duo.saveOf(1)!.bj!.s) duo.take(1, { k: "bj-stand" }, tt + 6100);
    const fin = duo.saveOf(0)!.bj && !duo.saveOf(0)!.bj!.s ? duo.take(0, { k: "bj-stand" }, tt + 6200) : duo.take(0, { k: "bj-tick" }, tt + 6200);
    const x = fin.findLast((y) => y.m.k === "bjt");
    if (duo.saveOf(0)!.bj || duo.saveOf(1)!.bj) { same = false; break; }
    if (i % 2 === 0 && x?.m.k === "bjt" && x.m.h[0] && x.m.h[1] && JSON.stringify(x.m.h[0].d) !== JSON.stringify(x.m.h[1].d)) same = false;
  }
  check("두 자리: 같이 걸면 바로 돌리고 딜러 패 하나로 끝, 혼자면 같이 걸 때가 지나야 돌린다", same && together > 0 && solo > 0);
  check("두 자리: 돌린 판엔 못 끼어든다", hitOk && hitTried > 0);
  const st2 = duo.saveOf(1)!.stats;
  check("두 자리: 같이 한 판도 사람마다 기록한다", st2.bjHands === together);

  // 판 중에 나간 사람: 다시 와서 열면 때가 지나 저절로 그만하고 혼자 끝
  const back2 = createVillage({ seed: 1, born: 0 }, new Map());
  back2.join(0, { ...freshSave(), coins: 100_000 }, false, 0, BJ_GUEST);
  let tb = 1000;
  while (!back2.saveOf(0)!.bj && tb < 60_000) { back2.take(0, { k: "bj", bet }, tb); tb += 1000; }
  const kept = { ...back2.saveOf(0)! };
  back2.leave(0, tb);
  back2.join(0, kept, false, tb + 60_000, BJ_GUEST);
  const reopen = back2.take(0, { k: "sit", g: "bj" }, tb + 60_000);
  const fix = back2.take(0, { k: "bj-tick" }, tb + 60_100);
  check("블랙잭: 판 중에 나갔다 오면 그 판이 보이고, 때가 됨을 알리면 끝난다", !!view(reopen)?.p.length && !!view(fix)?.o && !back2.saveOf(0)!.bj);

  // 같이 하던 판에서 한 명이 정하지 않고 나가도 (창 닫기 · 방 나가기) 남은 사람 판은 끝까지 간다
  for (const how of ["창을 닫음", "방을 나감"] as const) {
    let tried = 0, good = true;
    for (let i = 0; i < 60; i++) {
      const g = createVillage({ seed: 1, born: 0 }, new Map());
      g.join(0, { ...freshSave(), coins: 5000 }, false, 0, BJ_GUEST);
      g.join(1, { ...freshSave(), coins: 5000 }, false, 0, { x: BJ_GUEST.x + 14, y: BJ_GUEST.y + 6 });
      for (const s of [0, 1]) g.take(s, { k: "sit", g: "bj" }, 1000);
      for (const s of [0, 1]) g.take(s, { k: "bj", bet }, 2000);
      const mine = g.saveOf(0)!.bj, other = g.saveOf(1)!.bj;
      if (!mine || mine.s || !other || other.s) continue;
      tried++;
      // 내가 먼저 정한 뒤 나감 · 나간 뒤에 내가 정함 둘 다
      const first = i % 2 === 0;
      if (first && view(g.take(0, { k: "bj-stand" }, 3000))!.w !== BJ_TURN - 1000) good = false;
      let o = how === "창을 닫음" ? g.take(1, { k: "unsit", g: "bj" }, 4000) : g.leave(1, 4000);
      // 나간 직후 남은 사람 화면: 끝났거나, 내가 정할 차례거나, 기다릴 시간이 0 (기기가 바로 bj-tick)
      const seen = view(o);
      if (first && !seen?.o) {
        if (how === "창을 닫음" || seen?.w !== 0) good = false;
        o = g.take(0, { k: "bj-tick" }, 4700);
      } else if (!first) {
        if (!seen || seen.o || seen.s) good = false;
        o = g.take(0, { k: "bj-stand" }, 5000);
      }
      if (!view(o)?.o || g.saveOf(0)!.bj || (how === "창을 닫음" && g.saveOf(1)!.bj)) good = false;
    }
    check(`두 자리: 한 명이 정하지 않고 ${how} → 남은 사람 판은 멈추지 않고 끝난다`, good && tried > 5);
  }

  // 예전 저장 (판 이름표 없음) 둘이 한 방에 있어도 따로 끝난다 (딜러 카드가 섞이지 않게)
  const old = createVillage({ seed: 1, born: 0 }, new Map());
  old.join(0, { ...freshSave(), coins: 1000, bj: loadBjHand({ b: 100, p: [3, 4], d: 9 }) }, false, 0, BJ_GUEST);
  old.join(1, { ...freshSave(), coins: 1000, bj: loadBjHand({ b: 100, p: [5, 6], d: 0 }) }, false, 0, { x: BJ_GUEST.x + 14, y: BJ_GUEST.y + 6 });
  old.take(0, { k: "sit", g: "bj" }, 1000);
  const o1 = old.take(0, { k: "bj-tick" }, 1100);
  const oe = view(o1, 0);
  check("블랙잭: 예전 저장의 판은 그 사람 혼자 끝난다", !!oe?.o && oe.d[0] === 9 && !old.saveOf(0)!.bj && !!old.saveOf(1)!.bj);

  const late = createVillage({ seed: 1, born: 0 }, new Map());
  late.join(0, { ...freshSave(), coins: 5000 }, false, 0, BJ_GUEST);
  late.take(0, { k: "sit", g: "bj" }, 1000);
  check("구경: 늦게 들어온 사람도 앉은 사람을 안다", late.join(1, freshSave(), false, 1100).some((o) => o.to === 1 && o.m.k === "bjt" && o.m.s[0] === 0));
}
