import type { Hooks, Me } from "./coop-game";
import { type Pose, type Shared, WAKE_AFTER } from "./coop-run";
import { dist, type House, type P, type RoomId } from "./house";
import { TV } from "./solo-story";

/**
 * 무섭게 쌓아 가는 일들. 저마다 제 화면에서만 일어난다: 친구에게 "저기 누구 있어" 해도 친구한테는 안 보인다.
 * 위험하게 하는 일은 없다 (위험은 coop-ghost.ts 만).
 */
/** 인형이 앉는 자리: 아이 침대 · 복도 · 텔레비전 앞 · 현관문 곁(서 있다) */
const DOLL: readonly (P & { sit: boolean; room: RoomId })[] = [
  { x: 56, y: 186, sit: true, room: "child" }, { x: 286, y: 388, sit: true, room: "corr" },
  { x: 212, y: 574, sit: true, room: "living" }, { x: 356, y: 148, sit: false, room: "hall" },
];
/** 전등이 있는 x (solo-art.ts 의 BULBS 순서) · 꺼지는 순서 */
const BULB_X = [180, 430, 690, 416];
const OUT_ORDER = [2, 1, 0, 3];
const OUT_GAP = 0.6;
const LIT = [0.5, 0.42, 0.5, 0.46];

/** 이야기가 보는 판 (coop-game.ts 의 game) */
type World = { readonly me: Me; readonly house: House; readonly friends: ReadonlyMap<number, Pose>; s: Shared; clock: number; far: number; power: boolean };

export type CoopStory = ReturnType<typeof createCoopStory>;
export function createCoopStory(game: World, hooks: Hooks) {
  const { sound } = hooks;
  const { me, house } = game;
  const later: { at: number; run: () => void }[] = [];
  const after = (sec: number, run: () => void) => later.push({ at: game.clock + sec, run });
  const rooms = new Set<RoomId>();
  let prev: RoomId | null = null;
  let opened = false, dark = false;
  let faceT = 0, seenShade = 0, nextShade = 0;
  let dollWant = 0;
  const panOf = (p: P) => Math.max(-0.9, Math.min(0.9, (p.x - me.x) / 330));

  const s = {
    doll: { ...DOLL[0] },
    /** 이불 속 모양 */
    lump: true,
    /** 전등마다 켜진 정도 · 텔레비전 */
    bulbs: [0, 0, 0, 0],
    tv: false,
    /** 불빛 끝에 잠깐 선 것: 귀신, 또는 거기 있을 리 없는 친구(who) */
    shade: null as (P & { t: number; len: number; who: number }) | null,

    /** 현관 열쇠를 집었다: 불이 하나씩 꺼진다 */
    tookKey(): void {
      dark = true;
      dollWant = 3;
      s.bulbs = [...LIT];
      OUT_ORDER.forEach((i, n) => after(0.9 + n * OUT_GAP, () => { s.bulbs[i] = 0; sound.lampOut(panOf({ x: BULB_X[i], y: 0 })); }));
      after(0.9 + 4 * OUT_GAP, () => { s.tv = false; sound.lampOut(panOf(TV)); });
      after(1.2 + 4 * OUT_GAP, () => { hooks.say("found", true); sound.whisper(0, 0.16); });
      after(2.2 + 4 * OUT_GAP, () => sound.sting());
    },

    update(dt: number, room: RoomId): void {
      for (let i = later.length - 1; i >= 0; i--) if (game.clock >= later[i].at) later.splice(i, 1)[0].run();
      rooms.add(room);
      if (room !== prev) {
        if (prev === "bed") s.lump = false;
        prev = room;
      }
      if (!opened && game.s.open >= 0) {
        opened = true;
        nextShade = game.clock + 6;
        after(WAKE_AFTER - 3, () => { hooks.say("hidden", true); sound.whisper(0.6, 0.13); });
      }
      if (!dark) {
        if (game.s.tv) { s.tv = true; dollWant = Math.max(dollWant, 2); }
        s.bulbs = s.bulbs.map((v, i) => v + ((game.power ? LIT[i] : 0) - v) * (1 - Math.exp(-dt * (game.power ? 1.6 : 5))));
      }
      if (rooms.size >= 4 && dollWant < 1) dollWant = 1;
      moveDoll();
      if (s.shade) { if ((s.shade.t += dt) > s.shade.len) s.shade = null; } else if (opened && !dark) shade(dt, room);
    },
  };
  // 갇혀 있는 동안: 문밖에 무언가 지나간다
  after(16, () => { if (!opened) sound.slam(-0.5); });
  after(31, () => { if (!opened) { sound.locked(); after(0.5, () => sound.locked()); after(1.6, () => sound.whisper(-0.4, 0.12)); } });
  after(58, () => { if (!opened) { sound.sting(); after(1.2, () => sound.slam(0.2)); } });

  /** 인형: 옛 자리도 새 자리도 안 보일 때만 옮긴다 */
  function moveDoll(): void {
    const to = DOLL[dollWant];
    if (s.doll.x === to.x) return;
    const hides = (p: P) => dist(me, p) > 60 && (dist(me, p) > 420 || !house.sees(me, p));
    if (!hides(s.doll) || !hides(to)) return;
    s.doll = { ...to };
    sound.musicBox(panOf(to), 0.05);
  }
  /** 복도를 비출 때 불빛 끝에 누가 서 있다가 어둠에 묻힌다: 처음은 귀신, 다음은 거기 있을 리 없는 친구 */
  function shade(dt: number, room: RoomId): void {
    if (seenShade > 1 || game.clock < nextShade) return;
    const side = Math.cos(me.ang);
    faceT = room === "corr" && me.light && !me.hidden && Math.abs(side) > 0.9 ? faceT + dt : 0;
    const x = me.x + Math.sign(side) * 235;
    if (faceT < 0.3 || x < 40 || x > 830 || game.far < 360) return;
    const far = [...game.friends].filter(([w, p]) => !game.s.left.includes(w) && dist(p, { x, y: 408 }) > 300 && dist(p, me) > 260);
    // 친구가 곁에 있으면 속지 않으니 다음에
    if (seenShade === 1 && !far.length) return;
    s.shade = { x, y: 408, t: 0, len: 1.7, who: seenShade === 1 ? far[Math.floor(Math.random() * far.length)][0] : -1 };
    if (seenShade++ === 0) sound.sting();
    else after(1.5, () => sound.whisper(Math.sign(side) * 0.6, 0.1));
    nextShade = game.clock + 45;
  }
  return s;
}
