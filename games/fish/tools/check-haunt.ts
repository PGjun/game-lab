import { canPlace, CELL } from "../src/decos";
import { DEAD_TREES, FENCES, GRAVES, HAUNT, HAUNT_AT, nearHaunt, SIGN } from "../src/hauntsite";
import { onLawn } from "../src/island";
import { nearBlackjack, nearBoatShop, nearCollector, nearCostume, nearDigShop, nearGacha, nearHall, nearPetShop, nearShop, nearSlot, nearStash, nearSupply, SPAWN, TREES, walkable } from "../src/world";

/** 귀신의 집 자리 검사 (check-map.ts 가 부른다): 문 앞까지 걸어서 닿고, 나무·물·다른 가게와 안 겹친다 */
export function checkHaunt(check: (name: string, ok: boolean, detail?: string) => void): void {
  const { front } = HAUNT, mid = { x: HAUNT_AT.x, y: HAUNT.y + HAUNT.h / 2 };
  check("귀신의 집: 문 앞은 걸을 수 있고 건물은 못 지나간다", walkable(front) && nearHaunt(front) && !walkable(mid));
  // 그림은 막는 네모보다 크다 (지붕이 양옆·위로 나온다)
  check("귀신의 집: 건물·마당에 나무가 없다", !TREES.some((t) => {
    const x = t.x - HAUNT_AT.x, y = t.y + 28 * t.s - HAUNT_AT.y;
    return Math.abs(x) < 180 && y > -HAUNT.h - 40 && y < 150;
  }));
  const yard = [SIGN, ...DEAD_TREES, ...GRAVES, ...FENCES].map((o) => ({ x: HAUNT_AT.x + o.x, y: HAUNT_AT.y + o.y }));
  const corners = [0, 1].flatMap((i) => [0, 1].map((j) => ({ x: HAUNT.x + i * HAUNT.w, y: HAUNT.y + j * HAUNT.h })));
  check("귀신의 집: 건물·마당이 모두 잔디 위다", [...yard, ...corners].every((p) => onLawn(p, 14)));
  const ring = Array.from({ length: 72 }, (_, i) => [0, 30, 59].map((r) => ({ x: front.x + Math.cos(i / 11.46) * r, y: front.y + Math.sin(i / 11.46) * r }))).flat();
  const others = [nearShop, nearHall, nearCostume, nearBoatShop, nearPetShop, nearDigShop, nearCollector, nearStash, nearSupply, nearSlot, nearBlackjack, nearGacha];
  check("귀신의 집: 곁 자리가 다른 가게와 안 겹친다", ring.every((p) => !others.some((near) => near(p))));
  const put = (dy: number) => canPlace([], 0, Math.floor(front.x / CELL), Math.floor((front.y + dy) / CELL), { x: front.x, y: front.y + dy });
  check("귀신의 집: 문 앞에는 장식품을 못 놓고 앞마당 아래에는 놓는다", !put(0) && put(130));

  // 처음 서는 자리에서 문 앞까지 (12px 칸)
  const key = (x: number, y: number) => `${x},${y}`;
  const from = { x: Math.round(SPAWN[0].x), y: Math.round(SPAWN[0].y) };
  const seen = new Set([key(from.x, from.y)]), todo = [from];
  let hit = false;
  for (let i = 0; i < todo.length && !hit; i++) {
    const p = todo[i];
    hit = Math.hypot(p.x - front.x, p.y - front.y) < 14;
    for (const [dx, dy] of [[12, 0], [-12, 0], [0, 12], [0, -12]]) {
      const n = { x: p.x + dx, y: p.y + dy }, k = key(n.x, n.y);
      if (n.x < -900 || n.x > 1800 || n.y < -700 || n.y > 2200 || seen.has(k) || !walkable(n)) continue;
      seen.add(k);
      todo.push(n);
    }
  }
  check("귀신의 집: 처음 서는 자리에서 걸어서 닿는다", hit);
}
