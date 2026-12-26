import { BLOB_R } from "@party/art/size";
import { SEATS, seatNear } from "../src/world";
import { fishesAt } from "../src/ambient";
import { findsAt } from "../src/finds";
import { BOAT_LANDING, boatFits, boatsTouch, canBoard, underBridge } from "../src/boats";
import { createBoats } from "../src/boatctl";
import { liftAt, onDeck } from "../src/decks";
import { freshSave } from "../src/economy";
import { canPlace, CELL } from "../src/decos";
import { HAUNT, nearHaunt } from "../src/hauntsite";
import { groundAt, inVillage, MAP, onIsland, seaDepth, shoreDist } from "../src/island";
import { area } from "../src/isle/area";
import { PLAN } from "../src/isle/plan";
import { BERTHS, BRIDGES, CAMPFIRE, COLLECTOR_BAG, LIGHTHOUSE, OLD_TREE, PIERS, STOOLS, TREES, TRINKETS } from "../src/isle/sites";
import { CAST_THROW, WALK_SPEED, type Vec } from "../src/types";
import { createVillage } from "../src/village";
import {
  BJ_GUEST, BLACKJACK, BOATSHOP, castTarget, COLLECTOR, COSTUME, DIGSHOP, GACHAS, gachaAt, nearBlackjack, nearBoatShop, nearCollector, nearCostume, nearDigShop,
  nearPetShop, nearShop, nearSlot, nearStash, nearSupply, PETSHOP, SHOP, SLOT, SPAWN, STASH, SUPPLY, walk, walkable, zoneAt,
} from "../src/world";

type Check = (name: string, ok: boolean, detail?: string) => void;
/** 걷기를 칠해 보는 칸 */
const S = 10;
const at = (p: Vec) => `(${Math.round(p.x)}, ${Math.round(p.y)})`;

/** 섬 검사 (check-map.ts 가 부른다): 길이 다 이어지나 · 가게와 기계 곁 자리 · 물건이 땅 위인가 · 배가 다니는 물길과 아치 다리 */
export function checkIsle(check: Check): void {
  // ---------- 걸어서 닿나 ----------
  check("처음 들어오는 자리 모두 걸을 수 있는 땅", SPAWN.every((p) => walkable(p)));
  const seen = new Map<string, Vec>(), key = (i: number, j: number) => `${i},${j}`;
  const stack = [[Math.round(SPAWN[0].x / S), Math.round(SPAWN[0].y / S)]];
  while (stack.length) {
    const [i, j] = stack.pop()!, p = { x: i * S, y: j * S };
    if (seen.has(key(i, j)) || !walkable(p)) continue;
    seen.set(key(i, j), p);
    stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  const reached = [...seen.values()];
  const reach = (p: Vec, r = 30) => reached.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < r);
  const { box } = area("walk"), lost: Vec[] = [];
  for (let i = Math.floor(box.x0 / S); i * S < box.x1; i++) for (let j = Math.floor(box.y0 / S); j * S < box.y1; j++) {
    const p = { x: i * S, y: j * S };
    // 물가 모서리에 한두 칸 남는 것은 뺀다 (둘레가 다 걷는 곳인데 못 닿으면 끊긴 땅)
    if (!seen.has(key(i, j)) && [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]].every(([dx, dy]) => walkable({ x: p.x + dx, y: p.y + dy }))) lost.push(p);
  }
  check("끊긴 땅이 없다", !lost.length, `${lost.length}칸, 예: ${lost[0] && at(lost[0])}`);
  const places: [string, Vec, number][] = [
    ["크리스마스트리", { x: OLD_TREE.x, y: OLD_TREE.y + 28 * OLD_TREE.s }, 70], ["등대", LIGHTHOUSE, 110], ["산 위 호수", { x: PLAN.lake[0].x, y: PLAN.lake[0].y }, 80],
    ...PIERS.map(({ b }, i): [string, Vec, number] => [`잔교 ${i + 1} 끝`, b, 50]),
    ...BRIDGES.map(({ a, b }, i): [string, Vec, number] => [`다리 ${i + 1} 가운데`, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 30]),
    ...STOOLS.map((p, i): [string, Vec, number] => [`모닥불 의자 ${i + 1}`, p, 45]),
    ...PLAN.rocks.slice(1).map(([x, y, a, b], i): [string, Vec, number] => [`갯바위 ${i + 1}`, { x, y }, Math.max(a, b) + 70]),
  ];
  const far = places.filter(([, p, r]) => !reach(p, r));
  check(`걸어서 닿음: 트리·등대·호수·잔교·다리·의자·갯바위 ${places.length}곳`, !far.length, far.map(([n, p]) => `${n} ${at(p)}`).join(" · "));

  // ---------- 가게·기계 ----------
  const spots: [string, (p: Vec) => boolean, Vec][] = [
    ["잡화점", nearSupply, SUPPLY.front], ["냥이 상점", nearShop, SHOP.front], ["옷가게", nearCostume, COSTUME.front], ["펫샵", nearPetShop, PETSHOP.front],
    ["배 가게", nearBoatShop, BOATSHOP.front], ["유물가게", nearDigShop, DIGSHOP.front], ["귀신의 집", nearHaunt, HAUNT.front],
    ["창고", nearStash, { x: STASH.x, y: STASH.y + 20 }], ["수집가", nearCollector, { x: COLLECTOR.x, y: COLLECTOR.y + 36 }],
    ["빙고 슬롯", nearSlot, { x: SLOT.x - 34, y: SLOT.y + 4 }], ["블랙잭", nearBlackjack, BJ_GUEST], ...GACHAS.map((g, i): [string, (p: Vec) => boolean, Vec] => [`뽑기 ${i + 1}`, (p) => gachaAt(p) === i, { x: g.x, y: g.y + 26 }]),
  ];
  for (const [name, near, front] of spots) check(`${name}: 앞에 걸어가 버튼이 뜬다`, walkable(front) && near(front) && reach(front), at(front));
  const both = reached.filter((p) => spots.filter(([, near]) => near(p)).length > 1);
  check("가게·기계 곁 자리가 서로 안 겹친다", !both.length, `${both.length}칸, 예: ${both[0] && at(both[0]) + spots.filter(([, n]) => n(both[0])).map(([n]) => n)}`);
  const solid: [string, Vec][] = [
    ...[SUPPLY, SHOP, COSTUME, PETSHOP, BOATSHOP, DIGSHOP, HAUNT].map((r, i): [string, Vec] => [`건물 ${i}`, { x: r.x + r.w / 2, y: r.y + r.h / 2 }]),
    ["슬롯", { x: SLOT.x, y: SLOT.y - 4 }], ...GACHAS.map((g, i): [string, Vec] => [`뽑기 ${i + 1}`, { x: g.x, y: g.y - 4 }]), ["블랙잭 탁자", { x: BLACKJACK.x, y: BLACKJACK.y - 10 }], ["딜러", { x: BLACKJACK.x, y: BLACKJACK.y - 34 }],
  ];
  const open = solid.filter(([, p]) => area("walk").has(p.x, p.y));
  check("건물·기계·딜러는 못 지나간다", !open.length, open.map(([n, p]) => n + at(p)).join(" "));
  check("귀신의 집: 문 앞에는 장식품을 못 놓고 앞마당 아래에는 놓는다", (() => {
    const { front } = HAUNT, put = (dy: number) => canPlace([], 0, Math.floor(front.x / CELL), Math.floor((front.y + dy) / CELL), { x: front.x, y: front.y + dy });
    return !put(0) && [130, 170, 210].some(put);
  })());

  // ---------- 물건이 땅 위 ----------
  const things: [string, Vec][] = [
    ...TREES.map((p): [string, Vec] => ["나무", p]), ...PLAN.stumps.map(([x, y]): [string, Vec] => ["그루터기", { x, y }]), ...PLAN.lamps.map(([x, y]): [string, Vec] => ["가로등", { x, y }]),
    ...TRINKETS.map((p): [string, Vec] => [p.kind, p]), ["가방", COLLECTOR_BAG], ["등대", LIGHTHOUSE],
  ];
  const wet = things.filter(([, p]) => !onIsland(p) || zoneAt(p));
  check(`나무·가로등·장식 ${things.length}개 모두 땅 위`, !wet.length, wet.map(([n, p]) => n + at(p)).join(" "));
  const inWay = TREES.filter((t) => groundAt(t) === "path" || onDeck(t, 20));
  check("나무가 길·다리를 안 막는다", !inWay.length, inWay.map(at).join(" "));

  // ---------- 벽 따라 미끄러지기 ----------
  // 물가 여덟 쪽: 가운데에서 바깥으로 걸어가 닿은 물가에서 비스듬히 민다
  const stuck: string[] = [];
  for (const [x, y, dx, dy] of [[400, 900, -0.8, -0.6], [700, 1500, -0.6, 0.8], [1300, 400, -0.6, -0.8], [2500, 500, 0.6, -0.8], [3200, 1700, 0.8, 0.6], [900, 2300, -0.8, 0.6], [1500, 2500, 0.6, 0.8]] as const) {
    const p = { ...reached.reduce((b, q) => (Math.hypot(q.x - x, q.y - y) < Math.hypot(b.x - x, b.y - y) ? q : b)) };
    // 처음 막히는 데까지 (계속 밀면 물가를 타고 잔교 끝 모서리까지 가 버린다)
    for (let f = 0, free = true; f < 600 && free; f++) {
      const { x: ox, y: oy } = p;
      walk(p, { x: dx, y: dy }, 160, 1 / 60);
      free = Math.hypot(p.x - ox, p.y - oy) > 2.6;
    }
    // 막힌 데서 벽을 따라 양옆으로 살짝 틀면 다시 움직인다
    const from = { ...p };
    const moved = Math.max(...[1, -1].map((k) => {
      const q = { ...from };
      const dir = { x: dx * 0.5 - k * dy * 0.87, y: dy * 0.5 + k * dx * 0.87 };
      for (let f = 0; f < 60; f++) walk(q, dir, 160, 1 / 60);
      return Math.hypot(q.x - from.x, q.y - from.y);
    }));
    if (moved < 60) stuck.push(`${at(from)} ${Math.round(moved)}px`);
  }
  check("벽 따라 미끄러짐: 물가 일곱 곳", !stuck.length, stuck.join(" · "));

  // ---------- 바다와 배 ----------
  const hull = area("hull").box, deepIn: Vec[] = [];
  for (let x = hull.x0; x < hull.x1; x += 40) for (let y = hull.y0; y < hull.y1; y += 40) if (inVillage({ x, y }) && zoneAt({ x, y }) && seaDepth({ x, y }) !== "sea") deepIn.push({ x, y });
  check("마을 안 바다는 얕은 바다뿐", !deepIn.length, deepIn[0] && at(deepIn[0]));
  for (const [name, kind] of [["돛단배", 0], ["쾌속정", 1], ["중형 선박", 3]] as const) {
    // 항구에서 마을 안 물로만 나가 본다: 밖으로 나가는 곳이 물길 수만큼 따로 있어야 한다
    const step = 12, wet = new Set<string>(), out: Vec[] = [], b0 = { x: 1800, y: 1640 };
    const go = [[0, 0]];
    while (go.length) {
      const [i, j] = go.pop()!, p = { x: b0.x + i * step, y: b0.y + j * step };
      if (wet.has(key(i, j)) || !boatFits(kind, p)) continue;
      wet.add(key(i, j));
      if (!inVillage(p)) { out.push(p); continue; }
      go.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
    // 나간 자리들을 이어진 것끼리 묶으면 물길 하나씩
    const mouths: Vec[] = [];
    for (let left = out; left.length; ) {
      const group = [left[0]];
      left = left.slice(1);
      for (const m of group) left = left.filter((p) => Math.hypot(m.x - p.x, m.y - p.y) > step * 3 || !group.push(p));
      mouths.push(group[0]);
    }
    check(`${name}: 항구에서 물길마다 바다까지 나간다`, mouths.length === PLAN.waters.length, mouths.map(at).join(" "));
  }
  const rent = (p: Vec) => ({ id: 1, kind: 0, owner: 0, ...p, f: 1 as const, helm: -1, riders: [] });
  const noRide = BERTHS.filter((p) => !boatFits(0, p) || underBridge(0, p) || !reached.some((q) => canBoard(rent(p), 0, q)));
  check("빌린 배 자리 넷: 배가 뜨고 부두에 서서 탄다", !noRide.length, noRide.map(at).join(" "));
  check("빌린 배끼리 안 겹친다", BERTHS.every((p, i) => BERTHS.slice(i + 1).every((q) => !boatsTouch({ kind: 0 }, p, rent(q)))));
  const arches = BRIDGES.filter((b) => b.lift);
  check("아치 다리: 가운데는 올라가고 양 끝은 땅 높이", arches.length > 0 && arches.every(({ a, b }) => liftAt({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }) > 20 && liftAt(a) < 10 && liftAt(b) < 10) &&
    BRIDGES.filter((b) => !b.lift).every(({ a, b }) => liftAt({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }) === 0));
  // 서버: 아치 밑에서는 키를 못 놓는다
  {
    const { a, b } = arches[0], mid = { x: Math.round((a.x + b.x) / 2), y: Math.round((a.y + b.y) / 2) };
    const boat = (helm: number, p: Vec) => ({ id: 1, kind: 0, owner: 0, x: p.x, y: p.y, f: 1 as const, helm, riders: [0] });
    const drop = (p: Vec) => {
      const v = createVillage({ seed: 1, born: 0 }, new Map());
      v.join(0, freshSave(), false, 0, null, boat(0, p));
      v.take(0, { k: "helm" }, 1000);
      return v.rideOf(0)?.helm;
    };
    check("아치 다리 밑에서는 키를 못 놓고, 항구에서는 놓는다", underBridge(0, mid) && drop(mid) === 0 && drop(BERTHS[0]) === -1, `${drop(mid)} ${drop(BERTHS[0])}`);
  }
  // 섬이 바뀐 날 예전 섬 자리로 돌아온 사람 (걷던 사람 · 배에 탄 사람): 늘 걸을 수 있는 땅이나 물에 뜬 배 위
  {
    const lost: string[] = [];
    let walked = 0, sailed = 0;
    for (let x = MAP.x0; x <= MAP.x1; x += 130) for (let y = MAP.y0; y <= MAP.y1; y += 130) for (const kind of [-1, 0, 4]) {
      const v = createVillage({ seed: 1, born: 0 }, new Map());
      const ride = kind < 0 ? null : { id: 1, kind, owner: 0, x, y, f: 1 as const, helm: 0, riders: [0] };
      v.join(0, freshSave(), false, 0, { x, y }, ride, null, 0);
      const p = v.posOf(0)!, b = v.rideOf(0);
      if (b?.riders.includes(0)) { sailed++; if (!boatFits(kind, b)) lost.push(`배${kind}${at(b)}`); }
      else { walked++; if (!walkable(p) || !reach(p)) lost.push(at({ x, y })); }
    }
    check("예전 섬 자리로 돌아와도 멀쩡한 곳에 선다", walked > 100 && sailed > 100 && !lost.length, `걷기 ${walked} 배 ${sailed}, 틀린 곳 ${lost.length}: ${lost.slice(0, 4).join(" ")}`);
  }
  // 모닥불 의자: 의자마다 걸어가 앉을 자리가 있고, 서버는 곁에서만 · 한 의자에 한 명만 받는다
  {
    const beside = SEATS.map((_, i) => {
      for (let a = 0; a < 6.28; a += 0.2) {
        const q = { x: Math.round(STOOLS[i].x + Math.cos(a) * 40), y: Math.round(STOOLS[i].y - BLOB_R + Math.sin(a) * 40) };
        if (walkable(q) && reach(q) && seatNear(q, []) === i) return q;
      }
      return null;
    });
    check("모닥불 의자마다 곁에 서서 앉을 수 있다", beside.every(Boolean), beside.map((q) => !!q).join());
    const v = createVillage({ seed: 1, born: 0 }, new Map()), q = beside[0]!;
    for (const s of [0, 1]) v.join(s, freshSave(), false, 0, q);
    const me = { on: null, bob: null, hat: -1, hair: 0, eye: 0, blush: 0, shape: 0, outfit: -1, color: 0, fk: null, pet: null };
    const got = (seat: number, sit: number | undefined, now: number) => {
      const o = v.take(seat, { k: "me", p: { ...me, ...q, sit } }, now).find((x) => x.m.k === "me")?.m;
      return o?.k === "me" ? o.p.sit : "없음";
    };
    const r = [got(0, 3, 1000), got(0, 99, 2000), got(0, 0, 3000), got(1, 0, 4000), got(0, undefined, 5000), got(1, 0, 6000)];
    check("서버: 먼 의자 · 없는 의자 · 남이 앉은 의자에는 못 앉고, 비면 앉는다", JSON.stringify(r) === JSON.stringify([undefined, undefined, 0, undefined, undefined, 0]), JSON.stringify(r));
  }
  check("배 가게 앞은 내리는 자리", walkable(BOAT_LANDING));
  // 배로 물길 벽에 비스듬히 대고 밀면 멈칫거리지 않고 벽을 따라간다 [배 종류, 시작 자리, 미는 각도]
  const jam: string[] = [];
  for (const [kind, x, y, deg] of [[0, 1200, 1800, 202.5], [0, 2520, 2070, 0], [1, 1200, 1800, 202.5], [3, 2560, 2190, 0]] as const) {
    const fleet = createBoats(0), dir = { x: Math.cos((deg / 180) * Math.PI), y: Math.sin((deg / 180) * Math.PI) };
    fleet.set([{ id: 1, kind, x, y, f: 1, owner: 0, helm: 0, riders: [0] }]);
    for (let f = 0; f < 240; f++) fleet.update(1 / 60, dir);
    const b = fleet.mine()!, gone = Math.hypot(b.x - x, b.y - y);
    if (gone < 280) jam.push(`배 ${kind} ${at({ x, y })} ${Math.round(gone)}px`);
  }
  check("배가 물길 벽을 따라 미끄러진다", !jam.length, jam.join(" "));
  // 아치 다리: 물 위로 나온 데부터 다리 쪽에서 45도까지 비껴 눌러도 난간에 안 걸리고 제 빠르기로 건넌다
  const slow: string[] = [];
  for (const { a, b, lift } of BRIDGES) if (lift) for (const [from, to] of [[a, b], [b, a]]) for (const turn of [-45, -25, 0, 25, 45]) {
    const len = Math.hypot(to.x - from.x, to.y - from.y), ux = (to.x - from.x) / len, uy = (to.y - from.y) / len, r = (turn / 180) * Math.PI;
    let out = 0;
    while ([-32, 32].some((k) => onIsland({ x: from.x + ux * out - uy * k, y: from.y + uy * out + ux * k }))) out += 5;
    const p = { x: from.x + ux * out, y: from.y + uy * out - BLOB_R }, dir = { x: ux * Math.cos(r) - uy * Math.sin(r), y: ux * Math.sin(r) + uy * Math.cos(r) };
    let n = 0;
    for (const most = (len / WALK_SPEED) * 60 * 1.1; n < most && (p.x - from.x) * ux + (p.y + BLOB_R - from.y) * uy < len - 10; n++) walk(p, dir, WALK_SPEED, 1 / 60);
    if ((p.x - from.x) * ux + (p.y + BLOB_R - from.y) * uy < len - 10) slow.push(`${at(from)} ${turn}도`);
  }
  check("아치 다리를 비스듬히 눌러도 안 걸린다", !slow.length, slow.slice(0, 4).join(" "));
  // 파도 소리 (townSound.ts 의 가청 범위 265): 항구 둘레는 조용하고 바깥 물가 · 등대는 들린다
  const calm = [CAMPFIRE, BOAT_LANDING, SHOP, BOATSHOP, DIGSHOP, ...PIERS.filter((d) => inVillage(d.b)).map((d) => d.b)];
  check("파도 소리는 섬 바깥 물가에서만", calm.every((p) => shoreDist(p) > 265) && shoreDist(LIGHTHOUSE) < 60);

  // ---------- 요소에서 나오는 것 ----------
  const hopeless: string[] = [];
  let count = 0;
  for (let t = 0; t < 1440 * 3; t += 90) for (const f of findsAt(5, t)) {
    count++;
    if (!reach(f, 40)) hopeless.push(`${f.sp}${at(f)}`);
  }
  check("줍는 것은 모두 걸어서 줍는 자리에", count > 100 && !hopeless.length, `${count}개 중 ${hopeless.length}: ${hopeless.slice(0, 4).join(" ")}`);
  // 물고기: 물마다(산 위 호수도) 있고, 물가 옆면 그림(부두 돌벽 · 땅 두께 22px)에 몸이 안 겹친다
  const lived = new Set<string>(), onWall: string[] = [];
  for (let t = 0; t < 1440; t += 60) for (const f of fishesAt(5, t)) {
    const lake = area("lake").has(f.x, f.y);
    lived.add(lake ? "lake" : f.zone);
    if (!lake && [0, 11, 22].some((h) => onIsland({ x: f.x, y: f.y - h }))) onWall.push(at(f));
  }
  check("물고기가 강·연못·호수·바다 모두에 있다", ["river", "pond", "lake", "sea", "deep", "open"].every((z) => lived.has(z)), [...lived].join(" "));
  check("물고기가 부두 벽·땅 옆면에 안 겹친다", !onWall.length, onWall.slice(0, 4).join(" "));
  // 땅 낚시로 닿는 물: 강 · 연못 · 얕은 바다 · 깊은 바다
  const found = new Set<string>();
  for (const p of reached) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const bob = castTarget(p, { x, y }, CAST_THROW * 1.5);
    const z = bob && zoneAt(bob);
    if (z) found.add(z);
  }
  check("뭍에서 강·연못·얕은 바다·깊은 바다에 던진다", ["river", "pond", "sea", "deep"].every((z) => found.has(z)) && !found.has("open"), [...found].join(" "));
}
