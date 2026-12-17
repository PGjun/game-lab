import { BLOB_R } from "@party/art/size";
import { drawTank } from "./aquariumart";
import { drawCabinFinishes } from "./cabinfinish";
import { cellAhead, decoBlocks, decoFoot, decoNear, decoRect, FURN_DECO, TENT_DECO, type Deco } from "./decos";
import { drawStash } from "./stashart";
import type { Save } from "./economy";
import { drawChar, type Char, type CharStage } from "./chardraw";
import { FURN_STASH, furnFits, SHIP_ROOM, type Furn, type Look } from "./ships";
import { walkOn } from "./slide";
import { drawNames, drawTalk, type Bubble, type NameTag } from "./sprites";
import { WALK_SPEED, type Player, type Vec } from "./types";

/** 가구 모양의 칸 영역을 섬 장식품 종류로 (섬과 같은 걷기·놓기·치우기 규칙을 쓴다): 어항 3×2 = 텐트 · 창고 1×1 = 꽃 화분 */
const footOf = (kind: number) => (kind === FURN_STASH ? 0 : TENT_DECO);

/** 선실 장면 좌표를 (cw × ch) 화면에 꽉 차게 건다 (바깥 틀까지 보이게) */
export function fitRoom(ctx: CanvasRenderingContext2D, cw: number, ch: number, ship: number, dpr = 1) {
  const r = SHIP_ROOM[ship];
  const bw = r.right - r.left + 20;
  const bh = r.bottom - r.top + 82;
  const k = Math.min(cw / bw, ch / bh) * 0.95;
  ctx.setTransform(k * dpr, 0, 0, k * dpr, (cw / 2 - ((r.left + r.right) / 2) * k) * dpr, (ch / 2 - ((r.top - 53 + r.bottom + 22) / 2) * k) * dpr);
}

/** 놓인 가구 그림 (발 높이 y 와 함께, 사람과 섞어 앞뒤를 맞출 수 있게) */
export function furnItems(ctx: CanvasRenderingContext2D, list: readonly Furn[], time: number): { y: number; draw: () => void }[] {
  return list.map((f) => {
    const d = { kind: footOf(f.kind), cx: f.cx, cy: f.cy };
    const foot = decoFoot(d);
    return { y: foot.y, draw: () => {
      if (f.kind === FURN_STASH) drawStash(ctx, foot.x, foot.y + 4, 0.68);
      else drawTank(ctx, f.kind, foot, decoRect(d.kind, d.cx, d.cy).w, f.fish, time);
    } };
  });
}

/** 꾸미기 창 미리보기: 벽지·바닥을 입힌 빈 선실과 놓인 가구 (사람 없이) */
export function drawRoomView(ctx: CanvasRenderingContext2D, cw: number, ch: number, dpr: number, ship: number, look: Look, list: readonly Furn[], time: number) {
  fitRoom(ctx, cw, ch, ship, dpr);
  drawCabinFinishes(ctx, SHIP_ROOM[ship], look);
  furnItems(ctx, list, time).sort((a, b) => a.y - b.y).forEach((it) => it.draw());
}

export type CabinTarget =
  | { kind: "door" }
  | { kind: "stash" | "tank"; cx: number; cy: number }
  | { kind: "lift"; cx: number; cy: number }
  | { kind: "place" | "placeNo"; cx: number; cy: number };

/**
 * 걷는 선실 (탄 중형·대형 배, 가구는 주인만 만진다): 섬 일부를 떼어 붙인 것처럼 공간만 따로.
 * 사람 쪽 (걷기 walkOn · 따라가기 crowd · 그리기 drawChar · 말풍선 drawTalk)은 섬과 같은 것을 쓰고, 여기는 선실 바닥·가구만.
 * 내 걸음은 같은 선실 사람에게만 간다 (cabin-at). 가구가 놓인 칸은 못 지나가고,
 * 놓기는 보는 쪽 한 칸 앞 (섬과 같은 cellAhead), 치우기는 곁의 것 (decoNear). 문은 아래 가운데
 */
export function createCabinRoom(save: Save, ship: () => number, guest: () => { furn: Furn[]; look: Look } | null) {
  const pos: Vec = { x: 0, y: 0 };
  let look: Vec = { x: 0, y: -1 };
  let editing = false;
  /** 가방에서 고른 놓을 가구 (-1 없음) */
  let placing = -1;

  /** 같은 선실의 다른 사람들이 보낸 자리 (부드럽게 따라가기·걸음은 섬과 같은 crowd.ts 가 한다) */
  const others = new Map<number, Vec>();

  const room = () => SHIP_ROOM[ship()] ?? SHIP_ROOM[0];
  /** 남의 배면 주인의 가구 (구경만 한다) */
  const furn = (): Furn[] => guest()?.furn ?? save.ships[ship()]?.furn ?? [];
  /** 섬 장식품 모양으로 (번호 = 가구 순서 + 1) */
  const decos = (): Deco[] => furn().map((f, i) => ({ id: i + 1, kind: footOf(f.kind), cx: f.cx, cy: f.cy }));
  const doorX = () => (room().left + room().right) / 2;
  const chosen = () => (placing >= 0 && (save.decos[FURN_DECO + placing] ?? 0) > 0 ? placing : -1);

  const ghost = () => {
    const f = chosen();
    if (f < 0) return null;
    const kind = footOf(f);
    const at = cellAhead(pos, look, kind);
    const d: Deco = { id: 0, kind, ...at };
    return { deco: d, ok: furnFits(ship(), furn(), f, at.cx, at.cy) && !decoBlocks([d], pos) };
  };

  const target = (): CabinTarget | null => {
    const door = pos.y >= room().bottom - BLOB_R - 4 && Math.abs(pos.x - doorX()) < 30;
    if (guest()) return door ? { kind: "door" } : null;
    const g = ghost();
    if (g) return { kind: g.ok ? "place" : "placeNo", cx: g.deco.cx, cy: g.deco.cy };
    const near = decoNear(decos(), pos, look);
    const f = near && furn()[near.id - 1];
    if (editing && f) return { kind: "lift", cx: f.cx, cy: f.cy };
    if (door) return { kind: "door" };
    if (!editing && f) return { kind: f.kind === FURN_STASH ? "stash" : "tank", cx: f.cx, cy: f.cy };
    return null;
  };

  return {
    enter() {
      others.clear();
      pos.x = doorX();
      pos.y = room().bottom - BLOB_R;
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
    cancelPlace() {
      placing = -1;
    },
    placing: chosen,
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
        return p && at ? { ...p, x: at.x, y: at.y, on: null, bob: null } : null;
      });
    },
    update(dt: number, dir: Vec) {
      const d = Math.hypot(dir.x, dir.y);
      if (d <= 0.2) return;
      look = { x: dir.x / d, y: dir.y / d };
      // 섬과 같은 걷기 (벽 따라 미끄러지기), 걸을 수 있는 곳만 선실 바닥 안 · 가구 없는 곳
      const r = room();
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
      fitRoom(ctx, canvas.width, canvas.height, ship());
      drawCabinFinishes(ctx, r, look0);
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
      items.push(...furnItems(ctx, furn(), time));
      items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());
      drawNames(ctx, chars, bubbles, names, stage.font);
      drawTalk(ctx, chars, bubbles, stage.font);
    },
  };
}
