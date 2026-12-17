import type { FishingSound } from "./townSound";
import type { Fx } from "@party/art";
import {
  BITE_WINDOW, CAST_TIME, hook, nibbleGap, pressRing, REEL_PAUSE, spinRing, startNibble, type Fishing, type Hooked,
} from "./fishing";
import type { ActKind } from "./hud";
import { bagFull, type Save } from "./economy";
import { t } from "./texts";
import type { Vec } from "./types";

/** 내 낚시 (내 화면에서만): 던지기 → 기다림 → 툭툭 → 쑥 → (원) → 낚음/놓침 */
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
  let cast: { from: Vec; t: number } | null = null;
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
     * 지금 행동 버튼 모양. spot: 가게·게임장·옷가게·배 가게 앞 · 창고 곁 · 탈 배 곁, find: 발밑에 주울 것, bug: 둘레에 잡을 곤충, mate: 곁에 파티 요청할 사람
     */
    act(aim: Vec | null, spot: "shop" | "hall" | "costume" | "boatshop" | "petshop" | "collector" | "stash" | "board" | null, find: boolean, bug: boolean, pat: boolean, mate: boolean): ActKind {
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
    /** 낚시 행동 (던지기 · 걷기 · 챔질 · 원 멈추기). 처리했으면 true */
    press(pos: Vec, aim: Vec | null): boolean {
      if (f.k === "idle") {
        if (!aim || bagFull(o.save)) return false;
        o.sound("cast");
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
        o.sound("hook");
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
    /** 내 찌를 물었다 (미끼는 낚으면 서버가 하나 쓴다) */
    bite(fish: Hooked, immediate = false): void {
      if (f.k !== "wait") return o.lost(fish.key); // 그새 걷었음
      taps = 0;
      if (immediate) o.sound("bite");
      f = immediate ? { k: "bite", fish, t: BITE_WINDOW } : startNibble(fish);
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
      f = { k: "idle" };
    },
    /** 다른 사람에게 보낼 찌 (날아가는 중에도 도착 자리) */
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
    busy: () => f.k !== "idle",
    /** 찌가 물에서 기다리는 중 (물고기가 알아챌 수 있음) */
    waiting: () => f.k === "wait" && !cast,
  };
}
export type Fisher = ReturnType<typeof createFisher>;
