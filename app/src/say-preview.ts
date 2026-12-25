import { Fx } from "@party/art";
import { mountIcons } from "@party/ui";
import { applyTexts, getLang, onLangChange, setLang, type Lang } from "@party/ui/lang";
import { MessageCircle } from "lucide";
import "../../games/fish/src/style.css";
import { createCamera } from "../../games/fish/src/camera";
import type { Char } from "../../games/fish/src/chardraw";
import { STEP } from "../../games/fish/src/crowd";
import { freshSave } from "../../games/fish/src/economy";
import { createInput } from "../../games/fish/src/input";
import { draw, type Scene } from "../../games/fish/src/render";
import { sentence, type SayPick, WORDS } from "../../games/fish/src/saywords";
import { createSay, sayText } from "../../games/fish/src/sayui";
import type { Bubble } from "../../games/fish/src/sprites";
import { COLOR_COUNT, HOUR, WALK_SPEED, type Vec } from "../../games/fish/src/types";
import { createSnowTracks } from "../../games/fish/src/winter";
import { CAMPFIRE, SPAWN, walk } from "../../games/fish/src/world";
import { createTitleCast, type Look } from "./title-cast";
import { randomLooks, TOWN } from "./title-looks";

/**
 * 말풍선 조합 시안: 오른쪽 말풍선 버튼 → 게임 말풍선 창(sayui.ts) 그대로. 번개 탭(최근에 한 말·바로 쓰는 말, 누르면 바로) 또는 단어 탭·찾기로 "나 오늘 밥 먹어".
 * 보낸 말은 번호라서 상대 언어로 보인다 (만든 문장은 아래 줄에 다른 언어로 어떻게 보이는지). 돌아다니는 사람도 가끔 조합한 말을 한다.
 * 마을 그리기는 게임 render.ts, 돌아다니는 사람은 첫 화면 title-cast.ts, 걷기는 게임 walk. 최근은 게임처럼 이 기기에 남는다.
 */
const tx = {
  ko: { back: "← 테스트 목록", other: "일본어로", speech: "말풍선" },
  ja: { back: "← テスト一覧", other: "韓国語で", speech: "ふきだし" },
};
document.title = "말풍선 조합 시안";

/** 돌아다니는 사람이 하는 조합 (단어 글자로 적고 번호로 바꾼다) */
const SAMPLES = [
  ["나", "오늘", "물고기", "잡았어", "!"], ["같이", "낚시", "가자"], ["고양이", "귀여워", "♥"], ["어디", "?"],
  ["배고파", "ㅋㅋ"], ["바다", "최고"], ["너", "선물", "줄게"], ["내일", "숲", "가자", "~"], ["진짜", "?"], ["미끼", "살래"],
].map((ws) => ws.map((ko) => WORDS.findIndex((w) => w.ko === ko)));
/** 말풍선: 떠 있는 시간 (게임과 같게), 남이 다음 말까지 (초), 내 말 사이 (ms, 게임과 같게) */
const BUBBLE_TIME = 2.6;
const TALK_GAP: [number, number] = [3, 6];
const SPEECH_GAP_MS = 1000;

const get = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const canvas = get<HTMLCanvasElement>(".stage");
const ctx = canvas.getContext("2d")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fx = new Fx();
fx.font = getComputedStyle(document.documentElement).getPropertyValue("--font");

const PEOPLE = 5;
const ME = PEOPLE;
const fresh = freshSave();
const myLook: Look = { hat: fresh.hat, hair: fresh.hair, eye: fresh.eye, blush: fresh.blush, shape: fresh.shape, outfit: fresh.outfit, color: ME % COLOR_COUNT };
const area = { x0: CAMPFIRE.x - 380, x1: CAMPFIRE.x + 380, y0: CAMPFIRE.y - 280, y1: CAMPFIRE.y + 300 };
const cast = createTitleCast(area, randomLooks(PEOPLE, 0, TOWN), 0);
const camera = createCamera(SPAWN[0]);
const input = createInput(canvas, { tap() {}, act() {}, actUp() {}, bag() {} });

const me = { pos: { ...SPAWN[0] }, face: { x: 0, y: 1 } as Vec, step: 0, moving: false };
/** 말풍선은 보낸 것(번호)으로 적어 두고 그릴 때 지금 언어 글자로 (언어를 바꾸면 떠 있는 말도 바뀐다) */
let said: { who: number; pick: SayPick; t: number }[] = [];
let talkIn = 2;
let nextSpeech = 0;
/** 마지막으로 만든 문장 (다른 언어 줄) */
let last: number[] | null = null;

const otherLine = get(".say-other");
const showOther = () => {
  const other: Lang = getLang() === "ko" ? "ja" : "ko";
  otherLine.hidden = !last;
  if (last) otherLine.textContent = `${tx[getLang()].other}: ${sentence(last, other)}`;
};

const speechBtn = get<HTMLButtonElement>(".say-btn");
const compose = createSay(speechBtn, (p) => {
  const now = performance.now();
  if (now < nextSpeech) return;
  nextSpeech = now + SPEECH_GAP_MS;
  said = [...said.filter((s) => s.who !== ME), { who: ME, pick: p, t: BUBBLE_TIME }];
  if ("words" in p) last = p.words;
  showOther();
});
speechBtn.onclick = () => {
  input.release();
  compose.toggle();
};
// 창 밖을 누르면 닫힌다 (게임 말풍선 창처럼)
addEventListener("pointerdown", (e) => {
  const target = e.target as Node;
  if (compose.isOpen() && !compose.root.contains(target) && !speechBtn.contains(target)) compose.close();
});
addEventListener("keydown", (e) => e.key === "Escape" && compose.close());

const langSeg = get(".say-lang");
const setTexts = () => {
  const lang = getLang();
  applyTexts(document, tx[lang]);
  langSeg.querySelectorAll<HTMLButtonElement>("button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
  compose.refresh();
  showOther();
};
langSeg.querySelectorAll<HTMLButtonElement>("button").forEach((b) => (b.onclick = () => setLang(b.dataset.lang as Lang)));
onLangChange(setTexts);
mountIcons(document, { MessageCircle });
setTexts();

const scene: Omit<Scene, "cam" | "t" | "now" | "chars" | "time" | "bubbles" | "names"> = {
  snowTracks: createSnowTracks(), watering: new Map(), color: myLook.color, seedInHand: null, plotMark: null,
  reducedMotion: reduced, fish: [], reeling: [], bugs: [], finds: [], kept: [], me: ME,
  fx, dip: 0, alert: false, cast: null, greet: null, boats: [], boatman: null, collector: null,
  ring: null, pick: null, pets: [], foods: [], patPick: -1, decos: [], ghost: null, lift: -1,
};

/** 내 걸음: 게임처럼 walk. 창이 열려 있으면 서 있는다 (찾기에 치는 글자로 걷지 않게) */
function step(dt: number) {
  const dir = compose.isOpen() ? { x: 0, y: 0 } : input.readDir();
  const d = Math.hypot(dir.x, dir.y);
  if (d > 0.2) me.face = { x: dir.x / d, y: dir.y / d };
  const before = { ...me.pos };
  walk(me.pos, dir, WALK_SPEED, dt);
  const moved = Math.hypot(me.pos.x - before.x, me.pos.y - before.y);
  me.step += moved * STEP;
  me.moving = moved > 0.01;
}

/** 가끔 한 사람이 조합한 말을 한다 */
function talk(dt: number) {
  for (const s of said) s.t -= dt;
  said = said.filter((s) => s.t > 0);
  if ((talkIn -= dt) > 0) return;
  talkIn = TALK_GAP[0] + Math.random() * (TALK_GAP[1] - TALK_GAP[0]);
  const who = Math.floor(Math.random() * PEOPLE);
  const words = SAMPLES[Math.floor(Math.random() * SAMPLES.length)]!;
  said = [...said.filter((s) => s.who !== who), { who, pick: { words }, t: BUBBLE_TIME }];
}

const begin = performance.now();
let prev = begin;
function frame(ms: number) {
  const dt = Math.min(0.1, (ms - prev) / 1000);
  prev = ms;
  cast.update(dt);
  step(dt);
  talk(dt);
  fx.update(dt);
  const chars: Char[] = [
    ...cast.chars(),
    { ...myLook, seat: ME, pos: me.pos, look: me.face, step: me.step, stride: me.moving ? 1 : 0, bob: null, held: null, swing: null, emote: null },
  ];
  const bubbles: Bubble[] = said.map((s) => ({ who: s.who, text: sayText(s.pick), t: s.t }));
  draw(ctx, {
    ...scene, chars, bubbles, names: [], time: 9 * HOUR,
    cam: camera(canvas, me.pos, dt), t: reduced ? 0 : (ms - begin) / 1000, now: Date.now(),
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
