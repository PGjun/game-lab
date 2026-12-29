import { BLOB_R } from "@party/art/size";
import { drawTank } from "./aquariumart";
import { drawCabinFinishes } from "./cabinfinish";
import { cellAhead, decoBlocks, decoFoot, decoRect, FURN_DECO, type Deco } from "./decos";
import { drawStash } from "./stashart";
import type { Save } from "./economy";
import { drawChar, type Char, type CharStage } from "./chardraw";
import { floorAt, FURN_STASH, FURN_VIV, furnFits, ROOM_CELL, shipRoom, stairRect, type Furn, type Look, type Room } from "./ships";
import { walkOn } from "./slide";
import { drawNames, drawTalk, type Bubble, type NameTag } from "./sprites";
import { drawVivarium } from "./vivart";
import { WALK_SPEED, type Player, type Vec } from "./types";

/** 가구는 장식품 뒤 종류 (섬과 같은 걷기·놓기·치우기 규칙을 쓴다, 칸 크기는 ships.ts FURN) */
const footOf = (kind: number) => FURN_DECO + kind;
/** 가구를 열거나 치울 수 있는 거리 (가구 칸 가장자리에서, 사람 가운데까지) */
const FURN_REACH = 30;

/** 바깥 틀까지 보이는 장면 네모 (벽 위 53 · 문 아래 22) */
const frameOf = (r: Room) => ({ x0: r.left - 10, x1: r.right + 10, y0: r.top - 53, y1: r.bottom + 22 });

/**
 * 선실 장면 좌표를 (cw × ch) 화면에 건다. whole: 방 전체가 꽉 차게 (꾸미기 창 미리보기),
 * 아니면 기본 넓이 방이 꽉 차는 배율로 보고, 넓힌 방이 화면보다 크면 focus(내 자리)를 따라간다 (방 밖은 안 보이게)
 */
export function fitRoom(ctx: CanvasRenderingContext2D, cw: number, ch: number, ship: number, r: Room, dpr = 1, focus: Vec | null = null) {
  const f = frameOf(r);
  const base = frameOf(shipRoom(ship, [0], 0)!);
  const scale = focus ? base : f;
  const k = Math.min(cw / (scale.x1 - scale.x0), ch / (scale.y1 - scale.y0)) * 0.95;
  const span = (a: number, b: number, size: number, at: number | undefined) =>
    (b - a) * k <= size || at === undefined ? (a + b) / 2 : Math.min(b - size / 2 / k, Math.max(a + size / 2 / k, at));
  const x = span(f.x0, f.x1, cw, focus?.x);
  const y = span(f.y0, f.y1, ch, focus?.y);
  ctx.setTransform(k * dpr, 0, 0, k * dpr, (cw / 2 - x * k) * dpr, (ch / 2 - y * k) * dpr);
}

/** 이 층의 벽·바닥 (1층은 문, 2층이 있으면 계단: 1층은 올라가는 · 2층은 내려가는) */
function drawFloor(ctx: CanvasRenderingContext2D, r: Room, look: Look, floor: number, floors: number) {
  drawCabinFinishes(ctx, r, look, { door: floor === 0, stairs: floors > 1 ? (floor === 0 ? "up" : "down") : null });
}

/** 놓인 가구 그림 (발 높이 y 와 함께, 사람과 섞어 앞뒤를 맞출 수 있게) */
export function furnItems(ctx: CanvasRenderingContext2D, list: readonly Furn[], time: number): { y: number; draw: () => void }[] {
  return list.map((f) => {
    const d = { kind: footOf(f.kind), cx: f.cx, cy: f.cy };
    const foot = decoFoot(d);
    return { y: foot.y, draw: () => {
      if (f.kind === FURN_STASH) drawStash(ctx, foot.x, foot.y + 4, 0.68);
      else if (f.kind >= FURN_VIV) drawVivarium(ctx, f.kind - FURN_VIV, foot, f.fish, time);
      else drawTank(ctx, f.kind, foot, f.fish, time);
    } };
  });
}

/** 꾸미기 창 미리보기: 벽지·바닥을 입힌 빈 선실과 놓인 가구 (사람 없이), 한 층 전체 */
export function drawRoomView(ctx: CanvasRenderingContext2D, cw: number, ch: number, dpr: number, ship: number, look: Look, list: readonly Furn[], rooms: readonly number[], floor: number, time: number) {
  const r = shipRoom(ship, rooms, floor) ?? shipRoom(ship, [0], 0)!;
  fitRoom(ctx, cw, ch, ship, r, dpr);
  drawFloor(ctx, r, look, floor, rooms.length);
  furnItems(ctx, list.filter((f) => floorAt(ship, f.cy * ROOM_CELL) === floor), time).sort((a, b) => a.y - b.y).forEach((it) => it.draw());
}

export type CabinTarget =
  | { kind: "door" | "stairs" }
  | { kind: "stash" | "tank" | "viv"; cx: number; cy: number }
  | { kind: "lift"; cx: number; cy: number }
  | { kind: "place" | "placeNo"; cx: number; cy: number };

/**
 * 걷는 선실 (탄 중형·대형 배, 가구는 주인만 만진다): 섬 일부를 떼어 붙인 것처럼 공간만 따로.
 * 사람 쪽 (걷기 walkOn · 따라가기 crowd · 그리기 drawChar · 말풍선 drawTalk)은 섬과 같은 것을 쓰고, 여기는 선실 바닥·가구만.
 * 내 걸음은 같은 선실 사람에게만 간다 (cabin-at). 가구가 놓인 칸은 못 지나가고,
 * 놓기는 보는 쪽 한 칸 앞 (섬과 같은 cellAhead), 열기·치우기는 곁의 것 (furnNear: 어느 쪽에서든). 문은 아래 가운데
 */
export function createCabinRoom(save: Save, ship: () => number, guest: () => { furn: Furn[]; look: Look; rooms: number[] } | null) {
  const pos: Vec = { x: 0, y: 0 };
  let look: Vec = { x: 0, y: -1 };
  let editing = false;
  /** 가방에서 고른 놓을 가구 (-1 없음) */
  let placing = -1;

  /** 같은 선실의 다른 사람들이 보낸 자리 (부드럽게 따라가기·걸음은 섬과 같은 crowd.ts 가 한다) */
  const others = new Map<number, Vec>();

  /** 지금 있는 층 (0 · 1) */
  let floor = 0;
  /** 층마다 넓이 (남의 배면 주인의 것) */
  const rooms = (): number[] => guest()?.rooms ?? save.ships[ship()]?.rooms ?? [0];
  const room = (): Room => shipRoom(ship(), rooms(), floor) ?? shipRoom(ship(), rooms(), 0) ?? shipRoom(0, [0], 0)!;
  /** 남의 배면 주인의 가구 (구경만 한다) */
  const furn = (): Furn[] => guest()?.furn ?? save.ships[ship()]?.furn ?? [];
  /** 계단 앞 (계단 칸 바로 아래에 선 자리) */
  const stairSpot = (r: Room): Vec => ({ x: r.left + (stairRect(r).right - r.left) / 2, y: r.top + ROOM_CELL + BLOB_R });
  /** 섬 장식품 모양으로 (번호 = 가구 순서 + 1) */
  const decos = (): Deco[] => furn().map((f, i) => ({ id: i + 1, kind: footOf(f.kind), cx: f.cx, cy: f.cy }));
  /**
   * 곁의 가구 (위·아래·옆 어느 쪽에서든): 칸 가장자리까지 FURN_REACH 안인 것 중 보는 쪽에 가장 가까운 것.
   * 넓은 어항은 가운데까지 멀어서 섬 장식품처럼 가운데로 재면 옆·뒤에서 안 열린다
   */
  const furnNear = (): Furn | null => {
    const edge = (r: { x: number; y: number; w: number; h: number }, p: Vec) => Math.hypot(Math.max(r.x - p.x, 0, p.x - r.x - r.w), Math.max(r.y - p.y, 0, p.y - r.y - r.h));
    const aim = { x: pos.x + look.x * 24, y: pos.y + look.y * 24 };
    let best: Furn | null = null;
    let bestD = Infinity;
    for (const f of furn()) {
      const r = decoRect(footOf(f.kind), f.cx, f.cy);
      if (edge(r, pos) > FURN_REACH) continue;
      const d = edge(r, aim);
      if (d < bestD) {
        best = f;
        bestD = d;
      }
    }
    return best;
  };
  /** 1층 문 앞에 선다 */
  const toDoor = () => {
    floor = 0;
    pos.x = doorX();
    pos.y = room().bottom - BLOB_R;
  };
  const doorX = () => (room().left + room().right) / 2;
  const chosen = () => (placing >= 0 && (save.decos[FURN_DECO + placing] ?? 0) > 0 ? placing : -1);

  const ghost = () => {
    const f = chosen();
    if (f < 0) return null;
    const kind = footOf(f);
    const at = cellAhead(pos, look, kind);
    const d: Deco = { id: 0, kind, ...at };
    return { deco: d, ok: furnFits(ship(), rooms(), furn(), f, at.cx, at.cy) && !decoBlocks([d], pos) };
  };

  const target = (): CabinTarget | null => {
    const door = floor === 0 && pos.y >= room().bottom - BLOB_R - 4 && Math.abs(pos.x - doorX()) < 30;
    const stair = stairRect(room());
    const stairs = rooms().length > 1 && pos.x < stair.right + 6 && pos.y <= stair.bottom + BLOB_R + 6;
    if (stairs) return { kind: "stairs" };
    if (guest()) return door ? { kind: "door" } : null;
    const g = ghost();
    if (g) return { kind: g.ok ? "place" : "placeNo", cx: g.deco.cx, cy: g.deco.cy };
    const f = furnNear();
    if (editing && f) return { kind: "lift", cx: f.cx, cy: f.cy };
    if (door) return { kind: "door" };
    if (!editing && f) return { kind: f.kind === FURN_STASH ? "stash" : f.kind >= FURN_VIV ? "viv" : "tank", cx: f.cx, cy: f.cy };
    return null;
  };

  return {
    enter() {
      others.clear();
      toDoor();
      look = { x: 0, y: -1 };
      editing = false;
      placing = -1;
    },
    editing: () => editing,
    setEditing(on: boolean) {
      editing = on;
      placing = -1;
    },
    /** 가방에서 가구를 골라 놓기 시작 (보는 쪽 앞 칸에 미리 보인다) */
    place(f: number) {
      editing = true;
      placing = f;
    },
    /** 문 앞에 다시 선다 (손님: 들어간 뒤 주인의 방 넓이가 처음 왔을 때, 넓힌 방의 진짜 문 앞으로) */
    toDoor,
    /** 계단으로 다른 층의 계단 앞에 간다 (놓던 가구는 내려놓는다) */
    climb() {
      if (rooms().length < 2) return;
      floor = 1 - floor;
      placing = -1;
      Object.assign(pos, stairSpot(room()));
      look = { x: 0, y: 1 };
    },
    cancelPlace() {
      placing = -1;
    },
    placing: chosen,
    /** 지금 있는 층 (0 · 1) */
    floor: () => floor,
    /** 내 자리 (서버에 알릴 것) */
    pos: (): Vec => pos,
    /** 같은 선실 사람을 모두 비운다 (서버가 잠들었다 깨서 다시 알려 줄 때) */
    clearOthers() {
      others.clear();
    },
    /** 같은 선실 사람의 자리가 왔다 (null: 나감) */
    other(seat: number, p: Vec | null) {
      if (p) others.set(seat, { ...p });
      else others.delete(seat);
    },
    /**
     * 선실에서 보이는 사람들 (섬의 players 와 같은 꼴, 자리 번호마다): 같은 선실 사람만 선실 자리로.
     * crowd.update 에 섬 대신 넘긴다 (나는 crowd 가 mine 으로 따로 받는다)
     */
    view(players: readonly (Player | null)[]): (Player | null)[] {
      return players.map((p, seat) => {
        const at = others.get(seat);
        return p && at && floorAt(ship(), at.y) === floor ? { ...p, x: at.x, y: at.y, on: null, bob: null } : null;
      });
    },
    update(dt: number, dir: Vec) {
      // 선 자리가 방 밖이거나 가구에 막혔으면 1층 문 앞으로 (주인이 손님이 선 자리에 가구를 놓았을 때)
      if (rooms().length <= floor) floor = 0;
      const r = room();
      if (pos.x < r.left + 14 || pos.x > r.right - 14 || pos.y < r.top + 1 || pos.y > r.bottom - BLOB_R || decoBlocks(decos(), pos)) toDoor();
      const d = Math.hypot(dir.x, dir.y);
      if (d <= 0.2) return;
      look = { x: dir.x / d, y: dir.y / d };
      // 섬과 같은 걷기 (벽 따라 미끄러지기), 걸을 수 있는 곳만 선실 바닥 안 · 가구 없는 곳
      walkOn(pos, dir, WALK_SPEED, dt, (p) => p.x >= r.left + 14 && p.x <= r.right - 14 && p.y >= r.top + 1 && p.y <= r.bottom - BLOB_R && !decoBlocks(decos(), p));
    },
    target,
    /** 그리기 (장면 좌표를 화면에 맞춰 가운데에). chars: 선실에 보이는 사람들 (crowd 가 만든 것, 섬과 같은 그리기), bubbles: 머리 위 말, names: 곁에 온 사람 닉네임 */
    draw(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, time: number, chars: readonly Char[], stage: CharStage, bubbles: readonly Bubble[], names: readonly NameTag[]) {
      const look0 = guest()?.look ?? save.ships[ship()]?.look;
      if (!look0) return;
      const r = room();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#e9ded0";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      fitRoom(ctx, canvas.width, canvas.height, ship(), r, 1, pos);
      drawFloor(ctx, r, look0, floor, rooms().length);
      const g = ghost();
      const t = target();
      const mark = g ? { d: g.deco, color: g.ok ? "rgba(134,219,173,0.45)" : "rgba(255,107,138,0.4)" }
        : t?.kind === "lift" ? { d: { kind: footOf(furn().find((f) => f.cx === t.cx && f.cy === t.cy)?.kind ?? 0), cx: t.cx, cy: t.cy }, color: "rgba(255,179,92,0.35)" } : null;
      if (mark) {
        const m = decoRect(mark.d.kind, mark.d.cx, mark.d.cy);
        ctx.save();
        ctx.beginPath();
        ctx.rect(r.left, r.top, r.right - r.left, r.bottom - r.top);
        ctx.clip();
        ctx.fillStyle = mark.color;
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.roundRect(m.x + 1, m.y + 1, m.w - 2, m.h - 2, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // 발 높이가 낮은 것부터 (가구는 칸 아래쪽, 사람은 발)
      const items: { y: number; draw: () => void }[] = chars.map((c) => ({ y: c.pos.y + BLOB_R, draw: () => drawChar(ctx, c, stage) }));
      // 이 층에서 화면에 보이는 가구만 (넓힌 방은 가구가 많다)
      const m = ctx.getTransform();
      const view = { x0: -m.e / m.a - 180, x1: (canvas.width - m.e) / m.a + 180, y0: -m.f / m.d - 40, y1: (canvas.height - m.f) / m.d + 120 };
      const shown = furn().filter((f) => floorAt(ship(), f.cy * ROOM_CELL) === floor && f.cx * ROOM_CELL > view.x0 && f.cx * ROOM_CELL < view.x1 && f.cy * ROOM_CELL > view.y0 && f.cy * ROOM_CELL < view.y1);
      items.push(...furnItems(ctx, shown, time));
      items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());
      drawNames(ctx, chars, bubbles, names, stage.font);
      drawTalk(ctx, chars, bubbles, stage.font);
    },
  };
}
