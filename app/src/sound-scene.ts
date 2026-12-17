import { PICK_TIME } from "../../games/fish/src/crowd";
import { drawFish } from "../../games/fish/src/fishart";
import { SPECIES } from "../../games/fish/src/fishes";
import { createLanding } from "../../games/fish/src/landing";
import { fishing, pickupEnd, pickupTime } from "../../games/fish/src/soundEffects";
import { FINDS } from "../../games/fish/src/finds";
import { drawFind } from "../../games/fish/src/findart";
import { LIGHTHOUSE, NORTH_PIER, shoreToward } from "../../games/fish/src/island";
import { drawKid } from "../../games/fish/src/kid";
import { drawLighthouse } from "../../games/fish/src/landmarks";
import { drawBench, drawCampfire, drawLantern } from "../../games/fish/src/plaza";
import { drawTree } from "../../games/fish/src/props";
import { drawBobber, drawRod, drawShadow, heldPose, holdItem } from "../../games/fish/src/sprites";
import { drawGround, drawWaterStructures } from "../../games/fish/src/terrain";
import { BENCHES, CAMPFIRE, LANTERNS, TREES } from "../../games/fish/src/world";

const ctx = document.querySelector("canvas")!.getContext("2d")!;
const beach = shoreToward({ x: 1560, y: 4000 }, 38);
const shell = FINDS.findIndex(f => f.name.ko === "소라");
const shellReward = holdItem({sp: shell, size: 9, find: true}, pickupEnd-PICK_TIME);
const mackerel = { sp: SPECIES.findIndex(f => f.name.ko === "고등어"), size: 42 };
const reward = holdItem(mackerel, fishing.end - fishing.catch);
const pier = NORTH_PIER.end;

export function drawScene(id: number, t: number) {
  const { clientWidth: w, clientHeight: h } = ctx.canvas;
  const scale = Math.min(devicePixelRatio, 2);
  const center = id === 0 ? CAMPFIRE :
    id === 1 ? { x: LIGHTHOUSE.x - 18, y: LIGHTHOUSE.y - 17 } :
    id === 2 ? { x: pier.x + 8, y: pier.y + 44 } : beach;
  const x0 = Math.round(center.x - w / 2), y0 = Math.round(center.y - h / 2);
  const cam = { scale: 1, ox: -x0, oy: -y0, x0, y0, w, h };
  ctx.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
  drawGround(ctx, cam, t);
  drawWaterStructures(ctx, cam, t);
  const walk = id === 0 || id === 5;
  const picking = id === 3 || id === 4;
  const showingShell = id === 4 && t >= PICK_TIME;
  const phase = t * (id === 0 ? .54 : .36);
  const x = center.x + (walk ? Math.sin(phase) * 86 : id === 1 ? -43 : id === 2 ? 36 : 0);
  const y = center.y + (id === 0 ? 47 : id === 1 ? 58 : id === 2 ? 12 : -31);
  if (id === 0) {
    drawCampfire(ctx, t);
    for (const b of BENCHES) drawBench(ctx, b);
    for (const l of LANTERNS) drawLantern(ctx, l, 0);
  }
  for (const tr of TREES) {
    if (Math.abs(tr.x-center.x) < w/2+90 && Math.abs(tr.y-center.y) < h/2+130) drawTree(ctx,tr,t);
  }
  if (id === 1) {
    ctx.fillStyle = "#24205880";
    ctx.fillRect(x0,y0,w,h);
    drawLighthouse(ctx, 1, t);
  }
  const casting = id === 2 && t < fishing.hook;
  const caught = id === 2 && t >= fishing.catch;
  const flight = Math.min(1,t/fishing.splash);
  const bob = { x: x-24-85*flight, y: y-32+52*flight-38*Math.sin(Math.PI*flight) };
  const crouch = picking ? Math.max(0,Math.min(1,t/.18,(PICK_TIME-t)/.2)) : 0;
  const reach = Math.max(0,Math.min(crouch,(t-.18)/(pickupTime-.18)));
  if (picking && t < pickupTime) drawFind(ctx,shell,x+13,y+14,9);
  const dip = t >= fishing.bite ? 1 : [fishing.splash,...fishing.taps].reduce((d,at) =>
    t < at ? d : .76*Math.exp(-13*(t-at)),0);
  if (casting && flight === 1) {
    const distance = Math.max(0,1-t/fishing.taps[0]);
    drawShadow(ctx, {
      ...mackerel, key: "preview", zone: "sea", n: 0, left: 1,
      x: bob.x-18-distance*92, y: bob.y+distance*42, tx: bob.x, ty: bob.y,
      biting: t >= fishing.bite, alpha: Math.min(1,(t-fishing.splash)*3),
    },t);
  }
  drawKid(ctx, {x,y}, 0, t, {
    hair: 2, eye: 0, blush: 0, shape: 0, outfit: -1, hat: -1,
    crouch, reach,
    look: { x: walk ? Math.cos(phase) : id === 2 && !caught ? -1 : .45, y: showingShell ? -.8 : picking ? .9 : .2 },
    step: x*.16, stride: walk ? Math.abs(Math.cos(phase)) : 0,
    heldItem: showingShell ? heldPose(ctx,{x,y},{...shellReward,left:pickupEnd-t},"system-ui",false) :
      caught ? heldPose(ctx,{x,y},{...reward,left:fishing.end-t},"system-ui",false) : casting ? {
      spread: 9, handY: y+2, oneHand: true, left: true,
      draw: (_,hx,hy) => drawRod(ctx,hx,hy,bob,-1),

    } : undefined,
  });
  if (picking && t >= pickupTime && t < PICK_TIME) {
    drawFind(ctx,shell,x+11+reach*2,y+6+8*crouch+reach*(8-8*crouch),9);
  }
  if (id === 2 && flight < 1) {
    ctx.fillStyle = "#e85d6a";
    ctx.beginPath();
    ctx.arc(bob.x,bob.y,6,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(bob.x,bob.y,6,0,Math.PI);
    ctx.fill();
  }
  if (casting && flight === 1) drawBobber(ctx,bob,t-fishing.splash,dip);
  if (id === 2 && !casting && !caught) {
    // 매 프레임 오디오 시각에서 포획 위치를 구해 탭 전환 뒤에도 같은 시점에 맞춘다.
    const landing = createLanding();
    landing.add(0,mackerel,null,bob);
    landing.update(t-fishing.hook);
    for (const fish of landing.reeling(() => ({x,y}),t)) {
      ctx.save();
      ctx.translate(fish.x,fish.y);
      ctx.rotate(fish.a);
      drawFish(ctx,fish.sp,0,0,fish.len);
      ctx.restore();
    }
  }
}
