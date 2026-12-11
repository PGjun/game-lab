/**
 * 맵 검사 (pnpm check): 섬·길·물건을 바꾼 뒤 깨진 데가 없나 숫자로 확인한다. 하나라도 실패하면 끝 코드 1.
 * 화면 모양(그림이 사라짐·어색함)과 속도는 못 본다: 그건 화면으로 확인한다.
 * 새로 지킬 것이 생기면 아래에 check(...) 한 줄을 늘린다.
 */
import {
  BOULDERS, BREAKWATER, HEADLAND, inPoly, LAWN, NORTH_PIER, OLD_TREE, onIsland, polyDist, SAFE, WRECK,
} from "../src/island";
import type { Vec } from "../src/types";
import { SPAWN, TREES, walk, walkable } from "../src/world";

let failed = 0;
function check(name: string, ok: boolean, detail = ""): void {
  if (!ok) failed++;
  console.log(`${ok ? "✓" : "✗"} ${name}${!ok && detail ? ` (${detail})` : ""}`);
}

// SAFE 네모 (빠른 길): 네 변이 모두 잔디 안, 경계에서 20 이상 떨어져야 한다
const safeBad: Vec[] = [];
for (let x = SAFE.x0; x <= SAFE.x1; x += 10) for (const y of [SAFE.y0, SAFE.y1]) safeBad.push({ x, y });
for (let y = SAFE.y0; y <= SAFE.y1; y += 10) for (const x of [SAFE.x0, SAFE.x1]) safeBad.push({ x, y });
const outside = safeBad.filter((p) => !inPoly(p, LAWN) || polyDist(p, LAWN) < 20);
check("SAFE 네모가 잔디 안", outside.length === 0, `밖으로 나간 점 ${outside.length}개, 예: ${JSON.stringify(outside[0])}`);

// 큰 바위·야자는 땅 위
const wet = BOULDERS.filter((b) => !onIsland(b, 30));
check(`큰 바위 ${BOULDERS.length}개 모두 땅 위`, wet.length === 0, `물에 빠짐: ${JSON.stringify(wet)}`);
const palms = TREES.filter((t) => t.kind === 3);
const wetPalms = palms.filter((p) => !onIsland(p, 20));
check(`야자 ${palms.length}그루 모두 땅 위`, wetPalms.length === 0, `물가 밖: ${JSON.stringify(wetPalms)}`);

// 걸어서 닿나: 첫 자리에서 20px 칸으로 칠해 본다
const S = 20;
const seen = new Set<string>();
const stack = [[Math.round(SPAWN[0].x / S), Math.round(SPAWN[0].y / S)]];
while (stack.length) {
  const [i, j] = stack.pop()!;
  const k = `${i},${j}`;
  if (seen.has(k) || !walkable({ x: i * S, y: j * S })) continue;
  seen.add(k);
  stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
}
const reach = (p: Vec) => {
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (seen.has(`${Math.round(p.x / S + dx)},${Math.round(p.y / S + dy)}`)) return true;
  return false;
};
const places: [string, Vec][] = [
  ["북쪽 잔교 끝", { x: NORTH_PIER.end.x + 90, y: NORTH_PIER.end.y + 40 }],
  ["방파제 가운데", { x: BREAKWATER.stem.x + 200, y: BREAKWATER.stem.y + 32 }],
  ["방파제 끝(등대 앞)", { x: BREAKWATER.end.x + 30, y: BREAKWATER.end.y + 120 }],
  ["갯바위 끝", HEADLAND],
  ["난파선 옆", { x: WRECK.x + 140, y: WRECK.y }],
  ["깊은 숲 큰 나무", { x: OLD_TREE.x, y: OLD_TREE.y + 80 }],
  ["북동쪽 끝", { x: 3300, y: -900 }],
  ["서 집터", { x: -330, y: 1000 }],
  ["북 집터", { x: 640, y: -300 }],
  ["동 집터", { x: 2530, y: 980 }],
];
for (const [name, p] of places) check(`걸어서 닿음: ${name}`, reach(p), JSON.stringify(p));

// 벽에 비스듬히 밀면 멈추지 않고 미끄러진다 (해안선·강가)
const slides: [string, Vec, Vec][] = [
  ["서쪽 해안", { x: -404, y: 700 }, { x: -0.8, y: -0.6 }],
  ["북동쪽 해안", { x: 2591, y: -691 }, { x: 0.6, y: -0.8 }],
  ["강가", { x: 1820, y: 480 }, { x: -0.8, y: -0.6 }],
];
for (const [name, start, dir] of slides) {
  const p = { ...start };
  for (let f = 0; f < 120; f++) walk(p, dir, 160, 1 / 60);
  const moved = Math.hypot(p.x - start.x, p.y - start.y);
  check(`벽 따라 미끄러짐: ${name}`, walkable(start) && moved > 200, `시작 ${walkable(start) ? "" : "자리가 막힘, "}2초에 ${Math.round(moved)}px`);
}

console.log(failed ? `\n실패 ${failed}개` : "\n모두 통과");
process.exit(failed ? 1 : 0);
