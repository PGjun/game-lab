import { realDay } from "../src/calendar";
import { BOX_HOLD, BOX_KINDS, BOX_ODDS, BOX_TOP, drawCoins, MONEY_BOX } from "../src/boxes";
import { bagUsed, canOpenBox, COINS_MAX, freshSave, importSave, loadedSave, openBox, takeMail, useUsed } from "../src/economy";
import { TICKETS_MAX } from "../src/gacha";
import { letterOf, MAIL_BOXES_MAX, dailyId, DAILY_DAYS_MAX, liveMail, loadMailDone, MAIL_BODY_MAX, MAIL_COINS_MAX, MAIL_DAYS_MAX, MAIL_MAX, MAIL_TICKETS_MAX, MAIL_TITLE_MAX, mailDays, mailsAt, parseDraft, splitId, type Letter } from "../src/mail";
import { saveView } from "../src/saveview";
import { DECOS } from "../src/shop";
import { DECO_KINDS } from "../src/decos";
import { createVillage, type Out } from "../src/village";
import { SPAWN } from "../src/world";

/** 우편 검사 (check-map.ts 가 부른다): 쓴 글 확인·상한 · 기간 · 두 번 못 받음 · 남의 것·지난 것 거절 · 저장 */
export function checkMail(check: (name: string, ok: boolean, detail?: string) => void): void {
  const DAY = 86_400_000;
  const base = { title: { ko: "선물", ja: "" }, body: { ko: "글\n둘째 줄", ja: "" }, coins: 100, tickets: 1, days: 7 };
  const good = parseDraft(base);
  check("우편: 일본어가 비면 한국어로, 줄바꿈은 그대로", typeof good === "object" && good.title.ja === "선물" && good.body.ja === "글\n둘째 줄");
  const bad: [string, unknown][] = [
    ["title", { ...base, title: { ko: "" } }], ["title", { ...base, title: { ko: "가".repeat(MAIL_TITLE_MAX + 1) } }], ["title", { ...base, title: { ko: "가\n나" } }],
    ["body", { ...base, body: { ko: " " } }], ["body", { ...base, body: { ko: "글", ja: "가".repeat(MAIL_BODY_MAX + 1) } }],
    ["coins", { ...base, coins: MAIL_COINS_MAX + 1 }], ["coins", { ...base, coins: -1 }], ["coins", { ...base, coins: 1.5 }], ["coins", { ...base, coins: null }],
    ["tickets", { ...base, tickets: MAIL_TICKETS_MAX + 1 }], ["boxes", { ...base, boxes: MAIL_BOXES_MAX + 1 }], ["boxes", { ...base, boxes: "1" }], ["days", { ...base, days: 0 }], ["days", { ...base, days: MAIL_DAYS_MAX + 1 }], ["title", null],
  ];
  check("우편: 비었거나 상한을 넘은 것은 못 보낸다", bad.every(([why, d]) => parseDraft(d) === why));

  const now = Date.UTC(2026, 11, 23, 3); // 한국 12월 23일 낮 12시
  const make = (id: string, more: object = {}): Letter => letterOf({ ...(parseDraft({ ...base, ...more }) as Exclude<ReturnType<typeof parseDraft>, string>) }, id, now);
  const today = make("aaaaaaaa", { days: 1 });
  check("우편: 기간은 한국 자정까지 (1일 = 오늘까지)", today.until === Date.UTC(2026, 11, 23, 15) && mailDays(today, now) === 1 && mailDays(make("aaaaaaab"), now) === 7 &&
    liveMail([today], today.until - 1).length === 1 && liveMail([today], today.until).length === 0);

  const s = { ...freshSave(), coins: 0, tickets: 0 };
  check("우편: 한 번만 받는다", takeMail(s, today) === "ok" && takeMail(s, today) === "done" && s.coins === 100 && s.tickets === 1);
  const rich = { ...freshSave(), coins: COINS_MAX, tickets: 0 };
  const many = { ...freshSave(), coins: 0, tickets: TICKETS_MAX };
  check("우편: 상한을 넘으면 안 받고 남겨 둔다", takeMail(rich, today) === "full" && takeMail(many, today) === "full" && many.coins === 0 && !Object.keys(rich.mail).length && !Object.keys(many.mail).length);
  const back = loadedSave(JSON.parse(JSON.stringify(s)));
  check("우편: 받은 번호는 서버 저장에서만 돌아온다", back.mail.aaaaaaaa === today.until && !Object.keys(importSave(s).mail).length && !Object.keys(loadMailDone({ x: 1, bbbbbbbb: "1", cccccccc: -1 })).length);

  // 돈상자
  check("돈상자: 확률을 더하면 100%, 평균 1,000냥", BOX_ODDS.reduce((a, [, p]) => a + p, 0) === 100 && BOX_ODDS.reduce((a, [c, p]) => a + c * p, 0) === 100_000);
  const tally = new Map<number, number>();
  for (let i = 0; i < 100; i++) tally.set(drawCoins(() => i / 100), (tally.get(drawCoins(() => i / 100)) ?? 0) + 1);
  check("돈상자: 표에 적은 확률대로 나온다", BOX_ODDS.every(([c, p]) => tally.get(c) === p) && tally.size === BOX_ODDS.length, JSON.stringify([...tally]));
  const boxed = make("boxedbox", { coins: 0, tickets: 0, boxes: 2 });
  const opener = { ...freshSave(), coins: 0 };
  check("돈상자: 우편으로 받으면 가방에 쌓이고 (칸은 안 쓴다) 한 번만", takeMail(opener, boxed) === "ok" && takeMail(opener, boxed) === "done" && opener.boxes[MONEY_BOX] === 2 && opener.coins === 0 && bagUsed(opener) === 0 && useUsed(opener) === 0);
  const crowded = { ...freshSave(), boxes: [BOX_HOLD - 1] };
  check("돈상자: 상한을 넘으면 우편에 남겨 둔다", takeMail(crowded, boxed) === "full" && crowded.boxes[MONEY_BOX] === BOX_HOLD - 1 && !Object.keys(crowded.mail).length);
  check("돈상자: 하나씩 열리고 없으면 못 연다", openBox(opener, MONEY_BOX, () => 0.999) === BOX_TOP && openBox(opener, MONEY_BOX, () => 0) === BOX_ODDS[0][0] && openBox(opener, MONEY_BOX) === null && opener.coins === BOX_TOP + BOX_ODDS[0][0] && opener.boxes[MONEY_BOX] === 0);
  const near = { ...freshSave(), coins: COINS_MAX - BOX_TOP + 1, boxes: [1] };
  check("돈상자: 가장 큰 돈이 안 들어가면 안 연다 (다시 뽑기 막기)", !canOpenBox(near, MONEY_BOX) && openBox(near, MONEY_BOX, () => 0) === null && near.boxes[MONEY_BOX] === 1);
  check("돈상자: 저장에서 돌아오고, 예전 저장·이상한 값은 0, 옛 기기 저장에서는 안 받는다",
    loadedSave({ ...freshSave(), boxes: [3] }).boxes.join() === "3" && loadedSave({}).boxes.length === BOX_KINDS.length && loadedSave({ boxes: [-1] }).boxes[MONEY_BOX] === 0 && importSave({ ...freshSave(), boxes: [3] }).boxes[MONEY_BOX] === 0);
  check("돈상자: 없는 우편은 칸이 안 생긴다 (예전 운영자 화면 글도 그대로)", !("boxes" in make("noboxbox")) && !("boxes" in make("noboxbox", { boxes: 0 })));

  // 서버 심판
  const v = createVillage({ seed: 1, born: 0 }, new Map());
  v.join(0, { ...freshSave(), coins: 0, tickets: 0 }, false, now, SPAWN[0]);
  v.join(1, { ...freshSave(), coins: 0, tickets: 0 }, false, now, SPAWN[1]);
  const all = make("allallal");
  const mine = make("minemine", { coins: 5, tickets: 0 });
  const listOf = (o: Out[], seat: number) => o.flatMap((x) => (x.to === seat && x.m.k === "mails" ? x.m.mails.map((l) => l.id) : [])).join();
  const told = v.mailAll([all], now);
  check("우편: 전체 우편은 들어와 있는 모두에게, 그대로면 다시 안 보낸다", listOf(told, 0) === "allallal" && listOf(told, 1) === "allallal" && !v.mailAll([all], now).length);
  const own = v.mailMine(0, [mine], now);
  check("우편: 한 사람 우편은 그 사람에게만", listOf(own, 0) === "allallal,minemine" && own.every((o) => o.to === 0));
  const not = (o: Out[], why: string) => o.some((x) => x.m.k === "no" && x.m.why === why);
  check("우편: 남의 우편·없는 우편은 못 받는다", not(v.take(1, { k: "mail", ids: ["minemine", "nopenope"] }, now), "gone") && v.saveOf(1)!.coins === 0);
  check("우편: 이상한 요청은 거절", not(v.take(0, { k: "mail", ids: "minemine" as never }, now), "bad") && not(v.take(0, { k: "mail", ids: Array(MAIL_MAX + 1).fill("minemine") }, now), "bad"));
  v.take(0, { k: "mail", ids: ["allallal", "minemine", "minemine"] }, now);
  v.take(0, { k: "mail", ids: ["allallal", "minemine"] }, now + 1000);
  check("우편: 모두 받기, 다시 눌러도 한 번만", v.saveOf(0)!.coins === 105 && v.saveOf(0)!.tickets === 1);
  const bv = createVillage({ seed: 1, born: 0 }, new Map());
  bv.join(0, { ...freshSave(), coins: 0 }, false, now, SPAWN[0]);
  bv.mailAll([boxed], now);
  bv.take(0, { k: "mail", ids: ["boxedbox"] }, now);
  const bo = bv.take(0, { k: "box", kind: MONEY_BOX }, now);
  const said = bo.flatMap((o) => (o.to === 0 && o.m.k === "box" ? [o.m.coins] : []));
  check("돈상자: 나온 돈을 연 사람에게만, 저장보다 먼저 알린다", said.length === 1 && said[0] === bv.saveOf(0)!.coins && bv.saveOf(0)!.boxes[MONEY_BOX] === 1 && bo.every((o) => o.to === 0) && bo.findIndex((o) => o.m.k === "box") < bo.findIndex((o) => o.m.k === "save"));
  check("돈상자: 없는 종류·이상한 번호는 거절", [1, -1, 0.5, "0x", null, "length", undefined].every((kind) => not(bv.take(0, { k: "box", kind: kind as number }, now), "bad")) && bv.saveOf(0)!.boxes[MONEY_BOX] === 1 && bv.saveOf(0)!.boxes.length === BOX_KINDS.length);
  check("우편: 기간이 지나면 못 받는다", not(v.take(1, { k: "mail", ids: ["allallal"] }, now + 8 * DAY), "gone") && v.saveOf(1)!.coins === 0);
  v.mailAll([], now);
  check("우편: 거둔 우편은 못 받는다", not(v.take(1, { k: "mail", ids: ["allallal"] }, now), "gone"));

  // 매일 우편: 23일부터 이틀
  const day = realDay(now);
  const night = Date.UTC(2026, 11, 23, 15); // 한국 24일 0시
  const daily = make("dailyone", { days: 2, from: day, coins: 10, tickets: 0 });
  const at = (t: number) => mailsAt([daily], t).map((l) => l.id).join();
  check("매일 우편: 그날 것 한 통, 자정에 다음 날 것으로, 기간이 지나면 없다",
    at(now) === dailyId("dailyone", day) && at(night - 1) === at(now) && at(night) === dailyId("dailyone", day + 1) && at(night + DAY) === "" && at(daily.at - 1) === "" && mailsAt([daily], now)[0].until === night);
  check("매일 우편: 상한과 첫날을 본다", parseDraft({ ...base, days: DAILY_DAYS_MAX + 1, from: day }) === "days" && typeof parseDraft({ ...base, days: DAILY_DAYS_MAX, from: day }) === "object" && parseDraft({ ...base, from: "1" }) === "from");
  check("매일 우편: 번호에서 우편과 날짜를 읽는다", splitId(at(now)).id === "dailyone" && splitId(at(now)).day === day && splitId("allallal").day === null);
  const w = createVillage({ seed: 1, born: 0 }, new Map());
  w.join(0, { ...freshSave(), coins: 0, tickets: 0 }, false, now, SPAWN[0]);
  w.mailAll([daily], now);
  const get = (id: string, t: number) => w.take(0, { k: "mail", ids: [id] }, t);
  get(at(now), now);
  get(at(now), now + 1000);
  const once = w.saveOf(0)!.coins;
  check("매일 우편: 하루 한 번, 내일 것·우편국 번호로는 못 받는다", once === 10 && not(get(at(night), now), "gone") && not(get("dailyone", now), "gone") && w.saveOf(0)!.coins === 10);
  get(at(now), night);
  get(at(night), night);
  check("매일 우편: 다음 날 또 받고, 어제 것은 못 받는다", w.saveOf(0)!.coins === 20);
  check("매일 우편: 받은 표시가 저장에서 돌아온다", Object.keys(loadedSave(JSON.parse(JSON.stringify(w.saveOf(0)))).mail).length === 2);
  check("매일 우편: 고치면 다시 알린다", w.mailAll([{ ...daily, coins: 99 }], now).length === 1);

  const old = { ...freshSave(), mail: { aaaaaaaa: now - 1, bbbbbbbb: now + DAY } };
  v.join(2, old, false, now, SPAWN[2]);
  check("우편: 없어진 우편의 번호는 들어올 때 잊는다", Object.keys(v.saveOf(2)!.mail).join() === "bbbbbbbb");

  // 운영자 화면이 읽는 저장: 새 저장·가득 든 저장·이상한 저장도 글로 나온다 (빈 이름 없이)
  const full = { ...freshSave(), bag: [{ sp: 0, size: 4 }, { sp: 0, size: 4 }, { sp: 1, size: 9, shine: true as const }, { sp: 0, size: 5, bug: true }], boats: [0], pets: [{ kind: 0, name: "콩", fed: 0, bond: 0 }], decos: DECO_KINDS.map(() => 1), hats: [0], outfits: [0], away: now };
  const seen = [saveView(freshSave()), saveView(full), saveView(null)];
  const text = JSON.stringify(seen[1]);
  check("운영자: 저장이 읽을 글로 나온다", DECOS.length === DECO_KINDS.length && ["×2", "빛남", "콩", DECOS[DECOS.length - 1].ko].every((w) => text.includes(w)) && seen.every((v) => !/undefined|NaN/.test(JSON.stringify(v))), text);
}
