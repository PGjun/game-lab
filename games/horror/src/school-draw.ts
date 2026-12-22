import { BLOB_R, type View } from "@party/art";
import { screenDpr } from "@party/fish/camera";
import { createTrail, type Trail } from "@party/fish/follow";
import { drawKid, type KidLook } from "@party/fish/kid";
import { drawTorch } from "./solo-art";
import { kidOf } from "./looks";
import { drawDark, drawTint, type Lamp, sightShape } from "./light";
import { drawClocks, drawDoor, drawHead, drawLoose, drawModel, drawOpenDoor, drawRummaged, drawSchool, drawScore, drawTag, EXITS, LOOSE_BLOCKS, MOONS, type Names } from "./school-art";
import type { SchoolGame } from "./school-game";
import { chairOf, DESKS, dist, type P, SPOTS } from "./school-map";
import { deskOf, doorOpen, loose, type Pose, present, tagsOf } from "./school-run";
import { LINE } from "./school-story";
import { drawCaughtFace, drawGlint, drawKidGhost, drawTeacher } from "./school-teacherart";

/** "출석" 한 판의 화면: 내 눈(나간 뒤에는 남은 친구의 눈)으로 본 학교 */
/** 짧은 쪽에 보이는 길이 · 보는 쪽으로 화면을 미리 비켜 두는 거리 */
const VIEW_SHORT = 430;
const AHEAD = { x: 76, y: 48 };
/** 걸은 거리당 걸음 위상 */
const STEP = 0.18;
/** 이만큼 넘게 떨어진 자리는 미끄러지지 않고 바로 옮긴다 */
const JUMP = 90;
/** 이보다 먼 친구 불빛은 셈하지 않는다 · 찾아볼 곳이 반짝이는 거리 */
const BEAM_FAR = 760;
const GLINT_NEAR = 150;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const waver = (t: number) => 0.5 + 0.25 * Math.sin(t * 2.3) + 0.25 * Math.sin(t * 3.7 + 1.3);
const turnTo = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

type Body = { trail: Trail; x: number; y: number; ang: number; step: number; stride: number; crouch: number; shape: P[]; at: P; walls: readonly P[] | null };
type Eye = P & { ang: number; lamp: boolean; seated: boolean; who: number };

export function createSchoolView(canvas: HTMLCanvasElement, game: SchoolGame, reduced: boolean, names: Names) {
  const ctx = canvas.getContext("2d")!;
  const { me, house, seat } = game;
  const cam = { x: me.x, y: me.y, who: -2 };
  const bodies = new Map<number, Body>();
  const trail = createTrail(game.teacher, JUMP);
  const tp = { x: game.teacher.x, y: game.teacher.y };
  const order = (w: number) => game.s.seats.indexOf(w);
  let caughtT = -1, full = false, outT = -1;
  /** 선생님 자세는 안 보이는 동안에만 바뀐다 */
  let pose = 0, twist = 0, dir: P = { x: 0, y: 1 }, poseT = 0;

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
      const low = p.busy?.startsWith("search") ? 0.55 : deskOf(game.s, w) >= 0 ? 1 : 0;
      b.crouch += (low - b.crouch) * (1 - Math.exp(-dt * 12));
    }
    const { teacher: g } = game;
    trail.hear(g.x, g.y);
    const at = game.lead === seat ? g : trail.pos();
    // 내 불이 닿은 순간 바로 멈춰 보인다 (앞장 기기에서 소식이 오기 전에)
    const hold = game.onHer && game.s.bell < 0 && dist(tp, at) < 60;
    if (!hold) {
      const k = dist(tp, at) > JUMP || game.lead === seat ? 1 : 1 - Math.exp(-dt * 14);
      tp.x += (at.x - tp.x) * k; tp.y += (at.y - tp.y) * k;
    }
    const lit = g.lit || game.onHer;
    if ((lit && game.s.bell < 0) || (poseT -= dt) > 0) return;
    poseT = lit ? 0.5 : 0.16;
    const prey = g.target === seat ? me : bodies.get(g.target);
    const l = prey ? dist(prey, tp) || 1 : 1;
    dir = prey && g.mode !== "still" ? { x: (prey.x - tp.x) / l, y: (prey.y - tp.y) / l } : g.face;
    pose = g.mode === "still" || !prey ? 0 : g.mode !== "walk" ? 1 : l < 74 ? 3 : l < 160 ? 2 : l < 300 ? 1 : 0;
    twist = (twist + 1) % 97;
  }
  function eyeNow(): Eye | null {
    if (game.isOut) {
      const w = [...loose(game.s), ...present(game.s).filter((q) => deskOf(game.s, q) >= 0)].find((q) => bodies.has(q));
      if (w === undefined) return null;
      const b = bodies.get(w)!;
      return { x: b.x, y: b.y, ang: b.ang, lamp: game.friends.get(w)!.lamp, seated: deskOf(game.s, w) >= 0, who: w };
    }
    return { x: me.x, y: me.y, ang: me.ang, lamp: game.lamp, seated: game.seated >= 0, who: seat };
  }
  function look(dt: number, e: Eye): View {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    const scale = Math.min(1.9, Math.min(cw, ch) / VIEW_SHORT);
    const x = e.x + (e.seated ? 0 : Math.cos(e.ang) * AHEAD.x), y = e.y + (e.seated ? 0 : Math.sin(e.ang) * AHEAD.y) - 20;
    const k = cam.who === e.who ? 1 - Math.exp(-dt * 3.4) : 1;
    cam.who = e.who;
    cam.x += (x - cam.x) * k;
    cam.y += (y - cam.y) * k;
    return { scale, ox: cw / 2 - cam.x * scale, oy: ch * 0.45 - cam.y * scale };
  }
  function kid(w: number, b: { x: number; y: number; ang: number; step: number; stride: number; crouch: number }, lamp: boolean, back: boolean, t: number, fear: number): void {
    const own = kidOf(order(w));
    const pos = { x: b.x + (reduced ? 0 : Math.sin(t * 46 + w) * 0.7 * fear), y: b.y - BLOB_R };
    const d = { x: Math.cos(b.ang), y: Math.sin(b.ang) };
    const seated = deskOf(game.s, w) >= 0;
    const l: KidLook = { ...own, look: { x: d.x * 0.9, y: d.y * 0.9 }, step: back ? -b.step : b.step, stride: b.stride, crouch: b.crouch, eye: fear > 0.6 || seated ? 13 : own.eye };
    if (!seated) {
      const headed = game.s.head === w, tags = tagsOf(game.s, w);
      l.heldItem = { oneHand: !headed, left: d.x < -0.15, spread: 12, handY: pos.y + 1, draw: (_b, x, y) => { drawTorch(ctx, x, y, b.ang, lamp); if (headed) drawHead(ctx, pos.x, pos.y + 1); } };
      drawKid(ctx, pos, own.color, t, l);
      for (let i = 0; i < Math.min(3, tags); i++) drawTag(ctx, pos.x + (d.x < -0.15 ? 9 : -9), pos.y + 6 + i * 3, 0.2 - i * 0.2);
    } else drawKid(ctx, pos, own.color, t, l);
  }
  function shapeOf(b: Body): P[] {
    const walls = house.corners();
    if (b.walls !== walls || dist(b.at, b) > 3) { b.walls = walls; b.at = { x: b.x, y: b.y }; b.shape = sightShape(house, { x: b.x, y: b.y - 4 }); }
    return b.shape;
  }
  /** 아직 안 뒤진 곳 · 떨어진 것이 가까우면 이따금 반짝인다 */
  function sparkle(t: number, e: Eye): void {
    const { s } = game;
    if (s.bell >= 0) return;
    const todo = SPOTS.filter((q) => q.kind === "search" ? s.places.includes(q.id) && !s.done.includes(q.id) : (q.kind === "piano" || q.kind === "clock" || q.kind === "model" || q.kind === "score" || q.kind === "stopped") && !s.done.includes(q.id));
    for (const q of [...todo.map((o) => ({ x: o.x, y: o.y - 40 })), ...s.drops]) {
      if (dist(q, e) > GLINT_NEAR + 40) continue;
      const k = Math.max(0, Math.sin(t * 2.1 + q.x)) ** 14;
      if (k < 0.05) continue;
      ctx.globalAlpha = k;
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(q.x - 5, q.y); ctx.lineTo(q.x + 5, q.y); ctx.moveTo(q.x, q.y - 5); ctx.lineTo(q.x, q.y + 5); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function draw(t: number, dt: number): void {
    const want = screenDpr();
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (canvas.width !== Math.round(cw * want) || canvas.height !== Math.round(ch * want)) { canvas.width = Math.round(cw * want); canvas.height = Math.round(ch * want); }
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

    const { s, story, teacher: g } = game;
    const view = look(dt, e);
    const k = dpr * view.scale;
    ctx.setTransform(k, 0, 0, k, dpr * view.ox, dpr * view.oy);
    const x0 = -view.ox / view.scale - 80, x1 = x0 + cw / view.scale + 160, y0 = -view.oy / view.scale - 110, y1 = y0 + ch / view.scale + 220;
    const seen = (p: P) => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1;
    const bell = s.bell >= 0;
    drawSchool(ctx, house.doors, Math.min(2, Math.ceil(k * 4) / 4), names);
    drawScore(ctx, s.score);
    drawClocks(ctx, s.time, s.done.includes("clock"));
    drawModel(ctx, story.pose, s.done.includes("model"));
    for (const id of s.done) if (id.startsWith("search")) drawRummaged(ctx, id);
    if (doorOpen(s, game.clock)) drawOpenDoor(ctx);
    for (const d of house.doors) drawDoor(ctx, d);

    const here = game.shown;
    const fearAt = (p: P) => (here ? clamp(1 - dist(p, tp) / 300, 0, 1) : 0);
    const things: [number, () => void][] = [];
    for (const b of LOOSE_BLOCKS) if (seen({ x: b.x + b.w / 2, y: b.y + b.h / 2 })) things.push([b.k === "desk" ? b.y + 20 : b.y + b.h, () => drawLoose(ctx, b)]);
    s.kids.forEach((i, n) => {
      const tag = { x: DESKS[i].x + 18, y: DESKS[i].y + 4 };
      if (seen(tag)) things.push([DESKS[i].y + 20.1, () => drawTag(ctx, tag.x, tag.y)]);
      // 종이 치면 책상은 비고, 아이들은 복도에 서 있다
      const p = bell ? LINE[n % LINE.length] : { x: chairOf(i).x, y: chairOf(i).y };
      if (seen(p)) things.push([p.y, () => drawKidGhost(ctx, p, i, story.turn[i], bell)]);
    });
    for (const d of s.drops) if (seen(d)) things.push([d.y - 4, () => { if (d.head) drawHead(ctx, d.x, d.y - 6); for (let i = 0; i < d.tags; i++) drawTag(ctx, d.x + 8 + i * 5, d.y - 2 + (i % 2) * 5, i * 0.7 - 0.3); }]);
    if (!game.isOut) things.push([me.y, () => kid(seat, me, game.lamp, me.look, t, here && g.target === seat ? clamp(1.2 - dist(me, tp) / 260, 0, 1) : 0)]);
    for (const w of present(s)) {
      const b = bodies.get(w), p = game.friends.get(w);
      if (b && p && !s.out.includes(w) && seen(b)) things.push([b.y, () => kid(w, b, p.lamp, p.look, t, fearAt(b))]);
    }
    if (here && seen(tp)) things.push([tp.y, () => drawTeacher(ctx, tp, { pose, dir, twist })]);
    things.sort((a, b) => a[0] - b[0]).forEach(([, paint]) => paint());
    sparkle(t, e);
    light(t, view, e);
  }

  function light(t: number, view: View, e: Eye): void {
    const { s, teacher: g } = game;
    const bell = s.bell >= 0;
    const lamps: Lamp[] = MOONS.map((m) => m);
    // 비상등: 평소에는 희미한 초록, 종이 치면 붉게 깜빡인다
    const v = bell ? 0.42 * (0.5 + 0.5 * Math.sin(t * 4.4)) + 0.08 : 0.16;
    for (const p of EXITS) { lamps.push({ ...p, r: bell ? 260 : 110, k: v }); drawTint(ctx, { ...p, r: bell ? 240 : 100, k: 0 }, bell ? "150,24,20" : "30,110,70", bell ? v * 1.3 : 0.3); }
    if (doorOpen(s, game.clock)) { lamps.push({ x: 1168, y: 90, r: 230, k: 0.8 }); drawTint(ctx, { x: 1168, y: 84, r: 170, k: 0 }, "120,140,160", 0.4); }
    const eye: P = { x: e.x, y: e.y - 4 };
    const shape = sightShape(house, eye);
    const here = game.shown;
    const gap = here ? dist(e, tp) : 1e9;
    if (here && gap < 110) lamps.push({ x: tp.x, y: tp.y - 50, r: 74, k: 0.18 });
    const beams = [];
    for (const w of loose(s)) {
      const b = bodies.get(w), p: Pose | undefined = game.friends.get(w);
      if (!b || !p || w === e.who || !p.lamp || dist(b, e) > BEAM_FAR) continue;
      beams.push({ shape: shapeOf(b), at: { x: b.x + (Math.cos(b.ang) < -0.15 ? -12 : 12), y: b.y - 14 }, angle: b.ang, power: 0.8 });
      lamps.push({ x: b.x, y: b.y - 14, r: 46, k: 0.4 });
    }
    // 오래 비출수록 불빛이 떨린다
    const weak = e.who === seat && game.onHer ? clamp((0.62 - me.charge) / 0.62, 0, 1) : 0;
    const flick = weak && Math.sin(t * 37) + Math.sin(t * 23.3) > 1.5 - weak * 1.7 ? 0.35 : 1;
    const left = Math.cos(e.ang) < -0.15 ? -1 : 1;
    drawDark(ctx, view, shape, {
      eye, at: { x: e.x + left * 12, y: e.y - 14 }, angle: e.ang, power: e.lamp ? (1 - weak * 0.3) * flick : 0,
      near: e.lamp ? 0.62 : 0.44, base: e.seated ? 0.16 : 0.07, lamps, beams,
    });
    // 어둠 속에서도 안경알은 빛난다
    if (here && gap < 460 && !(e.lamp && game.onHer) && g.mode !== "still" && house.sees(eye, tp)) drawGlint(ctx, tp, { pose, dir, twist }, 0.8);
  }

  /** 잡힌 순간: 처음은 얼굴이 다가오고, 다음부터는 캄캄해지기만 한다. 다 가렸으면 true */
  function veilCaught(w: number, h: number, dpr: number): boolean {
    if (caughtT > (full ? 2.5 : 1.6)) { caughtT = -1; return false; }
    if (!full) return true;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const u = clamp(caughtT / (reduced ? 0.6 : 0.14), 0, 1), hold = clamp((caughtT - 1.4) / 0.6, 0, 1), shake = reduced ? 0 : 6;
    drawCaughtFace(ctx, w, h, 1 - (1 - u) ** 3, { x: Math.sin(caughtT * 31) * shake, y: Math.sin(caughtT * 37 + 1) * shake });
    if (hold) { ctx.fillStyle = `rgba(0,0,0,${hold})`; ctx.fillRect(0, 0, w, h); }
    return true;
  }
  /** 문밖의 새벽빛이 번졌다가 어두워지고, 남은 친구가 보인다 */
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
    clear: () => caughtT < 0 && (outT < 0 || outT > 3.4),
  };
}
