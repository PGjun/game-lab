import { BUGS } from "./bugs";
import { silhouette } from "./silhouette";

/** 크기(cm) → 그림 크기 (날개 폭 px) */
export const bugLen = (sp: number, size: number) => {
  const k = BUGS[sp].kind;
  if (k === "firefly") return 9 + size * 2;
  if (k === "dragonfly") return 18 + size * 2.2;
  if (k === "beetle") return 12 + size * 2;
  return 14 + size * 1.7;
};

// 고정된 도안의 경로는 프레임마다 파싱하지 않는다.
const paths = new Map<string, Path2D>();
function path(d: string) {
  let p = paths.get(d);
  if (!p) paths.set(d, p = new Path2D(d));
  return p;
}

export function drawBug(ctx: CanvasRenderingContext2D, sp: number, x: number, y: number, len: number, a: number, flap: number, dark = false): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a + Math.PI / 2);
  ctx.scale(len / 100, len / 100);
  drawBody(ctx, sp, flap, dark);
  ctx.restore();
}

// 중심이 원점인 100단위 도안.
function drawBody(c: CanvasRenderingContext2D, id: number, flap: number, dark: boolean) {
  const ink = "#343040", white = "#fffdf0";
  const butterflyBody = "M0 -16 Q5 -16 4 -9 C5 1 4 21 0 21 C-4 21 -5 1 -4 -9 Q-5 -16 0 -16Z";
  c.lineJoin = c.lineCap = "round";
  function paint(p: Path2D, color: string, width: number, edge = ink) {
    if (color) { c.fillStyle = color; c.fill(p); }
    if (width) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(p); }
  }
  const shape = (d: string, color: string, width = 2) => paint(path(d), color, width);
  const line = (d: string, color = ink, width = 2) => paint(path(d), "", width, color);
  function oval(x: number, y: number, rx: number, ry: number, color: string, width = 0, angle = 0) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    paint(p, color, width);
  }
  function both(fn: () => void) {
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      fn();
      c.restore();
    }
  }
  function feelers(y: number, color: string) {
    both(() => line(`M4 ${y} q3 -10 12 -14`, color, 3));
  }
  const b = BUGS[id];
  const w = b.wing, m = b.mark;
  if (b.look === "moonStag") {
    const midnight = "#303751";
    both(() => {
      // 안쪽으로 휘어지는 큰턱과 짧은 안쪽 돌기
      shape("M7 -12 C19 -24 26 -39 6 -53 C31 -51 35 -30 19 -10Z", midnight, 0);
      shape("M21 -27 L9 -36 L23 -34Z", midnight, 0);
      shape("M6 -53 Q24 -52 28 -38 L20 -35 Q19 -45 6 -53Z", m, 0);
    });
    shape("M-23 5 Q-24 -9 -19 -16 Q0 -22 19 -16 Q24 -9 23 5Z", midnight, 0);
    shape("M-25 3 Q0 -4 25 3 C32 28 20 48 0 48 C-20 48 -32 28 -25 3Z", "#405581", 0);
    both(() => {
      shape("M2 5 Q14 3 23 6 Q26 27 13 37 Q6 42 2 41Z", w, 0);
    });
    shape("M-15 13 Q0 30 15 13 C12 34 -12 34 -15 13Z", "#ffdf8a", 0);
    return;
  }
  function wings(draw: () => void) {
    const moth = b.kind === "moth";
    c.save();
    if (b.kind === "dragonfly") c.globalAlpha *= 1 - .3 * Math.abs(Math.sin(flap * 20));
    else c.scale(.25 + .75 * Math.abs(Math.cos(flap * (moth ? 9 : 7))), 1);
    both(draw);
    c.restore();
  }
  if (b.kind === "butterfly") {
    const body = ["#55565a", "#725333", "#475481", "#493b34", "#292c3d", "#583936", "#705185"][id];
    both(() => line("M2 -10 Q4 -21 12 -25", body, 2.5));
    wings(() => {
      switch (id) {
        case 0: // 흰나비
          shape("M1 1 C18 -6 40 1 36 18 C32 36 9 39 3 20Z", "#ecebd5", 0);
          shape("M1 5 C5 -18 21 -34 37 -34 C51 -34 53 -19 45 -5 Q35 12 1 5Z", "#fffef5", 0);
          shape("M24 -31 Q31 -34 37 -34 C51 -34 53 -19 45 -5 Q44 -24 24 -31Z", body, 0);
          oval(26, -9, 4, 4, body);
          break;
        case 1: // 노랑나비
          shape("M1 0 C22 -8 42 2 35 20 Q29 33 11 31 Q2 27 1 0Z", "#efb33b", 0);
          shape("M1 6 Q5 -17 39 -36 Q47 -41 48 -30 Q53 -8 39 2 Q28 9 1 6Z", "#ffe367", 0);
          shape("M31 -31 L39 -36 Q47 -41 48 -30 Q51 -15 45 -6 L41 -16 L37 -15 Q39 -25 31 -31Z", "#795536", 0);
          oval(21, 14, 4, 4, "#fff1a4");
          break;
        case 2: // 부전나비
          shape("M2 -2 C46 -10 50 25 27 32 Q3 39 2 14Z", "#718bd1", 0);
          shape("M2 4 C1 -34 35 -41 46 -21 C56 -2 34 15 2 4Z", "#98c7f5", 0);
          shape("M4 4 Q15 -16 36 -17 Q33 -1 4 4Z", "#bde4fc", 0);
          oval(28, 21, 4, 4, body);
          oval(17, 25, 3, 3, white);
          break;
        case 3: // 호랑나비
          shape("M1 0 Q40 -9 37 16 Q36 25 28 25 L31 43 Q25 44 19 30 Q4 34 1 14Z", body, 0);
          shape("M4 1 L32 2 Q30 18 13 23Z", w, 0);
          shape("M1 5 Q12 -31 45 -38 Q54 -39 47 -15 Q42 9 1 5Z", body, 0);
          shape("M4 1 Q8 -13 18 -19 L17 -6 L26 -25 L35 -29 L29 -12 L41 -24 Q39 -11 34 -5Z", w, 0);
          oval(24, 20, 4, 4, "#ed8255");
          break;
        case 4: // 제비나비
          shape("M1 2 Q46 -10 36 15 Q31 24 36 44 Q26 42 21 28 Q4 35 1 2Z", "#35445a", 0);
          shape("M1 5 C12 -25 39 -39 50 -39 Q51 -19 42 -7 Q34 4 1 5Z", w, 0);
          shape("M4 5 Q19 -15 44 -23 Q34 -7 4 5Z M6 8 Q22 2 32 5 Q23 16 6 8Z", m, 0);
          oval(23, 21, 4, 3, "#ff8c74");
          break;
        case 5: // 왕나비
          shape("M1 0 C30 -10 46 16 30 32 Q12 46 3 22Z", "#a55f43", 0);
          shape("M4 3 Q34 3 25 24 Q12 33 4 3Z", w, 0);
          shape("M1 5 C5 -17 32 -44 46 -37 Q56 -32 46 -11 Q38 8 1 5Z", body, 0);
          shape("M6 -3 Q16 -25 34 -28 Q26 -14 6 -3Z M10 0 Q26 -6 37 -17 Q38 0 10 0Z", w, 0);
          oval(43, -27, 3, 3, white);
          break;
        case 6: // 무지개나비
          shape("M1 1 Q42 -12 38 15 Q36 26 24 26 Q10 43 4 26Z", "#a98ad9", 0);
          shape("M3 3 Q21 -4 38 5 Q33 21 9 18Z", "#78d7cf", 0);
          shape("M1 4 C7 -24 22 -39 34 -31 C49 -44 56 -16 41 -3 Q30 7 1 4Z", "#f598bb", 0);
          shape("M2 4 Q15 -21 49 -21 Q48 -10 41 -3 Q30 7 2 4Z", "#ffdb79", 0);
          shape("M2 4 Q22 -11 46 -9 Q44 5 32 9 Q14 10 2 4Z", "#93ccf3", 0);
          shape("M23 -27 Q24 -20 30 -19 Q24 -18 23 -11 Q22 -18 16 -19 Q22 -20 23 -27Z", white, 0);
          break;
      }
    });
    shape(butterflyBody, body, 0);
  } else if (b.kind === "moth") {
    const silk = id === 14;
    wings(() => {
      if (silk) {
        shape("M2 0 C20 -9 47 2 40 22 Q35 37 16 32 Q5 30 2 0Z", "#bf7849", 0);
        shape("M2 -12 Q15 -35 41 -29 Q52 -26 51 9 Q30 0 4 9Z", w, 0);
        oval(24, 18, 8, 8, m);
        oval(24, 18, 4, 4, "#ffe6a8");
        oval(31, -13, 5, 4, m);
      } else {
        shape("M3 -7 Q29 -4 34 25 Q25 35 5 29Z", "#a38a70", 0);
        shape("M2 -16 C23 -18 39 -4 44 21 Q26 18 4 25Z", w, 0);
        shape("M15 -3 Q28 1 39 9 L42 16 Q28 8 15 -3Z", "#ebdbb9", 0);
      }
    });
    both(() => oval(7, -19, 2.5, 8, m, 0, .82));
    shape(butterflyBody, m, 0);
  } else if (b.kind === "dragonfly") {
    if (id === 8) { // 실잠자리
      line("M0 -10 V45", m, 5);
      line("M0 31 V41", w, 5);
      wings(() => {
        shape("M2 -11 C20 -5 41 19 34 24 Q26 30 2 -8Z", "#acdcd6", 0);
        shape("M3 -14 Q49 -23 49 -12 Q48 -4 3 -10Z", "#f3fcfa", 0);
      });
    } else {
      const emperor = id === 10, giant = id === 11;
      const tail = emperor || giant ? m : w;
      shape("M-6 -6 L6 -6 L3 42 Q0 48 -3 42Z", tail, 0);
      if (giant) {
        for (const y of [6, 18, 30]) line(`M-3 ${y} h6`, w, 5);
      } else if (emperor) {
        oval(0, 6, 6, 10, "#79cdde");
      } else {
        shape("M-4 27 H4 L3 42 Q0 48 -3 42Z", m, 0);
      }
      wings(() => {
        if (id === 9) { // 고추잠자리
          shape("M3 -10 Q45 -12 46 9 Q40 21 3 -6Z", "#f4d4a3", 0);
          shape("M3 -13 C19 -25 52 -31 49 -19 Q46 -9 3 -10Z", "#fff9e9", 0);
        } else if (emperor || giant) {
          shape("M3 -12 Q54 -18 50 6 Q43 17 3 -6Z", "#a9d4dc", 0);
          shape("M3 -14 C24 -34 51 -37 50 -25 Q48 -15 3 -11Z", "#f3fcfa", 0);
          if (giant) oval(44, -25, 4, 2.5, "#776042");
        } else { // 밀잠자리
          shape("M3 -12 C20 -15 52 -9 48 4 C44 15 21 5 3 -6Z", "#b3dbe3", 0);
          shape("M3 -14 C15 -24 47 -38 50 -27 C53 -16 24 -14 3 -11Z", "#f3fcfa", 0);
        }
      });
    }
    // 가슴 위에 둥근 겹눈 두 개를 얹는다.
    c.save();
    if (id === 8) c.scale(.72, 1);
    shape("M-9 -20 C-7 -16 -10 -12 -8 -6 Q-6 1 0 1 Q6 1 8 -6 C10 -12 7 -16 9 -20 Q0 -29 -9 -20Z",
      id === 7 ? "#658fa8" : w, 0);
    c.restore();
    const radius = id === 8 ? 5.5 : 6.5;
    both(() => oval(radius - .5, -25, radius, radius, id === 11 ? "#43876a" : m));
  } else if (b.kind === "firefly") {
    const star = id === 15;
    if (!dark) {
      const glow = c.createRadialGradient(0, 21, 10, 0, 21, 39);
      glow.addColorStop(0, m);
      glow.addColorStop(1, m + "00");
      c.fillStyle = glow;
      c.fillRect(-39, -18, 78, 78);
    }
    feelers(-23, w);
    oval(0, 9, 15, 26, w);
    oval(0, 24, 14, 15, star ? "#93c8ee" : "#d1e558");
    if (star) {
      shape("M0 12 Q2 22 11 24 Q2 26 0 36 Q-2 26 -11 24 Q-2 22 0 12Z", white, 0);
    } else {
      oval(0, 25, 9, 9, "#fffbb2");
    }
    both(() => {
      shape("M5 -12 C32 -21 48 7 34 13 Q21 18 5 -12Z", star ? "#c1bced" : "#f6f9df", 0);
      oval(13, 0, 8, 19, star ? "#59679d" : "#755342", 0, -.56);
    });
    shape("M-10 -18 Q-10 -30 0 -30 Q10 -30 10 -18Z", w, 0);
    shape("M-14 -11 Q-13 -24 0 -24 Q13 -24 14 -11 Q9 -4 0 -3 Q-9 -4 -14 -11Z",
      star ? "#9981c8" : "#e57449", 0);
  } else if (b.look === "dots") {
    const charcoal = "#413637";
    feelers(-22, charcoal);
    shape("M-23 -11 Q-21 -31 0 -31 Q21 -31 23 -11Z", charcoal, 0);
    oval(0, 9, 33, 31, "#bb4435");
    oval(0, 6, 33, 29, "#f35e43");
    line("M0 -21 V36", "#a83830", 3);
    both(() => {
      oval(12, -9, 5, 5, charcoal);
      oval(23, 6, 5.5, 5.5, charcoal);
      oval(11, 22, 5, 5, charcoal);
    });
  } else if (b.look === "long") {
    both(() => {
      line("M7 -22 C24 -69 56 -35 43 -6", w, 4);
      line("M19 -39 Q23 -42 26 -42 M44 -26 L45 -20", m, 4);
    });
    shape("M-18 -6 Q-18 -15 -12 -20 Q-13 -29 0 -29 Q13 -29 12 -20 Q18 -15 18 -6Z", w, 0);
    shape("M-18 -6 Q0 -15 18 -6 Q23 43 0 43 Q-23 43 -18 -6Z", "#465260", 0);
    both(() => {
      oval(10, 2, 4, 4, m);
      oval(7, 17, 3, 3, m);
      oval(11, 29, 3, 3, m);
    });
  } else if (b.look === "horn" || b.look === "jaw") {
    const horn = b.look === "horn";
    const shell = horn ? "#99583a" : "#554341";
    const dark = horn ? "#663c2e" : "#382d31";
    both(() => {
      if (!horn) shape("M5 -12 Q28 -28 13 -50 Q40 -34 16 -10Z M16 -26 L8 -32 L20 -34Z", dark, 0);
    });
    oval(0, 16, horn ? 26 : 23, 28, shell);
    line("M0 6 V42", dark, 3);
    shape(horn
      ? "M-24 1 Q-24 -13 -13 -17 Q0 -26 13 -17 Q24 -13 24 1 Q0 12 -24 1Z"
      : "M-22 1 L-20 -14 Q-18 -20 -11 -20 H11 Q18 -20 20 -14 L22 1 Q0 8 -22 1Z", dark, 0);
    if (horn) shape("M-5 -11 L-4 -35 Q-16 -40 -14 -52 L0 -43 L14 -52 Q16 -40 4 -35 L5 -11Z", dark, 0);
  } else if (b.look === "shine") {
    feelers(-25, "#276f61");
    shape("M-21 -10 Q-18 -30 0 -32 Q18 -30 21 -10Z", "#287b6c", 0);
    shape("M-21 -10 Q0 -21 21 -10 Q25 25 0 46 Q-25 25 -21 -10Z", w, 0);
    both(() => {
      shape("M8 -13 L16 -12 Q20 16 4 35 Q12 14 8 -13Z", "#bb537b", 0);
      shape("M5 -14 L9 -13 Q12 13 4 30Z", "#f1c95c", 0);
    });
  }
}

/** 반딧불이 빛 (밤 빛 칠할 때 "lighter" 로 덧그린다) */
export function drawGlow(ctx: CanvasRenderingContext2D, sp: number, x: number, y: number, t: number, id: number, alpha: number): void {
  const b = BUGS[sp];
  if (b.kind !== "firefly") return;
  const pulse = 0.55 + 0.45 * Math.sin(t * 3 + id);
  const r = 16 + pulse * 10;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hexA(b.mark, 0.85 * pulse * alpha));
  g.addColorStop(1, hexA(b.mark, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

/** 작은 캔버스에 곤충 하나 (카드·도감용, 날개를 편 모습) */
export function bugCanvas(sp: number, w: number, h: number, dark = false): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  const kind = BUGS[sp].kind;
  const len = Math.min(w, h) * (kind === "firefly" ? 0.6 : 0.9);
  drawBug(ctx, sp, w / 2, h / 2, len, -Math.PI / 2, 0, dark);
  if (dark) silhouette(ctx, w, h);
  return c;
}
