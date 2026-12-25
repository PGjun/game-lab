import { fill, line, oval, round } from "./shiputil";
import { CHRISTMAS } from "./personalLoot";
import { bulbsAt, glowBulbs, type Bulb } from "./isle/bulbglow";

export function christmasHat(c: CanvasRenderingContext2D, id: number) {
  const white = "#fffdf5", red = "#e84449", coal = "#433b45";
  const dot = (x: number, y: number, r: number, color: string) => oval(c, x, y, r, r, color);
  if (id === 0) {
    line(c, "M-12 -6 Q0 -21 12 -6", "#a0363b", 3);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      line(c, "M8 -10 Q14 -14 12 -23 M12 -16 Q18 -16 18 -20 M12 -18 L8 -21", "#90532e", 3);
      fill(c, "M8 -9 Q12 -15 19 -11 Q16 -4 8 -9", "#bf7a46");
      dot(8, -11, 2.2, "#ffce55");
      c.restore();
    }
    dot(0, 4, 3.7, "#d72d3d");
    dot(-1, 2.8, 1.1, white);
  } else if (id === 1) {
    oval(c, 0, 0, 17, 16, "#c1e1ef");
    oval(c, 0, -1, 16.7, 15.6, "#fcffff");
    for (const side of [-1, 1]) {
      dot(side * 6, -2, 1.8, coal);
      oval(c, side * 10, 3, 3, 2, "#ffb5b2");
      dot(side * 5, 6, 1, coal);
      dot(side * 2.7, 7.6, 1, coal);
    }
    dot(0, 8, 1, coal);
    fill(c, "M-1 -1 Q-4 1 -1 4 L9 2 Q10 1 -1 -1", "#ff8b36");
    c.rotate(-0.16);
    round(c, -9, -24, 18, 11, 2, "#384256");
    round(c, -9, -18, 18, 4, 1, red);
    round(c, -13, -15, 26, 4, 2, "#384256");
  } else if (id === 2) {
    fill(c, "M-14 -9 Q-11 -29 6 -26 Q17 -25 19 -12 L10 -16 L13 -8Z", red);
    fill(c, "M9 -21 L17 -13 L11 -12Z", "#ba3343");
    line(c, "M-13 -9 Q-2 -14 12 -9", white, 6);
    dot(18, -11, 4.8, white);
  } else if (id === 3) {
    fill(c, "M0 -29 L10 -20 L6 -20 L14 -14 L9 -14 L16 -8 Q0 -4 -16 -8 L-9 -14 L-14 -14 L-6 -20 L-10 -20Z", "#24815c");
    line(c, "M-9 -15 Q0 -9 10 -17", "#ffdf76", 1.5);
    for (const [x,y] of [[-4,-20],[6,-17],[-10,-10],[3,-9]]) dot(x,y,1.8,red);
    fill(c, "M0 -34 L1.5 -31 L5 -30 L2.5 -28 L3 -24 L0 -26 L-3 -24 L-2.5 -28 L-5 -30 L-1.5 -31Z", "#ffca41");
  } else if (id === 4) {
    c.translate(10, -9);
    line(c, "M-7 -3 L2 1", "#69bfe1", 3);
    line(c, "M-7 -3 L2 1", "#c9f5ff", 1.3);
    for (let i = 0; i < 6; i++) {
      c.rotate(Math.PI / 3);
      line(c, "M0 0 V-5.5 M-1.6 -4.4 L0 -3 L1.6 -4.4", "#62b6dc", 2.3);
    }
    for (let i = 0; i < 6; i++) {
      c.rotate(Math.PI / 3);
      line(c, "M0 0 V-5.5 M-1.6 -4.4 L0 -3 L1.6 -4.4", "#f4ffff", 1.3);
    }
    dot(0, 0, 1.8, white);
    dot(0, 0, 1, "#77cff3");
  }
}

const BASE_BULBS = [[-56,12],[-48,15],[-18,11],[-8,14],[3,14],[14,13],[26,11],[39,16],[53,15]] as const;
const BASE_GLOW = BASE_BULBS.map(([x, y]): Bulb => [x, y, 15, "#ffd35c"]);
/** 빛나는 전구 자리 (밤 불빛) */
export const TREE_BASE_BULBS = bulbsAt(BASE_GLOW, CHRISTMAS.at.x, CHRISTMAS.at.y - 13);
// 트리 밑에 항상 남는 장식은 수령 버튼과 별도로 그린다.
export function treeDecorations(c: CanvasRenderingContext2D, t: number) {
  c.save();
  c.translate(CHRISTMAS.at.x, CHRISTMAS.at.y - 13);
  function box(x: number, base: number, w: number, h: number, paper: string, ribbon: string) {
    c.save();
    c.translate(x, base);
    oval(c, 0, 0, w * .64, 3, "#3d5b773d");
    round(c, -w/2, -h, w, h, 2, paper);
    round(c, -w/2, -h+3, w, 2, 1, "#47244722");
    round(c, -w/2-1, -h, w+2, 4, 1, paper);
    round(c, -2, -h, 4, h, 1, ribbon);
    c.translate(0, -h);
    line(c, "M0 0 Q-9 -1 -6 -4 Q-4 -6 0 0 Q4 -6 6 -4 Q9 -1 0 0", ribbon, 1.8);
    c.restore();
  }
  // 줄기 둘레의 눈 위에 전나무 가지를 반달 모양으로 엮는다.
  oval(c, -3, 11, 70, 12, "#c1d9e9");
  oval(c, -3, 9, 71, 12, "#f9fdff");
  function sprig(x: number, y: number, angle: number, color: string) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    fill(c, "M0 1 Q4 -5 12 -6 L10 -3 Q16 -6 23 -3 L19 -1 L27 2 Q19 6 12 3 L15 6 Q6 6 0 1Z", color);
    line(c, "M2 1 Q10 -1 19 1", "#88bf83", 1.3);
    c.restore();
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    sprig(0, 8, -.12, "#287558");
    sprig(12, 9, -.46, "#438e57");
    sprig(29, 7, -.32, "#2b7656");
    sprig(46, 8, -.46, "#438e57");
    sprig(47, 7, .15, "#316f50");
    c.restore();
  }
  // 왼쪽은 긴 사탕과 키 큰 꾸러미, 오른쪽은 납작한 선물 두 개를 포갠다.
  const cane = "M-48 10 L-60 -14 C-65 -25 -51 -29 -49 -19";
  line(c, cane, "#fff9ed", 5);
  c.save();
  c.setLineDash([3, 4]);
  c.strokeStyle = "#df4554";
  c.lineCap = "butt";
  c.stroke(new Path2D(cane));
  c.restore();
  box(-42, 10, 20, 25, "#328b81", "#ffd16e");
  box(-31, 17, 18, 12, "#ffce76", "#d64b51");
  box(42, 11, 28, 13, "#e99b51", "#fff1c9");
  c.save();
  c.translate(39, -2);
  c.rotate(-.1);
  box(0, 0, 18, 13, "#79a8bc", "#fff7df");
  c.restore();

  // 앞쪽 가지 사이로 금빛 전구 줄과 열매, 솔방울이 보인다.
  sprig(-43, 14, -2.94, "#36805a");
  sprig(32, 15, -.05, "#388259");
  sprig(38, 16, 2.95, "#4b995d");
  line(c, "M-60 8 Q-54 18 -43 14 M-23 9 Q0 20 24 9 Q44 25 59 11", "#d8a248", 1.5);
  for (const [x,y] of BASE_BULBS) {
    oval(c,x,y,3.2,3.2,"#ffcf604d");
    oval(c,x,y,1.8,1.8,"#fff5ac");
  }
  for (const [x,y,angle] of [[-54,14,-.6],[49,15,.8]]) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    oval(c,0,0,4,6,"#935833");
    for (const offset of [-3,0,3]) line(c, "M-2 " + offset + " q2 3 4 0", "#d49961", 1.4);
    c.restore();
  }
  for (const [x,y] of [[-64,9],[-60,11],[-63,13],[29,14],[33,15],[30,18],[55,12],[59,10]]) {
    oval(c,x,y,2.5,2.5,"#ce3748");
    oval(c,x-.7,y-.9,.75,.75,"#ffb399");
  }
  oval(c,-45,18,8,2,"#f7fcff");
  oval(c,53,20,7,2,"#f7fcff");
  glowBulbs(c, BASE_GLOW, t);
  c.restore();
}

export function drawParcel(c: CanvasRenderingContext2D, t: number) {
  oval(c,0,13,21,5,"#3d5b773d");
  round(c,-16,-7,32,21,3,"#dc3948");
  round(c,-16,-7,32,7,1,"#b62c40");
  round(c,-18,-11,36,8,2,"#f35654");
  round(c,-4,-11,8,25,1,"#ffcf56");
  line(c,"M0 -11 C-22 -10 -12 -30 0 -11 C22 -10 12 -30 0 -11","#ffc343",3.5);
  oval(c,0,-12,4,3.5,"#ffe176");
  for (const [x,y] of [[-14,-23],[17,-23],[22,3]]) {
    c.save();
    c.translate(x,y);
    const r = .7 + .3 * Math.sin(t*3+x);
    c.scale(r,r);
    fill(c,"M0 -7 Q1 -1 5 0 Q1 1 0 7 Q-1 1 -5 0 Q-1 -1 0 -7","#fffcdb");
    c.restore();
  }
}
