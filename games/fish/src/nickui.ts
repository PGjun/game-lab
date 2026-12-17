import { BLOB_R, fillLawn } from "@party/art";
import { applyTexts, mountIcons } from "@party/ui";
import { getLang } from "@party/ui/lang";
import { Dices } from "lucide";
import { drawKid, type KidLookPick } from "./kid";
import { NICK_MAX, nickLen, nickProblem, tidyNick } from "./nick";
import { drawNameTag, nameY } from "./sprites";
import { t } from "./texts";
import type { NoWhy } from "./types";

/** 창 그림에 그릴 내 캐릭터 */
export type NickLook = KidLookPick & { color: number };

/** 미리보기 그림: 마을 좌표 높이, 땅 높이 */
const VIEW_H = 100;
const GROUND = 94;

/** 주사위: 꾸밈말 + 동물 (NICK_MAX 안, 금칙어 없음) */
const WORDS = {
  ko: {
    a: ["졸린", "신난", "배고픈", "용감한", "느긋한", "반짝", "몽글", "새침한"],
    b: ["수달", "펭귄", "고래", "다람쥐", "너구리", "해달", "병아리", "고슴도치"],
    gap: " ",
  },
  ja: {
    a: ["ねむい", "げんきな", "はらぺこ", "のんびり", "きらきら", "ふわふわ"],
    b: ["ラッコ", "ペンギン", "クジラ", "リス", "タヌキ", "ヒヨコ"],
    gap: "",
  },
};
const any = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const randomNick = () => {
  const w = WORDS[getLang()];
  return tidyNick(any(w.a) + w.gap + any(w.b));
};

/**
 * 닉네임 정하기 창 (처음 들어올 때, 아직 없으면): 내 캐릭터 머리 위에 이름이 어떻게 보이는지, 입력칸 · 주사위 · 글자 수 · 확인.
 * 닫기는 없다: 서버가 받아 주면(close) 닫힌다. 남이 쓰는 이름이면 refused 로 다시 고르게.
 * send: 확인을 누르면 (규칙은 nick.ts, 기기에서 먼저 보고 서버가 다시 본다)
 */
export function createNickPop(parent: HTMLElement, look: () => NickLook, font: () => string, send: (name: string) => void) {
  const root = document.createElement("section");
  root.className = "overlay panel-overlay nick-overlay";
  root.hidden = true;
  root.innerHTML = `
    <form class="panel panel-window nick-panel" role="dialog" aria-labelledby="fish-nick-title">
      <header class="panel-header"><h2 class="panel-title" id="fish-nick-title" data-t="nickTitle"></h2></header>
      <div class="nick-body">
        <canvas class="nick-art" aria-hidden="true"></canvas>
        <div class="nick-row">
          <input class="pet-name-input nick-input" autocomplete="off" enterkeyhint="done" spellcheck="false" data-t-label="nickTitle">
          <button type="button" class="icon-btn nick-dice" data-t-label="nickDice"><i data-icon="dices"></i></button>
        </div>
        <div class="nick-info"><span class="nick-msg" role="status"></span><span class="nick-count"></span></div>
        <button class="btn mint nick-ok" data-t="ok"></button>
      </div>
    </form>`;
  parent.append(root);
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const form = q<HTMLFormElement>("form");
  const input = q<HTMLInputElement>(".nick-input");
  const count = q(".nick-count");
  const msg = q(".nick-msg");
  const ok = q<HTMLButtonElement>(".nick-ok");
  const art = q<HTMLCanvasElement>(".nick-art");
  const ctx = art.getContext("2d")!;
  applyTexts(root, t());
  mountIcons(root, { Dices });
  /** 서버 답을 기다리는 중 · 서버가 남이 쓴다고 한 이름 */
  let waiting = false;
  let taken = "";

  /** 내 캐릭터 + 이름표 */
  const paint = () => {
    const dpr = devicePixelRatio || 1;
    const w = art.clientWidth;
    const h = art.clientHeight;
    if (!w || !h) return;
    art.width = Math.round(w * dpr);
    art.height = Math.round(h * dpr);
    const s = h / VIEW_H;
    ctx.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
    const vw = w / s;
    fillLawn(ctx, 0, 0, vw, VIEW_H);
    const pos = { x: vw / 2, y: GROUND - BLOB_R };
    const me = look();
    drawKid(ctx, pos, me.color, 0, { ...me, look: { x: 0, y: 0.3 }, step: 0, stride: 0 });
    drawNameTag(ctx, input.value.trim(), pos.x, nameY(pos, { hat: me.hat >= 0, bubble: false, emote: false }), font());
  };

  const update = () => {
    const n = nickLen(input.value);
    const why = nickProblem(input.value);
    const tx = t();
    count.textContent = `${n}/${NICK_MAX}`;
    // 한 글자일 때만 "2자 이상" (비었을 때는 말없이 버튼만 잠근다)
    msg.textContent = taken && input.value.trim() === taken ? tx.nickTaken
      : why === "char" ? tx.nickChar : why === "banned" ? tx.nickBanned : why === "short" && n > 0 ? tx.nickShort : "";
    ok.disabled = waiting || why !== null || (!!taken && input.value.trim() === taken);
    paint();
  };
  const tidy = () => {
    const v = tidyNick(input.value);
    if (v !== input.value) input.value = v;
    update();
  };

  // 한글·가나 조합 중에는 자르지 않고 조합이 끝나면 다듬는다
  input.addEventListener("input", (e) => ((e as InputEvent).isComposing ? update() : tidy()));
  input.addEventListener("compositionend", tidy);
  q<HTMLButtonElement>(".nick-dice").onclick = () => {
    input.value = randomNick();
    update();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (waiting || nickProblem(input.value)) return;
    waiting = true;
    update();
    send(input.value.trim());
  };
  new ResizeObserver(paint).observe(art);
  void document.fonts.ready.then(paint);

  return {
    /** 연다 (이미 열려 있으면 그대로) */
    open() {
      if (!root.hidden) return;
      input.value = "";
      waiting = false;
      taken = "";
      root.hidden = false;
      update();
      input.focus();
    },
    /** 서버가 받아 줌 */
    close: () => void (root.hidden = true),
    /** 서버가 안 받아 줌: 남이 쓰는 이름이면 그렇게 알리고, 아니면 다시 누를 수 있게만 */
    refused(why: NoWhy) {
      waiting = false;
      if (why === "taken") taken = input.value.trim();
      update();
      input.focus();
    },
    isOpen: () => !root.hidden,
    /** 알림 글자를 다시 (언어가 바뀜, 나머지 글자는 게임이 root 째로 바꾼다) */
    refresh: () => void (!root.hidden && update()),
  };
}
