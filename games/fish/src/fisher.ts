import type { FishingSound } from "./townSound";
import type { Fx } from "@party/art";
import {
  BITE_WINDOW, CAST_ARC, CAST_TIME, castPower, castThrow, hook, nibbleGap, pressRing, REEL_PAUSE, spinRing, startNibble, type Fishing, type Hooked,
} from "./fishing";
import type { ActKind } from "./hud";
import { bagFull, type Save } from "./economy";
import { t } from "./texts";
import type { Vec } from "./types";

/** 내 낚시 (내 화면에서만): 던지기 (톡: 가장 멀리 · 꾹: 게이지만큼) → 기다림 → 툭툭 → 쑥 → (원) → 낚음/놓침 */
export function createFisher(o: {
  save: Save;
  fx: Fx;
  sound(key: FishingSound): void;
  /** 서버에 알리기: 낚았다 (가방에 넣는 건 서버가 확인하고) · 놓쳤다 */
  caught(key: string): void;
  lost(key: string): void;
  /** 내 머리 위 글자 */
  say(text: string, color: string): void;
}) {
  let f: Fishing = { k: "idle" };
  let bob: Vec | null = null;
  /** 날아가는 찌: 출발 자리, 지난 시간, 솟는 높이 */
  let cast: { from: Vec; t: number; arc: number } | null = null;
  /** 던지기 버튼을 누르고 있는 시간 (초). 안 누르고 있으면 null */
  let held: number | null = null;
  let flash: { kind: string; t: number } | null = null;
  let dip = 0;
  let taps = 0;

  const done = (time: number) => {
    bob = null;
    cast = null;
    f = { k: "done", t: time };
  };
  const success = (fish: Hooked) => {
    o.caught(fish.key);
    o.fx.burst(bob?.x ?? 0, bob?.y ?? 0, ["#ffffff", "#bfe6ff"], 14);
    done(REEL_PAUSE);
  };
  const fled = (fish: Hooked, text: string) => {
    o.say(text, "#ffd1e3");
    o.lost(fish.key);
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
    /**
     * 지금 행동 버튼 모양. spot: 가게·게임장·옷가게·배 가게 앞 · 창고·슬롯 곁 · 블랙잭 탁자 앞 · 탈 배 곁, find: 발밑에 주울 것, bug: 둘레에 잡을 곤충, mate: 곁에 파티 요청할 사람
     */
    act(aim: Vec | null, spot: "shop" | "hall" | "costume" | "boatshop" | "digshop" | "petshop" | "collector" | "stash" | "slot" | "bj" | "slotSee" | "bjSee" | "board" | null, find: boolean, bug: boolean, pat: boolean, mate: boolean): ActKind {
      if (held !== null && aim) return "cast";
      if (f.k === "wait" || f.k === "nibble") return "reel";
      if (f.k === "bite") return "hook";
      if (f.k === "ring") return "stop";
      if (f.k === "done" || cast) return "busy";
      if (spot) return spot;
      const full = bagFull(o.save);
      if (find && !full) return "pick";
      if (bug && !full) return "net";
      if (pat) return "pat";
      if (mate) return "party";
      if (full) return "full";
      return aim ? "cast" : "none";
    },
    /** 낚시 행동 (던지기 버튼 누름 · 걷기 · 챔질 · 원 멈추기). 처리했으면 true */
    press(pos: Vec, aim: Vec | null): boolean {
      if (f.k === "idle") {
        if (!aim || bagFull(o.save)) return false;
        held = 0;
        return true;
      }
      if (f.k === "wait") {
        bob = null;
        f = { k: "idle" };
      } else if (f.k === "nibble") fled(f.fish, t().early);
      else if (f.k === "bite") {
        o.sound("hook");
        const r = hook(f.fish, o.save.rod);
        if (r === "caught") success(f.fish);
        else f = r;
      } else if (f.k === "ring") ringPress(false);
      else return false;
      return true;
    },
    /**
     * 던지기 버튼을 뗌: 누른 시간만큼 던진다 (톡이면 가장 멀리).
     * reach: 가장 멀리 던지는 거리, aimAt: 그 거리면 찌가 떨어질 곳 (던질 수 없게 됐으면 null)
     */
    release(pos: Vec, reach: number, aimAt: (d: number) => Vec | null): void {
      if (held === null) return;
      const to = aimAt(castThrow(held, reach));
      held = null;
      if (!to || f.k !== "idle" || bagFull(o.save)) return;
      o.sound("cast");
      bob = { ...to };
      const far = Math.min(1, Math.hypot(to.x - pos.x, to.y - pos.y) / reach);
      cast = { from: { x: pos.x + 10, y: pos.y - 22 }, t: 0, arc: CAST_ARC * (0.35 + 0.65 * far) };
      f = { k: "wait" };
    },
    /** 꾹 누르는 중이면 게이지 (0~1), 아니면 null */
    gauge: () => (held === null ? null : castPower(held)),
    /** 꾹 누르는 중이면 지금 떼었을 때 던질 거리 */
    aiming: (reach: number) => (held !== null && castPower(held) !== null ? castThrow(held, reach) : null),
    /** 던지려고 낚싯대를 든 중 (누르고 있음) */
    holding: () => held !== null,
    /** 화면 톡: 챔질·원 때만 */
    tap(pos: Vec): void {
      if (f.k === "bite" || f.k === "ring") this.press(pos, null);
    },
    /** 내 찌를 물었다 (미끼는 낚으면 서버가 하나 쓴다) */
    bite(fish: Hooked, immediate = false): void {
      if (f.k !== "wait") return o.lost(fish.key); // 그새 걷었음
      taps = 0;
      if (immediate) o.sound("bite");
      f = immediate ? { k: "bite", fish, t: BITE_WINDOW } : startNibble(fish);
    },
    /** 움직이면 찌를 걷는다 (툭툭 중이면 도망). 원·챔질·들고 있을 때는 못 움직임 */
    canWalk(moving: boolean): boolean {
      if (f.k === "idle") {
        if (moving) held = null; // 누르다가 움직이면 안 던진다
        return true;
      }
      if (!moving) return false;
      if (f.k === "wait") {
        bob = null;
        f = { k: "idle" };
      } else if (f.k === "nibble") fled(f.fish, t().fled);
      return false;
    },
    update(dt: number): void {
      if (held !== null) held += dt;
      if (cast && (cast.t += dt) >= CAST_TIME) {
        if (bob) o.sound("splash");
        if (bob) o.fx.burst(bob.x, bob.y, ["#ffffff", "#bfe6ff"], 8);
        cast = null;
      }
      if (f.k === "nibble") {
        f.t -= dt;
        if (f.t <= 0) {
          if (f.left > 0) {
            f.left--;
            f.t = nibbleGap();
            o.sound(taps++ ? "tap2" : "tap");
            dip = 0.25;
          } else {
            o.sound("bite");
            f = { k: "bite", fish: f.fish, t: BITE_WINDOW };
          }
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
    },
    /** 다 그만 (판이 바뀌거나 끝낼 때) */
    reset(): void {
      if (f.k === "nibble" || f.k === "bite" || f.k === "ring") o.lost(f.fish.key);
      bob = null;
      cast = null;
      held = null;
      f = { k: "idle" };
    },
    /** 다른 사람에게 보낼 찌 (날아가는 중에도 도착 자리) */
    bob: () => bob,
    /** 그릴 것들 */
    shownBob(): Vec | null {
      if (!bob || !cast) return bob;
      const k = Math.min(1, cast.t / CAST_TIME);
      return { x: cast.from.x + (bob.x - cast.from.x) * k, y: cast.from.y + (bob.y - cast.from.y) * k - Math.sin(k * Math.PI) * cast.arc };
    },
    dip: () => (f.k === "bite" || f.k === "ring" ? 1 : dip > 0 ? 0.5 : 0),
    alert: () => f.k === "bite",
    ring: () => (f.k === "ring" ? { ring: f.ring, left: f.left, flash } : null),
    busy: () => f.k !== "idle",
    /** 찌가 물에서 기다리는 중 (물고기가 알아챌 수 있음) */
    waiting: () => f.k === "wait" && !cast,
  };
}
export type Fisher = ReturnType<typeof createFisher>;
