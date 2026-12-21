import { Coins } from "lucide";
import { iconEl } from "@party/ui";
import { slotEl } from "./bag";
import { condTag, tag } from "./cards";
import { itemTitle } from "./catalog";
import { drawAppraise } from "./digart";
import { drawDetector } from "./detectorart";
import { DETECTOR_PRICE, isDirty, isRelic, SHINY } from "./digs";
import type { DigSound } from "./digsound";
import { itemPrice, type Goods, type Save } from "./economy";
import type { Panels } from "./panels";
import { createSell } from "./sellui";
import { t } from "./texts";
import type { Catch, WorldIn } from "./types";
import type { FishView } from "./view";
import "./digshop.css";

/**
 * 유물가게 창 (금속탐지기 시안에서 옮김): 감정 · 팔기 · 사기 세 탭. 셈은 서버가 한다 (villagedig.ts appraise, economy.ts sellItems · buy).
 * 감정: 흙 묻은 유물을 고르고 "감정" → 감정대에서 천으로 닦으면 왼쪽부터 드러나고, 다 닦이면 상태(낡음~빛남)와 값이 나온다.
 * 결과는 누르자마자 서버에 묻고, 닦는 동안 새 저장이 오면 다 닦을 때 보인다 (늦으면 끝에서 기다린다).
 * 팔기: 가방의 모든 물건 (sellui.ts, 감정 전 유물은 못 판다). 사기: 금속탐지기 (산 순간 · 제목 옆 ? 로 쓰는 법 안내 창).
 */

/** 닦기 시작 전 멈춤 · 닦는 시간 · 값이 올라가는 시간 (초) */
const PAUSE_T = 0.2;
const RUB_T = 1.5;
const COUNT_T = 0.5;
/** 천이 오가는 횟수 (오갈 때마다 쓱), 서버 답이 늦을 때 멈춰 기다리는 닦인 정도 */
const RUBS = 6;
const HOLD_WIPE = 0.92;
const ICON = 46;

const reduced = matchMedia("(prefers-reduced-motion: reduce)");

/** 사기 줄 왼쪽 동그라미 안 탐지기 */
function detectorIcon(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = c.height = ICON * dpr;
  c.style.width = c.style.height = `${ICON}px`;
  const ctx = c.getContext("2d")!;
  ctx.setTransform(dpr * 1.6, 0, 0, dpr * 1.6, 0, 0);
  drawDetector(ctx, { x: 10, y: 9 }, { x: 19, y: 23 }, 1);
  return c;
}

export function createDigShopUI(
  v: FishView,
  save: Save,
  panels: Panels,
  color: () => number,
  send: (m: WorldIn) => void,
  sound: DigSound,
  on: { buy(g: Goods): void; use(on: boolean): void },
) {
  let tab: "appraise" | "sell" | "buy" = "appraise";
  /** 사기를 눌렀다: 산 저장이 오면 쓰는 법 안내 창을 한 번 띄운다 */
  let buying = false;
  /** ? 로 연 안내 창이면 확인을 누를 때 가게로 돌아온다 */
  let back = false;
  v.detGuideOk.onclick = () => {
    if (!back) return panels.close();
    back = false;
    panels.open(v.digShopPanel);
    render();
  };
  v.digHelp.onclick = () => {
    if (busy()) return;
    back = true;
    panels.open(v.detGuidePanel);
  };
  const sell = createSell({ grid: v.digSellGrid, sum: v.digSellSum, all: v.digSellAll, go: v.digSellGo }, save, color, send);
  const tabs = [...v.digTabs.querySelectorAll<HTMLButtonElement>("button")];
  const sctx = v.digStage.getContext("2d")!;
  /** 고른 가방 칸 (유물), 감정 중: 그 칸 · 시작한 때 · 쓱 소리 낸 수 · 결과 */
  let pick = -1;
  let anim: { i: number; sp: number; at: number; rubs: number; cond?: number } | null = null;
  /** 방금 감정이 끝나 결과 표를 톡 띄울 칸 */
  let popFor = -1;
  let dust: { x: number; y: number; vx: number; vy: number; at: number }[] = [];
  let clock = 0;
  let last = 0;
  let raf = 0;
  /** 팔기 하나를 보냈다 (새 저장이 올 때까지) */
  let selling = false;

  const busy = () => !!anim;
  const relic = (i: number) => {
    const c = save.bag[i];
    return c?.dig && isRelic(c) ? c : null;
  };
  /** 고른 칸의 물건 (감정 중이면 결과가 오기 전엔 흙 묻은 채) */
  const picked = (): Catch | null => (anim ? { sp: anim.sp, size: 0, dig: true, cond: anim.cond } : relic(pick));
  /** 고를 것이 없어지면: 감정 전 것 먼저, 없으면 감정한 것 */
  const firstRelic = () => {
    const i = save.bag.findIndex((c) => c.dig && isDirty(c));
    return i >= 0 ? i : save.bag.findIndex((c) => c.dig && isRelic(c));
  };

  function coinsEl(n: number): HTMLElement {
    const c = document.createElement("span");
    c.append(iconEl(Coins), String(n));
    return c;
  }

  function renderAppraise(): void {
    const tx = t();
    if (!anim && !relic(pick)) pick = firstRelic();
    const cells = save.bag.flatMap((c, i) => {
      if (!c.dig || !isRelic(c)) return [];
      // 닦는 중인 칸은 결과가 먼저 와도 다 닦일 때까지 흙 묻은 채로
      const shown = anim?.i === i ? { sp: c.sp, size: 0, dig: true as const } : c;
      const s = slotEl(shown, itemPrice(shown));
      s.classList.toggle("on", i === pick);
      s.setAttribute("aria-pressed", String(i === pick));
      s.onclick = () => {
        if (busy()) return;
        pick = i;
        render();
      };
      return [s];
    });
    if (cells.length) v.digRelics.replaceChildren(...cells);
    else {
      const empty = document.createElement("p");
      empty.className = "slots-empty";
      empty.textContent = tx.empty;
      v.digRelics.replaceChildren(empty);
    }
    const h = picked();
    const done = !!h && !anim && !isDirty(h);
    v.digGo.hidden = done;
    v.digGo.disabled = busy() || !h;
    v.digSellOne.hidden = !done;
    v.digSellOne.disabled = selling;
    v.digSellOne.replaceChildren(...(done ? [tx.sell, coinsEl(itemPrice(h))] : []));
    renderResult();
    wake();
  }

  /** 감정대 아래 이름 · 상태 · 값 */
  function renderResult(): void {
    const h = picked();
    v.digResultName.textContent = h ? itemTitle(anim ? { sp: h.sp, dig: true } : h) : "";
    v.digResultTags.replaceChildren();
    if (!h || anim || h.cond === undefined) return;
    const c = h.cond;
    const ct = condTag(c);
    const price = tag(String(itemPrice(h)), "", "price");
    price.prepend(iconEl(Coins));
    v.digResultTags.append(ct, price);
    if (popFor !== pick) return;
    // 감정이 막 끝났을 때만 톡 튀어나오고 값이 올라간다
    popFor = -1;
    v.digResultTags.classList.remove("pop");
    void v.digResultTags.offsetWidth;
    v.digResultTags.classList.add("pop");
    countUp(price, itemPrice(h));
  }

  /** 값이 0부터 올라간다 */
  function countUp(el: HTMLElement, to: number): void {
    const text = el.lastChild as Text;
    if (reduced.matches) return;
    const start = performance.now();
    const stepIt = () => {
      const k = Math.min(1, (performance.now() - start) / 1000 / COUNT_T);
      text.textContent = String(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1 && el.isConnected) requestAnimationFrame(stepIt);
    };
    text.textContent = "0";
    requestAnimationFrame(stepIt);
  }

  v.digGo.onclick = () => {
    const h = relic(pick);
    if (busy() || !h || !isDirty(h)) return;
    anim = { i: pick, sp: h.sp, at: clock, rubs: 0 };
    send({ k: "appraise", i: pick });
    render();
  };
  /** 다 닦였다: 결과를 보여 주고 그 칸을 고른 채로 둔다 */
  function finish(): void {
    if (anim?.cond === undefined) return;
    sound.reveal(anim.cond);
    pick = anim.i;
    popFor = pick;
    anim = null;
  }
  v.digSellOne.onclick = () => {
    const h = relic(pick);
    if (busy() || selling || !h || isDirty(h)) return;
    selling = true;
    send({ k: "sell", catches: [pick], stock: [] });
    render();
  };

  /** 감정대 그리기: 깔개 · (빛남이면 뒤에 빛살) · 물건 · 천 · 흙먼지 */
  function drawStage(): void {
    const stage = v.digStage;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    if (stage.width !== Math.round(w * dpr) || stage.height !== Math.round(h * dpr)) {
      stage.width = Math.round(w * dpr);
      stage.height = Math.round(h * dpr);
    }
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2 + 4;
    const size = Math.min(92, h * 0.7);
    sctx.fillStyle = "#e9d3a8";
    sctx.beginPath();
    sctx.ellipse(cx, cy + size * 0.42, size * 0.75, size * 0.16, 0, 0, Math.PI * 2);
    sctx.fill();
    const item = picked();
    if (!item) return;
    const e = anim ? clock - anim.at : 0;
    const wipe = anim ? wipeAt(e) : 1;
    if (!anim && item.cond === SHINY) {
      // 빛살: 천천히 도는 금빛 띠 여덟
      sctx.save();
      sctx.translate(cx, cy);
      sctx.rotate(reduced.matches ? 0 : clock * 0.4);
      sctx.fillStyle = "rgba(255,226,122,0.45)";
      for (let i = 0; i < 8; i++) {
        sctx.rotate(Math.PI / 4);
        sctx.beginPath();
        sctx.moveTo(0, 0);
        sctx.lineTo(-8, -size * 0.8);
        sctx.lineTo(8, -size * 0.8);
        sctx.fill();
      }
      sctx.restore();
    }
    // 결과가 아직 안 왔으면 다 닦인 것처럼 보이지 않게 흙 묻은 그림 위를 닦는다
    drawAppraise(sctx, anim && anim.cond === undefined ? { sp: item.sp, cond: 1 } : item, cx, cy, size, clock, wipe);
    if (anim && e > PAUSE_T) {
      // 천: 닦인 자리 끝에서 위아래로 오가며 쓱쓱
      const sway = Math.sin(wipe * RUBS * Math.PI);
      const x = cx - size * 0.55 + size * 1.1 * wipe;
      const y = cy - 6 + sway * size * 0.22;
      sctx.save();
      sctx.translate(x, y);
      sctx.rotate(-0.35 + sway * 0.15);
      sctx.fillStyle = "#5fb8a8";
      sctx.beginPath();
      sctx.roundRect(-15, -11, 30, 24, 7);
      sctx.fill();
      sctx.fillStyle = "#8fd8c9";
      sctx.beginPath();
      sctx.roundRect(-15, -12, 28, 19, 7);
      sctx.fill();
      sctx.fillStyle = "#c9efe6";
      sctx.fillRect(-9, -6, 14, 3);
      sctx.restore();
    }
    for (const d of dust) {
      const k = (clock - d.at) / 0.6;
      sctx.globalAlpha = Math.max(0, 1 - k);
      sctx.fillStyle = "#93693f";
      sctx.beginPath();
      sctx.arc(d.x, d.y, 2.2, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.globalAlpha = 1;
  }

  /** 닦인 정도 (결과가 안 왔으면 끝에서 멈춰 기다린다) */
  const wipeAt = (e: number) => Math.max(0, Math.min(anim?.cond === undefined ? HOLD_WIPE : 1, (e - PAUSE_T) / RUB_T));

  function tick(ms: number): void {
    raf = 0;
    // 창을 닫으면 그만 (결과는 서버가 이미 정했다: 다시 열면 그 칸을 고른 채 결과부터)
    if (v.digShopPanel.hidden) {
      if (anim) pick = anim.i;
      anim = null;
      dust = [];
      return;
    }
    const dt = Math.max(0, Math.min(0.1, (ms - last) / 1000 || 0));
    last = ms;
    clock += dt;
    if (anim) {
      const e = clock - anim.at;
      const wipe = wipeAt(e);
      const rubs = Math.floor(wipe * RUBS);
      if (e > PAUSE_T && rubs >= anim.rubs && wipe < HOLD_WIPE) {
        anim.rubs = rubs + 1;
        sound.rub();
        // 흙먼지: 천 자리에서 아래로 떨어진다
        const w = v.digStage.clientWidth, h = v.digStage.clientHeight;
        const size = Math.min(92, h * 0.7);
        for (let i = 0; i < 3; i++) {
          dust.push({ x: w / 2 - size * 0.55 + size * 1.1 * wipe + (Math.random() - 0.5) * 14, y: h / 2, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 30, at: clock });
        }
      }
      if (wipe >= 1) {
        finish();
        render();
      }
    }
    for (const d of dust) {
      d.vy += 160 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
    }
    dust = dust.filter((d) => clock - d.at < 0.6);
    drawStage();
    // 다음 장: 시각은 이 장의 rAF 시각에서 잇는다 (여기서 지금 시각으로 덮으면 그리는 데 든 시간만큼 느려진다)
    if (moving()) raf = requestAnimationFrame(tick);
  }

  const moving = () => !v.digShopPanel.hidden && tab === "appraise" && (busy() || dust.length > 0 || (picked()?.cond === SHINY && !reduced.matches));
  /** 움직일 게 있을 때만 다시 그린다 (감정 중 · 흙먼지 · 빛남 결과) */
  function wake(): void {
    if (raf || v.digShopPanel.hidden || tab !== "appraise") return;
    if (!moving()) {
      drawStage();
      return;
    }
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  function renderBuy(): void {
    const tx = t();
    const r = document.createElement("div");
    r.className = "buy-row";
    const ic = document.createElement("span");
    ic.className = "buy-icon";
    ic.append(detectorIcon());
    const text = document.createElement("span");
    text.className = "buy-text";
    const b = document.createElement("b");
    b.textContent = tx.detector;
    text.append(b);
    const btn = document.createElement("button");
    if (save.detector) {
      // 배처럼 적용 · 해제 (해제하면 작은 버튼에 탐지기 모드가 안 나온다)
      const used = save.detector === 1;
      btn.className = used ? "btn ghost" : "btn";
      btn.textContent = used ? tx.boatUnuse : tx.boatUse;
      btn.onclick = () => {
        btn.disabled = true;
        on.use(!used);
      };
    } else {
      btn.className = "btn mint";
      btn.append(iconEl(Coins), String(DETECTOR_PRICE));
      btn.disabled = save.coins < DETECTOR_PRICE;
      btn.onclick = () => {
        btn.disabled = true;
        buying = true;
        on.buy({ kind: "detector" });
      };
    }
    r.append(ic, text, btn);
    v.digBuy.replaceChildren(r);
  }

  function render(): void {
    v.digCoins.textContent = String(save.coins);
    for (const b of tabs) {
      b.classList.toggle("on", b.dataset.tab === tab);
      b.setAttribute("aria-pressed", String(b.dataset.tab === tab));
    }
    v.digAppraise.hidden = tab !== "appraise";
    v.digSell.hidden = tab !== "sell";
    v.digBuy.hidden = tab !== "buy";
    if (tab === "appraise") renderAppraise();
    else if (tab === "sell") sell.render();
    else renderBuy();
  }

  for (const b of tabs) {
    b.onclick = () => {
      if (busy()) return;
      tab = b.dataset.tab as typeof tab;
      sell.reset();
      render();
    };
  }

  return {
    /** 가게 열기: 탐지기가 없으면 사기부터 */
    open() {
      tab = save.detector ? "appraise" : "buy";
      pick = -1;
      anim = null;
      selling = false;
      sell.reset();
      panels.open(v.digShopPanel);
      render();
    },
    /** 새 저장이 왔다: 감정 결과 · 판 것 · 산 것 */
    refresh() {
      if (anim) {
        const c = save.bag[anim.i];
        if (c?.dig && c.sp === anim.sp && c.cond !== undefined) anim.cond = c.cond;
      }
      selling = false;
      sell.reset();
      if (buying && save.detector) {
        buying = false;
        back = false;
        panels.open(v.detGuidePanel);
        return;
      }
      if (!v.digShopPanel.hidden) render();
    },
    /** 서버가 거절 (감정 · 사기 · 팔기): 그만 */
    rejected() {
      buying = false;
      anim = null;
      selling = false;
      sell.reset();
      if (!v.digShopPanel.hidden) render();
    },
  };
}
export type DigShopUI = ReturnType<typeof createDigShopUI>;
