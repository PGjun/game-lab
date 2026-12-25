import { Fx } from "@party/art";
import { iconEl, iconImage, mountIcons } from "@party/ui";
import { applyTexts, getLang } from "@party/ui/lang";
import { Backpack, Bone, Coins, Ellipsis, Fish, Hand, HandHeart, Heart, LogOut, PawPrint, Sailboat, Shuffle, X } from "lucide";
import "../../games/fish/src/style.css";
import { drawBoatFront } from "../../games/fish/src/boat";
import type { ShownBoat } from "../../games/fish/src/boatctl";
import { boatFits, canBoard, deckWorld, helmOf, kindOf, landingSpot, speedOf } from "../../games/fish/src/boats";
import { BERTHS } from "../../games/fish/src/isle/sites";
import { createCamera } from "../../games/fish/src/camera";
import type { Char } from "../../games/fish/src/chardraw";
import { STEP } from "../../games/fish/src/crowd";
import { freshSave } from "../../games/fish/src/economy";
import { createInput } from "../../games/fish/src/input";
import { drawPet, petLen, petTop } from "../../games/fish/src/petart";
import { drawBowl, drawSack } from "../../games/fish/src/petfoodart";
import type { ShownPet } from "../../games/fish/src/petctl";
import type { Bubble } from "../../games/fish/src/sprites";
import { BOND_FEED, BOND_MINUTE, BOND_NEED, BOND_ORDER, BOND_ORDER_GAP, BOND_PAT, BOND_PAT_GAP, CALL_DELAY, OBEY, PET_KINDS } from "../../games/fish/src/pets";
import { draw, type Scene } from "../../games/fish/src/render";
import { BOATS as BOAT_NAMES, PETS } from "../../games/fish/src/shop";
import { COLOR_COUNT, HOUR, WALK_SPEED, type Vec } from "../../games/fish/src/types";
import { createSnowTracks } from "../../games/fish/src/winter";
import { BOATSHOP, nearWalkable, walk, walkable } from "../../games/fish/src/world";

/**
 * 펫 돌보기 시안: 펫 곁에 가면 아래(폰은 왼쪽) 버튼 줄에 펫 버튼이 뜬다 (글자 없이 아이콘만).
 * 배고프면 밥그릇 (펫샵에서 산 사료 봉투 하나로 SACK_USES 번, 남은 수는 가방에서), 평소에는 기다려 · 자유롭게.
 * 기다리게 했거나 자유롭게 풀어 준 동안은 발바닥 (펫 호출, 곁에서 누르면 따라와). 따라오던 펫은 배에 같이 탄다.
 * 지시하면 내 머리 위에 말풍선 (기다려! · 산책해! · 이리 와!), 펫은 알아들었다는 아이콘으로 답한다.
 * 배고프면 기다려 · 산책해를 안 듣고 배고픔 표시를 키워 흔든다 (호출은 듣는다).
 * 친밀도 (1~5, 펫샵에서 하트로): 먹이 · 쓰다듬기 · 따른 지시 · 같이 있는 시간으로 쌓인다.
 * 낮으면 기다려 · 산책해를 잘 안 듣고 (… 표시), 호출은 늘 듣지만 머뭇거리다 온다.
 * 마을·펫·배 그림은 게임 그대로 (render.ts · petart.ts · boat.ts), 펫 움직임과 배 몰기는 시안 안에서만 셈한다. 저장하지 않는다.
 */
const ja = getLang() === "ja";
const tx = ja ? {
  back: "← テスト一覧", petshop: "ペットショップ", kind: "ペット", boat: "ふね", hungry: "おなかすかせる", shut: "閉じる",
  bond: "なかよし", pat: "なでる", myPet: "わたしのペット",
  feed: "ごはん", wait: "まて", free: "じゆうに", call: "よぶ", board: "のる", off: "おりる",
  sayWait: "まて！", sayFree: "おさんぽ！", sayCall: "おいで！",
  food: "ペットフード", uses: "1袋で12回", bag: "かばん", empty: "空っぽ",
} : {
  back: "← 테스트 목록", petshop: "펫샵", kind: "펫", boat: "배", hungry: "배고프게", shut: "닫기",
  bond: "친밀도", pat: "쓰다듬기", myPet: "내 펫",
  feed: "먹이 주기", wait: "기다려", free: "자유롭게", call: "펫 호출", board: "배 타기", off: "내리기",
  sayWait: "기다려!", sayFree: "산책해!", sayCall: "이리 와!",
  food: "사료", uses: "한 봉투 12번", bag: "가방", empty: "비었어요",
};
applyTexts(document, tx);
document.title = ja ? "ペットのお世話試案" : "펫 돌보기 시안";
mountIcons(document, { Backpack, Bone, Coins, Fish, Hand, HandHeart, LogOut, PawPrint, Sailboat, Shuffle, X });

/** 사료 봉투 값 (게임과 같게) · 한 봉투로 먹이는 수 · 처음 돈 */
const FOOD_PRICE = 1000;
const SACK_USES = 12;
const START_COINS = 10000;
/** 이보다 멀어지면 따라오기 시작한다 (petctl.ts 는 130, 시안에서 1.6배) */
const FOLLOW_R = 208;
/** 이 안이면 펫 버튼이 뜬다 (따라와서 멈추는 STAY_R 보다 안쪽: 펫 쪽으로 다가가야 뜬다, petctl.ts 의 PET_NEAR 와 같게) */
const NEAR = 80;
/** 기다려 · 산책해 다음 지시까지 (연타 막기, 초) */
const ORDER_COOL = 1.5;
let orderCool = -Infinity;
/** 기다려 · 산책해를 눌러도 되나 (되면 쿨타임 시작) */
const orderReady = () => {
  const now = clockNow();
  if (now - orderCool < ORDER_COOL) return false;
  orderCool = now;
  return true;
};
/** petctl.ts 와 같은 값: 곁 · 돌아다니기 */
const STAY_R = 90;
/** 따라오는 중에는 이만큼까지 붙는다 (여기 닿으면 따라오기를 멈춘다): 원래 곁 거리 */
const CLOSE_R = STAY_R;
const WANDER_R = 125;
const WANDER_SPEED = 45;
const EAT_TIME = 1.4;
const HEART_TIME = 1.8;
/** 기다려 · 자유롭게를 알아들었다는 머리 위 아이콘이 떠 있는 시간 */
const MARK_TIME = 1.2;
/** 배고파서 말을 안 들을 때 배고픔 표시를 키워 흔드는 시간 */
const REFUSE_TIME = 1.2;
/** 지시할 때 내 머리 위 말풍선이 떠 있는 시간 (게임 말풍선과 같게) */
const BUBBLE_TIME = 2.6;
const PET_STEP = 0.14;
/** 자유롭게: 한 번에 가는 거리 · 쉬는 시간 · 호출 때 빠르기 · 막혀서 못 오면 이만큼 뒤 곁으로 */
const ROAM_R = 320;
const ROAM_REST: [number, number] = [1.5, 4];
const CALL_SPEED = WALK_SPEED * 1.5;
const CALL_STUCK = 0.6;
/** 같이 타는 거리 (따라오는 펫이 FOLLOW_R 까지 떨어져 있어도 타게) */
const RIDE_R = FOLLOW_R + 40;

/** 친밀도 점수 · 확률 · 머뭇거림은 게임 pets.ts 그대로. 쓰다듬기 · 지시 점수 간격 (초) */
const PAT_GAP = BOND_PAT_GAP / 1000;
const ORDER_GAP = BOND_ORDER_GAP / 1000;
/** 안 따를 때 … 표시를 흔드는 시간 */
const SULK_TIME = 1.2;

const get = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const canvas = get<HTMLCanvasElement>(".stage");
const ctx = canvas.getContext("2d")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fx = new Fx();
fx.font = getComputedStyle(document.documentElement).getPropertyValue("--font");

const ME = 0;
const fresh = freshSave();
const myLook = { hat: fresh.hat, hair: fresh.hair, eye: fresh.eye, blush: fresh.blush, shape: fresh.shape, outfit: fresh.outfit, color: ME % COLOR_COUNT };
const start = { ...BOATSHOP.front };
const camera = createCamera(start);
const input = createInput(canvas, { tap() {}, act() {}, actUp() {}, bag() {} });

const me = { pos: { ...start }, face: { x: 0, y: 1 } as Vec, step: 0, moving: false };
let coins = START_COINS;
/** 가방의 사료 봉투들: 남은 횟수 (봉투마다 한 칸) */
let sacks: number[] = [];
/** 친밀도 점수 · 마지막으로 점수를 준 쓰다듬기 · 지시 때 · 같이 있은 시간 (1분마다 점수) */
let bond = 0;
let patAt = -Infinity;
let orderAt = -Infinity;
let together = 0;
const bondLevel = () => BOND_NEED.filter((n) => bond >= n).length;
const clockNow = () => (performance.now() - begin) / 1000;
/** 점수를 더한다: 단계가 오르면 펫 머리 위 하트 */
function addBond(n: number) {
  const before = bondLevel();
  bond += n;
  if (bondLevel() > before) pet.heartT = HEART_TIME;
}

type Mode = "follow" | "wait" | "free" | "call";
const pet = {
  ...(nearWalkable({ x: start.x - STAY_R, y: start.y + 8 }, 40) ?? start),
  kind: 0, f: 1, step: 0, stride: 0, eat: false, happy: false, hungry: true,
  mode: "follow" as Mode, goal: null as Vec | null, wanderAt: 0, eatT: 0, heartT: 0, stuck: 0, aboard: false, chase: false,
  /** 알아들은 표시: 남은 시간, 아이콘 */
  markT: 0, mark: "wait" as "wait" | "free", refuseT: 0,
  /** 안 따름 (… 표시) 남은 시간 · 호출 받고 머뭇거리는 남은 시간 */
  sulkT: 0, callWait: 0,
};

/** 배 (시안에서는 탄 사람이 늘 키를 잡는다) */
const BOATS = [0, 3];
const boat: ShownBoat = { id: 0, kind: 0, owner: ME, ...BERTHS[0], f: 1, helm: -1, riders: [], vx: 0, vy: 0, moving: false };
const aboard = () => boat.riders.includes(ME);
/** 펫이 앉는 갑판 자리: 키에서 가장 먼 자리 */
function petSpot(): Vec {
  const h = helmOf(boat);
  const s = [...kindOf(boat).spots].sort((a, b) => Math.hypot(b.x - h.x, b.y - h.y) - Math.hypot(a.x - h.x, a.y - h.y))[0];
  return deckWorld(boat, s);
}

// 위 시안 도구
const kindSel = get<HTMLSelectElement>("#kind");
PETS.forEach((n, i) => kindSel.add(new Option(n[getLang()], String(i))));
kindSel.onchange = () => { pet.kind = Number(kindSel.value); };
const boatSel = get<HTMLSelectElement>("#boat");
BOATS.forEach((k) => boatSel.add(new Option(BOAT_NAMES[k][getLang()], String(k))));
boatSel.onchange = () => {
  if (aboard()) getOff();
  Object.assign(boat, { kind: Number(boatSel.value), ...BERTHS[0], f: 1, moving: false });
};
const hungryBtn = get("#hungry");
hungryBtn.onclick = () => { pet.hungry = !pet.hungry; };
const bondSel = get<HTMLSelectElement>("#bond");
BOND_NEED.forEach((_, i) => bondSel.add(new Option(`${tx.bond} ${i + 1}`, String(i))));
bondSel.onchange = () => { bond = BOND_NEED[Number(bondSel.value)]; };
const bondPts = get(".care-bond");

/** 친밀도 하트 5개 (펫샵에서) */
function bondHearts(level: number) {
  const box = document.createElement("span");
  box.className = "bond-hearts";
  for (let i = 0; i < BOND_NEED.length; i++) box.append(iconEl(Heart, { class: i < level ? "on" : "" }));
  return box;
}
/** 펫샵의 내 펫 줄: 그림 · 이름 · 친밀도 */
let shopKey = "";
function fillMyPet() {
  const key = `${pet.kind},${bondLevel()}`;
  if (key === shopKey) return;
  shopKey = key;
  const c = get<HTMLCanvasElement>(".care-pet-icon");
  const g = c.getContext("2d")!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  const k = Math.min(1.6, 76 / petLen(pet.kind));
  g.setTransform(k, 0, 0, k, 46, 46 + (petTop(pet.kind) * k) / 2);
  drawPet(g, pet.kind, 0, 0, 1, 0, { ...pet, stride: 0, eat: false, happy: false });
  get(".care-pet-name").textContent = PETS[pet.kind][getLang()];
  get(".care-pet-bond").replaceChildren(bondHearts(bondLevel()));
}

// 펫샵: 먹이 사기
const shop = get(".care-shop");
const shopOpen = (on: boolean) => {
  shop.hidden = !on;
  input.release();
};
get("#shop").onclick = () => shopOpen(true);
shop.querySelector<HTMLElement>(".panel-close")!.onclick = () => shopOpen(false);
shop.onclick = (e) => { if (e.target === shop) shopOpen(false); };
get(".care-price").textContent = String(FOOD_PRICE);
get(".care-uses").textContent = tx.uses;
get(".care-buy").onclick = () => {
  if (coins < FOOD_PRICE) return;
  coins -= FOOD_PRICE;
  sacks.push(SACK_USES);
};
{
  const c = get<HTMLCanvasElement>(".care-sack-icon").getContext("2d")!;
  c.setTransform(2.1, 0, 0, 2.1, 46, 46);
  drawSack(c);
}

// 가방: 사료 봉투마다 한 칸, 남은 횟수
const bagPanel = get(".care-bag");
const bagOpen = (on: boolean) => {
  bagPanel.hidden = !on;
  input.release();
  if (on) fillBag();
};
get("#bag").onclick = () => bagOpen(true);
bagPanel.querySelector<HTMLElement>(".panel-close")!.onclick = () => bagOpen(false);
bagPanel.onclick = (e) => { if (e.target === bagPanel) bagOpen(false); };
function fillBag() {
  const slots = sacks.map((n) => {
    const b = document.createElement("button");
    b.className = "slot";
    const c = document.createElement("canvas");
    c.width = c.height = 92;
    const g = c.getContext("2d")!;
    g.setTransform(2.1, 0, 0, 2.1, 46, 46);
    drawSack(g);
    const name = document.createElement("span");
    name.className = "fit-line slot-name";
    name.textContent = tx.food;
    const left = document.createElement("small");
    left.textContent = `${n}/${SACK_USES}`;
    b.append(c, name, left);
    return b;
  });
  if (!slots.length) {
    const e = document.createElement("p");
    e.className = "slots-empty";
    e.textContent = tx.empty;
    get(".care-slots").replaceChildren(e);
  } else get(".care-slots").replaceChildren(...slots);
}

// 펫 버튼 줄
const bar = get(".pet-bar");
const btn = {
  feed: get<HTMLButtonElement>(".pet-feed"), wait: get<HTMLButtonElement>(".pet-wait"),
  free: get<HTMLButtonElement>(".pet-free"), call: get<HTMLButtonElement>(".pet-call"), pat: get<HTMLButtonElement>(".pet-pat"),
  board: get<HTMLButtonElement>(".boat-board"), off: get<HTMLButtonElement>(".boat-off"),
};
btn.feed.onclick = () => {
  if (!sacks.length || pet.eatT) return;
  // 뜯은 봉투(가장 적게 남은 것)부터 쓴다
  const i = sacks.indexOf(Math.min(...sacks));
  if (--sacks[i] <= 0) sacks.splice(i, 1);
  addBond(BOND_FEED);
  pet.eatT = EAT_TIME;
  pet.goal = null;
  pet.f = me.pos.x >= pet.x ? 1 : -1;
};
/** 지시하는 말: 내 머리 위 말풍선 (게임 말풍선 그대로) */
let bubbles: Bubble[] = [];
const order = (text: string) => { bubbles = [{ who: ME, text, t: BUBBLE_TIME }]; };
/** 지시를 알아들었다: 쓰다듬기 하트처럼 머리 위에 그 버튼 아이콘 */
const heard = (mark: "wait" | "free") => {
  pet.mark = mark;
  pet.markT = MARK_TIME;
  pet.heartT = 0;
};
/** 배고프면 기다려 · 산책해를 안 듣는다: 주인을 보고 배고픔 표시를 키워 흔든다 (호출은 듣는다: 멀리서 못 찾게 되지 않게) */
const refused = () => {
  if (!pet.hungry) return false;
  pet.refuseT = REFUSE_TIME;
  pet.markT = 0;
  pet.f = me.pos.x >= pet.x ? 1 : -1;
  return true;
};
/** 친밀도가 낮으면 잘 안 따른다: 주인을 보고 … 를 흔든다. 따르면 (간격마다) 점수 */
const sulked = () => {
  if (Math.random() < OBEY[bondLevel() - 1]) {
    const now = clockNow();
    if (now - orderAt >= ORDER_GAP) {
      orderAt = now;
      addBond(BOND_ORDER);
    }
    return false;
  }
  pet.sulkT = SULK_TIME;
  pet.markT = 0;
  pet.f = me.pos.x >= pet.x ? 1 : -1;
  return true;
};
btn.wait.onclick = () => {
  if (!orderReady()) return;
  order(tx.sayWait);
  if (refused() || sulked()) return;
  pet.mode = "wait";
  pet.goal = null;
  heard("wait");
};
btn.free.onclick = () => {
  if (!orderReady()) return;
  order(tx.sayFree);
  if (refused() || sulked()) return;
  pet.mode = "free";
  pet.wanderAt = 0;
  heard("free");
};
btn.call.onclick = () => {
  pet.mode = "call";
  pet.stuck = 0;
  // 호출은 늘 듣지만 친밀도가 낮으면 머뭇거리다 온다
  pet.callWait = CALL_DELAY[bondLevel() - 1];
  order(tx.sayCall);
};
/** 쓰다듬기 (게임에서는 곁에서 오른쪽 아래 큰 버튼): 하트, 간격마다 점수 */
btn.pat.onclick = () => {
  pet.heartT = HEART_TIME;
  const now = clockNow();
  if (now - patAt >= PAT_GAP) {
    patAt = now;
    addBond(BOND_PAT);
  }
};
btn.board.onclick = () => {
  boat.riders = [ME];
  boat.helm = ME;
  // 따라오던 펫은 같이 탄다
  if ((pet.mode === "follow" || pet.mode === "call") && Math.hypot(pet.x - me.pos.x, pet.y - me.pos.y) < RIDE_R) {
    pet.aboard = true;
    pet.mode = "follow";
  }
};
btn.off.onclick = getOff;
function getOff() {
  const land = landingSpot(me.pos);
  if (!land) return;
  boat.riders = [];
  boat.helm = -1;
  boat.moving = false;
  Object.assign(me.pos, land);
  if (pet.aboard) {
    pet.aboard = false;
    Object.assign(pet, nearWalkable({ x: Math.round(land.x - 30), y: Math.round(land.y + 6) }, 60) ?? land);
    pet.goal = null;
  }
}

let barKey = "";
function showBar() {
  const near = Math.hypot(pet.x - me.pos.x, pet.y - me.pos.y) < NEAR;
  const away = pet.mode === "free" || pet.mode === "call" || (pet.mode === "wait" && !near);
  const feed = near && pet.hungry && !pet.eatT;
  const wait = near && pet.mode === "follow" && !aboard();
  const free = near && (pet.mode === "follow" || pet.mode === "wait") && !aboard();
  // 기다리는 펫 곁에서도 발바닥 (따라와와 같은 버튼)
  const call = (away || pet.mode === "wait") && pet.mode !== "call";
  const board = !aboard() && canBoard(boat, ME, me.pos);
  const off = aboard() && !boat.moving && !!landingSpot(me.pos);
  const pat = near && !pet.eatT;
  const dog = !!PET_KINDS[pet.kind]?.dog;
  const key = `${feed},${sacks.length > 0},${dog},${wait},${free},${call},${pat},${board},${off}`;
  if (key === barKey) return;
  barKey = key;
  btn.feed.hidden = !feed;
  btn.feed.disabled = !sacks.length;
  // 먹이 버튼 아이콘: 배고픔 표시와 같게 개는 뼈다귀, 고양이는 물고기
  btn.feed.querySelector<SVGElement>(".feed-dog")!.style.display = dog ? "" : "none";
  btn.feed.querySelector<SVGElement>(".feed-cat")!.style.display = dog ? "none" : "";
  btn.wait.hidden = !wait;
  btn.free.hidden = !free;
  btn.call.hidden = !call;
  btn.pat.hidden = !pat;
  btn.board.hidden = !board;
  btn.off.hidden = !off;
  bar.hidden = !(feed || wait || free || call || pat || board || off);
}

/** 내 걸음 (게임 walk) · 배에 탔으면 배를 몬다 */
function stepMe(dt: number) {
  const dir = shop.hidden ? input.readDir() : { x: 0, y: 0 };
  const d = Math.hypot(dir.x, dir.y);
  if (d > 0.2) me.face = { x: dir.x / d, y: dir.y / d };
  if (aboard()) {
    const sp = speedOf(boat);
    const want = { x: dir.x * sp, y: dir.y * sp };
    boat.vx += (want.x - boat.vx) * (1 - Math.exp(-dt * 3));
    boat.vy += (want.y - boat.vy) * (1 - Math.exp(-dt * 3));
    const next = { x: boat.x + boat.vx * dt, y: boat.y + boat.vy * dt };
    if (boatFits(boat.kind, next)) Object.assign(boat, next);
    else if (boatFits(boat.kind, { x: next.x, y: boat.y })) boat.x = next.x;
    else if (boatFits(boat.kind, { x: boat.x, y: next.y })) boat.y = next.y;
    else boat.vx = boat.vy = 0;
    if (Math.abs(dir.x) > 0.2) boat.f = dir.x > 0 ? 1 : -1;
    boat.moving = Math.hypot(boat.vx, boat.vy) > 8;
    Object.assign(me.pos, deckWorld(boat, helmOf(boat)));
    me.moving = false;
    return;
  }
  const before = { ...me.pos };
  walk(me.pos, dir, WALK_SPEED, dt);
  const moved = Math.hypot(me.pos.x - before.x, me.pos.y - before.y);
  me.step += moved * STEP;
  me.moving = moved > 0.01;
}

/** 펫 한 프레임 (petctl.ts 의 따라가기에 기다려 · 자유롭게 · 호출을 더한 것) */
function stepPet(dt: number, clock: number) {
  if (pet.heartT > 0) pet.heartT = Math.max(0, pet.heartT - dt);
  if (pet.markT > 0) pet.markT = Math.max(0, pet.markT - dt);
  if (pet.refuseT > 0) pet.refuseT = Math.max(0, pet.refuseT - dt);
  if (pet.sulkT > 0) pet.sulkT = Math.max(0, pet.sulkT - dt);
  if (pet.aboard) {
    Object.assign(pet, petSpot());
    pet.f = boat.f;
    pet.stride = 0;
  }
  let speed = 0;
  const o = me.pos;
  const far = Math.hypot(o.x - pet.x, o.y - pet.y);
  // 같이 있는 시간: 따라다니거나 배에 같이 탄 동안 1분마다 점수
  if (pet.aboard || (pet.mode === "follow" && far < NEAR)) {
    together += dt;
    if (together >= 60) {
      together -= 60;
      addBond(BOND_MINUTE);
    }
  }
  if (pet.eatT > 0) {
    pet.goal = null;
    if ((pet.eatT -= dt) <= 0) {
      pet.eatT = 0;
      pet.hungry = false;
      pet.heartT = HEART_TIME;
    }
  } else if (pet.aboard || pet.mode === "wait") {
    pet.goal = null;
  } else if (pet.mode === "call" && pet.callWait > 0) {
    // 머뭇거림: 주인을 보고 잠깐 서 있다
    pet.callWait = Math.max(0, pet.callWait - dt);
    pet.goal = null;
    pet.stuck = 0;
    pet.f = o.x >= pet.x ? 1 : -1;
  } else if (pet.mode === "call") {
    if (far < STAY_R + 10) {
      pet.mode = "follow";
      pet.heartT = HEART_TIME;
      pet.goal = null;
    } else {
      pet.goal = { ...o };
      speed = CALL_SPEED;
      // 물에 막혀 못 오면 (배에 탔을 때 등) 곁으로 옮긴다
      if (pet.stuck > CALL_STUCK) {
        const at = aboard() ? petSpot() : nearWalkable({ x: Math.round(o.x - STAY_R), y: Math.round(o.y + 8) }, 60);
        if (at) Object.assign(pet, at);
        if (aboard()) pet.aboard = true;
        pet.mode = "follow";
        pet.heartT = HEART_TIME;
        pet.goal = null;
        speed = 0;
      }
    }
  } else if (pet.mode === "free") {
    if (!pet.goal && clock >= pet.wanderAt) {
      const a = Math.random() * Math.PI * 2;
      const r = 80 + Math.random() * ROAM_R;
      const g = { x: pet.x + Math.cos(a) * r, y: pet.y + Math.sin(a) * r };
      if (walkable(g)) pet.goal = g;
      pet.wanderAt = clock + ROAM_REST[0] + Math.random() * (ROAM_REST[1] - ROAM_REST[0]);
    }
    if (pet.goal) speed = WANDER_SPEED * 1.3;
  } else if (pet.chase || far > FOLLOW_R) {
    // FOLLOW_R 보다 멀어지면 따라오기 시작해서, 주인이 계속 걸어도 CLOSE_R 까지 바짝 붙는다
    pet.chase = far > CLOSE_R + 2;
    if (pet.chase) {
      const k = CLOSE_R / far;
      pet.goal = { x: o.x + (pet.x - o.x) * k, y: o.y + (pet.y - o.y) * k };
      speed = Math.min(WALK_SPEED * 1.15, far * 2.6);
    } else pet.goal = null;
    pet.wanderAt = clock + 2;
  } else if (clock >= pet.wanderAt) {
    pet.wanderAt = clock + 3.5;
    const a = Math.random() * Math.PI * 2;
    const r = STAY_R + Math.random() * (WANDER_R - STAY_R);
    const g = { x: o.x + Math.cos(a) * r, y: o.y + Math.sin(a) * r };
    pet.goal = Math.random() < 0.75 && walkable(g) ? g : null;
  }
  if (pet.mode !== "follow") pet.chase = false;
  if (pet.mode === "follow" && !pet.chase && pet.goal && Math.hypot(pet.goal.x - o.x, pet.goal.y - o.y) < STAY_R - 1) pet.goal = null;
  if (pet.goal && !speed) speed = WANDER_SPEED;

  const before = { x: pet.x, y: pet.y };
  if (pet.goal && speed && !pet.aboard) {
    const dx = pet.goal.x - pet.x;
    const dy = pet.goal.y - pet.y;
    const d = Math.hypot(dx, dy);
    if (d < 3) pet.goal = null;
    else {
      walk(pet, { x: dx / d, y: dy / d }, Math.min(speed, d / dt), dt);
      if (Math.abs(dx) > 2) pet.f = dx > 0 ? 1 : -1;
    }
  }
  const moved = Math.hypot(pet.x - before.x, pet.y - before.y);
  if (pet.mode === "call" && speed) pet.stuck = moved < speed * dt * 0.3 ? pet.stuck + dt : 0;
  else if (pet.goal && moved < 0.01 && speed) pet.goal = null;
  if (pet.mode === "wait" && !pet.eatT && far < NEAR * 1.5) pet.f = o.x >= pet.x ? 1 : -1;
  pet.step += moved * PET_STEP;
  pet.stride += ((moved > 15 * dt ? 1 : 0) - pet.stride) * (1 - Math.exp(-dt * 10));
  pet.eat = pet.eatT > 0;
  pet.happy = pet.heartT > 0;
}

const scene: Omit<Scene, "cam" | "t" | "now" | "chars" | "pets" | "boats" | "bubbles"> = {
  snowTracks: createSnowTracks(), watering: new Map(), color: myLook.color, seedInHand: null, plotMark: null, time: 10 * HOUR,
  reducedMotion: reduced, fish: [], reeling: [], bugs: [], finds: [], kept: [], me: ME, names: [],
  fx, dip: 0, alert: false, cast: null, greet: null, boatman: null, collector: null,
  ring: null, pick: null, foods: [], patPick: -1, decos: [], ghost: null, lift: -1,
};

const begin = performance.now();
let last = begin;
function frame(ms: number) {
  const dt = Math.min(0.1, (ms - last) / 1000);
  last = ms;
  const t = reduced ? 0 : (ms - begin) / 1000;
  stepMe(dt);
  stepPet(dt, (ms - begin) / 1000);
  fx.update(dt);
  for (const b of bubbles) b.t -= dt;
  bubbles = bubbles.filter((b) => b.t > 0);
  showBar();
  hungryBtn.classList.toggle("on", pet.hungry);
  for (const el of document.querySelectorAll(".care-coins")) el.textContent = String(coins);
  get<HTMLButtonElement>(".care-buy").disabled = coins < FOOD_PRICE;
  if (!shop.hidden) fillMyPet();
  const lv = bondLevel();
  if (document.activeElement !== bondSel && bondSel.value !== String(lv - 1)) bondSel.value = String(lv - 1);
  bondPts.textContent = lv < BOND_NEED.length ? `${bond}/${BOND_NEED[lv]}` : String(bond);

  // 알아들은 표시가 떠 있는 동안은 배고픔 표시를 잠깐 가린다 (한 자리에 하나)
  const shown: ShownPet = { ...pet, hungry: pet.hungry && !pet.markT && !pet.refuseT && !pet.sulkT, happy: pet.happy && !pet.sulkT, seat: ME, name: "", aboard: false, mark: 0, refuse: 0, sulk: 0 };
  const chars: Char[] = [{
    ...myLook, seat: ME, pos: me.pos, look: me.face, step: me.step, stride: me.moving ? 1 : 0, bob: null, held: null, swing: null, emote: null,
  }];
  draw(ctx, {
    ...scene, chars, bubbles, boats: [boat], pets: pet.aboard ? [] : [shown],
    cam: camera(canvas, me.pos, dt), t, now: Date.now(),
  });
  // draw 가 끝나면 마을 좌표 그대로: 먹이 그릇은 펫 입 앞에 (머리가 그릇에 들어가게 펫 위에), 배에 탄 펫은 갑판에 그리고 앞 옆판으로 가린다
  if (pet.aboard) {
    drawPet(ctx, pet.kind, pet.x, pet.y, pet.f, t, pet);
    drawBoatFront(ctx, boat, t);
  }
  if (pet.eat) drawBowl(ctx, pet.x + pet.f * (petLen(pet.kind) / 2 - 14), pet.y + 1);
  // 머리 위 표시: 알아들음은 늘 여기서, 배에 탄 펫은 하트 · 배고픔도 여기서 (render 가 안 그리니)
  const hungerIcon = PET_KINDS[pet.kind]?.dog ? marks.bone : marks.fish;
  if (pet.refuseT > 0) {
    // 말 안 들음: 배고픔 표시가 크게 튀어나와 좌우로 흔들린다
    const k = 1 - pet.refuseT / REFUSE_TIME;
    const pop = 1 + 0.45 * Math.sin(Math.min(1, k * 4) * Math.PI / 2) - 0.15 * Math.min(1, Math.max(0, k * 4 - 1));
    drawMark(hungerIcon, "#e5604f", t, false, pop, Math.sin(k * Math.PI * 8) * 3 * (1 - k));
  } else if (pet.sulkT > 0) {
    // 안 따름: … 가 좌우로 흔들린다
    const k = 1 - pet.sulkT / SULK_TIME;
    drawMark(marks.sulk, "#9a8f80", t, false, 1, Math.sin(k * Math.PI * 6) * 3 * (1 - k));
  } else if (pet.markT > 0) drawMark(marks[pet.mark], "#6fb7e0", t, true);
  else if (pet.aboard && pet.happy) drawMark(marks.heart, "#ff6b8a", t, true);
  else if (pet.aboard && pet.hungry) drawMark(hungerIcon, "#e0a060", t, false);
  requestAnimationFrame(frame);
}

const marks = {
  wait: iconImage(Hand, "#4f93c4", "none", 2.4), free: iconImage(Shuffle, "#4f93c4", "none", 2.4),
  heart: iconImage(Heart, "#ff6b8a", "#ff6b8a", 2.4), sulk: iconImage(Ellipsis, "#7d7264", "none", 3), bone: iconImage(Bone, "#d9822e", "none", 2.4), fish: iconImage(Fish, "#d9822e", "none", 2.4),
};
/** 펫 머리 위 작은 말풍선 동그라미 (render.ts 의 drawPetMark 와 같은 모양) */
function drawMark(img: HTMLImageElement, stroke: string, t: number, bob: boolean, scale = 1, dx = 0) {
  if (!img.complete) return;
  const y = pet.y - petTop(pet.kind) - 14 - (bob ? Math.sin(t * 6) * 2 : 0);
  ctx.save();
  // 꼬리 끝(펫 머리 쪽)을 기준으로 키운다
  ctx.translate(pet.x + dx, y + 16);
  ctx.scale(scale, scale);
  ctx.translate(0, -16);
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.moveTo(-4, 10.5);
  ctx.lineTo(0, 16);
  ctx.lineTo(4, 10.5);
  ctx.fill();
  ctx.stroke();
  ctx.drawImage(img, -8, -8, 16, 16);
  ctx.restore();
}
requestAnimationFrame(frame);
