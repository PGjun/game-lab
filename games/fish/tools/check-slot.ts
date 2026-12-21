import { freshSave } from "../src/economy";
import { evaluate, SLOT_BETS, STRIPS, theory } from "../src/slot";
import { createVillage } from "../src/village";
import { onLawn } from "../src/island";
import { BENCHES, nearHall, nearSlot, PLAZA, SLOT, TREES, walkable } from "../src/world";

/** 빙고 슬롯 검사 (check-map.ts 가 부른다): 기계 자리 · 띠 · 서버 심판 (곁에서만 · 건 돈 · 너무 잦음 · 돈 셈) */
export function checkSlot(check: (name: string, ok: boolean, detail?: string) => void): void {
  const front = { x: SLOT.x - 34, y: SLOT.y + 4 };
  check("빙고 슬롯: 곁은 걸을 수 있고 기계는 못 지나간다, 나무·의자와 안 겹친다",
    walkable(front) && nearSlot(front) && !walkable({ x: SLOT.x, y: SLOT.y - 8 }) &&
    !TREES.some((t) => Math.hypot(t.x - SLOT.x, t.y - SLOT.y) < 60) && BENCHES.every((b) => Math.hypot(b.x - SLOT.x, b.y - SLOT.y) > 45));
  check("빙고 슬롯: 광장 돌바닥 밖 풀밭에 있다", onLawn(SLOT, 20) && Math.hypot(SLOT.x - PLAZA.x, SLOT.y - PLAZA.y) > PLAZA.r + 20);
  const ring = Array.from({ length: 72 }, (_, i) => [20, 40, 52].map((r) => ({ x: SLOT.x + Math.cos(i / 11.46) * r, y: SLOT.y - 10 + Math.sin(i / 11.46) * r }))).flat();
  check("빙고 슬롯: 곁 자리가 게임장 문 앞과 안 겹친다", ring.every((p) => !nearSlot(p) || !nearHall(p)));
  check("빙고 슬롯: 띠는 그림 번호만, 줄마다 같은 길이", STRIPS.every((s) => s.length === 32 && s.every((x) => x >= 0 && x < 6)));
  const th = theory();
  check("빙고 슬롯: 이론 환수율 85~98%", th.rtp > 0.85 && th.rtp < 0.98, `${(th.rtp * 100).toFixed(1)}%`);

  const v = createVillage({ seed: 1, born: 0 }, new Map());
  v.join(0, { ...freshSave(), coins: 1000 }, false, 0, front);
  const bet = SLOT_BETS[1];
  const out = v.take(0, { k: "slot", bet }, 1000);
  const got = out.find((o) => o.m.k === "slot");
  const stops = got?.m.k === "slot" ? got.m.stops : null;
  check("빙고 슬롯: 서버가 멈출 칸을 주고 건 돈을 빼고 받은 돈을 더한다", !!stops && got?.to === 0 &&
    v.saveOf(0)!.coins === 1000 - bet + evaluate(stops!).pay * bet);
  const st = v.saveOf(0)!.stats;
  check("빙고 슬롯: 사람 기록에 돌린 수·건 돈·받은 돈을 센다", st.slotSpins === 1 && st.slotBet === bet && st.slotWon === evaluate(stops!).pay * bet);
  const no = (o: ReturnType<typeof v.take>) => o.some((x) => x.m.k === "no") && !o.some((x) => x.m.k === "slot");
  const coins = v.saveOf(0)!.coins;
  check("빙고 슬롯: 너무 잦으면 거절", no(v.take(0, { k: "slot", bet }, 1500)));
  check("빙고 슬롯: 정한 돈이 아니면 거절", no(v.take(0, { k: "slot", bet: 77 }, 5000)) && no(v.take(0, { k: "slot", bet: -10 }, 7000)));
  check("빙고 슬롯: 가진 돈보다 많이는 못 건다", no(v.take(0, { k: "slot", bet: SLOT_BETS[SLOT_BETS.length - 1] * 100 }, 9000)) &&
    v.saveOf(0)!.coins === coins);
  check("빙고 슬롯: 거절한 것은 기록에 안 센다", v.saveOf(0)!.stats.slotSpins === 1);
  const far = createVillage({ seed: 1, born: 0 }, new Map());
  far.join(0, { ...freshSave(), coins: 1000 }, false, 0);
  check("빙고 슬롯: 기계에서 먼 곳에서는 못 돌린다", no(far.take(0, { k: "slot", bet }, 1000)) && far.saveOf(0)!.coins === 1000);
}
