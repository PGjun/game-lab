/**
 * 빙고 슬롯 규칙 (서버도 씀: DOM 금지). 블랙잭 탁자 왼편 풀밭 기계 (자리 world.ts SLOT).
 * 3×3 판에서 같은 그림 3개가 한 줄로 이어지면 빙고 (가로 3 · 세로 3 · 대각선 2).
 * 진짜 슬롯처럼 릴마다 정해진 띠가 있고, 돌릴 때마다 서버가 릴마다 멈출 칸을 고르게 하나 뽑는다 (village.ts slot).
 * 세로 빙고는 띠에 같은 그림이 3칸 쌓인 곳에서만 나와 드물다. 이론값은 띠 전체를 다 세어 낸다.
 */

/** 걸 수 있는 돈 (이 중 하나만 받는다) */
export const SLOT_BETS = [100, 200, 300, 400, 500];
/** 한 번 돌리고 다음까지 (ms, 서버). 기계가 도는 시간보다 짧게: 막는 건 몰아 보내기뿐 */
export const SLOT_GAP = 1000;

/** 그림 번호 (싼 것부터) */
export const APPLE = 0, SHELL = 1, STAR = 2, FISH = 3, GOLD = 4, SEVEN = 5;
export const SYMBOL_N = 6;

/** 한 줄 빙고면 베팅의 몇 배 */
export const PAY = [1, 2, 3, 5, 20, 77];

/** 이어지는 줄 8개: [릴, 줄] 세 칸 */
export type Cell = [number, number];
export const LINES: Cell[][] = [
  [[0, 0], [1, 0], [2, 0]],
  [[0, 1], [1, 1], [2, 1]],
  [[0, 2], [1, 2], [2, 2]],
  [[0, 0], [0, 1], [0, 2]],
  [[1, 0], [1, 1], [1, 2]],
  [[2, 0], [2, 1], [2, 2]],
  [[0, 0], [1, 1], [2, 2]],
  [[0, 2], [1, 1], [2, 0]],
];

/** 릴 띠: 그림마다 [낱칸 수, 3칸 묶음 수]. 묶음이 세로 빙고를 만든다.
 *  지금 값: 이론 환수율 약 94.5% · 빙고 약 4번에 1번 · 두 줄 이상 약 1/35 · 7 빙고 약 1/820 */
const REEL_PLAN: [number, number][][] = [
  // 사과    가리비   불가사리  도미    금괴    7
  [[6, 1], [6, 0], [6, 0], [5, 0], [4, 0], [2, 0]],
  [[6, 0], [5, 1], [7, 0], [5, 0], [4, 0], [2, 0]],
  [[6, 0], [6, 0], [6, 0], [5, 1], [4, 0], [2, 0]],
];

/** 띠 만들기: 낱칸·묶음을 고르게 흩고, 같은 그림 덩어리가 맞붙지 않게 한다 (정해진 순서라 띠는 늘 같다) */
function makeStrip(plan: [number, number][]): number[] {
  const blocks: { s: number; n: number; at: number }[] = [];
  plan.forEach(([singles, stacks], s) => {
    const total = singles + stacks;
    for (let k = 0; k < total; k++) blocks.push({ s, n: k < stacks ? 3 : 1, at: ((k + 0.5) / total + s * 0.137) % 1 });
  });
  blocks.sort((a, b) => a.at - b.at || a.s - b.s);
  const len = blocks.length;
  for (let i = 0; i < len; i++) {
    const next = (i + 1) % len;
    if (blocks[next].s !== blocks[i].s) continue;
    const j = blocks.findIndex((b, k) => k > next && b.s !== blocks[i].s && blocks[(k + 1) % len].s !== blocks[i].s && blocks[k - 1].s !== blocks[i].s);
    if (j > 0) [blocks[next], blocks[j]] = [blocks[j], blocks[next]];
  }
  return blocks.flatMap((b) => Array<number>(b.n).fill(b.s));
}
export const STRIPS = REEL_PLAN.map(makeStrip);

/** 멈춘 칸(릴마다 띠 번호, 가운데 줄)으로 보이는 3×3: grid[릴][줄] */
export function board(stops: number[]): number[][] {
  return stops.map((stop, r) => {
    const s = STRIPS[r];
    return [-1, 0, 1].map((d) => s[(stop + d + s.length) % s.length]);
  });
}

export type Bingo = { line: number; sym: number; pay: number };
export type SpinResult = { grid: number[][]; bingos: Bingo[]; /** 베팅의 몇 배 */ pay: number };

export function evaluate(stops: number[]): SpinResult {
  const grid = board(stops);
  const bingos: Bingo[] = [];
  LINES.forEach((cells, line) => {
    const [a, b, c] = cells.map(([r, row]) => grid[r][row]);
    if (a === b && b === c) bingos.push({ line, sym: a, pay: PAY[a] });
  });
  return { grid, bingos, pay: bingos.reduce((t, x) => t + x.pay, 0) };
}

/** 한 번 돌리기: 릴마다 따로 아무 칸이나 */
export function spinStops(rand = Math.random): number[] {
  return STRIPS.map((s) => Math.floor(rand() * s.length));
}

/** 띠 전체를 다 세어 낸 이론값 */
export function theory() {
  const [a, b, c] = STRIPS;
  let paySum = 0, hits = 0, multi = 0, seven = 0;
  for (let i = 0; i < a.length; i++)
    for (let j = 0; j < b.length; j++)
      for (let k = 0; k < c.length; k++) {
        const r = evaluate([i, j, k]);
        paySum += r.pay;
        if (r.bingos.length) hits++;
        if (r.bingos.length >= 2) multi++;
        if (r.bingos.some((x) => x.sym === SEVEN)) seven++;
      }
  const n = a.length * b.length * c.length;
  return { rtp: paySum / n, hit: hits / n, multi: multi / n, seven: seven / n };
}
