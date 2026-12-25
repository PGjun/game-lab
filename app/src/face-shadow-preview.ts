import { getLang } from "@party/ui/lang";
import { BODY_SHADOW_ALPHA, drawKid, HEAD_DY } from "../../games/fish/src/kid";
import { drawGround } from "../../games/fish/src/terrain";
import { CAMPFIRE } from "../../games/fish/src/world";

const ja = getLang() === "ja";
document.documentElement.lang = ja ? "ja" : "ko";
document.title = document.querySelector("h1")!.textContent = ja ? "広場で見る顔の影" : "광장에서 보는 얼굴 그림자";
document.querySelector("p")!.textContent = ja ? "上はゲーム表示、下は拡大。右の影の濃さを調整できます。" : "위는 게임 배율, 아래는 확대 보기예요. 오른쪽 시안의 그림자 농도를 조절해 보세요.";
document.querySelector("span")!.textContent = ja ? "C の影" : "C 그림자 농도";
const input = document.querySelector("input")!;
const heading = document.createElement("h3");
heading.textContent = ja ? "顔の輪郭を見やすくする3案" : "얼굴 경계를 살리는 세 가지 방법";
const alternatives = document.createElement("section");
document.querySelector("main")!.append(heading, alternatives);
const names = ja ? ["細い輪郭", "柔らかい影", "明るい肌色"] : ["얇은 외곽선", "부드러운 그림자", "분홍빛 피부"];
const comparison = document.createElement("section");
comparison.id = "soft";
const softTitle = document.createElement("h3");
softTitle.textContent = ja ? "柔らかい影の範囲" : "부드러운 그림자 범위 비교";
const control = document.querySelector("label")!.cloneNode(true) as HTMLLabelElement;
control.querySelector("span")!.textContent = ja ? "G・H の濃さ" : "G·H 그림자 농도";
const strength = control.querySelector("input")!;
strength.max = "100";
strength.value = String(BODY_SHADOW_ALPHA * 100);
document.querySelector("main")!.append(softTitle, comparison, control);
names.push(...(ja ? ["顔 40%", "顔のみ", "全身"] : ["얼굴 40%", "얼굴만", "전신"]));

const panels = ["A", "B", "C", "D", "E", "F", "E", "G", "H"].map((letter, index) => {
  const card = document.createElement("article");
  [document.querySelector("section")!, alternatives, comparison][Math.floor(index / 3)].append(card);
  const title = document.createElement("h2");
  const views = [1.5, 5].map(scale => {
    const canvas = document.createElement("canvas");
    card.append(canvas);
    return { canvas, scale };
  });
  card.prepend(title);
  return (alpha = 0) => {
    title.textContent = letter + " · " + (names[index - 3] ?? (alpha ? alpha + "%" : ja ? "元の顔" : "원본"))
      + (index >= 7 ? " " + alpha + "%" : "")
      + (letter === "H" && alpha === BODY_SHADOW_ALPHA * 100 ? (ja ? "（ゲーム内）" : " (인게임)") : "");
    for (const { canvas, scale } of views) {
      const dpr = devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = scale === 5 ? 276 : 174;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext("2d")!;
      const zoom = scale === 5 ? Math.min(scale, width / 42) : scale;
      const w = width / zoom, h = height / zoom;
      const x0 = CAMPFIRE.x - w / 2, y0 = CAMPFIRE.y + 110 - h / 2;
      ctx.scale(zoom * dpr, zoom * dpr);
      ctx.translate(-x0, -y0);
      drawGround(ctx, { ox: -x0 * zoom, oy: -y0 * zoom, x0, y0, w, h, scale: zoom }, 0);
      for (const i of scale === 5 || w < 140 ? [0] : [-1, 0, 1]) {
        const x = CAMPFIRE.x + i * 52, y = CAMPFIRE.y + 118;
        const hy = y + HEAD_DY;
        // 시안의 기본 둥근 얼굴(반지름 15) 뒤에만 그린다.
        if (letter === "D") {
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, hy, 15.7, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(196, 105, 72, 0.34)";
          ctx.fill();
          ctx.restore();
        }
        const color = i === 0 ? 0 : i + 3;
        const look = {
          faceSkin: letter === "F" ? "#ffe6de" : undefined,
          faceShadowAlpha: letter === "B" || letter === "C" ? alpha / 100 : 0,
          softShadowAlpha: letter === "E" ? 0.4 : letter === "G" ? alpha / 100 : 0,
          bodyShadowAlpha: letter === "H" ? alpha / 100 : 0,
          hair: [1, 0, 2][i + 1], eye: 0, blush: 0, shape: 0,
          outfit: -1, hat: -1, step: 0, stride: 0, look: { x: 0, y: 1 },
        };
        drawKid(ctx, { x, y }, color, 0, look);
      }
    }
  };
});
function update() {
  document.querySelector("output")!.value = input.value + "%";
  panels[2](Number(input.value));
}
input.oninput = update;
function updateSoft() {
  control.querySelector("output")!.value = strength.value + "%";
  panels[7](Number(strength.value));
  panels[8](Number(strength.value));
}
strength.oninput = updateSoft;
function render() {
  panels[0](0);
  panels[1](5);
  for (const draw of panels.slice(3, 7)) draw();
  updateSoft();
  update();
}
window.addEventListener("resize", render);
render();
