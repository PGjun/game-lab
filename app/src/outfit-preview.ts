import { PLAYER_COLORS } from "@party/art";
import "@party/ui";
import "../../games/fish/src/style.css";
import { drawKid, kidCanvas, type KidLookPick, type OutfitDraft } from "../../games/fish/src/kid";
import { BLUSHES, EYES, HATS, OUTFITS, SHAPES } from "../../games/fish/src/shop";
import { HAIR_COUNT } from "../../games/fish/src/types";

/** 옷 시안 테스트: 게임 옷가게 창 모양으로 게임 것과 옷 시안을 골라 보고, 마음에 들면 kid.ts 로 옮긴다 (돈·서버 없음) */
const TAU = Math.PI * 2;
const PANTS = "#8a6a52";
const SKIN = "#ffe2cc";
const DENIM = "#5c8fd0";

const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};
const DRAFTS: { name: string; draft: OutfitDraft }[] = [
  {
    name: "세일러복",
    draft: {
      top: "#fffaf2", sleeve: "#fffaf2", legs: "#3f5a8a",
      deco: (ctx, x, ty) => {
        ctx.fillStyle = "#3f5a8a";
        ctx.beginPath();
        ctx.moveTo(x - 9, ty + 1);
        ctx.lineTo(x + 9, ty + 1);
        ctx.lineTo(x, ty + 8);
        ctx.fill();
        ctx.fillStyle = "#fffaf2";
        ctx.beginPath();
        ctx.moveTo(x - 5, ty + 1);
        ctx.lineTo(x + 5, ty + 1);
        ctx.lineTo(x, ty + 5);
        ctx.fill();
        dot(ctx, x - 2, ty + 8, 2, "#e8463c");
        dot(ctx, x + 2, ty + 8, 2, "#e8463c");
      },
    },
  },
  {
    name: "체크 셔츠",
    draft: {
      top: "#e8584f", sleeve: "#e8584f", legs: DENIM,
      deco: (ctx, x, ty) => {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x - 9, ty, 18, 15, 6);
        ctx.clip();
        ctx.fillStyle = "rgba(60,20,20,0.35)";
        for (const dx of [-6, 0, 6]) ctx.fillRect(x + dx - 1, ty, 2, 15);
        for (const dy of [4, 10]) ctx.fillRect(x - 9, ty + dy, 18, 2);
        ctx.restore();
        ctx.fillStyle = "#fffaf2";
        ctx.beginPath();
        ctx.moveTo(x - 4, ty);
        ctx.lineTo(x, ty + 4);
        ctx.lineTo(x + 4, ty);
        ctx.fill();
      },
    },
  },
  {
    name: "앞치마",
    draft: {
      top: "#ffb27d", sleeve: "#ffb27d", legs: PANTS,
      deco: (ctx, x, ty) => {
        ctx.fillStyle = "#fffaf2";
        ctx.beginPath();
        ctx.roundRect(x - 6, ty + 2, 12, 14, [3, 3, 5, 5]);
        ctx.fill();
        ctx.fillStyle = "#ffc4dc";
        ctx.beginPath();
        ctx.roundRect(x - 3.5, ty + 9, 7, 4, 2);
        ctx.fill();
      },
    },
  },
  {
    name: "꽃무늬 셔츠",
    draft: {
      top: "#4fb3a0", sleeve: "#4fb3a0", legs: "#e8d3a8",
      deco: (ctx, x, ty) => {
        for (const [dx, dy, c] of [[-5, 4, "#ffb3d9"], [4, 6, "#fffaf2"], [-2, 11, "#ffd84d"], [6, 12, "#ffb3d9"]] as const) {
          for (let i = 0; i < 5; i++) dot(ctx, x + dx + Math.cos((i * TAU) / 5) * 1.4, ty + dy + Math.sin((i * TAU) / 5) * 1.4, 1, c);
        }
      },
    },
  },
  {
    name: "니트 조끼",
    draft: {
      top: "#fffaf2", sleeve: "#fffaf2", legs: PANTS,
      deco: (ctx, x, ty, col) => {
        ctx.fillStyle = col[1];
        ctx.beginPath();
        ctx.moveTo(x - 8, ty + 2);
        ctx.lineTo(x - 2, ty + 2);
        ctx.lineTo(x, ty + 7);
        ctx.lineTo(x + 2, ty + 2);
        ctx.lineTo(x + 8, ty + 2);
        ctx.lineTo(x + 8, ty + 13);
        ctx.quadraticCurveTo(x, ty + 16, x - 8, ty + 13);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const dx of [-5, 5]) {
          ctx.moveTo(x + dx, ty + 6);
          ctx.lineTo(x + dx, ty + 13);
        }
        ctx.stroke();
      },
    },
  },
  {
    name: "턱시도",
    draft: {
      top: "#3a3f4a", sleeve: "#3a3f4a", legs: "#3a3f4a",
      deco: (ctx, x, ty) => {
        ctx.fillStyle = "#fffaf2";
        ctx.beginPath();
        ctx.moveTo(x - 3.5, ty);
        ctx.lineTo(x + 3.5, ty);
        ctx.lineTo(x, ty + 13);
        ctx.fill();
        ctx.fillStyle = "#e8463c";
        ctx.beginPath();
        ctx.moveTo(x, ty + 2);
        ctx.lineTo(x - 3.5, ty);
        ctx.lineTo(x - 3.5, ty + 4);
        ctx.closePath();
        ctx.moveTo(x, ty + 2);
        ctx.lineTo(x + 3.5, ty);
        ctx.lineTo(x + 3.5, ty + 4);
        ctx.fill();
        for (const dy of [7, 10]) dot(ctx, x, ty + dy, 0.8, "#3a3f4a");
      },
    },
  },
  {
    name: "꽃 원피스",
    draft: {
      top: "#ffe6a8", sleeve: "#ffe6a8", legs: SKIN, flare: "short",
      deco: (ctx, x, ty) => {
        for (const [dx, dy] of [[-5, 6], [3, 4], [-1, 11], [6, 12]]) dot(ctx, x + dx, ty + dy, 1.3, "#ff8fa3");
        ctx.fillStyle = "#ff8fa3";
        ctx.fillRect(x - 8, ty + 3, 16, 2);
      },
    },
  },
];

// ---------- 고른 모습 ----------
type Look = { color: number; hair: number; outfit: number; draft: number; hat: number; eye: number; blush: number; shape: number };
const me: Look = { color: 0, hair: 0, outfit: -1, draft: -1, hat: -1, eye: 0, blush: 0, shape: 0 };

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
  if (draft) {
    const small = document.createElement("small");
    small.textContent = "시안";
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
      ...OUTFITS.map((o, i) => row(o.ko, w({ outfit: i, draft: -1 }), now(i, -1))),
      ...DRAFTS.map((d, i) => row(d.name, w({ outfit: -1, draft: i }), now(-1, i), false, true)),
    ];
  }
  if (tab === "hat") return [row("없음", w({ hat: -1 }), me.hat === -1), ...HATS.map((h, i) => row(h.ko, w({ hat: i }), me.hat === i))];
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
