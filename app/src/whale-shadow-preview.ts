// 큰 물고기 그림자 후보: 게임 그림자(sprites.ts 의 drawShadow)를 그대로 그리고, 예전 길이(62에서 멈춤)에 배율을 곱해 비교한다. 게임은 살짝 1.15배 (types.ts 의 shadowLen). E는 골라 노리기 쉬워 되돌렸다
import { drawKid } from "../../games/fish/src/kid";
import { drawShadow } from "../../games/fish/src/sprites";
import { shadowLen, type Shadow } from "../../games/fish/src/types";

type Row = { name: string; fish: { label: string; sp: number; size: number; k?: number; fat?: number }[] };
const SHARK = { label: "상어 250cm", sp: 29, size: 250 };
const ROWS: Row[] = [
  { name: "예전 (2m 넘으면 모두 62)", fish: [{ label: "고등어 35cm", sp: 13, size: 35 }, { label: "참치 150cm", sp: 20, size: 150 }, SHARK, { label: "고래상어 700cm", sp: 31, size: 700 }] },
  { name: "A 1.5배", fish: [SHARK, { label: "고래상어", sp: 31, size: 700, k: 1.5 }] },
  { name: "B 2배", fish: [SHARK, { label: "고래상어", sp: 31, size: 700, k: 2 }] },
  { name: "C 2.5배", fish: [SHARK, { label: "고래상어", sp: 31, size: 700, k: 2.5 }] },
  { name: "D 2배 + 통통", fish: [SHARK, { label: "고래상어", sp: 31, size: 700, k: 2, fat: 1.35 }] },
  { name: "E 크기 따라 (4m 1.6배 → 10m 2.4배)", fish: [SHARK, { label: "4m", sp: 31, size: 400, k: 1.6 }, { label: "10m", sp: 31, size: 1000, k: 2.4 }] },
];

/** 살짝 큰 후보: 4m 넘으면 크기와 상관없이 예전 끝 크기(62)의 몇 배 (멀리서 골라 노리기 어렵게) */
const SLIGHT = (k: number): Row => ({
  name: `살짝 ${k}배${k === 1.15 ? " (게임)" : ""}`,
  fish: [SHARK, { label: "고래상어", sp: 31, size: 700, k }, { label: "악마가오리", sp: 45, size: 550, k }],
});
ROWS.splice(1, ROWS.length - 1, ROWS[ROWS.length - 1], ...[1.1, 1.15, 1.2, 1.3].map(SLIGHT));
ROWS[1].name = "E (4m 1.6배 → 10m 2.4배, 되돌림)";

/** 예전 그림자 길이 (모두 62에서 멈춤) */
const oldLen = (size: number) => Math.min(62, 14 + Math.sqrt(size) * 3.4);

const canvas = document.querySelector<HTMLCanvasElement>(".ws-stage")!;
const W = 720;
const ROW_H = 150;
const H = ROW_H * ROWS.length;
const dpr = devicePixelRatio || 1;
canvas.width = W * dpr;
canvas.height = H * dpr;
canvas.style.width = `${W}px`;
canvas.style.height = `${H}px`;
const ctx = canvas.getContext("2d")!;

function frame(now: number) {
  const t = now / 1000;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ROWS.forEach((row, r) => {
    const top = r * ROW_H;
    ctx.fillStyle = r % 2 ? "#6fb7c9" : "#74bccd";
    ctx.fillRect(0, top, W, ROW_H);
    ctx.fillStyle = "#24525e";
    ctx.font = "bold 13px system-ui";
    ctx.fillText(row.name, 10, top + 18);
    // 크기 비교용 사람 (게임 배율 그대로)
    drawKid(ctx, { x: 40, y: top + ROW_H - 30 }, 3, t, {
      look: { x: 0, y: 1 }, hair: 2, eye: 0, blush: 0, shape: 0, outfit: -1, hat: -1, step: 0, stride: 0,
    });
    let x = 100;
    row.fish.forEach((f, i) => {
      const len = oldLen(f.size) * (f.k ?? 1);
      // drawShadow 는 게임 길이(shadowLen)로 그리니, 보려는 길이가 되게 늘이고 줄인다
      const k = len / shadowLen(f.size);
      x += len * 0.68;
      const y = top + ROW_H / 2 + 6;
      const s: Shadow = { key: `${r}:${i}`, n: i * 1.3, sp: f.sp, size: f.size, zone: "open", x, y, tx: x + 100, ty: y, alpha: 1, left: 9 };
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(k, k * (f.fat ?? 1));
      ctx.translate(-x, -y);
      drawShadow(ctx, s, t);
      ctx.restore();
      ctx.fillStyle = "#24525e";
      ctx.font = "12px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(f.label, x, top + ROW_H - 10);
      ctx.textAlign = "left";
      x += len * 0.68 + 30;
    });
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
