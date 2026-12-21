import { BOARD, C, CELL, CX, LEVER, MACHINE, cellCenter, drawCabinet, drawLever, drawLights, drawPayout, drawStamp, drawTile, reelX, symbolImage } from "./slotart";
import { LINES, SEVEN, STRIPS, type SpinResult } from "./slot";

/**
 * 빙고 슬롯 창의 큰 기계: 릴 돌리기·멈추기(덜컥 튐)·빙고 줄·글자 도장·동전.
 * 누르면 바로 돌기 시작하고(start), 서버가 멈출 칸을 알려 주면 순서대로 멈춘다(land).
 * 몸통은 한 번 구워 두고, 매 프레임은 타일·불·손잡이·빙고 표시만 그린다.
 */
const SPEED = 22; // 도는 빠르기 (칸/초)
const BOUNCE = 0.22; // 멈출 때 튀는 시간 (초)
const RUN_OUT = 4; // 멈추기 시작해서 멈출 때까지 흐르는 칸
const FIRST_STOP = 0.7; // 당기고 첫 릴이 멈추기 시작할 때까지 (초)

type Reel = { pos: number; spinning: boolean; stop: { from: number; to: number; at: number; dur: number } | null; landed: number };
type Coin = { x: number; y: number; vx: number; vy: number; r: number; spin: number };
export type Stamp = { text: string; sub: string; color: string; dark: string };

export function createMachine(canvas: HTMLCanvasElement, onStop: (reel: number) => void) {
  const reels: Reel[] = STRIPS.map((s) => ({ pos: Math.floor(Math.random() * s.length), spinning: false, stop: null, landed: -9 }));
  const mod = (a: number, n: number) => ((a % n) + n) % n;
  let dpr = 1;
  let body: HTMLCanvasElement | null = null;
  let result: SpinResult | null = null;
  let shownAt = 0;
  let stamp: (Stamp & { at: number }) | null = null;
  let leverAt = -9;
  let tease = -1;
  let coins: Coin[] = [];
  let last = 0;
  let timers: number[] = [];

  function fit() {
    dpr = Math.min(2, devicePixelRatio || 1) * (canvas.clientWidth / MACHINE.w);
    canvas.width = Math.round(MACHINE.w * dpr);
    canvas.height = Math.round(MACHINE.h * dpr);
    body = document.createElement("canvas");
    body.width = canvas.width;
    body.height = canvas.height;
    const b = body.getContext("2d")!;
    b.scale(dpr, dpr);
    drawCabinet(b);
  }

  function step(now: number, dt: number) {
    for (const [r, reel] of reels.entries()) {
      if (!reel.spinning) continue;
      if (!reel.stop) { reel.pos -= SPEED * dt; continue; }
      const u = Math.min(1, (now - reel.stop.at) / 1000 / reel.stop.dur);
      reel.pos = reel.stop.from + (reel.stop.to - reel.stop.from) * (1 - (1 - u) ** 2);
      if (u >= 1) {
        reel.pos = reel.stop.to;
        reel.spinning = false;
        reel.stop = null;
        reel.landed = now;
        onStop(r);
      }
    }
  }

  /** 빙고 칸 ("릴:줄") */
  function bingoCells(): Set<string> {
    const set = new Set<string>();
    if (result && !reels.some((r) => r.spinning)) for (const b of result.bingos) for (const [r, row] of LINES[b.line]) set.add(`${r}:${row}`);
    return set;
  }

  function drawReel(ctx: CanvasRenderingContext2D, r: number, now: number, lit: Set<string>) {
    const reel = reels[r];
    const strip = STRIPS[r];
    const x = reelX(r);
    let pos = reel.pos;
    const since = (now - reel.landed) / 1000;
    if (!reel.spinning && since < BOUNCE) pos -= Math.sin((since / BOUNCE) * Math.PI) * 0.12 * (1 - since / BOUNCE);
    const blur = reel.spinning && (!reel.stop || (now - reel.stop.at) / 1000 < reel.stop.dur * 0.55);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, BOARD.y, CELL, BOARD.h, 14); ctx.clip();
    const base = Math.floor(pos), frac = pos - base;
    const s = CELL * 0.84;
    const px = Math.round(s * dpr);
    for (let k = -2; k <= 2; k++) {
      const top = BOARD.y + CELL + (k - frac) * CELL;
      // 멈출 때 튀는 동안에도 같은 칸을 가리키게, 칸의 실제 줄로 본다
      const on = !reel.spinning && lit.has(`${r}:${Math.round(k - frac) + 1}`);
      drawTile(ctx, x, top);
      if (on) {
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.roundRect(x + 4, top + 2, CELL - 8, CELL - 9, 16); ctx.stroke();
      }
      const bob = on ? Math.sin(now / 140 + r + k) * 2.5 : 0;
      ctx.drawImage(symbolImage(strip[mod(base + k, strip.length)], px, blur), x + (CELL - s) / 2, top + (CELL - s) / 2 - 2 + bob, s, s);
    }
    // 기대: 마지막 릴이 민트빛으로 깜빡이며 더 돈다
    if (tease === r && reel.spinning) {
      ctx.fillStyle = `rgba(134,219,173,${0.22 + 0.12 * Math.sin(now / 70)})`;
      ctx.fillRect(x, BOARD.y, CELL, BOARD.h);
    }
    ctx.restore();
  }

  function drawBingoLines(ctx: CanvasRenderingContext2D, now: number) {
    if (!result || reels.some((r) => r.spinning)) return;
    const grow = Math.min(1, (now - shownAt) / 350);
    ctx.lineCap = "round";
    for (const b of result.bingos) {
      const cells = LINES[b.line];
      const a = cellCenter(...cells[0]), z = cellCenter(...cells[2]);
      const ex = a.x + (z.x - a.x) * grow, ey = a.y + (z.y - a.y) * grow;
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 20;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = b.sym === SEVEN ? C.pink : C.mint;
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawStampNow(ctx: CanvasRenderingContext2D, now: number) {
    if (!stamp) return;
    const t = (now - stamp.at) / 1000;
    if (t > 2.6) { stamp = null; return; }
    const pop = Math.min(1, t / 0.22);
    const s = 0.4 + 0.6 * (1 - (1 - pop) ** 3) + (pop < 1 ? 0 : 0.03 * Math.sin(t * 10));
    ctx.save();
    ctx.globalAlpha = t > 2.2 ? (2.6 - t) / 0.4 : 1;
    // 받은 돈은 동전 받이 위에
    if (stamp.sub) drawPayout(ctx, stamp.sub, CX, 323);
    // 빙고 글자는 위 불빛 자리에 (판의 빙고 줄을 가리지 않게)
    ctx.translate(CX, 26);
    ctx.rotate(-0.04);
    ctx.scale(s, s);
    drawStamp(ctx, stamp.text, 0, 0, stamp.color, stamp.dark);
    ctx.restore();
  }

  function drawCoins(ctx: CanvasRenderingContext2D, dt: number) {
    coins = coins.filter((c) => c.y < MACHINE.h + 20);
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
    // 도움말을 여는 동안처럼 숨겨져 폭이 0이면 그리지 않는다 (다시 보이면 새로 굽는다)
    if (!canvas.clientWidth) { body = null; last = 0; return; }
    if (!body) fit();
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    step(now, dt);
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(body!, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const lit = bingoCells();
    for (let r = 0; r < 3; r++) drawReel(ctx, r, now, lit);
    drawLights(ctx, now / 1000, reels.some((r) => r.spinning) ? 12 : lit.size ? 8 : 2);
    drawBingoLines(ctx, now);
    const lt = (now - leverAt) / 1000;
    drawLever(ctx, lt < 0.16 ? lt / 0.16 : lt < 0.5 ? 1 - (lt - 0.16) / 0.34 : 0);
    drawStampNow(ctx, now);
    drawCoins(ctx, dt);
  }

  return {
    draw,
    /** 창이 닫혀 있을 때: 그리지 않고 릴만 돌린다 (광장 기계로 남의 슬롯을 볼 때) */
    tick(now: number) {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      step(now, dt);
    },
    resize: () => { body = null; },
    /** 손잡이를 눌렀는지 (화면 좌표) */
    hitLever(clientX: number, clientY: number) {
      const b = canvas.getBoundingClientRect();
      const x = ((clientX - b.left) / b.width) * MACHINE.w, y = ((clientY - b.top) / b.height) * MACHINE.h;
      return Math.abs(x - LEVER.x) < 26 && y > LEVER.base - LEVER.len - 30 && y < LEVER.base + 24;
    },
    get spinning() { return reels.some((r) => r.spinning); },
    /** 보이는 3×3 (광장 기계용) */
    grid() {
      return reels.map((reel, r) => {
        const s = STRIPS[r];
        const c = Math.round(reel.pos);
        return [-1, 0, 1].map((d) => s[mod(c + d, s.length)]);
      });
    },
    spinningReels() { return reels.map((r) => r.spinning); },
    /** 손잡이를 당겨 바로 돌기 시작 (멈출 칸은 land 로) */
    start() {
      result = null;
      stamp = null;
      tease = -1;
      leverAt = performance.now();
      for (const reel of reels) {
        reel.spinning = true;
        reel.stop = null;
      }
    },
    /** stops 에 순서대로 멈춘다 (당긴 뒤 최소 FIRST_STOP 초는 돈다). teaseReel: 더 오래 도는 릴 (-1 없음) */
    land(stops: number[], teaseReel: number) {
      const wait = Math.max(0, FIRST_STOP - (performance.now() - leverAt) / 1000);
      reels.forEach((reel, r) => {
        const at = wait + r * 0.3 + (r === teaseReel ? 1.4 : 0);
        if (r === teaseReel) timers.push(window.setTimeout(() => { if (reels[r].spinning) tease = r; }, (wait + (r - 1) * 0.3) * 1000 + 100));
        timers.push(window.setTimeout(() => {
          // 멈출 칸이 늘 RUN_OUT 칸 앞에 오게 띠를 옮긴다 (흐린 채 도는 중이라 안 보인다): 릴은 늘 순서대로 멈춘다
          const to = stops[r] - STRIPS[r].length * 4;
          const from = to + RUN_OUT + (reel.pos - Math.floor(reel.pos));
          reel.pos = from;
          const dur = (2 * (from - to)) / SPEED;
          reel.stop = { from, to, at: performance.now(), dur };
          if (r === teaseReel) timers.push(window.setTimeout(() => { tease = -1; }, dur * 1000));
        }, at * 1000));
      });
    },
    /** 창을 닫을 때: 도는 중이면 바로 멈춘 자리로 (stops 없으면 지금 자리, 결과 표시 없이) */
    halt(stops: number[] | null) {
      for (const id of timers) window.clearTimeout(id);
      timers = [];
      tease = -1;
      stamp = null;
      coins = [];
      reels.forEach((reel, r) => {
        if (!reel.spinning) return;
        reel.spinning = false;
        reel.stop = null;
        reel.pos = stops ? stops[r] : Math.round(reel.pos);
      });
    },
    showResult(r: SpinResult) { result = r; shownAt = performance.now(); },
    showStamp(s: Stamp) { stamp = { ...s, at: performance.now() }; },
    burst(n: number) {
      for (let k = 0; k < n; k++)
        coins.push({ x: BOARD.x + BOARD.w / 2 + (Math.random() - 0.5) * 120, y: BOARD.y + BOARD.h / 2, vx: (Math.random() - 0.5) * 8, vy: -6 - Math.random() * 7, r: 6 + Math.random() * 4, spin: Math.random() * 6 });
    },
  };
}
