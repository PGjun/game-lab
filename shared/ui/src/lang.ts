/** 언어 설정. 모든 게임이 같이 쓴다 (localStorage "party.lang"). */
export type Lang = "ko" | "ja";

export const LANGS: { id: Lang; label: string }[] = [
  { id: "ko", label: "한국어" },
  { id: "ja", label: "日本語" },
];

const KEY = "party.lang";
const listeners = new Set<(lang: Lang) => void>();

function load(): Lang {
  const saved = localStorage.getItem(KEY);
  if (saved === "ko" || saved === "ja") return saved;
  return navigator.language.startsWith("ja") ? "ja" : "ko";
}

let current = load();
document.documentElement.lang = current;

export const getLang = (): Lang => current;

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  localStorage.setItem(KEY, lang);
  document.documentElement.lang = lang;
  listeners.forEach((f) => f(lang));
}

/** 언어가 바뀔 때 부른다. 돌려준 함수를 부르면 그만 듣는다. */
export function onLangChange(f: (lang: Lang) => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

/** 언어별 글자 묶음에서 지금 언어 것을 돌려주는 함수를 만든다 */
export function makeTexts<T>(dict: Record<Lang, T>): () => T {
  return () => dict[current];
}

/** root 안의 [data-t="키"] 글자, [data-t-label="키"] aria-label 을 채운다 */
export function applyTexts(root: ParentNode, texts: Record<string, string>): void {
  root.querySelectorAll<HTMLElement>("[data-t]").forEach((el) => {
    const v = texts[el.dataset.t!];
    if (v !== undefined) el.textContent = v;
  });
  root.querySelectorAll<HTMLElement>("[data-t-label]").forEach((el) => {
    const v = texts[el.dataset.tLabel!];
    if (v !== undefined) el.setAttribute("aria-label", v);
  });
}
