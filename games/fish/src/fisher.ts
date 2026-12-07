import type { Fx } from "@party/art";
import { catchCard } from "./cards";
import { record } from "./dex";
import {
  BITE_WINDOW, hook, nibbleGap, pressRing, spinRing, startNibble, type Fishing, type Hooked,
} from "./fishing";
import type { ActKind } from "./hud";
import type { Held } from "./render";
import { writeSave, type Save } from "./save";
import { t } from "./texts";
import type { Vec } from "./types";

const CAST_TIME = 0.35;
const HOLD_TIME = 2;

/** 내 낚시 (내 화면에서만): 던지기 → 기다림 → 툭툭 → 쑥 → (원) → 낚음/놓침 */
export function createFisher(o: {
  save: Save;
  fx: Fx;
  toasts: HTMLElement;
  /** 방장에게 알리기 */
  caught(id: number): void;
  lost(id: number): void;
  /** 내 머리 위 글자 */
  say(text: string, color: string): void;
}) {
  let f: Fishing = { k: "idle" };
  let bob: Vec | null = null;
  let cast: { from: Vec; t: number } | null = null;
  let held: Held | null = null;
  let flash: { kind: string; t: number } | null = null;
  let dip = 0;

  const done = (time: number) => {
    bob = null;
    cast = null;
    f = { k: "done", t: time };
  };
  const success = (fish: Hooked) => {
    const c = { sp: fish.sp, size: fish.size };
    o.save.bag.push(c);
    writeSave(o.save);
    const { isNew, isBest } = record(fish.sp, fish.size);
    catchCard(o.toasts, c, isNew, isBest);
    o.caught(fish.id);
    held = { ...c, from: bob ?? { x: 0, y: 0 }, k: 0, t: HOLD_TIME };
    o.fx.burst(bob?.x ?? 0, bob?.y ?? 0, ["#ffffff", "#bfe6ff"], 14);
    done(HOLD_TIME * 0.6);
  };
  const fled = (fish: Hooked, text: string) => {
    o.say(text, "#ffd1e3");
    o.lost(fish.id);
    if (bob) o.fx.burst(bob.x, bob.y, ["#ffffff", "#bfe6ff"], 8);
    done(0.6);
  };
  const ringPress = (miss: boolean) => {
    if (f.k !== "ring") return;
    const { next, hit } = pressRing(f, miss);
    flash = { kind: hit, t: 0.4 };
    if (hit === "great") o.say(t().perfect, "#f2b53a");
    if (next === "caught") success(f.fish);
    else if (next === "lost") fled(f.fish, t().fled);
    else {
      if (hit === "miss") o.say(t().near, "#ffd1e3");
      f = next;
    }
  };

  return {
    /** 지금 행동 버튼 모양 */
    act(aim: Vec | null, shop: boolean): ActKind {
      if (f.k === "wait" || f.k === "nibble") return "reel";
      if (f.k === "bite") return "hook";
      if (f.k === "ring") return "stop";
      if (f.k === "done" || cast) return "busy";
      if (shop) return "shop";
      if (o.save.bag.length >= o.save.bagMax) return "full";
      return aim ? "cast" : "none";
    },
    /** 낚시 행동 (던지기 · 걷기 · 챔질 · 원 멈추기). 처리했으면 true */
    press(pos: Vec, aim: Vec | null): boolean {
      if (f.k === "idle") {
        if (!aim || o.save.bag.length >= o.save.bagMax) return false;
        bob = { ...aim };
        cast = { from: { x: pos.x + 10, y: pos.y - 22 }, t: 0 };
        f = { k: "wait" };
        return true;
      }
      if (f.k === "wait") {
        bob = null;
        f = { k: "idle" };
      } else if (f.k === "nibble") fled(f.fish, t().early);
      else if (f.k === "bite") {
        const r = hook(f.fish, o.save.rod);
        if (r === "caught") success(f.fish);
        else f = r;
      } else if (f.k === "ring") ringPress(false);
      else return false;
      return true;
    },
    /** 화면 톡: 챔질·원 때만 */
    tap(pos: Vec): void {
      if (f.k === "bite" || f.k === "ring") this.press(pos, null);
    },
    /** 방장이 알려 줌: 내 찌를 물었다 */
    bite(fish: Hooked): void {
      if (f.k !== "wait") return o.lost(fish.id); // 그새 걷었음
      f = startNibble(fish);
      if (o.save.bait > 0) {
        o.save.bait--;
        writeSave(o.save);
      }
    },
    /** 움직이면 찌를 걷는다 (툭툭 중이면 도망). 원·챔질·들고 있을 때는 못 움직임 */
    canWalk(moving: boolean): boolean {
      if (f.k === "idle") return true;
      if (!moving) return false;
      if (f.k === "wait") {
        bob = null;
        f = { k: "idle" };
      } else if (f.k === "nibble") fled(f.fish, t().fled);
      return false;
    },
    update(dt: number): void {
      if (cast && (cast.t += dt) >= CAST_TIME) {
        if (bob) o.fx.burst(bob.x, bob.y, ["#ffffff", "#bfe6ff"], 8);
        cast = null;
      }
      if (f.k === "nibble") {
        f.t -= dt;
        if (f.t <= 0) {
          if (f.left > 0) {
            f.left--;
            f.t = nibbleGap();
            dip = 0.25;
          } else f = { k: "bite", fish: f.fish, t: BITE_WINDOW };
        }
      } else if (f.k === "bite") {
        if ((f.t -= dt) <= 0) fled(f.fish, t().fled);
      } else if (f.k === "ring") {
        if (spinRing(f.ring, dt)) ringPress(true); // 두 바퀴 동안 안 누르면 빗나감
      } else if (f.k === "done") {
        if ((f.t -= dt) <= 0) f = { k: "idle" };
      }
      dip = Math.max(0, dip - dt);
      if (flash) flash.t -= dt;
      if (held) {
        held.k += dt / 0.45;
        if ((held.t -= dt) <= 0) held = null;
      }
    },
    /** 다 그만 (판이 바뀌거나 끝낼 때) */
    reset(): void {
      if (f.k === "nibble" || f.k === "bite" || f.k === "ring") o.lost(f.fish.id);
      bob = null;
      cast = null;
      f = { k: "idle" };
    },
    /** 방장에게 보낼 찌 (날아가는 중에도 도착 자리) */
    bob: () => bob,
    /** 그릴 것들 */
    shownBob(): Vec | null {
      if (!bob || !cast) return bob;
      const k = Math.min(1, cast.t / CAST_TIME);
      return { x: cast.from.x + (bob.x - cast.from.x) * k, y: cast.from.y + (bob.y - cast.from.y) * k - Math.sin(k * Math.PI) * 50 };
    },
    dip: () => (f.k === "bite" || f.k === "ring" ? 1 : dip > 0 ? 0.5 : 0),
    alert: () => f.k === "bite",
    ring: () => (f.k === "ring" ? { ring: f.ring, left: f.left, flash } : null),
    held: () => held,
    busy: () => f.k !== "idle",
  };
}
export type Fisher = ReturnType<typeof createFisher>;
