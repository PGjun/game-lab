import { type GameContext, type GameModule, helpSection } from "@party/ui";
import { DoorOpen, Gamepad2, Ghost, School, Ship, Users } from "lucide";
import { coopIntro, helpText, houseIntro, schoolIntro, wreckHelp, wreckIntro } from "./texts";
import "./wait.css";

export { type Poster, posterCanvas } from "./poster";

/** 켜진 게임 하나: 받은 메시지를 넘기고, 나갈 때 stop */
export type Live = { receive(data: unknown, from: number): void; stop(): void };
type Play = { play(ctx: GameContext): Live };

/** 게임 코드는 들어갈 때 불러온다 (첫 화면·마을이 무거워지지 않게). 그동안 온 메시지는 모아 두었다가 넘긴다 */
const EARLY_MAX = 64;
const lazy = (load: () => Promise<Play>) => (ctx: GameContext): (() => void) => {
  const early: [unknown, number][] = [];
  let live: Live | null = null, gone = false;
  const cover = document.createElement("div");
  cover.className = "hr-loading";
  ctx.root.replaceChildren(cover);
  ctx.onMessage((d, from) => { if (live) live.receive(d, from); else if (early.length < EARLY_MAX) early.push([d, from]); });
  load().then(({ play }) => {
    if (gone) return;
    live = play(ctx);
    for (const [d, from] of early.splice(0)) live.receive(d, from);
  }, (e) => { console.error(e); cover.textContent = helpText().fail; });
  return () => { gone = true; live?.stop(); live = null; };
};
const help = (intro: () => { rules: string }, hold: boolean, multi: boolean) => (el: HTMLElement) => {
  const t = helpText();
  helpSection(el, Gamepad2, t.controls, [t.move, t.run, hold ? t.look : t.light, t.act, ...(multi ? [t.radio] : [])]);
  helpSection(el, DoorOpen, t.rules, intro().rules.split("\n"));
};

/** 귀신의 집에서 고르는 게임. 새 게임은 여기 한 줄과 poster.ts 의 그림 (id 의 뒷부분이 그림 이름). 누가 나오는지는 적지 않는다 */
export const HAUNTS: GameModule[] = [
  {
    id: "haunt-school", name: { ko: "출석", ja: "出席" }, desc: { ko: "", ja: "" }, icon: School, color: "#5e6f62", minPlayers: 1, maxPlayers: 4,
    start: lazy(() => import("./play-school")), help: help(schoolIntro, true, true),
  },
  {
    id: "haunt-house", name: { ko: "술래", ja: "鬼" }, desc: { ko: "", ja: "" }, icon: Ghost, color: "#7a666a", minPlayers: 1, maxPlayers: 1,
    start: lazy(() => import("./play-house")), help: help(houseIntro, false, false),
  },
  {
    id: "haunt-coop", name: { ko: "술래 · 같이", ja: "鬼 · 一緒に" }, desc: { ko: "", ja: "" }, icon: Users, color: "#6d6858", minPlayers: 2, maxPlayers: 4,
    start: lazy(() => import("./play-coop")), help: help(coopIntro, false, true),
  },
  {
    id: "haunt-wreck", name: { ko: "침몰", ja: "沈没" }, desc: { ko: "", ja: "" }, icon: Ship, color: "#3d5266", minPlayers: 1, maxPlayers: 4,
    start: lazy(() => import("./play-wreck")),
    help: (el) => {
      const t = helpText();
      helpSection(el, Gamepad2, t.controls, wreckHelp());
      helpSection(el, DoorOpen, t.rules, [wreckIntro().rules]);
    },
  },
];
