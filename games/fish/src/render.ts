import { drawParcel, TREE_BASE_BULBS, treeDecorations } from "./christmasArt";
import { CHRISTMAS } from "./personalLoot";
import { lap } from "@party/core";
import { Bone, Ellipsis, Fish, Hand, Heart, Shuffle } from "lucide";
import { applyView, BLOB_R, fillOutside, type Fx } from "@party/art";
import { iconImage } from "@party/ui";
import { dayPart, type Flock } from "./ambient";
import type { Cam } from "./camera";
import type { Ring } from "./fishing";
import { bugLen, drawBug, drawGlow } from "./bugart";
import { BUGS } from "./bugs";
import { drawFind, findLen } from "./findart";
import { drawFish } from "./fishart";
import { FINDS, type Find } from "./finds";
import { drawFlockSky, drawFlockWater } from "./flockart";
import { drawSeaCrate } from "./crateart";
import type { SeaCrate } from "./cratectl";
import { drawBoatBack, drawBoatFront } from "./boat";
import { drawBoatShop } from "./boatshop";
import { drawDigShop } from "./digshop";
import { drawBriefcase, drawCollector } from "./collectorart";
import { drawStash } from "./stashart";
import { drawWorldMachine } from "./slotart";
import { drawWorldTable, WORLD_TABLE, type WorldHands } from "./blackjackart";
import { drawDealer } from "./dealerart";
import type { ShownBoat } from "./boatctl";
import { aloft } from "./floating";
import { BOAT_BLINK, BOATMAN, hullBox, kindOf, waitLeft } from "./boats";
import { costumeWindows, drawCostumeShop, drawPetShop, drawSupply, petWindows, supplyWindows } from "./buildings";
import { lanternLight } from "./plaza";
import { headOf } from "./kid";
import { drawChar, type Char, type CharStage } from "./chardraw";
import type { Reeling } from "./landing";
import { drawShop } from "./props";
import { drawRing } from "./ring";
import { drawDeco } from "./decoart";
import type { Watering } from "./gardenart";
import type { DecoGhost } from "./decoctl";
import { decoFoot, decoRect, GARDEN_DECO, LANTERN_DECO, type Deco } from "./decos";
import { drawWorldGacha, gachaLights } from "./gachamachine";
import { drawBubble, drawCastMark, drawNames, drawNameTag, drawShadow, drawTalk, type Bubble, type NameTag } from "./sprites";
import { boxSeen, drawGround, drawWaterStructures } from "./terrain";
import { drawWakeOver, drawWakes } from "./wake";
import { BALL_BULBS, christmasTree, snowfall, type createSnowTracks } from "./winter";
import { liftAt, underArch } from "./decks";
import { area } from "./isle/area";
import { bridgeRails, drawBridges } from "./isle/bridges";
import { bulbsAt } from "./isle/bulbglow";
import { festive, FESTIVE_BULBS, LIGHT_ROPES } from "./isle/festive";
import { drawCampfire, drawStool } from "./isle/fire";
import { drawLamp, drawLighthouse, lampLight, LIGHTHOUSE_LAMP } from "./isle/lights";
import { PLAN } from "./isle/plan";
import { drawRock, drawStump, drawTree } from "./isle/plants";
import { DRESS_BULBS, drawDress } from "./isle/shopdress";
import { COLLECTOR_BAG, LIGHTHOUSE, OLD_TREE, STOOLS, TREES, TRINKETS } from "./isle/sites";
import { drawTrinket, LANTERN_LIGHTS } from "./isle/trinkets";
import type { Food, ShownPet } from "./petctl";
import { drawKept, type KeptDrop } from "./dropback";
import { drawHauntGlow, hauntThings } from "./haunthouse";
import { HAUNT_AT } from "./hauntsite";
import { drawNight, type LightSpot, type Tint } from "./lights";
import { drawPet, petLen, petTop } from "./petart";
import { drawBowl } from "./petfoodart";
import { PET_KINDS } from "./pets";
import { DAY_LEN, HOUR, PART_START, type Bug, type Shadow, type Vec } from "./types";
import { BLACKJACK, BOATSHOP, CAMPFIRE, DIGSHOP, COLLECTOR, COSTUME, GACHAS, PETSHOP, SHOP, SLOT, STASH, SUPPLY } from "./world";

/** 하루 빛: 아침(살구) · 낮 · 저녁(주황) · 밤(남색). 각 부분 끝 25% 동안 다음 빛으로 (밤 → 아침도) */
const TINTS: [number, number, number, number][] = [
  [255, 190, 140, 0.1],
  [255, 255, 255, 0],
  [255, 140, 80, 0.2],
  [30, 40, 100, 0.7],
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
  const tint: Tint = [m(0), m(1), m(2), m(3)];
  return { tint, night: NIGHT[i] + (NIGHT[j] - NIGHT[i]) * k };
}

export type Scene = {
  snowTracks: ReturnType<typeof createSnowTracks>;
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
  /** 떨어진 사과·조개 · 내가 방금 버린 것 (나만 다시 주울 수 있다) */
  finds: Find[];
  /** 먼바다 새 떼 (없으면 안 그린다) */
  flocks?: readonly Flock[];
  /** 먼바다 나무 상자 (없으면 안 그린다) */
  crates?: readonly SeaCrate[];
  kept: readonly KeptDrop[];
  cam: Cam;
  chars: Char[];
  me: number;
  t: number;
  fx: Fx;
  /** 내 찌가 잠긴 정도, 머리 위 "!" */
  dip: number;
  alert: boolean;
  /** 던지기 버튼을 누르는 중: 게이지 (톡 사이면 null), 게이지만큼 던지면 떨어질 곳 */
  cast: { gauge: number | null; mark: Vec | null } | null;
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
  /** 곁에 온 사람 머리 위 닉네임 (nametags.ts) */
  names: readonly NameTag[];
  /** 놓인 장식품 · 놓을 칸 미리 보기 · 치울 것 (번호, 없으면 -1) */
  decos: Deco[];
  ghost: DecoGhost | null;
  lift: number;
  /** 금속탐지기 (detector.ts): 판 구멍 (바닥) · 예고 반짝임 (사람 위) */
  dig?: { ground(ctx: CanvasRenderingContext2D): void; top(ctx: CanvasRenderingContext2D): void } | null;
  /** 눈덩이 · 눈사람 · 날아가는 눈 (snowctl.ts, 앞뒤로 줄 세운다) */
  snow?: (ctx: CanvasRenderingContext2D, seen: (p: Vec) => boolean) => { y: number; draw: () => void }[];
  /** 광장 빙고 슬롯 기계의 지금 모습 (내 창의 릴, slotui.ts look) */
  slot?: { grid: number[][]; spinning: boolean[]; hot: boolean };
  /** 블랙잭 탁자에 놓인 내 카드 (내 창의 탁자, blackjackui.ts look, 없으면 null) */
  bj?: WorldHands | null;
};

let petIcons: { heart: HTMLImageElement; bone: HTMLImageElement; fish: HTMLImageElement; wait: HTMLImageElement; free: HTMLImageElement; sulk: HTMLImageElement } | null = null;

/** 펫 머리 위에 표시가 있나 (하트 · 배고픔 · 알아들은 지시 · 안 들음) */
const petMarked = (p: ShownPet) => p.happy || p.hungry || p.mark > 0 || p.refuse > 0 || p.sulk > 0;

/**
 * 펫 머리 위 작은 동그라미: 배고파 안 들음 (배고픔 표시가 크게 튀어나와 흔들린다) > 친밀도가 낮아 안 따름 (…) > 알아들은 지시 (기다려 · 산책해) > 하트 > 배고픔
 */
function drawPetMark(ctx: CanvasRenderingContext2D, p: ShownPet, t: number) {
  petIcons ??= {
    heart: iconImage(Heart, "#ff6b8a", "#ff6b8a", 2.4),
    bone: iconImage(Bone, "#d9822e", "none", 2.4),
    fish: iconImage(Fish, "#d9822e", "none", 2.4),
    wait: iconImage(Hand, "#4f93c4", "none", 2.4),
    free: iconImage(Shuffle, "#4f93c4", "none", 2.4),
    sulk: iconImage(Ellipsis, "#7d7264", "none", 3),
  };
  const hunger = PET_KINDS[p.kind]?.dog ? petIcons.bone : petIcons.fish;
  const k = p.refuse;
  const sulk = k === 0 ? p.sulk : 0;
  const img = k > 0 ? hunger : sulk > 0 ? petIcons.sulk : p.mark === 1 ? petIcons.wait : p.mark === 2 ? petIcons.free : p.happy ? petIcons.heart : hunger;
  if (!img.complete) return;
  const bob = k === 0 && sulk === 0 && (p.mark > 0 || p.happy);
  const y = p.y - petTop(p.kind) - 14 - (bob ? Math.sin(t * 6) * 2 : 0);
  // 안 들음: 크게 튀어나왔다 조금 줄며 좌우로 흔들린다
  const scale = k > 0 ? 1 + 0.45 * Math.sin(Math.min(1, k * 4) * Math.PI / 2) - 0.15 * Math.min(1, Math.max(0, k * 4 - 1)) : 1;
  // 안 따름 (…): 크기는 그대로 좌우로만 흔들린다
  const dx = k > 0 ? Math.sin(k * Math.PI * 8) * 3 * (1 - k) : sulk > 0 ? Math.sin(sulk * Math.PI * 6) * 3 * (1 - sulk) : 0;
  ctx.save();
  // 꼬리 끝(펫 머리 쪽)을 기준으로 키운다
  ctx.translate(p.x + dx, y + 16);
  ctx.scale(scale, scale);
  ctx.translate(0, -16);
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = k > 0 ? "#e5604f" : sulk > 0 ? "#9a8f80" : p.mark > 0 ? "#6fb7e0" : p.happy ? "#ff6b8a" : "#e0a060";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.moveTo(-4, 10.5);
  ctx.lineTo(0, 16);
  ctx.lineTo(4, 10.5);
  ctx.fill();
  ctx.stroke();
  ctx.drawImage(img, -8, -8, 16, 16);
  ctx.restore();
}

/** 가로등과 그루터기: 눈땅에 섰으면 눈이 앉는다 */
const LAMPS = PLAN.lamps.map((p) => ({ p, light: lampLight(p), snowy: !melted(p) }));
const STUMPS = PLAN.stumps.map(([x, y]) => ({ x, y, snowy: !melted([x, y]) }));
function melted([x, y]: readonly [number, number]) { return area("thaw").has(x, y); }
const TREE_FOOT = OLD_TREE.y + 28 * OLD_TREE.s;
const TREE_STAR: Vec = { x: OLD_TREE.x, y: TREE_FOOT - 193 };
/** 밤에 늘 고르게 켜 있는 불빛 (세기는 한밤 기준): 가게 · 등대 · 트리 전구와 눈밭에 번지는 빛 · 가게 창 · 가로등 · 전구 줄 · 등불 · 뽑기 기계 */
const STILL_LIGHTS: readonly LightSpot[] = [
  ...[SHOP, BOATSHOP, DIGSHOP].map((s): LightSpot => [{ x: s.x + s.w / 2, y: s.y }, 150, 0.22]),
  [LIGHTHOUSE_LAMP, 120, 0.4],
  ...(CHRISTMAS.enabled ? ([[0, -101, 124, 0.24], [-48, -42, 95, 0.17], [48, -42, 95, 0.17], [0, 8, 195, 0.28]] as const).map(([dx, dy, r, k]): LightSpot => [{ x: OLD_TREE.x + dx, y: TREE_FOOT + dy }, r, k]) : []),
  ...[...petWindows(), ...costumeWindows(), ...supplyWindows()].map((w): LightSpot => [w, 60, 0.3]),
  ...LAMPS.map((l): LightSpot => [l.light, 150, 0.34]),
  ...LIGHT_ROPES.map((p): LightSpot => [p, 110, 0.2]),
  ...LANTERN_LIGHTS.map((p): LightSpot => [p, 70, 0.3]),
  ...GACHAS.flatMap(gachaLights),
  // 크리스마스 전구 하나하나: 둘레 어둠을 걷어 제 색으로 빛나 보이게
  ...[...FESTIVE_BULBS, ...DRESS_BULBS, ...bulbsAt(BALL_BULBS, OLD_TREE.x, TREE_FOOT), ...(CHRISTMAS.enabled ? TREE_BASE_BULBS : [])].map(([x, y, r]): LightSpot => [{ x, y }, r, 0.5, true]),
];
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
  // 걷는 것 (소라게·게): 가는 쪽을 보고, 걸을 때 종종 들썩인다
  ctx.save();
  ctx.translate(f.x, f.y - (f.moving ? Math.abs(Math.sin(t * 14 + f.x)) * len * 0.05 : 0));
  ctx.scale(f.face, 1);
  drawFind(ctx, f.sp, 0, 0, len);
  ctx.restore();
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

/** 마을 한 장 그리기. 구간(lap)은 프레임 시간 재기(F2)를 켰을 때만 잰다 */
export function draw(ctx: CanvasRenderingContext2D, scene: Scene): void {
  lap("땅");
  // 아치 다리 위에 선 사람·펫·버린 것은 다리가 솟은 만큼 올려 그린다 (앞뒤는 발 자리 그대로: rise 만큼 되돌려 센다)
  const riding = new Set(scene.boats.flatMap((b) => b.riders)), rise = new Map<number, number>();
  const up = <T extends Vec>(p: T, feet = 0): T => { const h = liftAt({ x: p.x, y: p.y + feet }); return h ? { ...p, y: p.y - h } : p; };
  const sc: Scene = {
    ...scene,
    chars: scene.chars.map((c) => {
      const pos = riding.has(c.seat) ? c.pos : up(c.pos, BLOB_R);
      if (pos === c.pos) return c;
      const h = c.pos.y - pos.y;
      rise.set(c.seat, h);
      // 손에 든 탐지기 머리 · 따라다니는 효과도 몸과 같은 높이로 (땅 자리에 두면 자루가 늘어난다)
      const tool = c.tool?.k === "det" ? { ...c.tool, coil: { x: c.tool.coil.x, y: c.tool.coil.y - h } } : c.tool;
      return { ...c, pos, tool, rise: h };
    }),
    kept: scene.kept.map((k) => up(k)), foods: scene.foods.map((f) => up(f)),
  };
  const { t, fx, cam } = sc;
  const { night, tint } = light(sc.time);
  fillOutside(ctx);
  applyView(ctx, cam, fx.shakeOffset());

  drawGround(ctx, cam, t);
  for (const c of sc.chars) {
    if (!aloft(c) && !c.sit && seen(cam, c.pos) && !riding.has(c.seat) && !rise.has(c.seat)) sc.snowTracks.step(c.seat, c.pos, t);
  }
  sc.snowTracks.draw(ctx, t);
  for (const d of sc.decos) {
    if (d.kind === GARDEN_DECO && seen(cam, decoFoot(d), 120)) {
      drawDeco(ctx, d, night, t, sc.now, sc.plotMark?.id === d.id ? sc.plotMark.slot : -1);
    }
  }
  for (const f of sc.fish) if (seen(cam, f)) drawShadow(ctx, f, t);
  const flockSeen = (p: Vec) => seen(cam, p, 140);
  if (sc.flocks) drawFlockWater(ctx, sc.flocks, t, flockSeen);
  if (sc.crates) for (const c of sc.crates) if (seen(cam, c)) drawSeaCrate(ctx, c, t);
  drawWakes(ctx, cam, sc.boats, t);
  drawWaterStructures(ctx, cam);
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
  for (const k of sc.kept) if (seen(cam, k)) drawKept(ctx, k, t);
  sc.dig?.ground(ctx);
  // 버린 물고기 (바닥에 누워서)
  for (const f of sc.foods) {
    if (!seen(cam, f)) continue;
    const len = Math.min(30, 12 + Math.sqrt(f.size) * 1.6);
    ctx.globalAlpha = Math.max(0, Math.min(1, f.left));
    ctx.fillStyle = "rgba(60,40,20,0.18)";
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 4, len * 0.45, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFish(ctx, f.sp, f.x, f.y, len, f.v, f.shine);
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
  if (sc.cast?.mark) drawCastMark(ctx, sc.cast.mark, t);

  lap("물건·사람");
  // 앞뒤 (y) 순서로: 나무 · 건물·가게 · 모닥불 · 의자 · 등불 · 배 · 캐릭터 (배는 탄 사람과 한 덩어리)
  const items: { y: number; draw: () => void }[] = [];
  if (CHRISTMAS.enabled && seen(cam, CHRISTMAS.at, 100)) {
    const { x, y } = CHRISTMAS.at;
    items.push({ y: y + 5, draw: () => treeDecorations(ctx, still) });
    items.push({ y: y + 14, draw: () => {
      ctx.save();
      ctx.translate(x, y);
      drawParcel(ctx, sc.reducedMotion ? 0 : t);
      ctx.restore();
    } });
  }
  const still = sc.reducedMotion ? 0 : t;
  if (seen(cam, OLD_TREE, 300)) items.push({ y: OLD_TREE.y + 28 * OLD_TREE.s, draw: () => christmasTree(ctx, OLD_TREE, still) });
  for (const tr of TREES) if (seen(cam, tr, 160)) items.push({ y: tr.y, draw: () => drawTree(ctx, tr, still) });
  for (const s of STUMPS) if (seen(cam, s)) items.push({ y: s.y, draw: () => drawStump(ctx, s.x, s.y, s.snowy) });
  PLAN.rocks.forEach(([x, y, w, h], i) => { if (seen(cam, { x, y }, 140)) items.push({ y: y + h * 0.5, draw: () => drawRock(ctx, i, still) }); });
  // 가게: 게임 그림 + 크리스마스 장식
  const shops = [
    [SHOP, () => drawShop(ctx, t)], [SUPPLY, () => drawSupply(ctx, night)], [PETSHOP, () => drawPetShop(ctx, t, night)],
    [COSTUME, () => drawCostumeShop(ctx, t, night)], [BOATSHOP, () => drawBoatShop(ctx, t)], [DIGSHOP, () => drawDigShop(ctx, t)],
  ] as const;
  for (const [s, paint] of shops) if (seen(cam, { x: s.x + s.w / 2, y: s.y }, 200)) items.push({ y: s.y + s.h, draw: () => { paint(); drawDress(ctx, s, still); } });
  for (const o of festive(ctx, still)) if (seen(cam, o, 260)) items.push(o);
  if (sc.snow) items.push(...sc.snow(ctx, (p) => seen(cam, p, 170)));
  for (const o of TRINKETS) if (seen(cam, o)) items.push({ y: o.y, draw: () => drawTrinket(ctx, o, still) });
  if (seen(cam, LIGHTHOUSE, 280)) items.push({ y: LIGHTHOUSE.y + 8, draw: () => drawLighthouse(ctx, night, t) });
  if (seen(cam, CAMPFIRE, 140)) items.push({ y: CAMPFIRE.y, draw: () => drawCampfire(ctx, t) });
  for (const s of STOOLS) if (seen(cam, s)) items.push({ y: s.y, draw: () => drawStool(ctx, s.x, s.y) });
  // 가로등은 어두워지는 만큼 켜져 저녁부터 밤까지 다 켜 있고, 날이 새면 꺼진다
  for (const { p: [x, y], snowy } of LAMPS) if (seen(cam, { x, y }, 130)) items.push({ y, draw: () => drawLamp(ctx, x, y, snowy, Math.min(1, night / NIGHT[2])) });
  items.push(...bridgeRails(ctx, boxSeen(cam)));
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
  // 배는 탄 사람과 한 덩어리로 물에 닿는 앞쪽 자리에서 그린다: 뒤판 → 탄 사람 (앞뒤 순서로) → 앞 옆판.
  // 안 탄 사람·벤치·장식이 배 뒤쪽 뭍에 있으면 배에 가려지고, 배 앞쪽에 있으면 배를 가린다
  const aboard = new Map<number, { y: number; draw: () => void }[]>();
  // 아치 다리 밑이나 바로 뒤에 있는 배는 다리보다 먼저 그린다 (다리가 위로 솟아 배를 가린다)
  const below: typeof items = [];
  for (const b of sc.boats) {
    // 큰 배는 가운데가 화면 밖이어도 몸통이 보인다: 배 반 너비만큼 넉넉히 본다
    if (!seen(cam, b, Math.max(120, kindOf(b).hw + 60))) continue;
    // 주인이 나간 배: 사라지기 전에 깜빡이고, 시간이 다 됐는데 아무도 안 탔으면 그리지 않는다 (서버는 다음 메시지 때 치운다)
    const left = waitLeft(b, sc.now);
    if (left <= 0 && !b.riders.length) continue;
    const alpha = left < BOAT_BLINK && Math.floor(left / 250) % 2 ? 0.35 : 1;
    const riders: { y: number; draw: () => void }[] = [];
    for (const s of b.riders) aboard.set(s, riders);
    const hull = hullBox(b.kind, b);
    (underArch({ ...hull, y1: hull.y1 + 90 }) ? below : items).push({ y: b.y + 7, draw: () => {
      ctx.globalAlpha = alpha;
      drawBoatBack(ctx, b, t);
      ctx.globalAlpha = 1;
      riders.sort((a, c) => a.y - c.y).forEach((it) => it.draw());
      ctx.globalAlpha = alpha;
      drawBoatFront(ctx, b, t);
      drawWakeOver(ctx, b, t);
      ctx.globalAlpha = 1;
    } });
  }
  const hauntSeen = seen(cam, HAUNT_AT, 300);
  if (hauntSeen) items.push(...hauntThings(ctx, still, night));
  if (seen(cam, COLLECTOR)) {
    items.push({ y: COLLECTOR_BAG.y, draw: () => {
      drawCollector(ctx, COLLECTOR.x, COLLECTOR.y, 1);
      drawBriefcase(ctx, COLLECTOR_BAG.x, COLLECTOR_BAG.y, 1);
    } });
  }
  if (seen(cam, STASH)) items.push({ y: STASH.y, draw: () => drawStash(ctx, STASH.x, STASH.y, 1) });
  if (seen(cam, BLACKJACK, 120)) {
    // 딜러는 탁자 뒤 (탁자가 다리를 가린다), 곁에 온 나를 본다
    const feet = { x: BLACKJACK.x, y: BLACKJACK.y - WORLD_TABLE.d + 8 };
    const mine = sc.chars.find((c) => c.seat === sc.me);
    const dx = mine ? mine.pos.x - feet.x : 0, dy = mine ? mine.pos.y - feet.y : 0;
    const look = mine && Math.hypot(dx, dy) < 160 ? { x: Math.max(-1, Math.min(1, dx / 60)), y: Math.max(-0.4, Math.min(1, dy / 60)) } : { x: 0, y: 0.6 };
    items.push({ y: feet.y, draw: () => drawDealer(ctx, feet, t, look) });
    const hands = sc.bj ?? null;
    items.push({ y: BLACKJACK.y + WORLD_TABLE.h, draw: () => drawWorldTable(ctx, BLACKJACK.x, BLACKJACK.y, hands) });
  }
  for (const [theme, g] of GACHAS.entries()) if (seen(cam, g)) items.push({ y: g.y, draw: () => drawWorldGacha(ctx, g.x, g.y, theme, still) });
  if (sc.slot && seen(cam, SLOT)) { const sl = sc.slot; items.push({ y: SLOT.y, draw: () => drawWorldMachine(ctx, SLOT.x, SLOT.y, t, sl.grid, sl.spinning, sl.hot) }); }
  // 펫 (주인 배에 탔으면 배 덩어리 안에서), 먹는 중이면 입 앞 밥그릇 (머리가 그릇에 들어가게 펫 위에)
  const pets = sc.pets.map((q) => ({ q, p: q.aboard ? q : up(q) }));
  for (const { q, p } of pets) {
    if (!seen(cam, p)) continue;
    (p.aboard ? (aboard.get(p.seat) ?? items) : items).push({ y: q.y, draw: () => {
      drawPet(ctx, p.kind, p.x, p.y, p.f, t, p);
      if (p.eat) drawBowl(ctx, p.x + p.f * (petLen(p.kind) / 2 - 14), p.y + 1);
    } });
  }
  const stage: CharStage = { t, font: fx.font, reducedMotion: sc.reducedMotion, me: sc.me, pick: sc.pick, seedInHand: sc.seedInHand, watering: sc.watering, dip: sc.dip, cast: sc.cast };
  for (const c of sc.chars) {
    if (seen(cam, c.pos)) (aboard.get(c.seat) ?? items).push({ y: c.pos.y + BLOB_R + (rise.get(c.seat) ?? 0) + 10 * (c.sit?.k ?? 0), draw: () => drawChar(ctx, c, stage) });
  }
  below.sort((a, b) => a.y - b.y).forEach((it) => it.draw());
  drawBridges(ctx, true, boxSeen(cam));
  items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());
  sc.dig?.top(ctx);

  lap("효과");
  // 끌려 오는 물고기 (사람 위로)
  for (const r of sc.reeling) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.a);
    drawFish(ctx, r.sp, 0, 0, r.len, r.v, r.shine);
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
  if (sc.flocks) drawFlockSky(ctx, sc.flocks, t, flockSeen);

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

  lap("빛");
  // 하루 빛 + 밤에는 불빛 자리만 어둠이 걷힌다 (모닥불은 낮에도 조금), 반딧불이가 반짝
  const flicker = 1 + Math.sin(t * 11) * 0.05 + Math.sin(t * 7) * 0.04;
  const spots: LightSpot[] = [[{ x: CAMPFIRE.x, y: CAMPFIRE.y - 10 }, 190 * flicker, 0.1 + 0.3 * night]];
  if (night > 0.02) {
    for (const c of sc.chars) spots.push([c.pos, 60, 0.15 * night]);
    // 배: 가로등만큼, 큰 배는 더 넓게
    for (const b of sc.boats) { const { hw, hh } = kindOf(b); spots.push([{ x: b.x, y: b.y - hh }, 60 + hw * 1.5, 0.34 * night]); }
    // 트리 별은 숨 쉬듯
    if (CHRISTMAS.enabled) spots.push([TREE_STAR, 100, (0.45 + 0.05 * (sc.reducedMotion ? 0 : Math.sin(t * 1.25))) * night]);
    for (const d of sc.decos) {
      if (d.kind !== LANTERN_DECO) continue;
      const p = decoFoot(d);
      spots.push([lanternLight({ x: p.x - 4, y: p.y }), 80, 0.32 * night]);
    }
  }
  // 눈은 밤빛보다 먼저: 밤에는 같이 어두워지고 불빛 곁에서만 밝다
  if (!sc.reducedMotion) snowfall(ctx, t, cam);
  drawNight(ctx, tint, spots, night > 0.02 ? { spots: STILL_LIGHTS, night } : undefined);
  if (hauntSeen) drawHauntGlow(ctx, sc.reducedMotion ? 0 : t, night);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const b of sc.bugs) {
    if (!seen(cam, b)) continue;
    const l = bugLook(b, t);
    drawGlow(ctx, b.sp, l.x, l.y, t, b.n, l.alpha * (0.35 + 0.65 * night));
  }
  ctx.restore();

  lap("글자");
  drawNames(ctx, sc.chars, sc.bubbles, sc.names, fx.font);
  for (const { p } of pets) {
    if (!seen(cam, p)) continue;
    if (petMarked(p)) drawPetMark(ctx, p, t);
    if (p.seat === sc.patPick && p.name) drawNameTag(ctx, p.name, p.x, p.y - petTop(p.kind) - (petMarked(p) ? 34 : 6), fx.font);
  }
  if (sc.greet) drawBubble(ctx, { x: SHOP.x + SHOP.w / 2, y: SHOP.y - 80 }, sc.greet, "#ffb27d", fx.font, 1);
  if (sc.boatman) drawBubble(ctx, headOf(BOATMAN), sc.boatman, "#6fb7e0", fx.font, 1);
  if (sc.collector) drawBubble(ctx, { x: COLLECTOR.x, y: headOf(COLLECTOR).y - 16 }, sc.collector, "#92b09b", fx.font, 1);
  drawTalk(ctx, sc.chars, sc.bubbles, fx.font);

  if (sc.ring) drawRing(ctx, sc.ring.ring, sc.ring.left, sc.ring.flash);
  lap(null);
}
