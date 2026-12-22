import { BLOB_R, type View } from "@party/art";
import { screenDpr } from "@party/fish/camera";
import { drawKid, type KidLook } from "@party/fish/kid";
import { drawCaught, drawDoll, drawEyes, drawGhost } from "./ghostart";
import type { P } from "./house";
import { drawDark, drawTint, type Lamp, sightShape } from "./light";
import { kidOf } from "./looks";
import {
  BULBS, drawDoor, drawFuseBox, drawHouse, drawHung, drawLoose, drawLump, drawRummaged, drawSafe, drawTorch, drawTorchItem, drawTv, LOOSE_BLOCKS, MOONS,
} from "./solo-art";
import { type Game, HUNG_AT } from "./solo-game";
import { TV } from "./solo-story";

/** 혼자 하는 "술래" 한 판의 화면 */
/** 짧은 쪽에 보이는 집 길이 */
const VIEW_SHORT = 430;
/** 보는 쪽으로 화면을 미리 비켜 두는 거리 (불빛 끝까지 보이게) */
const AHEAD = { x: 76, y: 48 };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** 천천히 흔들리는 값 (0~1): 불빛이 빠르게 번쩍이지 않게 느린 물결만 더한다 */
const waver = (t: number) => 0.5 + 0.25 * Math.sin(t * 2.3) + 0.25 * Math.sin(t * 3.7 + 1.3);

export function createSoloView(canvas: HTMLCanvasElement, game: Game, reduced: boolean) {
  const own = kidOf(0);
  const ctx = canvas.getContext("2d")!;
  const cam = { x: game.me.x, y: game.me.y };
  /** 끝나고 지난 초 */
  let endT = 0;
  function look(dt: number, g: Game): View {
    const dpr = screenDpr();
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    const scale = Math.min(1.9, Math.min(cw, ch) / VIEW_SHORT);
    const k = 1 - Math.exp(-dt * 3.2);
    cam.x += (g.me.x + Math.cos(g.me.ang) * AHEAD.x - cam.x) * k;
    cam.y += (g.me.y + Math.sin(g.me.ang) * AHEAD.y - 20 - cam.y) * k;
    return { scale, ox: cw / 2 - cam.x * scale, oy: ch * 0.45 - cam.y * scale };
  }

  function drawMe(g: Game, t: number, fear: number): void {
    const { me } = g;
    const tremble = reduced ? 0 : Math.sin(t * 46) * 0.7 * fear;
    const pos = { x: me.x + tremble, y: me.y - BLOB_R };
    const dir = { x: Math.cos(me.ang), y: Math.sin(me.ang) };
    const l: KidLook = {
      ...own, look: { x: dir.x * 0.9, y: dir.y * 0.9 }, step: me.step, stride: me.stride, crouch: me.crouch,
      // 겁먹으면 눈동자가 작아진다
      eye: fear > 0.6 ? 13 : own.eye,
    };
    if (g.run.torch) {
      const left = dir.x < -0.15;
      l.heldItem = { oneHand: true, left, spread: 12, handY: pos.y + 1, draw: (_b, x, y) => drawTorch(ctx, x, y, me.ang, me.light) };
    }
    drawKid(ctx, pos, own.color, t, l);
  }

  function draw(t: number, dt: number): void {
    const g = game;
    if (g.over) endT += dt;
    const { me, run, house, story } = g;
    const gh = g.ghost.g;
    const view = look(dt, g);
    const dpr = canvas.width / canvas.clientWidth;
    if (g.over && drawOver(g, dpr)) return;
    const k = dpr * view.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k, 0, 0, k, dpr * view.ox, dpr * view.oy);

    // 집
    drawHouse(ctx, house.doors, Math.min(2, Math.ceil(k * 4) / 4));
    for (const at of HUNG_AT) drawHung(ctx, at, run.drawings[at], story.gone);
    drawSafe(ctx, run.slots, run.power, run.safeOpen);
    drawFuseBox(ctx, run.fuses, run.power);
    for (const id of run.opened) drawRummaged(ctx, id);
    if (story.lump) drawLump(ctx);
    if (story.tv) drawTv(ctx, t);
    if (!run.torch) drawTorchItem(ctx, t);
    for (const d of house.doors) drawDoor(ctx, d);

    // 뒤에 있는 것부터
    const near = clamp(1 - g.far / 420, 0, 1);
    const chase = gh.mode === "chase";
    const ghostShown = story.awake;
    const toMe = { x: me.x - gh.x, y: me.y - gh.y };
    const gap = Math.hypot(toMe.x, toMe.y) || 1;
    const things: [number, () => void][] = LOOSE_BLOCKS.map((b) => [b.y + b.h, () => drawLoose(ctx, b)]);
    if (!me.hidden) things.push([me.y, () => drawMe(g, t, chase ? 1 : near)]);
    if (ghostShown) {
      things.push([gh.y, () => drawGhost(ctx, gh, t, { chase, dir: chase ? { x: toMe.x / gap, y: toMe.y / gap } : gh.dir, moving: gh.speed > 0, notice: gh.sus })]);
    }
    const { doll, shade } = story;
    things.push([doll.y + (doll.room === "child" ? 70 : 0), () => drawDoll(ctx, doll, own, doll.sit)]);
    if (shade) {
      const fade = clamp((shade.len - shade.t) / 0.6, 0, 1) * clamp(shade.t / 0.15, 0, 1);
      // 물러나며 어둠에 묻힌다
      const at = { x: shade.x + Math.sign(shade.x - me.x) * (1 - fade) * 14, y: shade.y };
      things.push([shade.y, () => { ctx.globalAlpha = fade; drawGhost(ctx, at, 0.4, { chase: false, dir: { x: 0, y: 1 }, moving: false, notice: 1 }); ctx.globalAlpha = 1; }]);
    }
    things.sort((a, b) => a[0] - b[0]).forEach(([, paint]) => paint());

    // 빛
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
    const eye: P = { x: me.x, y: me.y - 4 };
    const shape = sightShape(house, eye);
    const watching = !!me.hidden;
    if (ghostShown && (watching || gap < 120)) lamps.push({ x: gh.x, y: gh.y - 34, r: 74, k: watching ? 0.42 : 0.16 });
    const lit = me.light && !watching;
    const power = lit ? 1 - near * 0.42 * waver(t * 1.3) : 0;
    const left = Math.cos(me.ang) < -0.15 ? -1 : 1;
    drawDark(ctx, view, shape, {
      eye, at: { x: me.x + left * 12, y: me.y - 14 }, angle: me.ang, power,
      near: watching ? 0.2 : lit ? 0.62 : 0.46, base: watching ? 0.14 : 0.07, lamps,
    });
    // 어둠 속에서 나를 보고 있으면 눈만 보인다
    if (ghostShown && !watching && gap < 430 && (gh.face.x * toMe.x + gh.face.y * toMe.y) / gap > 0.35 && house.sees(eye, gh)) {
      drawEyes(ctx, gh, chase ? 0.9 : 0.5);
    }
    if (watching) {
      // 틈으로 내다본다
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      ctx.fillStyle = "rgba(0,0,0,0.88)";
      const cy = (me.y - 20) * view.scale + view.oy, open = 120 * view.scale;
      ctx.fillRect(0, 0, w, cy - open);
      ctx.fillRect(0, cy + open, w, h);
    }
  }

  /** 끝난 뒤 화면. 다 가렸으면 true (집은 안 그린다) */
  function drawOver(g: Game, dpr: number): boolean {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (g.over === "caught") {
      const u = clamp(endT / (reduced ? 1.2 : 0.42), 0, 1);
      const hold = clamp((endT - 1.25) / 0.8, 0, 1);
      const shake = reduced || endT > 1.6 ? 0 : 5;
      drawCaught(ctx, w, h, 1 - (1 - u) ** 3, { x: Math.sin(endT * 31) * shake, y: Math.sin(endT * 37 + 1) * shake });
      if (hold) { ctx.fillStyle = `rgba(0,0,0,${hold})`; ctx.fillRect(0, 0, w, h); }
      return true;
    }
    // 문 밖의 새벽빛이 천천히 번졌다가 어두워진다
    const up = clamp(endT / 1.8, 0, 1), down = clamp((endT - 2.4) / 1.8, 0, 1);
    const v = up * (1 - down);
    ctx.fillStyle = `rgb(${Math.round(150 * v)},${Math.round(172 * v)},${Math.round(198 * v)})`;
    ctx.fillRect(0, 0, w, h);
    return true;
  }

  return { draw };
}
