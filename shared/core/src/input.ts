/** 지금 눌려 있는 키 (KeyboardEvent.code 기준, 예: "ArrowLeft", "Space"). */
const down = new Set<string>();

addEventListener("keydown", (e) => down.add(e.code));
addEventListener("keyup", (e) => down.delete(e.code));
addEventListener("blur", () => down.clear());

export function isDown(code: string): boolean {
  return down.has(code);
}
