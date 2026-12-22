/** 아이가 벽에 붙인 크레파스 그림: 같은 것 여러 개와, 그림마다 조금씩 가까워지는 키 큰 사람. 금고 칸 위 표시도 같은 그림을 쓴다 */
export type Mark = "flower" | "star" | "fish" | "apple";
export const MARKS: readonly Mark[] = ["flower", "star", "fish", "apple"];
export const PAPER = { w: 320, h: 230 };

type C = CanvasRenderingContext2D;
/** 같은 씨앗이면 같은 그림 */
export function seeded(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 크레파스로 두 번 그은 듯한 선 */
export function crayon(c: C, color: string, width: number, rnd: () => number, path: (j: () => number) => void): void {
  c.strokeStyle = color;
  c.lineCap = c.lineJoin = "round";
  for (let i = 0; i < 2; i++) {
    c.lineWidth = width * (i ? 0.6 : 1);
    c.globalAlpha = i ? 0.9 : 0.6;
    c.beginPath();
    path(() => (rnd() - 0.5) * width * 0.9);
    c.stroke();
  }
  c.globalAlpha = 1;
}

/** 표시 하나 (가운데 x, y · 반지름 r) */
export function drawMark(c: C, m: Mark, x: number, y: number, r: number, rnd: () => number): void {
  const w = r * 0.2;
  if (m === "flower") {
    crayon(c, "#3f7a3a", w, rnd, (j) => { c.moveTo(x + j(), y + r * 0.2); c.lineTo(x + j(), y + r * 1.25); });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      crayon(c, "#c2413b", w, rnd, (j) => c.ellipse(x + Math.cos(a) * r * 0.5 + j() * 0.4, y + Math.sin(a) * r * 0.5, r * 0.34, r * 0.3, a, 0, 7));
    }
    crayon(c, "#d9a21f", w * 1.4, rnd, () => c.arc(x, y, r * 0.14, 0, 7));
  } else if (m === "star") {
    crayon(c, "#d9a21f", w * 1.1, rnd, (j) => {
      for (let i = 0; i <= 5; i++) {
        const a = ((i * 2) / 5) * Math.PI * 2 - Math.PI / 2;
        c.lineTo(x + Math.cos(a) * r + j(), y + Math.sin(a) * r + j());
      }
    });
  } else if (m === "fish") {
    crayon(c, "#2f62a8", w, rnd, (j) => {
      c.ellipse(x - r * 0.15, y, r * 0.75, r * 0.45, 0, 0, 7);
      c.moveTo(x + r * 0.55, y);
      c.lineTo(x + r * 1.05 + j(), y - r * 0.42);
      c.lineTo(x + r * 1.05 + j(), y + r * 0.42);
      c.lineTo(x + r * 0.55, y);
    });
    crayon(c, "#2f62a8", w, rnd, () => c.arc(x - r * 0.5, y - r * 0.08, r * 0.05, 0, 7));
  } else {
    const body = () => {
      c.moveTo(x, y - r * 0.38);
      c.bezierCurveTo(x - r * 0.95, y - r * 0.85, x - r * 1.05, y + r * 0.7, x - r * 0.22, y + r * 0.78);
      c.quadraticCurveTo(x, y + r * 0.66, x + r * 0.22, y + r * 0.78);
      c.bezierCurveTo(x + r * 1.05, y + r * 0.7, x + r * 0.95, y - r * 0.85, x, y - r * 0.38);
    };
    c.fillStyle = "rgba(176,50,44,0.5)";
    c.beginPath(); body(); c.fill();
    crayon(c, "#a8322d", w * 1.1, rnd, body);
    crayon(c, "#5a4326", w, rnd, (j) => { c.moveTo(x, y - r * 0.4); c.lineTo(x + r * 0.12 + j() * 0.5, y - r * 0.95); });
    crayon(c, "#4f7d2c", w, rnd, () => c.ellipse(x + r * 0.42, y - r * 0.82, r * 0.24, r * 0.1, -0.5, 0, 7));
  }
}

/** 검게 덧칠한 키 큰 사람 (발 자리 x, y · 키 h) */
function tall(c: C, x: number, y: number, h: number, rnd: () => number): void {
  crayon(c, "#17141a", h * 0.05, rnd, (j) => {
    for (let i = 0; i < 9; i++) c.lineTo(x + (i % 2 ? 1 : -1) * h * (0.05 + i * 0.012) + j(), y - h * 0.72 + (i / 8) * h * 0.72);
  });
  crayon(c, "#17141a", h * 0.05, rnd, (j) => {
    for (let i = 0; i < 26; i++) c.lineTo(x + Math.cos(i * 2.4) * h * 0.1 * (i / 26) + j(), y - h * 0.84 + Math.sin(i * 2.4) * h * 0.13 * (i / 26));
  });
  crayon(c, "#17141a", h * 0.03, rnd, (j) => {
    c.moveTo(x - h * 0.05, y - h * 0.66); c.lineTo(x - h * 0.2 + j(), y - h * 0.18);
    c.moveTo(x + h * 0.05, y - h * 0.66); c.lineTo(x + h * 0.22 + j(), y - h * 0.2);
  });
  c.fillStyle = "#efe6d2";
  for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * h * 0.04, y - h * 0.85, h * 0.018, 0, 7); c.fill(); }
}
function child(c: C, x: number, y: number, h: number, rnd: () => number): void {
  crayon(c, "#7b4a2c", h * 0.07, rnd, (j) => {
    c.arc(x, y - h * 0.76, h * 0.2, 0, 7);
    c.moveTo(x, y - h * 0.56); c.lineTo(x + j(), y - h * 0.24);
    c.lineTo(x - h * 0.14, y); c.moveTo(x, y - h * 0.24); c.lineTo(x + h * 0.14, y);
    c.moveTo(x - h * 0.2, y - h * 0.36); c.lineTo(x, y - h * 0.48); c.lineTo(x + h * 0.2, y - h * 0.36);
  });
}

/**
 * 그림 한 장 (PAPER 크기). near 0~3: 키 큰 사람이 얼마나 다가왔나, gone: 그 사람만 없어졌다 (자국만 남는다)
 */
export function paintDrawing(c: C, m: Mark, count: number, near: number, gone: boolean, seed: number): void {
  const rnd = seeded(seed + 11);
  const { w, h } = PAPER;
  c.fillStyle = "#d8ceb4";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "rgba(96,74,44,0.16)";
  for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 34, 3 + rnd() * 12, rnd() * 3, 0, 7); c.fill(); }
  c.strokeStyle = "rgba(80,62,40,0.35)";
  c.lineWidth = 1;
  c.beginPath(); c.moveTo(w * 0.5, 0); c.lineTo(w * 0.51, h); c.moveTo(0, h * 0.52); c.lineTo(w, h * 0.5); c.stroke();
  crayon(c, "#4c6b38", 4, rnd, (j) => { for (let x = 6; x <= w - 6; x += 22) c.lineTo(x, h - 20 + j() * 1.6); });
  child(c, 44, h - 20, 56, rnd);
  // 표시는 겹치지 않게 줄 맞춰, 조금씩 비뚤게
  const cols = Math.ceil(count / 2);
  // 키 큰 사람과 겹쳐 세기 헷갈리지 않는 자리
  const [from, wide] = [[84, 160], [84, 156], [80, 146], [130, 176]][near];
  for (let i = 0; i < count; i++) {
    const row = i < cols ? 0 : 1;
    const n = row ? count - cols : cols;
    const k = row ? i - cols : i;
    drawMark(c, m, from + ((k + 0.5) / n) * wide + (rnd() - 0.5) * 6, 52 + row * 64 + (rnd() - 0.5) * 12, 19, rnd);
  }
  const x = [288, 280, 268, 88][near], tallness = [78, 108, 146, 150][near];
  if (!gone) return tall(c, x, h - 18, tallness, rnd);
  // 있던 자리만 하얗게
  c.fillStyle = "rgba(240,232,212,0.75)";
  c.beginPath();
  c.ellipse(x, h - 18 - tallness * 0.84, tallness * 0.11, tallness * 0.14, 0, 0, 7);
  c.moveTo(x - tallness * 0.08, h - 18 - tallness * 0.7);
  c.lineTo(x + tallness * 0.08, h - 18 - tallness * 0.7);
  c.lineTo(x + tallness * 0.16, h - 18);
  c.lineTo(x - tallness * 0.16, h - 18);
  c.fill();
}
