import { drawPayout, drawStamp } from "./slotart";
import { handTotal, type Card } from "./blackjack";
import { BADGE_X, CARD, DEALER_Y, DUO_DX, PAYOUT_Y, PLAYER_Y, SHOE, SIDE, STAMP_Y, TABLE, cardImage, cardSpot, drawBadge, drawHint, drawNameTag, drawTableBody, sideSpot } from "./blackjackart";

/**
 * 블랙잭 창의 탁자: 카드가 상자에서 날아와 뒤집히고, 손패가 가운데로 모이고, 결과 글자·동전이 뜬다.
 * 카드는 순서대로 줄을 선다 (put 이 끝날 때를 돌려준다). 탁자 몸통은 한 번 굽고, 매 프레임은 카드·합·글자만.
 * 두 명이 앉으면 내 손패는 왼쪽으로 조금 비키고, 옆자리(남)는 오른쪽에 작은 카드 · 작은 합 · 이름표 · 작은 결과 글자.
 */
const FLY = 0.3; // 상자에서 자리까지 (초)
const FLIP = 0.22; // 뒤집기 (초)
const GAP = 0.2; // 다음 카드까지 (초)
const STAMP_STAY = 2.2; // 안내 글자가 있으면 내 결과 글자는 이만큼 보인 뒤 비켜 준다 (초)

/** 0 딜러, 1 나 (구경이면 첫 자리), 2 옆자리 */
export type Who = 0 | 1 | 2;
const WHO: Who[] = [0, 1, 2];
type Shown = { card: Card; who: Who; born: number; flipAt: number; x: number; y: number; fired: boolean; flipped: boolean };
type Coin = { x: number; y: number; vx: number; vy: number; r: number; spin: number };
export type Stamp = { text: string; sub: string; color: string; dark: string };
export type TableEvent = "deal" | "flip";

export function createTable(canvas: HTMLCanvasElement, onEvent: (e: TableEvent) => void) {
  let dpr = 1;
  let body: HTMLCanvasElement | null = null;
  let cards: Shown[] = [];
  /** 다음 카드가 날아갈 수 있는 때 (ms) */
  let queue = 0;
  let stamp: (Stamp & { at: number }) | null = null;
  let sideStamp: (Stamp & { at: number }) | null = null;
  /** 옆자리에 앉은 사람 이름 (없으면 null: 내 손패가 가운데) */
  let side: string | null = null;
  /** 탁자 가운데 안내 글자 (없으면 null) */
  let hint: string | null = null;
  let coins: Coin[] = [];
  let last = 0;

  function fit() {
    dpr = Math.min(2, devicePixelRatio || 1) * (canvas.clientWidth / TABLE.w);
    canvas.width = Math.round(TABLE.w * dpr);
    canvas.height = Math.round(TABLE.h * dpr);
    body = document.createElement("canvas");
    body.width = canvas.width;
    body.height = canvas.height;
    const b = body.getContext("2d")!;
    b.scale(dpr, dpr);
    drawTableBody(b);
  }

  /** 지금 탁자에 나온 카드 (날아오는 중 포함) */
  const out = (who: Who, now: number) => cards.filter((c) => c.who === who && c.born <= now);
  /** 합: 앞면이 보이는 카드만 */
  const shownTotal = (who: Who, now: number) => {
    const seen = out(who, now).filter((c) => now >= c.flipAt + (FLIP * 1000) / 2).map((c) => c.card);
    return seen.length ? handTotal(seen).total : 0;
  };

  const dx = () => (side !== null ? DUO_DX : 0);
  function drawCards(ctx: CanvasRenderingContext2D, now: number, dt: number) {
    for (const who of WHO) {
      const hand = out(who, now);
      const size = who === 2 ? SIDE.card : CARD;
      const px = Math.round(size.w * dpr);
      hand.forEach((c, i) => {
        const spot = who === 2 ? sideSpot(i, hand.length) : cardSpot(i, hand.length, who === 0 ? DEALER_Y : PLAYER_Y, who === 1 ? dx() : 0);
        const t = (now - c.born) / 1000 / FLY;
        if (t < 1) {
          const e = 1 - (1 - t) ** 3;
          c.x = SHOE.x + (spot.x - SHOE.x) * e;
          c.y = SHOE.y + (spot.y - SHOE.y) * e - Math.sin(t * Math.PI) * 14;
        } else {
          // 손패가 늘면 가운데로 다시 모인다
          const k = Math.min(1, dt * 14);
          c.x += (spot.x - c.x) * k;
          c.y += (spot.y - c.y) * k;
        }
        if (!c.fired) { c.fired = true; onEvent("deal"); }
        if (!c.flipped && now >= c.flipAt) { c.flipped = true; onEvent("flip"); }
        // 뒤집기: 옆으로 좁아졌다 넓어진다
        const u = (now - c.flipAt) / 1000 / FLIP;
        const face = u >= 0.5;
        const sx = u <= 0 || u >= 1 ? 1 : Math.abs(1 - 2 * u);
        const img = cardImage(face && c.card >= 0 ? c.card : -1, px);
        const w = size.w * Math.max(0.04, sx);
        ctx.drawImage(img, c.x + (size.w - w) / 2, c.y, w, size.h);
      });
    }
  }

  const small = (ctx: CanvasRenderingContext2D, x: number, y: number, k: number, f: () => void) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    f();
    ctx.restore();
  };
  function drawBadges(ctx: CanvasRenderingContext2D, now: number) {
    for (const who of WHO) {
      const total = shownTotal(who, now);
      if (!total) continue;
      const look = total > 21 ? "bust" : total === 21 ? "best" : "plain";
      if (who === 2) small(ctx, SIDE.x, SIDE.top - 20, SIDE.k, () => drawBadge(ctx, String(total), 0, 0, look));
      else drawBadge(ctx, String(total), BADGE_X, (who === 0 ? DEALER_Y : PLAYER_Y) + CARD.h / 2, look);
    }
    if (side !== null) small(ctx, SIDE.x, SIDE.top + SIDE.card.h + 16, SIDE.k, () => drawNameTag(ctx, side!, 0, 0));
  }

  /** 결과 글자: 톡 커지며 찍힌다 (k 크기, 받은 돈은 내 것만) */
  function drawStampAt(ctx: CanvasRenderingContext2D, st: Stamp & { at: number }, x: number, y: number, k: number, now: number) {
    const t = (now - st.at) / 1000;
    const pop = Math.min(1, t / 0.22);
    const s = (0.4 + 0.6 * (1 - (1 - pop) ** 3) + (pop < 1 ? 0 : 0.03 * Math.sin(t * 10))) * k;
    ctx.save();
    if (st.sub) drawPayout(ctx, st.sub, x, PAYOUT_Y);
    ctx.translate(x, y);
    ctx.rotate(-0.04);
    ctx.scale(s, s);
    drawStamp(ctx, st.text, 0, 0, st.color, st.dark);
    ctx.restore();
  }
  function drawStampNow(ctx: CanvasRenderingContext2D, now: number) {
    if (hint && (!stamp || now - stamp.at > STAMP_STAY * 1000)) small(ctx, TABLE.w / 2, STAMP_Y, 1 + 0.03 * Math.sin(now / 260), () => drawHint(ctx, hint!, 0, 0));
    else if (stamp) drawStampAt(ctx, stamp, TABLE.w / 2 + dx(), STAMP_Y, 1, now);
    if (sideStamp) drawStampAt(ctx, sideStamp, SIDE.x, SIDE.top + SIDE.card.h / 2, 0.42, now);
  }

  function drawCoins(ctx: CanvasRenderingContext2D, dt: number) {
    coins = coins.filter((c) => c.y < TABLE.h + 20);
    const k = dt * 60;
    for (const c of coins) {
      c.vy += 0.35 * k; c.x += c.vx * k; c.y += c.vy * k; c.spin += 0.2 * k;
      const w = Math.abs(Math.cos(c.spin)) * c.r;
      ctx.fillStyle = "#c98a1c";
      ctx.beginPath(); ctx.ellipse(c.x, c.y + 1.5, w + 0.5, c.r, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd25a";
      ctx.beginPath(); ctx.ellipse(c.x, c.y, w, c.r, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  function draw(now: number) {
    // 규칙 화면을 여는 동안처럼 숨겨져 폭이 0이면 그리지 않는다 (다시 보이면 새로 굽는다)
    if (!canvas.clientWidth) { body = null; last = 0; return; }
    if (!body) fit();
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(body!, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCards(ctx, now, dt);
    drawBadges(ctx, now);
    drawStampNow(ctx, now);
    drawCoins(ctx, dt);
  }

  return {
    draw,
    resize: () => { body = null; },
    /** 탁자 비우기 (새 판) */
    clear() {
      cards = [];
      stamp = sideStamp = null;
      coins = [];
      queue = 0;
    },
    /** 카드 한 장 내기 (줄 서서): card -1 이면 엎어 둔다, wait 는 앞 카드 뒤 더 쉬는 초. 다 놓일 때(ms)를 돌려준다 */
    put(who: Who, card: Card, wait = 0): number {
      const now = performance.now();
      const born = Math.max(now, queue) + wait * 1000;
      queue = born + GAP * 1000;
      cards.push({ card, who, born, flipAt: card < 0 ? Infinity : born + FLY * 600, x: SHOE.x, y: SHOE.y, fired: false, flipped: false });
      return card < 0 ? born + FLY * 1000 : born + (FLY * 0.6 + FLIP) * 1000;
    },
    /** 엎어 둔 딜러 카드 뒤집기 (줄 서서). 다 뒤집힐 때(ms)를 돌려준다 */
    reveal(card: Card, wait = 0): number {
      const hole = cards.find((c) => c.who === 0 && c.card < 0);
      if (!hole) return performance.now();
      const at = Math.max(performance.now(), queue, hole.born + FLY * 1000) + wait * 1000;
      queue = at + GAP * 1000;
      hole.card = card;
      hole.flipAt = at;
      return at + FLIP * 1000;
    },
    /** 탁자에 나온 장수 (엎은 것 포함): 서버 모습과 맞춰 새 카드만 낸다 */
    count: (who: Who) => cards.filter((c) => c.who === who).length,
    /** 한 자리 카드만 치우기 (옆자리 사람이 바뀌었을 때) */
    drop(who: Who) {
      cards = cards.filter((c) => c.who !== who);
      if (who === 2) sideStamp = null;
    },
    hasHole: () => cards.some((c) => c.who === 0 && c.card < 0),
    /** 놓인 카드 (광장 탁자 그림용): 앞면이 안 보이면 -1 */
    shown() {
      const now = performance.now();
      const of = (who: Who) => cards.filter((c) => c.who === who && now >= c.born + FLY * 1000).map((c) => (now >= c.flipAt + (FLIP * 1000) / 2 ? c.card : -1));
      return { dealer: of(0), player: of(1), side: of(2) };
    },
    /** 창을 닫을 때: 날아오는 중인 카드를 다 놓인 자리로 */
    settle() {
      const now = performance.now();
      for (const c of cards) {
        c.born = Math.min(c.born, now - FLY * 1000);
        if (c.flipAt !== Infinity) c.flipAt = Math.min(c.flipAt, now - FLIP * 1000);
        c.fired = c.flipped = true;
      }
      queue = 0;
      stamp = sideStamp = null;
      coins = [];
    },
    /** 결과 글자: 내 것(구경이면 첫 자리) · 옆자리 것 */
    showStamp(s: Stamp, onSide = false) {
      if (onSide) sideStamp = { ...s, at: performance.now() };
      else stamp = { ...s, at: performance.now() };
    },
    /** 옆자리에 앉은 사람 (null 이면 비었음: 내 손패가 가운데로) */
    setSide(name: string | null) { side = name; },
    /** 탁자 가운데 안내 글자 (null 이면 없음) */
    setHint(text: string | null) { hint = text; },
    burst(n: number) {
      for (let k = 0; k < n; k++)
        coins.push({ x: TABLE.w / 2 + dx() + (Math.random() - 0.5) * 120, y: PLAYER_Y + 20, vx: (Math.random() - 0.5) * 8, vy: -6 - Math.random() * 7, r: 6 + Math.random() * 4, spin: Math.random() * 6 });
    },
  };
}
