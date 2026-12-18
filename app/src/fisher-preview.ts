import { drawBoatShop } from "../../games/fish/src/boatshop";
import { BOATMAN } from "../../games/fish/src/boats";
import { drawKid } from "../../games/fish/src/kid";

function drawFisher(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  function oval(x: number, y: number, w: number, h: number, color: string, angle = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  function patch(x: number, y: number, w: number, h: number, r: number, color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  const navy = "#345875";
  const gold = "#f6b546";
  const head = drawKid(ctx, { x: 0, y: 0 }, 5, 0.8, {
    look: { x: 0, y: 0.6 }, hair: 6, eye: 10, blush: 1, shape: 0,
    faceSkin: "#f2bc90", outfit: -1, hat: -1, step: 0, stride: 0,
    draft: {
      top: navy, sleeve: navy, legs: "#674c40",
      deco(ctx, x, top) {
        ctx.save();
        ctx.translate(x, top);
        patch(-9, 5, 18, 11, 3, gold);
        for (const side of [-1, 1]) {
          patch(side * 5.5 - 1.5, 0, 3, 8, 1, gold);
          oval(side * 5.5, 6.2, 0.95, 0.95, "#925337");
        }
        patch(-4.8, 8, 9.6, 6, 2, "#df8736");
        patch(-4.8, 8, 9.6, 1.6, 0.8, "#ffda78");
        ctx.restore();
      },
    },
  });
  ctx.translate(head.x, head.y);
  // 턱 양옆에서 가운데로 모이는 짧은 수염
  const hair = "#69534a";
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.moveTo(-13.5, 5);
  ctx.bezierCurveTo(-8, 11.5, 8, 11.5, 13.5, 5);
  ctx.quadraticCurveTo(12, 13, 6, 14);
  ctx.quadraticCurveTo(0, 18.5, -6, 14);
  ctx.quadraticCurveTo(-12, 13, -13.5, 5);
  ctx.fill();

  // 뒤로 빗어 넘긴 옆머리와 희끗한 구레나룻
  for (const side of [-1, 1]) {
    oval(side * 5, -2.1, 2.6, 0.85, "#624235", side * 0.18);
    ctx.save();
    ctx.scale(side, 1);
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(6, -11);
    ctx.quadraticCurveTo(17, -14, 16.4, -3);
    ctx.quadraticCurveTo(18, 1, 15, 5);
    ctx.lineTo(13, 7);
    ctx.quadraticCurveTo(12, 3, 12, -2);
    ctx.quadraticCurveTo(8, -4, 6, -11);
    ctx.fill();
    ctx.fillStyle = "#b6a499";
    ctx.beginPath();
    ctx.moveTo(12, -2);
    ctx.quadraticCurveTo(15, -1, 15.5, 2);
    ctx.quadraticCurveTo(14, 2, 13, 7);
    ctx.quadraticCurveTo(11.5, 3, 12, -2);
    ctx.fill();
    ctx.restore();
  }

  // 둥근 선원 모자와 짧은 챙
  oval(0, -14, 15, 8.5, "#477796");
  patch(-14, -15, 28, 6, 2, navy);
  oval(-1, -9.5, 14, 2.5, "#29465b");
  oval(-1, -10.3, 14, 2, navy);
  oval(-1, -15.6, 4, 2.6, gold);
  oval(3.5, -16.5, 1, 1.9, gold, 0.7);
  oval(3.5, -14.7, 1, 1.9, gold, -0.7);
  oval(-2.9, -16, 0.55, 0.55, navy);
  ctx.restore();
}

const detail = document.querySelector<HTMLCanvasElement>("#detail")!.getContext("2d")!;
detail.fillStyle = "#dcefe9";
detail.fillRect(0, 0, 640, 400);
drawFisher(detail, 320, 276, 5.9);

const scene = document.querySelector<HTMLCanvasElement>("#scene")!.getContext("2d")!;
scene.scale(2, 2);
scene.fillStyle = "#f6dfad";
scene.fillRect(0, 0, 320, 210);
scene.save();
scene.translate(185 - BOATMAN.x, 129 - BOATMAN.y);
drawBoatShop(scene, 0.8, () => drawFisher(scene, BOATMAN.x, BOATMAN.y, 1));
scene.restore();
drawKid(scene, { x: 70, y: 161 }, 0, 0.8, {
  look: { x: 0.7, y: 0 }, hair: 2, eye: 0, blush: 0, shape: 0,
  outfit: -1, hat: -1, step: 0, stride: 0,
});
