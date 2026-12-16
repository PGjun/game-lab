const TAU = Math.PI * 2;
const DARK = "#8a8f96";
const DARK2 = "#6f747a";
const CREAM = "#fff5d8";

/** 그림 길은 문자열마다 한 번만 만든다 (바닥에 놓인 것은 매 프레임 그린다) */
const paths = new Map<string, Path2D>();
function path(d: string): Path2D {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
}

/** 아직 못 주운 그림자: 밝은 색은 연회색, 어두운 색은 진회색 */
function shade(color: string): string {
  if (color === "white") return DARK;
  const n = parseInt(color.slice(1, 7), 16);
  const lum = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum > 115 ? DARK : DARK2;
}

/** 줍는 것 하나 (가운데 x,y, 길이 s). 도감과 바닥에 같은 모양을 쓰고, 작게 그릴 때는 가는 무늬를 줄인다. dark: 아직 못 주운 그림자 */
export function drawFind(ctx: CanvasRenderingContext2D, sp: number, x: number, y: number, s: number, dark = false): void {
  const tone = (color: string) => (dark ? shade(color) : color);
  const shape = (d: string, color: string) => {
    ctx.fillStyle = tone(color);
    ctx.fill(path(d));
  };
  const stroke = (d: string, color: string, w = 3) => {
    ctx.strokeStyle = tone(color);
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(path(d));
  };
  const oval = (u: number, v: number, rx: number, ry: number, color: string) => {
    ctx.fillStyle = tone(color);
    ctx.beginPath();
    ctx.ellipse(u, v, rx, ry, 0, 0, TAU);
    ctx.fill();
  };
  const dot = (u: number, v: number, r: number, color: string) => oval(u, v, r, r, color);
  const detail = s > 44;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 100, s / 100);
  switch (sp) {
    case 0: { // 사과
      shape("M0 -23 C-21 -39 -46 -21 -38 7 Q-27 47 -8 39 Q0 35 10 39 C31 45 48 -5 34 -20 Q22 -34 0 -23", "#c5363e");
      shape("M0 -23 C-24 -39 -44 -17 -35 9 Q-22 37 3 29 Q30 21 34 -20 Q21 -34 0 -23", "#f45943");
      stroke("M-7 -22 Q0 -18 8 -23", "#ba3430");
      stroke("M0 -21 Q-2 -33 5 -42", "#764427", 5);
      shape("M1 -31 Q11 -51 33 -39 Q21 -24 1 -31", "#529b45");
      stroke("M-25 -6 Q-23 -15 -15 -16", "#ffd4a4", 6);
      if (detail) for (const [u, v] of [[16, 12], [21, 7], [15, 4], [-21, 17]]) dot(u, v, 1.4, "#ffc083");
      break;
    }
    case 1: { // 풋사과
      ctx.rotate(0.18);
      shape("M-4 -20 Q-30 -33 -37 -11 Q-45 8 -22 34 Q-11 42 2 36 C24 44 46 -1 27 -20 Q15 -30 -4 -20", "#76ac35");
      shape("M-4 -20 C-48 -39 -44 24 -12 30 Q21 35 28 -17 Q16 -30 -4 -20", "#b1d948");
      stroke("M-3 -18 Q4 -26 -2 -40", "#765537", 4);
      shape("M0 -28 Q-27 -23 -32 -42 Q-5 -46 0 -28", "#36894a");
      stroke("M-22 -37 L-5 -30", "#86c260", 2);
      oval(-21, -7, 6, 9, "#ebf8a5");
      dot(-24, 6, 2, CREAM);
      break;
    }
    case 2: { // 황금사과
      shape("M0 -21 L22 -29 L38 -17 L40 3 L28 31 L12 39 L0 35 L-13 39 L-29 29 L-40 1 L-36 -17 L-20 -29Z", "#da861b");
      shape("M0 -21 L22 -29 L34 -16 L29 10 L14 29 L-8 33 L-28 19 L-40 1 L-36 -17 L-20 -29Z", "#ffbd29");
      shape("M-36 -17 L-20 -29 L0 -21 L-18 5 L-40 1Z", "#ffe675");
      shape("M0 -21 L22 -29 L9 13 L-18 5Z", "#ffd946");
      stroke("M0 -20 L5 -39", "#a56a23", 5);
      shape("M3 -30 Q13 -47 31 -40 Q23 -25 3 -30", "#f5a622");
      if (dark) break;
      for (const [u, v, r] of [[-20, -8, 12], [35, -30, 8], [21, 17, 6]]) {
        ctx.save();
        ctx.translate(u, v);
        ctx.scale(r / 10, r / 10);
        shape("M0 -12 Q1 -1 10 0 Q1 1 0 12 Q-1 1 -10 0 Q-1 -1 0 -12", "#fffce0");
        ctx.restore();
      }
      break;
    }
    case 3: { // 바지락
      ctx.rotate(-0.22);
      shape("M-43 9 C-36 -19 -7 -37 11 -29 Q41 -19 44 10 C44 38 -49 41 -43 9", "#956958");
      shape("M-43 8 C-32 -24 -4 -36 11 -29 Q35 -18 44 8 C37 34 -39 34 -43 8", "#edcca0");
      for (const d of ["M-36 -3 Q-22 20 41 1", "M-24 -16 Q-3 5 31 -12", "M-9 -26 Q2 -15 19 -22"]) stroke(d, "#bb8560", 4);
      shape("M-26 17 L-19 4 L-16 20 M-2 24 L4 10 L9 24 M21 19 L26 5 L32 15 M-12 0 L-4 -9 L-3 3", "#845a4c");
      if (detail) stroke("M-37 11 Q-14 31 37 10", CREAM, 2);
      break;
    }
    case 4: { // 소라
      shape("M-13 37 Q-44 26 -38 -3 L-45 -15 L-30 -15 L-23 -31 L-12 -29 L-1 -43 L13 -30 L25 -30 L29 -17 L43 -15 L36 -2 Q48 30 19 34 L8 41Z", "#91604a");
      shape("M-36 -1 L-41 -11 L-25 -11 L-20 -26 L-10 -24 L0 -38 L11 -25 L21 -25 L27 -10 L38 -12 L32 0 Q-2 21 -36 -1", "#d49460");
      stroke("M-25 -11 Q-5 -23 25 -11", "#ffe0a1", 5);
      stroke("M-34 2 Q-12 -6 10 1 M-32 14 L-15 13 M-25 25 L-13 23", "#ffca83", 5);
      oval(13, 14, 23, 22, "#fff0c6");
      oval(16, 15, 16, 16, "#783f37");
      shape("M0 15 Q12 24 27 6 Q24 -3 12 0 Q1 2 0 15", "#be6945");
      break;
    }
    case 5: { // 가리비
      shape("M-8 32 L-29 37 L-24 19 M8 32 L29 37 L24 19", "#d55746");
      shape("M-9 36 L-44 3 Q-52 -10 -39 -15 Q-39 -28 -26 -27 Q-18 -41 -8 -34 Q0 -44 10 -34 Q24 -40 29 -26 Q42 -25 40 -13 Q53 -7 43 5 L10 36Z", "#fc946d");
      for (const a of [-0.78, -0.4, 0, 0.4, 0.78]) {
        ctx.save();
        ctx.translate(0, 35);
        ctx.rotate(a);
        const h = 71 - Math.abs(a) * 19;
        shape(`M0 0 Q-8 -30 -6 ${-h + 4} Q0 ${-h - 6} 6 ${-h + 4} Q8 -30 0 0`, "#ffcca0");
        ctx.restore();
      }
      stroke("M-9 36 Q0 33 9 36", "#e26c54", 4);
      break;
    }
    case 6: { // 불가사리
      ctx.rotate(0.18);
      shape("M-14 -13 C-5 -30 -11 -47 -2 -47 Q6 -49 14 -16 Q16 -11 40 -16 C60 -17 40 -1 22 10 C19 17 39 48 24 41 Q2 28 -1 25 C-13 26 -36 51 -30 31 L-23 9 C-31 1 -58 -11 -41 -16Z", "#df593e");
      for (let k = 0; k < 5; k++) {
        ctx.rotate(TAU / 5);
        shape("M-11 -8 Q0 -43 1 -36 L10 -8 L0 3Z", "#ff9060");
        for (const r of [12, 21, 29]) dot(0, -r, detail ? 3.5 - r / 16 : 2.2, "#ffda90");
      }
      dot(0, 0, 8, "#ffb363");
      break;
    }
    case 7: { // 진주조개
      shape("M-30 5 Q-52 -21 -34 -30 Q-27 -40 -18 -37 Q-5 -49 5 -40 Q20 -44 27 -33 Q49 -31 34 6Z", "#80679f");
      shape("M-26 5 Q-44 -22 -29 -26 Q-5 -43 22 -29 Q39 -26 28 6Z", "#d8bce6");
      stroke("M-24 -22 L-10 2 M0 -32 V-3 M22 -23 L10 1", "#f6e6ef", 5);
      oval(0, 14, 44, 23, "#856ca9");
      oval(0, 9, 44, 20, "#f6dbf5");
      oval(0, 7, 36, 14, "#b5a2d5");
      if (!dark) {
        dot(0, 0, 18, "#c5deed");
        dot(-2, -3, 16, "#fffaf1");
        dot(-8, -10, 5, "white");
      }
      stroke("M-30 25 Q0 38 30 25", "#c3a3da", 3);
      break;
    }
    case 8: { // 벚꽃조개
      ctx.rotate(-0.37);
      shape("M-43 2 C-41 -15 -16 -21 -2 -30 Q6 -35 16 -23 C51 -7 47 21 20 28 Q-32 38 -43 2", "#e77797");
      shape("M-43 2 C-41 -15 -16 -21 -2 -30 Q6 -35 16 -23 C47 -5 44 15 14 22 Q-27 29 -43 2", "#ffb4c9");
      shape("M-37 -4 Q-8 12 32 -9 Q38 -3 38 1 Q7 21 -38 3Z", "#ffe2df");
      stroke("M-18 -15 Q0 -7 19 -18", "#f68ba6", 3);
      oval(-2, -22, 7, 4, "#fff2e8");
      break;
    }
    case 9: { // 낙지
      const arms = [
        "M-8 3 Q-20 4 -30 -7 Q-40 -13 -43 -4",
        "M12 3 Q22 9 33 -3 Q41 -15 45 -7",
        "M-3 6 C-14 24 -31 0 -42 17",
        "M14 8 Q22 20 33 13 Q48 7 43 22",
        "M-5 8 C-26 14 -12 42 -34 32",
        "M9 10 C31 17 13 38 32 34",
        "M-5 11 Q-2 23 -10 37",
        "M5 9 Q4 29 12 40",
      ];
      arms.forEach((d, i) => {
        stroke(d, i < 2 ? "#924d60" : "#b05969", 9);
        stroke(d, "#dd8790", 4);
      });
      oval(1, -12, 23, 28, "#a9566a");
      oval(-2, -15, 21, 24, "#c8727a");
      oval(-10, -29, 6, 3, "#efa7a0");
      for (const u of [-9, 10]) {
        oval(u, -4, 5, 6, "#ffeed3");
        dot(u, -3, 3, "#503042");
      }
      oval(1, 5, 5, 4, "#f4b095");
      dot(1, 5, 2, "#783844");
      break;
    }
    case 10: { // 코코넛
      ctx.rotate(-0.3);
      shape("M-39 -4 Q-29 -40 -7 -40 Q30 -37 39 -10 Q49 31 10 40 C-22 46 -45 26 -39 -4", "#78412d");
      shape("M-39 -4 Q-29 -40 -7 -40 Q27 -38 32 -12 Q34 18 -1 32 Q-43 34 -39 -4", "#a85a32");
      shape("M-35 -13 Q-17 -45 7 -34 Q30 -28 22 -12 Q-6 12 -35 -13", "#d28b50");
      for (const [u, v] of [[-16, -19], [3, -23], [-4, -9]]) {
        oval(u, v + 2, 5, 5, "#f4b96c");
        oval(u, v, 5, 5, "#58352b");
      }
      stroke("M-28 2 Q-22 14 -9 17 M1 22 Q19 14 24 1", "#d58b49", 3);
      if (detail) stroke("M-25 14 L-17 20 M16 24 L25 15 M-9 26 L-2 27", "#e7a866", 2);
      break;
    }
    case 11: { // 소라게
      shape("M-39 11 Q-52 -7 -35 -18 Q-35 -36 -16 -32 C9 -46 30 -14 13 13Z", "#95504a");
      oval(-14, -9, 27, 25, "#e39455");
      stroke("M-35 0 C-40 -20 -13 -36 -4 -15 C2 1 -23 6 -22 -8 Q-21 -16 -14 -12", CREAM, 5);
      oval(4, 11, 26, 16, "#743e46");
      for (const d of ["M-8 15 Q-24 13 -29 28", "M0 18 Q-12 18 -13 34", "M12 17 Q6 23 8 35", "M24 14 Q37 15 38 27"]) stroke(d, "#cf4741", 7);
      oval(13, 12, 17, 12, "#fa7650");
      for (const u of [7, 22]) {
        stroke(`M${u} 10 v-12`, "#f57349", 6);
        dot(u, -3, 5, CREAM);
        dot(u + 1, -3, 3, "#493035");
      }
      shape("M25 14 Q32 -2 41 1 L37 10 L46 7 Q47 23 29 22Z", "#ee5035");
      dot(-3, 19, 7, "#fa7650");
      break;
    }
    case 12: { // 따개비
      const shell = (u: number, v: number, k: number) => {
        ctx.save();
        ctx.translate(u, v);
        ctx.scale(k, k);
        shape("M-28 14 L-17 -16 L12 -19 L28 13 Q13 28 -11 22Z", "#82758c");
        shape("M-28 14 L-17 -16 L-6 -11 L-12 20Z M-2 21 L0 -10 L11 -14 L15 20Z", "#e7d8ce");
        shape("M12 -15 L18 -12 L28 13 L21 16Z", "#bfaec1");
        oval(0, -15, 18, 10, "#fff1d5");
        oval(0, -15, 12, 6, "#493d59");
        shape("M-11 -14 L-2 -18 L-3 -11Z M10 -16 L3 -12 L4 -19Z", "#bea6a5");
        ctx.restore();
      };
      shell(-21, -10, 0.85);
      shell(19, -4, 1);
      shell(-6, 16, 0.94);
      break;
    }
    case 13: { // 거북손
      for (const [u, v, a, k] of [[-21, -3, -0.62, 0.78], [23, 0, 0.5, 0.8], [1, -13, 0.08, 1]]) {
        ctx.save();
        ctx.translate(u, v);
        ctx.rotate(a);
        ctx.scale(k, k);
        stroke("M0 4 Q-6 21 0 40", "#744135", 18);
        stroke("M-2 9 Q-6 19 -3 32", "#b66d43", 7);
        shape("M-16 2 L-11 -17 L-5 -21 L0 -30 L6 -20 L13 -17 L17 2 L9 15 L-9 15Z", "#4e5352");
        shape("M-13 1 L-9 -14 L-3 -7 L-5 10Z M-3 -10 L0 -25 L5 -12 L0 5Z M2 8 L10 -14 L14 1 L8 10Z", "#e5ddb4");
        ctx.restore();
      }
      break;
    }
    case 14: { // 바다유리 (파도에 닳은 유리)
      shape("M-38 15 Q-34 -4 -9 -35 Q1 -45 14 -31 L38 4 Q43 15 31 22 L-9 36 Q-43 41 -38 15", "#348f91");
      shape("M-38 11 L-11 -31 Q1 -45 12 -30 L33 1 Q40 11 27 16 L-18 29 Q-42 34 -38 11", "#74d8c6");
      shape("M-31 10 L-7 -27 Q-1 -34 5 -27 L15 -8 Q-5 -12 -31 10", "#b4f0da");
      stroke("M-22 -3 L-7 -24", "#e4fff1", 4);
      dot(19, 6, 3, "#d4ffee");
      dot(10, 11, 1.7, "#d4ffee");
      break;
    }
    case 15: { // 산호 조각
      for (const d of ["M-7 36 Q3 12 -4 -9 L-2 -38", "M-3 11 Q-30 9 -31 -19", "M-26 -3 L-39 -6", "M-4 -15 Q-17 -17 -18 -30", "M0 23 Q27 18 26 -4 L35 -20", "M26 3 L16 -9 L16 -22", "M21 13 Q35 12 40 4"]) stroke(d, "#d5524d", 11);
      for (const d of ["M-9 34 Q1 12 -6 -9 L-4 -38", "M-4 8 Q-30 6 -33 -20", "M-26 -5 L-40 -8", "M-5 -17 Q-18 -18 -20 -31", "M0 20 Q25 15 24 -6 L33 -21", "M24 2 L14 -10 L14 -23", "M21 11 Q35 10 39 2"]) stroke(d, "#ff9075", 7);
      for (const [u, v] of [[-3, -38], [-32, -19], [-19, -31], [34, -21], [15, -23], [40, 3]]) dot(u, v, 3.8, "#ffc39a");
      break;
    }
    case 16: { // 연잎성게 껍데기
      oval(0, 3, 43, 37, "#c2926a");
      oval(0, -1, 43, 36, "#fff1ca");
      ctx.scale(1, 0.84);
      for (let i = 0; i < 5; i++) {
        ctx.rotate(TAU / 5);
        shape("M0 -3 Q-15 -14 0 -30 Q15 -14 0 -3", "#dfb181");
        stroke("M0 -8 V-23", "#fff6d9", 2);
        oval(0, -35, 1.8, 4, "#b48465");
        if (detail) for (const y of [-12, -17, -21]) stroke(`M-4 ${y} l8 -2`, "#fff6d9", 1.5);
      }
      dot(0, 0, 4, "#e4bf88");
      break;
    }
    case 17: { // 송곳고둥
      ctx.rotate(0.66);
      shape("M0 -50 Q7 -46 9 -30 L14 -17 L18 -2 L24 15 Q30 39 0 47 Q-29 40 -25 18 L-19 0 L-14 -18 L-8 -31Z", "#bd6849");
      for (const [y, w] of [[-30, 8], [-18, 13], [-4, 18], [12, 23], [28, 25]]) {
        shape(`M${-w} ${y + 4} Q${-w} ${y - 3} ${w - 3} ${y - 10} L${w} ${y - 2} Q0 ${y + 6} ${-w} ${y + 4}`, "#ffe2b8");
        if (detail) stroke(`M${-w + 4} ${y + 1} l${w} -5`, "#e79b6c", 2);
      }
      oval(9, 30, 13, 14, "#fff1ce");
      oval(12, 30, 8, 10, "#834541");
      break;
    }
    case 18: { // 모자반
      stroke("M-24 38 Q9 18 10 -34 M-12 29 Q13 29 32 7 M-2 15 Q-22 2 -21 -17", "#627733", 5);
      for (const [x, y, a] of [[-11, 26, -1.3], [-12, 5, -1.17], [-20, -11, -0.38], [5, -5, -0.6], [10, -20, 0.2], [7, -7, 1.08], [4, 14, 1.18], [17, 22, 1.55], [28, 12, 0.35]]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        shape("M0 0 Q-10 -11 1 -26 Q11 -12 0 0", a < 0 ? "#609451" : "#90ac42");
        stroke("M0 -3 V-15", "#436f3b", 2);
        ctx.restore();
      }
      for (const [x, y] of [[-9, 15], [4, 24], [13, -14], [-18, -6], [19, 13]]) {
        dot(x, y, 5, "#ad792d");
        dot(x - 1, y - 1, 4, "#e7af3f");
      }
      break;
    }
    case 19: { // 작은 게
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        for (const d of ["M20 4 L36 3 L44 11", "M21 10 L34 14 L38 24", "M14 14 L25 22 L26 31"]) {
          stroke(d, "#d65037", 5);
        }
        stroke("M20 1 Q35 1 35 -13", "#bc402f", 7);
        shape("M34 -7 C22 -9 21 -23 30 -30 L34 -20 L43 -33 Q55 -12 34 -7", "#f45836");
        stroke("M39 -13 Q45 -16 44 -22", "#ffaf64", 3);
        stroke("M12 -6 L14 -17", "#dc5432", 6);
        dot(14, -17, 6, CREAM);
        dot(13, -17, 3.7, "#472f36");
        ctx.restore();
      }
      shape("M-26 -4 Q0 -21 26 -4 Q24 22 0 22 Q-24 22 -26 -4", "#d74930");
      oval(0, 2, 25, 14, "#ff8245");
      stroke("M-12 -4 Q-5 -8 3 -6", "#ffbf73", 4);
      stroke("M-4 6 Q0 10 4 6", "#883125", 2.5);
      break;
    }
    case 20: { // 화려한 소라게
      shape("M-44 9 Q-47 -10 -34 -17 L-39 -36 L-19 -30 L-6 -45 L2 -28 Q24 -23 22 6 L5 20Z", "#623e9e");
      shape("M-42 1 Q-39 -24 -13 -28 Q14 -30 20 -4 Q-7 -12 -28 13Z", "#995ad0");
      shape("M-40 -6 Q-27 -29 -9 -26 Q-23 -15 -27 5Z M-1 -26 Q7 -24 12 -18 L-1 -4 L-11 -5Z", "#60daca");
      stroke("M-39 -34 L-29 -25 M-7 -40 L-6 -31", "#ffca56", 5);
      for (const [u, v] of [[-34, -8], [-26, -17], [-15, -13], [10, -10]]) dot(u, v, 2.6, CREAM);
      oval(-4, 9, 29, 17, "#ffd077");
      oval(-3, 11, 25, 14, "#473465");
      for (const d of ["M-10 13 Q-34 9 -39 30", "M-5 16 Q-24 20 -21 37", "M5 17 Q-5 24 -3 38", "M16 15 Q26 21 22 35"]) {
        stroke(d, "#b53862", 8);
        stroke(d, "#ff7892", 4);
      }
      oval(9, 12, 17, 13, "#fa5b75");
      for (const u of [3, 18]) {
        stroke(`M${u} 10 l2 -14`, "#fa5b75", 6);
        dot(u + 2, -5, 5.5, CREAM);
        dot(u + 3, -5, 3.2, "#322649");
      }
      shape("M24 17 Q20 1 32 -8 L36 3 L46 -5 Q55 17 36 23 Q28 24 24 17", "#e93667");
      stroke("M29 13 Q34 17 44 12", "#ffaf57", 4);
      dot(35, 8, 2, CREAM);
      dot(7, 24, 6, "#ff9160");
      break;
    }
  }
  ctx.restore();
}

/** 땅에 놓인 크기 (cm → 그림) */
export const findLen = (size: number) => Math.min(52, 14 + size * 1.1);

/** 가방·카드용 그림 */
export function findCanvas(sp: number, w: number, h: number, dark = false): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  drawFind(ctx, sp, w / 2, h / 2, Math.min(w, h) * 0.85, dark);
  return c;
}
