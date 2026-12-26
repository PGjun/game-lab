import { realDay } from "@party/fish/calendar";
import { liveMail, MAIL_MINE_MAX, type Letter } from "@party/fish/mail";
import { nickKey } from "@party/fish/nick";
import { newCode } from "@party/net/account-code";
import { DurableObject } from "cloudflare:workers";
import { DESK } from "./desk";
import type { Env } from "./index";

/** 마을 씨앗과 태어난 때 */
type VillageData = { seed: number; born: number };
/** 열기 결과 (열쇠가 틀리면 null, 이용 정지면 "banned"): 저장(JSON 글), 서버에 아직 저장 없음, 이 사람에게만 온 우편 */
export type OpenResult = { save: string | null; fresh: boolean; mail: Letter[] } | "banned" | null;
/** 운영자가 보는 것: 저장(JSON 글) · 지금 이름 · 처음 온 때 (적기 전부터 있던 사람은 null) · 이용 정지한 때 · 지금 접속해 있나. 열쇠·계정 코드는 넣지 않는다 */
export type PlayerInfo = { save: string | null; nick: string; joined: number | null; ban: number | null; here: boolean };

const sha256 = async (s: string) => {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

/** 저장에 적힌 닉네임 (없으면 "") */
const nickIn = (save: string | null): string => {
  const nick = save ? (JSON.parse(save) as { nick?: unknown }).nick : "";
  return typeof nick === "string" ? nick : "";
};

/** 한 사람이 쓰는 기기 열쇠 수: 넘으면 가장 오래 안 쓴 기기가 빠진다 */
const MAX_KEYS = 8;
/** 열쇠 h 를 맨 앞으로 (없으면 넣고, 넘치면 맨 뒤를 뺀다) */
const front = (keys: string[], h: string) => [h, ...keys.filter((k) => k !== h)].slice(0, MAX_KEYS);

/**
 * 사람 하나 = Player 하나 (이름: 기기가 만든 id). 저장(돈·가방)과 내 마을(씨앗)을 갖고 있다.
 * 비밀 열쇠(key)를 처음 온 것으로 정해 두고, 다른 열쇠로는 못 연다. 계정 코드로 다른 기기 열쇠를 더할 수 있다 (MAX_KEYS 까지).
 * 한 번에 한 곳만 쓸 수 있다 (lease): 새로 열면 앞서 맡은 방(room)이 남은 저장을 쓰고 그 사람을 내보낸 뒤에 넘긴다.
 * 그래서 새 곳은 늘 마지막 저장을 받고(가방·맵이 어긋나 복사되지 않게), 그 뒤 예전 방의 쓰기는 거절된다.
 */
export class Player extends DurableObject<Env> {
  /** 열기·코드는 하나씩 (앞 방을 비우는 사이에 다른 열기가 끼어들지 않게, 열쇠 목록이 엇갈리지 않게) */
  private turn: Promise<unknown> = Promise.resolve();
  private serial<T>(job: () => Promise<T>): Promise<T> {
    const p = this.turn.then(job);
    this.turn = p.catch(() => {});
    return p;
  }

  /** 기기 열쇠들 (해시, 최근에 쓴 것부터). old: 예전 저장 모양 ("key" 하나) */
  private async keys(): Promise<{ list: string[]; old: boolean }> {
    const list = await this.ctx.storage.get<string[]>("keys");
    if (list) return { list, old: false };
    const one = await this.ctx.storage.get<string>("key");
    return { list: one ? [one] : [], old: one !== undefined };
  }

  private async putKeys(list: string[], old: boolean, more: Record<string, unknown> = {}): Promise<void> {
    await this.ctx.storage.put({ ...more, keys: list });
    if (old) await this.ctx.storage.delete("key");
  }

  private transfer(code: string) {
    return this.env.TRANSFERS.get(this.env.TRANSFERS.idFromName(code));
  }

  /** room: 여는 방(Room id), lease: 그 방이 정한 쓰기 권리 */
  open(key: string, room: string, lease: string): Promise<OpenResult> {
    return this.serial(() => this.openNow(key, room, lease));
  }

  private async openNow(key: string, room: string, lease: string): Promise<OpenResult> {
    const h = await sha256(key);
    const { list, old } = await this.keys();
    if (list.length && !list.includes(h)) return null;
    if ((await this.ctx.storage.get<number>("ban")) !== undefined) return "banned";
    // 앞서 맡은 방이 있으면 남은 저장을 먼저 쓰게 한다 (그동안 그 방이 부르는 store 는 예전 권리로 받아진다)
    const held = await this.ctx.storage.get<string>("lease");
    const heldRoom = await this.ctx.storage.get<string>("room");
    if (held && heldRoom) {
      try {
        await this.env.ROOMS.get(this.env.ROOMS.idFromString(heldRoom)).release(held);
      } catch {
        // 예전 방이 안 받으면 넘어간다 (그 방의 늦은 쓰기는 권리가 바뀌어 거절된다)
      }
    }
    const save = await this.ctx.storage.get<string>("save");
    const next = front(list, h);
    const more: Record<string, unknown> = { lease, room };
    if (save === undefined && (await this.ctx.storage.get<number>("joined")) === undefined) more.joined = Date.now();
    if (old || next.join() !== list.join()) await this.putKeys(next, old, more);
    else await this.ctx.storage.put(more);
    void this.visit();
    return { save: save ?? null, fresh: save === undefined, mail: await this.mail() };
  }

  private visiting = false;
  /** 오늘 처음 열렸으면 운영 책상에 한 번 알린다 (하루에 온 사람 수, desk.ts). 기다리지 않고, 못 알렸으면 다음에 열릴 때 다시 */
  private async visit(): Promise<void> {
    if (this.visiting) return;
    this.visiting = true;
    try {
      const today = realDay(Date.now());
      const seen = await this.ctx.storage.get<number>("seen");
      if (seen === today) return;
      const fresh = seen === undefined && (await this.ctx.storage.get<number>("joined")) !== undefined;
      await this.env.DESKS.get(this.env.DESKS.idFromName(DESK)).visit(today, fresh);
      await this.ctx.storage.put("seen", today);
    } catch {
      // 잠깐 오류
    } finally {
      this.visiting = false;
    }
  }

  /**
   * 계정 코드 (열쇠가 맞을 때만, 아니면 null). 아직 아무도 안 열었으면 이 열쇠가 주인 (open 과 같다).
   * 코드가 없거나 renew 면 새로 만들고, 예전 코드는 못 쓰게 한다. pid: 이 사람 id (코드 찾아보기에 적는다)
   */
  code(pid: string, key: string, renew: boolean): Promise<string | null> {
    return this.serial(async () => {
      const h = await sha256(key);
      const { list, old } = await this.keys();
      if (list.length && !list.includes(h)) return null;
      if (!list.length) await this.putKeys([h], old);
      const had = await this.ctx.storage.get<string>("code");
      if (had && !renew) return had;
      const code = newCode();
      await this.transfer(code).set(pid);
      await this.ctx.storage.put("code", code);
      if (had) await this.transfer(had).clear().catch(() => {});
      return code;
    });
  }

  /** 계정 코드로 새 기기 열쇠를 더한다. 코드는 한 번만 (쓰면 지운다). 맞으면 true */
  redeem(code: string, key: string): Promise<boolean> {
    return this.serial(async () => {
      if ((await this.ctx.storage.get<string>("code")) !== code) return false;
      const { list, old } = await this.keys();
      await this.putKeys(front(list, await sha256(key)), old);
      await this.ctx.storage.delete("code");
      await this.transfer(code).clear().catch(() => {});
      return true;
    });
  }

  /** 저장 쓰기 (지금 이 사람을 맡은 방만). save: JSON 글 */
  async store(lease: string, save: string): Promise<boolean> {
    if ((await this.ctx.storage.get<string>("lease")) !== lease) return false;
    await this.ctx.storage.put("save", save);
    return true;
  }

  /**
   * 이 사람에게만 온 우편 (기간이 남은 것). 저장(save)과 다른 칸에 둔다: 저장은 맡은 방이 통째로 덮어써서 밖에서 넣은 것이 사라진다.
   * 받았는지는 저장 쪽(Save.mail)에만 적는다
   */
  private async mail(): Promise<Letter[]> {
    return liveMail((await this.ctx.storage.get<Letter[]>("mail")) ?? [], Date.now());
  }

  /** 우편이 바뀜: 적고, 접속해 있으면 그 방에 알린다 (못 알려도 다음에 들어올 때 받는다) */
  private async putMail(list: Letter[]): Promise<void> {
    await this.ctx.storage.put("mail", list);
    const lease = await this.ctx.storage.get<string>("lease");
    const room = await this.ctx.storage.get<string>("room");
    if (!lease || !room) return;
    try {
      await this.env.ROOMS.get(this.env.ROOMS.idFromString(room)).mailed(lease, list);
    } catch {
      // 방이 안 받음
    }
  }

  /** 우편 넣기 (우편국 mail.ts 만 부른다). 가득 찼으면 false. 여는 중과 엇갈리지 않게 하나씩 */
  mailIn(letter: Letter): Promise<boolean> {
    return this.serial(async () => {
      const list = await this.mail();
      if (list.length >= MAIL_MINE_MAX) return false;
      await this.putMail([...list, letter]);
      return true;
    });
  }

  /** 우편 거두기 (우편국만 부른다) */
  mailOut(id: string): Promise<void> {
    return this.serial(async () => this.putMail((await this.mail()).filter((l) => l.id !== id)));
  }

  // ---------- 운영자 (운영 책상 desk.ts 만 부른다) ----------
  private async room() {
    const room = await this.ctx.storage.get<string>("room");
    return room ? this.env.ROOMS.get(this.env.ROOMS.idFromString(room)) : null;
  }

  /** 찾아보기. 온 적 없는 사람이면 null. 접속 중이면 마지막 몇 초는 아직 저장에 없을 수 있다 */
  async look(pid: string): Promise<PlayerInfo | null> {
    const save = (await this.ctx.storage.get<string>("save")) ?? null;
    const joined = (await this.ctx.storage.get<number>("joined")) ?? null;
    if (save === null && joined === null) return null;
    const ban = (await this.ctx.storage.get<number>("ban")) ?? null;
    const here = (await (await this.room())?.here(pid).catch(() => false)) ?? false;
    return { save, nick: nickIn(save), joined, ban, here };
  }

  /** 접속해 있으면 남은 저장을 쓰게 하고 내보낸다. 그 뒤 예전 방의 늦은 쓰기는 권리가 없어 거절된다 */
  private async evict(pid: string, code: number, reason: string): Promise<void> {
    await (await this.room())?.out(pid, code, reason).catch(() => {});
    await this.ctx.storage.delete("lease");
  }

  /** 이용 정지·풀기 (정지하면 바로 내보낸다) */
  setBan(pid: string, on: boolean): Promise<boolean> {
    return this.serial(async () => {
      if (on) {
        await this.ctx.storage.put("ban", Date.now());
        await this.evict(pid, 4004, "banned");
      } else await this.ctx.storage.delete("ban");
      return true;
    });
  }

  /**
   * 이름을 비우고 예전 이름은 아무도 못 쓰게 막는다: 기기는 저장에 이름이 없으면 자동 이름을 보낸다 (games/fish/src/nickui.ts).
   * 접속해 있으면 잠깐 끊긴 것처럼 다시 들어온다 (app/src/rejoin.ts). nick: 바꿀 이름 (그사이 바꿨으면 안 한다)
   */
  renick(pid: string, nick: string): Promise<boolean> {
    return this.serial(async () => {
      await this.evict(pid, 4003, "renick");
      const save = await this.ctx.storage.get<string>("save");
      if (!save || nickIn(save) !== nick) return false;
      await this.ctx.storage.put("save", JSON.stringify({ ...JSON.parse(save), nick: "" }));
      await this.env.NICKS.get(this.env.NICKS.idFromName(nickKey(nick))).block(pid);
      return true;
    });
  }

  /** 내 마을 (없으면 새로 만든다) */
  async village(): Promise<VillageData> {
    let v = await this.ctx.storage.get<VillageData>("village");
    if (!v) {
      v = { seed: crypto.getRandomValues(new Uint32Array(1))[0], born: Date.now() };
      await this.ctx.storage.put("village", v);
    }
    return v;
  }
}
