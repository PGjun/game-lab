import { PLAYER_COLORS } from "@party/art";
import "@party/ui";
import "../../games/fish/src/style.css";
import { drawKid, kidCanvas, type KidLookPick, type OutfitArt } from "../../games/fish/src/kid";
import { BLUSHES, EYES, HATS, OUTFITS, SHAPES } from "../../games/fish/src/shop";
import { HAT_ORDER, OUTFIT_ORDER } from "../../games/fish/src/costumeui";
import { HAIR_COUNT } from "../../games/fish/src/types";
import { FEAT_HATS } from "../../games/fish/src/feats";

/** 판매 전인 옷만 등록한다. 판매품은 OUTFITS에서 불러온다. */
const DRAFTS: { name: string; draft: OutfitArt }[] = [];

// ---------- 고른 모습 ----------
type Look = { color: number; hair: number; outfit: number; draft: number; hat: number; eye: number; blush: number; shape: number };
const params = new URLSearchParams(location.search);
// 이름을 줄이기 전에 공유한 시안 링크도 같은 상품을 연다.
const oldNames = new Map([
  ["꿀밤 곰돌이 집업", "곰돌이 후드"], ["곰돌이 집업", "곰돌이 후드"], ["별밤 마법사", "마법사 로브"],
  ["딸기 생크림 드레스", "딸기 드레스"], ["구름 우편 비행 재킷", "비행 재킷"],
  ["연못 요정 꽃잎 드레스", "꽃잎 드레스"], ["홈런 야구 점퍼", "야구 점퍼"],
  ["숲길 캠핑 셔츠", "캠핑 셔츠"], ["꿀밤 곰돌이 후드", "곰돌이 후드"],
  ["별밤 마법사 모자", "별빛 모자"], ["구름 우편 비행 고글", "비행 고글"],
  ["연못 요정 수련 머리핀", "수련 머리핀"], ["파도 데님 볼캡", "데님 볼캡"],
  ["민트팝 헤드폰", "민트 헤드폰"],
]);
function previewName(key: string) {
  const name = params.get(key) ?? "";
  return oldNames.get(name) ?? name;
}
const hatName = previewName("hat");
const draftName = hatName === "곰돌이 후드" ? hatName : previewName("draft");
const me: Look = {
  color: 0, hair: 0, eye: 0, blush: 0, shape: 0,
  outfit: OUTFITS.findIndex(o => o.ko === draftName),
  draft: DRAFTS.findIndex(d => d.name === draftName),
  hat: HATS.findIndex(h => h.ko === hatName),
};

const kidLook = (l: Look): KidLookPick => ({
  hair: l.hair,
  eye: l.eye,
  blush: l.blush,
  shape: l.shape,
  outfit: l.outfit,
  hat: l.hat,
  draft: l.draft >= 0 ? DRAFTS[l.draft].draft : undefined,
});

// ---------- 옷가게 창 (게임과 같은 모양) ----------
type Tab = "hair" | "outfit" | "hat" | "color" | "eye" | "blush" | "shape";
const TABS: [Tab, string][] = [["outfit", "옷"], ["hat", "장식"], ["hair", "머리"], ["eye", "눈"], ["blush", "볼"], ["shape", "얼굴"], ["color", "색"]];
let tab: Tab = "outfit";
const tabsEl = document.querySelector<HTMLElement>(".costume-tabs")!;
const listEl = document.querySelector<HTMLElement>(".costume-list")!;
const rewardListEl = document.querySelector<HTMLElement>(".achievement-rewards")!;
for (const [key, label] of TABS) {
  const b = document.createElement("button");
  b.dataset.tab = key;
  b.textContent = label;
  b.onclick = () => {
    tab = key;
    render();
  };
  tabsEl.append(b);
}

/** 한 줄: 미리보기 그림 · 이름 (시안이면 표시) · 입기/지금 */
function row(name: string, next: Look, now: boolean, faceZoom = false, draft = false) {
  const r = document.createElement("div");
  r.className = "buy-row";
  const ic = document.createElement("span");
  ic.className = "buy-icon";
  ic.append(faceZoom ? kidCanvas(next.color, kidLook(next), 46, 1.25, 25) : kidCanvas(next.color, kidLook(next), 46, 0.8, 27));
  const text = document.createElement("span");
  text.className = "buy-text";
  const b = document.createElement("b");
  b.textContent = name;
  text.append(b);
  const keep = name === "곰돌이 후드";
  if (draft || keep) {
    const small = document.createElement("small");
    small.textContent = keep ? "킵" : "시안";
    text.append(small);
  }
  const btn = document.createElement("button");
  btn.className = now ? "btn ghost" : "btn";
  btn.textContent = now ? "지금" : "입기";
  btn.disabled = now;
  btn.onclick = () => {
    Object.assign(me, next);
    render();
  };
  r.append(ic, text, btn);
  return r;
}

function rows(): HTMLElement[] {
  const w = (patch: Partial<Look>) => ({ ...me, ...patch });
  if (tab === "hair") return Array.from({ length: HAIR_COUNT }, (_, i) => row(`머리 ${i + 1}`, w({ hair: i }), me.hair === i));
  if (tab === "outfit") {
    const now = (o: number, d: number) => me.outfit === o && me.draft === d;
    return [
      row("기본 옷", w({ outfit: -1, draft: -1 }), now(-1, -1)),
      ...OUTFIT_ORDER.map(i => row(OUTFITS[i].ko, w({ outfit: i, draft: -1 }), now(i, -1))),
      ...DRAFTS.map((d, i) => row(d.name, w({ outfit: -1, draft: i }), now(-1, i), false, true)),
    ];
  }
  if (tab === "hat") return [
    row("없음", w({ hat: -1 }), me.hat === -1),
    ...HAT_ORDER.filter(i => !FEAT_HATS.includes(i)).map(i => row(HATS[i].ko, w({ hat: i }), me.hat === i)),
  ];
  if (tab === "eye") return EYES.map((e, i) => row(e.ko, w({ eye: i }), me.eye === i, true));
  if (tab === "blush") return BLUSHES.map((n, i) => row(n.ko, w({ blush: i }), me.blush === i, true));
  if (tab === "shape") return SHAPES.map((n, i) => row(n.ko, w({ shape: i }), me.shape === i, true));
  return [pickGrid(PLAYER_COLORS.length, (c) => w({ color: c }), (c) => me.color === c, (c) => (me.color = c))];
}

/** 게임과 같은 그림 칸 (색) */
function pickGrid(count: number, look: (i: number) => Look, now: (i: number) => boolean, choose: (i: number) => void) {
  const grid = document.createElement("div");
  grid.className = "color-grid";
  for (let i = 0; i < count; i++) {
    const l = look(i);
    const b = document.createElement("button");
    b.className = now(i) ? "color-pick on" : "color-pick";
    b.append(kidCanvas(l.color, kidLook(l), 64, 1, 30));
    b.onclick = () => {
      choose(i);
      render();
    };
    grid.append(b);
  }
  return grid;
}

function render() {
  tabsEl.querySelectorAll<HTMLButtonElement>("button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  listEl.replaceChildren(...rows());
  // 업적 보상 장식 (게임 그림 rewardhatart.ts, 업적 feats.ts)
  rewardListEl.replaceChildren(...FEAT_HATS.map(hat => row(HATS[hat].ko, { ...me, hat }, me.hat === hat, true)));
}
render();

// ---------- 크게 보기 (걷기) ----------
const canvas = document.querySelector("canvas")!;
const ctx = canvas.getContext("2d")!;
const walkBtn = document.querySelector<HTMLButtonElement>("#walk")!;
let walking = false;
walkBtn.onclick = () => {
  walking = !walking;
  walkBtn.textContent = walking ? "멈추기" : "걷기";
};

function frame(now: number) {
  const t = now / 1000;
  const look = { x: Math.sin(t * 0.8) * 0.6, y: 0.3 };
  const step = walking ? t * 9 : 0;
  const stride = walking ? 1 : 0;
  const k = kidLook(me);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#bfdb92";
  ctx.fillRect(0, 230, canvas.width, 90);
  ctx.save();
  ctx.translate(120, 210);
  ctx.scale(2.8, 2.8);
  drawKid(ctx, { x: 0, y: 0 }, me.color, t, { ...k, look, step, stride });
  ctx.restore();
  // 작게: 여덟 색 모두
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate(270 + (i % 4) * 54, 120 + Math.floor(i / 4) * 100);
    ctx.scale(1.3, 1.3);
    drawKid(ctx, { x: 0, y: 0 }, i, t, { ...k, look, step, stride });
    ctx.restore();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
