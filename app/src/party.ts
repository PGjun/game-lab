import { ROOM_SEATS, type Room } from "@party/net";
import type { TextKey } from "./texts";

/**
 * 파티: 마을에서 곁에 간 사람에게 요청 → 받은 사람이 좋다고 하면 묶인다. 미니게임은 파티끼리.
 * 서버에 남기지 않고 사람끼리 메시지로만 (돈·아이템이 아니라 속일 것이 없다).
 * 파티 목록은 파티장(첫째)이 정해서 알린다.
 */
export type PartyMsg =
  /** 요청 (받는 사람에게) · 답 (요청한 사람에게) */
  | { s: "inv" }
  | { s: "yes" }
  | { s: "no" }
  /** 파티장 → 파티: 지금 파티 (첫째가 파티장, 내가 없으면 빠진 것) */
  | { s: "pty"; m: number[] }
  /** 파티에서 나감 (파티장에게) */
  | { s: "bye" };

const MAX = 8;
/** 보낸 요청은 이만큼만 기다린다 (ms) */
const ASK_WAIT = 20_000;

const isParty = (m: unknown): m is number[] =>
  Array.isArray(m) && m.length <= MAX && m.every((n) => Number.isInteger(n) && n >= 0 && n < ROOM_SEATS) && new Set(m).size === m.length;

export type PartyHooks = {
  /** 받은 요청을 묻는다. 이미 묻는 중이라 못 물으면 false */
  ask(from: number, answer: (yes: boolean) => void): boolean;
  say(key: TextKey): void;
  changed(): void;
};

export function createParty(room: Room, hooks: PartyHooks) {
  let members: number[] = [];
  /** 내가 요청한 자리 → 때 */
  const sent = new Map<number, number>();
  const leader = () => members[0] ?? -1;
  const isLeader = () => members.length > 0 && leader() === room.seat;

  /** 바꾸고 알림. 둘 미만이면 파티 없음 */
  const set = (next: number[]) => {
    const had = members.length > 0;
    members = next.length > 1 ? next : [];
    if (had && !members.length) hooks.say("partyOut");
    hooks.changed();
  };
  /** 파티장: 파티 모두(와 빠진 사람)에게 알림 */
  const announce = (next: number[], also: number[] = []) => {
    const to = [...new Set([...next, ...also])].filter((s) => s !== room.seat);
    if (to.length) room.send({ s: "pty", m: next.length > 1 ? next : [] } satisfies PartyMsg, to);
  };

  return {
    /** 나 포함 파티 자리들 (첫째가 파티장). 없으면 [] */
    members: () => [...members],
    isLeader,
    /** 그 사람에게 요청 (파티가 없거나 내가 파티장일 때) */
    invite(seat: number) {
      if (seat === room.seat || members.includes(seat) || !room.peers.has(seat)) return;
      if ((members.length && !isLeader()) || members.length >= MAX) return;
      const at = sent.get(seat);
      if (at && Date.now() - at < ASK_WAIT) return;
      sent.set(seat, Date.now());
      room.send({ s: "inv" } satisfies PartyMsg, seat);
      hooks.say("partySent");
    },
    /** 파티에서 나감 (파티장이면 해산) */
    leave() {
      if (!members.length) return;
      if (isLeader()) announce([], members);
      else room.send({ s: "bye" } satisfies PartyMsg, leader());
      set([]);
    },
    /** 파티 메시지면 처리하고 true */
    take(m: { s?: unknown }, from: number): boolean {
      const msg = m as PartyMsg;
      if (msg.s === "inv") {
        const answer = (yes: boolean) =>
          room.send({ s: yes && !members.length ? "yes" : "no" } satisfies PartyMsg, from);
        if (members.length || !hooks.ask(from, answer)) answer(false);
      } else if (msg.s === "yes") {
        const at = sent.get(from);
        sent.delete(from);
        if (!at || Date.now() - at > ASK_WAIT * 2) return true;
        if ((members.length && !isLeader()) || members.includes(from) || members.length >= MAX) return true;
        const next = members.length ? [...members, from] : [room.seat, from];
        set(next);
        announce(next);
        hooks.say("partyOn");
      } else if (msg.s === "no") {
        if (sent.delete(from)) hooks.say("partyNo");
      } else if (msg.s === "pty") {
        if (!isParty(msg.m)) return true;
        if (msg.m.includes(room.seat)) {
          // 다른 파티에 있는데 온 것은 무시
          if (msg.m[0] !== from || (members.length && leader() !== from)) return true;
          if (!members.length) hooks.say("partyOn");
          set(msg.m);
        } else if (leader() === from) set([]);
      } else if (msg.s === "bye") {
        if (!isLeader() || !members.includes(from)) return true;
        const next = members.filter((s) => s !== from);
        set(next);
        announce(next);
      } else return false;
      return true;
    },
    /** 방을 나간 사람: 파티장이면 해산, 아니면 빼기 (모두 같은 셈을 한다) */
    peerLeft(seat: number) {
      sent.delete(seat);
      if (!members.includes(seat)) return;
      set(seat === leader() ? [] : members.filter((s) => s !== seat));
    },
  };
}
export type Party = ReturnType<typeof createParty>;
