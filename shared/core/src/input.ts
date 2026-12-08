/** 지금 눌려 있는 키 (KeyboardEvent.code 기준, 예: "ArrowLeft", "Space"). */
const down = new Set<string>();

/** 글자 칸에 쓰는 중인 키 (게임 조작으로 받지 않는다) */
export const typing = (e: Event): boolean =>
  e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));

addEventListener("keydown", (e) => {
  if (!typing(e)) down.add(e.code);
});
addEventListener("keyup", (e) => down.delete(e.code));
addEventListener("blur", () => down.clear());

export function isDown(code: string): boolean {
  return down.has(code);
}
