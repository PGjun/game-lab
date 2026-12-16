import { drawFlowers, fillLawn } from "@party/art";
import { getLang } from "@party/ui/lang";
import { drawKid } from "../../games/fish/src/kid";
import { drawBoulder } from "../../games/fish/src/landmarks";
import { drawTree } from "../../games/fish/src/props";
import { drawGround } from "../../games/fish/src/terrain";
import { sampleTree } from "./nature-trees";

const ja = getLang() === "ja";
document.documentElement.lang = ja ? "ja" : "ko";
document.querySelector("a")!.textContent = ja ? "← テスト一覧" : "← 테스트 목록";
document.title = document.querySelector("h1")!.textContent = ja ? "北の分かれ道の草花" : "광장 북쪽 길의 자연 장식";
document.querySelector("p")!.textContent = ja ? "下の絵を押して、飾りを置いたり外したりできます。" : "아래 그림을 눌러 장식을 놓거나 빼 보세요.";
const names = ja ? ["花の茂み","シダ","切り株","キノコ","苔むした岩","ススキ","丸太","野いちご"]
  : ["꽃덤불","고사리","그루터기","버섯 무리","이끼 바위","억새","쓰러진 통나무","산딸기"];
const scene = document.querySelector("#scene") as HTMLCanvasElement;
scene.setAttribute("aria-label", document.title);
const visible = names.map(() => true);

function decoration(c: CanvasRenderingContext2D, id: number, x: number, y: number) {
  c.save();
  c.translate(x, y);
  function oval(x: number, y: number, w: number, h: number, color: string, angle = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    c.fill();
  }
  function stem(x: number, y: number, dx: number, dy: number, color: string, width: number) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x,y);
    c.lineTo(dx,dy);
    c.stroke();
  }
  const dark = "#569648", green = "#6fbf4f", light = "#8fd06a";
  const bark = "#93603c", wood = "#e5b478";
  oval(2, 0, [30,18,19,17,24,16,29,21][id], 5, "rgba(70,50,20,.18)");
  switch (id) {
    case 0:
      for (const [u,v,r] of [[-17,-10,12],[0,-16,17],[18,-9,13]]) {
        oval(u,v,r,r,dark);
        oval(u-1,v-3,r-1,r-2,green);
        oval(u-4,v-7,r*.53,r*.37,light);
      }
      drawFlowers(c, [[-19,-12],[-3,-23],[7,-9],[20,-15]].map(([x,y],i) =>
        ({x,y,c:i%2 ? "#ffd1e3" : "#fff9ee",s:.8})));
      break;
    case 1:
      for (const a of [-1.15,.95,-.18,-.72,.48]) {
        c.save();
        c.rotate(a);
        const h = Math.abs(a) < .3 ? 26 : 20;
        stem(0,0,0,-h,dark,1.6);
        for (const side of [-1,1]) for (let j=0;j<3;j++)
          oval(side*3,-h+4+j*5,2,5,j===2 ? dark : "#69ac50",side*.85);
        oval(0,-h,2.4,5,green);
        c.restore();
      }
      break;
    case 2:
      for (const side of [-1,1]) stem(side*10,-9,side*17,-1,bark,7);
      c.fillStyle = bark;
      c.fillRect(-14,-20,28,18);
      oval(0,-2,14,5,bark);
      stem(-9,-13,-9,-3,"#b57a49",3);
      oval(0,-20,14,7,"#ad7143");
      oval(0,-20,12,5.5,wood);
      oval(0,-20,7,3,"#cb9054");
      oval(0,-20,5,2,wood);
      oval(13,-17,3,7,green,.8);
      oval(8,-16,2.5,5,light,-.5);
      break;
    case 3:
      for (const [u,v,s] of [[0,-4,1],[-11,1,.68],[10,2,.55]]) {
        oval(u,v-6*s,4*s,8*s,"#fff1d2");
        oval(u,v-13*s,10*s,7*s,"#dc7054");
        oval(u-3*s,v-15*s,2*s,2*s,"#fff1d2");
        oval(u+4*s,v-13*s,1.5*s,1.5*s,"#fff1d2");
      }
      break;
    case 4:
      drawBoulder(c,{x:-5,y:-10,r:19});
      drawBoulder(c,{x:14,y:-4,r:9});
      oval(-10,-25,10,4,dark,-.2);
      oval(-17,-22,5,4,green);
      oval(-7,-27,7,3,green);
      oval(1,-24,4,2.5,green);
      break;
    case 5:
      for (const [u,v] of [[-14,-22],[-6,-32],[4,-28],[14,-25]]) {
        stem(u*.25,0,u,v,"#91a747",2);
        oval(u,v,3,9,"#fff1b7",u/30);
      }
      for (const u of [-12,-5,4,11]) oval(u,-7,3,11,u>0 ? green : dark,u/12);
      break;
    case 6:
      stem(-9,-15,-13,-25,bark,6);
      stem(-20,-14,19,-8,bark,18);
      stem(-22,-17,18,-11,"#b57a49",5);
      oval(19,-8,6,9,"#b57a49");
      oval(20,-8,5,7,wood);
      oval(20,-8,2,4,"#c78c52");
      oval(-19,-22,8,3,dark);
      oval(-15,-24,6,3,green);
      break;
    case 7:
      for (const u of [-15,0,15]) {
        oval(u,-11,6,11,dark,u/15);
        oval(u*.63,-8,6,10,green,-u/15);
      }
      for (const [u,v] of [[-12,-8],[5,-14],[12,-6]]) {
        for (const dx of [-2,2]) oval(u+dx,v,2.6,2.6,"#eb635b");
        oval(u,v+3,2.6,2.6,"#d74d48");
        oval(u,v-2,3,1.6,light);
      }
  }
  c.restore();
}

function surface(canvas: HTMLCanvasElement, w: number, h: number) {
  const ratio = canvas.clientWidth * devicePixelRatio / w;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const c = canvas.getContext("2d")!;
  c.scale(ratio,ratio);
  return c;
}

const treeNames = ja ? ["ケヤキ","シラカバ","シダレヤナギ","ポプラ","桜","クロマツ"]
  : ["느티나무","자작나무","수양버들","포플러","벚나무","해송"];
document.querySelector("#tree-title")!.textContent = ja ? "木を選ぶ · もう一度押すと元に戻ります" : "나무 선택 · 한 번 더 누르면 원래 소나무로 돌아가요";
document.querySelector("#ground-title")!.textContent = ja ? "草花と小物" : "풀과 작은 장식";
let selected = 0;
const treeButtons = treeNames.map((name,i) => {
  const button = document.createElement("button");
  button.append(document.createElement("canvas"), (i+1) + " · " + name);
  document.querySelector("#trees")!.append(button);
  button.onclick = () => {
    selected = selected === i ? -1 : i;
    render();
  };
  return button;
});
const buttons = names.map((name,i) => {
  const button = document.createElement("button");
  button.append(document.createElement("canvas"), String.fromCharCode(65+i) + " · " + name);
  document.querySelector("#ground")!.append(button);
  button.onclick = () => {
    visible[i] = !visible[i];
    render();
  };
  return button;
});
document.querySelectorAll("nav button").forEach((button,i) => {
  button.textContent = (ja ? ["小物を外す","小物を置く"] : ["작은 장식 빼기","작은 장식 놓기"])[i];
  button.addEventListener("click", () => {
    visible.fill(i === 1);
    render();
  });
});

function render() {
  const w = 528, h = 252, x0 = 736, y0 = 704;
  const c = surface(scene,w,h);
  c.translate(-x0,-y0);
  drawGround(c,{x0,y0,w,h,scale:scene.clientWidth/w,ox:0,oy:0},0);
  drawTree(c,{x:selected < 0 ? 1210 : 1230,y:788,kind:1,s:.9},0);
  for (const [x,y] of [[784,805],[1240,824]]) {
    if (selected < 0) drawTree(c,{x,y,kind:1,s:.9},0);
    else sampleTree(c,selected,Math.min(x,1180),y+25);
  }
  drawKid(c,{x:1000,y:856},0,0,{hair:0,eye:0,blush:0,shape:0,outfit:-1,hat:-1,step:0,stride:0,look:{x:0,y:1}});
  const spots = [[0,917,837],[1,822,854],[2,866,908],[3,902,918],[4,1090,824],
    [5,1132,814],[6,1175,900],[7,1057,905],[1,1213,908],[3,764,850],[7,802,925]];
  for (const [i,x,y] of spots) if (visible[i]) decoration(c,i,x,y);
  treeButtons.forEach((button,i) => {
    button.setAttribute("aria-pressed",String(selected===i));
    const card = surface(button.querySelector("canvas")!,168,122);
    fillLawn(card,0,0,168,122);
    sampleTree(card,i,61,108);
    drawKid(card,{x:126,y:92},0,0,{hair:0,eye:0,blush:0,shape:0,outfit:-1,hat:-1,step:0,stride:0,look:{x:0,y:1}});
  });
  buttons.forEach((button,i) => {
    button.setAttribute("aria-pressed",String(visible[i]));
    const card = surface(button.querySelector("canvas")!,90,54);
    fillLawn(card,0,0,90,54);
    decoration(card,i,45,44);
  });
}
window.addEventListener("resize",render);
render();
