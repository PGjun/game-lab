import { H, type P } from "./map";
import { far, humming } from "./listener";
import { DARK } from "./power";
import { FLOOD_FROM, surface } from "./sea";
import type { Ev, Player, Sim } from "./sim";
import type { createSound } from "./sound";

/** 콧노래가 닿는 거리 */
const HUM = 4000;
/** 일어난 일을 내 귀에 들리는 소리로 바꾼다: 거리·좌우·사이에 낀 바닥. later 는 나갈 때 거두는 타이머 */
export function createEars(sound: ReturnType<typeof createSound>, later: (fn: () => void, ms: number) => void) {
  let lamp = 0,
    /** 암전 동안 한 번 웃음소리 */ laughed = false;
  /** 같은 층은 또렷하게. 위·아래층은 바닥에 막혀 작고 먹먹하다: 계단을 오르내리는 동안 조금씩 트인다 */
  const at = (me: P, e: P, reach = 700) => {
    const dx = e.x - me.x,
      dy = Math.abs(e.y - me.y),
      wall = dy < 90 ? 0 : dy < H ? (dy - 90) / (H - 90) : dy / H,
      thin = Math.min(1, wall);
    return { vol: Math.max(0, 1 - (Math.abs(dx) + wall * 105) / reach) ** (1.35 + thin * 0.35) * 0.55 ** wall, pan: (dx / 460) * (1 - thin * 0.35), wall };
  };
  const mineAt = { vol: 1, pan: 0 };

  function hear(e: Ev, me: Player): void {
    const a = at(me, e),
      mine = e.who === me.id,
      /** 사람이 내는 소리: 내 것은 귀 옆에서 */ m = mine ? mineAt : { ...a, vol: a.vol * 0.55 },
      wide = (reach: number) => at(me, e, reach),
      /** 붙잡힌 순간: 나면 play, 남이면 비명이 멀리서도 들린다 */ got = (play: () => void) =>
        mine ? play() : sound.scream({ ...a, vol: Math.max(0.35, a.vol) });
    switch (e.e) {
      case "step":
        return sound.step(m, e.k === 1);
      case "jump":
        return sound.step(m, true);
      case "land":
        return sound.land(m, e.k);
      case "splash":
        return sound.splash(m);
      case "slip":
        return sound.slip(m);
      case "thud":
        return sound.thud(m);
      case "hide":
        return sound.tuck(m, e.k > 0);
      case "wiggle":
        return sound.wiggle(m);
      case "wind":
        return sound.wind(m);
      case "bump":
        return sound.hit(e.item!.k.mat, e.k, a);
      case "break":
        return sound.shatter(a);
      case "drag":
        return sound.drag(e.k, e.item!.k.mat, a);
      case "chime":
        return sound.chime(a);
      case "grab":
        return mine ? sound.grab() : undefined;
      case "drop":
        return sound.drop(a, e.k);
      case "toss":
        return sound.toss(a);
      case "load":
        return sound.load(e.k);
      case "creak":
        return sound.creak();
      case "wave":
        return sound.wave();
      case "thunder":
        return sound.thunder();
      case "lever":
        return sound.lever(a);
      case "press":
        return sound.press(a);
      case "plank":
        return e.k ? later(() => sound.hit("wood", 260, a), 300) : sound.hit("wood", 110, a);
      case "lift":
        return sound.rattle(wide(900));
      case "liftstop":
        return sound.stop(wide(900));
      case "bell":
        return sound.bell();
      case "peg":
        return sound.peg(wide(640), e.k > 1);
      case "hush":
        return sound.hush(wide(1000));
      case "rush":
        return sound.rush(wide(1300));
      case "caught":
        return got(() => sound.caught());
      case "hug":
        return got(() => sound.hug());
      case "bow":
        return got(() => sound.greet());
      case "eel":
        return got(() => sound.bite());
      case "gasp":
        return mine ? sound.gasp() : undefined;
      case "wake":
        return mine ? sound.wake() : undefined;
      case "curse":
        return mine ? sound.curse() : undefined;
      case "stun":
        return sound.stun(a);
      case "sob":
        return sound.sob(wide(520));
      case "coo":
        return sound.coo(wide(480));
      case "slap":
        return sound.slap(wide(420), e.k > 0);
      case "wail":
        return sound.wail(wide(1200));
      case "snatch":
        return sound.snatch(a);
      case "doll":
        return sound.doll(mine ? mineAt : wide(1100));
      case "squeak":
        return sound.squeak(mine ? mineAt : wide(1000));
      case "click":
        return sound.click(wide(460));
      case "knock":
        return sound.knock(wide(520));
      case "pry":
        return sound.pry(wide(700), e.k > 0);
      case "squawk":
        return sound.squawk(wide(900));
      case "tick":
        return sound.tick(wide(420));
      case "flap":
        return sound.flap(wide(640), e.k > 0);
      case "flicker":
        return sound.flicker();
      case "power":
        return e.k ? sound.light() : sound.dark();
      case "loom":
        return Math.abs(e.x - me.x) < 220 && Math.abs(e.y - me.y) < 90 ? sound.loom() : undefined;
      case "snap":
        return sound.snap(a);
      case "pinch":
        return sound.snap({ ...a, vol: a.vol * 0.4 });
      case "scuttle":
        return sound.scuttle(wide(420));
      case "flip":
        return sound.flip(a);
      case "ripple":
        return sound.ripple(mine ? { vol: 1, pan: a.pan } : a, e.k > 0);
      case "zap":
        return sound.zap(a);
      case "pop":
        return sound.pop(a);
      case "squash":
        return sound.squash(a);
    }
  }
  /** 매 프레임: 콧노래 · 심장 · 숨 · 바다와 물 · 가끔 나는 무서운 소리 */
  function frame(s: Sim, me: Player, now: number): void {
    if (laughed && s.power.left <= 0) laughed = false;
    else if (!laughed && s.power.left > 0 && s.power.left < DARK * 0.55) {
      laughed = true;
      sound.laugh(Math.random() < 0.5 ? -1 : 1);
    }
    const f = s.foe,
      d = far(f, me),
      hush = (f.mode === "hush" || f.mode === "notice") && d < 950,
      near = f.mode === "stand" ? 0 : Math.max(0, 1 - d / 430);
    // 승강기에서도 층마다 커졌다 작아졌다 하게 멀리까지
    sound.hum(at(me, f, HUM), humming(f), now);
    sound.heart(hush ? Math.max(0.35, near) : near > 0.2 ? near : 0, now);
    sound.breath(me.still > 0.3 && near > 0.25 ? near : 0, now);
    if (lamp > 1 && me.dark <= 1) sound.lamp();
    lamp = me.dark;
    sound.air(
      {
        sea: 0.13 + Math.abs(s.sea.tilt) * 0.5,
        water: s.t > FLOOD_FROM ? 0.07 * Math.max(0, 1 - Math.abs(surface(s.sea, me.x) - me.y) / 420) : 0,
        rain: me.y < 30 ? 0.07 : 0.008,
        dread: hush ? 0 : near * 0.75 + (f.mode === "rush" ? 0.3 : 0.08),
        hush,
        under: me.under,
      },
      now,
    );
    const calm = me.y > 30 && !me.under && near < 0.3 && f.mode !== "hush" && f.mode !== "notice" && f.mode !== "rush" && me.taken <= 0 && !s.over;
    sound.eerie(calm && !s.sea.warned && s.sea.wave <= 0, now);
  }
  return { hear, frame };
}
