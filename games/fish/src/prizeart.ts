import { getLang } from "@party/ui";
import { RARITY } from "./fishes";
import { fxIcon } from "./fxart";
import { THEMES, type Prize } from "./gacha";
import { clothesCanvas, kidCanvas } from "./kid";
import { rodIcon } from "./rodart";
import { BLUSHES, EYES, FX_NAMES, HAIR_NAMES, HATS, OUTFITS, ROD_SKINS, SHAPES } from "./shop";
import type { StageLook } from "./stagekid";
import { t } from "./texts";

/** 뽑기 상품의 이름 · 등급 색 · 목록 그림 (규칙은 gacha.ts) */

/** 등급 색: 이름과 main 은 물고기 등급과 같다 (흔함 빼고), 0 보통 ~ 3 전설 */
export const GRADES = [
  { dark: "#35865c", pale: "#d9f5dc" },
  { dark: "#3276b4", pale: "#d6ecff" },
  { dark: "#8745b3", pale: "#f0dcfb" },
  { dark: "#c98616", pale: "#fff0b8" },
].map((g, i) => ({ ...g, main: RARITY[i + 1].color as string }));
export const gradeName = (grade: number): string => t()[(["r1", "r2", "r3", "r4"] as const)[grade]];

/** 머리 모양 이름 (뽑기 전용만 이름이 있고 나머지는 번호) */
export const hairName = (i: number): string => HAIR_NAMES[i]?.[getLang()] ?? `${t().hairNo} ${i + 1}`;
export function prizeName({ slot, id }: Prize): string {
  if (slot === "hair") return hairName(id);
  return { outfit: OUTFITS, hat: HATS, eye: EYES, blush: BLUSHES, shape: SHAPES, rodSkin: ROD_SKINS, fx: FX_NAMES }[slot][id][getLang()];
}

/** 뽑기 이름 ("우주 뽑기") */
export const themeTitle = (theme: number): string => `${THEMES[theme].name[getLang()]} ${t().gacha}`;

/** 다른 것은 안 걸친 모습 */
export const plainLook = (color: number): StageLook => ({ color, hair: 0, eye: 0, blush: 0, shape: 0, outfit: -1, hat: -1, rodSkin: -1, fx: -1 });
/** 상품 하나만 걸친 모습 */
export const lookOf = ({ slot, id }: Prize, color: number): StageLook => ({ ...plainLook(color), [slot]: id });

/** 얼굴에 바짝 붙은 장식은 얼굴만 크게 */
const FACE_HATS = [26, 27, 29, 31, 32];
/** 가슴까지 내려와 얼굴만 크게 하면 잘리는 볼 (긴 수염·산타 수염) */
const LONG_BEARDS = [7, 8];
/** 목록 그림 (네모 size) */
export function prizeIcon(p: Prize, size: number): HTMLCanvasElement {
  if (p.slot === "rodSkin") return rodIcon(p.id, size);
  if (p.slot === "fx") return fxIcon(p.id, size);
  const w = lookOf(p, 0);
  if (p.slot === "outfit") return clothesCanvas(w.color, w, size);
  const near = p.slot === "hat" ? FACE_HATS.includes(p.id) : p.slot !== "blush" || !LONG_BEARDS.includes(p.id);
  return near ? kidCanvas(w.color, w, size, size / 42, size * 0.57) : kidCanvas(w.color, w, size, size / 58, size * 0.59);
}
