import { applyTexts, mountIcons } from "@party/ui";
import { getLang } from "@party/ui/lang";
import { Check, Clock, Delete, Pencil, Search, SendHorizontal, X, Zap } from "lucide";
import { findSplit, findWords } from "./saysearch";
import { CATS, type Cat } from "./sayshelf";
import { cleanSay, DEFAULT_SHORTCUTS, isOldWord, SAY_MAX, type SayPick, sentence, tabWords, WORDS } from "./saywords";
import { t, type Texts } from "./texts";

/**
 * 말풍선 창: 목록, 탭 또는 찾기, 아래 조합 줄(고른 단어 · 지우기 · 보내기).
 * 바로 탭은 누르면 바로 말한다. 다른 탭·찾기는 누르면 조합 줄에 붙고 다시 누르면 빠진다.
 * 찾기에서 Enter 는 첫 단어, 빈 찾기에서 Enter 는 보내기. 최근은 이 기기에 남긴다.
 * 자리: 말풍선 버튼 왼쪽 (예전 말풍선 창 자리, 조금 크게). 폰 자판이 올라와 가리면 그만큼 위로 올라간다.
 */

type Tab = "quick" | "recent" | Cat;
const TABS: readonly Tab[] = ["quick", "recent", ...CATS];
const TAB_TEXT: Record<Cat, keyof Texts> = { short: "talkShort", feel: "talkFeel", do: "talkDo", thing: "talkThing", town: "talkTown" };
/** 탭 단추: 바로 탭은 번개 아이콘 (글자는 읽어 주기용) */
const tabHtml = (c: Tab) => (c === "recent"
  ? `<button type="button" data-tab="recent"><i data-icon="clock"></i></button>`
  : c === "quick"
  ? `<button type="button" data-tab="quick" data-t-label="talkQuick"><i data-icon="zap"></i></button>`
  : `<button type="button" data-tab="${c}" data-t="${TAB_TEXT[c]}"></button>`);
/** 최근에 한 말: 기기에 남기는 열쇠 · 수 */
const RECENT_KEY = "fish.say";
const SHORTCUT_KEY = "fish.say.shortcuts";
const RECENT_MAX = 8;
/** 화면 가장자리와 띄우는 만큼 · 창이 버튼과 띄우는 만큼 (style.css 의 right 와 같게) (px) */
const EDGE = 8;
const GAP = 8;

const keyOf = (p: SayPick) => p.words.join();

function load(key: string, limit: number, fallback: SayPick[] = []): SayPick[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return Array.isArray(raw) ? raw.flatMap((r) => cleanSay(r) ?? []).filter(p => !p.words.some(isOldWord)).slice(0, limit) : fallback;
  } catch {
    return fallback;
  }
}

/** 말풍선에 보일 글자 (지금 언어) */
export const sayText = (p: SayPick): string => sentence(p.words, getLang());

/**
 * anchor: 말풍선 버튼 (창은 버튼을 감싼 .quick-tool 안에 붙는다) · send: 고른 것 (보내기 간격은 부르는 쪽이 본다)
 * typing: 말하려는 중 알리기 (typing.ts): 열거나 만지면 poke, 말하지 않고 닫으면 quit
 */
export function createSay(anchor: HTMLElement, send: (pick: SayPick) => void, typing?: { poke(): void; quit(): void }) {
  const root = document.createElement("section");
  root.className = "panel panel-window say-pop";
  root.id = "fish-speech";
  root.setAttribute("role", "dialog");
  root.dataset.tLabel = "speech";
  root.hidden = true;
  root.innerHTML = `
    <div class="say-nav">
      <div class="seg say-tabs">${TABS.map(tabHtml).join("")}</div>
    </div>
    <div class="panel-content say-list"></div>
    <div class="say-find">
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
  mountIcons(root, { Clock, Delete, Search, SendHorizontal, X, Zap });
  const q = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const chips = q(".say-chips");
  const erase = q<HTMLButtonElement>(".say-erase");
  const sendBtn = q<HTMLButtonElement>(".say-send");
  const input = q<HTMLInputElement>(".say-input");
  const nav = q(".say-nav");
  const find = q(".say-find");
  const cancel = q<HTMLButtonElement>(".say-cancel");
  {
    const fields = document.createElement("div");
    fields.className = "say-fields";
    chips.before(fields);
    const selected = document.createElement("div");
    selected.className = "say-selected";
    selected.append(chips, erase);
    fields.append(selected, find);
    find.hidden = false;
    cancel.hidden = true;
  }
  const list = q(".say-list");
  const tabBtns = [...root.querySelectorAll<HTMLButtonElement>(".say-tabs button")];

  let tab: Tab = "quick";
  let editing = false;
  const editButton = button("say-edit", "", () => {
    editing = !editing;
    list.scrollTop = 0;
    drawList();
  });
  editButton.hidden = true;
  root.append(editButton);
  let picked: number[] = [];
  let recent = load(RECENT_KEY, RECENT_MAX);
  let shortcuts = load(SHORTCUT_KEY, Infinity, DEFAULT_SHORTCUTS);

  const save = (key: string, rows: SayPick[]) => {
    try { localStorage.setItem(key, JSON.stringify(rows)); } catch { /* 이번 화면에서만 유지 */ }
  };
  const remember = (p: SayPick) => {
    recent = [p, ...recent.filter((r) => keyOf(r) !== keyOf(p))].slice(0, RECENT_MAX);
    save(RECENT_KEY, recent);
  };
  const pick = (p: SayPick) => {
    remember(p);
    picked = [];
    input.value = "";
    hide();
    send(p);
  };

  const hasShortcut = (p: SayPick) => shortcuts.some((v) => keyOf(v) === keyOf(p));
  const addShortcut = (p: SayPick) => {
    if (!p.words.length || hasShortcut(p)) return;
    shortcuts = [p, ...shortcuts];
    save(SHORTCUT_KEY, shortcuts);
    draw();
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

  const drawList = () => {
    const lang = getLang();
    const tx = t();
    const query = input.value.trim();
    const canEdit = !nav.hidden;
    editButton.hidden = !canEdit;
    root.classList.toggle("say-quick-edit", canEdit);
    if (!canEdit) editing = false;
    if (canEdit) {
      editButton.innerHTML = editing ? '<i data-icon="check"></i>' : tab === "quick" ? '<i data-icon="pencil"></i>' : '<i data-icon="zap"></i>';
      const label = editing ? tx.talkEditDone : tab === "quick" ? tx.talkShortcutEdit : tx.talkShortcutAddMode;
      editButton.setAttribute("aria-label", label);
      editButton.setAttribute("aria-pressed", String(editing));
      editButton.title = label;
      mountIcons(editButton, { Check, Pencil, Zap });
    }
    tabBtns.forEach((b) => b.classList.toggle("on", !query && b.dataset.tab === tab));
    if (!nav.hidden && (tab === "quick" || tab === "recent")) {
      const quick = tab === "quick";
      const rows = quick ? shortcuts : recent;
      const words = t();
      list.replaceChildren(...rows.map((p) => {
        const pair = document.createElement("div");
        pair.className = "say-pair";
        const added = !quick && hasShortcut(p);
        const action = button(quick ? "say-remove" : "say-add", "", () => {
          if (!quick) return addShortcut(p);
          shortcuts = shortcuts.filter((v) => keyOf(v) !== keyOf(p));
          // 기본 문장도 최근 탭에서 되돌릴 수 있게 한다.
          if (!recent.some((v) => keyOf(v) === keyOf(p))) remember(p);
          save(SHORTCUT_KEY, shortcuts);
          draw();
        });
        action.innerHTML = quick ? '<i data-icon="x"></i>' : '<i data-icon="zap"></i>';
        action.disabled = added;
        action.title = quick ? words.talkShortcutRemove : added ? words.talkShortcutAdded : words.talkShortcutAdd;
        action.setAttribute("aria-label", action.title + " " + sayText(p));
        const message = button("say-sentence", sayText(p), () => pick(p));
        message.disabled = editing;
        pair.append(message);
        if (editing) pair.append(action);
        return pair;
      }));
      mountIcons(list, { X, Zap });
      if (!rows.length) {
        const empty = document.createElement("p");
        empty.className = "say-empty";
        empty.textContent = quick ? words.talkShortcutEmpty : words.talkRecentEmpty;
        list.append(empty);
      }
      return;
    }
    const category = tab === "quick" || tab === "recent" ? "short" : tab;
    const ids = query ? findWords(query, lang) : tabWords[category];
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
      if (!editing) return b;
      const pair = document.createElement("div");
      pair.className = "say-word-pair";
      const p = { words: [id] };
      const action = button("say-add", "", () => addShortcut(p));
      action.innerHTML = '<i data-icon="zap"></i>';
      action.disabled = hasShortcut(p);
      action.title = action.disabled ? tx.talkShortcutAdded : tx.talkShortcutAdd;
      action.setAttribute("aria-label", action.title + " " + sayText(p));
      b.disabled = true;
      pair.append(b, action);
      return pair;
    }));
    if (editing) mountIcons(list, { Zap });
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
    if (nav.hidden && document.activeElement !== input) input.focus({ preventScroll: true });
    draw();
  };

  /** 자리는 CSS (말풍선 버튼 왼쪽, 버튼 높이에서 아래로). 폭은 버튼 왼쪽 남은 곳까지,
   *  보이는 화면 아래로 넘치면 (폰 자판이 올라옴) 넘친 만큼 위로 올린다 */
  const lift = () => {
    root.style.maxWidth = `${anchor.getBoundingClientRect().left - GAP - EDGE}px`;
    root.style.maxHeight = `${(visualViewport?.height ?? innerHeight) - EDGE * 2}px`;
    root.style.translate = "";
    // 열리며 커지는 동안(pop-in)에도 다 커진 크기로 잰다
    const r = root.getBoundingClientRect(), mid = (r.top + r.bottom) / 2, half = root.offsetHeight / 2;
    const vTop = visualViewport?.offsetTop ?? 0;
    const vBottom = vTop + (visualViewport?.height ?? innerHeight);
    const over = mid + half - (vBottom - EDGE);
    const shift = Math.max(vTop + EDGE - (mid - half), Math.min(0, -over));
    if (shift) root.style.translate = `0 ${shift}px`;
  };

  const setSearch = (active: boolean) => {
    nav.hidden = active;
    cancel.hidden = !active;
    input.value = "";
    drawList();
    list.scrollTop = 0;
    if (active) input.focus({ preventScroll: true });
    else input.blur();
  };
  input.addEventListener("focus", () => { if (!nav.hidden) setSearch(true); });
  q(".say-cancel").onclick = () => setSearch(false);
  root.addEventListener("keydown", (e) => {
    if (!nav.hidden || e.key !== "Escape" || e.isComposing) return;
    e.stopPropagation();
    setSearch(false);
  });
  tabBtns.forEach((b) => (b.onclick = () => {
    editing = false;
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
  root.addEventListener("pointerdown", () => typing?.poke());
  input.addEventListener("input", () => {
    typing?.poke();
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

  /** 말하지 않고 닫는다 */
  function close() {
    if (root.hidden) return;
    hide();
    typing?.quit();
  }

  function hide() {
    editing = false;
    input.blur();
    root.hidden = true;
    anchor.setAttribute("aria-expanded", "false");
    watch(false);
  }

  /** 연다: 만들던 문장이 없으면 바로 탭부터 */
  function open() {
    if (!root.hidden) return;
    if (!picked.length) tab = "quick";
    nav.hidden = false;
    cancel.hidden = true;
    input.value = "";
    root.hidden = false;
    anchor.setAttribute("aria-expanded", "true");
    draw();
    lift();
    watch(true);
    list.scrollTop = 0;
    typing?.poke();
  }

  const refresh = () => {
    applyTexts(root, t());
    const history = q('[data-tab="recent"]');
    history.title = t().talkRecent;
    history.setAttribute("aria-label", history.title);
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
