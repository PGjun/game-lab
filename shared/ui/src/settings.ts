import { Languages, X } from "lucide";
import { iconEl } from "./icons";
import { LANGS, getLang, makeTexts, onLangChange, setLang } from "./lang";

const t = makeTexts({
  ko: { settings: "설정", language: "언어", close: "닫기" },
  ja: { settings: "設定", language: "言語", close: "閉じる" },
});

/**
 * 설정 창(언어 바꾸기)을 만든다. 여는 버튼은 부르는 쪽이 둔다.
 * panel: 줄을 더 붙일 창, open·close: 창 열고 닫기
 */
export function mountSettings(): { panel: HTMLElement; open: () => void; close: () => void } {
  const overlay = document.createElement("div");
  overlay.className = "overlay panel-overlay";
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="panel panel-window settings-window" role="dialog" aria-labelledby="settings-title">
      <header class="panel-header">
        <h2 class="panel-title" id="settings-title"></h2>
        <button class="icon-btn panel-close"></button>
      </header>
      <div class="panel-content">
        <div class="setting-row">
          <span class="setting-label"></span>
          <div class="seg"></div>
        </div>
      </div>
    </div>`;
  document.body.append(overlay);

  const q = <T extends Element>(sel: string) => overlay.querySelector<T>(sel)!;
  const content = q<HTMLElement>(".panel-content");
  const close = q<HTMLButtonElement>(".panel-close");
  close.append(iconEl(X));
  q(".setting-label").prepend(iconEl(Languages));
  const labelText = document.createElement("span");
  q(".setting-label").append(labelText);

  const seg = q(".seg");
  const langBtns = LANGS.map(({ id, label }) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => setLang(id);
    seg.append(b);
    return { id, b };
  });

  const render = () => {
    const tx = t();
    close.setAttribute("aria-label", tx.close);
    q(".panel-title").textContent = tx.settings;
    labelText.textContent = tx.language;
    for (const { id, b } of langBtns) b.classList.toggle("on", id === getLang());
  };
  render();
  onLangChange(render);

  const open = () => {
    overlay.hidden = false;
    content.scrollTop = 0;
  };
  close.onclick = () => (overlay.hidden = true);
  overlay.onclick = (e) => {
    if (e.target === overlay) overlay.hidden = true;
  };
  return { panel: content, open, close: () => (overlay.hidden = true) };
}
