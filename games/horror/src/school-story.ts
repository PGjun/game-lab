import type { Hooks, Me, TeacherView } from "./school-game";
import { DESKS, dist, type P, ROOMS, type RoomId, type School } from "./school-map";
import { NOTES, type Shared } from "./school-run";

/** 저마다 제 화면에서만 겪는 일 (위험하지 않다): 돌아보는 아이들, 저절로 울리는 피아노, 안 볼 때 자세가 바뀌는 모형, 복도를 달리는 발소리, 방송 */
type World = { me: Me; house: School; teacher: TeacherView; s: Shared; clock: number; readonly seat: number; readonly shown: boolean };
export const SPEAKER: P = { x: 640, y: 312 };
/** 종이 친 뒤 아이들이 서 있는 복도 자리 (벽을 보고 있다) */
export const LINE: readonly P[] = [{ x: 188, y: 374 }, { x: 410, y: 374 }, { x: 560, y: 374 }, { x: 640, y: 374 }, { x: 790, y: 374 }, { x: 880, y: 374 }, { x: 1040, y: 374 }];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export type SchoolStory = ReturnType<typeof createSchoolStory>;
export function createSchoolStory(game: World, hooks: Pick<Hooks, "sound" | "say">) {
  const { sound } = hooks;
  const { me, house } = game;
  const rooms = new Set<RoomId>(["class"]);
  let prev: RoomId = "class";
  let runner = null as { x: number; dir: number; next: number } | null;
  let runs = 0, callAt = 75, met = false, stood = false;
  const s = {
    /** 아이마다 나를 돌아본 정도 0~1 */
    turn: DESKS.map(() => 0),
    /** 모형이 보는 쪽 · 자세 (안 볼 때만 바뀐다) */
    pose: 0,
    update(dt: number, room: RoomId): void {
      const pan = (p: P) => clamp((p.x - me.x) / 330, -0.9, 0.9);
      const kids = game.s.kids;
      const lit = (p: P) => { const a = Math.atan2(p.y - me.y, p.x - me.x) - me.ang; return me.out <= 0 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.62 && dist(me, p) < 280; };
      // 비추면 칠판을 보고 있고, 불을 돌리면 이쪽을 본다
      for (const i of kids) {
        const p = game.s.bell >= 0 ? LINE[kids.indexOf(i) % LINE.length] : { x: DESKS[i].x + 18, y: DESKS[i].y + 30 };
        const want = lit(p) ? 0 : 1;
        s.turn[i] += (want - s.turn[i]) * (1 - Math.exp(-dt * (want ? 1.6 : 14)));
      }
      const model = { x: 264, y: 520 };
      if (room !== "science" && prev === "science") s.pose = (s.pose + 1) % 3;
      if (room === "science" && !lit(model) && Math.random() < dt * 0.12) s.pose = (s.pose + 1) % 3;
      if (!met && game.shown && lit(game.teacher) && house.sees(me, game.teacher)) { met = true; sound.sting(); }
      // 뒤지기를 마치고 보니 바로 뒤에 서 있다
      const back = game.shown && game.teacher.mode === "behind" && game.teacher.target === game.seat;
      if (back && !stood) sound.behind();
      stood = back;
      if (room !== prev) {
        const fresh = !rooms.has(room);
        rooms.add(room);
        // 음악실에서 나오면 뒤에서 건반 하나
        if (prev === "music" && !game.s.done.includes("piano")) sound.note(Math.floor(Math.random() * NOTES), 0.4, pan({ x: 676, y: 120 }));
        if (room === "toilet" && fresh) sound.knock(0.5, 0.3);
        if (room === "corr" && !runner && runs < 2 && rooms.size > 3 + runs * 3 && game.teacher.mode === "away") {
          runs++;
          const dir = me.x > ROOMS.corr.w / 2 ? 1 : -1;
          runner = { x: me.x - dir * 420, dir, next: 0 };
        }
        prev = room;
      }
      // 보이지 않는 아이가 복도를 달려 지나간다
      if (runner) {
        runner.x += runner.dir * 230 * dt;
        if ((runner.next -= dt) <= 0) { runner.next = 0.15; sound.friendStep(clamp(1 - Math.abs(runner.x - me.x) / 460, 0, 0.8), pan({ x: runner.x, y: 0 }), true); }
        if (Math.abs(runner.x - me.x) > 460) runner = null;
      }
      if (game.clock > callAt && game.s.bell < 0) {
        callAt = game.clock + 70 + Math.random() * 40;
        sound.speaker(clamp(1 - dist(me, SPEAKER) / 900, 0.15, 0.7), pan(SPEAKER));
      }
    },
  };
  return s;
}
