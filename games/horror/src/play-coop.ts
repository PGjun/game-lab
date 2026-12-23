import { type GameContext, getLang, iconEl } from "@party/ui";
import { Hand, KeyRound, Lock } from "lucide";
import { createCoopView } from "./coop-draw";
import { type Coop, createCoop, type SayKey } from "./coop-game";
import { createCoopPanels } from "./coop-panels";
import { cellOf, newShared, type Shared } from "./coop-run";
import { type Word, wordText } from "./coop-words";
import { dropFace, warmFace } from "./ghostart";
import { dist } from "./house";
import type { Live } from "./index";
import { createMeet, dot, endList, goneDot, logLine, type Wire } from "./meet";
import { clock, createShell } from "./shell";
import { dropHouse } from "./solo-art";
import { TV } from "./solo-story";
import { coopText } from "./texts";

/**
 * "술래 · 같이": 2~4명이 흩어진 채 깨어나 무전으로 말을 맞추며 함께 나간다 (저장·보상 없음).
 * 한 판 coop-game.ts · 모두에게 같은 것 coop-run.ts · 귀신 coop-ghost.ts · 저마다 겪는 일 coop-story.ts ·
 * 창 coop-panels.ts · 화면 coop-draw.ts · 그림 coop-art.ts. 집·어둠·귀신 그림은 혼자 하는 "술래"와 같이 쓴다
 */
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function play(ctx: GameContext): Live {
  const ja = getLang() === "ja", { shell, say: SAY, act: ACT, t: T } = coopText();
  let game: Coop | null = null;
  let view: ReturnType<typeof createCoopView> | null = null;
  let ended = false, overT = 0, shown = "", power = false;

  const sh = createShell(ctx, shell, {
    act() { if (!game || game.over) return; if (panels.open) panels.close(); else game.act(); },
    talk() { if (!game || game.over || game.isOut) return; if (panels.kind === "radio") return panels.close(); sh.input.release(); panels.radio(); },
    look(on) { if (on) game?.toggleLight(); },
    start: () => meet.go(), again: () => meet.go(),
    live: () => !!game, frame,
  });
  const { get, sound } = sh;
  const panels = createCoopPanels(sh.root, T, ja, sh.signal, {
    click: () => sound.click(),
    beep: (n) => sound.beep(n),
    deed: (d) => game?.deed(d),
    // 숫자는 이어서 부르게 열어 둔다
    say: (w) => { const ok = !!game?.say(w); if (ok && !/^\d$/.test(w.join(""))) panels.close(); return ok; },
    closed: () => sh.input.release(),
  });
  const meet = createMeet<Shared>(ctx, sh, T.wait, {
    fresh: (seats) => newShared(seats, game?.s.start), begin,
    receive: (d, from) => game?.receive(d, from),
    left: (w) => game?.left(w),
  });
  const say = (k: SayKey, eerie = false) => sh.say(SAY[k], eerie);
  const radio = (g: Coop, from: number, words: readonly Word[], fake: boolean) => {
    sound.radio(from === g.seat && !fake, fake);
    logLine(sh, g.s.seats.indexOf(from), words.map((w) => wordText(w, ja)).join(" "), fake);
  };

  function begin(wire: Wire, round: number, s: Shared, lead: number): void {
    game = null;
    panels.close();
    sh.clear();
    for (const q of [".hr-title", ".hr-end"]) get(q).hidden = true;
    sh.side.hidden = false;
    const open = (show: () => void) => { sh.input.release(); show(); };
    const g: Coop = createCoop(wire, {
      sound, say,
      radio: (from, w, fake) => radio(g, from, w, fake),
      showPlan: (c) => open(() => panels.plan(c)),
      showDrawing: (d, gone) => open(() => panels.drawing(d, gone)),
      showFuses: () => open(() => panels.fuses(g.s)),
      showSafe: () => open(() => panels.safe(g.s)),
      closePanel: () => panels.close(),
      changed: (n) => {
        panels.refresh(g.s, g.power);
        if (n === "wrong" && g.s.open < 0) panels.mutter(T.wrong);
        status(g);
      },
      caught: (first) => {
        view?.caught(first);
        if (first) sound.caught(); else sound.lampOut(0);
        sh.later(() => { if (game === g && g.caged && !g.over) say("caged"); }, first ? 3300 : 2000);
      },
      end: () => { sh.side.hidden = true; sh.letGo(); },
    }, round, s, lead);
    game = g;
    view = createCoopView(sh.canvas, g, sh.reduced);
    ended = false;
    overT = 0;
    shown = "";
    power = false;
    status(g);
    sh.later(() => { if (game === g) say("goal"); }, 900);
  }
  /** 지닌 것과 친구들 */
  function status(g: Coop): void {
    const items: HTMLElement[] = [];
    const item = (cls: string, icon: Parameters<typeof iconEl>[0]) => { const s = document.createElement("span"); s.className = cls; s.append(iconEl(icon)); items.push(s); };
    if (g.s.handle && g.s.key < 0) item("rusty", Hand);
    if (g.s.key >= 0 && g.s.door < 0) item("front", KeyRound);
    get(".hr-items").replaceChildren(...items);
    get(".hr-friends").replaceChildren(...g.s.seats.filter((w) => w !== g.seat).map((w) => {
      const d = dot(g.s.seats.indexOf(w));
      if (g.s.left.includes(w)) goneDot(d);
      else if (cellOf(g.s, w)) { d.classList.add("caged"); d.append(iconEl(Lock)); }
      else if (g.s.out.includes(w)) d.classList.add("out");
      return d;
    }));
  }
  function finish(g: Coop): void {
    ended = true;
    const { s } = g;
    const here = s.seats.filter((w) => !s.left.includes(w));
    const any = s.out.length > 0;
    get(".hr-result").textContent = s.out.includes(g.seat) ? (here.every((w) => s.out.includes(w)) ? T.allOut : T.out) : any || !cellOf(s, g.seat) ? T.stay : T.none;
    endList(sh, s, T);
    get(".hr-time").textContent = any ? clock(g.clock) : "";
    get(".hr-end").hidden = false;
  }

  function actLabel(g: Coop): string {
    const s = g.target;
    if (g.isOut) return "";
    if (g.caged) return T.knock;
    if (g.me.busy) return g.me.busy.len === Infinity ? T.release : "…";
    if (g.me.hidden) return T.leave;
    if (!s) return "";
    if (s.kind === "hide" && g.s.cells.some(([, id]) => id === s.id)) return T.save;
    if (s.kind === "fuse" && g.s.open >= 0 && g.s.handle) return T.hold;
    if (s.kind === "exit" && g.s.door >= 0) return T.go;
    return ACT[s.kind];
  }
  function hud(g: Coop): void {
    if (power !== g.power) { power = g.power; panels.refresh(g.s, power); }
    const text = actLabel(g);
    const now = [text, g.me.light, g.me.eyes, !!g.caged, g.isOut, sh.running, panels.kind, g.turn > 0 && g.s.door < 0 ? g.turn.toFixed(2) : ""].join();
    if (now === shown) return;
    shown = now;
    sh.actText.textContent = text;
    sh.actBtn.disabled = !text;
    sh.actBtn.classList.toggle("ready", !!text && text !== "…");
    // 현관 열쇠가 돌아간 만큼 버튼 둘레가 찬다
    sh.actBtn.style.setProperty("--turn", g.me.busy?.spot.kind === "exit" ? String(g.turn) : "0");
    sh.torchIcon.style.display = g.caged ? "none" : "";
    sh.eyeIcon.style.display = g.caged ? "" : "none";
    sh.lookBtn.classList.toggle("on", g.caged ? g.me.eyes : g.me.light);
    sh.runBtn.disabled = !!g.caged;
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
      g.update(dt, { dir: sh.input.readDir(), run: sh.running }, panels.open);
      if (!g.over) hud(g);
    }
    const gh = g.ghost;
    const alive = gh.mode !== "away" && !g.over && !g.isOut;
    const mine = alive && gh.mode === "chase" && gh.target === g.seat;
    sound.update({
      far: alive ? g.far : 1e9, pan: clamp((gh.x - g.me.x) / 330, -0.9, 0.9), behind: !g.house.sees(g.me, gh),
      humming: alive && gh.mode === "roam" && gh.sus < 0.3, chase: mine, hidden: !!g.me.hidden,
      power: g.story.tv, tv: { near: clamp(1 - dist(g.me, TV) / 520, 0, 1), pan: clamp((TV.x - g.me.x) / 330, -0.9, 0.9) },
      heart: alive ? (mine ? 1 : clamp(1.15 - g.far / 330, 0, 0.85)) : 0, breath: g.over ? 0 : 1 - g.me.energy,
    });
    v.draw(t, dt);
  }
  warmFace();

  return {
    receive: meet.take,
    stop() { game = null; view = null; panels.close(); sh.stop(); dropHouse(); dropFace(); },
  };
}
