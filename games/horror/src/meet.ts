import { kidColors } from "@party/fish/kid";
import { lastLook, type Look } from "@party/fish/mylook";
import { type GameContext, iconEl } from "@party/ui";
import { X } from "lucide";
import { cleanLook, kidOf, setCast } from "./looks";
import type { Shell } from "./shell";

/**
 * 파티가 같이 시작하기: 저마다 게임을 불러오면 파티장에게 차림과 함께 준비를 알리고, 다 모이면 파티장이 판을 정해 연다.
 * 파티가 없으면 바로 혼자 시작한다. 판을 연 뒤의 메시지는 게임(receive)에게 넘긴다. 서버는 전해 주기만 한다.
 */
type MeetMsg<S> = { k: "ready"; look: Look } | { k: "start"; r: number; s: S; lead: number; looks: Look[] };
export type Wire = { readonly seat: number; send(data: unknown, to?: number): void };
/** 판에 있는 자리 (들어온 순서, 첫째가 파티장) */
export type Seated = { seats: number[] };

export function createMeet<S extends Seated>(ctx: GameContext, sh: Pick<Shell, "get">, waitText: string, on: {
  fresh(seats: number[]): S;
  begin(wire: Wire, round: number, s: S, lead: number): void;
  receive(data: unknown, from: number): void;
  left(seat: number): void;
}) {
  const wire: Wire = { seat: ctx.me, send: (d, to) => { if (ctx.peers().length) ctx.send(d, to); } };
  const mine = cleanLook(lastLook());
  const ready = new Map<number, Look>();
  let peers = ctx.peers();
  const all = () => peers.every((w) => ready.has(w));

  function paint(): void {
    const start = sh.get<HTMLButtonElement>(".hr-start"), alone = !peers.length;
    start.hidden = !ctx.isHost;
    start.disabled = !all();
    sh.get(".hr-wait").textContent = ctx.isHost && all() ? "" : waitText;
    sh.get(".hr-wait").hidden = alone;
    // 다시: 파티장만 누른다
    sh.get(".hr-again").hidden = !ctx.isHost;
    sh.get(".hr-wait2").textContent = ctx.isHost ? "" : waitText;
    sh.get(".hr-wait2").hidden = ctx.isHost;
  }
  function open(r: number, s: S, lead: number, looks: Look[]): void {
    setCast(looks);
    on.begin(wire, r, s, lead);
  }
  if (!ctx.isHost && peers.length) wire.send({ k: "ready", look: mine } satisfies MeetMsg<S>, peers[0]);
  paint();

  return {
    /** 파티장: 새 판 */
    go(): void {
      if (!ctx.isHost || !all()) return;
      const seats = [ctx.me, ...peers], looks = [mine, ...peers.map((w) => ready.get(w)!)];
      const r = Math.floor(Math.random() * 1e9), s = on.fresh(seats);
      wire.send({ k: "start", r, s, lead: ctx.me, looks } satisfies MeetMsg<S>);
      open(r, s, ctx.me, looks);
    },
    take(data: unknown, from: number): void {
      const m = data as MeetMsg<S>;
      if (m?.k === "ready") { if (ctx.isHost) { ready.set(from, cleanLook(m.look)); paint(); } }
      else if (m?.k === "start") {
        if (from !== peers[0] || ctx.isHost || !Array.isArray(m.s?.seats) || !m.s.seats.includes(ctx.me) || !Array.isArray(m.looks)) return;
        open(m.r, m.s, m.lead, m.s.seats.map((_, i) => cleanLook(m.looks[i])));
      } else on.receive(data, from);
    },
    /** 매 프레임: 나간 사람이 있나 (틀이 따로 알려 주지 않는다) */
    watch(): void {
      const now = ctx.peers();
      if (now.length === peers.length) return;
      const gone = peers.filter((w) => !now.includes(w));
      peers = now;
      for (const w of gone) { ready.delete(w); on.left(w); }
      paint();
    },
  };
}

export const dot = (i: number): HTMLElement => {
  const s = document.createElement("i");
  s.className = "hr-dot";
  s.style.background = kidColors(kidOf(i).color)[0];
  return s;
};
/** 무전으로 온 말 한 줄 (넉 줄까지, 잠시 뒤 사라진다) */
export function logLine(sh: Shell, who: number, words: string, fake = false): void {
  const li = document.createElement("li"), log = sh.get(".hr-log");
  if (fake) li.className = "fake";
  li.append(dot(who), words);
  log.append(li);
  while (log.children.length > 4) log.firstElementChild!.remove();
  sh.later(() => li.remove(), 9000);
}
/** 끝 화면: 누가 나갔고 누가 남았나 */
export function endList(sh: Shell, s: { seats: number[]; out: number[]; left: number[] }, t: { wentOut: string; stayed: string; quit: string }): void {
  sh.get(".hr-list").replaceChildren(...(s.seats.length < 2 ? [] : s.seats.map((w, i) => {
    const li = document.createElement("li");
    li.append(dot(i), s.out.includes(w) ? t.wentOut : s.left.includes(w) ? t.quit : t.stayed);
    return li;
  })));
}
export const goneDot = (d: HTMLElement): void => { d.classList.add("gone"); d.append(iconEl(X)); };
