import { getLang, iconEl } from "@party/ui";
import { Coins, Gift, Mail, MailOpen, Package, PackageOpen, Ticket } from "lucide";
import { itemCanvas } from "./cards";
import type { Save } from "./economy";
import "./feats.css";
import { hasGift, mailDays, mailsAt, type Letter } from "./mail";
import "./mail.css";
import type { Panels } from "./panels";
import { t } from "./texts";
import type { FishView } from "./view";

function el(tag: string, cls: string, ...kids: (Node | string)[]): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  e.append(...kids);
  return e;
}

/** 우표: 톱니 테두리 종이에 게임 물고기, 물결 소인 */
function stamp(): HTMLElement {
  const box = el("div", "mail-stamp");
  box.setAttribute("aria-hidden", "true");
  box.innerHTML = `<svg viewBox="0 0 50 56">
    <rect x="1" y="1" width="48" height="54" fill="#f6ead0"/>
    <rect x="1" y="1" width="48" height="54" fill="none" stroke="#fffef9" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 6"/>
    <rect x="6" y="6" width="38" height="44" rx="2" fill="#bfe3ee"/>
    <path d="M6 41q4.75-4 9.5 0t9.5 0 9.5 0 9.5 0V48a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z" fill="#8ccbe0"/>
  </svg><svg viewBox="0 0 50 56" fill="none" stroke="#a3865f" stroke-width="1.5" opacity="0.55">
    <circle cx="-4" cy="40" r="13"/><circle cx="-4" cy="40" r="9"/>
    <path d="M10 34q5-4 10 0t10 0M10 40q5-4 10 0t10 0M10 46q5-4 10 0t10 0"/>
  </svg>`;
  box.firstElementChild!.after(itemCanvas({ sp: 0 }, 34, 24));
  return box;
}

type MailView = Pick<FishView, "mailPanel" | "mailBack" | "mailTitle" | "mailBox" | "mailGifts" | "mailBar" | "mailNote" | "mailGet">;

/**
 * 우편 창 (오른쪽 위 메뉴): 목록 → 편지 (줄 편지지와 우표). 운영자가 보낸 것만 온다. 받기는 번호만 보내고 서버가 준다 (mail.ts).
 * 안 받은(선물이 없으면 안 읽은) 것이 있으면 메뉴 버튼과 우편 줄에 빨간 점. 기간이 지나면 저절로 없어져서 지우기 버튼이 없다.
 */
export function createMail(v: MailView, save: Save, panels: Panels, now: () => number, take: (ids: string[]) => void, dot: (on: boolean) => void) {
  let mails: Letter[] = [];
  /** 열어 둔 편지 번호 (null 목록) */
  let shown: string | null = null;
  /** 받기를 보내고 답을 기다리는 중 · 가득 차서 못 받음 */
  let busy = false;
  let full = false;
  /** 이번에 연 돈상자에서 나온 돈 (우편 번호 → 냥) */
  const won = new Map<string, number>();

  const live = () => mailsAt(mails, now());
  const done = (l: Letter) => Object.hasOwn(save.mail, l.id);
  const left = (l: Letter) => {
    const n = mailDays(l, now());
    return n === 1 ? t().mailLast : t().mailLeft.replace("{n}", String(n));
  };
  const date = (l: Letter) => new Date(l.at).toLocaleDateString(getLang(), { month: "long", day: "numeric", timeZone: "Asia/Seoul" });
  /** 선물마다 아이콘과 수 (연 돈상자는 나온 돈) */
  const gifts = (l: Letter) =>
    ([[Coins, l.coins, "coin"], [Ticket, l.tickets, "ticket"], [won.has(l.id) ? PackageOpen : Package, won.get(l.id) ?? l.boxes, "box"]] as const).flatMap(([icon, n, cls]) => {
      if (!n) return [];
      const i = iconEl(icon);
      i.classList.add(cls);
      return [{ i, n: n.toLocaleString(getLang()), won: icon === PackageOpen }];
    });

  const show = (id: string | null) => {
    shown = id;
    full = false;
    render();
    v.mailBox.scrollTop = 0;
  };
  const claim = (list: Letter[]) => {
    if (busy) return;
    busy = true;
    full = false;
    take(list.map((l) => l.id));
    render();
  };

  const row = (l: Letter) => {
    const gift = hasGift(l) && !done(l);
    const icon = el("span", `feat-icon mail-icon${gift ? " done" : ""}${done(l) ? "" : " has-dot"}`, iconEl(gift ? Gift : done(l) ? MailOpen : Mail));
    const text = el("div", "feat-text", el("strong", "", l.title[getLang()]));
    if (hasGift(l)) text.append(el("small", "", ...gifts(l).flatMap(({ i, n }) => [i, el("span", "", n)])));
    const b = el("button", `feat-row mail-row${done(l) ? " took" : ""}`, icon, text, el("span", "mail-left", left(l))) as HTMLButtonElement;
    b.type = "button";
    b.onclick = () => {
      show(l.id);
      // 선물이 없는 소식은 여는 것이 받는 것
      if (!hasGift(l) && !done(l)) take([l.id]);
    };
    return b;
  };

  const render = () => {
    const list = live();
    const l = list.find((o) => o.id === shown);
    const gets = (l ? [l] : list).filter(hasGift);
    const waiting = gets.filter((o) => !done(o));
    v.mailBack.hidden = !l;
    v.mailTitle.textContent = l ? l.title[getLang()] : t().mail;
    v.mailPanel.classList.toggle("reading", !!l);
    v.mailGifts.hidden = !l || !hasGift(l);
    v.mailGifts.classList.toggle("took", !!l && done(l));
    v.mailBar.hidden = !gets.length;
    v.mailNote.textContent = full ? t().mailFull : "";
    v.mailGet.textContent = !l ? t().mailAll : waiting.length ? t().take : t().mailTook;
    v.mailGet.disabled = busy || !waiting.length;
    v.mailGet.onclick = () => claim(waiting);
    if (l) {
      v.mailGifts.replaceChildren(...gifts(l).map(({ i, n, won }) => el("div", `mail-gift${won ? " won" : ""}`, i, n)));
      const head = el("div", "mail-head", el("div", "", el("span", "", date(l)), el("span", "", left(l))), stamp());
      return v.mailBox.replaceChildren(head, el("p", "mail-body", l.body[getLang()]), el("p", "mail-sign", t().mailFrom));
    }
    // 안 받은 것 먼저, 그 안에서 새것부터
    list.sort((a, b) => Number(done(a)) - Number(done(b)) || b.at - a.at);
    v.mailBox.replaceChildren(list.length ? el("div", "feat-list", ...list.map(row)) : el("p", "slots-empty", t().mailEmpty));
  };
  const refresh = () => {
    dot(live().some((l) => !done(l)));
    if (!v.mailPanel.hidden) render();
  };

  v.mailBack.onclick = () => show(null);

  return {
    open() {
      busy = false;
      show(null);
      panels.open(v.mailPanel);
    },
    /** 서버가 준 우편 (들어올 때 · 새로 오거나 거뒀을 때) */
    set(list: Letter[]) {
      mails = list;
      refresh();
    },
    /** 돈상자에서 나온 돈 (바로 뒤에 저장이 온다) */
    opened(got: Record<string, number>) {
      for (const [id, coins] of Object.entries(got)) won.set(id, coins);
    },
    /** 저장이 바뀔 때: 점 · 열린 창 */
    refresh() {
      busy = false;
      refresh();
    },
    /** 못 받음 (가득 참 · 그새 없어짐) */
    rejected(isFull: boolean) {
      busy = false;
      full = isFull;
      refresh();
    },
  };
}
export type Mailbox = ReturnType<typeof createMail>;
