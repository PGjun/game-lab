import { Fx } from "@party/art";
import { mountIcons, mountSettings, onLangChange } from "@party/ui";
import { applyTexts, getLang } from "@party/ui/lang";
import { Pencil, Settings, UserRound } from "lucide";
import "../../games/fish/src/style.css";
import { createCamera } from "../../games/fish/src/camera";
import type { Char } from "../../games/fish/src/chardraw";
import { STEP } from "../../games/fish/src/crowd";
import { freshSave } from "../../games/fish/src/economy";
import { createInput } from "../../games/fish/src/input";
import { draw, type Scene } from "../../games/fish/src/render";
import { createNameTags, NAME_REACH } from "../../games/fish/src/nametags";
import { nickKey } from "../../games/fish/src/nick";
import { createNick } from "../../games/fish/src/nickui";
import type { Bubble } from "../../games/fish/src/sprites";
import { t as gameText } from "../../games/fish/src/texts";
import { COLOR_COUNT, HOUR, WALK_SPEED, type Vec } from "../../games/fish/src/types";
import { createSnowTracks } from "../../games/fish/src/winter";
import { CAMPFIRE, SPAWN, walk } from "../../games/fish/src/world";
import { createTitleCast, type Look } from "./title-cast";
import { randomLooks, TOWN } from "./title-looks";

/**
 * 닉네임 시안: 처음 들어오면 자동 이름(용감한수달4551)으로 바로 놀고, 설정 창 맨 위 내 이름 옆 연필로 바꾸는 창.
 * 마을 광장에서 다른 사람 곁에 가면 머리 위에 이름이 보인다. 돌아다니는 사람 이름은 이미 있는 이름으로 친다 (겹침 알림 보기).
 * 창·이름표·규칙은 게임 nickui.ts·nametags.ts·nick.ts, 마을 그리기는 게임 render.ts, 돌아다니는 사람은 첫 화면 title-cast.ts,
 * 걷기·조작은 게임 walk·input, 설정 창은 공용 mountSettings 를 그대로 쓴다. 저장하지 않는다 (서버 대신 여기서 바로 답한다).
 */
const ja = getLang() === "ja";
const tx = ja ? {
  back: "← テスト一覧", again: "最初の入場", day: "昼", night: "夜", reach: "距離", settings: "設定", nick: "ニックネーム", edit: "変更",
} : {
  back: "← 테스트 목록", again: "첫 입장 다시", day: "낮", night: "밤", reach: "거리", settings: "설정", nick: "닉네임", edit: "변경",
};
applyTexts(document, tx);
document.title = ja ? "ニックネーム試案" : "닉네임 시안";
mountIcons(document, { Settings });

/** 돌아다니는 사람들 이름 (시안용) */
const NAMES = ja ? ["うみくま", "もも", "つりキング", "はる", "むぎ"] : ["바다곰", "모모", "낚시왕", "하루", "보리"];
/** 말풍선: 떠 있는 시간 (게임과 같게), 다음 말까지 (초) */
const BUBBLE_TIME = 2.6;
const TALK_GAP: [number, number] = [2, 5];
const SAYS = ["sayHi", "sayWhat", "sayLook", "sayHappy", "sayLetsGo", "sayCute"] as const;
/** 거리를 바꾸면 범위 고리를 잠깐 보인다 (ms) */
const RING_TIME = 1200;

const get = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const canvas = get<HTMLCanvasElement>(".stage");
const ctx = canvas.getContext("2d")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fx = new Fx();
fx.font = getComputedStyle(document.documentElement).getPropertyValue("--font");

const ME = NAMES.length;
/** 나는 처음 들어온 사람: 새 저장의 모습, 색은 서버처럼 자리 번호로 */
const fresh = freshSave();
const myLook: Look = { hat: fresh.hat, hair: fresh.hair, eye: fresh.eye, blush: fresh.blush, shape: fresh.shape, outfit: fresh.outfit, color: ME % COLOR_COUNT };
const area = { x0: CAMPFIRE.x - 380, x1: CAMPFIRE.x + 380, y0: CAMPFIRE.y - 280, y1: CAMPFIRE.y + 300 };
const cast = createTitleCast(area, randomLooks(NAMES.length, 0, TOWN), 0);
const camera = createCamera(SPAWN[0]);
const input = createInput(canvas, { tap() {}, act() {}, actUp() {}, bag() {} });

const me = { pos: { ...SPAWN[0] }, face: { x: 0, y: 1 } as Vec, step: 0, moving: false };
let night = false;
let reach = NAME_REACH;
let ringUntil = 0;
let bubbles: Bubble[] = [];
let talkIn = 1;
const nameTags = createNameTags(() => reach);

// 설정 창 맨 위에 내 닉네임 (언어를 바꾸면 시안 글자도 다시 쓰게 새로 부른다)
const settings = mountSettings();
const settingsOverlay = settings.panel.closest<HTMLElement>(".overlay")!;
const nickRow = document.createElement("div");
nickRow.className = "setting-row nick-setting";
nickRow.innerHTML = `<span class="setting-label"><i data-icon="user-round"></i><span></span></span>
  <span class="nick-setting-value"><b class="nick-setting-name"></b><button type="button" class="icon-btn"><i data-icon="pencil"></i></button></span>`;
nickRow.querySelector("span span")!.textContent = tx.nick;
nickRow.querySelector("button")!.ariaLabel = tx.edit;
mountIcons(nickRow, { Pencil, UserRound });
settings.panel.prepend(nickRow);
onLangChange(() => location.reload());

/** 서버 대신: 돌아다니는 사람 이름과 겹치면 거절, 아니면 받아 준다 (게임처럼 저장의 이름을 saved 로 알린다) */
const taken = new Set(NAMES.map(nickKey));
let mine = "";
const nick = createNick(get(".g-fish"), () => myLook, () => fx.font, (name) => {
  setTimeout(() => {
    if (taken.has(nickKey(name))) return nick.refused("taken");
    mine = name;
    nickRow.querySelector(".nick-setting-name")!.textContent = name;
    nick.saved(name);
  }, 250);
});
nickRow.querySelector("button")!.onclick = () => {
  settings.close();
  nick.open();
};
/** 첫 입장 다시: 이름 없는 새 사람처럼 (자동 이름부터) */
get("#again").onclick = () => {
  input.release();
  mine = "";
  nick.saved("");
};
get(".nick-settings").onclick = () => {
  input.release();
  settings.open();
};

const timeSeg = get(".nick-time");
timeSeg.querySelectorAll<HTMLButtonElement>("button").forEach((b) => {
  b.onclick = () => {
    night = b.dataset.v === "night";
    timeSeg.querySelectorAll("button").forEach((o) => o.classList.toggle("on", o === b));
  };
});
const reachInput = get<HTMLInputElement>("#reach");
const reachOut = get("#reach-out");
reachInput.value = String(NAME_REACH);
reachOut.textContent = String(NAME_REACH);
reachInput.oninput = () => {
  reach = Number(reachInput.value);
  reachOut.textContent = reachInput.value;
  ringUntil = performance.now() + RING_TIME;
};

const scene: Omit<Scene, "cam" | "t" | "now" | "chars" | "time" | "bubbles" | "names"> = {
  snowTracks: createSnowTracks(), watering: new Map(), color: myLook.color, seedInHand: null, plotMark: null,
  reducedMotion: reduced, fish: [], reeling: [], bugs: [], finds: [], kept: [], me: ME,
  fx, dip: 0, alert: false, cast: null, greet: null, boats: [], boatman: null, collector: null,
  ring: null, pick: null, pets: [], foods: [], patPick: -1, decos: [], ghost: null, lift: -1,
};

/** 내 걸음: 게임처럼 walk (막히면 미끄러진다). 창이 열려 있으면 서 있는다 */
function step(dt: number) {
  const dir = nick.isOpen() || !settingsOverlay.hidden ? { x: 0, y: 0 } : input.readDir();
  const d = Math.hypot(dir.x, dir.y);
  if (d > 0.2) me.face = { x: dir.x / d, y: dir.y / d };
  const before = { ...me.pos };
  walk(me.pos, dir, WALK_SPEED, dt);
  const moved = Math.hypot(me.pos.x - before.x, me.pos.y - before.y);
  me.step += moved * STEP;
  me.moving = moved > 0.01;
}

/** 가끔 한 사람이 말한다 (이름표가 말풍선 위로 비켜 가는지 보려고) */
function talk(dt: number) {
  for (const b of bubbles) b.t -= dt;
  bubbles = bubbles.filter((b) => b.t > 0);
  if ((talkIn -= dt) > 0) return;
  talkIn = TALK_GAP[0] + Math.random() * (TALK_GAP[1] - TALK_GAP[0]);
  const who = Math.floor(Math.random() * NAMES.length);
  const key = SAYS[Math.floor(Math.random() * SAYS.length)];
  bubbles = [...bubbles.filter((b) => b.who !== who), { who, text: gameText()[key], t: BUBBLE_TIME }];
}

function ring() {
  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.arc(me.pos.x, me.pos.y, reach, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

const begin = performance.now();
let last = begin;
function frame(ms: number) {
  const dt = Math.min(0.1, (ms - last) / 1000);
  last = ms;
  cast.update(dt);
  step(dt);
  talk(dt);
  fx.update(dt);
  const others = cast.chars();
  const chars: Char[] = [
    ...others,
    { ...myLook, seat: ME, pos: me.pos, look: me.face, step: me.step, stride: me.moving ? 1 : 0, bob: null, held: null, swing: null, emote: null },
  ];
  draw(ctx, {
    ...scene, chars, bubbles, time: (night ? 19 : 7) * HOUR, names: nameTags.step(dt, ME, chars, (s) => NAMES[s] ?? ""),
    cam: camera(canvas, me.pos, dt), t: reduced ? 0 : (ms - begin) / 1000, now: Date.now(),
  });
  // draw 가 끝나면 마을 좌표 그대로
  if (performance.now() < ringUntil) ring();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
nick.saved("");
