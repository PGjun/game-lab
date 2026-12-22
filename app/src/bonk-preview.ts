import { Fx } from "@party/art";
import { iconEl } from "@party/ui";
import { applyTexts, getLang } from "@party/ui/lang";
import "../../games/fish/src/style.css";
import { BONK_NEAR, createBonks, squeak, type Sweep } from "../../games/fish/src/bonk";
import { TOY_HAMMER } from "../../games/fish/src/bonkart";
import { createCamera } from "../../games/fish/src/camera";
import type { Char } from "../../games/fish/src/chardraw";
import { STEP } from "../../games/fish/src/crowd";
import { freshSave } from "../../games/fish/src/economy";
import { createInput } from "../../games/fish/src/input";
import { draw, type Scene } from "../../games/fish/src/render";
import { COLOR_COUNT, HOUR, WALK_SPEED, type Vec } from "../../games/fish/src/types";
import { createSnowTracks } from "../../games/fish/src/winter";
import { SPAWN, walk } from "../../games/fish/src/world";
import { createTitleCast, type Look } from "./title-cast";
import { randomLooks, TOWN } from "./title-looks";

/**
 * 뿅망치 시안: 친구 곁에 가면 펫·배 버튼 자리(폰은 왼쪽 아래)에 뿅망치 버튼이 뜨고, 누르면 가장 가까운 친구 머리를 뿅.
 * 장난이라 점수·돈·위치에 아무 영향이 없고 맞은 사람의 걷기도 끊지 않는다. 맞은 친구는 곁에 있으면 한 번 되갚는다 (내가 맞는 모습을 보려고, 시안에만).
 * 규칙·소리(bonk.ts)와 그림(bonkart.ts), 마을·걷기 모두 게임 것 그대로. 서버·저장 없음.
 */
const ja = getLang() === "ja";
applyTexts(document, ja ? { back: "← テスト一覧", bonk: "ピコピコハンマー" } : { back: "← 테스트 목록", bonk: "뿅망치" });
document.title = ja ? "ピコピコハンマー 試案" : "뿅망치 시안";

/** 친구가 되갚기까지 (초) */
const BACK_AFTER = 1;

const get = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const canvas = get<HTMLCanvasElement>(".stage");
const ctx = canvas.getContext("2d")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fx = new Fx();
fx.font = getComputedStyle(document.documentElement).getPropertyValue("--font");

// ---------- 소리 ----------
let audio: AudioContext | undefined;
const sweep: Sweep = (from, to, delay, len, vol, type) => {
  if (!audio) return;
  const at = audio.currentTime + delay;
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.006);
  g.gain.setValueAtTime(vol, at + len * 0.6);
  g.gain.linearRampToValueAtTime(0, at + len);
  o.connect(g).connect(audio.destination);
  o.start(at);
  o.stop(at + len + 0.02);
};

// ---------- 사람: 나 · 서 있는 친구 둘 · 돌아다니는 친구 셋 ----------
const WALKERS = 3;
const ME = 9;
const looks = randomLooks(WALKERS + 2, 0, TOWN);
const cast = createTitleCast({ x0: 860, x1: 1140, y0: 1320, y1: 1470 }, looks.slice(0, WALKERS), 0);
const still = [{ x: SPAWN[0].x, y: SPAWN[0].y }, { x: SPAWN[4].x, y: SPAWN[4].y + 30 }];
const fresh = freshSave();
const myLook: Look = { hat: fresh.hat, hair: fresh.hair, eye: fresh.eye, blush: fresh.blush, shape: fresh.shape, outfit: fresh.outfit, color: ME % COLOR_COUNT };
const me = { pos: { ...SPAWN[2] }, face: { x: 0, y: 1 } as Vec, step: 0, moving: false };
const camera = createCamera(me.pos);
const input = createInput(canvas, { tap() {}, act() {}, actUp() {}, bag() {} });
const rest = { step: 0, stride: 0, bob: null, held: null, swing: null, emote: null };
const people = (): Char[] => [
  ...cast.chars(),
  ...still.map((pos, i) => ({ ...looks[WALKERS + i], ...rest, seat: WALKERS + i, pos, look: { x: 0, y: 0.4 } })),
  { ...myLook, ...rest, seat: ME, pos: me.pos, look: me.face, step: me.step, stride: me.moving ? 1 : 0 },
];

// ---------- 때리기 ----------
/** 되갚으려는 친구마다 남은 초 */
const payback = new Map<number, number>();
const bonks = createBonks((from, to) => {
  squeak(sweep);
  if (from === ME) payback.set(to, BACK_AFTER);
});
const far = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

const bar = get(".boat-bar");
const btn = get<HTMLButtonElement>(".bonk-btn");
btn.append(iconEl(TOY_HAMMER));
btn.onclick = () => {
  audio ??= new AudioContext();
  void audio.resume();
  const target = bonks.near(ME);
  if (target >= 0) bonks.swing(ME, target);
};

/** 맞은 친구는 잠깐 뒤 곁에 있으면 되갚는다 */
function payBack(dt: number, chars: readonly Char[]) {
  for (const [seat, left] of payback) {
    if (left > dt) payback.set(seat, left - dt);
    else {
      payback.delete(seat);
      const at = chars.find((c) => c.seat === seat)?.pos;
      if (at && far(at, me.pos) < BONK_NEAR) bonks.swing(seat, ME);
    }
  }
}

const scene: Omit<Scene, "cam" | "t" | "now" | "chars"> = {
  snowTracks: createSnowTracks(), watering: new Map(), color: myLook.color, seedInHand: null, plotMark: null,
  reducedMotion: reduced, fish: [], reeling: [], bugs: [], finds: [], kept: [], me: ME,
  fx, dip: 0, alert: false, cast: null, greet: null, boats: [], boatman: null, collector: null,
  ring: null, pick: null, pets: [], foods: [], patPick: -1, decos: [], ghost: null, lift: -1,
  bubbles: [], names: [], time: 5 * HOUR,
};

function step(dt: number) {
  const dir = input.readDir();
  const d = Math.hypot(dir.x, dir.y);
  if (d > 0.2) me.face = { x: dir.x / d, y: dir.y / d };
  const before = { ...me.pos };
  walk(me.pos, dir, WALK_SPEED, dt);
  const moved = far(me.pos, before);
  me.step += moved * STEP;
  me.moving = moved > 0.01;
}

const begin = performance.now();
let prev = begin;
function frame(ms: number) {
  const dt = Math.min(0.1, (ms - prev) / 1000);
  prev = ms;
  cast.update(dt);
  step(dt);
  const chars = people();
  payBack(dt, chars);
  bonks.update(dt, chars);
  bar.hidden = bonks.near(ME) < 0;
  draw(ctx, { ...scene, chars, cam: camera(canvas, me.pos, dt), t: reduced ? 0 : (ms - begin) / 1000, now: Date.now() });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
