import { BLOB_R, fillLawn } from "@party/art";
import { applyTexts, mountIcons } from "@party/ui";
import { getLang } from "@party/ui/lang";
import { Dices, X } from "lucide";
import { floatTop } from "./floating";
import { drawKid, type KidLookPick } from "./kid";
import { NICK_MAX, nickLen, nickProblem, randomNick, tidyNick } from "./nick";
import { drawNameTag, nameY } from "./sprites";
import { t } from "./texts";
import type { NoWhy } from "./types";

/** 창 그림에 그릴 내 캐릭터 */
export type NickLook = KidLookPick & { color: number };

/** 미리보기 그림: 마을 좌표 높이, 땅 높이 */
const VIEW_H = 100;
const GROUND = 94;

/** 자동 이름이 남과 겹치면 다른 이름으로 다시 보내는 횟수 · 사이 (ms, 서버 NICK_GAP 보다 길게) */
const AUTO_TRIES = 5;
const AUTO_GAP = 1000;

/**
 * 닉네임: 처음 들어오면 자동 이름(용감한수달4551)을 서버에 보내 바로 놀고, 바꾸기는 설정 창의 "변경" → 이 창 (open).
 * 창: 내 캐릭터 머리 위에 이름이 어떻게 보이는지, 입력칸 · 주사위 · 글자 수 · 확인 · 닫기. 서버가 받아 주면 닫히고, 남이 쓰는 이름이면 알린다.
 * send: 서버에 보낸다 (규칙은 nick.ts, 기기에서 먼저 보고 서버가 다시 본다)
 */
export function createNick(parent: HTMLElement, look: () => NickLook, font: () => string, send: (name: string) => void) {
  const root = document.createElement("section");
  root.className = "overlay panel-overlay nick-overlay";
  root.hidden = true;
  root.innerHTML = `
    <form class="panel panel-window nick-panel" role="dialog" aria-labelledby="fish-nick-title">
      <header class="panel-header">
        <h2 class="panel-title" id="fish-nick-title" data-t="nickTitle"></h2>
        <button type="button" class="icon-btn panel-close" data-t-label="shut"><i data-icon="x"></i></button>
      </header>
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
  mountIcons(root, { Dices, X });
  /** 서버 저장의 내 이름 · 창에서 보낸 이름의 답을 기다리는 중 · 서버가 남이 쓴다고 한 이름 */
  let current = "";
  let waiting = false;
  let taken = "";
  /** 자동 이름: 남은 다시 보내기 (0 아직 안 함, -1 그만둠) */
  let autoLeft = 0;
  let autoTimer = 0;
  const auto = () => send(randomNick(getLang(), true));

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
    drawNameTag(ctx, input.value.trim(), pos.x, nameY(pos, { hat: me.hat >= 0, bubble: false, emote: false, lift: floatTop({ outfit: me.outfit, hat: me.hat, draft: me.draft }) }), font());
  };

  const update = () => {
    const name = input.value.trim();
    const n = nickLen(name);
    const why = nickProblem(name);
    const tx = t();
    count.textContent = `${n}/${NICK_MAX}`;
    // 한 글자일 때만 "2자 이상" (비었을 때는 말없이 버튼만 잠근다)
    msg.textContent = taken && name === taken ? tx.nickTaken
      : why === "char" ? tx.nickChar : why === "banned" ? tx.nickBanned : why === "short" && n > 0 ? tx.nickShort : "";
    ok.disabled = waiting || why !== null || name === current || (!!taken && name === taken);
    paint();
  };
  const tidy = () => {
    const v = tidyNick(input.value);
    if (v !== input.value) input.value = v;
    update();
  };
  const hide = () => {
    root.hidden = true;
    waiting = false;
  };

  // 한글·가나 조합 중에는 자르지 않고 조합이 끝나면 다듬는다
  input.addEventListener("input", (e) => ((e as InputEvent).isComposing ? update() : tidy()));
  input.addEventListener("compositionend", tidy);
  q<HTMLButtonElement>(".nick-dice").onclick = () => {
    input.value = randomNick(getLang(), false);
    update();
  };
  q<HTMLButtonElement>(".panel-close").onclick = hide;
  form.onsubmit = (e) => {
    e.preventDefault();
    if (ok.disabled) return;
    waiting = true;
    update();
    send(input.value.trim());
  };
  new ResizeObserver(paint).observe(art);
  void document.fonts.ready.then(paint);

  return {
    /** 서버 저장의 내 이름 (들어옴·바뀜마다). 없으면 자동 이름을 보낸다, 창에서 바꾼 게 받아들여졌으면 창을 닫는다 */
    saved(nick: string) {
      if (waiting && nick !== current) hide();
      current = nick;
      if (nick) {
        autoLeft = 0;
        clearTimeout(autoTimer);
      } else if (autoLeft === 0) {
        autoLeft = AUTO_TRIES;
        auto();
      }
    },
    /** 바꾸기 창 (지금 이름을 넣어 둔다) */
    open() {
      if (!root.hidden || !current) return;
      input.value = current;
      waiting = false;
      taken = "";
      root.hidden = false;
      update();
      input.focus();
      input.select();
    },
    /** 서버가 안 받아 줌: 창이면 남이 쓰는 이름인지 알리고 다시 누를 수 있게, 자동 이름이면 다른 이름으로 조금 뒤에 */
    refused(why: NoWhy) {
      if (waiting) {
        waiting = false;
        if (why === "taken") taken = input.value.trim();
        update();
        input.focus();
      } else if (autoLeft > 0) {
        autoLeft = autoLeft > 1 ? autoLeft - 1 : -1;
        if (autoLeft > 0) autoTimer = window.setTimeout(auto, AUTO_GAP);
      }
    },
    isOpen: () => !root.hidden,
    /** 알림 글자를 다시 (언어가 바뀜, 나머지 글자는 게임이 root 째로 바꾼다) */
    refresh: () => void (!root.hidden && update()),
    /** 게임을 끝낼 때 */
    stop: () => clearTimeout(autoTimer),
  };
}
