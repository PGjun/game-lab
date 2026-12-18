// 빛나는 물고기 모습 후보 (시안 안에서만 그린다: 게임 물고기 그림 위에 효과를 얹는다)
import { drawFish } from "../../games/fish/src/fishart";
import { COLOR_PALETTES } from "../../games/fish/src/fishes";
import { t } from "../../games/fish/src/texts";

type Fx = "stars" | "glow" | "sheen" | "halo" | "rainbow" | "dust" | "prism" | "rays" | "glints" | "softHalo" | "softSheen" | "softPrism";
type Look = { name: string; fx: Fx[] };
const LOOKS: Look[] = [
  { name: "보통", fx: [] },
  { name: "A 반짝 별", fx: ["stars"] },
  { name: "B 빛 테두리", fx: ["glow"] },
  { name: "C 빛 훑기", fx: ["sheen"] },
  { name: "A+C", fx: ["stars", "sheen"] },
  { name: "A+B+C", fx: ["stars", "glow", "sheen"] },
  { name: "D 후광", fx: ["halo"] },
  { name: "E 무지개 테두리", fx: ["rainbow"] },
  { name: "F 금가루", fx: ["dust"] },
  { name: "G 오색 물결", fx: ["prism"] },
  { name: "H 빛줄기", fx: ["rays"] },
  { name: "I 몸 위 반짝", fx: ["glints"] },
  { name: "D+I", fx: ["halo", "glints"] },
  { name: "E+F", fx: ["rainbow", "dust"] },
  { name: "G+A", fx: ["prism", "stars"] },
  { name: "J 은은한 후광", fx: ["softHalo"] },
  { name: "K 은은한 윤기", fx: ["softSheen"] },
  { name: "J+K", fx: ["softHalo", "softSheen"] },
  { name: "L 은은한 오색 물결", fx: ["softPrism"] },
];
/** 직접 조합 칸에 고를 수 있는 효과 (글자는 위 후보 이름과 같다) */
const PARTS: [string, Fx][] = [
  ["A 반짝 별", "stars"], ["B 빛 테두리", "glow"], ["C 빛 훑기", "sheen"], ["D 후광", "halo"], ["E 무지개 테두리", "rainbow"],
  ["F 금가루", "dust"], ["G 오색 물결", "prism"], ["H 빛줄기", "rays"], ["I 몸 위 반짝", "glints"],
  ["J 은은한 후광", "softHalo"], ["K 은은한 윤기", "softSheen"], ["L 은은한 오색 물결", "softPrism"],
];
/** 고등어 · 고래상어 · 무지개 물고기 · 문어 */
const FISH = [13, 31, 32, 35];

const colorBox = document.querySelector<HTMLSelectElement>(".vs-color")!;
colorBox.add(new Option("보통 색", "0"));
for (let v = 1; v <= COLOR_PALETTES; v++) colorBox.add(new Option(t()[`v${v}` as "v1"], String(v)));

const mine = new Set<Fx>(["rainbow", "dust"]);
const mix = document.querySelector<HTMLElement>(".vs-mix")!;
for (const [name, fx] of PARTS) {
  const label = document.createElement("label");
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = mine.has(fx);
  box.onchange = () => (box.checked ? mine.add(fx) : mine.delete(fx));
  label.append(box, name);
  mix.append(label);
}

const off = document.createElement("canvas");
const octx = off.getContext("2d")!;
const sil = document.createElement("canvas");
const sctx = sil.getContext("2d")!;

/** 네 갈래 반짝이 */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

const rainbow = (ctx: CanvasRenderingContext2D, x0: number, x1: number, shift: number, a: number, s = 90, l = 65) => {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `hsla(${(i * 60 + shift) % 360} ${s}% ${l}% / ${a})`);
  return g;
};

function shinyFish(ctx: CanvasRenderingContext2D, sp: number, x: number, y: number, len: number, v: number, fx: Fx[], time: number) {
  const has = (f: Fx) => fx.includes(f);
  const k = 2;
  const w = Math.ceil(len * 1.4);
  const h = Math.ceil(len * 1.0);
  off.width = w * k;
  off.height = h * k;
  octx.setTransform(k, 0, 0, k, 0, 0);
  drawFish(octx, sp, w / 2, h / 2, len, v);

  // ---- 물고기 뒤 ----
  if (has("rays")) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 0.35);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, len * 0.75);
    g.addColorStop(0, "rgba(255,236,150,0.55)");
    g.addColorStop(1, "rgba(255,236,150,0)");
    ctx.fillStyle = g;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, len * 0.75, a - 0.13, a + 0.13);
      ctx.fill();
    }
    ctx.restore();
  }
  if (has("halo")) {
    const pulse = 0.75 + 0.25 * Math.sin(time * 2.2);
    const g = ctx.createRadialGradient(x, y, 0, x, y, len * 0.62);
    g.addColorStop(0, `rgba(255,244,190,${0.7 * pulse})`);
    g.addColorStop(1, "rgba(255,244,190,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, len * 0.62, len * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (has("softHalo")) {
    // D 보다 작고 옅게, 아주 느리게 숨 쉰다
    const pulse = 0.85 + 0.15 * Math.sin(time * 1.1);
    const g = ctx.createRadialGradient(x, y, len * 0.1, x, y, len * 0.52);
    g.addColorStop(0, `rgba(255,250,225,${0.42 * pulse})`);
    g.addColorStop(1, "rgba(255,250,225,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, len * 0.52, len * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (has("rainbow")) {
    // 물고기 모양을 무지개로 칠해 사방으로 조금씩 밀어 그린다 (테두리)
    sil.width = off.width;
    sil.height = off.height;
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.drawImage(off, 0, 0);
    sctx.globalCompositeOperation = "source-in";
    sctx.fillStyle = rainbow(sctx, 0, sil.width, time * 90, 1);
    sctx.fillRect(0, 0, sil.width, sil.height);
    sctx.globalCompositeOperation = "source-over";
    const d = Math.max(1, len * 0.025);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.drawImage(sil, x - w / 2 + Math.cos(a) * d, y - h / 2 + Math.sin(a) * d, w, h);
    }
  }

  // ---- 물고기 몸 위 (그림이 있는 곳에만) ----
  octx.globalCompositeOperation = "source-atop";
  if (has("sheen")) {
    const p = ((time * 0.45) % 1.6) - 0.3;
    const cx = p * w;
    const g = octx.createLinearGradient(cx - len * 0.25, 0, cx + len * 0.25, h * 0.3);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,240,0.75)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    octx.fillStyle = g;
    octx.fillRect(0, 0, w, h);
  }
  if (has("softSheen")) {
    // C 보다 옅고 넓게, 4초에 한 번 천천히 지나가고 쉰다
    const p = ((time % 4) / 2.6) * 1.6 - 0.3;
    if (p < 1.3) {
      const cx = p * w;
      const g = octx.createLinearGradient(cx - len * 0.35, 0, cx + len * 0.35, h * 0.2);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, "rgba(255,255,245,0.32)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      octx.fillStyle = g;
      octx.fillRect(0, 0, w, h);
    }
  }
  if (has("prism")) {
    octx.fillStyle = rainbow(octx, 0, w, time * 120, 0.35);
    octx.fillRect(0, 0, w, h);
  }
  if (has("softPrism")) {
    // G 보다 옅은 파스텔로, 더 느리게
    octx.fillStyle = rainbow(octx, 0, w, time * 45, 0.2, 60, 78);
    octx.fillRect(0, 0, w, h);
  }
  if (has("glints")) {
    octx.fillStyle = "#fffbe6";
    const spots = [[-0.2, -0.08], [0.05, -0.12], [0.2, 0.02], [-0.05, 0.06], [0.12, 0.1], [-0.28, 0.02]];
    spots.forEach(([sx, sy], i) => {
      const tw = Math.max(0, Math.sin(time * 4 + i * 2.1));
      if (tw > 0.1) star(octx, w / 2 + sx * len, h / 2 + sy * len, (0.02 + 0.035 * tw) * len);
    });
  }
  octx.globalCompositeOperation = "source-over";

  ctx.save();
  if (has("glow")) {
    ctx.shadowColor = "rgba(255, 226, 120, 0.95)";
    ctx.shadowBlur = Math.max(4, len * 0.12);
  }
  ctx.drawImage(off, x - w / 2, y - h / 2, w, h);
  ctx.restore();

  // ---- 물고기 앞 ----
  if (has("stars")) {
    ctx.fillStyle = "#fff6c8";
    const spots = [[-0.42, -0.28], [0.3, -0.34], [0.46, 0.18], [-0.18, 0.3]];
    spots.forEach(([sx, sy], i) => {
      const tw = Math.max(0, Math.sin(time * 3 + i * 1.7));
      if (tw > 0.05) star(ctx, x + sx * len, y + sy * len, (0.05 + 0.06 * tw) * len);
    });
  }
  if (has("dust")) {
    for (let i = 0; i < 7; i++) {
      const p = (time * 0.5 + i / 7) % 1;
      const sx = (((i * 37) % 11) / 10 - 0.5) * len * 0.8;
      ctx.globalAlpha = Math.sin(p * Math.PI);
      ctx.fillStyle = i % 2 ? "#ffe27a" : "#fff6c8";
      ctx.beginPath();
      ctx.arc(x + sx + Math.sin(time * 2 + i) * len * 0.03, y + len * 0.22 - p * len * 0.6, Math.max(1, len * 0.022), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function setup(c: HTMLCanvasElement, cellW: number, cellH: number, rows = LOOKS.length) {
  const dpr = devicePixelRatio || 1;
  const labelW = 110;
  const W = labelW + cellW * FISH.length;
  const H = cellH * rows;
  c.width = W * dpr;
  c.height = H * dpr;
  c.style.width = `${W}px`;
  c.style.height = `${H}px`;
  const ctx = c.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, W, H, labelW, cellW, cellH };
}

const big = setup(document.querySelector<HTMLCanvasElement>(".vs-big")!, 150, 100);
const small = setup(document.querySelector<HTMLCanvasElement>(".vs-small")!, 80, 44);
const mineBig = setup(document.querySelector<HTMLCanvasElement>(".vs-mine-big")!, 150, 100, 1);
const mineSmall = setup(document.querySelector<HTMLCanvasElement>(".vs-mine-small")!, 80, 44, 1);

function draw(s: typeof big, len: number, time: number, looks = LOOKS) {
  const { ctx, W, H, labelW, cellW, cellH } = s;
  ctx.clearRect(0, 0, W, H);
  const v = Number(colorBox.value);
  looks.forEach((look, r) => {
    ctx.fillStyle = r % 2 ? "#d6e9ee" : "#cfe3e8";
    ctx.fillRect(0, r * cellH, W, cellH);
    ctx.fillStyle = "#62473e";
    ctx.font = "13px system-ui";
    ctx.textBaseline = "middle";
    ctx.fillText(look.name, 8, r * cellH + cellH / 2);
    FISH.forEach((sp, i) => shinyFish(ctx, sp, labelW + cellW * i + cellW / 2, r * cellH + cellH / 2, len, v, look.fx, time + i * 0.4));
  });
}

function frame(now: number) {
  const time = now / 1000;
  draw(big, 96, time);
  draw(small, 48, time);
  const picked: Look = { name: PARTS.filter(([, fx]) => mine.has(fx)).map(([n]) => n[0]).join("+") || "보통", fx: [...mine] };
  draw(mineBig, 96, time, [picked]);
  draw(mineSmall, 48, time, [picked]);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
