import { BLOB_R } from "@party/art";
import { bonkPose, squashed } from "./bonkart";
import { cocoaPose } from "./cocoa";
import { toolPose, type Tool } from "./detectorart";
import { drawSeedPacket, drawWatering, type Watering } from "./gardenart";
import { floatOf, intoFloat } from "./floating";
import type { Follower } from "./fxart";
import { drawKid, type KidLook, type Sit } from "./kid";
import { drawMeMark } from "./props";
import { drawBobberOf, drawRodOf } from "./rodart";
import { drawCastGauge, drawNet, heldPose, type Held } from "./sprites";
import { drawFlake } from "./snowart";
import type { Vec } from "./types";

/**
 * 캐릭터 한 명 그리기 (섬과 선실이 같이 쓴다: 어디에 있든 사람은 똑같이 보인다).
 * 몸 + 든 것 (자랑하는 물건·잠자리채·낚싯대·씨앗 봉투·물뿌리개) + 찌 + 내 표시. 머리 위 말·감정은 sprites.ts 의 drawTalk
 */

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
  /** 모닥불 의자에 앉은 모습 */
  sit?: Sit;
  /** 금속탐지기를 들었거나 삽으로 파는 중 (detectorart.ts) */
  tool?: Tool | null;
  /** 뿅망치 (bonk.ts): 휘두르는 중 (지난 초, 맞는 사람 쪽) · 맞은 지 지난 초 */
  bonk?: { e: number; dir: Vec };
  hit?: number;
  /** 눈덩이 (snowctl.ts): 손에 들었나 · 맞은 지 지난 초 */
  snow?: boolean;
  hitSnow?: number;
  /** 코코아 (cocoa.ts): 마시기 시작하고 지난 초 */
  cocoa?: number;
  /** 낚싯대 모습 (rodart.ts, 없으면 처음 것) · 따라다니는 효과 (fxart.ts) · 떠다니는 옷이 뜨는 높이 (머리 위 이름을 올린다) */
  rs?: number;
  fx?: Follower;
  lift?: number;
  /** 아치 다리 위라서 올려 그린 높이 (render.ts) */
  rise?: number;
};

/** 사람 그리기에 쓰는 장면 값: 시각, 글꼴, 움직임 줄이기, 내 자리, 파티 요청할 사람 (발밑 고리), 내 손의 씨앗, 물 주는 사람들, 내 찌가 잠긴 정도, 내가 던지기 버튼을 누르는 중 */
export type CharStage = {
  t: number;
  font: string;
  reducedMotion: boolean;
  me: number;
  pick: number | null;
  seedInHand: number | null;
  watering: ReadonlyMap<number, Watering>;
  dip: number;
  /** 누르는 중이면 낚싯대를 들고, 꾹 눌러 게이지가 뜨면 (0~1) 내 표시 자리에 게이지 */
  cast: { gauge: number | null } | null;
};

/** 파티 요청할 사람 발밑 고리 */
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

export function drawChar(ctx: CanvasRenderingContext2D, c: Char, s: CharStage): void {
  const { t } = s;
  const mine = c.seat === s.me;
  if (c.seat === s.pick) drawPick(ctx, c.pos, t);
  const bobber = c.bob;
  // 뿅망치를 휘두르는 동안은 든 것 대신 망치
  const bonk = c.bonk ? bonkPose(ctx, c.pos, c.bonk.e, c.bonk.dir) : null;
  const heldItem = c.held && !bonk ? heldPose(ctx, c.pos, c.held, s.font, s.reducedMotion) : undefined;
  const swing = c.swing;
  // 잠자리채는 낚싯대처럼 왼손으로 휘두른다
  const net = swing && !heldItem ? {
    spread: 11,
    handY: c.pos.y - 2,
    oneHand: true,
    left: true,
    draw: (_bob: number, x: number, y: number) => drawNet(ctx, { x, y }, swing.dir, swing.k),
  } : undefined;
  const hold = mine && !bobber ? s.cast : null;
  const rod = (bobber || hold) && !heldItem && !net ? {
    spread: 11,
    handY: c.pos.y + 2,
    oneHand: true,
    left: true,
    draw: (_bob: number, x: number, y: number) => {
      // 떠 있는 몸에서 본 찌 자리로 줄을 잇는다 (찌는 물에 그대로)
      const f = bobber && floatOf(c, t);
      drawRodOf(ctx, c.rs ?? -1, x, y, f ? intoFloat(c.pos, f, bobber) : bobber, -1, t);
    },
  } : undefined;
  const seed = mine ? s.seedInHand : null;
  const packet = seed === null ? undefined : {
    oneHand: true, spread: 9, handY: c.pos.y + 2,
    draw: (_bob: number, x: number, y: number) => drawSeedPacket(ctx, seed, x, y),
  };
  const snow = c.snow ? { oneHand: true, spread: 11, handY: c.pos.y - 2, draw: (_bob: number, x: number, y: number) => drawFlake(ctx, x, y - 5) } : undefined;
  const cocoa = c.cocoa === undefined ? null : cocoaPose(ctx, c, c.cocoa);
  const pour = s.watering.get(c.seat);
  const tool = c.tool && !heldItem && !bonk && pour === undefined ? toolPose(ctx, c.pos, c.tool) : null;
  const look: KidLook = bonk ? { ...c, ...bonk } : tool ? {
    ...c, crouch: tool.crouch ?? c.crouch, look: tool.look ?? c.look, heldItem: tool.heldItem,
  } : pour !== undefined ? {
    ...c,
    heldItem: {
      oneHand: true, left: pour.left, spread: 12, handY: c.pos.y - 2,
      draw: (_bob, x, y) => drawWatering(ctx, { x, y }, t - pour.started, s.reducedMotion, pour.left),
    },
  } : heldItem ? {
    ...c, look: { x: heldItem.oneHand ? 0.8 : 0, y: -0.8 }, heldItem,
  } : net ? { ...c, heldItem: net } : rod ? { ...c, heldItem: rod } : packet ? { ...c, heldItem: packet } : cocoa ? { ...c, ...cocoa } : snow ? { ...c, heldItem: snow } : c;
  const follow = (front: boolean) => {
    if (!c.fx) return;
    ctx.save();
    ctx.translate(0, -(c.rise ?? 0));
    c.fx.draw(ctx, front);
    ctx.restore();
  };
  follow(false);
  const paint = (o: KidLook) => drawKid(ctx, c.pos, c.color, t, o);
  const hit = c.hit ?? c.hitSnow;
  const head = hit !== undefined && !s.reducedMotion ? squashed(ctx, c.pos, hit, look, paint) : paint(look);
  tool?.after();
  follow(true);
  if (bobber) drawBobberOf(ctx, c.rs ?? -1, bobber, t, mine ? s.dip : 0);
  if (hold && hold.gauge !== null && rod) drawCastGauge(ctx, head, hold.gauge, c.hat >= 0);
  else if (mine && !c.held) drawMeMark(ctx, head, c.hat >= 0, t);
}
