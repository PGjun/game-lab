import type { BugKind } from "./bugs";
import { along } from "./tankkit";
import type { Perch, VivScene } from "./vivscene";

/**
 * 채집통 속 곤충의 움직임: 어항 물고기처럼 시각만으로 정해진다 (저장·상태 없음, 누가 봐도 같다).
 * 한 마디(P초)마다 다음 자리를 정해 옮겨 가고 나머지는 쉰다. 자리·길은 넣은 순서 n 마다 따로라 서로 안 겹친다.
 * a: 머리 방향, open: 날개를 편 정도 (0~1), glow: 반딧불이 빛
 */
export type BugMove = { x: number; y: number; a: number; open: number; glow: number };

const UP = -Math.PI / 2;
const hash = (n: number, i: number) => {
  const v = Math.sin(n * 127.1 + i * 311.7 + 17.3) * 43758.5453;
  return v - Math.floor(v);
};
const ease = (k: number) => { const u = Math.max(0, Math.min(1, k)); return u * u * (3 - 2 * u); };
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export function bugAt(s: VivScene, kind: BugKind, n: number, len: number, t: number): BugMove {
  const inside = (p: Perch): Perch => {
    const m = len * 0.45 + 3;
    return [Math.max(m, Math.min(s.w - m, p[0])), Math.max(s.cut + m, Math.min(s.h - 9, p[1]))];
  };
  const period = { butterfly: 9, moth: 13, dragonfly: 9, firefly: 11, beetle: 10 }[kind] + hash(n, 0) * 3;
  const at = t / period + n * 0.37;
  const i = Math.floor(at);
  const f = at - i;

  if (kind === "beetle") {
    // 길 양쪽 끝을 오간다: 돌아서고, 기어가고, 쉰다
    const lane = s.lanes[n % s.lanes.length];
    const spot = (j: number) => lane.from + (lane.to - lane.from) * (j % 2 ? 0.7 + hash(n, j) * 0.3 : hash(n, j) * 0.3);
    const go = ease((f - 0.08) / 0.6);
    const p = along(lane.c, spot(i) + (spot(i + 1) - spot(i)) * go);
    const ahead = i % 2 ? Math.PI : 0;
    const walking = f > 0.08 && f < 0.66 ? 1 : 0;
    return { x: p.x, y: p.y, a: p.a + turn(ahead + Math.PI, ahead, ease(f / 0.08)) + Math.sin(t * 11) * 0.06 * walking, open: 1, glow: 0 };
  }

  const seat = (j: number): Perch => inside(s.perches[(n + (j % 2 ? s.perches.length / 2 : 0)) % s.perches.length]);
  const lean = (j: number) => UP + (hash(n, j + 50) - 0.5) * 1.1;
  const from = seat(i);
  const to = seat(i + 1);

  if (kind === "dragonfly") {
    // 앉은 자리 → 허공에 멈춤 두 번 → 다음 자리. 옮길 때는 휙
    const air = (j: number): Perch => inside([s.w * (0.15 + 0.7 * hash(n, i * 2 + j + 9)), s.cut + (s.h - s.cut) * (0.2 + 0.28 * hash(n, i * 2 + j + 31))]);
    const stops: Perch[] = [from, air(0), air(1), to];
    const starts = [0, 0.22, 0.42];
    const leg = f < starts[1] ? 0 : f < starts[2] ? 1 : 2;
    const k = ease((f - starts[leg]) / 0.07);
    const head = (j: number) => (stops[j][0] >= stops[j - 1][0] ? -0.3 : Math.PI + 0.3);
    const a0 = leg ? head(leg) : lean(i);
    const a1 = leg < 2 ? head(leg + 1) : lean(i + 1);
    const flying = f < starts[2] + 0.07;
    const hover = flying && leg + k > 0.5 ? 1 : 0;
    const [p, q] = [stops[leg], stops[leg + 1]];
    return {
      x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k + Math.sin(t * 5 + n) * 0.8 * hover * (leg === 2 ? 1 - k : 1),
      a: turn(a0, a1, leg === 2 ? k : Math.min(1, k * 1.6)), open: flying ? (Math.floor(t * 24) % 2) : 0, glow: 0,
    };
  }

  // 나비·나방·반딧불이: 굽은 길로 날아가 앉는다
  const span = { butterfly: 0.42, moth: 0.24, firefly: 0.7 }[kind];
  const k = ease(f / span);
  const flying = f < span;
  const lift = Math.sin(Math.PI * k);
  const mid = inside([(from[0] + to[0]) / 2 + (hash(n, i + 5) - 0.5) * s.w * 0.5, Math.min(from[1], to[1]) - 6 - hash(n, i + 7) * 16]);
  const v = 1 - k;
  const bob = kind === "butterfly" ? 2.2 : kind === "moth" ? 1.8 : 1;
  const speed = kind === "firefly" ? 1.8 : 7;
  const [x, y] = [v * v * from[0] + 2 * v * k * mid[0] + k * k * to[0], v * v * from[1] + 2 * v * k * mid[1] + k * k * to[1]];
  const dir = Math.sign(to[0] - from[0]) * lift * 0.6;
  const beat = kind === "moth" ? 15 : 11;
  const rest = kind === "moth" ? 1 : 0.62 + 0.38 * Math.sin(t * 1.5 + n * 1.7);
  return {
    x: x + Math.sin(t * speed * 0.7 + n) * bob * lift, y: y + Math.sin(t * speed + n * 2) * bob * lift,
    a: turn(lean(i), lean(i + 1), k) + dir,
    open: flying ? Math.abs(Math.cos(t * beat + n)) : Math.max(0, Math.min(1, rest)),
    glow: kind === "firefly" ? Math.max(0, Math.sin(t * 1.9 + n * 2.3)) ** 0.7 : 0,
  };
}
