import { type GameContext, iconEl } from "@party/ui";
import { lastLook } from "@party/fish/mylook";
import { KeyRound } from "lucide";
import { dropFace, warmFace } from "./ghostart";
import { dist } from "./house";
import type { Live } from "./index";
import { cleanLook, setCast } from "./looks";
import { createPanels } from "./puzzle";
import { clock, createShell } from "./shell";
import { dropHouse } from "./solo-art";
import { createSoloView } from "./solo-draw";
import { createGame, type Game, type SayKey } from "./solo-game";
import { TV } from "./solo-story";
import { houseText } from "./texts";

/**
 * "술래": 갇힌 집에서 단서를 찾아 현관문을 열고 나간다. 혼자 하는 것만 (서버·저장·보상 없음).
 * 한 판의 규칙 solo-game.ts · 귀신 움직임 solo-ghost.ts · 집 house.ts · 잠금과 푸는 창 puzzle.ts · 벌어지는 일 solo-story.ts ·
 * 화면 solo-draw.ts · 그림 solo-art.ts·ghostart.ts·crayon.ts · 어둠 light.ts · 소리 sound.ts
 */
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function play(ctx: GameContext): Live {
  const { shell, say: SAY, act: ACT, t: T } = houseText();
  let game: Game | null = null;
  let view: ReturnType<typeof createSoloView> | null = null;
  let endT = 0, shown = "";
  setCast([cleanLook(lastLook())]);

  const sh = createShell(ctx, shell, {
    act() { if (!game || game.over) return; if (panels.open) panels.close(); else game.act(); },
    talk() {},
    look(on) { if (on) game?.toggleLight(); },
    start, again: start,
    live: () => !!game, frame,
  });
  const { get, sound } = sh;
  sh.talkBtn.hidden = true;
  sh.eyeIcon.style.display = "none";
  get(".hr-wait").hidden = get(".hr-wait2").hidden = get(".hr-list").hidden = true;
  const panels = createPanels(sh.root, { close: T.close, erase: T.erase }, sh.signal, {
    click: () => sound.click(),
    beep: (n) => sound.beep(n),
    wrong: () => game?.buzzed(),
    power: () => game?.powered(),
    safe: () => game?.unsafed(),
    closed: () => sh.input.release(),
  });
  const say = (k: SayKey, eerie = false) => sh.say(SAY[k], eerie, eerie ? 2600 : 1700);

  function start(): void {
    panels.close();
    sh.clear();
    for (const q of [".hr-title", ".hr-end"]) get(q).hidden = true;
    sh.side.hidden = false;
    endT = 0;
    shown = "";
    const g: Game = (game = createGame({
      sound, say,
      showDrawing: (d, gone) => { sh.input.release(); panels.drawing(d, gone); },
      showFuses: (r) => { sh.input.release(); panels.fuses(r); },
      showSafe: (r) => { sh.input.release(); panels.safe(r); },
      closePanel: () => panels.close(),
      items: () => items(),
      end: () => { sh.clear(); },
    }));
    view = createSoloView(sh.canvas, g, sh.reduced);
    items();
    sh.later(() => { if (game === g) say("goal"); }, 900);
  }
  function items(): void {
    const r = game?.run, el = get(".hr-items");
    el.replaceChildren();
    const key = (cls: string) => { const s = document.createElement("span"); s.className = cls; s.append(iconEl(KeyRound)); el.append(s); };
    if (r?.storeKey && !r.storeOpen) key("rusty");
    if (r?.frontKey) key("front");
  }
  function finish(g: Game): void {
    const out = g.over === "out";
    get(".hr-result").textContent = out ? T.out : SAY.found;
    get(".hr-time").textContent = out ? `${clock(g.t)}\n${T.more}` : "";
    get(".hr-end").hidden = false;
  }
  function hud(g: Game): void {
    const s = g.target;
    const text = g.me.busy ? "…" : g.me.hidden ? T.leave : s ? ACT[s.kind] : "";
    const now = [text, !!g.me.busy, g.run.torch, g.me.light, sh.running].join();
    if (now === shown) return;
    shown = now;
    sh.actText.textContent = text;
    sh.actBtn.disabled = !text;
    sh.actBtn.classList.toggle("ready", !!text && !g.me.busy);
    sh.lookBtn.disabled = !g.run.torch;
    sh.lookBtn.classList.toggle("on", g.me.light);
    sh.runBtn.classList.toggle("on", sh.running);
  }
  function frame(t: number, dt: number): void {
    const g = game;
    if (!g) return;
    if (g.over) {
      const was = endT, at = g.over === "caught" ? 2.1 : 4;
      endT += dt;
      if (was < at && endT >= at) finish(g);
    } else {
      g.update(dt, { dir: sh.input.readDir(), run: sh.running }, panels.open);
      hud(g);
    }
    const gh = g.ghost.g;
    const alive = g.story.awake && !g.over, chase = alive && gh.mode === "chase";
    sound.update({
      far: alive ? g.far : 1e9, pan: clamp((gh.x - g.me.x) / 330, -0.9, 0.9), behind: !g.house.sees(g.me, gh),
      humming: alive && (gh.mode === "roam" || gh.mode === "stare") && gh.sus < 0.3, chase, hidden: !!g.me.hidden,
      power: g.story.tv, tv: { near: clamp(1 - dist(g.me, TV) / 520, 0, 1), pan: clamp((TV.x - g.me.x) / 330, -0.9, 0.9) },
      heart: alive ? (chase ? 1 : clamp(1.15 - g.far / 330, 0, 0.85)) : 0, breath: g.over ? 0 : 1 - g.me.energy,
    });
    view?.draw(t, dt);
  }
  warmFace();

  return {
    receive() {},
    stop() { game = null; view = null; panels.close(); sh.stop(); dropHouse(); dropFace(); },
  };
}
