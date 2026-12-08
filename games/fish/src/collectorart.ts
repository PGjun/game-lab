import { drawKid } from "./kid";

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fill();
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function notebook(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x - 3.2, y - 3.5);
  ctx.rotate(-0.13);
  rounded(ctx, -4.8, -6.3, 10, 13, 1.6, "#8e5448");
  rounded(ctx, -3.1, -5.6, 8.8, 11.6, 1.3, "#f7e1ad");
  rounded(ctx, -4.8, -6.6, 9.9, 11.6, 1.5, "#ad6d54");
  oval(ctx, 0.5, -1.5, 1.65, 2.65, "#eac98a", 0.55);
  ctx.restore();
}

export function drawCollector(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const head = drawKid(ctx, { x: 0, y: 0 }, 5, 0.8, {
    look: { x: 0, y: 0.65 }, hair: 1, eye: 1, blush: 1, shape: 0,
    outfit: -1, hat: -1, step: 0, stride: 0,
    draft: {
      top: "#638d80", sleeve: "#6f9a89", legs: "#6e594e",
      deco(ctx, x, top) {
        // 스카프 매듭과 어깨 가방 끈
        ctx.strokeStyle = "#b3805c";
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(x + 7, top + 1);
        ctx.lineTo(x - 7, top + 13);
        ctx.stroke();
        rounded(ctx, x - 11, top + 9, 8, 7.5, 2, "#aa7656");
        rounded(ctx, x - 11, top + 9, 8, 3, 1.4, "#c9986a");
        oval(ctx, x - 6.7, top + 12, 0.8, 0.8, "#efd096");
        rounded(ctx, x - 4.5, top + 0.5, 9, 3.5, 1.7, "#e9b964");
        oval(ctx, x + 3, top + 4.3, 2.1, 1.45, "#dca251", 0.6);
      },
    },
    heldItem: { spread: 5, handY: 5, oneHand: true, draw: (_bob, rightX, rightY) => notebook(ctx, rightX, rightY) },
  });

  ctx.translate(head.x, head.y);
  ctx.fillStyle = "#865741";
  ctx.beginPath();
  ctx.moveTo(0, 7.5);
  ctx.bezierCurveTo(-2.5, 5.3, -4.4, 10.1, -7.1, 7.7);
  ctx.quadraticCurveTo(-6.2, 12.5, 0, 9.6);
  ctx.quadraticCurveTo(6.2, 12.5, 7.1, 7.7);
  ctx.bezierCurveTo(4.4, 10.1, 2.5, 5.3, 0, 7.5);
  ctx.fill();

  // 페도라: 넓게 휜 챙, 가운데가 살짝 눌린 윗부분, 올리브색 띠.
  oval(ctx, 0, -11.6, 18.4, 4.6, "#6d5046", -0.06);
  oval(ctx, 0, -12.4, 18, 3.9, "#936d54", -0.06);
  ctx.fillStyle = "#a47b5f";
  ctx.beginPath();
  ctx.moveTo(-12.4, -12.6);
  ctx.quadraticCurveTo(-11.4, -20.5, -9.3, -23.4);
  ctx.quadraticCurveTo(-7.1, -25.5, -2, -23.7);
  ctx.quadraticCurveTo(1, -22.3, 5.6, -24.2);
  ctx.quadraticCurveTo(10.5, -25.6, 11.8, -20.3);
  ctx.lineTo(13, -13);
  ctx.quadraticCurveTo(0, -8.2, -12.4, -12.6);
  ctx.fill();
  ctx.fillStyle = "#566850";
  ctx.beginPath();
  ctx.moveTo(-11.7, -16.4);
  ctx.quadraticCurveTo(0, -12.3, 12.4, -16.7);
  ctx.lineTo(13, -13);
  ctx.quadraticCurveTo(0, -8.2, -12.4, -12.6);
  ctx.fill();
  oval(ctx, 8.3, -13.9, 1.75, 1, "#ebc378", -0.22);

  ctx.strokeStyle = "#b38a48";
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(-8.2, 2.7);
  ctx.bezierCurveTo(-14, 8, -13.5, 15, -7, 18.5);
  ctx.stroke();
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.ellipse(-4.9, 1, 3.8, 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawBriefcase(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  oval(ctx, 0, 0, 21, 3.2, "rgba(60,43,31,0.18)");

  // 몸통 위에 올라오는 손잡이와 살짝 보이는 가방 옆면.
  ctx.strokeStyle = "#795443";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-7, -28, 13, 9.5, 3);
  ctx.stroke();
  rounded(ctx, -19, -22, 39, 21.5, 4, "#795443");
  rounded(ctx, -20, -22, 35.5, 20.5, 3.5, "#ac7853");
  rounded(ctx, -20, -22, 35.5, 11.7, 3.5, "#bf8d63");

  for (const strap of [-13, 6]) {
    rounded(ctx, strap, -21.8, 3.8, 20.2, 1.1, "#966449");
    rounded(ctx, strap - 0.4, -13.2, 4.6, 3.6, 0.8, "#efc47f");
    rounded(ctx, strap + 0.9, -12.5, 2, 1.5, 0.4, "#996842");
  }
  ctx.restore();
}

