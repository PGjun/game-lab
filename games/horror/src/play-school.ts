import { type GameContext, getLang, iconEl } from "@party/ui";
import { Tag, User } from "lucide";
import type { Live } from "./index";
import { createMeet, dot, endList, goneDot, logLine, type Wire } from "./meet";
import { dropSchool } from "./school-art";
import { createSchoolView } from "./school-draw";
import { createSchoolGame, type SayKey, type SchoolGame } from "./school-game";
import { ROOM_IDS, type RoomId, type SpotKind } from "./school-map";
import { createSchoolPanels } from "./school-panels";
import { canWake, deskOf, doorOpen, newShared, type Shared, tagsOf } from "./school-run";
import { dropTeacher, warmTeacher } from "./school-teacherart";
import { type Word, wordText } from "./school-words";
import { clock, createShell } from "./shell";
import { schoolText } from "./texts";

/**
 * "출석": 1~4명이 같은 규칙으로 하는 밤 학교 (저장·보상 없음).
 * 한 판 school-game.ts · 모두에게 같은 것 school-run.ts · 선생님 school-teacher.ts · 저마다 겪는 일 school-story.ts · 지도 school-map.ts ·
 * 창 school-panels.ts · 화면 school-draw.ts · 그림 school-art.ts, school-teacherart.ts
 */
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const EERIE = new Set<SayKey>(["bell", "one", "gone", "seated"]);

export function play(ctx: GameContext): Live {
  const ja = getLang() === "ja", { shell, say: SAY, act: ACT, t: T } = schoolText();
  const names = Object.fromEntries(ROOM_IDS.map((id) => [id, wordText(id, ja)])) as Record<RoomId, string>;
  let game: SchoolGame | null = null;
  let view: ReturnType<typeof createSchoolView> | null = null;
  let looking = false, ended = false, overT = 0, shown = "";

  const sh = createShell(ctx, shell, {
    act() { if (!game || game.over) return; if (panels.open) panels.close(); else game.act(); },
    talk() { if (!game || game.over || game.isOut || game.s.seats.length < 2) return; if (panels.kind === "radio") return panels.close(); sh.input.release(); panels.radio(); },
    look(on) { looking = on; },
    start: () => meet.go(), again: () => meet.go(),
    live: () => !!game, frame,
  });
  const { get, sound } = sh;
  sh.torchIcon.style.display = "none";
  const panels = createSchoolPanels(sh.root, { close: T.close, set: T.set, hour: T.hour, minute: T.minute }, ja, sh.signal, {
    click: () => sound.click(),
    note: (i) => sound.note(i),
    deed: (d) => game?.deed(d),
    // 숫자는 이어서 부르게 열어 둔다
    say: (w) => { const ok = !!game?.say(w); if (ok && !/^\d$/.test(w.join(""))) panels.close(); return ok; },
    closed: () => sh.input.release(),
  });
  const meet = createMeet<Shared>(ctx, sh, T.wait, {
    fresh: (seats) => newShared(seats), begin,
    receive: (d, from) => game?.receive(d, from),
    left: (w) => game?.left(w),
  });
  const say = (k: SayKey) => sh.say(SAY[k], EERIE.has(k));
  const radio = (g: SchoolGame, from: number, words: readonly Word[]) => {
    sound.radio(from === g.seat, false);
    logLine(sh, g.s.seats.indexOf(from), words.map((w) => wordText(w, ja)).join(" "));
  };

  function begin(wire: Wire, round: number, s: Shared, lead: number): void {
    game = null;
    panels.close();
    sh.clear();
    for (const q of [".hr-title", ".hr-end"]) get(q).hidden = true;
    sh.side.hidden = false;
    sh.talkBtn.hidden = s.seats.length < 2;
    const open = (show: () => void) => { sh.input.release(); looking = false; show(); };
    const g: SchoolGame = createSchoolGame(wire, {
      sound, say,
      radio: (from, w) => radio(g, from, w),
      showScore: (m) => open(() => panels.score(m)),
      showStopped: (t) => open(() => panels.stopped(t)),
      showPiano: () => open(() => panels.piano()),
      showClock: () => open(() => panels.clock()),
      closePanel: () => panels.close(),
      changed: (n, w) => {
        if (n === "wrong" && w === g.seat) panels.answer(false);
        else if ((n === "piano" && panels.kind === "piano") || (n === "clock" && panels.kind === "dial")) panels.answer(true);
        status(g);
      },
      caught: (first) => {
        view?.caught(first);
        if (first) sound.caught(); else sound.lampOut(0);
        // 얼굴이 다가오는 동안 버튼을 치운다
        if (first) { sh.root.classList.add("seized"); sh.later(() => sh.root.classList.remove("seized"), 2500); }
        sh.later(() => { if (game === g && g.seated >= 0 && !g.over) say("seated"); }, first ? 2900 : 2000);
      },
      end: () => { sh.side.hidden = true; sh.letGo(); },
    }, round, s, lead);
    game = g;
    view = createSchoolView(sh.canvas, g, sh.reduced, names);
    ended = false;
    overT = 0;
    shown = "";
    status(g);
    sh.later(() => { if (game === g) say("goal"); }, 900);
  }
  /** 놓은 이름표 / 다 해서 · 지닌 것 · 친구들 */
  function status(g: SchoolGame): void {
    const { s } = g;
    const items: HTMLElement[] = [];
    const item = (cls: string, icon: Parameters<typeof iconEl>[0], text = "") => { const el = document.createElement("span"); el.className = cls; el.append(iconEl(icon), text); items.push(el); };
    if (s.head === g.seat) item("rusty", User);
    const tags = tagsOf(s, g.seat);
    if (tags && s.bell < 0) item("front", Tag, tags > 1 ? String(tags) : "");
    if (s.bell < 0) { const el = document.createElement("span"); el.className = "sc-count"; el.textContent = `${s.kids.length}/${s.need}`; items.push(el); }
    get(".hr-items").replaceChildren(...items);
    get(".hr-friends").replaceChildren(...s.seats.filter((w) => w !== g.seat).map((w) => {
      const d = dot(s.seats.indexOf(w));
      if (s.left.includes(w)) goneDot(d);
      else if (deskOf(s, w) >= 0) d.classList.add("caged", "sc-seated");
      else if (s.out.includes(w)) d.classList.add("out");
      return d;
    }));
  }
  function finish(g: SchoolGame): void {
    ended = true;
    const { s } = g;
    const here = s.seats.filter((w) => !s.left.includes(w));
    const any = s.out.length > 0;
    get(".hr-result").textContent = s.out.includes(g.seat) ? (here.length > 1 && here.every((w) => s.out.includes(w)) ? T.allOut : T.out) : any || deskOf(s, g.seat) < 0 ? T.stay : T.none;
    endList(sh, s, T);
    get(".hr-time").textContent = any ? clock(g.clock) : `${s.kids.length}/${s.need}`;
    get(".hr-end").hidden = false;
  }

  function actLabel(g: SchoolGame): string {
    const q = g.target;
    if (g.isOut) return "";
    if (g.me.busy) return "…";
    if (g.seated >= 0) return canWake(g.s, g.seat) ? T.wake : T.knock;
    if (!q) return "";
    if (q.kind === "exit" && doorOpen(g.s, g.clock)) return T.go;
    if (q.kind === "model" && g.s.head === g.seat) return T.put;
    return ACT[q.kind as SpotKind];
  }
  function hud(g: SchoolGame): void {
    const text = actLabel(g), { me } = g;
    const done = me.busy ? Math.round((me.busy.t / me.busy.len) * 40) / 40 : 0, charge = me.out > 0 ? 0 : Math.round(me.charge * 30) / 30;
    const now = [text, done, charge, g.seated, g.isOut, sh.running, looking, panels.kind].join();
    if (now === shown) return;
    shown = now;
    sh.actText.textContent = text;
    sh.actBtn.disabled = !text;
    sh.actBtn.classList.toggle("ready", !!text && text !== "…");
    // 하던 일이 된 만큼 · 손전등이 남은 만큼 버튼 둘레가 찬다
    sh.actBtn.style.setProperty("--turn", String(done));
    sh.lookBtn.style.setProperty("--turn", String(charge));
    sh.lookBtn.classList.toggle("low", charge < 0.35);
    sh.lookBtn.classList.toggle("on", looking);
    sh.lookBtn.disabled = sh.runBtn.disabled = g.seated >= 0;
    sh.runBtn.classList.toggle("on", sh.running);
    sh.talkBtn.classList.toggle("on", panels.kind === "radio");
    sh.side.hidden = g.isOut;
  }
  function frame(t: number, dt: number): void {
    meet.watch();
    const g = game, v = view;
    if (!g || !v) return;
    if (g.over) {
      overT += dt;
      if (!ended && overT > 1.4 && v.clear()) finish(g);
    } else {
      g.update(dt, { dir: sh.input.readDir(), run: sh.running, look: looking }, panels.open);
      if (!g.over) hud(g);
    }
    const q = g.teacher;
    const alive = (g.shown || q.mode === "heard") && q.mode !== "watch" && !g.over && !g.isOut;
    // 발소리뿐일 때도 똑같이 들린다: 진짜인지 모르게
    const mine = alive && (q.mode === "walk" || q.mode === "heard" || (q.mode === "behind" && g.shown)) && q.target === g.seat;
    sound.update({
      far: alive ? g.far : 1e9, pan: clamp((q.x - g.me.x) / 330, -0.9, 0.9), behind: !g.house.sees(g.me, q),
      humming: alive && q.mode === "still", chase: mine && (g.s.bell >= 0 || g.far < 170), hidden: g.seated >= 0, power: false, tv: { near: 0, pan: 0 },
      heart: alive ? clamp((mine ? 1.25 : 0.9) - g.far / 330, 0, 1) : 0, breath: g.over ? 0 : 1 - g.me.energy,
    });
    v.draw(t, dt);
  }
  warmTeacher();

  return {
    receive: meet.take,
    stop() { game = null; view = null; panels.close(); sh.stop(); dropSchool(); dropTeacher(); },
  };
}
