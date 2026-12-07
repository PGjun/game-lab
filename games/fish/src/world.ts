import { BLOB_R } from "@party/art";
import type { Zone } from "./fishes";
import { H, W, type Vec } from "./types";

/** 섬 모양: 왼쪽 연못, 오른쪽 강(다리 하나, 바다로 흐름), 아래 바다(모래사장 위) */
export const POND = { x: 190, y: 250, rx: 125, ry: 90 };
export const RIVER = { x: 540, w: 72, bottom: 482 };
export const BRIDGE = { y: 190, h: 44 };
export const BEACH_Y = 440;
export const SEA_Y = 482;

const inPond = (p: Vec, k = 1) => ((p.x - POND.x) / (POND.rx * k)) ** 2 + ((p.y - POND.y) / (POND.ry * k)) ** 2 < 1;
const inRiver = (p: Vec, m = 0) => p.x > RIVER.x + m && p.x < RIVER.x + RIVER.w - m && p.y < RIVER.bottom - m;
const onBridge = (p: Vec) => p.y > BRIDGE.y && p.y < BRIDGE.y + BRIDGE.h;

/** 이 점은 어느 물인가 (물이 아니면 null) */
export function zoneAt(p: Vec): Zone | null {
  if (p.y > SEA_Y && p.y < H) return "sea";
  if (inPond(p)) return "pond";
  if (inRiver(p) && !onBridge(p)) return "river";
  return null;
}

/** 물고기 그림자가 있을 수 있는 곳 (가장자리에서 조금 안쪽) */
export function insideZone(z: Zone, p: Vec): boolean {
  if (z === "sea") return p.y > SEA_Y + 22 && p.y < H - 18 && p.x > 20 && p.x < W - 20;
  if (z === "pond") return inPond(p, 0.78);
  return inRiver(p, 16) && p.y > 14 && !(p.y > BRIDGE.y - 20 && p.y < BRIDGE.y + BRIDGE.h + 20);
}

/** 그림자가 갈 곳 하나 */
export function randomIn(z: Zone): Vec {
  for (let i = 0; i < 50; i++) {
    const p =
      z === "sea"
        ? { x: 30 + Math.random() * (W - 60), y: SEA_Y + 25 + Math.random() * (H - SEA_Y - 45) }
        : z === "pond"
          ? { x: POND.x + (Math.random() * 2 - 1) * POND.rx, y: POND.y + (Math.random() * 2 - 1) * POND.ry }
          : { x: RIVER.x + 16 + Math.random() * (RIVER.w - 32), y: 20 + Math.random() * (RIVER.bottom - 40) };
    if (insideZone(z, p)) return p;
  }
  return z === "pond" ? { x: POND.x, y: POND.y } : z === "sea" ? { x: W / 2, y: 540 } : { x: RIVER.x + RIVER.w / 2, y: 100 };
}

/** 걸어갈 수 있나 (물 밖, 섬 안) */
export function walkable(p: Vec): boolean {
  const r = BLOB_R;
  if (p.x < r || p.x > W - r || p.y < r || p.y > SEA_Y - r * 0.6) return false;
  if (inPond(p, 1.08)) return false;
  if (p.x > RIVER.x - r * 0.6 && p.x < RIVER.x + RIVER.w + r * 0.6 && p.y < RIVER.bottom + 4 && !onBridge(p)) return false;
  return true;
}

/** 걷기: 막히면 한 축씩 미끄러진다 */
export function walk(p: Vec, dir: Vec, speed: number, dt: number): void {
  const nx = { x: p.x + dir.x * speed * dt, y: p.y };
  if (walkable(nx)) p.x = nx.x;
  const ny = { x: p.x, y: p.y + dir.y * speed * dt };
  if (walkable(ny)) p.y = ny.y;
}

/** 키보드 던지기: 바라보는 쪽으로 처음 만나는 물 (조금 더 안쪽) */
export function castForward(p: Vec, dir: Vec, range: number): Vec | null {
  for (let d = 50; d <= range; d += 8) {
    const q = { x: p.x + dir.x * d, y: p.y + dir.y * d };
    if (zoneAt(q)) {
      const deeper = { x: q.x + dir.x * 28, y: q.y + dir.y * 28 };
      return zoneAt(deeper) && d + 28 <= range ? deeper : q;
    }
  }
  return null;
}
