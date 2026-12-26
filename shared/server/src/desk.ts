import { realDay } from "@party/fish/calendar";
import { cleanNick, nickKey } from "@party/fish/nick";
import { DurableObject } from "cloudflare:workers";
import type { Env } from "./index";
import type { PlayerInfo } from "./player";
import { ID_RE } from "./room";

/** 하루: 날짜 번호(calendar.ts 의 realDay, 한국·일본 자정 기준) · 온 사람 수 · 그중 처음 온 사람 수 */
export type DayCount = { day: number; n: number; fresh: number };
/** 운영자가 한 일 한 줄 (nick: 그때 이름) */
export type Act = { at: number; kind: "ban" | "unban" | "renick"; pid: string; nick: string };
export type Person = PlayerInfo & { pid: string };

/** 한 번에 보여 주는 날 수 · 남겨 두는 한 일 수 */
const DAYS_SHOW = 30;
const ACTS_MAX = 200;

/**
 * 운영 책상 (하나만, 이름 DESK): 하루에 온 사람 수, 사람 찾아보기, 닉네임 바꾸게 하기, 이용 정지.
 * 하루 수는 사람 서버(player.ts)가 그날 처음 열릴 때 한 번 알려 온다. 나머지는 운영자 서버(admin.ts)만 부른다: 게임 서버에는 여기로 오는 주소가 없다.
 */
export const DESK = "desk";
export class Desk extends DurableObject<Env> {
  private turn: Promise<unknown> = Promise.resolve();
  /** 하나씩 (한 일 기록이 엇갈리지 않게) */
  private serial<T>(job: () => Promise<T>): Promise<T> {
    const p = this.turn.then(job);
    this.turn = p.catch(() => {});
    return p;
  }

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS days (day INTEGER PRIMARY KEY, n INTEGER NOT NULL, fresh INTEGER NOT NULL)");
  }

  /** 오늘 처음 온 사람 하나 (fresh: 이 게임에 처음) */
  visit(day: number, fresh: boolean): void {
    this.ctx.storage.sql.exec("INSERT INTO days VALUES (?1, 1, ?2) ON CONFLICT (day) DO UPDATE SET n = n + 1, fresh = fresh + ?2", day, fresh ? 1 : 0);
  }

  /** 최근 날들 (오늘부터) · 세기 시작한 뒤 처음 온 사람 모두 */
  days(): { today: number; days: DayCount[]; total: number } {
    const { sql } = this.ctx.storage;
    return {
      today: realDay(Date.now()),
      days: sql.exec<DayCount>("SELECT day, n, fresh FROM days ORDER BY day DESC LIMIT ?", DAYS_SHOW).toArray(),
      total: sql.exec<{ t: number }>("SELECT COALESCE(SUM(fresh), 0) AS t FROM days").one().t,
    };
  }

  private player(pid: string) {
    return this.env.PLAYERS.get(this.env.PLAYERS.idFromName(pid));
  }

  /** 사람 찾아보기 (who: 닉네임 또는 사람 번호). 없으면 null */
  async look(who: unknown): Promise<Person | null> {
    const id = typeof who === "string" ? who.trim() : "";
    const nick = cleanNick(id);
    const pid = ID_RE.test(id) ? id : nick && (await this.env.NICKS.get(this.env.NICKS.idFromName(nickKey(nick))).owner());
    if (!pid) return null;
    const info = await this.player(pid).look(pid);
    return info && { ...info, pid };
  }

  /** 한 일을 먼저 적고 한다: 하다가 오류가 나도 기록에 없는 일은 없게. 안 됐으면(false) 기록을 뺀다 */
  private act(kind: Act["kind"], pid: unknown, job: (p: Person) => Promise<boolean>): Promise<boolean> {
    return this.serial(async () => {
      const p = typeof pid === "string" && ID_RE.test(pid) ? await this.look(pid) : null;
      if (!p) return false;
      const had = await this.acts();
      await this.ctx.storage.put("acts", [{ at: Date.now(), kind, pid: p.pid, nick: p.nick }, ...had].slice(0, ACTS_MAX));
      if (await job(p)) return true;
      await this.ctx.storage.put("acts", had);
      return false;
    });
  }

  /** 닉네임 바꾸게 하기: 지금 이름은 아무도 못 쓰게 막고, 그 사람은 다시 들어오면서 자동 이름을 받는다. nick: 운영자가 본 이름 (그사이 바꿨으면 안 한다) */
  renick(pid: unknown, nick: unknown): Promise<boolean> {
    return this.act("renick", pid, async (p) => !!p.nick && p.nick === nick && this.player(p.pid).renick(p.pid, p.nick));
  }

  /** 이용 정지 (on) · 풀기: 접속해 있으면 바로 내보낸다 */
  async ban(pid: unknown, on: unknown): Promise<boolean> {
    if (typeof on !== "boolean") return false;
    return this.act(on ? "ban" : "unban", pid, async (p) => !!p.ban !== on && this.player(p.pid).setBan(p.pid, on));
  }

  /** 한 일 (새것부터) */
  async acts(): Promise<Act[]> {
    return (await this.ctx.storage.get<Act[]>("acts")) ?? [];
  }
}
