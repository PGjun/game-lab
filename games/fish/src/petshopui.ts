import { Check, Coins, Heart, Pencil } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { goodsPrice, type Goods, type Save } from "./economy";
import type { Panels } from "./panels";
import { drawPet, petLen } from "./petart";
import { drawSack } from "./petfoodart";
import { BOND_NEED, bondLevel, FOOD_PRICE, FOOD_SACK, NAME_MAX, PET_KINDS } from "./pets";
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

/** 사료 봉투 그림 (가게 줄 왼쪽 동그라미 안에 맞춰서) */
function sackIcon(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = ICON * dpr;
  c.style.width = c.style.height = `${ICON}px`;
  const ctx = c.getContext("2d")!;
  const k = 1.05 * dpr;
  ctx.setTransform(k, 0, 0, k, (ICON / 2) * dpr, (ICON / 2) * dpr);
  drawSack(ctx);
  return c;
}

/** 친밀도 하트 (단계만큼 채운다) */
function bondHearts(level: number, label: string): HTMLElement {
  const box = document.createElement("small");
  box.className = "pet-bond";
  box.setAttribute("aria-label", `${label} ${level}/${BOND_NEED.length}`);
  for (let i = 0; i < BOND_NEED.length; i++) box.append(iconEl(Heart, { class: i < level ? "on" : "" }));
  return box;
}

function iconBtn(icon: Parameters<typeof iconEl>[0], label: string): HTMLButtonElement {
  const b = document.createElement("button");
  b.className = "icon-btn small";
  b.setAttribute("aria-label", label);
  b.append(iconEl(icon));
  return b;
}

/**
 * 펫샵 창: 사료 사기 (맨 위) · 펫 사기 · 가진 펫 데려가기 · 맡기기 · 이름 짓기 · 친밀도 (하트).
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

  /** 사료 한 봉투 (가방이 꽉 찼으면 goodsPrice 가 null: 못 산다) */
  const foodRow = () => {
    const tx = t();
    const r = document.createElement("div");
    r.className = "buy-row";
    const ic = document.createElement("span");
    ic.className = "buy-icon";
    ic.append(sackIcon());
    const text = document.createElement("span");
    text.className = "buy-text";
    const b = document.createElement("b");
    b.textContent = tx.petFood;
    const small = document.createElement("small");
    small.textContent = tx.petFoodSack.replace("{n}", String(FOOD_SACK));
    text.append(b, small);
    const btns = document.createElement("span");
    btns.className = "buy-btns";
    const g: Goods = { kind: "food" };
    const price = goodsPrice(save, g);
    const buy = document.createElement("button");
    buy.className = "btn mint";
    buy.append(iconEl(Coins), String(FOOD_PRICE));
    buy.disabled = price === null || save.coins < price;
    buy.onclick = () => {
      buy.disabled = true;
      on.buy(g);
    };
    btns.append(buy);
    r.append(ic, text, btns);
    return r;
  };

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
      if (own) text.append(bondHearts(bondLevel(own), tx.petBond));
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
    v.petShopList.replaceChildren(foodRow(), ...rows);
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
