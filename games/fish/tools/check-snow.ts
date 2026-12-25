import { BLOB_R } from "@party/art/size";
import { freshSave } from "../src/economy";
import { groundAt } from "../src/island";
import { BALL_MAX, ballFits, BIG, loadSnow, MAN_KINDS, MAN_MAX, merges, PICK_MAX, rolled, SMALL, snowSpawns, TOP, type SnowBall, type SnowState } from "../src/snowballs";
import type { Player, Vec } from "../src/types";
import { createVillage, type Out } from "../src/village";

/** 눈덩이 검사 (check-map.ts 가 부른다): 생기는 자리 · 줍기 · 굴려 키우기 · 눈사람 · 상한 · 저장 */
export function checkSnow(check: (name: string, ok: boolean, detail?: string) => void): void {
  const seeds = [1, 2, 3].flatMap((s) => [100, 5000, 90_000].map((t) => snowSpawns(s, t)));
  const few = Math.min(...seeds.map((l) => l.length)), many = Math.max(...seeds.map((l) => l.length));
  check("눈덩이: 눈밭에만 늘 몇 개씩 놓여 있다", few >= 6 && many <= 24 && seeds.flat().every((b) => groundAt(b) === "snow" && ballFits(b) && b.r === SMALL), `${few}~${many}개`);

  const now0 = 100_000;
  const spawn = snowSpawns(1, now0 / 1000);
  // 옆으로 길게 트인 눈밭에 있는 것
  const lane = (b: Vec) => Array.from({ length: 12 }, (_, i) => ({ x: b.x + i * 10, y: b.y })).every((p) => ballFits(p) && groundAt(p) === "snow");
  const b0 = spawn.find(lane)!;
  const at = (b: Vec): Vec => ({ x: b.x - 15, y: b.y - BLOB_R });
  const world = (snow?: SnowState, p: Vec = at(b0)) => {
    const v = createVillage({ seed: 1, born: 0 }, new Map(), [], snow);
    v.join(0, { ...freshSave() }, false, now0, p);
    v.join(1, { ...freshSave() }, false, now0, p);
    return v;
  };
  const kinds = (o: Out[]) => o.map((x) => x.m.k).join();
  const gone = (o: Out[]) => o.map((x) => x.m).find((m) => m.k === "snow-gone");

  const v = world();
  const got = gone(v.take(0, { k: "snow-pick", id: b0.id }, now0 + 500));
  const again = gone(v.take(1, { k: "snow-pick", id: b0.id }, now0 + 600));
  check("눈덩이: 먼저 주운 사람만 갖는다", got?.who === 0 && again?.who === -1);
  const other = spawn.find((b) => Math.hypot(b.x - b0.x, b.y - b0.y) > 300)!;
  check("눈덩이: 멀리 있는 것은 못 줍고, 이상한 이름표는 버린다", !v.take(0, { k: "snow-pick", id: other.id }, now0 + 1000).length &&
    ["s:99:1", "x", ""].every((id, i) => gone(v.take(0, { k: "snow-pick", id }, now0 + 2000 + i * 300))?.who === -1) && !v.take(0, { k: "snow-pick", id: 5 as unknown as string }, now0 + 4000).length);

  const w = world();
  let now = now0;
  let ball: SnowBall = b0;
  for (let i = 1; i <= 8; i++) {
    now += 100;
    w.take(0, { k: "me", p: { ...at(ball), color: 0 } as Player }, now);
    const m = w.take(0, { k: "snow-roll", id: b0.id, x: b0.x + i * 12, y: b0.y }, now).map((o) => o.m).find((q) => q.k === "snow-ball");
    if (m) ball = m.b;
  }
  check("눈덩이: 굴린 만큼 커진다 (크기는 서버가)", ball.x === b0.x + 96 && Math.abs(ball.r - rolled(SMALL, b0, { x: b0.x + 96, y: b0.y })) < 0.1 && ball.r > SMALL, `${ball.r}`);
  const jump = w.take(0, { k: "snow-roll", id: b0.id, x: b0.x + 2000, y: b0.y }, now + 200).map((o) => o.m).find((q) => q.k === "snow-ball");
  check("눈덩이: 확 옮기면 안 받는다", jump?.who === -1 && jump.b.x === ball.x);
  check("눈덩이: 바뀐 것만 한 번 저장한다", w.takeSnow()?.balls.length === 1 && w.takeSnow() === null);

  const big = (id: string, x: number, r: number): SnowBall => ({ id, x: b0.x + x, y: b0.y, r });
  const men = Array.from({ length: MAN_MAX }, (_, i) => ({ x: i, y: 0, r: BIG, h: BIG, k: 2 }));
  const pair = world({ balls: [big("s:0:1", 0, 24), big("s:0:2", 50, 21)], men });
  const made = pair.take(0, { k: "snow-roll", id: "s:0:1", x: b0.x + 16, y: b0.y }, now0 + 500).map((o) => o.m).find((m) => m.k === "snow");
  check("눈사람: 다 큰 둘이 부딪히면 생기고, 10개를 넘으면 가장 오래된 것이 사라진다", !!made && !made.balls.length && made.men.length === MAN_MAX && made.men[0].x === 1);
  const man = made?.men.at(-1);
  check("눈사람: 서 있던 것이 몸통·굴려 온 것이 머리, 크기 그대로, 차림은 앞의 것과 다르게", man?.r === 21 && man.h > 24 && man.k !== 2 && man.k >= 0 && man.k < MAN_KINDS);
  const small = world({ balls: [big("s:0:1", 0, 24), big("s:0:2", 30, BIG - 1)], men: [] });
  check("눈사람: 덜 크면 안 생긴다", kinds(small.take(0, { k: "snow-roll", id: "s:0:1", x: b0.x + 16, y: b0.y }, now0 + 500)) === "snow-ball" && !merges(big("a", 0, TOP), big("b", TOP * 3, TOP)));
  check("눈덩이: 커지면 못 줍는다", !small.take(0, { k: "snow-pick", id: "s:0:1" }, now0 + 900).length && PICK_MAX < BIG);

  const full = world({ balls: Array.from({ length: BALL_MAX }, (_, i) => big(`s:1:${i}`, 0, 10)), men: [] });
  const over = full.take(0, { k: "snow-roll", id: b0.id, x: b0.x + 5, y: b0.y }, now0 + 500).map((o) => o.m).find((m) => m.k === "snow");
  check("눈덩이: 상한을 넘으면 오래된 것부터 사라진다", over?.balls.length === BALL_MAX && over.balls.at(-1)?.id === b0.id);
  const bad = loadSnow({ balls: [{ id: 3, x: 0, y: 0, r: 10 }, { id: "s:1:1", x: NaN, y: 0, r: 10 }, big("s:1:2", 0, 12)], men: [null, { x: 0, y: 0, r: 999 }] });
  const old = loadSnow({ balls: [], men: [{ x: 0, y: 0, r: 25 }] }).men[0];
  check("눈사람: 크기·차림을 안 적던 저장도 읽는다", old?.h === 19 && old.k === 0);
  check("눈덩이: 저장이 틀리면 버린다", bad.balls.length === 1 && !bad.men.length && !loadSnow(undefined).balls.length);
}
