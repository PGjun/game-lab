import type { Game, Hooks } from "./solo-game";
import { dist, type P, type RoomId } from "./house";

/**
 * 무섭게 쌓아 가는 일들: 저절로 열리는 문, 불빛 끝에 선 것, 안 볼 때 자리를 옮기는 인형, 켜졌다 하나씩 꺼지는 불.
 * 갑자기 튀어나오는 것은 잡힐 때 하나뿐이다. 위험하게 하는 일은 없다 (위험은 solo-ghost.ts 만).
 */
/** 인형이 앉는 자리: 아이 침대 · 복도 · 텔레비전 앞 · 현관문 곁(서 있다) */
const DOLL: readonly (P & { sit: boolean; room: RoomId })[] = [
  { x: 56, y: 186, sit: true, room: "child" }, { x: 286, y: 388, sit: true, room: "corr" },
  { x: 212, y: 574, sit: true, room: "living" }, { x: 356, y: 148, sit: false, room: "hall" },
];
export const TV: P = { x: 210, y: 500 };
const TV_FRONT: P = { x: 212, y: 556 };
/** 귀신이 나타날 수 있는 곳 (나한테서 먼 데로 고른다) */
const LAIRS: readonly P[] = [{ x: 700, y: 200 }, { x: 740, y: 590 }, { x: 60, y: 130 }];
/** 불이 하나 꺼지고 다음이 꺼지기까지 */
const OUT_GAP = 0.6;

export type Story = ReturnType<typeof createStory>;
export function createStory(game: Game, hooks: Hooks) {
  const { sound } = hooks;
  const { me, house, ghost } = game;
  const later: { at: number; run: () => void }[] = [];
  const after = (sec: number, run: () => void) => later.push({ at: game.t + sec, run });
  const rooms = new Set<RoomId>(["child"]);
  let prev: RoomId = "child";
  let woken = false;
  let corrT = 0, faceT = 0;
  let dollWant = 0;
  const panOf = (p: P) => Math.max(-0.9, Math.min(0.9, (p.x - me.x) / 330));

  const s = {
    doll: { ...DOLL[0] },
    /** 귀신이 집에 나타났다 (그 전에는 안 그린다) */
    awake: false,
    /** 이불 속 모양 */
    lump: true,
    /** 그림에서 키 큰 사람이 없어졌다 */
    gone: false,
    /** 전등마다 켜진 정도 · 텔레비전 */
    bulbs: [0, 0, 0, 0],
    want: [0, 0, 0, 0],
    tv: false,
    /** 불빛 끝에 잠깐 선 것 */
    shade: null as (P & { t: number; len: number }) | null,

    tookTorch(): void {
      after(1.7, () => {
        const d = house.door("child");
        house.unlock("child");
        d.pull = true;
        d.hold = 3.4;
      });
      after(4.6, () => sound.slam(0.7));
    },
    powered(): void {
      s.gone = true;
      s.want = [0.5, 0.42, 0.5, 0.46];
      after(0.9, () => { s.tv = true; ghost.lure(TV_FRONT); });
      dollWant = 2;
    },
    /** 현관 열쇠를 집었다: 불이 하나씩 꺼지며 온다 */
    tookKey(): void {
      ghost.g.mode = "away";
      dollWant = 3;
      [2, 1, 0, 3].forEach((i, n) => after(0.9 + n * OUT_GAP, () => { s.want[i] = 0; s.bulbs[i] = 0; sound.lampOut(panOf({ x: [180, 430, 690, 416][i], y: 0 })); }));
      after(0.9 + 4 * OUT_GAP, () => {
        s.tv = false;
        sound.lampOut(panOf(TV));
        toLair();
      });
      after(1.2 + 4 * OUT_GAP, () => { hooks.say("found", true); sound.whisper(0, 0.16); });
      after(2.2 + 4 * OUT_GAP, () => { sound.sting(); ghost.rage({ x: me.x, y: me.y }); });
    },

    update(dt: number, room: RoomId): void {
      for (let i = later.length - 1; i >= 0; i--) if (game.t >= later[i].at) later.splice(i, 1)[0].run();
      if (!rooms.has(room)) rooms.add(room);
      if (room !== prev) {
        if (prev === "bed" && s.lump) s.lump = false;
        prev = room;
      }
      s.bulbs = s.bulbs.map((v, i) => v + (s.want[i] - v) * (1 - Math.exp(-dt * 1.4)));
      if (rooms.size >= 4 && dollWant < 1) dollWant = 1;
      moveDoll();
      if (!woken) first(dt, room);
      if (s.shade && (s.shade.t += dt) > s.shade.len) s.shade = null;
    },
  };

  /** 귀신을 안 보이는 먼 데로 옮긴다 */
  function toLair(): void {
    const p = [...LAIRS].sort((a, b) => dist(b, me) - dist(a, me)).find((q) => !house.sees(me, q)) ?? LAIRS[0];
    ghost.g.x = p.x;
    ghost.g.y = p.y;
  }
  /** 인형: 옛 자리도 새 자리도 안 보일 때만 옮긴다 */
  function moveDoll(): void {
    const to = DOLL[dollWant];
    if (s.doll.x === to.x) return;
    const hides = (p: P) => dist(me, p) > 60 && (dist(me, p) > 420 || !house.sees(me, p));
    if (!hides(s.doll) || !hides(to)) return;
    s.doll = { ...to };
    sound.musicBox(panOf(to), 0.05);
  }
  /** 처음 복도에 나왔을 때: 불빛 끝에 누가 서 있다가 물러난다. 그 뒤로 집에 귀신이 돈다 */
  function first(dt: number, room: RoomId): void {
    if (room === "child") return;
    corrT += dt;
    const side = Math.cos(me.ang);
    faceT = room === "corr" && me.light && Math.abs(side) > 0.9 ? faceT + dt : 0;
    const x = me.x + Math.sign(side) * 235;
    if (faceT > 0.3 && x > 40 && x < 830) {
      s.shade = { x, y: 408, t: 0, len: 1.7 };
      sound.sting();
      begin(2.6);
    } else if (corrT > 9) begin(0.2);
  }
  function begin(wait: number): void {
    woken = true;
    after(wait, () => { hooks.say("hidden", true); sound.whisper(0.6, 0.13); });
    after(wait + 2.2, () => { toLair(); s.awake = true; ghost.wake(); });
  }
  return s;
}
