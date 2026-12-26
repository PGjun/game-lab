import { DAY_MS, realMidnightAfter } from "./calendar";

/**
 * 우편 규칙 (서버와 기기·운영자 서버가 같이 쓴다, DOM 없음). 운영자가 보낸 것만 있다 (유저끼리는 없음).
 * 전체 우편은 한 통만 우편국(shared/server/src/mail.ts)에, 한 사람 우편은 그 사람 Player 에 저장과 따로 둔다.
 * 받은 것은 사람 저장 Save.mail 에 번호만 적는다: 선물과 같은 저장이라 두 번 받거나 선물만 사라지는 일이 없다 (economy.ts 의 takeMail).
 */
export type MailText = { ko: string; ja: string };
/** 우편 한 통. at 보낸 때 · until 없어지는 때 (한국·일본 자정). 선물이 없으면(0) 소식만 */
export type Letter = { id: string; at: number; until: number; title: MailText; body: MailText; coins: number; tickets: number };
/** 받은 우편 번호 → 그 우편이 없어지는 때 (지나면 잊는다) */
export type MailDone = Record<string, number>;

/** 글자 수 상한 (언어마다) */
export const MAIL_TITLE_MAX = 24;
export const MAIL_BODY_MAX = 500;
/** 며칠 동안 두나 (보낸 날 포함) */
export const MAIL_DAYS_MAX = 30;
/** 한 통에 넣을 수 있는 선물 */
export const MAIL_COINS_MAX = 100_000;
export const MAIL_TICKETS_MAX = 10;
/** 기간이 남은 우편 수: 전체 · 한 사람 */
export const MAIL_ALL_MAX = 10;
export const MAIL_MINE_MAX = 10;
/** 한 사람이 볼 수 있는 우편 수 (한 번에 받기 상한) */
export const MAIL_MAX = MAIL_ALL_MAX + MAIL_MINE_MAX;
/** 받은 번호를 적어 두는 수 (거둔 우편 몫까지 넉넉히) */
const DONE_MAX = 300;
const ID_RE = /^[a-z0-9]{8,24}$/;

/** 운영자가 쓴 것 (확인한 것만) */
export type MailDraft = Pick<Letter, "title" | "body" | "coins" | "tickets"> & { days: number };
export type MailProblem = "title" | "body" | "coins" | "tickets" | "days";

const clean = (v: unknown, max: number): string | null => {
  if (typeof v !== "string") return null;
  const s = v.replace(/\r\n?/g, "\n").replace(/[^\P{C}\n]/gu, "").trim();
  return [...s].length <= max ? s : null;
};
/** 두 언어 글: 한국어는 꼭, 일본어가 비면 한국어로 */
const cleanText = (v: unknown, max: number): MailText | null => {
  const r = (v ?? {}) as Partial<Record<keyof MailText, unknown>>;
  const ko = clean(r.ko, max);
  const ja = clean(r.ja ?? "", max);
  return ko && ja !== null ? { ko, ja: ja || ko } : null;
};
const whole = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

/** 받은 값 → 보낼 수 있는 우편 (안 되면 어디가 문제인지) */
export function parseDraft(v: unknown): MailDraft | MailProblem {
  const r = (v ?? {}) as Partial<Record<keyof MailDraft, unknown>>;
  const title = cleanText(r.title, MAIL_TITLE_MAX);
  if (!title || /\n/.test(title.ko + title.ja)) return "title";
  const body = cleanText(r.body, MAIL_BODY_MAX);
  if (!body) return "body";
  if (!whole(r.coins, 0, MAIL_COINS_MAX)) return "coins";
  if (!whole(r.tickets, 0, MAIL_TICKETS_MAX)) return "tickets";
  if (!whole(r.days, 1, MAIL_DAYS_MAX)) return "days";
  return { title, body, coins: r.coins, tickets: r.tickets, days: r.days };
}

export const letterOf = ({ days, ...rest }: MailDraft, id: string, now: number): Letter => ({ id, at: now, until: realMidnightAfter(now, days), ...rest });

export const liveMail = (list: readonly Letter[], now: number): Letter[] => list.filter((l) => l.until > now);
export const hasGift = (l: Letter): boolean => l.coins > 0 || l.tickets > 0;
/** 남은 날 (1 = 오늘까지) */
export const mailDays = (l: Letter, now: number): number => Math.max(1, Math.ceil((l.until - now) / DAY_MS));

/** 저장에서 읽기 (서버 저장에서만). 넘치면 먼저 없어질 것부터 잊는다 */
export function loadMailDone(v: unknown): MailDone {
  if (!v || typeof v !== "object") return {};
  const ok = Object.entries(v).filter((e): e is [string, number] => ID_RE.test(e[0]) && Number.isSafeInteger(e[1]) && e[1] > 0);
  return Object.fromEntries(ok.sort((a, b) => b[1] - a[1]).slice(0, DONE_MAX));
}
