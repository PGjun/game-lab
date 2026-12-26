import { DAY_MS, realDay, realDayStart } from "@party/fish/calendar";
import { letterOf, liveMail, MAIL_ALL_MAX, parseDraft, splitId, type Letter, type MailProblem } from "@party/fish/mail";
import { cleanNick, nickKey } from "@party/fish/nick";
import { DurableObject } from "cloudflare:workers";
import type { Env } from "./index";

/** 보낸 기록 한 줄. to: 닉네임 (null 전체) · pid: 그 사람 · back: 거둠 */
export type Sent = { letter: Letter; to: string | null; pid?: string; back?: true };
/** 우편 하나를 받은(선물이 없으면 읽은) 사람 · 받은 때. 매일 우편은 그날 것 번호 */
export type Claim = { id: string; pid: string; at: number };
/** 한 사람에게 간 우편 (got: 받은 때, null 아직. 매일 우편은 마지막으로 받은 때) */
export type SentTo = { letter: Letter; back?: true; got: number | null };
export type SendResult = { ok: true } | { ok: false; why: MailProblem | "nick" | "full" | "gone" };

/** 남겨 두는 보낸 기록 수 */
const LOG_MAX = 200;
/** 한 사람 것으로 보여 주는 우편 수 */
const MINE_SHOW = 40;

/** 지금 나가고 있는(또는 기다리는) 매일 우편 */
const runs = (s: Sent, now: number) => !!s.letter.daily && !s.back && s.letter.until > now;

/**
 * 우편국 (하나만, 이름 MAIL_OFFICE): 전체 우편과 보낸 기록을 둔다. 한 사람 우편은 그 사람 Player 에 넣는다.
 * 보내기·거두기·기록은 운영자 서버(admin.ts)만 부른다: 게임 서버(index.ts)에는 여기로 오는 주소가 없다.
 * 방은 list (사람이 들어올 때와 가끔)와 claimed (받은 것을 모아서)만 부른다 (room.ts).
 * 받은 사람 기록은 표 claims (사람마다 한 줄), 우편마다 수는 counts 에 따로 센다: 볼 때 다 세지 않게. 기록(LOG_MAX)에서 밀려나면 같이 지운다.
 * 매일 우편은 날이 바뀌어도 사람마다 한 줄 (마지막으로 받은 때만), counts 는 모두 몇 번, 날마다 몇 명은 dailies 에.
 * 보여 주기만 하는 것이라 선물 지급(economy.ts 의 takeMail)과 상관없다: 못 적어도 선물은 그대로다.
 */
export const MAIL_OFFICE = "office";
export class Mail extends DurableObject<Env> {
  /** 하나씩 (두 번 눌러도 기록과 목록이 엇갈리지 않게) */
  private turn: Promise<unknown> = Promise.resolve();
  private serial<T>(job: () => Promise<T>): Promise<T> {
    const p = this.turn.then(job);
    this.turn = p.catch(() => {});
    return p;
  }

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS counts (id TEXT PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID");
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS claims (id TEXT, pid TEXT, at INTEGER NOT NULL, PRIMARY KEY (id, pid)) WITHOUT ROWID");
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS dailies (id TEXT, day INTEGER, n INTEGER NOT NULL, PRIMARY KEY (id, day)) WITHOUT ROWID");
  }

  /** 기간이 남은 전체 우편 */
  async list(): Promise<Letter[]> {
    return liveMail((await this.ctx.storage.get<Letter[]>("all")) ?? [], Date.now());
  }

  private async sent(): Promise<Sent[]> {
    return (await this.ctx.storage.get<Sent[]>("log")) ?? [];
  }

  /** 보낸 기록 (나가고 있는 매일 우편 먼저, 그다음 새것부터). n: 받은 사람 수 (매일 우편은 받은 횟수) · today: 매일 우편을 오늘 받은 사람 수 */
  async log(): Promise<(Sent & { n: number; today: number })[]> {
    const { sql } = this.ctx.storage;
    const now = Date.now();
    const byId = (rows: { id: string; n: number }[]) => new Map(rows.map((r) => [r.id, r.n]));
    const n = byId(sql.exec<{ id: string; n: number }>("SELECT id, n FROM counts").toArray());
    const log = await this.sent();
    const today = byId(log.filter((s) => s.letter.daily).flatMap((s) => sql.exec<{ id: string; n: number }>("SELECT id, n FROM dailies WHERE id = ? AND day = ?", s.letter.id, realDay(now)).toArray()));
    return log.map((s) => ({ ...s, n: n.get(s.letter.id) ?? 0, today: today.get(s.letter.id) ?? 0 })).sort((a, b) => Number(runs(b, now)) - Number(runs(a, now)));
  }

  /** 방이 모아서 알린다: 이 사람들이 받았다 (같은 것이 두 번 와도 한 번만 센다) */
  claimed(list: Claim[]): void {
    const { sql } = this.ctx.storage;
    this.ctx.storage.transactionSync(() => {
      const more = new Map<string, number>();
      for (const c of list) {
        // 기록에 남은 우편만 (counts 에 있는 것). 매일 우편은 그날보다 먼저 받은 줄이 있으면 고쳐 쓴다
        const { id, day } = splitId(c.id);
        const from = day === null ? 0 : realDayStart(day);
        const at = day === null ? c.at : Math.min(c.at, from + DAY_MS - 1);
        const r = sql.exec("INSERT INTO claims SELECT id, ?2, ?3 FROM counts WHERE id = ?1 ON CONFLICT DO UPDATE SET at = excluded.at WHERE at < ?4 RETURNING id", id, c.pid, at, from).toArray();
        if (r.length) more.set(c.id, (more.get(c.id) ?? 0) + 1);
      }
      for (const [key, n] of more) {
        const { id, day } = splitId(key);
        sql.exec("UPDATE counts SET n = n + ?2 WHERE id = ?1", id, n);
        if (day !== null) sql.exec("INSERT INTO dailies VALUES (?1, ?2, ?3) ON CONFLICT DO UPDATE SET n = n + excluded.n", id, day, n);
      }
    });
  }

  /** 이 사람에게 간 우편 (전체 + 이 사람 것, 새것부터) */
  async sentTo(pid: string): Promise<SentTo[]> {
    const now = Date.now();
    const mine = (await this.sent()).filter((s) => s.to === null || s.pid === pid);
    return [...mine.filter((s) => runs(s, now)), ...mine.filter((s) => !runs(s, now))].slice(0, MINE_SHOW).map(({ letter, back }) => {
      const r = this.ctx.storage.sql.exec<{ at: number }>("SELECT at FROM claims WHERE id = ? AND pid = ?", letter.id, pid).toArray();
      return { letter, ...(back && { back }), got: r[0]?.at ?? null };
    });
  }

  /** 받은 사람 기록을 버린다 */
  private forget(ids: string[]): void {
    for (const id of ids) {
      this.ctx.storage.sql.exec("DELETE FROM claims WHERE id = ?", id);
      this.ctx.storage.sql.exec("DELETE FROM counts WHERE id = ?", id);
      this.ctx.storage.sql.exec("DELETE FROM dailies WHERE id = ?", id);
    }
  }

  private player(pid: string) {
    return this.env.PLAYERS.get(this.env.PLAYERS.idFromName(pid));
  }

  /** 보내기. to: 닉네임 (null 이면 모두에게). 매일 우편은 모두에게만, 오늘부터 */
  send(draft: unknown, to: unknown): Promise<SendResult> {
    return this.serial(async () => {
      const d = parseDraft(draft);
      if (typeof d === "string") return { ok: false, why: d };
      const now = Date.now();
      if (d.from !== undefined && (to !== null || d.from < realDay(now))) return { ok: false, why: "from" };
      const letter = letterOf(d, newId(now), now);
      const log = await this.sent();
      // 넘치면 끝난 것 중 가장 오래된 기록부터 버린다 (나가고 있는 것은 멈출 수 있게 남긴다)
      const over = log.length < LOG_MAX ? -1 : Math.max(0, log.map((s) => !!s.back || s.letter.until <= now).lastIndexOf(true));
      const keep = (sent: Sent) => [sent, ...log.filter((_, i) => i !== over)];
      /** 보냈다: 받은 사람을 셀 준비 (보내기 전에), 밀려난 기록은 버린다 (보낸 뒤에) */
      const open = () => this.ctx.storage.sql.exec("INSERT INTO counts VALUES (?, 0)", letter.id);
      const drop = () => this.forget(log.filter((_, i) => i === over).map((s) => s.letter.id));
      if (to === null) {
        const all = await this.list();
        if (all.length >= MAIL_ALL_MAX) return { ok: false, why: "full" };
        open();
        await this.ctx.storage.put({ all: [...all, letter], log: keep({ letter, to: null }) });
        drop();
        return { ok: true };
      }
      const nick = cleanNick(to);
      const pid = nick && (await this.env.NICKS.get(this.env.NICKS.idFromName(nickKey(nick))).owner());
      if (!nick || !pid) return { ok: false, why: "nick" };
      // 기록을 먼저: 넣다가 오류가 나도 보낸 것이 기록에 없는 일은 없게 (기록에서 거둘 수 있다)
      open();
      await this.ctx.storage.put("log", keep({ letter, to: nick, pid }));
      if (await this.player(pid).mailIn(letter)) {
        drop();
        return { ok: true };
      }
      await this.ctx.storage.put("log", log);
      this.forget([letter.id]);
      return { ok: false, why: "full" };
    });
  }

  /** 매일 우편 고치기 (글·선물·끝나는 날). 번호와 첫날은 그대로라 오늘 이미 받은 사람은 내일부터 바뀐 것을 받는다 */
  edit(id: unknown, draft: unknown): Promise<SendResult> {
    return this.serial(async () => {
      const d = parseDraft(draft);
      if (typeof d === "string") return { ok: false, why: d };
      const now = Date.now();
      const log = await this.sent();
      const sent = log.find((s) => s.letter.id === id);
      if (!sent || !runs(sent, now)) return { ok: false, why: "gone" };
      const letter = letterOf({ ...d, from: realDay(sent.letter.at) }, sent.letter.id, now);
      if (letter.until <= now) return { ok: false, why: "days" };
      sent.letter = letter;
      const all = (await this.list()).map((l) => (l.id === id ? letter : l));
      await this.ctx.storage.put({ all, log });
      return { ok: true };
    });
  }

  /** 거두기: 아직 안 받은 사람은 못 받게 된다 (받은 선물은 그대로) */
  recall(id: unknown): Promise<boolean> {
    return this.serial(async () => {
      const log = await this.sent();
      const sent = log.find((s) => s.letter.id === id);
      if (!sent || sent.back) return false;
      if (sent.pid) await this.player(sent.pid).mailOut(sent.letter.id);
      sent.back = true;
      const all = (await this.list()).filter((l) => l.id !== id);
      await this.ctx.storage.put({ all, log });
      return true;
    });
  }
}

const newId = (now: number) => now.toString(36) + [...crypto.getRandomValues(new Uint8Array(6))].map((b) => (b % 36).toString(36)).join("");
