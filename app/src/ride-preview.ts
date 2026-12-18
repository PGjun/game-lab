import { drawFlowers, fillLawn, makeFlowers } from "@party/art";
import { kidColors } from "../../games/fish/src/kid";
import { drawFace, drawHead } from "../../games/fish/src/kidface";
import { hairBack, hairFront } from "../../games/fish/src/kidhair";

const lawn = document.createElement("canvas");
lawn.width = 320;
lawn.height = 112;
const ground = lawn.getContext("2d")!;
fillLawn(ground, 0, 0, 320, 112);
drawFlowers(ground, makeFlowers(-20, -20, 360, 152, 24));

const ink = "#503c40";
const pants = "#8a6a52";
const steel = "#788693";
const [shirt, hair] = kidColors(0);
const skin = "#ffe2cc";

const capyBody = new Path2D("M-42 -20 Q-42 -42 -20 -42 L14 -42 Q31 -40 29 -20 Q28 -6 12 -6 L-23 -6 Q-42 -6 -42 -20Z");
const capyHead = new Path2D("M7 -28 Q7 -50 23 -50 Q42 -50 51 -39 Q56 -33 55 -23 Q54 -15 45 -15 L24 -15 Q7 -15 7 -28Z");
const nose = new Path2D("M34 -48 Q45 -46 51 -39 Q54 -35 54 -32 Q47 -29 39 -31 Q31 -34 34 -48Z");
const mouth = new Path2D("M47 -31 L47 -23 Q44 -20 40 -22 M47 -23 Q49 -21 51 -22");

function scene(canvas: HTMLCanvasElement, index: number) {
  const ctx = canvas.getContext("2d")!;
  ctx.lineCap = ctx.lineJoin = "round";
  function oval(x: number, y: number, w: number, h: number, color: string, tilt = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, tilt, 0, Math.PI * 2);
    ctx.fill();
  }
  function line(color: string, width: number, ...points: number[]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.stroke();
  }

  // 엉덩이를 기준으로 상체와 앞으로 뻗은 두 손을 그린다.
  function rider(x: number, y: number, grip: number, height: number, saddle = false) {
    const head = y - 28;
    hairBack(ctx, x, head, 2, hair);
    if (!saddle) {
      line(shirt, 5, x + 6, y - 10, grip + 4, height - 2);
      oval(grip + 4, height - 2, 2.6, 2.6, skin);
    }
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.roundRect(x - 9, y - 15, 18, 16, 6);
    ctx.fill();
    ctx.fillStyle = "#fffaf2";
    ctx.fill(new Path2D(`M${x - 4} ${y - 15} l4 4 4 -4Z`));
    if (saddle) {
      line(shirt, 4.5, x + 7, y - 12, x + 10, y - 7, x + 14, y - 7);
      oval(x + 14, y - 7, 2.6, 2.6, skin);
    }
    line(shirt, 5, x - 6, y - 10, x - 3, y - 5, grip - 4, height + 2);
    oval(grip - 4, height + 2, 2.7, 2.7, skin);
    drawHead(ctx, x, head, 0, skin);
    hairFront(ctx, x, head, 2, hair);
    drawFace(ctx, x, head + 2, { x: .8, y: .5 }, 0, 0);
  }

  function drawSaddle(x: number, y: number, blanket: string) {
    ctx.save();
    ctx.translate(x, y);
    // 옆구리를 덮는 깔개와 안장 날개
    ctx.fillStyle = blanket;
    ctx.fill(new Path2D("M-15 2 Q-1 -1 13 2 L12 10 Q11 14 6 14 L-10 14 Q-15 14 -15 9Z"));
    ctx.fillStyle = "#8b4935";
    ctx.fill(new Path2D("M-11 2 L10 2 L8 9 Q6 13 -3 11 Q-9 10 -11 2"));
    // 뒤가 올라간 좌석에서 앞쪽 손잡이까지 이어지는 측면 윤곽
    ctx.fillStyle = "#683e33";
    ctx.fill(new Path2D("M-16 -3 Q-14 -5 -10 -2 Q-3 2 8 -1 Q11 -2 12 -7 L16 -7 L15 1 Q14 5 7 5 L-9 5 Q-16 4 -16 -3"));
    line("#ad6640", 3, -14, -2, -9, 1, 6, 1, 12, -1);
    line("#683e33", 3.6, 12, -7, 17, -7);
    oval(11, 2, 1.4, 1.4, "#ffd073");
    line(pants, 5, 0, 0, 3, 4, -1, 8);
    rider(0, 0, 13, -6, true);
    ctx.restore();
  }

  function wheel(x: number, r: number, distance: number) {
    ctx.save();
    ctx.translate(x, -r);
    ctx.rotate(distance / r);
    if (r > 6) {
      for (let i = 0; i < 4; i++) {
        line("#fff6dc", 1, -r, 0, r, 0);
        ctx.rotate(Math.PI / 4);
      }
    }
    ctx.beginPath();
    ctx.arc(0, 0, r - 1.6, 0, Math.PI * 2);
    ctx.strokeStyle = "#474654";
    ctx.lineWidth = 3.2;
    ctx.stroke();
    oval(0, 0, 2, 2, steel);
    ctx.restore();
  }

  function bike(distance: number) {
    const mint = "#279f91";
    wheel(-20, 13, distance);
    wheel(20, 13, distance);
    line(pants, 5, -2, -30, 2, -23);
    line(mint, 3, -20, -13, -6, -25, 0, -12, -20, -13);
    line(mint, 3.5, -6, -25, 14, -26, 0, -12);
    line(mint, 3, 20, -13, 13, -30);
    line(steel, 2.5, 13, -30, 12, -36, 8, -36);
    line(ink, 3, 4, -34, 12, -38);
    line(pants, 4, -12, -29, -2, -29);
    line(pants, 5, -9, -30, -6, -23);
    rider(-6, -30, 8, -36);
  }

  function scooter(distance: number) {
    const gold = "#f3a32e";
    wheel(-15, 5, distance);
    wheel(17, 5, distance);
    line(gold, 4, -15, -5, 10, -5, 16, -12, 17, -5);
    line(steel, 3, 16, -12, 13, -31);
    line(gold, 4, 16, -12, 15, -21);
    line(ink, 3.5, 8, -29, 16, -33);
    for (const x of [-6, 2]) line(pants, 5, x, -16, x, -9);
    rider(-2, -16, 12, -31);
  }

  function capybara(distance: number) {
    const swing = Math.sin(distance / 6);
    for (const x of [-26, 13]) {
      const stride = x < 0 ? swing : -swing;
      oval(x + 9 - stride * 3, -10, 5, 7, "#956043");
      oval(x + stride * 3, -8 - Math.max(0, stride * 3), 5.5, 8, "#b7774e");
    }
    ctx.translate(0, -Math.abs(swing));
    ctx.fillStyle = "#d4985d";
    ctx.fill(capyBody);
    line(pants, 5, -12, -42, -9, -38, -13, -34);
    rider(-12, -42, 1, -48);
    oval(24, -49, 3.6, 4.4, "#936042");
    ctx.fillStyle = "#dfa568";
    ctx.fill(capyHead);
    oval(12, -47, 4.4, 5, "#ad7049", -.5);
    oval(12, -47, 2.3, 2.7, "#815039", -.5);
    ctx.fillStyle = "#995f40";
    ctx.fill(nose);
    oval(42, -36, 1.6, 2.1, "#563936", -.3);
    oval(50, -36, 1.4, 2, "#563936", .3);
    oval(24, -36, 3.6, 1.25, ink);
    oval(20, -30, 4, 2.4, "#ed9872");
    ctx.strokeStyle = "#754334";
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    ctx.stroke(mouth);
  }

  function moonRabbit(distance: number) {
    const hop = Math.max(0, Math.sin(distance / 6));
    const white = "#fff9ee";
    ctx.translate(0, -10 * hop);

    // 펫 시안의 흰 토끼 비율로 몸을 웅크리고, 등 위에 꼬마가 앉을 자리를 둔다.
    ctx.save();
    ctx.scale(1.7, 1.7);
    oval(-18, -12, 5, 5, white);
    oval(11, -5, 3, 4, "#dec9c0");
    oval(-5, -11, 13, 10, "#f0dfd4");
    oval(-10, -10, 8, 8, white);
    oval(-8 - hop * 3, -3, 6, 3, white, hop * .3);
    oval(5 + hop * 2, -5, 3.4, 5, white, hop * .45);
    ctx.restore();

    line(pants, 5, -17, -33, -14, -29, -18, -25);
    rider(-17, -33, -4, -38);

    ctx.scale(1.7, 1.7);
    for (const side of [-1, 1]) {
      const tilt = side * .23 + .08 - hop * .08;
      const x = 10 + side * 7;
      oval(x, -33, 4.5, 12, white, tilt);
      oval(x, -33, 2.35, 8.6, "#f4b4b2", tilt);
    }
    oval(8, -19, 13, 11.5, white);
    oval(9, -15, 13.5, 7.5, white);
    for (const x of [5, 17]) {
      oval(x, -18, 1.65, 2.1, ink);
      oval(x + (x === 5 ? -2 : 2), -14.6, 2.5, 1.4, "#fac1b8");
    }
    oval(11.5, -15.5, 1.6, 1.1, "#cc8584");
    oval(10.6, -13.9, 1.2, .5, ink, -.45);
    oval(12.4, -13.9, 1.2, .5, ink, .45);
    ctx.fillStyle = "#ffc955";
    ctx.fill(new Path2D("M11 -28 A3.5 3.5 0 1 0 15 -24 Q10 -23 11 -28"));
  }

  function starWhale(distance: number) {
    const phase = distance / 10;
    const blue = "#5365b2", gold = "#ffd465";
    function star(x: number, y: number, size: number) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size);
      ctx.fillStyle = gold;
      ctx.fill(new Path2D("M0 -1 Q.15 -.15 .8 0 Q.15 .15 0 1 Q-.15 .15 -.8 0 Q-.15 -.15 0 -1"));
      ctx.restore();
    }
    for (let i = 0; i < 4; i++) {
      const age = (distance / 36 + i / 4) % 1;
      star(-53 - age * 36, -34 + Math.sin(i * 4) * 8 - age * 10, 5 * Math.sin(age * Math.PI));
    }
    ctx.translate(0, -2.5 * Math.sin(phase));
    ctx.save();
    ctx.translate(-27, -23);
    ctx.rotate(.28 * Math.sin(phase));
    ctx.fillStyle = blue;
    ctx.fill(new Path2D("M6 9 Q-19 8 -26 -13 Q-41 -12 -41 -27 Q-29 -29 -25 -21 Q-24 -34 -10 -33 Q-9 -21 -19 -15 Q-13 -3 7 -8Z"));
    ctx.restore();
    oval(7, -26, 41, 18, blue);
    oval(29, -27, 23, 18, blue);
    ctx.fillStyle = "#c6e8fc";
    ctx.fill(new Path2D("M-22 -13 Q-5 -17 19 -16 Q41 -15 51 -22 Q47 -6 16 -7 Q-8 -6 -22 -13"));
    oval(33, -28, 2.4, 3, ink);
    oval(31, -22, 4, 2, "#f3a3b8");
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.stroke(new Path2D("M42 -23 Q46 -20 50 -23"));
    oval(-9, -17, 15, 6, "#819dea", -.42 + .22 * Math.cos(phase));
    star(12, -29, 6);
    star(21, -33, 3);
    star(-23, -27, 3.5);
    drawSaddle(-7, -46, gold);
    star(35, -56, 6);
    star(45, -49, 3);
  }

  const draw = [bike, scooter, capybara, moonRabbit, starWhale][index];
  const shadow = [32, 23, 40, 29, 42][index];
  return (distance: number) => {
    const travel = distance % 248;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.drawImage(lawn, 0, 0);
    ctx.translate(98 + Math.min(travel, 248 - travel), 94);
    ctx.scale(travel < 124 ? 1 : -1, 1);
    oval(0, 0, shadow, 5, "#55794940");
    draw(distance);
  };
}

const scenes = [...document.querySelectorAll("canvas")].map(scene);
const button = document.querySelector("button")!;
let moving = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let distance = 0;
let previous = 0;
let animation = 0;
function frame(now: number) {
  if (previous) distance += Math.min(now - previous, 50) * .042;
  previous = now;
  for (const paint of scenes) paint(distance);
  if (moving) animation = requestAnimationFrame(frame);
}
function update() {
  button.textContent = moving ? "멈추기" : "움직이기";
  cancelAnimationFrame(animation);
  previous = 0;
  if (moving) animation = requestAnimationFrame(frame);
}
button.onclick = () => {
  moving = !moving;
  update();
};
for (const paint of scenes) paint(distance);
update();
