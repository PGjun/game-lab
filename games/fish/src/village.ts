import { createBugSim, swingNet } from "./bugsim";
import { landFish, loseFish, newPlayer, newState, step } from "./sim";
import type { Bug, GameEvent, Player, Shadow, WorldIn, WorldOut } from "./types";

/**
 * 방 서버에서 도는 마을: 하루 시각 · 물고기 그림자 · 곤충. (방장 기기가 아니라 서버가 정한다)
 * 사람마다 보이는 근처 것만 보낸다. 이 파일과 여기서 쓰는 것들은 화면(DOM) 없이 돈다.
 */
export const TICK_HZ = 20;
/** 내 둘레 이만큼 안의 물고기·곤충만 보낸다 (세로 화면이 더 길게 보인다) */
const NEAR_X = 760;
const NEAR_Y = 980;

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

export function createVillage() {
  const s = newState();
  const stepBugs = createBugSim();
  let ev: GameEvent[] = [];
  /** 보낼 모양 (숫자 줄인 것), 틱마다 한 번 만든다 */
  let fish: Shadow[] = [];
  let bugs: Bug[] = [];
  let players: (Player | null)[] = [];

  const okPlayer = (p: Player | undefined) => !!p && Number.isFinite(p.x) && Number.isFinite(p.y);

  return {
    /** 마을에 들어온 사람이 있나 (없으면 서버가 쉰다) */
    busy: () => s.players.some(Boolean),
    has: (seat: number) => !!s.players[seat],
    /** 내 화면에서 온 것 */
    take(seat: number, m: WorldIn): void {
      if (m.k === "join") s.players[seat] ??= newPlayer(seat);
      else if (m.k === "leave") s.players[seat] = null;
      else if (!s.players[seat]) return;
      else if (m.k === "me") {
        if (okPlayer(m.p)) s.players[seat] = { x: m.p.x, y: m.p.y, bob: m.p.bob ?? null, hat: m.p.hat ?? -1, bait: !!m.p.bait };
      } else if (m.k === "catch") ev.push(...landFish(s, seat, m.id));
      else if (m.k === "lost") ev.push(...loseFish(s, seat, m.id));
      else if (m.k === "net") ev.push(...swingNet(s, seat, m.id, m.dx, m.dy));
    },
    /** 한 틱 진행 */
    tick(dt: number): void {
      ev.push(...step(s, dt));
      stepBugs(s, dt);
      fish = s.fish.map((f) => ({ ...f, x: r1(f.x), y: r1(f.y), tx: r1(f.tx), ty: r1(f.ty), hover: r2(f.hover), scared: r2(f.scared), life: r1(f.life) }));
      bugs = s.bugs.map((b) => ({ ...b, x: r1(b.x), y: r1(b.y), tx: r1(b.tx), ty: r1(b.ty), rest: r2(b.rest), flee: r2(b.flee), life: r2(b.life), age: r2(b.age) }));
      players = s.players.map((p) => p && { ...p, x: r1(p.x), y: r1(p.y) });
    },
    /** seat 에게 보낼 마을 (그 사람 근처만) + 이번 틱에 일어난 일 */
    view(seat: number): WorldOut {
      const me = s.players[seat];
      const near = (o: { x: number; y: number }) => !me || (Math.abs(o.x - me.x) < NEAR_X && Math.abs(o.y - me.y) < NEAR_Y);
      return {
        s: { time: r2(s.time), fish: fish.filter(near), bugs: bugs.filter(near), players, nextId: 0 },
        ev,
      };
    },
    /** 보냈으니 일어난 일 비우기 */
    flush(): void {
      ev = [];
    },
  };
}
export type Village = ReturnType<typeof createVillage>;
