import { mountIcons } from "@party/ui";
import "../../games/fish/src/style.css";
import "./style.css";
import { ChevronLeft, X } from "lucide";
import { freshSave, takeMail } from "../../games/fish/src/economy";
import { letterOf, type Letter } from "../../games/fish/src/mail";
import { createMail } from "../../games/fish/src/mailui";
import { createPanels } from "../../games/fish/src/panels";

/** 우편 시안: 게임 창(mailui.ts) 그대로, 서버 대신 이 페이지가 게임 규칙(takeMail)으로 준다 (저장 없음) */
const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
mountIcons(document.body, { ChevronLeft, X });

const DAY = 86_400_000;
let made = 0;
/** ago 일 전에 days 일 동안 보낸 것 */
const letter = (ago: number, days: number, ko: string, body: string, coins = 0, tickets = 0, boxes = 0): Letter =>
  letterOf({ title: { ko, ja: ko }, body: { ko: body, ja: body }, coins, tickets, boxes, days }, `preview${++made}`, Date.now() - ago * DAY);
const samples = () => [
  letter(0, 7, "메리 크리스마스!", "마을에 눈이 내렸어요.\n따뜻하게 입고 낚시하세요.\n\n작은 선물을 같이 보내요.", 3000, 1),
  letter(1, 2, "불편을 드려 죄송해요", "어제 저녁 잠깐 마을에 들어올 수 없었어요.\n기다려 주셔서 고마워요.", 5000),
  letter(0, 1, "오늘의 접속 보상", "오늘도 와 줘서 고마워요!", 0, 0, 1),
  letter(2, 7, "마을 소식", "배 위에서 잠깐 자리를 비워도 이제 있던 자리에 그대로 있어요.\n\n주인이 구명보트로 떠나도 배가 남아요. 남은 사람은 그 배에서 계속 낚시할 수 있어요.\n\n지도에서 가게를 누르면 이름이 나와요.\n\n옷장은 마을 어디서나 열 수 있어요."),
];

const save = freshSave();
let letters = samples();
const view = {
  mailPanel: $(".mail-panel"), mailBack: $<HTMLButtonElement>(".panel-back"), mailTitle: $(".mail-title"), mailBox: $(".mail-box"),
  mailGifts: $(".mail-gifts"), mailBar: $(".mail-bar"), mailNote: $(".mail-note"), mailGet: $<HTMLButtonElement>(".mail-get"),
};
const openBtn = $("#open");
const mail = createMail(view, save, createPanels([view.mailPanel], () => {}), Date.now, (ids) => {
  // 서버 흉내: 조금 늦게 준다
  window.setTimeout(() => {
    for (const l of letters) if (ids.includes(l.id)) {
      const r = takeMail(save, l);
      if (typeof r === "object" && l.boxes) mail.opened({ [l.id]: r.box });
    }
    mail.refresh();
  }, 120);
}, (on) => openBtn.classList.toggle("has-dot", on));

const stateBtn = $("#state");
const set = (list: Letter[]) => {
  letters = list;
  stateBtn.textContent = list.length ? "우편 비우기" : "우편 채우기";
  mail.set(list);
};
openBtn.onclick = () => mail.open();
stateBtn.onclick = () => set(letters.length ? [] : samples());
$("#arrive").onclick = () => set([letter(0, 3, "깜짝 선물", "오늘도 놀러 와 줘서 고마워요.", 1000), ...letters]);
set(letters);
