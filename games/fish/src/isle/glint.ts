import type { Cam } from "../camera";
import { onIsland } from "../island";
import { area } from "./area";
import type { C } from "./brush";

/** 바다 · 연못 · 호수 반짝임: 실처럼 가늘고 긴 빛이 하나씩 옆으로 퍼졌다 사라진다. W×H 칸마다 하나, 벽돌처럼 엇갈리게 놓고 조금씩 흩뜨린다 */
const W = 130, H = 76;
type Glint = { x: number; y: number; /** 길이 절반 */ w: number; /** 깜빡이는 빠르기 · 때 */ speed: number; ph: number };

/** 칸 번호로 정해지는 0~1 (k 마다 다른 값) */
const odd = (n: number, k: number) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
/** 칸마다 처음 볼 때 한 번 정한다 (땅 · 강 곁이면 null) */
const glints = new Map<number, Glint | null>();
function glintAt(i: number, j: number): Glint | null {
  const key = j * 10000 + i, had = glints.get(key);
  if (had !== undefined) return had;
  const n = i * 57 + j * 131, x = (i + (j & 1) * 0.5 + 0.25 + odd(n, 1) * 0.5) * W, y = (j + 0.2 + odd(n, 2) * 0.6) * H;
  // 산 위 호수는 땅 위에 있어 따로 본다 (위쪽은 눈 둑 그림만큼 더 비운다)
  const lake = [[0, 0], [20, 0], [-20, 0], [0, 10], [0, -32]].every(([u, v]) => area("lake").has(x + u, y + v));
  const near = !lake && [[0, 0], [44, 0], [-44, 0], [0, 44], [0, -40]].some(([u, v]) => onIsland({ x: x + u, y: y + v }) || area("stream").has(x + u, y + v));
  const g = near ? null : { x, y, w: 9 + odd(n, 3) * 6, speed: 0.9 + odd(n, 4) * 0.5, ph: odd(n, 5) * 6.28 };
  glints.set(key, g);
  return g;
}
export function drawGlints(c: C, cam: Cam, t: number): void {
  c.fillStyle = "rgba(255,253,240,0.85)";
  c.beginPath();
  for (let j = Math.floor(cam.y0 / H) - 1; j * H < cam.y0 + cam.h; j++) for (let i = Math.floor(cam.x0 / W) - 2; i * W < cam.x0 + cam.w; i++) {
    const g = glintAt(i, j), on = g ? Math.min(1, 0.4 + Math.sin(t * g.speed + g.ph)) : 0;
    if (!g || on < 0.08) continue;
    const { x, y } = g, w = g.w * on, h = 2 * on;
    c.moveTo(x - w, y);
    c.quadraticCurveTo(x, y - h, x + w, y);
    c.quadraticCurveTo(x, y + h, x - w, y);
  }
  c.fill();
}
