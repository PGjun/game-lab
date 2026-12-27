import { screenDpr } from "@party/fish/camera";
import { drawGlowImage, glowImage } from "@party/fish/glow";
import { drawKid, type KidLook } from "@party/fish/kid";
import type { Look } from "@party/fish/mylook";
import { el, line } from "./brush";
import { drawBoat, drawCage, drawGate, drawHull, drawLever, drawLid, drawPanel, drawPlank, drawRig, drawShaft, drawStrap, drawTally, drawTop } from "./deckart";
import { drawDoll } from "./dollart";
import { drawListener, drawMaw } from "./foeart";
import { type Item, LIFT } from "./goods";
import { drawGood, topOf } from "./goodsart";
import { drawNook, hiddenIn } from "./hide";
import { drawLantern, gripOf } from "./kidpose";
import { cageAt, lidY } from "./lift";
import { drawDark, edgeOf, type Glow, sight, under } from "./light";
import { far, humming } from "./listener";
import { BELL, BOAT, DECKS, H, LEVER, LOW, type P, PANEL, SHAFT, STERN, STRAP, THICK, WELL } from "./map";
import { depthAt, WARN } from "./sea";
import { drawFlightFront, drawRoom, windows } from "./shipart";
import { drawArrows, drawDollSign, drawOmen, drawRing, drawTags } from "./signs";
import { BREATH, cargo, type Ev, goal, here, HOLD, type Player, type Sim } from "./sim";
import { drawBite, drawEel, drawEmbrace, drawThing } from "./thingart";
import { BELL_Y, eelY, type Thing } from "./things";
import { hop } from "./travel";
import { drawGreet, drawUsher, usherEyes } from "./usherart";
import { buried, drawRain, drawSky, drawWater, drawWaterline, type Seen } from "./weather";

/** 끈 손잡이: 당기는 시간, 가만히 있을 때 바닥에서 높이, 손 높이 (뻗어 쥐고 끌어내린다) */
const PULL = 0.6,
  HANG = 42,
  tug = (left: number): number => {
    const k = Math.max(0, Math.min(1, (PULL - left - 0.12) / 0.22));
    return -HANG + 2 + 15 * k * k * (3 - 2 * k);
  };
/** 구명정 안에 섰나: 뱃전이 발치를 가린다 */
const aboard = (p: P): boolean => p.x > BOAT.x + 4 && p.y > -40;
type Bit = { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; f: string; r: number };
type Note = { x: number; y: number; t: number; k: number; dead: boolean };
/** 한 화면: 하늘·바다 → 잘라 본 배(구운 방) → 사람·물건 → 물 → 어둠 → 어둠 위로 새는 것(번개·음표·불씨). look: 사람 번호의 차림 · says: 앵무새가 하는 말 */
export function createView(canvas: HTMLCanvasElement, look: (id: number) => Look, says: readonly string[]) {
  const ctx = canvas.getContext("2d", { alpha: false })!,
    cam = { x: 0, y: 0, shake: 0, zoom: 1, night: 1 },
    lever = new Array<number>(DECKS).fill(0),
    board = [0],
    strap = [0];
  let bits: Bit[] = [],
    notes: Note[] = [],
    words: (P & { t: number; s: string; f: string })[] = [],
    bell = 0,
    maw = 0,
    black = 0,
    squeeze = 0,
    noteT = 0,
    seed = 0,
    stoop = 0,
    flinch = 0,
    moan = 0,
    scare: typeof drawMaw = drawMaw,
    dustT = 0;
  /** 전등이 들어온 만큼 (0 이면 암전) */
  let power = 1;
  /** 장어가 지나온 길: 앞이 머리 */
  let trail: P[] = [];
  const moved = new Map<number, { held: boolean; x: number; y: number; ox: number; oy: number; k: number }>(),
    acts: ({ x: number; t: number; both: boolean; pull?: boolean } | undefined)[] = [],
    /** 구워 둔 방: 화면에 들기 조금 전에 한 장면에 하나씩 */ warm = new Set<number>(),
    /** 화면 크기: 바뀔 때만 잰다 */ size = { w: 0, h: 0 };
  new ResizeObserver(() => (size.w = 0)).observe(canvas);
  const spray = (p: P, n: number, f: string[], up: number, wide: number, r = 2.6) => {
    for (let i = 0; i < n && bits.length < 90; i++)
      bits.push({
        x: p.x,
        y: p.y,
        vx: (Math.random() - 0.5) * wide * 2,
        vy: -Math.random() * up,
        g: 620,
        t: 0,
        life: 0.5 + Math.random() * 0.5,
        f: f[i % f.length],
        r: r * (0.6 + Math.random() * 0.8),
      });
  };
  const word = (p: P, s: string, f: string) => {
    if (words.length < 8) words.push({ x: p.x, y: p.y, t: 0, s, f });
  };
  function hear(e: Ev, me: Player): void {
    const d = far(e, me),
      near = d < 420;
    switch (e.e) {
      // 소리는 그려 보이지 않는다. 선장이 내 쪽 소리를 들었을 때만 내 등불이 움찔한다
      case "heard":
        if (d < 150) flinch = 1;
        break;
      case "bump":
        if (near) {
          cam.shake = Math.max(cam.shake, Math.min(5, e.k / 70));
          spray(e, 3, ["#8f8474"], 90, 60);
        }
        break;
      case "break":
        spray({ x: e.x, y: e.y - 8 }, 14, ["#cfe0e4", "#8cb4c2", "#d8ccb4"], 230, 130, 3.2);
        break;
      case "load":
        word({ x: e.x, y: e.y - 50 }, `+${e.k.toLocaleString()}`, "#ffd98a");
        break;
      case "cut":
        if (near) word({ x: e.x, y: e.y - topOf(e.item!.kind) - 8 }, `-${e.k.toLocaleString()}`, "#ec7d68");
        break;
      case "doll":
        spray({ x: e.x, y: e.y - 20 }, 10, ["#e9d3b4", "#f6ecd8"], 90, 80, 3);
        break;
      case "wiggle":
        spray({ x: e.x, y: e.y - 24 }, 2, ["#e9d3b4", "#8f2f33"], 60, 40, 2);
        moan = 1;
        break;
      case "squawk":
        if (d < 620) word({ x: e.x, y: e.y - 52 }, says[e.k] ?? "", "#f0b59a");
        break;
      case "flap":
        if (near) spray({ x: e.x, y: e.y - 12 }, e.k ? 7 : 3, ["#6fa3ad", "#a9ccd1"], 150, 90, 2.4);
        break;
      case "power":
        cam.shake = e.k ? 2 : 7;
        break;
      case "loom":
        if (d < 260) cam.shake = 9;
        break;
      case "splash":
        spray({ x: e.x, y: Math.min(e.y, e.y - 6) }, 5, ["#6fa3ad", "#a9ccd1"], 130, 60);
        break;
      case "land":
        if (near) spray(e, 4, ["#8f8474"], 50, 70);
        break;
      case "wave":
        cam.shake = Math.max(cam.shake, 6);
        break;
      case "thunder":
        cam.shake = Math.max(cam.shake, 2.5);
        break;
      case "peg":
        if (d < 520) cam.shake = Math.max(cam.shake, (e.k > 1 ? 4.2 : 1.6) * (1 - d / 520));
        if (e.y < me.y - 40 && e.y > me.y - 200 && Math.abs(e.x - me.x) < 200)
          spray({ x: e.x + (Math.random() - 0.5) * 30, y: e.y + 18 }, 5, ["#a39782"], 0, 14, 1.8);
        break;
      case "rush":
        cam.shake = Math.max(cam.shake, 7 * Math.max(0, 1 - d / 700));
        break;
      case "hush":
        for (const n of notes) n.dead = true;
        break;
      case "caught":
      case "hug":
      case "eel":
      case "bow":
        if (e.who === me.id) {
          maw = 0.0001;
          scare = e.e === "caught" ? drawMaw : e.e === "hug" ? drawEmbrace : e.e === "bow" ? drawGreet : drawBite;
          cam.shake = 12;
        }
        break;
      case "gasp":
        if (e.who === me.id) black = 1;
        break;
      case "wake":
        if (e.who === me.id) {
          black = 1;
          cam.x = me.x;
          cam.y = me.y;
        }
        break;
      case "stun":
        cam.shake = 7;
        spray({ x: e.x, y: e.y - 70 }, 12, ["#d3a859", "#fff0c4"], 220, 130, 3);
        break;
      case "squash":
        if (near) cam.shake = 7;
        break;
      case "slip":
        if (near) {
          spray(e, 6, ["#8f8474"], 60, 110);
          cam.shake = Math.max(cam.shake, 4);
        }
        break;
      case "thud":
        if (near) spray({ x: e.x, y: e.y - 26 }, 4, ["#8f8474"], 60, 50);
        break;
      case "zap":
        if (near) {
          spray({ x: e.x, y: e.y - 40 }, 12, ["#e9fbff", "#8fd6d6", "#d99fc4"], 170, 130, 2.8);
          if (e.who === me.id) cam.shake = 8;
        }
        break;
      case "pop":
        spray(e, 10, ["#8fd6d6", "#d99fc4"], 90, 90, 3);
        break;
      case "snap":
        if (e.who === me.id) cam.shake = 9;
        spray({ x: e.x, y: e.y - 14 }, 6, ["#f0c257", "#ffe29a"], 150, 90);
        break;
      case "flip":
        if (near) spray(e, 6, ["#8f8474"], 90, 80);
        break;
      case "wail":
        if (d < 700) cam.shake = Math.max(cam.shake, 6 * (1 - d / 700));
        break;
      case "pry":
        if (near) {
          cam.shake = Math.max(cam.shake, 5);
          spray({ x: e.x, y: e.y - 40 }, 6, ["#8f8474"], 80, 90);
        }
        break;
      case "ripple":
        spray({ x: e.x, y: e.y - 40 }, 4, ["#6fa3ad", "#a9ccd1"], 60, 50, 2.2);
        break;
      case "plank":
        acts[e.who!] = { x: e.x, t: 0.4, both: false };
        if (near && e.k) {
          cam.shake = Math.max(cam.shake, 2.5);
          spray(e, 7, ["#a39782", "#8f8474"], 90, 50);
        }
        break;
      case "toss":
        acts[e.who!] = { x: e.x, t: 0.22, both: true };
        break;
      case "bell":
        bell = 1;
        acts[e.who!] = { x: BELL + 14, t: 0.45, both: false };
        break;
      case "lever":
      case "press": {
        const d2 = Math.max(0, Math.min(DECKS - 1, Math.round(e.y / H))),
          inn = e.x > SHAFT.x - 4 && e.x < STERN + 4;
        const pull = inn && e.e === "lever";
        if (pull) strap[0] = 1;
        else if (e.e === "lever") lever[d2] = 1;
        else board[0] = e.k;
        acts[e.who!] = { x: pull ? SHAFT.x + STRAP : inn ? SHAFT.x + PANEL : LEVER, t: pull ? PULL : 0.45, both: false, pull };
        break;
      }
    }
  }
  /** 물건이 손으로 오가는 사이를 잇는다: 보이던 자리에서 새 자리로 미끄러진다 */
  function glide(id: number, held: boolean, x: number, y: number, dt: number): { x: number; y: number; k: number } {
    let q = moved.get(id);
    if (!q) moved.set(id, (q = { held, x, y, ox: 0, oy: 0, k: 0 }));
    if (q.held !== held) {
      q.held = held;
      q.ox = q.x - x;
      q.oy = q.y - y;
      q.k = Math.hypot(q.ox, q.oy) < 120 ? 1 : 0;
    }
    q.k = Math.max(0, q.k - dt * 6.5);
    const e = q.k * q.k * (3 - 2 * q.k);
    q.x = x + q.ox * e;
    q.y = y + q.oy * e;
    return { x: q.x, y: q.y, k: q.k };
  }
  const place = (i: Item, dt: number) => glide(i.id, i.held.length > 0 && i.k.m <= LIFT, i.x, i.y, dt);
  /** 인형: 안겨 있으면 안은 사람 머리 위에 눕는다 (OVER 는 발에서 등까지) */
  const OVER = 63,
    ragdoll = (s: Sim, p: Player, dt: number) => glide(-100 - p.id, p.by >= 0, p.x, p.by >= 0 ? s.players[p.by].y - OVER : p.y, dt);
  /** 삑: 눌렸다 튕긴다 */
  const squash = (p: Player): number => (p.peep > 0.45 ? Math.sin(((0.8 - p.peep) / 0.35) * Math.PI) * 0.3 : 0);
  /** 끈 손잡이: 당기는 사람이 있으면 그 손에 붙어 내려오고, 놓으면 튕겨 올라가 잠깐 흔들린다 */
  function drawPull(s: Sim, cage: number): void {
    const p = s.players.find((q) => {
      const a = acts[q.id];
      return a?.pull && a.t > 0 && Math.abs(q.x - a.x) < 40 && q.down <= 0 && q.taken <= 0;
    });
    if (p) {
      const a = -s.sea.tilt * 0.8,
        hx = (Math.sign(SHAFT.x + STRAP - p.x) || p.face) * 14,
        hy = tug(acts[p.id]!.t);
      drawStrap(ctx, cage, p.x + hx * Math.cos(a) - hy * Math.sin(a) - SHAFT.x, p.y - cage + hx * Math.sin(a) + hy * Math.cos(a) + 3);
    } else drawStrap(ctx, cage, STRAP + Math.sin(strap[0] * 26) * strap[0] * 9, -HANG - strap[0] * 5);
  }
  function kid(s: Sim, p: Player, t: number, dt: number): void {
    const act = acts[p.id];
    if (act) act.t -= dt;
    if (p.doll) {
      if (p.by >= 0) return;
      const q = ragdoll(s, p, dt),
        k = squash(p);
      ctx.save();
      ctx.translate(q.x, q.y - (p.stride ? Math.abs(Math.sin(p.step)) * 2 : 0));
      ctx.scale(1 + k, 1 - k);
      drawDoll(ctx, look(p.id), Math.sin(t * 34) * moan * 0.5 + (p.stride ? Math.sin(p.step) * 0.7 : 0), p.face);
      ctx.restore();
      return;
    }
    if (p.out || p.taken > 0 || p.nook >= 0) return;
    const f = s.foe,
      near = Math.max(0, 1 - far(p, f) / 260),
      hushed = f.mode !== "roam" && f.mode !== "stand",
      shiver = near > 0.2 ? Math.sin(t * 46 + p.id) * near * 0.9 : 0,
      climb = p.stair >= 0,
      h = p.hold,
      heavy = !!h && h.k.m > LIFT,
      own = look(p.id),
      afloat = p.swim && !p.ground;
    // 크게 기운 바닥에서 뛰면 짧은 팔다리를 빨리 버둥거린다
    const steep = p.ground && !p.swim && !climb && p.down <= 0 && Math.abs(s.sea.tilt) > 0.16,
      reel = steep && !h && Math.abs(p.vx) > 14 && !(Math.abs(p.input.mx) > 0.05 && Math.abs(p.input.mx) < 0.7);
    if (steep && Math.abs(p.vx - p.input.mx * 60) > 60 && dustT < 0 && Math.abs(p.x - cam.x) < 400) {
      dustT = 0.09;
      spray({ x: p.x, y: p.y - 1 }, 2, ["#8f8474"], 40, 40, 2);
    }
    let crouch =
        p.still > 0.15 && !p.swim && p.ground && near > 0.1 && hushed
          ? 0.7
          : p.ground && Math.abs(p.input.mx) > 0.05 && Math.abs(p.input.mx) < 0.7 && !p.swim
            ? 0.28
            : 0,
      turn = 0,
      hands: KidLook["heldItem"];
    if (p.down > 0) turn = 1.45 * Math.min(1, p.down * 4) * p.face;
    else if (afloat) turn = Math.max(-0.9, Math.min(0.9, p.vx * 0.008)) * (p.under ? 1.2 : 0.5) + Math.sin(t * 3 + p.id) * 0.06;
    else turn = -s.sea.tilt * (steep ? 1.15 : 0.8) + (reel ? Math.sin(t * 9 + p.id) * 0.07 : 0) + (heavy ? p.input.mx * 0.2 : 0);
    // 팔은 원래 게임 그대로 짧다: 든 것은 얼굴 앞, 하는 일 쪽으로는 한 손만 내민다
    const local = (x: number, y: number): P => {
        const a = x - p.x,
          b = y - p.y,
          c0 = Math.cos(turn),
          s0 = Math.sin(turn);
        return { x: a * c0 + b * s0, y: -a * s0 + b * c0 };
      },
      one = (side: number, spread: number, handY: number, draw: (bob: number, x: number, y: number) => void = () => {}) => ({
        oneHand: true,
        left: side < 0,
        spread,
        handY,
        draw,
      });
    if (heavy && h) {
      crouch = Math.max(crouch, 0.3);
      hands = one(Math.sign(h.x - p.x) || p.face, 14, -12);
    } else if (h) {
      const at = place(h, 0),
        q = at.k > 0 ? local(at.x, at.y) : { x: 0, y: -HOLD };
      if (at.k > 0.45) crouch = Math.max(crouch, 0.5);
      hands = {
        spread: gripOf(h.kind),
        handY: -HOLD - 2,
        draw: (bob) => drawGood(ctx, h.kind, q.x, q.y - bob, Math.sin(p.step) * 0.05 * p.stride + turn * -0.3, false),
      };
    } else if (p.mate >= 0) {
      const m = s.players[p.mate],
        at = ragdoll(s, m, dt),
        q = at.k > 0 ? local(at.x, at.y) : { x: 0, y: -OVER },
        z = squash(m),
        lie = 1 - at.k;
      if (at.k > 0.45) crouch = Math.max(crouch, 0.5);
      hands = {
        spread: 15,
        handY: -36,
        draw: (bob) => {
          ctx.save();
          ctx.translate(q.x, q.y - bob);
          ctx.rotate(-p.face * 1.45 * lie + Math.sin(p.step) * 0.05 * p.stride);
          ctx.translate(0, 24 * lie);
          ctx.scale(1 + z, 1 - z);
          drawDoll(ctx, look(m.id), 0, p.face);
          ctx.restore();
        },
      };
    } else if (act && act.t > 0)
      hands = act.both ? { spread: 11, handY: -27, draw: () => {} } : one(Math.sign(act.x - p.x) || p.face, 14, act.pull ? tug(act.t) : -25);
    const busy = afloat ? t * 6 : reel ? t * 15 : p.step,
      base: KidLook = {
        ...own,
        heldItem: hands,
        look: { x: heavy || !h ? p.face * (near > 0.3 && hushed ? 0.4 : 0.85) : p.face * 0.6, y: near > 0.3 ? -0.2 : 0.25 },
        step: busy,
        stride: afloat ? 0.8 : reel ? 1 : p.stride,
        crouch,
        bodyShadowAlpha: 0,
      };
    ctx.save();
    ctx.translate(p.x + shiver, p.y);
    if (p.down > 0) ctx.translate(0, -8);
    const mid = afloat ? 26 : 0;
    ctx.translate(0, -mid);
    ctx.rotate(turn);
    ctx.translate(0, mid);
    drawKid(ctx, { x: 0, y: -16 }, own.color, t, base);
    drawLantern(ctx, -p.face * 9, -15 + 8 * crouch, Math.sin(t * 5 + p.step) * 0.15 - turn, p.dark <= 0);
    ctx.restore();
  }
  function follow(s: Sim, h: Thing, dt: number): void {
    const head = { x: h.x, y: eelY(s, h) };
    if (!trail.length || Math.hypot(trail[0].x - head.x, trail[0].y - head.y) > 200)
      trail = Array.from({ length: 22 }, (_, i) => ({ x: h.x - h.face * i * 9, y: head.y }));
    const lead = trail[0];
    lead.x += (head.x - lead.x) * Math.min(1, dt * 12);
    lead.y += (head.y - lead.y) * Math.min(1, dt * 6);
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1],
        b = trail[i],
        dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy) || 1;
      b.x = a.x + (dx / d) * 9;
      b.y = a.y + (dy / d) * 9;
    }
  }
  const note = (x: number, y: number, r: number, a: number, f: string) => {
    ctx.globalAlpha = a;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(r);
    el(ctx, 0, 0, 4.2, 3.2, f, -0.3);
    line(ctx, f, 1.8, 3.6, -1, 3.6, -14, 9, -11);
    ctx.restore();
    ctx.globalAlpha = 1;
  };
  let lens = new DOMMatrix();
  return {
    cam,
    /** 배 안 자리 → 화면 자리 (px) */ place: (p: P): P => lens.transformPoint(p),
    reset(s: Sim, me: Player): void {
      bits = [];
      notes = [];
      flinch = 0;
      words = [];
      maw = black = bell = squeeze = 0;
      power = 1;
      seed = s.seed;
      cam.x = me.x;
      cam.y = me.y;
      lever.fill(0);
      board.fill(0);
      strap.fill(0);
      moved.clear();
      warm.clear();
      acts.length = 0;
      trail = [];
    },
    hear,
    draw(s: Sim, me: Player, t: number, dt: number, title = false): void {
      if (!size.w) {
        size.w = canvas.clientWidth;
        size.h = canvas.clientHeight;
      }
      const dpr = screenDpr(),
        W = Math.round(size.w * dpr),
        HH = Math.round(size.h * dpr);
      if (canvas.width !== W || canvas.height !== HH) {
        canvas.width = W;
        canvas.height = HH;
      }
      moan = Math.max(0, moan - dt * 3);
      flinch = Math.max(0, flinch - dt * 1.6);
      const f = s.foe,
        sc = Math.min(1.9, Math.max(0.9, Math.min(size.w / 360, size.h / 500))) * dpr * cam.zoom,
        vw = W / sc,
        vh = HH / sc,
        th = s.sea.tilt;
      const foeD = far(f, me),
        hush = (f.mode === "hush" || f.mode === "notice") && foeD < 900,
        close = f.mode === "stand" ? 0 : Math.max(0, 1 - foeD / 420);
      // 배 안에서는 배 밖 빈 바다가 화면을 차지하지 않게 양 끝에서 멈춘다. 넓은 화면의 첫 화면은 글자가 사람을 안 가리게 옆으로
      // 가로 화면에서는 오른쪽 승강기가 버튼에 가리지 않게 배 바깥을 더 보여 준다
      const inside = me.y > 60,
        held = (x: number) => (inside ? Math.max(WELL.x - 60 + vw / 2, Math.min(STERN + (vw > vh ? vw * 0.3 : 60) - vw / 2, x)) : x),
        tx = title ? SHAFT.x + 46 + (vw > vh ? vw * 0.27 : 40) : held(me.x + me.face * 26 + me.vx * 0.12),
        ty = title ? vh * 0.17 : me.y - 44 - (me.stair >= 0 && me.input.my ? me.input.my * -26 : 0);
      cam.x += (tx - cam.x) * Math.min(1, dt * 4);
      cam.y += (ty - cam.y) * Math.min(1, dt * 6);
      cam.shake *= Math.exp(-dt * 6);
      // 크게 기울기 전: 배가 점점 떨리고 천장에서 먼지가 샌다
      const omen = !title && s.sea.warned ? 1 - s.sea.next / WARN : 0;
      if (omen > 0) {
        cam.shake = Math.max(cam.shake, 0.6 + omen * 2.2);
        if (Math.random() < dt * (5 + omen * 14))
          spray({ x: cam.x + (Math.random() - 0.5) * vw, y: (Math.round(cam.y / H + 0.5) - 1) * H + THICK + 2 }, 2, ["#a39782", "#8f8474"], 0, 10, 2);
      }
      // 암전: 나가기 전에 깜빡이고, 켜질 때도 한 번 깜빡인다
      power += ((s.power.left > 0 ? 0 : 1) - power) * Math.min(1, dt * (s.power.left > 0 ? 14 : 5));
      const volt = title
        ? 1
        : power *
          (s.power.omen > 0 || (power > 0.2 && power < 0.93) ? (Math.sin(t * 37) * Math.sin(t * 13 + 1) + Math.sin(t * 7.3) * 0.5 > 0.12 ? 1 : 0.3) : 1);
      dustT -= dt;
      squeeze += ((hush ? 1 : Math.max(me.nook >= 0 ? 0.75 : 0, close * 0.7)) - squeeze) * Math.min(1, dt * (hush ? 7 : 2));
      bell = Math.max(0, bell - dt * 0.5);
      black = Math.max(0, black - dt * 0.7);
      for (const q of [lever, board, strap]) for (let d = 0; d < q.length; d++) q[d] = Math.sign(q[d]) * Math.max(0, Math.abs(q[d]) - dt * 1.4);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      const x0 = cam.x - vw / 2 - 90,
        x1 = cam.x + vw / 2 + 90,
        y0 = cam.y - vh / 2 - 90,
        y1 = cam.y + vh / 2 + 90,
        seen: Seen = { x0, x1, y0, y1 },
        // 기운 화면의 네 귀퉁이까지 선체 속이면 바탕을 선체 색으로 한 번만 칠한다
        lean = Math.abs(Math.sin(th)),
        ex = vw / 2 + (vh / 2) * lean + 20,
        ey = vh / 2 + (vw / 2) * lean + 20,
        deep = buried({ x0: cam.x - ex, x1: cam.x + ex, y0: cam.y - ey, y1: cam.y + ey });
      ctx.fillStyle = deep ? "#1a202b" : "#070b14";
      ctx.fillRect(0, 0, W, HH);
      ctx.translate(W / 2 + (Math.random() - 0.5) * cam.shake * dpr, HH / 2 + (Math.random() - 0.5) * cam.shake * dpr);
      ctx.rotate(th);
      ctx.scale(sc, sc);
      ctx.translate(-cam.x, -cam.y);
      const m = (lens = ctx.getTransform());
      const flash = s.sea.flash > 0 ? Math.max(0, Math.sin(s.sea.flash * 21)) * Math.min(1, s.sea.flash * 3) : 0;
      if (!deep) drawSky(ctx, s, seen, t, th);
      drawRig(ctx, t, bell);
      if (x1 > STERN && !title) drawTally(ctx, cargo(s), goal(here(s)), s.sea.tilt);
      if (!deep) drawHull(ctx);
      if (y0 < 0) drawTop(ctx, s.ship, seed);
      s.ship.rooms.forEach((r, i) => {
        if (r.x < x1 && r.x + r.w > x0 && r.deck * H > y0 && (r.deck - 1) * H < y1) {
          warm.add(i);
          drawRoom(ctx, s.ship, seed, i);
        }
      });
      // 곧 보일 방 하나를 미리 굽는다: 걸어가다 방이 나올 때 한꺼번에 굽느라 끊기지 않게
      const soon = s.ship.rooms.findIndex((r, i) => !warm.has(i) && r.x < x1 + 200 && r.x + r.w > x0 - 200 && r.deck * H > y0 - 120 && (r.deck - 1) * H < y1 + 120);
      if (soon >= 0) {
        warm.add(soon);
        drawRoom(ctx, s.ship, seed, soon);
      }
      if (flash > 0)
        for (const r of s.ship.rooms)
          for (const q of windows(s.ship, r)) if (q.x > x0 && q.x < x1 && q.y > y0 && q.y < y1) el(ctx, q.x, q.y, 16, 16, `rgba(196,220,255,${flash})`);
      const l = s.lift,
        liftSeen = l.x + l.w + 60 > x0 && l.x - 60 < x1,
        seenDeck = (d: number) => d * H > y0 && (d - 1) * H < y1;
      if (liftSeen) {
        drawShaft(ctx, l.y);
        drawCage(ctx, l.y, false);
        ctx.save();
        ctx.translate(SHAFT.x + PANEL, l.y - 67);
        drawPanel(ctx, 0, 0, board[0]);
        ctx.restore();
        drawPull(s, l.y);
        drawLid(ctx, lidY(l));
        for (let d = 0; d < DECKS; d++) if (seenDeck(d)) drawLever(ctx, d, cageAt(l, d), l.calls.includes(d), lever[d], l.y / (LOW * H));
      }
      for (const h of s.ship.holes) if (h.x < x1 && h.x + h.w > x0 && h.y > y0 && h.y - H < y1) drawPlank(ctx, h);
      for (const n of s.nooks) if (n.left < x1 && n.left + n.w > x0 && n.y > y0 && n.y - H < y1) drawNook(ctx, n, !!hiddenIn(s, n), t);
      // 들고 있는 것은 사람과 같이 그린다
      for (const i of s.items) {
        const at = place(i, dt);
        if (i.gone || i.loaded || (i.held.length && i.k.m <= LIFT) || i.thief >= 0 || i.x < x0 - 60 || i.x > x1 + 60 || i.y < y0 || i.y > y1 + 60) continue;
        if (i.kind === "barrel") {
          el(ctx, at.x, at.y, 16, 3.6, "rgba(20,10,18,0.3)");
          ctx.save();
          ctx.translate(at.x, at.y - 17);
          ctx.rotate(at.x / 17);
          drawGood(ctx, i.kind, 0, 17, 0, false);
          ctx.restore();
          continue;
        }
        drawGood(ctx, i.kind, at.x, at.y, i.tilt - (i.held.length ? th * 0.7 : 0), at.k === 0 && (i.ground || !i.loose));
      }
      const thing = (h: Thing): void => {
          if (h.kind === "eel") {
            follow(s, h, dt);
            if (trail.length && depthAt(s.sea, trail[0]) > 8 && Math.abs(h.x - cam.x) < vw && Math.abs(h.y - cam.y) < vh) drawEel(ctx, h, trail, t);
            return;
          }
          if (h.x < x0 - 60 || h.x > x1 + 60 || h.y < y0 - 60 || h.y > y1 + 60) return;
          if (h.kind === "usher") {
            ctx.save();
            ctx.translate(h.x, h.y - hop(s, h));
            drawUsher(
              ctx,
              h,
              t,
              Math.max(0, Math.min(1, 1.25 - Math.min(...s.players.map((p) => (p.out || Math.abs(p.y - h.y) > 60 ? 999 : Math.abs(p.x - h.x)))) / 105)),
            );
            ctx.restore();
            return;
          }
          const i = h.item;
          ctx.save();
          ctx.translate(0, -hop(s, h));
          drawThing(
            ctx,
            h,
            t,
            th,
            i
              ? () => {
                  const at = place(i, dt),
                    side = h.kind === "child" ? h.face : 1;
                  drawGood(ctx, i.kind, (at.x - h.x) * side, at.y - h.y - (h.kind === "child" ? 13 : 0), Math.sin(h.step * 2) * 0.05 * h.moving, false);
                }
              : undefined,
          );
          ctx.restore();
        },
        captain = (): void => {
          if (Math.abs(f.x - cam.x) < vw && Math.abs(f.y - cam.y) < vh) {
            const near = s.ship.solids.some((b) => b.w === 14 && Math.abs(b.x + 7 - f.x) < 46 && f.y > b.y && f.y < b.y + H);
            stoop += ((near ? 1 : 0) - stoop) * Math.min(1, dt * 7);
            // 승강기 칸에서는 몸을 접는다
            const fold =
              Math.abs(l.y - f.y) < 4 && f.x > l.x - 30 && f.x < l.x + l.w + 30
                ? 1 - 0.26 * Math.max(0, Math.min(1, (76 - Math.abs(l.x + l.w / 2 - f.x)) / 40))
                : 1;
            ctx.save();
            ctx.translate(f.x, f.y - hop(s, f));
            ctx.scale(fold, fold);
            ctx.translate(-f.x, -f.y);
            drawListener(ctx, f, t, stoop);
            ctx.restore();
          }
        };
      // 계단은 복도 뒤쪽이다: 계단에 있는 것을 먼저 그리고 난간과 위층 바닥으로 가린다
      for (const h of s.things) if (h.stair >= 0) thing(h);
      if (f.stair >= 0) captain();
      for (const p of s.players) if (p.stair >= 0) kid(s, p, t, dt);
      for (const l of s.ship.stairs) if ((l.d + 1) * H + 20 > y0 && l.d * H - 20 < y1 && l.x + 260 > x0 && l.x - 260 < x1) drawFlightFront(ctx, s.ship, seed, l);
      for (const h of s.things) if (h.stair < 0) thing(h);
      if (f.stair < 0) captain();
      if (x1 > STERN) {
        const cargo = s.items.filter((i) => i.loaded && !i.gone).sort((a, b) => topOf(b.kind) - topOf(a.kind));
        for (const i of cargo) drawGood(ctx, i.kind, i.x, i.k.m > LIFT ? -1 : -7, (((i.id * 37) % 13) - 6) * 0.02, false);
        for (const p of s.players) if (aboard(p)) kid(s, p, t, dt);
        drawBoat(ctx);
      }
      for (const p of [...s.players].reverse()) if (!aboard(p) && p.stair < 0) kid(s, p, t, dt);
      if (liftSeen) {
        drawCage(ctx, l.y, true);
        for (let d = 1; d < DECKS; d++) if (!cageAt(l, d) && seenDeck(d)) drawGate(ctx, d);
      }
      bits = bits.filter((b) => (b.t += dt) < b.life);
      for (const b of bits) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vy += b.g * dt;
        ctx.globalAlpha = Math.min(1, (b.life - b.t) * 4);
        ctx.fillStyle = b.f;
        ctx.fillRect(b.x - b.r / 2, b.y - b.r / 2, b.r, b.r);
      }
      ctx.globalAlpha = 1;
      drawWater(ctx, s, seen, t);
      drawRain(ctx, seen, t, th);
      // 빛: 등불은 그것이 다가올수록 떨린다
      const flick =
          1 + Math.sin(t * 11) * 0.02 + (close > 0.2 ? Math.sin(t * 31) * Math.sin(t * 17) * 0.12 * close : 0) - flinch * (0.42 + Math.sin(t * 40) * 0.1),
        eye = { x: me.x, y: me.y - 34 },
        tuck = me.nook >= 0,
        lit = me.doll ? 0.42 : me.taken > 0 ? 0 : me.dark > 0 ? 0.25 : tuck ? 0.62 : 1,
        reach = 520,
        low = me.dark > 0 || tuck || me.doll ? 0.55 : 1,
        up = me.y < 30;
      const amber = glowImage([
          [0, "rgba(255,168,84,1)"],
          [0.4, "rgba(255,140,70,0.35)"],
          [1, "rgba(255,130,60,0)"],
        ]),
        red = glowImage([
          [0, "rgba(255,60,40,1)"],
          [0.35, "rgba(220,40,30,0.4)"],
          [1, "rgba(200,30,20,0)"],
        ]);
      ctx.globalCompositeOperation = "lighter";
      drawGlowImage(ctx, amber, me.x, me.y - 22, 150 * flick * (0.45 + 0.55 * volt), 0.2 * lit);
      if (f.mode === "rush" || f.mode === "search" || f.mode === "notice") drawGlowImage(ctx, red, f.x + f.face * 34, f.y - 122, 80, 0.4);
      ctx.globalCompositeOperation = "source-over";
      // 계단으로 층을 지날 때는 계단 구멍으로 위아래 층이 같이 비친다 (바닥 두께 속에서 빛이 막히지 않게)
      const well = me.stair >= 0 ? s.ship.stairs[me.stair] : null,
        wa = well ? Math.min(well.x, well.x2) - 40 : 0,
        wb = well ? Math.max(well.x, well.x2) + 40 : 0,
        walls = well
          ? s.ship.solids.flatMap((b) =>
              b.h !== THICK || b.y !== well.d * H || b.x > wb || b.x + b.w < wa
                ? [b]
                : [
                    { ...b, w: wa - b.x },
                    { ...b, x: wb, w: b.x + b.w - wb },
                  ].filter((q) => q.w > 0),
            )
          : s.ship.solids;
      const see = sight([...walls, { x: l.x, y: l.y, w: l.w, h: 10 }, { x: l.x - 4, y: lidY(l) + 1, w: l.w + 8, h: 8 }], eye, reach),
        glows: Glow[] = [
          { x: me.x, y: me.y - 26, r: 166 * low * flick * (1 - squeeze * 0.2) * (0.42 + 0.58 * volt), k: lit },
          { x: me.x, y: me.y - 30, r: reach * 0.74, k: 0.2 * lit * volt },
        ],
        leaks: Glow[] = [{ x: me.x, y: me.y - 24, r: 58, k: 0.7 * lit }];
      for (const p of s.players)
        if (p !== me && !p.out && p.taken <= 0) {
          glows.push({ x: p.x, y: p.y - 24, r: 120 * (0.45 + 0.55 * volt), k: 0.8 });
          leaks.push({ x: p.x, y: p.y - 24, r: 46, k: 0.5 });
        } else if (p !== me && p.doll) leaks.push({ x: p.x, y: p.y - 20, r: 46, k: 0.62 });
      s.ship.lamps.forEach((l, i) => {
        if (l.x < x0 || l.x > x1 || l.y < y0 || l.y > y1 || depthAt(s.sea, l) > 0) return;
        const on = Math.sin(t * 1.7 + i * 2.1) > -0.55 && Math.sin(t * 23 + i * 7) > -0.93 && volt > 0.6;
        if (on) leaks.push({ x: l.x, y: l.y, r: 54, k: 0.3 });
      });
      leaks.push({ x: BOAT.x + 90, y: -20, r: 190, k: 0.75 });
      // 움직이는 승강기는 층 표시등에 불이 들어온다
      const dials =
        liftSeen && s.power.left <= 0 && (l.moving || l.wait > 0)
          ? Array.from({ length: DECKS - 1 }, (_, d) => ({ x: LEVER, y: (d + 1) * H - 96 })).filter((q) => q.y > y0 && q.y < y1)
          : [];
      for (const q of dials) leaks.push({ ...q, r: 34, k: 0.75 });
      const jelly = s.things.filter((h) => h.kind === "jelly" && h.stun <= 0 && h.x > x0 && h.x < x1 && h.y > y0 && h.y < y1);
      for (const h of jelly) leaks.push({ x: h.x + Math.sin(th) * BELL_Y, y: h.y + BELL_Y + h.len * 0.3, r: 58 + h.len * 0.3, k: 0.6 });
      // 가장자리는 어둠과 한 판에 칠한다. 어둠 위에 그리는 불빛은 가장자리에 덮인 만큼 옅게
      const edge = edgeOf(squeeze, title),
        rim = (x: number, y: number): number => {
          const q = m.transformPoint({ x, y });
          return under(edge, (q.x / W) * 2 - 1, (q.y / HH) * 2 - 1);
        };
      drawDark(ctx, m, see, glows, leaks, Math.max(0.2, (title ? 0.6 : 0.99) - flash * 0.62) * cam.night, up ? { x: -600, y: -700, w: 4200, h: 700 } : null, edge);
      ctx.setTransform(m);
      // 어둠 위: 비상등 · 물낯의 어렴풋한 빛 · 듣는 나팔의 붉은 목
      ctx.globalCompositeOperation = "lighter";
      s.ship.lamps.forEach((l, i) => {
        if (l.x < x0 || l.x > x1 || l.y < y0 || l.y > y1 || depthAt(s.sea, l) > 0) return;
        if (volt > 0.6 && Math.sin(t * 1.7 + i * 2.1) > -0.55 && Math.sin(t * 23 + i * 7) > -0.93) drawGlowImage(ctx, red, l.x, l.y, 34, 0.42 * rim(l.x, l.y));
      });
      if (x1 > BOAT.x && y0 < 60) drawGlowImage(ctx, amber, BOAT.x + BOAT.w - 8, -30, 90, 0.4 * rim(BOAT.x + BOAT.w - 8, -30));
      const blue = glowImage([
        [0, "rgba(120,220,225,1)"],
        [0.4, "rgba(90,170,200,0.35)"],
        [1, "rgba(70,140,190,0)"],
      ]);
      for (const h of jelly) drawGlowImage(ctx, blue, h.x + Math.sin(th) * BELL_Y, h.y + BELL_Y, 62, 0.4 * rim(h.x, h.y + BELL_Y));
      for (const q of dials) drawGlowImage(ctx, amber, q.x, q.y, 24, 0.5 * rim(q.x, q.y));
      // 등 뒤 어둠에서 안내원 눈이 먼저 보인다
      for (const h of s.things)
        if (h.kind === "usher") {
          const q = usherEyes(h);
          if (q)
            drawGlowImage(
              ctx,
              glowImage([
                [0, "rgba(255,255,255,1)"],
                [0.25, "rgba(210,215,235,0.35)"],
                [1, "rgba(150,160,200,0)"],
              ]),
              q.x,
              q.y,
              11,
              0.55 * rim(q.x, q.y),
            );
        }
      // 물속에서 장어 눈이 먼저 보인다
      for (const h of s.things)
        if (h.kind === "eel" && h.mode !== "lurk" && trail.length && depthAt(s.sea, trail[0]) > 8 && Math.abs(h.x - cam.x) < vw)
          drawGlowImage(
            ctx,
            glowImage([
              [0, "rgba(225,240,170,1)"],
              [0.3, "rgba(190,220,120,0.4)"],
              [1, "rgba(150,190,90,0)"],
            ]),
            trail[0].x + h.face * 8,
            trail[0].y - 5,
            15,
            0.8 * rim(trail[0].x, trail[0].y),
          );
      if (flash > 0) {
        ctx.fillStyle = `rgba(120,160,220,${flash * 0.16})`;
        ctx.fillRect(x0 - 200, y0 - 200, x1 - x0 + 400, y1 - y0 + 400);
      }
      ctx.globalCompositeOperation = "source-over";
      drawWaterline(ctx, s, seen, t);
      // 콧노래: 곁에 있을 때만 나팔에서 흐린 음표가 샌다. 멈추면 툭 떨어진다
      if (!title && humming(f) && foeD < 520 && (noteT -= dt) < 0) {
        noteT = 0.9;
        if (notes.length < 6) notes.push({ x: f.x + f.face * 40, y: f.y - 122, t: 0, k: 0.4, dead: false });
      }
      notes = notes.filter((n) => (n.t += dt * (n.dead ? 1.9 : 0.55)) < 1);
      for (const n of notes) {
        if (n.dead) n.y += dt * 90;
        else {
          n.y -= dt * 16;
          n.x += Math.sin(t * 3 + n.y * 0.1) * dt * 16;
        }
        note(n.x, n.y, Math.sin(t * 2 + n.y) * 0.3 - th, n.k * Math.min(1, n.t * 5) * (1 - n.t) * 0.95, n.dead ? "#7d8590" : "#d3a859");
      }
      if (!title) {
        drawArrows(ctx, s, me, t);
        drawTags(ctx, s, me, t, th);
      }
      for (const p of s.players) if (p.doll && p.sew > 0.02) drawRing(ctx, p.x, p.y - 62, p.sew, "#e59a4a");
      words = words.filter((w) => (w.t += dt) < 1.3);
      ctx.textAlign = "center";
      ctx.font = "19px Jua, sans-serif";
      for (const w of words) {
        ctx.globalAlpha = Math.min(1, (1.3 - w.t) * 3);
        ctx.save();
        ctx.translate(w.x, w.y - w.t * 24);
        ctx.rotate(-th);
        ctx.fillStyle = w.f;
        ctx.fillText(w.s, 0, 0);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (me.breath < BREATH - 0.2 && !me.out) drawRing(ctx, me.x, me.y - 76, me.breath / BREATH, me.breath < BREATH * 0.35 ? "#e8735a" : "#9fd3dc");
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (omen > 0) drawOmen(ctx, W / 2, Math.min(HH * 0.2, 96 * dpr), dpr, s, t, omen);
      if (!title && !s.over)
        for (const p of s.players) if (p.doll && p !== me) drawDollSign(ctx, m.transformPoint({ x: p.x, y: p.y - 24 }), W, HH, dpr, t, p.by < 0);
      if (maw > 0) {
        maw += dt / 1.7;
        scare(ctx, W, HH, Math.min(1, maw), t);
        if (maw >= 1) maw = 0;
      }
      if (black > 0) {
        ctx.fillStyle = `rgba(2,2,5,${Math.min(1, black * 1.6)})`;
        ctx.fillRect(0, 0, W, HH);
      }
    },
  };
}
