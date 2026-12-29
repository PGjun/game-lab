import { BLOB_R } from "@party/art/size";
import { BOAT_LANDING } from "./boats";
import { CROPS, GARDEN_SLOTS, type Planting } from "./crops";
import { onDeck } from "./decks";
import { MAP } from "./island";
import { FURN } from "./ships";
import { COLOR_COUNT, type Vec } from "./types";
import { HAUNT } from "./hauntsite";
import { BJ_GUEST, BOATSHOP, COLLECTOR, COSTUME, GACHAS, PETSHOP, SEATS, SHOP, SPAWN, SUPPLY, walkable } from "./world";

/**
 * 마을 꾸미기: 장식품을 칸에 맞춰 놓는다. 놓은 것은 방에 저장된다 (방이 지워지지 않으니 계속 남는다).
 * 놓기·치우기 규칙은 서버와 기기가 같이 쓴다 (서버가 심판). 화면(DOM) 없이 돈다.
 */

/** 칸 크기 (마을 px) */
export const CELL = 32;
/** 방 하나에 놓을 수 있는 수 */
export const DECO_MAX = 200;
/** 방 하나에 놓을 수 있는 밭 수 (DECO_MAX 안에서) */
export const GARDEN_MAX = 40;
/** 한 사람이 한 종류를 가질 수 있는 수 */
export const DECO_HOLD = 99;
/** 놓기·치우기가 닿는 거리 (칸 가운데까지) */
export const DECO_REACH = 90;

/** 종류: 값, 가로 칸 수 (이름은 shop.ts 의 DECOS, 그림은 decoart.ts) */
const BASE_KINDS = [
  { price: 300, w: 1 }, // 꽃 화분
  { price: 200, w: 1 }, // 나무 울타리
  { price: 800, w: 2 }, // 벤치
  { price: 1200, w: 1 }, // 등불
  { price: 300, w: 2, h: 2 }, // 텃밭
  { price: 800, w: 3, h: 2 }, // 텐트
];
/** 선실 가구 (어항 3종 · 개인 창고 · 채집통 3종)도 장식품 뒤에 이어 붙는다: 가방·창고·팔기는 장식품과 같고, 섬에는 못 놓고 선실에만 놓는다 (ships.ts 의 FURN 순서) */
export const FURN_DECO = BASE_KINDS.length;
export const DECO_KINDS: { price: number; w: number; h?: number }[] = [...BASE_KINDS, ...FURN.map((f) => ({ price: f.price, w: f.w, h: f.h }))];
export const LANTERN_DECO = 3;
export const BENCH_DECO = 2;
export const GARDEN_DECO = 4;
export const TENT_DECO = 5;

/** 놓은 것 하나: 번호, 종류, 왼쪽 위 칸 */
export type Deco = { id: number; kind: number; cx: number; cy: number; color?: number; plants?: (Planting | null)[] };

const widthOf = (kind: number) => DECO_KINDS[kind]?.w ?? 1;
const heightOf = (kind: number) => DECO_KINDS[kind]?.h ?? 1;
/** 칸 영역 (마을 px) */
export const decoRect = (kind: number, cx: number, cy: number) => ({ x: cx * CELL, y: cy * CELL, w: widthOf(kind) * CELL, h: heightOf(kind) * CELL });
/** 그릴 자리: 칸 아래쪽 가운데 (발 닿는 곳) */
export const decoFoot = (d: { kind: number; cx: number; cy: number }): Vec => {
  const r = decoRect(d.kind, d.cx, d.cy);
  return { x: r.x + r.w / 2, y: r.y + r.h - 6 };
};

/** 발 앞 칸 (보는 쪽으로 한 칸 앞, 넓은 것은 가운데가 거기 오게) */
export function cellAhead(p: Vec, dir: Vec, kind: number): { cx: number; cy: number } {
  if (kind >= GARDEN_DECO) {
    const x = p.x + dir.x * (widthOf(kind) * CELL / 2 + 30);
    const y = p.y + BLOB_R + dir.y * (heightOf(kind) * CELL / 2 + 24);
    return { cx: Math.floor(x / CELL - (widthOf(kind) - 1) / 2), cy: Math.floor(y / CELL - (heightOf(kind) - 1) / 2) };
  }
  const x = p.x + dir.x * 40;
  const y = p.y + BLOB_R + dir.y * 34;
  return { cx: Math.floor(x / CELL - (widthOf(kind) - 1) / 2), cy: Math.floor(y / CELL) };
}

/** 이 자리에 서 있으면 막히나 (걷기: 캐릭터 발이 칸 아래쪽에 닿으면). 텃밭·등불은 지나간다 */
export function decoBlocks(list: readonly Deco[], p: Vec): boolean {
  return list.some((d) => {
    if (d.kind === GARDEN_DECO || d.kind === LANTERN_DECO) return false;
    const r = decoRect(d.kind, d.cx, d.cy);
    return p.x > r.x - BLOB_R * 0.5 && p.x < r.x + r.w + BLOB_R * 0.5 && p.y > r.y + 4 - BLOB_R && p.y < r.y + r.h - BLOB_R * 0.4;
  });
}

/** 못 놓는 곳: 가게·건물 앞, 처음 서는 자리, 의자 자리, 선착장 앞 (사람이 다녀야 하는 곳) */
const KEEP_CLEAR: Vec[] = [SHOP.front, BOATSHOP.front, PETSHOP.front, COSTUME.front, SUPPLY.front, HAUNT.front, BJ_GUEST, ...GACHAS, COLLECTOR, BOAT_LANDING, ...SPAWN, ...SEATS];
const CLEAR_R = 56;
const inKeepClear = (r: { x: number; y: number; w: number; h: number }) =>
  KEEP_CLEAR.some((c) => c.x > r.x - CLEAR_R && c.x < r.x + r.w + CLEAR_R && c.y > r.y - CLEAR_R && c.y < r.y + r.h + CLEAR_R);

const overlaps = (a: { kind: number; cx: number; cy: number }, b: { kind: number; cx: number; cy: number }) =>
  a.cy < b.cy + heightOf(b.kind) && b.cy < a.cy + heightOf(a.kind) &&
  a.cx < b.cx + widthOf(b.kind) && b.cx < a.cx + widthOf(a.kind);

/** 놓을 수 있나: 종류·칸이 말이 되고, 걸을 수 있는 땅이고, 비켜야 할 곳·다른 장식과 안 겹치고, 놓는 사람 곁 */
export function canPlace(list: readonly Deco[], kind: number, cx: number, cy: number, who: Vec): boolean {
  if (!Number.isInteger(kind) || !DECO_KINDS[kind] || kind >= FURN_DECO || !Number.isInteger(cx) || !Number.isInteger(cy)) return false;
  const r = decoRect(kind, cx, cy);
  if (r.x < MAP.x0 || r.y < MAP.y0 || r.x + r.w > MAP.x1 || r.y + r.h > MAP.y1) return false;
  const mid = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  if (Math.hypot(mid.x - who.x, mid.y - who.y) > DECO_REACH) return false;
  if (kind >= GARDEN_DECO && decoBlocks([{ id: 0, kind, cx, cy }], who)) return false;
  // 칸 안 여러 점이 다 걸을 수 있는 땅 (물·다리·선착장·나무·건물 위는 안 됨)
  for (const fx of [0.15, 0.5, 0.85]) {
    for (const fy of [0.15, 0.5, 0.85]) {
      const q = { x: r.x + r.w * fx, y: r.y + r.h * fy };
      if (!walkable(q) || onDeck(q)) return false;
    }
  }
  if (inKeepClear(r)) return false;
  return !list.some((d) => overlaps(d, { kind, cx, cy }));
}

/** 치울 수 있는 것: 곁에 있는 것 중 보는 쪽에 가장 가까운 것 */
export function decoNear(list: readonly Deco[], p: Vec, dir: Vec): Deco | null {
  const at = { x: p.x + dir.x * 24, y: p.y + BLOB_R + dir.y * 20 };
  let best: Deco | null = null;
  let bestD = Infinity;
  for (const d of list) {
    const r = decoRect(d.kind, d.cx, d.cy);
    const dd = Math.hypot(r.x + r.w / 2 - at.x, r.y + r.h / 2 - at.y);
    if (dd < bestD && Math.hypot(r.x + r.w / 2 - p.x, r.y + r.h / 2 - p.y) <= DECO_REACH * 0.7) {
      best = d;
      bestD = dd;
    }
  }
  return best;
}

export function nearStructure(d: Deco, p: Vec): boolean {
  const r = decoRect(d.kind, d.cx, d.cy);
  if (d.kind === TENT_DECO) return Math.hypot(r.x + r.w / 2 - 16 - p.x, r.y + r.h - p.y) <= 45 && p.y >= r.y + r.h - 22;
  return Math.hypot(Math.max(r.x - p.x, p.x - r.x - r.w, 0), Math.max(r.y - p.y, p.y - r.y - r.h, 0)) <= 28;
}

export function plotCenter(d: Deco, slot: number): Vec {
  const r = decoRect(d.kind, d.cx, d.cy);
  return { x: r.x + (slot % 2 + 0.5) * r.w / 2, y: r.y + (Math.floor(slot / 2) + 0.5) * r.h / 2 };
}

export const PLOT_REACH = 55;

export function gardenTarget(list: readonly Deco[], p: Vec, dir: Vec) {
  const aim = { x: p.x + dir.x * 22, y: p.y + dir.y * 22 };
  let target: { bed: Deco; slot: number; center: Vec } | null = null;
  let best = Infinity;
  for (const bed of list) {
    if (bed.kind !== GARDEN_DECO || !nearStructure(bed, p)) continue;
    for (let slot = 0; slot < GARDEN_SLOTS; slot++) {
      const center = plotCenter(bed, slot);
      const dx = center.x - p.x;
      const dy = center.y - p.y;
      const distance = Math.hypot(dx, dy);
      if (distance > PLOT_REACH || (distance > 15 && dx * dir.x + dy * dir.y < 0)) continue;
      const score = distance <= 15 ? distance : Math.hypot(center.x - aim.x, center.y - aim.y);
      if (score >= best) continue;
      best = score;
      target = { bed, slot, center };
    }
  }
  return target;
}

/** 저장소에서 읽은 목록 (모양이 말이 되는 것만, DECO_MAX 까지) */
export function loadDecos(v: unknown): Deco[] {
  if (!Array.isArray(v)) return [];
  const out: Deco[] = [];
  for (const d of v as Partial<Deco>[]) {
    if (out.length >= DECO_MAX) break;
    if (!d || !Number.isInteger(d.id) || !Number.isInteger(d.kind) || !DECO_KINDS[d.kind!] || !Number.isInteger(d.cx) || !Number.isInteger(d.cy)) continue;
    const ok: Deco = { id: d.id!, kind: d.kind!, cx: d.cx!, cy: d.cy! };
    if (ok.kind === TENT_DECO && Number.isInteger(d.color) && d.color! >= 0 && d.color! < COLOR_COUNT) ok.color = d.color;
    if (ok.kind === GARDEN_DECO && Array.isArray(d.plants)) {
      const plants = Array.from({ length: GARDEN_SLOTS }, (_, i) => {
        const p = d.plants![i];
        return p && Number.isInteger(p.crop) && CROPS[p.crop] && Number.isSafeInteger(p.watered) && p.watered >= 0
          ? { crop: p.crop, watered: p.watered } : null;
      });
      if (plants.some(Boolean)) ok.plants = plants;
    }
    if (!out.some((o) => o.id === ok.id || overlaps(o, ok))) out.push(ok);
  }
  return out;
}
