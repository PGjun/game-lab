/**
 * 운영자 서버: 우편 · 유저 · 하루 숫자. 게임과 따로 띄우는 Worker (wrangler.admin.jsonc)라 게임 서버에는 이 주소가 없다.
 * 화면은 shared/server/admin/ 의 파일이 그대로 나가고, /api/* 만 여기로 온다. 셈과 저장은 게임 서버의 우편국(mail.ts)·운영 책상(desk.ts)이 한다.
 *   POST /api/send   {draft, to}  우편 보내기 (to: 닉네임, null 이면 모두에게)
 *   POST /api/log                 보낸 기록 (받은 사람 수도)
 *   POST /api/edit   {id, draft}  매일 우편 고치기
 *   POST /api/recall {id}         우편 거두기 (매일 우편은 멈추기)
 *   POST /api/look   {who}        사람 찾아보기 (닉네임 또는 사람 번호). 보기만: 저장을 고치는 주소는 없다
 *   POST /api/renick {pid, nick}  닉네임 바꾸게 하기
 *   POST /api/ban    {pid, on}    이용 정지·풀기
 *   POST /api/acts                닉네임·정지 기록
 *   POST /api/days                하루 숫자
 * 모든 요청에 비밀번호(Authorization: Bearer …)가 있어야 한다. 비밀번호는 코드에 없고 Cloudflare 비밀값 ADMIN_KEY 에만 둔다.
 * 쿠키를 안 쓰고 다른 주소에서 읽게 하지도 않아, 다른 사이트가 대신 보낼 수 없다.
 */
import { realDay, realDayStart } from "@party/fish/calendar";
import { dailyId } from "@party/fish/mail";
import { saveView } from "@party/fish/saveview";
import { DESK, type Desk } from "./desk";
import { MAIL_OFFICE, type Mail } from "./mail";

interface AdminEnv {
  MAILS: DurableObjectNamespace<Mail>;
  DESKS: DurableObjectNamespace<Desk>;
  ADMIN_KEY?: string;
}

/** 이보다 짧은 비밀번호는 안 받는다 (찍어 맞히지 못하게) */
const KEY_MIN = 24;
/** 요청 글 최대 크기 (글자) */
const BODY_MAX = 8000;

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const digest = (s: string) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
/** 걸린 시간으로 글자를 알아낼 수 없게 해시끼리 견준다 */
const same = async (a: string, b: string) => crypto.subtle.timingSafeEqual(await digest(a), await digest(b));

export default {
  async fetch(req: Request, env: AdminEnv): Promise<Response> {
    if (!env.ADMIN_KEY || env.ADMIN_KEY.length < KEY_MIN) return reply({ error: "no-key" }, 503);
    // 머리글에는 영문만 실려서 기기가 바꿔 보낸다
    if (!(await same(req.headers.get("Authorization") ?? "", `Bearer ${encodeURIComponent(env.ADMIN_KEY)}`))) return reply({ error: "auth" }, 401);
    if (req.method !== "POST") return reply({ error: "method" }, 405);
    const text = await req.text();
    if (text.length > BODY_MAX) return reply({ error: "size" }, 413);
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(text) ?? {};
    } catch {
      return reply({ error: "json" }, 400);
    }
    const office = env.MAILS.get(env.MAILS.idFromName(MAIL_OFFICE));
    const desk = env.DESKS.get(env.DESKS.idFromName(DESK));
    switch (new URL(req.url).pathname) {
      case "/api/log":
        return reply({ log: await office.log(), now: Date.now() });
      case "/api/send":
        return reply(await office.send(body.draft, body.to));
      case "/api/edit":
        return reply(await office.edit(body.id, body.draft));
      case "/api/recall":
        return reply({ ok: await office.recall(body.id) });
      case "/api/look":
        return reply({ person: await person(office, desk, body.who), now: Date.now() });
      case "/api/renick":
        return reply({ ok: await desk.renick(body.pid, body.nick) });
      case "/api/ban":
        return reply({ ok: await desk.ban(body.pid, body.on) });
      case "/api/acts":
        return reply({ acts: await desk.acts() });
      case "/api/days":
        return reply(await desk.days());
    }
    return reply({ error: "path" }, 404);
  },
} satisfies ExportedHandler<AdminEnv>;

/** 화면에 보일 한 사람: 저장은 읽을 글로 바꾸고, 우편은 받았는지까지 (받은 기록을 못 적었어도 저장에 받은 표시가 있으면 받은 것, 매일 우편은 오늘 것) */
async function person(office: DurableObjectStub<Mail>, desk: DurableObjectStub<Desk>, who: unknown) {
  const p = await desk.look(who);
  if (!p) return null;
  const { save, ...rest } = p;
  const raw = save ? (JSON.parse(save) as { mail?: Record<string, number> }) : null;
  const today = realDay(Date.now());
  const mail = (await office.sentTo(p.pid)).map((s) => {
    const { id, daily } = s.letter;
    return { ...s, done: (s.got !== null && (!daily || s.got >= realDayStart(today))) || Object.hasOwn(raw?.mail ?? {}, daily ? dailyId(id, today) : id) };
  });
  return { ...rest, mail, view: raw && saveView(raw) };
}
