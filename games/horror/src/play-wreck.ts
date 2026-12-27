import { startLoop } from "@party/core";
import { dropBaked } from "@party/fish/bake";
import { screenDpr } from "@party/fish/camera";
import { lastLook } from "@party/fish/mylook";
import type { GameContext } from "@party/ui";
import type { Live } from "./index";
import { cleanLook, kidOf, setCast } from "./looks";
import { createMeet, type Seated, type Wire } from "./meet";
import { wreckText } from "./texts";
import { createEars } from "./wreck/ears";
import { showEnd } from "./wreck/end";
import { createHud, HTML } from "./wreck/hud";
import { createLead } from "./wreck/lead";
import type { Link } from "./wreck/link";
import { createMate } from "./wreck/mate";
import { type Ev, newSim, type Sim } from "./wreck/sim";
import { createSound } from "./wreck/sound";
import { createTalk } from "./wreck/talk";
import { createView } from "./wreck/view";
import "./wreck/wreck.css";

/**
 * "침몰": 가라앉는 배에서 물건을 구명정으로 나르고 떠난다 (1~4명, 살아 나오면 내 몫을 냥으로 받는다: 마을 wreckpay.ts).
 * 한 판의 셈 wreck/sim.ts · 같이 하기 link.ts(파티장 lead.ts, 친구 mate.ts, 주고받는 말 wire.ts) · 배 map.ts · 물건 goods.ts ·
 * 괴물 listener.ts, things.ts · 화면 view.ts · 소리 ears.ts, sound.ts · 버튼 hud.ts · 말풍선 talk.ts · 끝 화면 end.ts
 */
type Start = Seated & { seed: number };
/** 끝나고 끝 화면이 뜨기까지 (초) */
const AFTER = 1.8;
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export function play(ctx: GameContext): Live {
  const T = wreckText(),
    off = new AbortController(),
    { signal } = off,
    timers = new Set<number>(),
    later = (fn: () => void, ms: number): void => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    };
  const root = document.createElement("div");
  root.className = "g-wreck wk";
  root.innerHTML = HTML;
  ctx.root.replaceChildren(root);
  const get = <E extends HTMLElement = HTMLElement>(q: string) => root.querySelector<E>(q)!;
  get(".wk-title h1").textContent = T.title;
  get(".wk-title p").textContent = T.rules;
  get(".hr-start").textContent = T.start;
  get(".hr-again").textContent = T.again;

  const hud = createHud(root, T, signal),
    sound = createSound(),
    ears = createEars(sound, later),
    talk = createTalk(root, signal),
    ink = get<HTMLCanvasElement>(".wk-stage").getContext("2d")!,
    view = createView(get<HTMLCanvasElement>(".wk-stage"), kidOf, T.parrot);
  let mode: "title" | "play" | "end" = "title",
    link: Link | null = null,
    /** 첫 화면 뒤에 보이는 배 */ dock: Sim = newSim(newSeed(), 1),
    overT = 0,
    count: (dt: number) => void = () => {};

  const hear = (e: Ev): void => {
    if (!link) return;
    view.hear(e, link.me);
    ears.hear(e, link.me);
  };
  function show(m: typeof mode): void {
    mode = m;
    hud.show(m === "play");
    talk.close();
    get(".wk-title").hidden = m !== "title";
    get(".wk-end").hidden = m !== "end";
  }
  function begin(wire: Wire, round: number, { seats, seed }: Start, lead: number): void {
    // 배가 바뀌니 예전 방 그림은 버린다
    dropBaked("wreck:");
    link = wire.seat === lead ? createLead(wire, round, seats, seed, hear) : createMate(wire, lead, round, seats, seed, hear);
    dock = link.s;
    view.reset(link.s, link.me);
    hud.reset();
    talk.begin(wire, seats);
    overT = 0;
    sound.start();
    show("play");
  }
  const meet = createMeet<Start>(ctx, { get }, T.wait, {
    fresh: (seats) => ({ seats, seed: newSeed() }),
    begin,
    receive: (d, from) => {
      if (!talk.take(d, from)) link?.receive(d, from);
    },
    left: (seat) => link?.left(seat),
  });
  get(".hr-start").onclick = () => meet.go();
  get(".hr-again").onclick = () => meet.go();
  // 첫 화면에도 내 차림으로 서 있는다
  setCast([cleanLook(lastLook())]);
  view.reset(dock, dock.players[0]);
  show("title");

  // 소리는 화면을 한 번 만져야 켜진다
  for (const n of ["pointerdown", "keydown"] as const)
    addEventListener(
      n,
      () => {
        if (link) sound.start();
      },
      { capture: true, signal },
    );
  document.addEventListener(
    "visibilitychange",
    () => {
      if (!document.hidden) return link ? sound.start() : undefined;
      sound.pause();
      hud.input.clear();
      if (mode === "play") link?.rest();
    },
    { signal },
  );

  function title(now: number, dt: number): void {
    const sea = dock.sea;
    sea.tilt = Math.sin(now * 0.6) * 0.045;
    sea.flash = Math.random() < dt * 0.13 ? 0.55 : Math.max(0, sea.flash - dt);
  }
  function round(l: Link, now: number, dt: number): void {
    l.frame(dt, hud.input.read);
    ears.frame(l.s, l.me, now);
    hud.paint(l.s, l.me, l.stalled);
    if (!l.s.over) return;
    // 배가 마저 잠긴 뒤 끝 화면
    l.s.sea.level -= dt * 60;
    overT += dt;
    if (overT <= AFTER) return;
    count = showEnd(get(".wk-result"), get(".wk-goods"), l.s, l.me, T);
    sound.end(l.s.over === "left" && l.s.aboard.includes(l.me.id));
    sound.air({ sea: 0.1, water: 0, rain: 0.03, dread: 0, hush: false, under: false }, 0);
    show("end");
  }
  const stopLoop = startLoop((dt) => {
    const now = performance.now() / 1000;
    meet.watch();
    if (mode === "title") title(now, dt);
    else if (mode === "end") count(dt);
    else if (link) round(link, now, dt);
    view.draw(dock, link?.me ?? dock.players[0], now, dt, mode === "title");
    if (mode === "play" && link) talk.draw(ink, link.s, link.me, dt, screenDpr(), view.place);
  });

  return {
    receive: (d, from) => meet.take(d, from),
    stop() {
      stopLoop();
      off.abort();
      timers.forEach((id) => clearTimeout(id));
      sound.destroy();
      talk.stop();
      dropBaked("wreck:");
      setCast([]);
      root.remove();
    },
  };
}
