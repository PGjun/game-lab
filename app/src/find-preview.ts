import { applyTexts, getLang } from "@party/ui/lang";
import { drawFind, findLen } from "../../games/fish/src/findart";
import { FINDS } from "../../games/fish/src/finds";
import { PLAN } from "../../games/fish/src/isle/plan";
import { oval } from "../../games/fish/src/shiputil";
import { drawIsle } from "./isle-scene";

const lang = getLang();
const ja = lang === "ja";
const tx = ja ? {
  back:"← テスト一覧", title:"拾えるもののデザイン", palm:"ヤシの木 (冬はお休み)", rock:"岩場",
  again:"置き直す", added:"新しい拾いもの 10種", changed:"前からある拾いもの 10種",
  game:"ゲームの絵", ground:"地面での大きさ",
  orchard:"果樹園", sand:"砂浜", shore:"夜の水辺", pick:"を拾う",
  trySand:"砂浜に流れ着いたものをタップしてみよう。", tryRock:"岩のそばのフジツボやカメノテ、カニをタップしてみよう。",
} : {
  back:"← 테스트 목록", title:"줍는 것 디자인 시안", palm:"야자수 (겨울엔 안 나옴)", rock:"갯바위",
  again:"다시 놓기", added:"새 채집물 10종", changed:"기존 채집물 10종",
  game:"게임 그림", ground:"바닥에 놓인 크기",
  orchard:"과수원", sand:"모래사장", shore:"밤 물가", pick:" 줍기",
  trySand:"모래 위 채집물 여섯 가지를 눌러 주워 보세요.", tryRock:"바위 곁 따개비·거북손·게를 눌러 주워 보세요.",
};
applyTexts(document,tx);
document.title = tx.title;
const names = FINDS.map(f=>f.name[lang]);
/** 바닥에 놓인 크기 (크기 범위 가운데) */
const size = FINDS.map(f=>findLen((f.min+f.max)/2));
/** 여기부터 새로 넣은 것 */
const ADDED = 10;
const get = (id: string) => document.getElementById(id)!;

/** 왼쪽 큰 그림, 오른쪽 바닥(bg) 위 실제 크기 */
function compare(group: string, name: string, home: string, bg: string, length: number, id: number) {
  const card = document.createElement("section");
  card.className = "concept";
  const title = document.createElement("h2");
  const place = document.createElement("small");
  place.textContent = home;
  title.append(name,place);
  const pair = document.createElement("div");
  pair.className = "fish-preview-pair";
  for (const right of [false,true]) {
    const figure = document.createElement("figure");
    const caption = document.createElement("figcaption");
    const canvas = document.createElement("canvas");
    caption.textContent = right ? tx.ground : tx.game;
    const w = 160, h = 110;
    canvas.width = w*2;
    canvas.height = h*2;
    canvas.setAttribute("role","img");
    canvas.setAttribute("aria-label",name+" · "+caption.textContent);
    const c = canvas.getContext("2d")!;
    c.scale(2,2);
    c.translate(w/2,h/2);
    if (right) {
      c.fillStyle = bg;
      c.fillRect(-w/2,-h/2,w,h);
      oval(c,0,10,length*.49,4,"#48342435");
    }
    drawFind(c,id,0,0,right?length:94);
    figure.append(canvas,caption);
    pair.append(figure);
  }
  card.append(title,pair);
  get(group).append(card);
}
const HOME = {
  orchard:[tx.orchard,"#b4d67a"], beach:[tx.sand,"#f3dfae"], shore:[tx.shore,"#d8be8d"], palm:[tx.palm,"#f3dfae"], rock:[tx.rock,"#b3ab9d"],
} as const;
FINDS.forEach((f,id)=>compare(id >= ADDED ? "new-grid" : "old-grid",names[id],HOME[f.home][0],HOME[f.home][1],size[id],id));

const island = get("island") as HTMLCanvasElement;
const c = island.getContext("2d")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function drop(id:number, p:{x:number;y:number}, dx=0, dy=0) {
  return {id,x:p.x+dx,y:p.y+dy,taken:false};
}
const ROCK = PLAN.rocks[1], AT = { x: ROCK[0], y: ROCK[1] };
const locations = [
  { x:3200, y:1760, drops:[
    drop(11,{x:3120,y:1697}), drop(14,{x:3199,y:1705}), drop(15,{x:3280,y:1699}),
    drop(19,{x:3200,y:1753}),
    drop(16,{x:3155,y:1809}), drop(17,{x:3245,y:1805}),
  ] },
  { x:ROCK[0], y:ROCK[1], drops:[drop(12,AT,-70,-68),drop(13,AT,-8,-84),drop(12,AT,52,-76),drop(18,AT,-100,-22),drop(13,AT,-40,-92)] },
];
let index = 0;
function layout() {
  const {x,y} = locations[index];
  const dpr = devicePixelRatio || 1;
  const scale = Math.min(island.clientWidth/244,island.clientHeight/254,1.5);
  const w = island.clientWidth/scale, h = island.clientHeight/scale;
  const x0 = x-w/2, y0 = y-h/2, ox = -x0*scale, oy = -y0*scale;
  island.width = Math.round(island.clientWidth*dpr);
  island.height = Math.round(island.clientHeight*dpr);
  c.setTransform(scale*dpr,0,0,scale*dpr,ox*dpr,oy*dpr);
  return {scale,w,h,x0,y0,ox,oy};
}
let cam = layout();
function arrange() {
  cam = layout();
  get("spot").querySelectorAll("button").forEach(b=>b.remove());
  const {drops} = locations[index];
  const status = get("status");
  const count = () => drops.filter(d=>d.taken).length;
  status.textContent = [tx.trySand,tx.tryRock][index] + "  " + count()+" / "+drops.length;
  tabs.forEach((tab,i)=>tab.setAttribute("aria-pressed",String(index===i)));
  for(const item of drops) {
    if (item.taken) continue;
    const button = document.createElement("button");
    button.setAttribute("aria-label",names[item.id]+tx.pick);
    button.style.left = (item.x-cam.x0)*cam.scale+"px";
    button.style.top = (item.y-cam.y0)*cam.scale+"px";
    button.onclick = () => {
      item.taken = true;
      button.remove();
      status.textContent = names[item.id]+(ja?"を拾った！":" 줍기 완료!")+"  "+count()+" / "+drops.length;
    };
    get("spot").append(button);
  }
}
const tabs = ["sand-tab","rock-tab"].map(get);
tabs.forEach((tab,i)=>{ tab.onclick = () => { index=i; arrange(); }; });
get("reset").onclick = () => { for(const d of locations[index].drops) d.taken=false; arrange(); };
new ResizeObserver(arrange).observe(island);
function frame(ms:number) {
  const t = reduced.matches ? 0 : ms/1000;
  drawIsle(c,cam,t,{reducedMotion:reduced.matches});
  for(const d of locations[index].drops) {
    if(d.taken) continue;
    const length = size[d.id];
    oval(c,d.x,d.y+10,length*.49,4,"#48342435");
    drawFind(c,d.id,d.x,d.y,length);
    const flash = Math.max(0,Math.sin(t*2+d.x))**8;
    if(flash>0 && !reduced.matches){
      c.save();
      c.translate(d.x+12,d.y-12);
      c.scale(flash,flash);
      c.fillStyle="#fffef2";
      c.fill(new Path2D("M0 -7 Q1 -1 5 0 Q1 1 0 7 Q-1 1 -5 0 Q-1 -1 0 -7"));
      c.restore();
    }
  }
  requestAnimationFrame(frame);
}
arrange();
frame(0);
