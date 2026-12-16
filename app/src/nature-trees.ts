type Pen = CanvasRenderingContext2D;

// 밑동을 기준으로 그린다. 기존 소나무 높이 86, 사과나무 높이 70.
export function sampleTree(c: Pen, id: number, x: number, y: number) {
  c.save();
  c.translate(x,y);
  function oval(x: number,y: number,w: number,h: number,color: string,angle=0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x,y,w,h,angle,0,Math.PI*2);
    c.fill();
  }
  function shape(color: string, path: string) {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  }
  const bark = "#8f5f35";
  oval(4,0,[35,23,36,20,32,34][id],9,"rgba(70,50,20,.22)");
  switch (id) {
    case 0: // 느티나무
      shape(bark,"M-10 0 Q-4 -12 -8 -24 L-25 -44 L-18 -44 L-3 -31 L3 -59 L8 -57 L5 -25 L25 -42 L27 -38 L6 -16 L9 0Z");
      for (const [u,v,w,h] of [[-23,-42,21,16],[20,-41,23,17],[1,-56,27,22]]) {
        oval(u,v,w,h,"#559e43");
        oval(u-2,v-4,w-2,h-3,"#76bc4e");
      }
      oval(-9,-66,12,7,"#97d36b",-.22);
      break;
    case 1: // 자작나무
      shape("#fff1cf","M-5 0 L-4 -25 L-15 -41 L-12 -44 L-3 -35 L1 -69 L5 -68 L3 -28 L13 -39 L16 -37 L4 -19 L5 0Z");
      c.fillStyle = "#967963";
      c.fillRect(-5,-9,5,2.5);
      c.fillRect(0,-18,4,2.5);
      c.fillRect(-4,-26,4,2);
      oval(1,-58,22,32,"#70ad4e",.12);
      oval(-4,-62,19,28,"#96cc5c",.17);
      oval(-9,-73,9,12,"#b2de75",.35);
      break;
    case 2: // 수양버들
      shape(bark,"M-8 0 Q3 -17 -9 -37 L-25 -49 L-22 -54 L-5 -45 L7 -64 L11 -58 L1 -39 L18 -48 L21 -43 L6 -31 Q11 -13 5 0Z");
      oval(0,-51,36,22,"#509c58");
      for (const [u,h] of [[-30,23],[28,25],[-19,19],[17,16],[-5,12]]) {
        oval(u,-41,9,h,"#60b064",u/180);
      }
      shape("#83c961","M-38 -40 Q-36 -73 -8 -76 Q25 -83 37 -49 Q39 -27 30 -24 Q28 -39 18 -47 Q14 -33 9 -35 Q4 -48 -10 -50 Q-17 -35 -24 -30 L-24 -47Z");
      oval(-10,-65,15,7,"#a0d975",-.32);
      break;
    case 3: // 포플러
      c.fillStyle = bark;
      c.fillRect(-4,-32,8,32);
      shape("#408d50","M0 -16 C-36 -16 -12 -94 0 -102 C12 -94 36 -16 0 -16");
      shape("#5baa59","M-7 -24 C-30 -31 -10 -92 0 -102 C3 -86 16 -34 -7 -24");
      oval(-7,-65,5,18,"#80c768",.19);
      break;
    case 4: // 벚나무
      shape("#926043","M-8 0 L-4 -23 L-22 -39 L-20 -44 L-4 -33 L-9 -53 L-3 -56 L4 -31 L23 -51 L26 -46 L6 -20 L7 0Z");
      for (const [u,v,r] of [[-19,-40,17],[5,-43,15],[22,-51,15],[-7,-58,21]]) {
        oval(u,v,r,r*.86,"#e78f9c");
        oval(u-2,v-4,r-1,r*.78,"#ffb8c6");
      }
      oval(-14,-68,10,5,"#ffdae1",-.24);
      oval(16,-56,6,4,"#ffdae1");
      break;
    case 5: // 해송
      shape(bark,"M-13 0 Q6 -14 -6 -29 L-26 -33 L-27 -38 L-5 -35 Q-12 -49 1 -64 L7 -60 L2 -47 L24 -52 L22 -47 L1 -40 Q14 -12 0 0Z");
      for (const [u,v,w] of [[-21,-37,22],[19,-52,24],[-5,-68,24]]) {
        oval(u,v,w,9,"#39824e");
        oval(u-2,v-4,w-3,10,"#51a461");
        oval(u-7,v-9,w*.48,5,"#75bf70");
      }
  }
  c.restore();
}
