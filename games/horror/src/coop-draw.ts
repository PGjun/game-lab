import { BLOB_R, type View } from "@party/art";
import { screenDpr } from "@party/fish/camera";
import { createTrail, type Trail } from "@party/fish/follow";
import { drawKid, type KidLook } from "@party/fish/kid";
import { BULBS, drawDoor, drawHouse, drawHung, drawLoose, drawLump, drawRummaged, drawSafe, drawTorch, drawTv, LOOSE_BLOCKS, MOONS } from "./solo-art";
import { drawBreaker, drawOpenDoor, drawPlan, drawPlanks } from "./coop-art";
import { kidOf } from "./looks";
import type { Coop } from "./coop-game";
import { cellOf, loose, type Pose, present } from "./coop-run";
import { drawCaught, drawDoll, drawEyes, drawGhost } from "./ghostart";
import { dist, type P, SPOTS } from "./house";
import { drawDark, drawTint, type Lamp, sightShape } from "./light";
import { DRAWN } from "./puzzle";
import { TV } from "./solo-story";

/** 같이 하는 한 판의 화면: 내 눈(또는 갇힌 동안 귀신의 눈, 나간 뒤 남은 친구의 눈)으로 본 집 */
/** 짧은 쪽에 보이는 집 길이 · 보는 쪽으로 화면을 미리 비켜 두는 거리 */
const VIEW_SHORT = 430;
const AHEAD = { x: 76, y: 48 };
/** 걸은 거리당 걸음 위상 */
const STEP = 0.18;
/** 이만큼 넘게 떨어진 자리는 미끄러지지 않고 바로 옮긴다 */
const JUMP = 90;
/** 이보다 먼 친구 불빛은 셈하지 않는다 */
const BEAM_FAR = 760;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** 천천히 흔들리는 값 (0~1) */
const waver = (t: number) => 0.5 + 0.25 * Math.sin(t * 2.3) + 0.25 * Math.sin(t * 3.7 + 1.3);
const turnTo = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** 남이 화면에 보이는 모습 */
type Body = { trail: Trail; x: number; y: number; ang: number; step: number; stride: number; crouch: number; shape: P[]; at: P; walls: readonly P[] | null };
type Eye = { x: number; y: number; ang: number; light: boolean; watching: boolean; who: number; ghost: boolean };

export function createCoopView(canvas: HTMLCanvasElement, game: Coop, reduced: boolean) {
  const ctx = canvas.getContext("2d")!;
  const { me, house, seat } = game;
  const cam = { x: me.x, y: me.y, who: "" };
  const bodies = new Map<number, Body>();
  const ghostTrail = createTrail(game.ghost, JUMP);
  const gp = { x: game.ghost.x, y: game.ghost.y };
  const order = (w: number) => game.s.seats.indexOf(w);
  /** 잡힌 뒤 · 나간 뒤 지난 초 */
  let caughtT = -1, full = false, outT = -1;

  function follow(dt: number): void {
    for (const [w, p] of game.friends) {
      let b = bodies.get(w);
      if (!b) bodies.set(w, (b = { trail: createTrail(p, JUMP), x: p.x, y: p.y, ang: p.ang, step: 0, stride: 0, crouch: 0, shape: [], at: { x: -1e6, y: 0 }, walls: null }));
      b.trail.hear(p.x, p.y);
      const q = b.trail.pos();
      const d = dist(b, q);
      b.x = q.x; b.y = q.y;
      if (d < JUMP) b.step += d * STEP;
      b.stride += ((d > 0.2 ? 1 : 0) - b.stride) * (1 - Math.exp(-dt * 10));
      b.ang = turnTo(b.ang, p.ang, 1 - Math.exp(-dt * 14));
      b.crouch += ((p.busy?.kind === "search" ? 0.55 : 0) - b.crouch) * (1 - Math.exp(-dt * 12));
    }
    if (game.lead === seat) { gp.x = game.ghost.x; gp.y = game.ghost.y; ghostTrail.hear(gp.x, gp.y); return; }
    ghostTrail.hear(game.ghost.x, game.ghost.y);
    Object.assign(gp, ghostTrail.pos());
  }
  /** 누구 눈으로 보나 */
  function eyeNow(): Eye | null {
    if (game.isOut) {
      const w = [...loose(game.s), ...present(game.s).filter((q) => cellOf(game.s, q))].find((q) => bodies.has(q));
      if (w === undefined) return null;
      const b = bodies.get(w)!, p = game.friends.get(w)!;
      return { x: b.x, y: b.y, ang: b.ang, light: p.light, watching: !!p.hidden, who: w, ghost: false };
    }
    if (game.caged && me.eyes) return game.ghost.mode === "away" ? null : { x: gp.x, y: gp.y, ang: Math.atan2(game.ghost.face.y, game.ghost.face.x), light: false, watching: false, who: -1, ghost: true };
    return { x: me.x, y: me.y, ang: me.ang, light: me.light, watching: !!me.hidden, who: seat, ghost: false };
  }
  function look(dt: number, e: Eye): View {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    const scale = Math.min(1.9, Math.min(cw, ch) / VIEW_SHORT);
    const x = e.x + Math.cos(e.ang) * AHEAD.x, y = e.y + Math.sin(e.ang) * AHEAD.y - 20;
    const who = `${e.who}${e.ghost}`;
    const k = cam.who === who ? 1 - Math.exp(-dt * 3.2) : 1;
    cam.who = who;
    cam.x += (x - cam.x) * k;
    cam.y += (y - cam.y) * k;
    return { scale, ox: cw / 2 - cam.x * scale, oy: ch * 0.45 - cam.y * scale };
  }

  function kid(w: number, b: { x: number; y: number; ang: number; step: number; stride: number; crouch: number }, light: boolean, t: number, fear: number, alone = false): void {
    const look = kidOf(order(w));
    const pos = { x: b.x + (reduced ? 0 : Math.sin(t * 46 + w) * 0.7 * fear), y: b.y - BLOB_R };
    const dir = { x: Math.cos(b.ang), y: Math.sin(b.ang) };
    const l: KidLook = {
      ...look, look: { x: dir.x * 0.9, y: dir.y * 0.9 }, step: b.step, stride: b.stride, crouch: b.crouch,
      // 겁먹으면 눈동자가 작아진다. 거기 있을 리 없는 친구(alone)는 처음부터 그렇다
      eye: fear > 0.6 || alone ? 13 : look.eye,
    };
    if (!alone) l.heldItem = { oneHand: true, left: dir.x < -0.15, spread: 12, handY: pos.y + 1, draw: (_b, x, y) => drawTorch(ctx, x, y, b.ang, light) };
    drawKid(ctx, pos, look.color, t, l);
  }
  /** 친구 불빛이 닿는 곳 (움직였거나 문이 바뀌었을 때만 다시 잰다) */
  function shapeOf(b: Body): P[] {
    const walls = house.corners();
    if (b.walls !== walls || dist(b.at, b) > 3) { b.walls = walls; b.at = { x: b.x, y: b.y }; b.shape = sightShape(house, { x: b.x, y: b.y - 4 }); }
    return b.shape;
  }

  function draw(t: number, dt: number): void {
    const dpr0 = screenDpr();
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (canvas.width !== Math.round(cw * dpr0) || canvas.height !== Math.round(ch * dpr0)) { canvas.width = Math.round(cw * dpr0); canvas.height = Math.round(ch * dpr0); }
    follow(dt);
    if (caughtT >= 0) caughtT += dt;
    if (outT >= 0 || game.isOut) outT = Math.max(0, outT) + dt;
    const dpr = canvas.width / cw;
    const e = eyeNow();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (caughtT >= 0 && veilCaught(cw, ch, dpr)) return;
    if (outT >= 0 && veilOut(cw, ch, dpr)) return;
    if (!e) return;

    const { s, story, ghost: gh } = game;
    const view = look(dt, e);
    const k = dpr * view.scale;
    ctx.setTransform(k, 0, 0, k, dpr * view.ox, dpr * view.oy);
    drawHouse(ctx, house.doors, Math.min(2, Math.ceil(k * 4) / 4));
    for (const at of DRAWN) drawHung(ctx, at, s.drawings[at], s.tv);
    drawPlan(ctx, s.candles);
    drawSafe(ctx, s.slots, game.power, s.key >= 0);
    drawBreaker(ctx, s.fuses, s.handle, game.power);
    for (const id of s.opened) drawRummaged(ctx, id);
    for (const [, id] of s.cells) drawPlanks(ctx, SPOTS.find((q) => q.id === id)!);
    if (story.lump) drawLump(ctx);
    if (story.tv) drawTv(ctx, t);
    if (s.door >= 0) drawOpenDoor(ctx);
    for (const d of house.doors) drawDoor(ctx, d);

    // 뒤에 있는 것부터
    const here = gh.mode !== "away";
    const chase = gh.mode === "chase";
    const prey = gh.target === seat ? { x: me.x, y: me.y } : bodies.get(gh.target);
    const to = prey ? { x: prey.x - gp.x, y: prey.y - gp.y } : gh.face;
    const l = Math.hypot(to.x, to.y) || 1;
    const fearAt = (p: P) => (here ? clamp(1 - dist(p, gp) / 330, 0, 1) : 0);
    const things: [number, () => void][] = LOOSE_BLOCKS.map((b) => [b.y + b.h, () => drawLoose(ctx, b)]);
    if (!me.hidden && !game.isOut) things.push([me.y, () => kid(seat, me, me.light, t, chase && gh.target === seat ? 1 : clamp(1 - game.far / 420, 0, 1))]);
    for (const w of loose(s)) {
      const b = bodies.get(w), p = game.friends.get(w);
      if (b && p && !p.hidden) things.push([b.y, () => kid(w, b, p.light, t, fearAt(b))]);
    }
    if (here && !e.ghost) things.push([gp.y, () => drawGhost(ctx, gp, t, { chase, dir: chase ? { x: to.x / l, y: to.y / l } : gh.face, moving: gh.moving, notice: gh.sus })]);
    const { doll, shade } = story;
    if (!e.ghost) things.push([doll.y + (doll.room === "child" ? 70 : 0), () => drawDoll(ctx, doll, kidOf(order(seat)), doll.sit)]);
    if (shade && !e.ghost) {
      const fade = clamp((shade.len - shade.t) / 0.6, 0, 1) * clamp(shade.t / 0.15, 0, 1);
      // 물러나며 어둠에 묻힌다
      const at = { x: shade.x + Math.sign(shade.x - e.x) * (1 - fade) * 14, y: shade.y };
      things.push([shade.y, () => {
        ctx.globalAlpha = fade;
        if (shade.who < 0) drawGhost(ctx, at, 0.4, { chase: false, dir: { x: 0, y: 1 }, moving: false, notice: 1 });
        else kid(shade.who, { ...at, ang: at.x > e.x ? Math.PI : 0, step: 0, stride: 0, crouch: 0 }, false, 0, 0, true);
        ctx.globalAlpha = 1;
      }]);
    }
    things.sort((a, b) => a[0] - b[0]).forEach(([, paint]) => paint());

    light(t, dpr, view, e);
  }

  function light(t: number, dpr: number, view: View, e: Eye): void {
    const { s, story, ghost: gh } = game;
    const lamps: Lamp[] = MOONS.map((m) => m);
    BULBS.forEach((b, i) => {
      const v = story.bulbs[i] * (0.86 + 0.14 * waver(t + i * 5));
      if (v < 0.01) return;
      lamps.push({ ...b, r: 190, k: v });
      drawTint(ctx, { ...b, r: 150, k: 0 }, "150,112,60", v * 0.24);
    });
    if (story.tv) {
      const v = 0.55 + 0.12 * waver(t * 1.4);
      lamps.push({ x: TV.x, y: TV.y + 40, r: 170, k: v });
      drawTint(ctx, { x: TV.x, y: TV.y + 34, r: 140, k: 0 }, "80,120,160", v * 0.34);
    }
    if (s.door >= 0) {
      lamps.push({ x: 416, y: 84, r: 210, k: 0.8 });
      drawTint(ctx, { x: 416, y: 80, r: 150, k: 0 }, "120,140,160", 0.4);
    }
    const eye: P = { x: e.x, y: e.y - 4 };
    const shape = sightShape(house, eye);
    const here = gh.mode !== "away";
    const gap = here ? dist(e, gp) : 1e9;
    if (here && !e.ghost && (e.watching || gap < 120)) lamps.push({ x: gp.x, y: gp.y - 34, r: 74, k: e.watching ? 0.42 : 0.16 });
    const near = here ? clamp(1 - (e.who === seat ? game.far : gap) / 420, 0, 1) : 0;
    const lit = e.light && !e.watching;
    const beams = [];
    for (const w of loose(s)) {
      const b = bodies.get(w), p: Pose | undefined = game.friends.get(w);
      if (!b || !p || w === e.who || !p.light || p.hidden || dist(b, e) > BEAM_FAR) continue;
      beams.push({ shape: shapeOf(b), at: { x: b.x + (Math.cos(b.ang) < -0.15 ? -12 : 12), y: b.y - 14 }, angle: b.ang, power: 0.8 });
      lamps.push({ x: b.x, y: b.y - 14, r: 46, k: 0.4 });
    }
    // 귀신의 눈으로 볼 때는 내 손전등도 남의 것으로 보인다
    const left = Math.cos(e.ang) < -0.15 ? -1 : 1;
    if (e.ghost) drawTint(ctx, { x: e.x, y: e.y, r: 420, k: 0 }, "110,20,24", 0.5);
    drawDark(ctx, view, shape, {
      eye, at: { x: e.x + (e.ghost ? 0 : left * 12), y: e.y - 14 }, angle: e.ang, power: e.ghost ? 0.62 : lit ? 1 - near * 0.42 * waver(t * 1.3) : 0,
      near: e.ghost ? 0.5 : e.watching ? 0.2 : lit ? 0.62 : 0.46, base: e.ghost ? 0.16 : e.watching ? 0.14 : 0.07, lamps, beams,
    });
    // 어둠 속에서 나를 보고 있으면 눈만 보인다
    if (here && !e.ghost && !e.watching && gap < 430 && (gh.face.x * (e.x - gp.x) + gh.face.y * (e.y - gp.y)) / (gap || 1) > 0.35 && house.sees(eye, gp)) drawEyes(ctx, gp, gh.mode === "chase" ? 0.9 : 0.5);
    if (!e.watching) return;
    // 틈으로 내다본다. 갇혔으면 판자 사이라 더 좁다
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const caged = !!cellOf(s, e.who);
    const cy = (e.y - 20) * view.scale + view.oy, open = (caged ? 62 : 120) * view.scale;
    ctx.fillStyle = caged ? "rgba(0,0,0,0.96)" : "rgba(0,0,0,0.88)";
    ctx.fillRect(0, 0, w, cy - open);
    ctx.fillRect(0, cy + open, w, h);
    if (caged) ctx.fillRect(0, cy - 9 * view.scale, w, 15 * view.scale);
  }

  /** 잡힌 순간: 처음은 얼굴이 다가오고, 다음부터는 캄캄해지기만 한다. 다 가렸으면 true */
  function veilCaught(w: number, h: number, dpr: number): boolean {
    const end = full ? 2.9 : 1.6;
    if (caughtT > end) { caughtT = -1; return false; }
    if (!full) return true;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const u = clamp(caughtT / (reduced ? 1.2 : 0.42), 0, 1);
    const hold = clamp((caughtT - 1.25) / 0.6, 0, 1);
    const shake = reduced ? 0 : 5;
    drawCaught(ctx, w, h, 1 - (1 - u) ** 3, { x: Math.sin(caughtT * 31) * shake, y: Math.sin(caughtT * 37 + 1) * shake });
    if (hold) { ctx.fillStyle = `rgba(0,0,0,${hold})`; ctx.fillRect(0, 0, w, h); }
    return true;
  }
  /** 문밖의 새벽빛이 천천히 번졌다가 어두워지고, 남은 친구가 보인다 */
  function veilOut(w: number, h: number, dpr: number): boolean {
    if (outT > 3.6 && !game.over) return false;
    const v = clamp(outT / 1.4, 0, 1) * (1 - clamp((outT - 1.9) / 1.6, 0, 1));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = `rgb(${Math.round(150 * v)},${Math.round(172 * v)},${Math.round(198 * v)})`;
    ctx.fillRect(0, 0, w, h);
    return true;
  }

  return {
    draw,
    caught(first: boolean): void { caughtT = 0; full = first; },
    /** 가리는 화면이 끝났나 (끝 화면을 띄워도 되나) */
    clear: () => caughtT < 0 && (outT < 0 || outT > 3.4),
  };
}
