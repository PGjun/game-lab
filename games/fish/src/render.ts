import { Bone, Fish, Heart } from "lucide";
import { applyView, BLOB_R, fillOutside, type Fx } from "@party/art";
import { iconImage } from "@party/ui";
import { dayPart } from "./ambient";
import type { Cam } from "./camera";
import type { Ring } from "./fishing";
import { bugLen, drawBug, drawGlow } from "./bugart";
import { BUGS } from "./bugs";
import { drawEmote } from "./emote";
import { drawFind, findLen } from "./findart";
import { drawFish } from "./fishart";
import { FINDS, type Find } from "./finds";
import { drawBoatBack, drawBoatFront } from "./boat";
import { drawBoatShop } from "./boatshop";
import { drawBriefcase, drawCollector } from "./collectorart";
import { drawStash } from "./stashart";
import type { ShownBoat } from "./boatctl";
import { BOATMAN, shipIndex } from "./boats";
import { costumeWindows, drawCostumeShop, drawHall, drawPetShop, drawSupply, hallWindows, petWindows, supplyWindows } from "./buildings";
import { drawBench, drawCampfire, drawLantern, lanternLight } from "./plaza";
import { drawKid, headOf, kidColors } from "./kid";
import type { Reeling } from "./landing";
import { drawMeMark, drawShop, drawTree } from "./props";
import { drawRing } from "./ring";
import { drawDeco } from "./decoart";
import { drawSeedPacket, drawWatering, type Watering } from "./gardenart";
import type { DecoGhost } from "./decoctl";
import { decoFoot, decoRect, GARDEN_DECO, LANTERN_DECO, type Deco } from "./decos";
import { drawBobber, drawBubble, drawNet, drawRod, drawShadow, heldPose, type Held } from "./sprites";
import { drawGround, drawWaterStructures } from "./terrain";
import { drawBoulder, drawLighthouse, drawWreck, LIGHTHOUSE_LAMP } from "./landmarks";
import { BOULDERS, LIGHTHOUSE, WRECK } from "./island";
import type { Food, ShownPet } from "./petctl";
import { drawPet, petTop } from "./petart";
import { PET_KINDS } from "./pets";
import { DAY_LEN, HOUR, PART_START, type Bug, type Shadow, type Vec } from "./types";
import { BENCHES, BOATSHOP, CAMPFIRE, COLLECTOR, COLLECTOR_BAG, COSTUME, HALL, LANTERNS, PETSHOP, SHOP, STASH, SUPPLY, TREES } from "./world";

/** 하루 빛: 아침(살구) · 낮 · 저녁(주황) · 밤(남색). 각 부분 끝 25% 동안 다음 빛으로 (밤 → 아침도) */
const TINTS: [number, number, number, number][] = [
  [255, 190, 140, 0.1],
  [255, 255, 255, 0],
  [255, 140, 80, 0.2],
  [30, 40, 100, 0.4],
];
const NIGHT = [0, 0, 0.35, 1];

/** 때가 끝나는 시각 · 다음 때 빛으로 넘어가는 동안 (게임 1시간 반: 밤 8시부터 어두워지고 새벽 6시부터 밝아진다) */
const PART_END = [PART_START[1], PART_START[2], PART_START[3], DAY_LEN] as const;
const FADE = HOUR * 1.5;

function light(time: number) {
  const i = dayPart(time);
  const k = Math.max(0, 1 - (PART_END[i] - time) / FADE);
  const j = (i + 1) % 4;
  const m = (n: number) => TINTS[i][n] + (TINTS[j][n] - TINTS[i][n]) * k;
  return { tint: `rgba(${m(0) | 0},${m(1) | 0},${m(2) | 0},${m(3)})`, night: NIGHT[i] + (NIGHT[j] - NIGHT[i]) * k };
}

export type Bubble = { who: number; text: string; t: number };
/** 그릴 캐릭터 하나 (자리 번호, 색, 보이는 위치, 보는 쪽, 머리 장식·머리 모양·얼굴·옷, 걸음, 찌, 든 것, 잠자리채, 감정) */
export type Char = {
  seat: number;
  color: number;
  pos: Vec;
  look: Vec;
  hat: number;
  hair: number;
  eye: number;
  blush: number;
  shape: number;
  outfit: number;
  /** 걸음 위상 · 걷는 정도 (0~1) */
  step: number;
  stride: number;
  bob: Vec | null;
  held: Held | null;
  /** 잠자리채: 휘두른 정도 (0~1), 휘두른 쪽 */
  swing: { k: number; dir: Vec } | null;
  emote: { e: number; age: number; left: number } | null;
  /** 앉아서 줍는 자세 (쪼그려 앉은 정도 · 손 뻗은 정도, 0~1) */
  crouch?: number;
  reach?: number;
};

export type Scene = {
  watering: ReadonlyMap<number, Watering>;
  now: number;
  color: number;
  seedInHand: number | null;
  plotMark: { id: number; slot: number } | null;
  /** 하루 시각, 보이는 물고기·곤충 */
  time: number;
  reducedMotion: boolean;
  fish: Shadow[];
  /** 찌에서 손으로 끌려 오는 물고기 */
  reeling: Reeling[];
  bugs: Bug[];
  /** 떨어진 사과·조개 */
  finds: Find[];
  cam: Cam;
  chars: Char[];
  me: number;
  t: number;
  fx: Fx;
  /** 내 찌가 잠긴 정도, 머리 위 "!" */
  dip: number;
  alert: boolean;
  bubbles: Bubble[];
  /** 상점 앞이면 고양이 인사 */
  greet: string | null;
  /** 배들, 배 가게 앞이면 뱃사공 말 */
  boats: ShownBoat[];
  boatman: string | null;
  collector: string | null;
  ring: { ring: Ring; left: number; flash: { kind: string; t: number } | null } | null;
  /** 파티 요청할 사람 (발밑 고리) */
  pick: number | null;
  /** 펫들, 바닥에 버린 물고기, 쓰다듬을 수 있는 펫 (주인 자리, 이름이 보인다) */
  pets: ShownPet[];
  foods: Food[];
  patPick: number;
  /** 놓인 장식품 · 놓을 칸 미리 보기 · 치울 것 (번호, 없으면 -1) */
  decos: Deco[];
  ghost: DecoGhost | null;
  lift: number;
};

let petIcons: { heart: HTMLImageElement; bone: HTMLImageElement; fish: HTMLImageElement } | null = null;

/** 펫 머리 위 작은 동그라미 (하트 · 배고픔) */
function drawPetMark(ctx: CanvasRenderingContext2D, p: ShownPet, t: number) {
  petIcons ??= {
    heart: iconImage(Heart, "#ff6b8a", "#ff6b8a", 2.4),
    bone: iconImage(Bone, "#d9822e", "none", 2.4),
    fish: iconImage(Fish, "#d9822e", "none", 2.4),
  };
  const img = p.happy ? petIcons.heart : PET_KINDS[p.kind]?.dog ? petIcons.bone : petIcons.fish;
  if (!img.complete) return;
  const y = p.y - petTop(p.kind) - 14 - (p.happy ? Math.sin(t * 6) * 2 : 0);
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = p.happy ? "#ff6b8a" : "#e0a060";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, y, 12, 0, Math.PI * 2);
  ctx.moveTo(p.x - 4, y + 10.5);
  ctx.lineTo(p.x, y + 16);
  ctx.lineTo(p.x + 4, y + 10.5);
  ctx.fill();
  ctx.stroke();
  ctx.drawImage(img, p.x - 8, y - 8, 16, 16);
}

/** 고른 사람 발밑에 도는 점선 고리 */
function drawPick(ctx: CanvasRenderingContext2D, p: Vec, t: number) {
  ctx.save();
  ctx.strokeStyle = "#ff8fc7";
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -t * 20;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + BLOB_R, BLOB_R + 8, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

const seen = (c: Cam, p: Vec, m = 80) => p.x > c.x0 - m && p.x < c.x0 + c.w + m && p.y > c.y0 - m && p.y < c.y0 + c.h + m;

/** 곤충: 보이는 위치 (나비는 하늘하늘, 딱정벌레는 땅에서 엉금엉금), 보는 쪽, 투명도 */
function bugLook(b: Bug, t: number) {
  const kind = BUGS[b.sp].kind;
  if (kind === "beetle") {
    return { x: b.x, y: b.y - 2, a: Math.atan2(b.ty - b.y, b.tx - b.x), alpha: Math.max(0, Math.min(1, b.age * 2, b.life * 1.5)), still: b.rest > 0 };
  }
  const wob = kind === "butterfly" || kind === "moth" ? Math.sin(t * 2.4 + b.n) * 5 : kind === "firefly" ? Math.sin(t * 1.3 + b.n) * 3 : 0;
  return {
    x: b.x + Math.cos(t * 1.7 + b.n) * (kind === "dragonfly" ? 0 : 3),
    y: b.y - 18 + wob,
    a: Math.atan2(b.ty - b.y, b.tx - b.x),
    alpha: Math.max(0, Math.min(1, b.age * 2, b.life * 1.5)),
    still: b.rest > 0,
  };
}

/** 땅에 떨어진 것: 그림자 + 그림, 가끔 반짝 (귀할수록 자주). 스르륵 나타나고 사라짐 */
function drawDropped(ctx: CanvasRenderingContext2D, f: Find, t: number) {
  const len = findLen(f.size);
  ctx.globalAlpha = Math.max(0, Math.min(1, f.age, f.left));
  const wetSand = FINDS[f.sp].home === "shore";
  ctx.fillStyle = wetSand ? "rgba(110,76,49,0.4)" : "rgba(60,40,20,0.18)";
  ctx.beginPath();
  ctx.ellipse(f.x + 2, f.y + len * (wetSand ? 0.1 : 0.35), len * 0.45, len * (wetSand ? 0.23 : 0.14), 0, 0, Math.PI * 2);
  ctx.fill();
  drawFind(ctx, f.sp, f.x, f.y, len);
  const tw = (t * 0.5 + (f.x % 97) / 97) % 1;
  if (tw < 0.18) {
    const k = Math.sin((tw / 0.18) * Math.PI);
    const r = 3 + k * 5;
    const x = f.x + len * 0.28;
    const y = f.y - len * 0.3;
    ctx.fillStyle = `rgba(255,255,255,${0.9 * k})`;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function draw(ctx: CanvasRenderingContext2D, sc: Scene): void {
  const { t, fx, cam } = sc;
  const { night } = light(sc.time);
  fillOutside(ctx);
  applyView(ctx, cam, fx.shakeOffset());

  drawGround(ctx, cam, t);
  for (const d of sc.decos) {
    if (d.kind === GARDEN_DECO && seen(cam, decoFoot(d), 120)) {
      drawDeco(ctx, d, night, t, sc.now, sc.plotMark?.id === d.id ? sc.plotMark.slot : -1);
    }
  }
  for (const f of sc.fish) if (seen(cam, f)) drawShadow(ctx, f, t);
  drawWaterStructures(ctx, cam, t);
  // 곤충 그림자 (땅)
  ctx.fillStyle = "rgba(60,40,20,0.16)";
  for (const b of sc.bugs) {
    if (!seen(cam, b)) continue;
    ctx.globalAlpha = bugLook(b, t).alpha;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 4, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of sc.finds) if (seen(cam, f)) drawDropped(ctx, f, t);
  // 버린 물고기 (바닥에 누워서)
  for (const f of sc.foods) {
    if (!seen(cam, f)) continue;
    const len = Math.min(30, 12 + Math.sqrt(f.size) * 1.6);
    ctx.globalAlpha = Math.max(0, Math.min(1, f.left));
    ctx.fillStyle = "rgba(60,40,20,0.18)";
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 4, len * 0.45, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFish(ctx, f.sp, f.x, f.y, len);
    ctx.globalAlpha = 1;
  }

  // 놓을 칸 (초록: 놓을 수 있음, 빨강: 못 놓음) · 치울 장식 칸
  const cellMark = (r: { x: number; y: number; w: number; h: number }, color: string) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.roundRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, 6);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
  };
  if (sc.ghost) cellMark(decoRect(sc.ghost.kind, sc.ghost.cx, sc.ghost.cy), sc.ghost.ok ? "rgba(134,219,173,0.45)" : "rgba(255,107,138,0.4)");
  const lifting = sc.decos.find((d) => d.id === sc.lift);
  if (lifting) cellMark(decoRect(lifting.kind, lifting.cx, lifting.cy), "rgba(255,179,92,0.35)");

  // 앞뒤 (y) 순서로: 나무 · 건물·가게 · 모닥불 · 의자 · 등불 · 배 · 캐릭터 (배는 탄 사람 앞뒤로 나눠서)
  const items: { y: number; draw: () => void }[] = [];
  for (const tr of TREES) if (seen(cam, tr)) items.push({ y: tr.y + 28 * tr.s, draw: () => drawTree(ctx, tr, t) });
  if (seen(cam, SHOP, 160)) items.push({ y: SHOP.y + SHOP.h, draw: () => drawShop(ctx, t) });
  if (seen(cam, SUPPLY, 170)) items.push({ y: SUPPLY.y + SUPPLY.h, draw: () => drawSupply(ctx, night) });
  if (seen(cam, LIGHTHOUSE, 260)) items.push({ y: LIGHTHOUSE.y + LIGHTHOUSE.h, draw: () => drawLighthouse(ctx, night, t) });
  if (seen(cam, WRECK, 200)) items.push({ y: WRECK.y + 20, draw: () => drawWreck(ctx) });
  for (const b of BOULDERS) if (seen(cam, b)) items.push({ y: b.y + b.r * 0.5, draw: () => drawBoulder(ctx, b) });
  if (seen(cam, HALL, 220)) items.push({ y: HALL.y + HALL.h, draw: () => drawHall(ctx, t, night) });
  if (seen(cam, PETSHOP, 200)) items.push({ y: PETSHOP.y + PETSHOP.h, draw: () => drawPetShop(ctx, t, night) });
  if (seen(cam, COSTUME, 200)) items.push({ y: COSTUME.y + COSTUME.h, draw: () => drawCostumeShop(ctx, t, night) });
  if (seen(cam, CAMPFIRE, 120)) items.push({ y: CAMPFIRE.y + 14, draw: () => drawCampfire(ctx, t) });
  for (const b of BENCHES) if (seen(cam, b)) items.push({ y: b.y - 4, draw: () => drawBench(ctx, b) });
  for (const l of LANTERNS) if (seen(cam, l)) items.push({ y: l.y, draw: () => drawLantern(ctx, l, night) });
  for (const d of sc.decos) {
    if (d.kind === GARDEN_DECO) continue;
    const p = decoFoot(d);
    if (seen(cam, p, 120)) items.push({ y: p.y, draw: () => drawDeco(ctx, d, night, t, sc.now) });
  }
  const g = sc.ghost;
  if (g) {
    items.push({ y: decoFoot(g).y, draw: () => {
      ctx.globalAlpha = g.ok ? 0.7 : 0.35;
      drawDeco(ctx, { ...g, color: sc.color }, night, t);
      ctx.globalAlpha = 1;
    } });
  }
  for (const b of sc.boats) {
    if (!seen(cam, b, 120)) continue;
    // 갑판 위 사람 발은 배 가운데 -14 ~ +6 사이: 갑판은 그 앞, 앞 옆판은 그 뒤에 그린다
    // 중형·대형 선박은 통째로 맨 먼저 (선실 앞 갑판에 선 사람이 가려지지 않게)
    items.push({ y: b.y - (shipIndex(b.kind) >= 0 ? 200 : 60), draw: () => drawBoatBack(ctx, b, t) }, { y: b.y + 7, draw: () => drawBoatFront(ctx, b, t) });
  }
  if (seen(cam, BOATSHOP, 160)) items.push({ y: BOATSHOP.y + BOATSHOP.h, draw: () => drawBoatShop(ctx, t) });
  if (seen(cam, COLLECTOR)) {
    items.push({ y: COLLECTOR_BAG.y, draw: () => {
      drawCollector(ctx, COLLECTOR.x, COLLECTOR.y, 1);
      drawBriefcase(ctx, COLLECTOR_BAG.x, COLLECTOR_BAG.y, 1);
    } });
  }
  if (seen(cam, STASH)) items.push({ y: STASH.y, draw: () => drawStash(ctx, STASH.x, STASH.y, 1) });
  for (const p of sc.pets) {
    if (seen(cam, p)) items.push({ y: p.y, draw: () => drawPet(ctx, p.kind, p.x, p.y, p.f, t, p) });
  }
  for (const c of sc.chars) {
    if (!seen(cam, c.pos)) continue;
    const mine = c.seat === sc.me;
    items.push({
      y: c.pos.y + BLOB_R,
      draw: () => {
        if (c.seat === sc.pick) drawPick(ctx, c.pos, t);
        const bobber = c.bob;
        const heldItem = c.held ? heldPose(ctx, c.pos, c.held, fx.font, sc.reducedMotion) : undefined;
        const swing = c.swing;
        // 잠자리채는 낚싯대처럼 왼손으로 휘두른다
        const net = swing && !heldItem ? {
          spread: 11,
          handY: c.pos.y - 2,
          oneHand: true,
          left: true,
          draw: (_bob: number, x: number, y: number) => drawNet(ctx, { x, y }, swing.dir, swing.k),
        } : undefined;
        const rod = bobber && !heldItem && !net ? {
          spread: 11,
          handY: c.pos.y + 2,
          oneHand: true,
          left: true,
          draw: (_bob: number, x: number, y: number) => drawRod(ctx, x, y, bobber, -1),
        } : undefined;
        const seed = mine ? sc.seedInHand : null;
        const packet = seed === null ? undefined : {
          oneHand: true, spread: 9, handY: c.pos.y + 2,
          draw: (_bob: number, x: number, y: number) => drawSeedPacket(ctx, seed, x, y),
        };
        const pour = sc.watering.get(c.seat);
        const head = drawKid(ctx, c.pos, c.color, t, pour !== undefined ? {
          ...c,
          heldItem: {
            oneHand: true, left: pour.left, spread: 12, handY: c.pos.y - 2,
            draw: (_bob, x, y) => drawWatering(ctx, { x, y }, t - pour.started, sc.reducedMotion, pour.left),
          },
        } : heldItem ? {
          ...c, look: { x: heldItem.oneHand ? 0.8 : 0, y: -0.8 }, heldItem,
        } : net ? { ...c, heldItem: net } : rod ? { ...c, heldItem: rod } : packet ? { ...c, heldItem: packet } : c);
        if (bobber) drawBobber(ctx, bobber, t, mine ? sc.dip : 0);
        if (mine && !c.held) drawMeMark(ctx, head, c.hat >= 0, t);
      },
    });
  }
  items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());

  // 끌려 오는 물고기 (사람 위로)
  for (const r of sc.reeling) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.a);
    drawFish(ctx, r.sp, 0, 0, r.len);
    ctx.restore();
  }

  // 곤충 (나무·사람 위로 난다)
  for (const b of sc.bugs) {
    if (!seen(cam, b)) continue;
    const l = bugLook(b, t);
    ctx.globalAlpha = l.alpha;
    drawBug(ctx, b.sp, l.x, l.y, bugLen(b.sp, b.size), l.a, l.still ? 0.2 : t + b.n);
  }
  ctx.globalAlpha = 1;

  const meChar = sc.chars.find((c) => c.seat === sc.me);
  if (sc.alert && meChar) {
    const p = headOf(meChar.pos);
    ctx.font = `34px ${fx.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#ffffff";
    const y = p.y - 44 - Math.abs(Math.sin(t * 14)) * 4;
    ctx.strokeText("!", p.x, y);
    ctx.fillStyle = "#e85d6a";
    ctx.fillText("!", p.x, y);
  }
  fx.draw(ctx);

  // 하루 빛 + 밤에는 불빛이 따뜻하게 (모닥불은 낮에도 조금), 반딧불이가 반짝
  ctx.fillStyle = light(sc.time).tint;
  ctx.fillRect(cam.x0, cam.y0, cam.w, cam.h);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const glow = (p: Vec, r: number, k: number) => {
    if (!seen(cam, p, r)) return;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `rgba(255,200,120,${k})`);
    g.addColorStop(1, "rgba(255,200,120,0)");
    ctx.fillStyle = g;
    ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  };
  const flicker = 1 + Math.sin(t * 11) * 0.05 + Math.sin(t * 7) * 0.04;
  glow({ x: CAMPFIRE.x, y: CAMPFIRE.y - 10 }, 190 * flicker, 0.1 + 0.3 * night);
  if (night > 0.02) {
    sc.chars.forEach((c) => glow(c.pos, 90, 0.22 * night));
    glow({ x: SHOP.x + SHOP.w / 2, y: SHOP.y }, 150, 0.22 * night);
    glow({ x: BOATSHOP.x + BOATSHOP.w / 2, y: BOATSHOP.y }, 150, 0.22 * night);
    glow(LIGHTHOUSE_LAMP, 120, 0.4 * night);
    for (const w of hallWindows()) glow(w, 70, 0.3 * night);
    for (const w of petWindows()) glow(w, 60, 0.3 * night);
    for (const w of costumeWindows()) glow(w, 60, 0.3 * night);
    for (const w of supplyWindows()) glow(w, 60, 0.3 * night);
    for (const l of LANTERNS) glow(lanternLight(l), 80, 0.32 * night);
    for (const d of sc.decos) {
      if (d.kind !== LANTERN_DECO) continue;
      const p = decoFoot(d);
      glow(lanternLight({ x: p.x - 4, y: p.y }), 80, 0.32 * night);
    }
  }
  for (const b of sc.bugs) {
    if (!seen(cam, b)) continue;
    const l = bugLook(b, t);
    drawGlow(ctx, b.sp, l.x, l.y, t, b.n, l.alpha * (0.35 + 0.65 * night));
  }
  ctx.restore();

  for (const b of sc.bubbles) {
    const c = sc.chars.find((c) => c.seat === b.who);
    if (c) drawBubble(ctx, headOf(c.pos), b.text, kidColors(c.color)[1], fx.font, Math.min(1, b.t * 2));
  }
  for (const c of sc.chars) {
    if (c.emote) drawEmote(ctx, headOf(c.pos), c.emote.e, c.emote.age, c.emote.left, sc.bubbles.some((b) => b.who === c.seat) ? 34 : 0);
  }
  for (const p of sc.pets) {
    if (!seen(cam, p)) continue;
    if (p.happy || p.hungry) drawPetMark(ctx, p, t);
    if (p.seat === sc.patPick && p.name) {
      ctx.font = `13px ${fx.font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      const y = p.y - petTop(p.kind) - (p.happy || p.hungry ? 34 : 6);
      ctx.strokeText(p.name, p.x, y);
      ctx.fillStyle = "#5a4636";
      ctx.fillText(p.name, p.x, y);
    }
  }
  if (sc.greet) drawBubble(ctx, { x: SHOP.x + SHOP.w / 2, y: SHOP.y - 80 }, sc.greet, "#ffb27d", fx.font, 1);
  if (sc.boatman) drawBubble(ctx, headOf(BOATMAN), sc.boatman, "#6fb7e0", fx.font, 1);
  if (sc.collector) drawBubble(ctx, { x: COLLECTOR.x, y: headOf(COLLECTOR).y - 16 }, sc.collector, "#92b09b", fx.font, 1);

  if (sc.ring) drawRing(ctx, sc.ring.ring, sc.ring.left, sc.ring.flash);
}
