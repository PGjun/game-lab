// 운영자 화면: 우편 · 유저 · 하루 숫자. 값 확인과 상한은 서버가 한다 (games/fish/src/mail.ts, shared/server/src/desk.ts).
const $ = (id) => document.getElementById(id);
const KEY = "admin-key";
/** 비밀번호: 이 탭을 닫으면 잊는다 */
let key = sessionStorage.getItem(KEY) ?? "";

const WHY = {
  title: "제목을 확인해 주세요 (24자까지)",
  body: "글을 확인해 주세요 (500자까지)",
  coins: "냥은 0~100,000이에요",
  tickets: "뽑기권은 0~10장이에요",
  boxes: "돈상자는 0~10개예요",
  days: "기간을 확인해 주세요 (30일까지, 매일은 365일까지)",
  from: "첫날은 오늘부터 고를 수 있어요",
  nick: "그 닉네임을 쓰는 사람이 없어요",
  full: "기간이 남은 우편이 10통이라 더 못 보내요",
  gone: "이미 끝났거나 멈춘 우편이에요",
};
const ERROR = { auth: "비밀번호가 달라요", "no-key": "서버에 비밀번호가 아직 없거나 24자보다 짧아요" };
const ACT = { ban: "이용 정지", unban: "정지 풀기", renick: "닉네임 바꾸기" };

const say = (text) => ($("say").textContent = text);

async function api(path, body = {}) {
  const res = await fetch(`/api/${path}`, { method: "POST", headers: { Authorization: `Bearer ${encodeURIComponent(key)}` }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) logout();
    throw new Error(ERROR[data.error] ?? `서버 오류 (${res.status})`);
  }
  return data;
}

function logout() {
  key = "";
  sessionStorage.removeItem(KEY);
  $("login").hidden = false;
  $("app").hidden = $("tabs").hidden = true;
}

/** 확인 창: 누르면 true */
function ask(text, yes) {
  $("ask-text").textContent = text;
  $("ask-yes").textContent = yes;
  const box = $("ask");
  box.returnValue = "no";
  box.showModal();
  return new Promise((done) => box.addEventListener("close", () => done(box.returnValue === "yes"), { once: true }));
}

/** 하는 동안 버튼을 막고 (두 번 보내지 않게) 오류는 아래에 보인다 */
async function run(button, job) {
  button.disabled = true;
  say("");
  try {
    await job();
  } catch (e) {
    say(e instanceof Error ? e.message : String(e));
  } finally {
    button.disabled = false;
  }
}

const num = (n) => n.toLocaleString("ko");
const time = (ms) => new Date(ms).toLocaleString("ko", { timeZone: "Asia/Seoul", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const date = (ms) => new Date(ms).toLocaleDateString("ko", { timeZone: "Asia/Seoul", year: "numeric", month: "short", day: "numeric" });
const gifts = (l) => [l.coins && `${num(l.coins)}냥`, l.tickets && `뽑기권 ${l.tickets}장`, l.boxes && `돈상자 ${l.boxes}개`].filter(Boolean).join(" · ") || "선물 없음";
const hasGift = (l) => !!(l.coins || l.tickets || l.boxes);
const toName = (to) => (to === null ? "전체" : to);

function el(tag, text = "", cls = "") {
  const e = document.createElement(tag);
  e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function button(text, job, cls = "") {
  const b = el("button", text, cls);
  b.type = "button";
  b.onclick = () => run(b, job);
  return b;
}
/** 상태 표. kind: go 좋음 · bad 나쁨 · info 기다림 · "" 끝남 */
const badge = (text, kind = "") => el("span", text, `badge ${kind}`);
/** 목록 한 줄: 글 · 상태 표 · 작은 글 줄들 · 버튼들 */
function row(text, mark, small, buttons = []) {
  const li = el("li");
  const box = el("div", "", "text");
  box.append(el("strong", text), mark, ...small.map((s) => el("small", s)));
  li.append(box);
  if (buttons.length) {
    const btns = el("div", "", "btns");
    btns.append(...buttons);
    li.append(btns);
  }
  return li;
}
const fill = (id, rows) => $(id).replaceChildren(...(rows.length ? rows : [el("li", "아직 없어요", "none")]));
/** 큰 숫자 칸들 */
const tiles = (list) => list.map(([name, value]) => {
  const d = el("div");
  d.append(el("span", name), el("b", value));
  return d;
});

// ---------- 탭 ----------
const OPEN = { mail: showLog, user: showActs, days: showDays };
function openTab(name) {
  for (const b of $("tabs").children) b.setAttribute("aria-pressed", String(b.dataset.tab === name));
  for (const p of document.querySelectorAll("[data-page]")) p.hidden = p.dataset.page !== name;
  return OPEN[name]();
}
for (const b of $("tabs").children) b.onclick = () => run(b, () => openTab(b.dataset.tab));

// ---------- 우편 ----------
const DAY = 86_400_000;
/** 때 ↔ 한국·일본 날짜 번호 (calendar.ts 의 realDay) */
const dayOf = (ms) => Math.floor((ms + 9 * 3_600_000) / DAY);
const dayName = (day, more = {}) => new Date(day * DAY).toLocaleDateString("ko", { timeZone: "UTC", month: "short", day: "numeric", ...more });
/** 고치는 중인 매일 우편 (null 새로 쓰기) */
let editing = null;

/** 받는 사람: all 전체 · daily 매일 · one 한 명 */
const kind = () => document.querySelector('input[name="to"]:checked').value;
/** 고른 것에 맞는 칸만 보인다 */
function showKind() {
  const daily = kind() === "daily";
  $("nick").disabled = kind() !== "one";
  for (const l of $("when").querySelectorAll("[data-for]")) {
    l.hidden = (l.dataset.for === "daily") !== daily;
    l.querySelector("input").disabled = l.hidden || (!!editing && l.firstElementChild === $("from"));
  }
  for (const r of document.querySelectorAll('input[name="to"]')) r.disabled = !!editing;
  if (daily && !$("from").value) setDays(dayOf(Date.now()), 7);
  $("mail-name").textContent = editing ? "매일 우편 고치기" : "우편 보내기";
  $("send").textContent = editing ? "고치기" : "보내기";
  $("stop-edit").hidden = !editing;
}
for (const r of document.querySelectorAll('input[name="to"]')) r.onchange = showKind;

function setDays(from, days) {
  $("from").valueAsNumber = from * DAY;
  $("last").valueAsNumber = (from + days - 1) * DAY;
}

function setKind(k, nick = "") {
  document.querySelector(`input[name="to"][value="${k}"]`).checked = true;
  $("nick").value = nick;
  showKind();
}
/** 새로 쓰기로 비운다 */
function clearMail() {
  editing = null;
  $("mail").reset();
  showKind();
}
$("stop-edit").onclick = clearMail;

/** 보냈던 우편을 칸에 채운다. edit: 그 매일 우편을 고치기 (아니면 새로 쓰기) */
function rewrite({ letter: l, to }, edit = false) {
  editing = edit ? l.id : null;
  const days = Math.max(1, Math.ceil((l.until - l.at) / DAY));
  if (l.daily) setDays(edit ? dayOf(l.at) : Math.max(dayOf(l.at), dayOf(Date.now())), days);
  else $("days").value = days;
  setKind(l.daily ? "daily" : to === null ? "all" : "one", to ?? "");
  $("title-ko").value = l.title.ko;
  $("title-ja").value = l.title.ja === l.title.ko ? "" : l.title.ja;
  $("body-ko").value = l.body.ko;
  $("body-ja").value = l.body.ja === l.body.ko ? "" : l.body.ja;
  $("coins").value = l.coins;
  $("tickets").value = l.tickets;
  $("boxes").value = l.boxes ?? 0;
  scrollTo(0, 0);
}

async function showLog() {
  const { log, now } = await api("log");
  fill("log", log.map((s) => {
    const over = !!s.back || s.letter.until <= now;
    const { daily } = s.letter;
    const word = hasGift(s.letter) ? "받음" : "읽음";
    const got = !daily ? `${word} ${num(s.n)}명` : over ? `${word} ${num(s.n)}번` : `오늘 ${word} ${num(s.today)}명`;
    const small = daily
      ? [`매일 · ${gifts(s.letter)}`, `${dayName(dayOf(s.letter.at))} ~ ${dayName(dayOf(s.letter.until) - 1)}${over ? "" : ` · 모두 ${num(s.n)}번 ${word}`}`]
      : [`${toName(s.to)} · ${gifts(s.letter)}`, `${time(s.letter.at)}${over ? "" : ` ~ ${time(s.letter.until)}`}`];
    const mark = document.createDocumentFragment();
    mark.append(s.back ? badge(daily ? "멈춤" : "거둠", "bad") : over ? badge("끝남") : s.letter.at > now ? badge("기다리는 중") : badge(daily ? "매일 보내는 중" : "보내는 중", "go"), " ", badge(got, (daily && !over ? s.today : s.n) ? "info" : ""));
    const again = button("다시 쓰기", async () => rewrite(s), "quiet");
    if (daily && !over) {
      const stop = button("멈추기", async () => {
        if (!(await ask(`"${s.letter.title.ko}"을 멈출까요?\n오늘 아직 안 받은 사람부터 못 받아요. 이미 받은 선물은 그대로예요.`, "멈추기"))) return;
        await api("recall", { id: s.letter.id });
        if (editing === s.letter.id) clearMail();
        await showLog();
        say("멈췄어요");
      }, "bad");
      return row(s.letter.title.ko, mark, small, [stop, button("고치기", async () => rewrite(s, true), "quiet")]);
    }
    const back = button("거두기", async () => {
      if (!(await ask(`"${s.letter.title.ko}"을 거둘까요?\n아직 안 받은 사람은 못 받아요. 이미 받은 선물은 그대로예요.`, "거두기"))) return;
      await api("recall", { id: s.letter.id });
      await showLog();
      say("거뒀어요");
    }, "bad");
    return row(s.letter.title.ko, mark, small, over ? [again] : [back, again]);
  }));
}

$("mail").onsubmit = (e) => {
  e.preventDefault();
  run(e.submitter, async () => {
    const draft = {
      title: { ko: $("title-ko").value, ja: $("title-ja").value },
      body: { ko: $("body-ko").value, ja: $("body-ja").value },
      coins: $("coins").valueAsNumber,
      tickets: $("tickets").valueAsNumber,
      boxes: $("boxes").valueAsNumber,
      days: $("days").valueAsNumber,
    };
    const daily = kind() === "daily";
    if (daily) {
      draft.from = $("from").valueAsNumber / DAY;
      draft.days = $("last").valueAsNumber / DAY - draft.from + 1;
    }
    const to = kind() === "one" ? $("nick").value : null;
    const when = daily ? `${dayName(draft.from)} ~ ${dayName(draft.from + draft.days - 1)}, 하루 한 번` : `${draft.days}일`;
    const note = editing ? "\n오늘 이미 받은 사람은 내일부터 바뀐 것을 받아요." : "";
    if (!(await ask(`받는 사람: ${daily ? "매일 들어온 사람 모두" : toName(to)}\n제목: ${draft.title.ko}\n선물: ${gifts(draft)}\n기간: ${when}${note}`, editing ? "고치기" : "보내기"))) return;
    const done = editing ? "고쳤어요" : "보냈어요";
    const r = await (editing ? api("edit", { id: editing, draft }) : api("send", { draft, to }));
    if (!r.ok) return say(WHY[r.why] ?? "못 보냈어요");
    clearMail();
    await showLog();
    say(done);
  });
};

// ---------- 유저 ----------
$("find").onsubmit = (e) => {
  e.preventDefault();
  run(e.submitter, () => showPerson($("who").value));
};

/** who: 닉네임 또는 사람 번호 */
async function showPerson(who) {
  const { person: p, now } = await api("look", { who });
  $("person").hidden = !p;
  if (!p) return say("찾을 수 없어요");
  const { view } = p;
  const head = el("div", "", "who");
  head.append(el("h2", p.nick || "이름 없음"), p.ban ? badge("이용 정지", "bad") : p.here ? badge("접속 중", "go") : badge("나감"), ...(view?.title ? [badge(view.title, "info")] : []));
  // 앞의 둘(냥 · 뽑기권)은 크게 (games/fish/src/saveview.ts 의 순서)
  const [big, rest] = [view?.facts.slice(0, 2) ?? [], view?.facts.slice(2) ?? []];
  const top = el("div", "", "tiles");
  top.append(...tiles(big));
  const facts = el("dl");
  const dates = [...(p.ban ? [["정지한 때", time(p.ban)]] : []), ...(view?.away ? [["마지막 나감", time(view.away)]] : []), ["처음 온 날", p.joined ? date(p.joined) : "기록 없음"]];
  for (const [k, v] of [...dates, ...rest, ["유저 번호", p.pid]]) facts.append(el("dt", k), el("dd", v));
  const act = async (text, yes, path, body, done) => {
    if (!(await ask(text, yes))) return;
    const { ok } = await api(path, body);
    await Promise.all([showPerson(p.pid), showActs()]);
    say(ok ? done : "못 했어요. 다시 확인해 주세요");
  };
  const btns = el("div", "", "btns");
  if (p.nick) {
    btns.append(
      button("우편 쓰기", async () => {
        await openTab("mail");
        clearMail();
        setKind("one", p.nick);
        scrollTo(0, 0);
      }),
      button("닉네임 바꾸기", () => act(`"${p.nick}"을 자동 이름으로 바꿀까요?\n이 이름은 앞으로 아무도 못 써요. 접속 중이면 잠깐 끊겼다 다시 들어와요.`, "바꾸기", "renick", { pid: p.pid, nick: p.nick }, "바꿨어요. 새 이름은 다시 들어올 때 정해져요"), "quiet"),
    );
  }
  btns.append(
    p.ban
      ? button("정지 풀기", () => act(`${p.nick || "이 유저"}의 정지를 풀까요?`, "풀기", "ban", { pid: p.pid, on: false }, "풀었어요"), "quiet")
      : button("이용 정지", () => act(`${p.nick || "이 유저"}의 이용을 정지할까요?\n바로 접속이 끊기고, 풀 때까지 못 들어와요.`, "정지", "ban", { pid: p.pid, on: true }, "정지했어요"), "bad"),
  );
  const lists = (view?.lists ?? []).map(([name, items]) => {
    const d = el("div", "", items.length ? "things" : "things none");
    d.append(el("b", name));
    if (items.length) {
      const ul = el("ul");
      ul.append(...items.map((i) => el("li", i)));
      d.append(ul);
    }
    return d;
  });
  const mail = el("ul", "", "rows");
  mail.append(...p.mail.map((m) => {
    const gift = hasGift(m.letter);
    const { daily } = m.letter;
    const word = gift ? "받음" : "읽음";
    const got = m.done ? badge(daily ? `오늘 ${word}` : word, "go") : m.back ? badge(daily ? "멈춤" : "거둠", "bad") : m.letter.until <= now ? badge(daily ? "끝남" : gift ? "안 받고 끝남" : "안 읽고 끝남") : m.letter.at > now ? badge("기다리는 중") : badge(`${daily ? "오늘 " : ""}아직 안 ${word}`, "info");
    const sent = daily ? `매일 (${dayName(dayOf(m.letter.at))} ~ ${dayName(dayOf(m.letter.until) - 1)})` : `${time(m.letter.at)} 보냄`;
    return row(m.letter.title.ko, got, [gifts(m.letter), `${sent}${m.got ? ` · ${time(m.got)} ${daily ? "마지막으로 " : ""}${word}` : ""}`]);
  }));
  $("person").replaceChildren(head, btns, ...(big.length ? [top] : []), facts, ...(lists.length ? [el("h3", "가진 것")] : []), ...lists, el("h3", "우편"), p.mail.length ? mail : el("p", "없음", "none"));
}

async function showActs() {
  const { acts } = await api("acts");
  fill("acts", acts.map((a) => row(a.nick || "이름 없음", badge(ACT[a.kind], { ban: "bad", unban: "go" }[a.kind] ?? "info"), [time(a.at)], [button("보기", async () => {
    await showPerson(a.pid);
    scrollTo(0, 0);
  }, "quiet")])));
}

// ---------- 하루 숫자 ----------
async function showDays() {
  const { today, days, total } = await api("days");
  const now = days.find((d) => d.day === today);
  $("sums").replaceChildren(...tiles([["오늘", num(now?.n ?? 0)], ["오늘 신규", num(now?.fresh ?? 0)], ["누적 신규", num(total)]]));
  const most = Math.max(1, ...days.map((d) => d.n));
  $("counts").replaceChildren(...days.map((d) => {
    const tr = el("tr");
    // 날짜 번호는 한국·일본 날짜로 센 것 (calendar.ts)
    const name = dayName(d.day, { weekday: "short" });
    const graph = el("td", "", "graph");
    const line = el("i");
    line.style.width = `${(d.n / most) * 100}%`;
    graph.append(line);
    tr.append(el("td", d.day === today ? `${name} 오늘` : name), graph, el("td", num(d.n)), el("td", num(d.fresh)));
    return tr;
  }));
}

// ---------- 들어가기 ----------
async function enter() {
  await openTab("mail");
  sessionStorage.setItem(KEY, key);
  $("key").value = "";
  $("login").hidden = true;
  $("app").hidden = $("tabs").hidden = false;
}

$("login").onsubmit = (e) => {
  e.preventDefault();
  key = $("key").value;
  run(e.submitter, enter);
};

if (key) enter().catch((e) => say(e.message));
