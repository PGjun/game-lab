import { Check, Coins, Pencil } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { goodsPrice, type Goods, type Save } from "./economy";
import type { Panels } from "./panels";
import { drawPet, petLen } from "./petart";
import { NAME_MAX, PET_KINDS } from "./pets";
import { PETS } from "./shop";
import { t } from "./texts";
import type { FishView } from "./view";

const ICON = 46;

/** 펫 그림 (가게 줄 왼쪽 동그라미 안에 맞춰서) */
function petIcon(kind: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = ICON * dpr;
  c.style.width = c.style.height = `${ICON}px`;
  const ctx = c.getContext("2d")!;
  const k = Math.min(1.4, 40 / petLen(kind)) * dpr;
  ctx.setTransform(k, 0, 0, k, (ICON / 2) * dpr, (ICON / 2 + 12) * dpr);
  drawPet(ctx, kind, 0, 0, 1, 0, { step: 0, stride: 0, eat: false, happy: false });
  return c;
}

function iconBtn(icon: Parameters<typeof iconEl>[0], label: string): HTMLButtonElement {
  const b = document.createElement("button");
  b.className = "icon-btn small";
  b.setAttribute("aria-label", label);
  b.append(iconEl(icon));
  return b;
}

/**
 * 펫샵 창: 펫 사기 · 가진 펫 데려가기 · 맡기기 · 이름 짓기.
 * 셈은 서버가 한다 (바뀐 저장이 오면 refresh 로 다시 그린다)
 */
export function createPetShop(
  v: FishView,
  save: Save,
  panels: Panels,
  on: { buy(g: Goods): void; take(kind: number): void; leave(kind: number): void; rename(kind: number, name: string): void },
) {
  /** 이름 짓는 중인 펫 (-1 없음) */
  let editing = -1;

  const render = () => {
    const tx = t();
    const lang = getLang();
    v.petShopCoins.textContent = String(save.coins);
    const rows = PET_KINDS.map((k, i) => {
      const own = save.pets.find((p) => p.kind === i);
      const breed = PETS[i][lang];
      const r = document.createElement("div");
      r.className = "buy-row";
      const ic = document.createElement("span");
      ic.className = "buy-icon";
      ic.append(petIcon(i));
      const text = document.createElement("span");
      text.className = "buy-text";
      const btns = document.createElement("span");
      btns.className = "buy-btns";

      if (own && editing === i) {
        const input = document.createElement("input");
        input.className = "pet-name-input";
        input.maxLength = NAME_MAX;
        input.value = own.name;
        input.placeholder = breed;
        input.setAttribute("aria-label", tx.petRename);
        const ok = iconBtn(Check, tx.ok);
        const done = () => {
          editing = -1;
          const name = input.value.trim();
          if (name !== own.name) on.rename(i, name);
          render();
        };
        ok.onclick = done;
        input.onkeydown = (e) => {
          if (e.key === "Enter") done();
        };
        text.append(input);
        btns.append(ok);
        r.append(ic, text, btns);
        queueMicrotask(() => input.focus());
        return r;
      }

      const b = document.createElement("b");
      b.textContent = own?.name || breed;
      text.append(b);
      if (own?.name) {
        const s = document.createElement("small");
        s.textContent = breed;
        text.append(s);
      }
      if (own) {
        const pen = iconBtn(Pencil, tx.petRename);
        pen.onclick = () => {
          editing = i;
          render();
        };
        const go = document.createElement("button");
        const out = save.pet === i;
        go.className = out ? "btn ghost" : "btn";
        go.textContent = out ? tx.petLeave : tx.petGo;
        go.onclick = () => {
          go.disabled = true;
          if (out) on.leave(i);
          else on.take(i);
        };
        btns.append(pen, go);
      } else {
        const g: Goods = { kind: "pet", pet: i };
        const price = goodsPrice(save, g) ?? k.price;
        const buy = document.createElement("button");
        buy.className = "btn mint";
        buy.append(iconEl(Coins), String(price));
        buy.disabled = save.coins < price;
        buy.onclick = () => {
          buy.disabled = true;
          on.buy(g);
        };
        btns.append(buy);
      }
      r.append(ic, text, btns);
      return r;
    });
    v.petShopList.replaceChildren(...rows);
  };

  return {
    open() {
      editing = -1;
      render();
      panels.open(v.petShopPanel);
    },
    refresh: () => !v.petShopPanel.hidden && editing < 0 && render(),
  };
}
