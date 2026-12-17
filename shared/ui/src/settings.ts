import { ChevronLeft, ChevronRight, Languages, Music, MousePointerClick, Users, Volume2, Waves, X } from "lucide";
import { iconEl } from "./icons";
import { LANGS, getLang, makeTexts, onLangChange, setLang } from "./lang";

const t = makeTexts({
  ko: { settings: "설정", language: "언어", sound: "소리", music: "배경음악", ambience: "환경음", effects: "효과음", ui: "UI 소리", others: "다른 플레이어 효과음", close: "닫기", back: "뒤로" },
  ja: { settings: "設定", language: "言語", sound: "サウンド", music: "BGM", ambience: "環境音", effects: "効果音", ui: "操作音", others: "他のプレイヤーの効果音", close: "閉じる", back: "もどる" },
});

const volumeKey = "party.townVolume";
const changes = new EventTarget();
export function townVolume() {
  const read = (key: string) => {
    const saved = Number(localStorage.getItem(volumeKey + "." + key) ?? localStorage.getItem(volumeKey) ?? 55);
    return Number.isFinite(saved) ? Math.min(100, Math.max(0, saved)) / 100 : .55;
  };
  return {
    music: read("music"), ambience: read("ambience"), effects: read("effects"), ui: read("ui"),
    others: localStorage.getItem(volumeKey + ".others") !== "off",
  };
}
export function onTownVolumeChange(fn: () => void) {
  changes.addEventListener("change", fn);
  return () => changes.removeEventListener("change", fn);
}

/**
 * 설정 창(언어·소리)을 만든다. 여는 버튼은 부르는 쪽이 둔다.
 * 소리 조절은 한 단계 안쪽 (소리 › 를 누르면 같은 창에서 소리 화면, 머리의 ‹ 로 돌아온다).
 * panel: 줄을 더 붙일 창 (첫 화면), open·close: 창 열고 닫기 (열 때는 늘 첫 화면)
 */
export function mountSettings(): { panel: HTMLElement; open: () => void; close: () => void } {
  const overlay = document.createElement("div");
  overlay.className = "overlay panel-overlay";
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="panel panel-window settings-window" role="dialog" aria-labelledby="settings-title">
      <header class="panel-header">
        <button class="icon-btn panel-back" hidden></button>
        <h2 class="panel-title" id="settings-title"></h2>
        <button class="icon-btn panel-close"></button>
      </header>
      <div class="panel-content settings-main">
        <div class="setting-row">
          <span class="setting-label lang-label"></span>
          <div class="seg"></div>
        </div>
        <button type="button" class="setting-row setting-link">
          <span class="setting-label sound-label"></span>
        </button>
      </div>
      <div class="panel-content settings-sound" hidden></div>
    </div>`;
  document.body.append(overlay);

  const q = <T extends Element>(sel: string) => overlay.querySelector<T>(sel)!;
  const content = q<HTMLElement>(".settings-main");
  const soundPage = q<HTMLElement>(".settings-sound");
  const title = q(".panel-title");
  const close = q<HTMLButtonElement>(".panel-close");
  close.append(iconEl(X));
  const back = q<HTMLButtonElement>(".panel-back");
  back.append(iconEl(ChevronLeft));
  const labelText = document.createElement("span");
  q(".lang-label").append(iconEl(Languages), labelText);
  const soundLink = q<HTMLButtonElement>(".setting-link");
  const soundText = document.createElement("span");
  q(".sound-label").append(iconEl(Volume2), soundText);
  soundLink.append(iconEl(ChevronRight, { class: "setting-go" }));

  const seg = q(".seg");
  const langBtns = LANGS.map(({ id, label }) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => setLang(id);
    seg.append(b);
    return { id, b };
  });

  const initial = townVolume();
  const controls = ([
    ["music", Music], ["ambience", Waves], ["effects", Volume2], ["ui", MousePointerClick], ["others", Users],
  ] as const).map(([key, icon]) => {
    const row = document.createElement("label");
    row.className = "setting-row sound-row";
    const caption = document.createElement("span");
    caption.className = "setting-label";
    const text = document.createElement("span");
    caption.append(iconEl(icon), text);
    const input = document.createElement("input");
    if (key === "others") {
      input.type = "checkbox";
      input.setAttribute("role", "switch");
      input.checked = initial.others;
    } else {
      input.type = "range";
      input.value = String(Math.round(initial[key]*100));
    }
    row.append(caption, input);
    soundPage.append(row);
    input.oninput = () => {
      localStorage.setItem(volumeKey + "." + key, key === "others" ? (input.checked ? "on" : "off") : input.value);
      changes.dispatchEvent(new Event("change"));
    };
    return { key, text, input };
  });

  window.addEventListener("storage", event => {
    if (!event.key?.startsWith(volumeKey)) return;
    const saved = townVolume();
    for (const { key, input } of controls) {
      if (key === "others") input.checked = saved.others;
      else input.value = String(Math.round(saved[key]*100));
    }
    changes.dispatchEvent(new Event("change"));
  });

  /** 첫 화면 · 소리 화면 */
  let inSound = false;
  const render = () => {
    const tx = t();
    close.setAttribute("aria-label", tx.close);
    back.setAttribute("aria-label", tx.back);
    title.textContent = inSound ? tx.sound : tx.settings;
    labelText.textContent = tx.language;
    soundText.textContent = tx.sound;
    for (const { key, text } of controls) text.textContent = tx[key];
    for (const { id, b } of langBtns) b.classList.toggle("on", id === getLang());
  };
  render();
  onLangChange(render);

  const page = (sound: boolean) => {
    inSound = sound;
    content.hidden = sound;
    soundPage.hidden = !sound;
    back.hidden = !sound;
    render();
    (sound ? soundPage : content).scrollTop = 0;
  };
  soundLink.onclick = () => {
    page(true);
    back.focus();
  };
  back.onclick = () => {
    page(false);
    soundLink.focus();
  };

  const open = () => {
    page(false);
    overlay.hidden = false;
  };
  close.onclick = () => (overlay.hidden = true);
  overlay.onclick = (e) => {
    if (e.target === overlay) overlay.hidden = true;
  };
  return { panel: content, open, close: () => (overlay.hidden = true) };
}
