import { BLOB_R, PLAYER_COLORS } from "@party/art";
import { getLang } from "@party/ui";
import { screenDpr } from "./camera";
import { HAT_ORDER, OUTFIT_ORDER } from "./costumeui";
import { ownsStyle, STYLE_COUNT, type Save, type StylePart } from "./economy";
import { clothesCanvas, drawKid, hoodedClothes, kidCanvas, type KidLookPick } from "./kid";
import type { Panels } from "./panels";
import { BLUSHES, EYES, HATS, OUTFITS, SHAPES } from "./shop";
import { t } from "./texts";
import type { FishView } from "./view";
import "./wardrobe.css";

type Tab = "outfit" | "hat" | StylePart | "color";
type Look = KidLookPick & { color: number };
const PIC = 58;
/** 칸 그림: 얼굴만 크게 · 머리와 윗몸 */
const face = (l: Look) => kidCanvas(l.color, l, PIC, PIC / 42, PIC * 0.55);
const upper = (l: Look) => kidCanvas(l.color, l, PIC, PIC / 58, PIC * 0.59);

/**
 * 옷장 창 (오른쪽 위 메뉴): 가진 것만 나오고 누르면 바로 바뀐다. 사는 곳은 옷가게 (costumeui.ts).
 * 셈은 서버가 한다: 누르면 on.* 로 보내고, 바뀐 저장이 오면 refresh 로 다시 그린다. 위 그림은 열려 있을 때만 매 프레임
 */
export function createWardrobe(
  v: FishView,
  save: Save,
  panels: Panels,
  myLook: () => Look,
  on: { dress(outfit: number): void; wear(hat: number): void; style(part: StylePart, id: number): void; color(color: number): void },
) {
  let tab: Tab = "outfit";
  /** 위 그림에 이름이 보이는 번호 (-1 없음) */
  let picked = -1;
  const ctx = v.wardCanvas.getContext("2d")!;

  /** 머리·얼굴이 보이게 머리에 쓴 것과 후드 옷을 벗은 모습 */
  const bare = (l: Look): Look => ({ ...l, hat: -1, outfit: hoodedClothes(l) ? -1 : l.outfit });
  /** 이 탭에서 가진 번호들 */
  const owned = (): number[] => {
    if (tab === "outfit") return OUTFIT_ORDER.filter((i) => save.outfits.includes(i));
    if (tab === "hat") return HAT_ORDER.filter((i) => save.hats.includes(i));
    if (tab === "color") return [...PLAYER_COLORS.keys()];
    const part = tab;
    return Array.from({ length: STYLE_COUNT[part] }, (_, i) => i).filter((i) => ownsStyle(save, part, i));
  };
  const current = () => (tab === "color" ? myLook().color : save[tab]);
  const nameOf = (i: number): string => {
    const lang = getLang();
    if (tab === "color") return `${t().colors} ${i + 1}`;
    if (tab === "hair") return `${t().hairNo} ${i + 1}`;
    return { outfit: OUTFITS, hat: HATS, eye: EYES, blush: BLUSHES, shape: SHAPES }[tab][i][lang];
  };
  const picture = (i: number): HTMLCanvasElement => {
    const me = myLook();
    if (tab === "outfit") return clothesCanvas(me.color, { ...me, outfit: i }, PIC);
    if (tab === "hat") return upper({ ...bare(me), hat: i });
    if (tab === "color") return upper({ ...bare(me), color: i });
    return face({ ...bare(me), [tab]: i });
  };
  const put = (i: number) => {
    if (i === current()) return;
    if (tab === "outfit") on.dress(i);
    else if (tab === "hat") on.wear(i);
    else if (tab === "color") on.color(i);
    else on.style(tab, i);
  };

  /** 고른 것: 이름, 옷·장식은 입고 벗는 버튼 (나머지는 벗을 수 없어 없다. 색은 이름도 없다) */
  const pickedInfo = (): HTMLElement[] => {
    if (picked < 0 || tab === "color") return [];
    const name = document.createElement("span");
    name.className = "ward-name";
    name.textContent = nameOf(picked);
    if (tab !== "outfit" && tab !== "hat") return [name];
    const worn = picked === current();
    const b = document.createElement("button");
    b.type = "button";
    b.className = `btn small ${worn ? "ghost" : "mint"}`;
    b.textContent = worn ? t().unwear : tab === "outfit" ? t().dress : t().wear;
    b.onclick = () => {
      b.disabled = true;
      put(worn ? -1 : picked);
    };
    return [name, b];
  };

  const render = () => {
    v.wardTabs.querySelectorAll<HTMLButtonElement>("button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    const ids = owned();
    const now = current();
    v.wardGrid.replaceChildren(...ids.map((i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = i === now ? "slot on" : "slot";
      b.setAttribute("aria-label", nameOf(i));
      b.append(picture(i));
      b.onclick = () => {
        picked = i;
        v.wardPicked.replaceChildren(...pickedInfo());
        put(i);
      };
      return b;
    }));
    if (!ids.length) {
      const none = document.createElement("p");
      none.className = "slots-empty";
      none.textContent = t().empty;
      v.wardGrid.append(none);
    }
    v.wardPicked.replaceChildren(...pickedInfo());
  };
  /** 탭을 열면 지금 하고 있는 것이 골라져 있다 */
  const openTab = (to: Tab) => {
    tab = to;
    picked = current();
    v.wardGrid.parentElement!.scrollTop = 0;
    render();
  };
  v.wardTabs.querySelectorAll<HTMLButtonElement>("button").forEach((b) => (b.onclick = () => openTab(b.dataset.tab as Tab)));

  return {
    open() {
      panels.open(v.wardPanel);
      openTab(tab);
    },
    refresh: () => !v.wardPanel.hidden && render(),
    /** 매 프레임: 열려 있으면 위 그림의 나 (장식이 움직인다) */
    frame(time: number) {
      if (v.wardPanel.hidden) return;
      const { clientWidth: w, clientHeight: h } = v.wardCanvas;
      if (!w || !h) return;
      const dpr = screenDpr();
      const [pw, ph] = [Math.round(w * dpr), Math.round(h * dpr)];
      if (v.wardCanvas.width !== pw || v.wardCanvas.height !== ph) [v.wardCanvas.width, v.wardCanvas.height] = [pw, ph];
      // 장식 끝까지 들어가게 창 높이에 맞춘다
      const s = h / 96;
      const ground = h - 14 * s;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#d7e7a9";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#bfdb92";
      ctx.fillRect(0, ground - 10 * s, w, h);
      ctx.translate(w / 2, ground);
      ctx.scale(s, s);
      const me = tab === "outfit" || tab === "hat" ? myLook() : bare(myLook());
      drawKid(ctx, { x: 0, y: -BLOB_R }, me.color, time, { ...me, look: { x: Math.sin(time * 0.8) * 0.6, y: 0.3 }, step: 0, stride: 0 });
    },
  };
}
