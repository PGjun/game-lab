import { Fx } from "@party/art";
import { createCamera } from "../../games/fish/src/camera";
import { BEACH_Y, BREAKWATER, OLD_TREE } from "../../games/fish/src/island";
import { draw, type Scene } from "../../games/fish/src/render";
import { HOUR, type Vec } from "../../games/fish/src/types";
import { PLAZA } from "../../games/fish/src/world";
import { createSnowTracks } from "../../games/fish/src/winter";
import { createTitleCast } from "./title-cast";
import { FISHING, randomLooks, SNOW, TOWN } from "./title-looks";

/** 첫 화면 배경 장소: 카메라가 오가는 가운데·폭, 시각, 사람 수 (그중 fishers 명은 낚시꾼), 차림 세트 */
type Place = { at: Vec; dx: number; dy: number; time: number; people: number; fishers: number; sets: typeof TOWN; fishSets?: typeof FISHING };
const PLACES: Place[] = [
  // 바닷가 잔교 · 모닥불 광장 (저녁) · 등대 방파제 · 깊은 숲 크리스마스트리
  { at: { x: 880, y: BEACH_Y + 20 }, dx: 240, dy: 50, time: 7 * HOUR, people: 7, fishers: 3, sets: TOWN },
  { at: { x: PLAZA.x, y: PLAZA.y + 30 }, dx: 200, dy: 60, time: 11.6 * HOUR, people: 6, fishers: 0, sets: TOWN },
  { at: { x: BREAKWATER.stem.x + 230, y: BREAKWATER.stem.y - 10 }, dx: 170, dy: 40, time: 7 * HOUR, people: 6, fishers: 3, sets: TOWN },
  { at: { x: OLD_TREE.x, y: OLD_TREE.y + 120 }, dx: 170, dy: 60, time: 6 * HOUR, people: 5, fishers: 1, sets: SNOW, fishSets: SNOW },
];
/** 왕복 한 번 (초) */
const LOOP = 120;
/** 사람들이 다니는 곳: 카메라가 오가는 폭 + 화면 반쯤 (폰 세로 화면 기준) */
const ROAM = { x: 230, y: 420 };

/**
 * 첫 화면 배경: 게임의 마을 그리기를 그대로 써서 장소 하나를 천천히 훑는다 (페이지를 열 때마다 PLACES 중 하나).
 * 사람들은 title-cast.ts. 돌려준 함수를 부르면 멈춘다.
 */
function start(canvas: HTMLCanvasElement, p: Place): () => void {
  const ctx = canvas.getContext("2d")!;
  const camera = createCamera(p.at);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene: Omit<Scene, "cam" | "t" | "now" | "chars"> = {
    snowTracks: createSnowTracks(), watering: new Map(), color: 0, seedInHand: null, plotMark: null,
    time: p.time, reducedMotion: reduced, fish: [], reeling: [], bugs: [], finds: [], kept: [], me: -1,
    fx: new Fx(), dip: 0, alert: false, cast: null, bubbles: [], greet: null, boats: [], boatman: null, collector: null,
    ring: null, pick: null, pets: [], foods: [], patPick: -1, names: [], decos: [], ghost: null, lift: -1,
  };
  const area = { x0: p.at.x - p.dx - ROAM.x, x1: p.at.x + p.dx + ROAM.x, y0: p.at.y - p.dy - ROAM.y, y1: p.at.y + p.dy + ROAM.y };
  const cast = createTitleCast(area, randomLooks(p.people, p.fishers, p.sets, p.fishSets), p.fishers);
  const begin = performance.now();
  let last = begin;
  let id = 0;
  const frame = (ms: number) => {
    const dt = Math.min(0.1, (ms - last) / 1000);
    last = ms;
    const t = (ms - begin) / 1000;
    const a = reduced ? 0 : (t / LOOP) * 2 * Math.PI;
    const focus = { x: p.at.x + Math.sin(a) * p.dx, y: p.at.y + Math.sin(a * 2) * p.dy };
    if (!reduced) cast.update(dt);
    draw(ctx, { ...scene, chars: cast.chars(), cam: camera(canvas, focus, dt), t: reduced ? 0 : t, now: Date.now() });
    id = requestAnimationFrame(frame);
  };
  id = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(id);
}

const place = PLACES[Math.floor(Math.random() * PLACES.length)];
let stop: (() => void) | null = null;

/** 첫 화면일 때만 배경을 그린다 (마을에 들어가면 멈춘다) */
export function titleBackdrop(canvas: HTMLCanvasElement, on: boolean): void {
  canvas.hidden = !on;
  if (on && !stop) stop = start(canvas, place);
  if (!on && stop) {
    stop();
    stop = null;
  }
}
