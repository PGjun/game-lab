import { applyTexts, mountIcons } from "@party/ui";
import { getLang } from "@party/ui/lang";
import { Delete, Search, SendHorizontal, X, Zap } from "lucide";
import { findSplit, findWords } from "./saysearch";
import { CATS, type Cat, cleanSay, PHRASES, SAY_MAX, type SayPick, sentence, wordChoices, WORDS } from "./saywords";
import { t, type Texts } from "./texts";

/**
 * 말풍선 창: 목록, 탭 또는 찾기, 아래 조합 줄(고른 단어 · 지우기 · 보내기).
 * 바로 탭은 누르면 바로 말한다. 다른 탭·찾기는 누르면 조합 줄에 붙고 다시 누르면 빠진다.
 * 찾기에서 Enter 는 첫 단어, 빈 찾기에서 Enter 는 보내기. 최근은 이 기기에 남긴다.
 * 자리: 말풍선 버튼 왼쪽 (예전 말풍선 창 자리, 조금 크게). 폰 자판이 올라와 가리면 그만큼 위로 올라간다.
 */

type Tab = "quick" | Cat;
const TABS: readonly Tab[] = ["quick", ...CATS];
const TAB_TEXT: Record<Cat, keyof Texts> = { short: "talkShort", thing: "talkThing", when: "talkWhen", do: "talkDo", feel: "talkFeel" };
/** 탭 단추: 바로 탭은 번개 아이콘 (글자는 읽어 주기용) */
const tabHtml = (c: Tab) => (c === "quick"
  ? `<button type="button" data-tab="quick" data-t-label="talkQuick"><i data-icon="zap"></i></button>`
  : `<button type="button" data-tab="${c}" data-t="${TAB_TEXT[c]}"></button>`);
/** 최근에 한 말: 기기에 남기는 열쇠 · 수 */
const RECENT_KEY = "fish.say";
const RECENT_MAX = 8;
/** 화면 가장자리와 띄우는 만큼 · 창이 버튼과 띄우는 만큼 (style.css 의 right 와 같게) (px) */
const EDGE = 8;
const GAP = 8;

const keyOf = (p: SayPick) => p.words.join();

function loadRecent(): SayPick[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.flatMap((r) => cleanSay(r) ?? []).slice(0, RECENT_MAX) : [];
  } catch {
    return [];
  }
}

/** 말풍선에 보일 글자 (지금 언어) */
export const sayText = (p: SayPick): string => sentence(p.words, getLang());

/** anchor: 말풍선 버튼 (창은 버튼을 감싼 .quick-tool 안에 붙는다) · send: 고른 것 (보내기 간격은 부르는 쪽이 본다) */
export function createSay(anchor: HTMLElement, send: (pick: SayPick) => void) {
  const root = document.createElement("section");
  root.className = "panel panel-window say-pop";
  root.id = "fish-speech";
  root.setAttribute("role", "dialog");
  root.dataset.tLabel = "speech";
  root.hidden = true;
  root.innerHTML = `
    <div class="panel-content say-list"></div>
    <div class="say-nav">
      <div class="seg say-tabs">${TABS.map(tabHtml).join("")}</div>
      <button type="button" class="say-search" data-t-label="talkFind"><i data-icon="search"></i></button>
    </div>
    <div class="say-find" hidden>
      <i data-icon="search"></i>
      <input class="say-input" autocomplete="off" enterkeyhint="go" spellcheck="false" data-t-label="talkFind">
      <button type="button" class="say-cancel" data-t-label="talkCancel"><i data-icon="x"></i></button>
    </div>
    <div class="say-line">
      <div class="say-chips"></div>
      <button type="button" class="icon-btn say-erase" data-t-label="talkErase"><i data-icon="delete"></i></button>
      <button type="button" class="icon-btn say-send" data-t-label="talkSend"><i data-icon="send-horizontal"></i></button>
    </div>`;
  anchor.parentElement!.append(root);
  mountIcons(root, { Delete, Search, SendHorizontal, X, Zap });
  const q = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const chips = q(".say-chips");
  const erase = q<HTMLButtonElement>(".say-erase");
  const sendBtn = q<HTMLButtonElement>(".say-send");
  const input = q<HTMLInputElement>(".say-input");
  const nav = q(".say-nav");
  const find = q(".say-find");
  const search = q<HTMLButtonElement>(".say-search");
  const list = q(".say-list");
  const tabBtns = [...root.querySelectorAll<HTMLButtonElement>(".say-tabs button")];

  let tab: Tab = "quick";
  let picked: number[] = [];
  let recent = loadRecent();

  const pick = (p: SayPick) => {
    recent = [p, ...recent.filter((r) => keyOf(r) !== keyOf(p))].slice(0, RECENT_MAX);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
    } catch {
      // 저장 못 해도 이번 판엔 남는다
    }
    picked = [];
    input.value = "";
    close();
    send(p);
  };

  const drawLine = () => {
    const lang = getLang();
    chips.replaceChildren(...picked.map((id, i) => button("say-chip", WORDS[id]![lang], () => {
      picked.splice(i, 1);
      draw();
    })));
    chips.scrollLeft = chips.scrollWidth;
    erase.disabled = sendBtn.disabled = picked.length === 0;
  };

  /** 바로 탭: 최근에 한 말 다음에 아직 안 한 바로 쓰는 말 */
  const sentences = (): SayPick[] => {
    const used = new Set<string>();
    return [...recent, ...PHRASES].filter((p) => {
      const key = keyOf(p);
      if (used.has(key)) return false;
      used.add(key);
      return true;
    });
  };

  const drawList = () => {
    const lang = getLang();
    const tx = t();
    const query = input.value.trim();
    tabBtns.forEach((b) => b.classList.toggle("on", !query && b.dataset.tab === tab));
    if (find.hidden && tab === "quick") {
      list.replaceChildren(...sentences().map((p) => button("say-sentence", sayText(p), () => pick(p))));
      return;
    }
    const category = tab === "quick" ? "short" : tab;
    const ids = query ? findWords(query, lang) : wordChoices.filter((id) => WORDS[id]!.cat === category);
    if (!ids.length) {
      const empty = document.createElement("p");
      empty.className = "say-empty";
      empty.textContent = tx.talkNone;
      list.replaceChildren(empty);
      return;
    }
    const full = picked.length >= SAY_MAX;
    list.replaceChildren(...ids.map((id) => {
      const b = button("say-word", WORDS[id]![lang], () => add(id));
      b.disabled = full;
      return b;
    }));
  };

  const draw = () => {
    drawLine();
    drawList();
  };

  /** 단어 붙이기: 찾던 중이면 찾기를 비우고 다음 단어를 바로 칠 수 있게 */
  const add = (id: number) => {
    if (picked.length >= SAY_MAX) return;
    picked.push(id);
    if (input.value) {
      const lang = getLang();
      const pair = findSplit(input.value, lang);
      input.value = pair?.[0] === id && picked.length < SAY_MAX
        ? pair.slice(1).map((part) => WORDS[part]![lang]).join(" ") : "";
    }
    if (!find.hidden && document.activeElement !== input) input.focus({ preventScroll: true });
    draw();
  };

  /** 자리는 CSS (말풍선 버튼 왼쪽, 버튼 높이에서 아래로). 폭은 버튼 왼쪽 남은 곳까지,
   *  보이는 화면 아래로 넘치면 (폰 자판이 올라옴) 넘친 만큼 위로 올린다 */
  const lift = () => {
    root.style.maxWidth = `${anchor.getBoundingClientRect().left - GAP - EDGE}px`;
    root.style.maxHeight = `${(visualViewport?.height ?? innerHeight) - EDGE * 2}px`;
    root.style.translate = "";
    const r = root.getBoundingClientRect();
    const vTop = visualViewport?.offsetTop ?? 0;
    const vBottom = vTop + (visualViewport?.height ?? innerHeight);
    const over = r.bottom - (vBottom - EDGE);
    const shift = Math.max(vTop + EDGE - r.top, Math.min(0, -over));
    if (shift) root.style.translate = `0 ${shift}px`;
  };

  const setSearch = (active: boolean) => {
    nav.hidden = active;
    find.hidden = !active;
    input.value = "";
    drawList();
    list.scrollTop = 0;
    (active ? input : search).focus({ preventScroll: true });
  };
  search.onclick = () => setSearch(true);
  q(".say-cancel").onclick = () => setSearch(false);
  root.addEventListener("keydown", (e) => {
    if (find.hidden || e.key !== "Escape" || e.isComposing) return;
    e.stopPropagation();
    setSearch(false);
  });
  tabBtns.forEach((b) => (b.onclick = () => {
    tab = b.dataset.tab as Tab;
    input.value = "";
    drawList();
    list.scrollTop = 0;
  }));
  erase.onclick = () => {
    picked.pop();
    draw();
  };
  sendBtn.onclick = () => picked.length && pick({ words: [...picked] });
  input.addEventListener("input", () => {
    drawList();
    list.scrollTop = 0;
  });
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    e.preventDefault();
    const query = input.value.trim();
    const first = query ? findWords(query, getLang())[0] : undefined;
    if (first !== undefined) add(first);
    else if (!query && picked.length) pick({ words: [...picked] });
  });

  function button(cls: string, text: string, onclick: () => void) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.textContent = text;
    b.onclick = onclick;
    return b;
  }

  // 글꼴 로딩이나 화면 회전으로 창 크기가 달라져도 마지막 단어와 창 아래쪽이 보이게 한다.
  const resize = new ResizeObserver(() => {
    lift();
    chips.scrollLeft = chips.scrollWidth;
  });
  function watch(on: boolean) {
    if (on) resize.observe(root);
    else resize.disconnect();
    const f = on ? addEventListener : removeEventListener;
    f("resize", lift);
    if (visualViewport) {
      const g = on ? visualViewport.addEventListener.bind(visualViewport) : visualViewport.removeEventListener.bind(visualViewport);
      g("resize", lift);
      g("scroll", lift);
    }
  }

  function close() {
    if (root.hidden) return;
    root.hidden = true;
    anchor.setAttribute("aria-expanded", "false");
    watch(false);
  }

  /** 연다: 만들던 문장이 없으면 바로 탭부터 */
  function open() {
    if (!root.hidden) return;
    if (!picked.length) tab = "quick";
    nav.hidden = false;
    find.hidden = true;
    input.value = "";
    root.hidden = false;
    anchor.setAttribute("aria-expanded", "true");
    draw();
    lift();
    watch(true);
    list.scrollTop = 0;
  }

  const refresh = () => {
    applyTexts(root, t());
    input.placeholder = t().talkFind;
    if (!root.hidden) draw();
  };
  refresh();

  return {
    root,
    open,
    close,
    toggle: () => (root.hidden ? open() : close()),
    isOpen: () => !root.hidden,
    /** 언어가 바뀜 */
    refresh,
    /** 게임을 끝낼 때 */
    stop: () => {
      watch(false);
      root.remove();
    },
  };
}
