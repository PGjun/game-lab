import { DAY_MS, realDay, realDayStart, realMidnightAfter } from "./calendar";

/**
 * 우편 규칙 (서버와 기기·운영자 서버가 같이 쓴다, DOM 없음). 운영자가 보낸 것만 있다 (유저끼리는 없음).
 * 전체 우편은 한 통만 우편국(shared/server/src/mail.ts)에, 한 사람 우편은 그 사람 Player 에 저장과 따로 둔다.
 * 받은 것은 사람 저장 Save.mail 에 번호만 적는다: 선물과 같은 저장이라 두 번 받거나 선물만 사라지는 일이 없다 (economy.ts 의 takeMail).
 * 매일 우편(전체만)도 우편국에는 한 통이다. 볼 때 mailsAt 이 그날 것 한 통으로 바꾼다 (번호가 날마다 다르다): 보내는 타이머도, 사람마다 넣는 일도 없다.
 */
export type MailText = { ko: string; ja: string };
/**
 * 우편 한 통. at 보낸 때 · until 없어지는 때 (한국·일본 자정). 선물이 없으면(0) 소식만.
 * daily: 매일 우편 (at 첫날이 시작하는 자정 · until 마지막 날이 끝나는 자정). 사람이 받는 것은 mailsAt 이 만든 그날 것이다
 * boxes: 돈상자 수 (없으면 0). 얼마가 나올지는 받을 때 서버가 뽑는다: openBoxes
 */
export type Letter = { id: string; at: number; until: number; title: MailText; body: MailText; coins: number; tickets: number; boxes?: number; daily?: true };
/** 받은 우편 번호 → 그 우편이 없어지는 때 (지나면 잊는다) */
export type MailDone = Record<string, number>;

/** 글자 수 상한 (언어마다) */
export const MAIL_TITLE_MAX = 24;
export const MAIL_BODY_MAX = 500;
/** 며칠 동안 두나 (보낸 날 포함) */
export const MAIL_DAYS_MAX = 30;
/** 매일 우편을 며칠 이어 보내나 */
export const DAILY_DAYS_MAX = 365;
/** 한 통에 넣을 수 있는 선물 */
export const MAIL_COINS_MAX = 100_000;
export const MAIL_TICKETS_MAX = 10;
export const MAIL_BOXES_MAX = 10;
/** 돈상자 하나에서 나오는 돈과 확률(%). 평균 1,000냥 */
export const BOX_ODDS: readonly (readonly [coins: number, percent: number])[] = [[500, 62], [1_000, 24], [2_000, 10], [5_000, 3], [10_000, 1]];
export const BOX_TOP = Math.max(...BOX_ODDS.map(([coins]) => coins));
/** 기간이 남은 우편 수: 전체 · 한 사람 */
export const MAIL_ALL_MAX = 10;
export const MAIL_MINE_MAX = 10;
/** 한 사람이 볼 수 있는 우편 수 (한 번에 받기 상한) */
export const MAIL_MAX = MAIL_ALL_MAX + MAIL_MINE_MAX;
/** 받은 번호를 적어 두는 수 (거둔 우편 몫까지 넉넉히) */
const DONE_MAX = 300;
/** 우편 번호. 매일 우편의 그날 것은 뒤에 -날짜 번호 */
const ID_RE = /^([a-z0-9]{8,24})(?:-(\d{5}))?$/;

/** 운영자가 쓴 것 (확인한 것만). from: 매일 우편의 첫날 (날짜 번호 realDay) */
export type MailDraft = Pick<Letter, "title" | "body" | "coins" | "tickets" | "boxes"> & { days: number; from?: number };
export type MailProblem = "title" | "body" | "coins" | "tickets" | "boxes" | "days" | "from";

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
  const { from, boxes = 0 } = r;
  if (!whole(boxes, 0, MAIL_BOXES_MAX)) return "boxes";
  if (from !== undefined && !whole(from, 10_000, 99_999)) return "from";
  if (!whole(r.days, 1, from === undefined ? MAIL_DAYS_MAX : DAILY_DAYS_MAX)) return "days";
  return { title, body, coins: r.coins, tickets: r.tickets, ...(boxes && { boxes }), days: r.days, ...(from !== undefined && { from }) };
}

export const letterOf = ({ days, from, ...rest }: MailDraft, id: string, now: number): Letter =>
  from === undefined ? { id, at: now, until: realMidnightAfter(now, days), ...rest } : { id, at: realDayStart(from), until: realDayStart(from + days), ...rest, daily: true };

/** 매일 우편의 그날 것 번호 */
export const dailyId = (id: string, day: number): string => `${id}-${day}`;
/** 번호 → 우편국의 우편 번호 · 매일 우편이면 며칠 것인지 */
export function splitId(id: string): { id: string; day: number | null } {
  const m = ID_RE.exec(id);
  return { id: m?.[1] ?? id, day: m?.[2] ? Number(m[2]) : null };
}
/** 지금 사람이 받을 수 있는 우편: 매일 우편은 오늘 것 한 통으로 (오늘 자정까지, 첫날 전이면 없음) */
export const mailsAt = (list: readonly Letter[], now: number): Letter[] =>
  liveMail(list, now).flatMap(({ daily, ...l }) => {
    if (!daily) return [l];
    const day = realDay(now);
    return now < l.at ? [] : [{ ...l, id: dailyId(l.id, day), at: realDayStart(day), until: realDayStart(day + 1) }];
  });

/** 기간이 안 끝난 우편 (매일 우편은 우편국에 있는 그대로) */
export const liveMail = (list: readonly Letter[], now: number): Letter[] => list.filter((l) => l.until > now);
export const hasGift = (l: Letter): boolean => l.coins > 0 || l.tickets > 0 || !!l.boxes;
/** 돈상자 n개를 열어 나온 돈 (서버만). rnd 는 0 이상 1 미만 */
export function openBoxes(n: number, rnd: () => number): number {
  let sum = 0;
  for (let i = 0; i < n; i++) {
    let r = rnd() * 100;
    sum += BOX_ODDS.find(([, percent]) => (r -= percent) < 0)?.[0] ?? BOX_ODDS[0][0];
  }
  return sum;
}
/** 남은 날 (1 = 오늘까지) */
export const mailDays = (l: Letter, now: number): number => Math.max(1, Math.ceil((l.until - now) / DAY_MS));

/** 저장에서 읽기 (서버 저장에서만). 넘치면 먼저 없어질 것부터 잊는다 */
export function loadMailDone(v: unknown): MailDone {
  if (!v || typeof v !== "object") return {};
  const ok = Object.entries(v).filter((e): e is [string, number] => ID_RE.test(e[0]) && Number.isSafeInteger(e[1]) && e[1] > 0);
  return Object.fromEntries(ok.sort((a, b) => b[1] - a[1]).slice(0, DONE_MAX));
}
