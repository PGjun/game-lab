import { fillLawn } from "@party/art"
import { getLang } from "@party/ui/lang"
import { iconImage } from "@party/ui"
import { Backpack, Bell, Coins, MousePointerClick, Package, PackageOpen, ShoppingBasket } from "lucide"
import { drawBoatBack, drawBoatFront } from "../../games/fish/src/boat"
import type { ShownBoat } from "../../games/fish/src/boatctl"
import { kindOf } from "../../games/fish/src/boats"
import { drawBug } from "../../games/fish/src/bugart"
import { cropArt, drawPlant, drawSeedPacket, drawWatering, WATER_ANIM_TIME } from "../../games/fish/src/gardenart"
import { NORTH_PIER, OLD_TREE, shoreToward } from "../../games/fish/src/island"
import { drawKid, type KidLook } from "../../games/fish/src/kid"
import { drawBench, drawCampfire } from "../../games/fish/src/plaza"
import { drawShop } from "../../games/fish/src/props"
import { drawNet, heldPose, holdItem } from "../../games/fish/src/sprites"
import { drawStash } from "../../games/fish/src/stashart"
import { drawGround, drawWaterStructures } from "../../games/fish/src/terrain"
import { BENCHES, CAMPFIRE, SHOP } from "../../games/fish/src/world"
import { bugCatch, stepCount, type Cue } from "../../games/fish/src/soundCues"
import { STEP } from "../../games/fish/src/crowd"
import { WALK_SPEED } from "../../games/fish/src/types"

export function previewWalk(interval: number, duration: number) {
  if (interval !== .23) return { interval, count: stepCount, speed: 132/(stepCount*interval) }
  const beat = Math.PI/(WALK_SPEED*STEP)
  return { interval: beat, count: Math.floor((duration-.24)/beat), speed: WALK_SPEED }
}

const beach = shoreToward({x:1560,y:4000},38)
const pier = NORTH_PIER.end
const butterfly = holdItem({bug:true,sp:0,size:5},2.28)
const icons = {
  open: Backpack, close: Backpack, click: MousePointerClick, buy: ShoppingBasket,
  sell: Coins, notice: Bell, chest: PackageOpen, chestClose: Package,
}
const images = new Map(Object.entries(icons).map(([name,node])=>[name,iconImage(node,"#62473e")]))

export function drawCue(ctx: CanvasRenderingContext2D, [key,name,ja,duration,interval]: Cue, t: number, stillBoat = false) {
  const {clientWidth:w,clientHeight:h} = ctx.canvas
  const scale = Math.min(devicePixelRatio,2)
  const fire = key==="fireA" || key==="fireB"
  const shop = key==="buy" || key==="sell"
  const center = key==="snow" ? {x:OLD_TREE.x,y:OLD_TREE.y+130} :
    key==="sand" ? beach : fire ? CAMPFIRE : shop ? SHOP.front :
    key==="deck" ? {x:pier.x+90,y:pier.y+48} :
    key==="boat" ? {x:pier.x+300+(stillBoat ? 0 : t*74)%1600,y:pier.y-180} : null
  const cx = center?.x ?? 0, cy = center?.y ?? 0
  const x0=Math.round(cx-w/2), y0=Math.round(cy-h/2)
  ctx.setTransform(scale,0,0,scale,-x0*scale,-y0*scale)
  if (center) {
    const cam = {scale:1,ox:-x0,oy:-y0,x0,y0,w,h}
    drawGround(ctx,cam,t)
    drawWaterStructures(ctx,cam,t)
  } else fillLawn(ctx,x0,y0,w,h)
  const walk = interval ? previewWalk(interval,duration) : null
  const walkTime = walk ? walk.count*walk.interval : 0
  const garden = key==="plant" || key==="water" || key==="harvest"
  const swing = key==="net" || key==="bug"
  const bend = key==="plant" || key==="harvest"
  const crouch = bend ? Math.max(0,Math.min(1,t/.18,(.6-t)/.2)) : 0
  const p = {x:cx,y:cy+12}
  const look: KidLook = {
    hair:2,eye:0,blush:0,shape:0,outfit:-1,hat:-1,
    look:{x:.85,y:crouch?.85:.2}, step:walk ? Math.PI*(t-.12)/walk.interval+Math.PI/2 : 0,
    stride:interval ? Math.max(0,Math.min(1,t*12,(walkTime+.04-t)*9)) : 0,
    crouch,reach:crouch,
  }
  if (walk) {
    p.x += walk.speed*(Math.min(t,walkTime)-walkTime/2)
    if (key==="sand") p.y-=44
  }
  if (fire) {
    for (const b of BENCHES) drawBench(ctx,b)
    drawCampfire(ctx,t)
    p.x-=51
  }
  if (shop) drawShop(ctx,t)
  if (key==="boat") {
    const boat: ShownBoat = {id:0,kind:0,owner:0,x:cx,y:cy+12,f:1,helm:0,riders:[],vx:stillBoat ? 0 : 74,vy:0,moving:!stillBoat}
    const spot=kindOf(boat).spots[0]
    drawBoatBack(ctx,boat,t)
    drawKid(ctx,{x:boat.x+spot.x,y:boat.y+spot.y},0,t,look)
    drawBoatFront(ctx,boat,t)
    return
  }
  if (swing) {
    p.x-=23
    if (t<.2 || key==="net") drawBug(ctx,0,p.x+45+Math.max(0,t-.19)*85,p.y-4-8*Math.sin(t*6),23,-.5,t*19)
    if (t<.38) look.heldItem = {oneHand:true,spread:11,handY:p.y-3,
      draw:(_,x,y)=>drawNet(ctx,{x,y},{x:1,y:-.2},t/.38)}
    if (key==="bug" && t>=bugCatch) look.heldItem=heldPose(ctx,p,{...butterfly,left:duration-t},"system-ui",false)
  }
  if (garden) {
    p.x-=24
    const plotX=p.x+(key==="water"?42:26), plotY=p.y+13
    ctx.fillStyle="#bd8759"
    ctx.beginPath()
    ctx.roundRect(plotX-24,plotY-17,48,33,9)
    ctx.fill()
    if (key==="harvest" && t>.34) {
      const lift=Math.min(1,(t-.34)/.27)
      drawPlant(ctx,cropArt[0],3,plotX-7*lift,plotY-18*lift,true)
    } else if (key!=="plant" || t>.31) {
      drawPlant(ctx,cropArt[0],key==="plant"?0:key==="water"?1:3,plotX,plotY)
    }
    if (key==="water" && t<WATER_ANIM_TIME) look.heldItem={oneHand:true,spread:12,handY:p.y-2,
      draw:(_,x,y)=>drawWatering(ctx,{x,y},t,false,false)}
    if (key==="plant" && t<.36) look.heldItem={oneHand:true,spread:9,handY:p.y+4+9*crouch,
      draw:(_,x,y)=>drawSeedPacket(ctx,0,x,y)}
  }
  if (key==="chest" || key==="chestClose") {
    p.x-=34
    const progress=Math.min(1,t/.15)
    const lift=13*Math.sin(Math.PI/2*(key==="chest" ? progress : 1-progress))
    ctx.save()
    ctx.translate(cx+22,p.y+16)
    // 기존 상자 그림을 이음새에서 나눠 뚜껑만 위로 연다.
    ctx.save()
    ctx.beginPath()
    ctx.rect(-30,-16,60,24)
    ctx.clip()
    drawStash(ctx,0,0,1)
    ctx.restore()
    ctx.fillStyle="#735039"
    ctx.fillRect(-23,-16-lift,46,lift)
    ctx.beginPath()
    ctx.rect(-30,-56,60,40-lift)
    ctx.clip()
    drawStash(ctx,0,-lift,1)
    ctx.restore()
  }
  drawKid(ctx,p,0,t,look)
  const image=images.get(key)
  if (!image?.naturalWidth) return
  const notice=key==="notice"
  const label=getLang()==="ja"?ja:name
  ctx.save()
  ctx.font="bold 13px system-ui"
  const width=ctx.measureText(label).width+52
  const k=Math.min(1,t/.1,(duration-t)/.16)
  ctx.globalAlpha=Math.max(0,k)
  ctx.translate(notice?x0+12:cx-width/2,notice?y0+12:cy-76+(key==="close"?t*30:7*(1-k)))
  ctx.fillStyle="#fff9ef"
  ctx.beginPath()
  ctx.roundRect(0,0,width,34,12)
  ctx.fill()
  ctx.drawImage(image,9,7,20,20)
  ctx.fillStyle="#62473e"
  ctx.fillText(label,36,22)
  ctx.restore()
}
