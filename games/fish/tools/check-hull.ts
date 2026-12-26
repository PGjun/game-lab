import { BOAT_KINDS, boatFits, canBoard, launchSpot, LIFEBOAT, shipIndex, type Boat } from "../src/boats";
import { freshSave } from "../src/economy";
import { HULL_SIZES } from "../src/hullsize";
import { freshShip, LOOK_COUNT } from "../src/ships";
import type { Vec } from "../src/types";
import { createVillage } from "../src/village";
import { walkable } from "../src/world";

/** 땅에 걸리는 네모 (hullsize.ts): 배·선체마다 잰 값이 있고, 어느 선체든 뜨고 타고, 떠 있던 배가 안 없어진다 */
export function checkHull(check: (name: string, ok: boolean, more?: string) => void): void {
  const kinds = [...BOAT_KINDS.keys(), LIFEBOAT], hulls = (kind: number) => (shipIndex(kind) < 0 ? 1 : LOOK_COUNT.hull);
  const missing = kinds.filter((k) => HULL_SIZES[k]?.length !== hulls(k));
  check("배 네모: 배·선체마다 잰 값이 있다 (없으면 /hull-size.html 에서 다시 잰다)", !missing.length, missing.join());
  const ship = (kind: number, hull: number): Boat["ship"] => (shipIndex(kind) < 0 ? undefined : { look: { ...freshShip().look, hull }, lv: 0 });

  // 네 쪽 물가 끝에서 선체마다 띄우고 탄다
  const edge = (x: number, y: number, dx: number, dy: number): Vec | null => {
    for (let i = 0; i < 900; i++, x += dx * 2, y += dy * 2) if (walkable({ x, y })) return { x, y };
    return null;
  };
  const shores = [edge(4000, 1500, -1, 0), edge(-600, 1100, 1, 0), edge(1300, -500, 0, 1), edge(1500, 3500, 0, -1)];
  const bad: string[] = [];
  for (const p of shores) for (let hull = 0; hull < LOOK_COUNT.hull; hull++) {
    const at = p && launchSpot(3, p, [], 0, hull);
    if (!p || !at || !boatFits(3, at, hull) || !canBoard({ id: 1, kind: 3, owner: 0, ...at, f: 1, helm: -1, riders: [], ship: ship(3, hull) }, 0, p)) bad.push(`${hull}@${p?.x},${p?.y}`);
  }
  check("배 네모: 중형 선박은 어느 선체든 네 쪽 물가에서 뜨고 탄다", !bad.length, bad.join(" "));

  // 아래쪽 땅에 붙어 있던 배: 네모를 다시 재서 몇 px 걸려도 방이 깨어날 때 바로 위에 되살리고, 거기서 다시 몰 수 있다
  const lost: string[] = [];
  for (const kind of [0, 1, 3, LIFEBOAT]) for (let hull = 0; hull < hulls(kind); hull++) {
    const p = { x: 915, y: 1800 };
    while (boatFits(kind, { x: p.x, y: p.y + 1 }, hull)) p.y++;
    const v = createVillage({ seed: 1, born: 0 }, new Map());
    v.join(0, freshSave(), false, 0, null, { id: 1, kind, owner: 0, x: p.x, y: p.y + 5, f: 1, helm: 0, riders: [0], ship: ship(kind, hull) });
    const b = v.rideOf(0), went = b && v.take(0, { k: "sail", x: p.x, y: p.y - 4, f: 1 }, 1000);
    if (b?.y !== p.y || !went?.some((o) => o.m.k === "sail")) lost.push(`${kind}/${hull}`);
  }
  check("배 네모: 아래쪽 땅에 붙어 있던 배도 되살아나 다시 간다 (서버)", !lost.length, lost.join(" "));
}
