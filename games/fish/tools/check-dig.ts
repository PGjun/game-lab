import { buryDay, COIL, DIG_SPOTS, digZone, hitAt, loadBuried, zoneOf, type Buried } from "../src/digfield";
import { CONDITIONS, DETECTOR_PRICE, DIG_ODDS, DIGS, digPrice, SHINY } from "../src/digs";
import { buy, freshSave, goodsPrice, itemPrice, loadedSave, sellItems, type Save } from "../src/economy";
import { createVillage } from "../src/village";
import { DIGSHOP, nearDigShop, TREES, walkable } from "../src/world";

/** 금속탐지기 검사 (check-map.ts 가 부른다): 가게 자리 · 묻힌 자리 · 서버 심판 (사기 · 파기 · 감정 · 팔기) */
export function checkDig(check: (name: string, ok: boolean, detail?: string) => void): void {
  const front = { x: DIGSHOP.x + DIGSHOP.w / 2, y: DIGSHOP.y + DIGSHOP.h + 20 };
  check("유물가게: 앞은 걸을 수 있는 땅이고 나무와 안 겹친다", walkable(front) && nearDigShop(front) &&
    !TREES.some((t) => t.x > DIGSHOP.x - 30 && t.x < DIGSHOP.x + DIGSHOP.w + 30 && t.y > DIGSHOP.y - 40 && t.y < DIGSHOP.y + DIGSHOP.h + 30));
  check("금속탐지기: 표마다 번호가 있는 물건만 나온다", DIG_ODDS.every((z) => z.every(([sp]) => !!DIGS[sp])));

  // 묻힌 자리: 사람마다 하루치, 곳마다 그 곳 땅에만, 저장에서 이상한 자리는 버린다
  let r = 1;
  const rand = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const list = buryDay(rand, null);
  check("금속탐지기: 하루치를 다 묻는다 (곳마다 그 곳 땅에만)", list.length === DIG_SPOTS && list.every((b) => b[2] > 0) &&
    list.every((b, i) => digZone({ x: b[0], y: b[1] }) === zoneOf(i)));
  const days = [list, ...Array.from({ length: 9 }, () => buryDay(rand, null))].flat();
  check("금속탐지기: 묻힌 자리는 섬 전체에 흩어지고, 어디든 사람이 서서 머리를 댈 수 있다",
    days.some((b) => b[1] < 1200) && days.some((b) => b[1] > 1900) && days.some((b) => b[0] < 300) && days.some((b) => b[0] > 1800) &&
    days.every((b) => [-1, 1].some((f) => walkable({ x: b[0] - f * COIL.dx, y: b[1] - COIL.dy }))));
  const loaded = loadBuried([list[0], [1, 2, 3], "x"]);
  check("금속탐지기: 저장에서 이상한 자리는 비워 둔다", loaded[0][0] === list[0][0] && loaded[1][2] === 0 && loaded[2][2] === 0);
  check("금속탐지기: 탐지기가 없으면 묻힌 자리를 안 읽는다", loadedSave({ ...freshSave(), buried: list }).buried.length === 0 &&
    loadedSave({ ...freshSave(), detector: 1, buried: list }).buried.length === DIG_SPOTS);

  // 서버: 탐지기는 가게 앞에서만 사고, 사면 묻힌 자리를 채운다
  const v = createVillage({ seed: 1, born: 0 }, new Map());
  const rich: Save = { ...freshSave(), coins: DETECTOR_PRICE * 2 };
  v.join(0, rich, false, 0, front);
  v.take(0, { k: "buy", g: { kind: "detector" } }, 1000);
  const s = v.saveOf(0)!;
  check("금속탐지기: 가게 앞에서 사면 하루치가 묻힌다", s.detector === 1 && s.coins === DETECTOR_PRICE && s.buried.length === DIG_SPOTS && s.digDay > 1000);
  check("금속탐지기: 한 번 사면 다시 안 산다", goodsPrice(s, { kind: "detector" }) === 0 && !buy(s, { kind: "detector" }));
  v.take(0, { k: "det-use", on: false }, 1100);
  const offState = v.saveOf(0)!.detector;
  const offDig = v.take(0, { k: "dig", x: s.buried[0][0], y: s.buried[0][1] }, 1200).some((o) => o.m.k === "no");
  v.take(0, { k: "det-use", on: true }, 1300);
  check("금속탐지기: 배처럼 해제 · 적용, 해제하면 못 판다", offState === 2 && offDig && v.saveOf(0)!.detector === 1 && loadedSave({ ...freshSave(), detector: 2 }).detector === 2);
  const far = createVillage({ seed: 1, born: 0 }, new Map());
  far.join(0, { ...freshSave(), coins: DETECTOR_PRICE }, false, 0);
  far.take(0, { k: "buy", g: { kind: "detector" } }, 1000);
  check("금속탐지기: 가게에서 먼 곳에서는 못 산다", far.saveOf(0)!.detector === 0);

  // 파기: 묻힌 자리 바로 위면 나오고 그 자리는 오늘은 빈다, 아니면 꽝, 너무 잦으면 거절
  const spot = s.buried[0];
  const at = { x: spot[0] - COIL.dx, y: spot[1] - COIL.dy };
  const d = createVillage({ seed: 1, born: 0 }, new Map());
  const digger: Save = { ...freshSave(), detector: 1, buried: s.buried.map((b) => [...b] as Buried), digDay: s.digDay };
  d.join(0, digger, false, 0, at);
  const p = d.saveOf(0)!;
  // 꽝 자리: 묻힌 자리 곁 12px 중 팔 수 있는 땅 (자리가 무작위라 길 · 광장 곁일 수 있다)
  const off = [[0, -12], [0, 12], [12, 0], [-12, 0]].map(([dx, dy]) => ({ x: spot[0] + dx, y: spot[1] + dy })).find((q) => digZone(q) !== null && hitAt(p.buried, q) < 0)!;
  const miss = d.take(0, { k: "dig", ...off }, 10_000).find((o) => o.m.k === "dug");
  const fast = d.take(0, { k: "dig", x: spot[0], y: spot[1] }, 10_100).find((o) => o.m.k === "no");
  const hit = d.take(0, { k: "dig", x: spot[0], y: spot[1] }, 12_000).find((o) => o.m.k === "dug");
  const dug = p.bag[0];
  check("금속탐지기: 딱 맞게 파야 나오고, 꽝은 판 사람에게만", miss?.m.k === "dug" && miss.m.sp === null && miss.to === 0 &&
    hit?.m.k === "dug" && hit.m.sp !== null && hit.to === "all" && !!dug?.dig);
  check("금속탐지기: 너무 잦게 파면 거절", fast?.m.k === "no" && fast.m.why === "fast");
  const left = () => p.buried.filter((b) => b[2] > 0).length;
  check("금속탐지기: 파낸 자리는 오늘은 다시 안 묻힌다", hitAt(p.buried, { x: spot[0], y: spot[1] }) < 0 && p.buried[0][2] === 0 && left() === DIG_SPOTS - 1);
  const today = p.digDay;
  d.take(0, { k: "dig", x: spot[0], y: spot[1] }, today - 1000);
  const sameDay = left() === DIG_SPOTS - 1;
  d.take(0, { k: "dig", x: spot[0], y: spot[1] }, today + 1000);
  check("금속탐지기: 자정이 지나면 하루치가 새로 묻힌다", sameDay && left() >= DIG_SPOTS - 1 && p.buried.length === DIG_SPOTS && p.digDay > today);
  const noDet = createVillage({ seed: 1, born: 0 }, new Map());
  noDet.join(0, { ...freshSave(), buried: [] }, false, 0, at);
  check("금속탐지기: 탐지기가 없으면 못 판다", noDet.take(0, { k: "dig", x: spot[0], y: spot[1] }, 5000).some((o) => o.m.k === "no"));

  // 유물: 흙 묻은 채로는 못 팔고, 유물가게 앞에서 감정하면 상태와 값이 정해진다
  const relic = DIGS.findIndex((x) => x.kind === "relic");
  const a = createVillage({ seed: 1, born: 0 }, new Map());
  const owner: Save = { ...freshSave(), detector: 1, bag: [{ sp: relic, size: 0, dig: true }] };
  check("금속탐지기: 흙 묻은 유물은 못 판다", !sellItems({ ...owner, bag: [...owner.bag] }, { catches: [0], stock: [] }) && digPrice(owner.bag[0]) === 0);
  a.join(0, owner, false, 0, front);
  a.take(0, { k: "appraise", i: 0 }, 1000);
  const c = a.saveOf(0)!.bag[0];
  check("금속탐지기: 감정하면 상태와 값이 정해진다", c.cond !== undefined && itemPrice(c) === Math.round(DIGS[relic].price * CONDITIONS[c.cond].mul));
  check("금속탐지기: 빛남 청자 · 백자는 정한 값", DIGS.every((d, sp) => !d.shinePrice || (d.kind === "relic" && digPrice({ sp, cond: SHINY }) === d.shinePrice && d.shinePrice > d.price * CONDITIONS[SHINY].mul)));
  const again = a.take(0, { k: "appraise", i: 0 }, 2000);
  check("금속탐지기: 감정한 것은 다시 감정 못 한다", again.some((o) => o.m.k === "no"));
  const b = createVillage({ seed: 1, born: 0 }, new Map());
  b.join(0, { ...owner, bag: [{ sp: relic, size: 0, dig: true }] }, false, 0);
  check("금속탐지기: 가게에서 먼 곳에서는 감정 못 한다", b.take(0, { k: "appraise", i: 0 }, 1000).some((o) => o.m.k === "no"));
}
