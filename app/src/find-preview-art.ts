import { drawFind } from "../../games/fish/src/findart";
import { FINDS } from "../../games/fish/src/finds";
import { fill, line, oval } from "../../games/fish/src/shiputil";

type Ctx = CanvasRenderingContext2D;

// 새 채집물 시안 (번호는 FINDS 뒤에 이어 붙일 순서). 이미 있는 것은 게임 그림 그대로.
export function specimen(c: Ctx, id: number, x: number, y: number, width: number) {
  if (id < FINDS.length) return drawFind(c, id, x, y, width);
  c.save();
  c.translate(x, y);
  c.scale(width / 100, width / 100);
  const shape = (d: string, color: string) => fill(c, d, color);
  const stroke = (d: string, color: string, w = 3) => line(c, d, color, w);
  const dot = (x: number, y: number, r: number, color: string) => oval(c, x, y, r, r, color);
  const cream = "#fff5d8";
  const detail = width > 44;
  switch (id) {
    case 10: {
      c.rotate(-.3);
      shape("M-39 -4 Q-29 -40 -7 -40 Q30 -37 39 -10 Q49 31 10 40 C-22 46 -45 26 -39 -4","#78412d");
      shape("M-39 -4 Q-29 -40 -7 -40 Q27 -38 32 -12 Q34 18 -1 32 Q-43 34 -39 -4","#a85a32");
      shape("M-35 -13 Q-17 -45 7 -34 Q30 -28 22 -12 Q-6 12 -35 -13","#d28b50");
      for(const [u,v] of [[-16,-19],[3,-23],[-4,-9]]) {
        oval(c,u,v+2,5,5,"#f4b96c"); oval(c,u,v,5,5,"#58352b");
      }
      stroke("M-28 2 Q-22 14 -9 17 M1 22 Q19 14 24 1","#d58b49",3);
      if(detail) stroke("M-25 14 L-17 20 M16 24 L25 15 M-9 26 L-2 27","#e7a866",2);
      break;
    }
    case 11: { // 소라게
      shape("M-39 11 Q-52 -7 -35 -18 Q-35 -36 -16 -32 C9 -46 30 -14 13 13Z","#95504a");
      oval(c,-14,-9,27,25,"#e39455");
      stroke("M-35 0 C-40 -20 -13 -36 -4 -15 C2 1 -23 6 -22 -8 Q-21 -16 -14 -12",cream,5);
      oval(c,4,11,26,16,"#743e46");
      for(const d of ["M-8 15 Q-24 13 -29 28","M0 18 Q-12 18 -13 34","M12 17 Q6 23 8 35","M24 14 Q37 15 38 27"]) stroke(d,"#cf4741",7);
      oval(c,13,12,17,12,"#fa7650");
      for(const u of [7,22]){
        stroke(`M${u} 10 v-12`,"#f57349",6);
        dot(u,-3,5,cream); dot(u+1,-3,3,"#493035");
      }
      shape("M25 14 Q32 -2 41 1 L37 10 L46 7 Q47 23 29 22Z","#ee5035");
      dot(-3,19,7,"#fa7650");
      break;
    }
    case 12: {
      function shell(u: number,v: number,k: number) {
        c.save(); c.translate(u,v); c.scale(k,k);
        shape("M-28 14 L-17 -16 L12 -19 L28 13 Q13 28 -11 22Z","#82758c");
        shape("M-28 14 L-17 -16 L-6 -11 L-12 20Z M-2 21 L0 -10 L11 -14 L15 20Z","#e7d8ce");
        shape("M12 -15 L18 -12 L28 13 L21 16Z","#bfaec1");
        oval(c,0,-15,18,10,"#fff1d5");
        oval(c,0,-15,12,6,"#493d59");
        shape("M-11 -14 L-2 -18 L-3 -11Z M10 -16 L3 -12 L4 -19Z","#bea6a5");
        c.restore();
      }
      shell(-21,-10,.85); shell(19,-4,1); shell(-6,16,.94);
      break;
    }
    case 13: {
      for (const [u,v,a,k] of [[-21,-3,-.62,.78],[23,0,.5,.8],[1,-13,.08,1]]) {
        c.save(); c.translate(u,v); c.rotate(a); c.scale(k,k);
        stroke("M0 4 Q-6 21 0 40","#744135",18);
        stroke("M-2 9 Q-6 19 -3 32","#b66d43",7);
        shape("M-16 2 L-11 -17 L-5 -21 L0 -30 L6 -20 L13 -17 L17 2 L9 15 L-9 15Z","#4e5352");
        shape("M-13 1 L-9 -14 L-3 -7 L-5 10Z M-3 -10 L0 -25 L5 -12 L0 5Z M2 8 L10 -14 L14 1 L8 10Z","#e5ddb4");
        c.restore();
      }
      break;
    }
    case 14: { // 파도에 닳은 유리
      shape("M-38 15 Q-34 -4 -9 -35 Q1 -45 14 -31 L38 4 Q43 15 31 22 L-9 36 Q-43 41 -38 15","#348f91");
      shape("M-38 11 L-11 -31 Q1 -45 12 -30 L33 1 Q40 11 27 16 L-18 29 Q-42 34 -38 11","#74d8c6");
      shape("M-31 10 L-7 -27 Q-1 -34 5 -27 L15 -8 Q-5 -12 -31 10","#b4f0da");
      stroke("M-22 -3 L-7 -24","#e4fff1",4);
      dot(19,6,3,"#d4ffee"); dot(10,11,1.7,"#d4ffee");
      break;
    }
    case 15: { // 산호 가지
      for(const d of ["M-7 36 Q3 12 -4 -9 L-2 -38","M-3 11 Q-30 9 -31 -19","M-26 -3 L-39 -6","M-4 -15 Q-17 -17 -18 -30","M0 23 Q27 18 26 -4 L35 -20","M26 3 L16 -9 L16 -22","M21 13 Q35 12 40 4"]) stroke(d,"#d5524d",11);
      for(const d of ["M-9 34 Q1 12 -6 -9 L-4 -38","M-4 8 Q-30 6 -33 -20","M-26 -5 L-40 -8","M-5 -17 Q-18 -18 -20 -31","M0 20 Q25 15 24 -6 L33 -21","M24 2 L14 -10 L14 -23","M21 11 Q35 10 39 2"]) stroke(d,"#ff9075",7);
      for(const [u,v] of [[-3,-38],[-32,-19],[-19,-31],[34,-21],[15,-23],[40,3]]) dot(u,v,3.8,"#ffc39a");
      break;
    }
    case 16: { // 납작한 연잎성게 껍데기
      oval(c,0,3,43,37,"#c2926a");
      oval(c,0,-1,43,36,"#fff1ca");
      c.scale(1,.84);
      for(let i=0;i<5;i++){
        c.rotate(Math.PI*2/5);
        shape("M0 -3 Q-15 -14 0 -30 Q15 -14 0 -3","#dfb181");
        stroke("M0 -8 V-23","#fff6d9",2);
        oval(c,0,-35,1.8,4,"#b48465");
        if(detail) for(const y of [-12,-17,-21]) stroke(`M-4 ${y} l8 -2`,"#fff6d9",1.5);
      }
      dot(0,0,4,"#e4bf88");
      break;
    }
    case 17: { // 송곳고둥
      c.rotate(.66);
      shape("M0 -50 Q7 -46 9 -30 L14 -17 L18 -2 L24 15 Q30 39 0 47 Q-29 40 -25 18 L-19 0 L-14 -18 L-8 -31Z","#bd6849");
      for(const [y,w] of [[-30,8],[-18,13],[-4,18],[12,23],[28,25]]) {
        shape(`M${-w} ${y+4} Q${-w} ${y-3} ${w-3} ${y-10} L${w} ${y-2} Q0 ${y+6} ${-w} ${y+4}`,"#ffe2b8");
        if(detail) stroke(`M${-w+4} ${y+1} l${w} -5`,"#e79b6c",2);
      }
      oval(c,9,30,13,14,"#fff1ce");
      oval(c,12,30,8,10,"#834541");
      break;
    }
    case 18: { // 모자반
      stroke("M-24 38 Q9 18 10 -34 M-12 29 Q13 29 32 7 M-2 15 Q-22 2 -21 -17","#627733",5);
      for(const [x,y,a] of [[-11,26,-1.3],[-12,5,-1.17],[-20,-11,-.38],[5,-5,-.6],[10,-20,.2],[7,-7,1.08],[4,14,1.18],[17,22,1.55],[28,12,.35]]) {
        c.save(); c.translate(x,y); c.rotate(a);
        shape("M0 0 Q-10 -11 1 -26 Q11 -12 0 0",a<0?"#609451":"#90ac42");
        stroke("M0 -3 V-15","#436f3b",2);
        c.restore();
      }
      for(const [x,y] of [[-9,15],[4,24],[13,-14],[-18,-6],[19,13]]) {
        dot(x,y,5,"#ad792d"); dot(x-1,y-1,4,"#e7af3f");
      }
      break;
    }
    case 19: { // 작은 게
      for (const side of [-1,1]) {
        c.save();
        c.scale(side,1);
        for (const d of ["M20 4 L36 3 L44 11","M21 10 L34 14 L38 24","M14 14 L25 22 L26 31"]) {
          stroke(d,"#d65037",5);
        }
        stroke("M20 1 Q35 1 35 -13","#bc402f",7);
        shape("M34 -7 C22 -9 21 -23 30 -30 L34 -20 L43 -33 Q55 -12 34 -7","#f45836");
        stroke("M39 -13 Q45 -16 44 -22","#ffaf64",3);
        stroke("M12 -6 L14 -17","#dc5432",6);
        dot(14,-17,6,cream); dot(13,-17,3.7,"#472f36");
        c.restore();
      }
      shape("M-26 -4 Q0 -21 26 -4 Q24 22 0 22 Q-24 22 -26 -4","#d74930");
      oval(c,0,2,25,14,"#ff8245");
      stroke("M-12 -4 Q-5 -8 3 -6","#ffbf73",4);
      stroke("M-4 6 Q0 10 4 6","#883125",2.5);
      break;
    }
    case 20: { // 화려한 소라게
      shape("M-44 9 Q-47 -10 -34 -17 L-39 -36 L-19 -30 L-6 -45 L2 -28 Q24 -23 22 6 L5 20Z","#623e9e");
      shape("M-42 1 Q-39 -24 -13 -28 Q14 -30 20 -4 Q-7 -12 -28 13Z","#995ad0");
      shape("M-40 -6 Q-27 -29 -9 -26 Q-23 -15 -27 5Z M-1 -26 Q7 -24 12 -18 L-1 -4 L-11 -5Z","#60daca");
      stroke("M-39 -34 L-29 -25 M-7 -40 L-6 -31","#ffca56",5);
      for (const [u,v] of [[-34,-8],[-26,-17],[-15,-13],[10,-10]]) dot(u,v,2.6,cream);
      oval(c,-4,9,29,17,"#ffd077");
      oval(c,-3,11,25,14,"#473465");
      for (const d of ["M-10 13 Q-34 9 -39 30","M-5 16 Q-24 20 -21 37","M5 17 Q-5 24 -3 38","M16 15 Q26 21 22 35"]) {
        stroke(d,"#b53862",8);
        stroke(d,"#ff7892",4);
      }
      oval(c,9,12,17,13,"#fa5b75");
      for (const u of [3,18]) {
        stroke(`M${u} 10 l2 -14`,"#fa5b75",6);
        dot(u+2,-5,5.5,cream); dot(u+3,-5,3.2,"#322649");
      }
      shape("M24 17 Q20 1 32 -8 L36 3 L46 -5 Q55 17 36 23 Q28 24 24 17","#e93667");
      stroke("M29 13 Q34 17 44 12","#ffaf57",4);
      dot(35,8,2,cream);
      dot(7,24,6,"#ff9160");
      break;
    }
  }
  c.restore();
}
