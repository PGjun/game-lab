import { createTownSound } from "./townSound";
import { getLang } from "@party/ui/lang";
import { CHRISTMAS, lootReady, nearLoot } from "./personalLoot";
import { drawParcel } from "./christmasArt";
import { discoveryNotice } from "./discovery";
import { HATS } from "./shop";
import { kidCanvas } from "./kid";
import { BLOB_R, Fx, PETALS, PLAYER_COLORS } from "@party/art";
import { startLoop } from "@party/core";
import { applyTexts, iconEl, onLangChange, type GameContext } from "@party/ui";
import { Grid2x2Plus, Hand, Radar } from "lucide";
import { bugByKey, dayTime, flocksAt } from "./ambient";
import { createBag } from "./bag";
import { createBoxSound } from "./boxsound";
import { createBoxOpener } from "./boxui";
import { createBoats } from "./boatctl";
import { createBonks, squeak } from "./bonk";
import { TOY_HAMMER } from "./bonkart";
import { createBoatShop } from "./boatshopui";
import { createDetector } from "./detector";
import { createDigShopUI } from "./digshopui";
import { createDigSound } from "./digsound";
import { createCabinRoom } from "./cabinroom";
import { createShipDress } from "./shipdressui";
import type { Furn } from "./ships";
import { createTank } from "./tankui";
import { canBoard, canRecall, hullDist, hullOf, isLifeboat, launchSpot, nearCabinDoor, shipIndex, waitLeft, type Boat } from "./boats";
import { createPets, dropSpot, PET_NEAR } from "./petctl";
import { BOND_PAT_GAP, bondLevel, isHungry, OBEY, PAT_R, PET_KINDS, type PetOrder } from "./pets";
import { createPetShop } from "./petshopui";
import { createCollector } from "./collectorui";
import { createStash } from "./stashui";
import { createCrates, type SeaCrate } from "./cratectl";
import { createCrateWindow } from "./crateui";
import { createSlot } from "./slotui";
import { createSlotSound } from "./slotsound";
import { createGacha } from "./gachaui";
import { createGachaSound } from "./gachasound";
import type { GearSlot } from "./gacha";
import { createBlackjack } from "./blackjackui";
import { createBlackjackSound } from "./blackjacksound";
import { CRATE_REACH } from "./crates";
import { createNick } from "./nickui";
import { createNameTags } from "./nametags";
import { createCamera } from "./camera";
import { createSnowTracks } from "./winter";
import { BUGS } from "./bugs";
import { bragNotice, catchNotice, digNotice, tierUpNotice, variantNotice } from "./cards";
import { SKILLS, skillOf } from "./rank";
import { createMe, titleName } from "./rankui";
import { createFeats } from "./featsui";
import { createMail } from "./mailui";
import { itemColor } from "./catalog";
import { createCostume } from "./costumeui";
import { createWardrobe } from "./wardrobeui";
import { createCrowd, PICK_TIME } from "./crowd";
import { createDecoCtl, type DecoGhost } from "./decoctl";
import { gardenTarget, nearStructure, plotCenter, TENT_DECO, type Deco } from "./decos";
import { WATER_ANIM_TIME, type Watering } from "./gardenart";
import { cropStage, GARDEN_SLOTS } from "./crops";
import { DEX_MOVES, type DexRec } from "./dex";
import { createDex } from "./dexui";
import { freshSave, ROD_RANGE, type Save, type StylePart } from "./economy";
import { createEmotePicker } from "./emote";
import { FINDS, findByKey, type Find } from "./finds";
import { SPECIES, VARIANT_COUNT } from "./fishes";
import { createFarmUI } from "./farmui";
import { createFisher } from "./fisher";
import { createWakeLock } from "./wakelock";
import { createHud, type ActKind } from "./hud";
import { createInput } from "./input";
import { createLife } from "./life";
import { createMap } from "./mapui";
import { createPanels } from "./panels";
import { createCocoa, nearCocoa } from "./cocoa";
import { createSnow } from "./snowctl";
import { createSitting } from "./sitting";
import { draw } from "./render";
import { createLanding } from "./landing";
import { holdItem, type Bubble, type Held } from "./sprites";
import { dropOldDex, dropOldSave, takeOldDex, takeOldSave } from "./save";
import { cleanSay } from "./saywords";
import { createSay, sayText } from "./sayui";
import { createTyping } from "./typing";
import { createShop } from "./shopui";
import { t } from "./texts";
import {
  CAST_THROW, isFish, MAX_PLAYERS, SEND_HZ, SWING_TIME, WALK_SPEED,
  type Bug, type Catch, type NetMsg, type NoWhy, type Player, type Shadow, type Vec, type WorldIn, type WorldOut,
} from "./types";
import { createDropBack } from "./dropback";
import { CONDITIONS, DIGS, isDirty, isRelic } from "./digs";
import { createSpot } from "./spot";
import { buildView } from "./view";
import { liftAt } from "./decks";
import { hauntLift } from "./haunthouse";
import { keepLook } from "./mylook";
import { nearHaunt } from "./hauntsite";
import { addWreckOwed, wreckOwed } from "./wreckowed";
import { castTarget, gachaAt, nearBlackjack, nearBoatShop, nearCollector, nearCostume, nearDigShop, nearPetShop, nearShop, nearSlot, nearStash, nearSupply, roundWalkable, SPAWN, walk } from "./world";

const BUBBLE_TIME = 2.6;
const BRAG_GAP = 4;
const BRAG_TIME = 4.5;
const CATCH_TIME = 2.8;
/** 파낸 것을 들 때 알림 제목: 잡템 · 유물 · 해적주화 · 금괴 */
const DIG_TITLE = { junk: "digFound", relic: "digRelic", coin: "digTreasure", gold: "digJackpot" } as const;
/** 멈추고 이만큼(초) 뒤에 마지막 자리를 한 번 더 보낸다 */
const RESEND_AFTER = 0.4;
/** 로딩창: 최소 보이는 시간 (번쩍 지나가지 않게, 서버가 더 늦으면 오자마자, 선실은 짧게) · 걷히는 시간 (style.css 의 .loading transition 과 같게) (ms) */
const LOADING_MIN = 600;
const LOADING_CABIN = 250;
const LOADING_FADE = 300;
/** 파티 요청은 나란히 붙어 섰을 때만 (몸 반폭 둘 사이에 틈이 거의 없다) */
const PARTY_R = BLOB_R * 2 + 2;

const SPEECH_GAP_MS = 1000;
/** 선실에는 물 주는 사람이 없다 (사람 그리기에 넘길 빈 것) */
const NO_WATERING: ReadonlyMap<number, Watering> = new Map();

/**
 * 마을 (최대 20명, 중간에 들어오고 나갈 수 있다).
 * 물고기·곤충·떨어진 것·하루 시각은 각 기기가 마을 씨앗과 시계로 똑같이 계산한다 (ambient.ts, life.ts).
 * 방 서버(village.ts)는 위치를 넘겨 주고, "잡았다"를 확인해 가방에 넣고, 돈·상점을 셈한다 (저장도 서버).
 * 내 캐릭터·찌·입질·원 맞추기는 내 화면에서. 자랑·하트·감정 표현은 사람끼리 바로 주고받는다.
 */
export function startFish(gc: GameContext): () => void {
  const v = buildView(gc.root, gc.menu);
  const sound = createTownSound(gc.root, v);
  let loadingAt = performance.now();
  let loadingTimer = 0;
  const ctx = v.canvas.getContext("2d")!;
  const fx = new Fx();
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const me = gc.me;
  let pendingSale = false;
  let pendingCrop: { id: number; slot: number; action: "plant" | "harvest"; confirmed: boolean } | null = null;
  const toWorld = (m: WorldIn) => {
    if (m.k === "sell") pendingSale = true;
    if (m.k === "plant" || m.k === "harvest") {
      pendingCrop = { id: m.id, slot: m.slot, action: m.k, confirmed: false };
    }
    gc.world.send(m);
  };

  /** 서버가 보내 준 내 저장 (첫 소식 전에는 빈 것) */
  const save: Save = freshSave();
  let ready = false;
  /** 예전 기기 저장을 옮기는 중 (서버 답이 오면 지운다) */
  let importing = false;
  /** 이 기기에 남은 예전 도감을 서버로 보냈다 (받아 주면 지운다) */
  let dexMoving = false;
  const life = createLife();
  const players: (Player | null)[] = Array(MAX_PLAYERS).fill(null);
  /** 내 색 (서버가 정한다: 들어올 때 · 옷가게에서 바꿀 때) */
  let myColor = me;
  let lastColors = "";
  const myPos: Vec = { ...SPAWN[me] };
  const crowd = createCrowd();
  let lastDir: Vec = { x: 0, y: 1 };
  let aim: Vec | null = null;
  let kind: ActKind = "none";
  /** 꾸미기: 놓인 장식품 · 놓기 모드 · 놓을 칸 미리 보기 · 치울 것 (없으면 -1) */
  const decos = createDecoCtl();
  let editing = false;
  let structure: Deco | undefined;
  let seedInHand: number | null = null;
  let plot: ReturnType<typeof gardenTarget> = null;
  const watering = new Map<number, Watering>();
  let indoors = false;
  let leavingTent = false;
  let ghost: DecoGhost | null = null;
  let liftId = -1;
  /** 파티 요청할 곁의 사람 (없으면 -1) */
  let mate = -1;
  let bubbles: Bubble[] = [];
  /** 내가 들어 올린 포획물 */
  let myHeld: Held | null = null;
  /** 잡은 것이 손에 들리기까지 (물고기는 찌에서 끌려 온다) · 내가 낚은 찌 자리 */
  const landing = createLanding();
  let myReelFrom: Vec | null = null;
  let sendIn = 0;
  /** 이 시각에 멈춘 자리를 한 번 더 보낸다 (서버는 너무 잦게 온 자리를 버린다: 멈추기 직전 자리가 버려져도 곧 맞춘다) */
  let resendAt = Infinity;
  let lastSent = "";
  let bragWait = 0;
  let netWait = 0;
  let pickWait = 0;
  let thanksT = 0;
  let time = 0;
  /** 조이스틱·키로 움직이는 중 */
  let walking = false;
  let seen: { fish: Shadow[]; bugs: Bug[]; finds: Find[] } = { fish: [], bugs: [], finds: [] };
  let camera = createCamera(myPos);
  const snowTracks = createSnowTracks();
  /** 배들 · 서버에 배 일을 물어보고 답을 기다리는 중 (안 되면 까닭을 띄운다) */
  const boats = createBoats(me);
  let boatAsk = false;
  /** 침몰에서 막 받은 돈: 로딩창이 걷히면 머리 위에 띄운다 */
  let earned = 0;
  let boatBar = "";
  /** 펫들 (내 화면에서 움직인다) · 쓰다듬을 수 있는 펫 (주인 자리) · 쓰다듬기 연달아 막기 */
  const pets = createPets();
  /** 내가 방금 버린 것 (잠깐 나만 다시 주울 수 있다) */
  const dropBack = createDropBack(() => myColor);
  /** 내 자리 쪽지 (끊겼다 다시 들어올 때 그 자리로) */
  const spot = createSpot(() => {
    if (!ready) return null;
    const b = boats.mine();
    return { at: { x: myPos.x, y: myPos.y }, boat: b ? { x: b.x, y: b.y } : null };
  });
  /** 뿅망치: 때리는 · 맞는 모습. 내가 낀 것은 제 크기로, 남끼리는 멀수록 작게 */
  const bonks = createBonks((from, to, at) => squeak(sound.sweep, from === me || to === me ? undefined : at));
  let patSeat = -1;
  let patWait = 0;
  /** 내 펫에게 한 지시 (캐릭터 정보에 실어 보낸다, null: 따라온다) · 그 지시를 받은 펫 · 지시 연달아 막기 */
  let myPo: PetOrder | null = null;
  let poKind = -1;
  let orderWait = 0;
  /** 기다려 · 산책해 다음 지시까지 (초) */
  const ORDER_GAP = 1.5;

  const posOf = (seat: number) => crowd.pos(seat) ?? myPos;
  const colorOf = (seat: number) => (seat === me ? myColor : (players[seat]?.color ?? seat));
  /** 자리마다 색이 바뀌었으면 메인 화면(파티 줄)과 옷가게에 알린다 */
  const tellColors = () => {
    const c = Array.from({ length: MAX_PLAYERS }, (_, s) => colorOf(s));
    const key = c.join();
    if (key === lastColors) return;
    lastColors = key;
    gc.town?.colors(c);
    costume.refresh();
    wardrobe.refresh();
  };
  const bubble = (who: number, text: string) => {
    bubbles = bubbles.filter((b) => b.who !== who);
    bubbles.push({ who, text, t: BUBBLE_TIME });
  };

  const hud = createHud(v);
  const wake = createWakeLock();
  const panels = createPanels([v.bagPanel, v.shopPanel, v.costumePanel, v.boatShopPanel, v.dressPanel, v.tankPanel, v.petShopPanel, v.collectorPanel, v.stashPanel, v.dexPanel, v.mePanel, v.wardPanel, v.featPanel, v.mailPanel, v.supplyPanel, v.digShopPanel, v.detGuidePanel, v.cratePanel, v.gachaPanel, v.slotPanel, v.bjPanel, v.mapPanel], (sheet, visible) => {
    if (!visible) {
      if (sheet === v.bagPanel) boxOpener.close();
      if (sheet === v.cratePanel) crateWin.closed();
      if (sheet === v.gachaPanel) gacha.closed();
      if (sheet === v.slotPanel) slot.closed();
      if (sheet === v.bjPanel) bj.closed();
      return;
    }
    if (sheet === v.bagPanel || sheet === v.stashPanel || sheet === v.collectorPanel ||
      sheet === v.shopPanel || sheet === v.costumePanel || sheet === v.boatShopPanel ||
      sheet === v.petShopPanel || sheet === v.supplyPanel || sheet === v.digShopPanel || sheet === v.cratePanel || sheet === v.gachaPanel || sheet === v.slotPanel || sheet === v.bjPanel) sound.play("click");
  });
  const map = createMap(v, panels);
  const farm = createFarmUI(v, save, panels, () => myColor, toWorld);

  /** 아치 다리 위에 섰으면 화면에서 올라간 높이 (배에 탔으면 다리 밑이라 0) */
  const rise = (seat: number, p: Vec) => (boats.all().some((b) => b.riders.includes(seat)) ? 0 : liftAt({ x: p.x, y: p.y + BLOB_R }));
  /** 내 머리 위 짧은 알림 */
  const overMe = (text: string, color: string) => fx.float(myPos.x, myPos.y - 40 - rise(me, myPos), text, color);
  const fisher = createFisher({
    sound: sound.play,
    save,
    fx,
    caught: (key) => {
      const b = fisher.bob();
      myReelFrom = b && { ...b };
      life.caught(key);
      toWorld({ k: "catch", key });
    },
    lost: (key) => life.lost(key, life.clock()),
    say: overMe,
  });

  const brag = (c: Catch) => {
    if (bragWait > 0) return;
    bragWait = BRAG_GAP;
    gc.send({ k: "brag", c } satisfies NetMsg);
    myHeld = holdItem(c, BRAG_TIME);
  };
  const setEditing = (active: boolean) => {
    editing = active;
    if (active) detector.set(false);
    fisher.reset();
    if (!active) decos.stop();
  };
  const canEdit = () => ready && !boats.mine() && !indoors && !inCabin;
  const bag = createBag(v, save, panels, {
    brag,
    openBox: (kind) => boxOpener.open(kind),
    color: () => myColor,
    seed: () => seedInHand,
    holdSeed: (crop) => {
      seedInHand = crop;
      myHeld = null;
      fisher.reset();
    },
    drop: (i) => toWorld({ k: "drop", i }),
    lock: (i) => toWorld({ k: "lock", i }),
    inCabin: () => inCabin && myShip() >= 0,
    furn: (f) => {
      if (!inCabin || myShip() < 0) return false;
      setCabinEdit(true);
      cabinRoom.place(f);
      return true;
    },
    // 놓기 모드: 낚시는 걷고, 발 앞 칸에 미리 보기
    place: (k) => {
      if (!canEdit()) return false;
      setEditing(true);
      decos.start(k);
      return true;
    },
  });
  // 금속탐지기 (detector.ts): 들면 메인 버튼은 늘 파기 (낚시 · 줍기 · 가게는 안 된다)
  const digSound = createDigSound(sound);
  const detector = createDetector({ save, send: toWorld, sound: digSound, fx, pulled: (c) => holdUp(me, c, null, false) });
  const digShop = createDigShopUI(v, save, panels, () => myColor, toWorld, digSound, { buy: (g) => toWorld({ k: "buy", g }), use: (on) => toWorld({ k: "det-use", on }) });
  /** 작은 버튼 모드: 일반 → 탐지기 (가졌으면) → 배치 → 일반 */
  type Mode = "normal" | "detector" | "place";
  const MODE_ICON = { normal: Hand, detector: Radar, place: Grid2x2Plus };
  const MODE_LABEL = { normal: "modeNormal", detector: "modeDetector", place: "editMode" } as const;
  const nextMode = (): Mode => (inCabin ? (cabinRoom.editing() ? "normal" : "place")
    : editing ? "normal" : detector.on() ? "place" : save.detector === 1 ? "detector" : "place");
  /** 작은 버튼은 다음 모드 아이콘을 보인다 (바뀔 때만 다시) */
  let modeShown = "";
  const showModeBtn = () => {
    const next = nextMode();
    const key = `${next}.${getLang()}`;
    if (key === modeShown) return;
    modeShown = key;
    v.editBtn.replaceChildren(iconEl(MODE_ICON[next]));
    v.editBtn.setAttribute("aria-label", t()[MODE_LABEL[next]]);
  };
  v.placeCancel.onclick = () => decos.stop();
  /** 선실 배치 모드 켜고 끄기 (치우기·가방에서 고른 가구 놓기) */
  const setCabinEdit = (on: boolean) => cabinRoom.setEditing(on);
  v.editBtn.onclick = () => {
    if (panels.current()) return;
    if (inCabin) {
      if (myShip() >= 0) setCabinEdit(!cabinRoom.editing());
      return;
    }
    if (!canEdit() || detector.busy()) return;
    const next = nextMode();
    setEditing(next === "place");
    detector.set(next === "detector");
  };
  const shop = createShop(v, save, panels, () => myColor, toWorld, {
    buy: (g) => toWorld({ k: "buy", g }),
    thanks: () => (thanksT = 1.6),
  });
  /** 내 모습 바꾸기 (옷가게·옷장·뽑기가 같이 쓴다) */
  const change = {
    color: (color: number) => toWorld({ k: "color", color }),
    style: (part: StylePart, id: number) => toWorld({ k: "style", part, id }),
    dress: (outfit: number) => toWorld({ k: "dress", outfit }),
    wear: (hat: number) => toWorld({ k: "wear", hat }),
    gear: (slot: GearSlot, id: number) => toWorld({ k: "gear", slot, id }),
  };
  const costume = createCostume(v, save, panels, { mine: () => myColor }, { buy: (g) => toWorld({ k: "buy", g }), ...change });
  const boatShop = createBoatShop(v, save, panels, () => myColor, toWorld, {
    rent: () => askBoat({ k: "rent" }),
    use: (kind) => toWorld({ k: "boat-use", kind }),
    buy: (g) => toWorld({ k: "buy", g }),
    out: () => boats.all().some((b) => b.owner === me),
    dress: (kind) => shipDress.open(kind),
  });
  const shipDress = createShipDress(v, save, panels, {
    dress: (kind, look) => toWorld({ k: "ship-dress", kind, look }),
    speed: (kind) => toWorld({ k: "ship-speed", kind }),
    room: (kind, floor) => toWorld({ k: "ship-room", kind, floor }),
  });
  /** 내가 탄 내 중형·대형 배의 꾸미기 자리 (아니면 -1) */
  const myShip = () => {
    const b = boats.mine();
    return b && b.owner === me ? shipIndex(b.kind) : -1;
  };
  /** 내가 탄 중형·대형 배 (남의 배도) 의 자리: 선실에 들어갈 수 있다 (아니면 -1, 주인이 나간 배도 -1) */
  const rideShip = () => {
    const b = boats.mine();
    return b && b.owner >= 0 ? shipIndex(b.kind) : -1;
  };
  /** 남의 배 선실 구경: 주인의 가구 (서버가 보내 준다) */
  let guestFurn: Furn[] = [];
  let guestRooms = [0];
  /** 손님으로 들어가 주인의 방을 아직 못 받았다 (받으면 넓힌 방의 진짜 문 앞에 선다) */
  let guestFresh = false;
  const guestView = () => {
    const b = boats.mine();
    return b && b.owner !== me && b.ship ? { furn: guestFurn, look: b.ship.look, rooms: guestRooms } : null;
  };
  const tank = createTank(v, save, panels, myShip, toWorld);
  const cabinRoom = createCabinRoom(save, rideShip, guestView);
  /** 걷는 선실 안에 있나 (내 중형·대형 배에 탄 채로, 마을과 따로 이 방에서만 걷는다) */
  let inCabin = false;
  let cabinSendIn = 0;
  let cabinSent = "";
  const setCabin = (on: boolean) => {
    if (inCabin === on) return;
    inCabin = on;
    cabinSent = "";
    crowd.clear();
    if (on) cabinRoom.enter();
    else {
      setCabinEdit(false);
      // 주인의 방이 오기 전에 나왔으면 (거절·배가 없어짐) 로딩창을 걷는다
      if (guestFresh) hideLoading(0);
      guestFresh = false;
    }
    setEditing(false);
    fisher.reset();
    input.release();
    lastSent = "";
    boatBar = "";
  };
  const petShop = createPetShop(v, save, panels, {
    buy: (g) => toWorld({ k: "buy", g }),
    take: (kind) => toWorld({ k: "pet", kind }),
    leave: (kind) => toWorld({ k: "pet-leave", kind }),
    rename: (kind, name) => toWorld({ k: "petname", kind, name }),
  });
  const boxOpener = createBoxOpener(v.root, save, createBoxSound(sound), (kind) => toWorld({ k: "box", kind }));
  const dex = createDex(v, save, panels);
  const collector = createCollector(v, save, panels, life.now, toWorld);
  const stash = createStash(v, save, panels, () => myColor, toWorld);
  // 먼바다 나무 상자: 바다에 보이는 것 · 뱃전에서 열 수 있는 것 · 열린 창
  const crates = createCrates();
  const crateWin = createCrateWindow(v, save, panels, () => myColor, () => life.seedOf(), toWorld);
  const slot = createSlot(v.slotPanel, () => save, () => panels.open(v.slotPanel), createSlotSound(sound), toWorld);
  const bj = createBlackjack(v.bjPanel, () => save, () => panels.open(v.bjPanel), createBlackjackSound(sound), toWorld, () => me, (s) => players[s]?.nick ?? "");
  /** 슬롯 기계·블랙잭 탁자 자리마다 앉은 사람 자리 번호 (비면 -1, 서버 seat · bjt) */
  const seats = { slot: [-1], bj: [-1, -1] };
  /** 자리가 다 남으로 차 있다 (구경만) */
  const seatedOther = (g: "slot" | "bj") => seats[g].every((s) => s >= 0 && s !== me);
  /** 보일 돈: 슬롯·블랙잭·랜덤 상자가 결과를 다 보이기 전에는 받은 돈을 아직 안 보인다 */
  const shownCoins = () => slot.shownCoins() ?? bj.shownCoins() ?? boxOpener.shownCoins() ?? save.coins;
  let seaCrates: SeaCrate[] = [];
  let crateHere: SeaCrate | null = null;
  const myLook = () => ({ hat: save.hat, hair: save.hair, eye: save.eye, blush: save.blush, shape: save.shape, outfit: save.outfit, color: myColor, rodSkin: save.rodSkin, fx: save.fx });
  /** 메뉴 줄 빨간 점: 하나라도 켜져 있으면 메뉴 버튼에도 */
  const rowDot = (row: HTMLElement) => (on: boolean) => {
    row.classList.toggle("has-dot", on);
    gc.menuDot([v.wardBtn, v.featBtn, v.mailBtn].some((b) => b.classList.contains("has-dot")));
  };
  const wardrobe = createWardrobe(v, save, panels, myLook, change, rowDot(v.wardBtn));
  const gacha = createGacha(v.gachaPanel, save, () => panels.open(v.gachaPanel), createGachaSound(sound), myLook, {
    send: toWorld,
    buy: (g) => toWorld({ k: "buy", g }),
    wear: ({ slot, id }) => {
      if (slot === "outfit") change.dress(id);
      else if (slot === "hat") change.wear(id);
      else if (slot === "rodSkin" || slot === "fx") change.gear(slot, id);
      else change.style(slot, id);
    },
  });
  /** 닉네임: 없으면 자동 이름, 바꾸기 창 (내 정보 카드의 이름에서 연다) · 곁에 온 사람 머리 위 이름 */
  const nickPop = createNick(v.root, myLook, () => fx.font, (name) => toWorld({ k: "nick", name }));
  const nameTags = createNameTags();
  /** 내 정보 (낚시꾼 카드 · 칭호 · 랭크 보너스) · 업적 창 · 내 숙련 효과 (rank.ts, 저장이 올 때마다 다시) */
  const meCard = createMe(v, save, panels, myLook, nickPop.open, (id) => toWorld({ k: "title", id }));
  const feats = createFeats(v, save, panels, (id) => toWorld({ k: "feat", id }), rowDot(v.featBtn));
  /** 우편 (운영자가 보낸 것, mail.ts) */
  const mail = createMail(v, save, panels, () => life.now(), (ids) => toWorld({ k: "mail", ids }), rowDot(v.mailBtn));
  let mySkill = SKILLS[0];
  const emotes = createEmotePicker(v.emoteBtn, v.emotePop, (e) => {
    crowd.emote(me, e);
    gc.send({ k: "emote", e } satisfies NetMsg);
  });
  // 말풍선: 바로 쓰는 말·단어 조합 (sayui.ts), 번호로 보내 받는 사람 언어로 보인다
  let nextSpeech = 0;
  const typing = createTyping((on) => gc.send({ k: "typing", on } satisfies NetMsg));
  const say = createSay(v.speechBtn, (p) => {
    const now = performance.now();
    if (now < nextSpeech) return typing.quit();
    nextSpeech = now + SPEECH_GAP_MS;
    bubble(me, sayText(p));
    gc.send({ k: "say", ...p } satisfies NetMsg);
    typing.said();
  }, typing);
  v.speechBtn.onclick = () => {
    emotes.close();
    say.toggle();
  };
  const closeSpeechOnEscape = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !say.isOpen()) return;
    say.close();
    v.speechBtn.focus();
  };
  addEventListener("keydown", closeSpeechOnEscape);
  const closeSpeechOutside = (e: PointerEvent) => {
    const target = e.target as Node;
    if (!say.root.contains(target) && !v.speechBtn.contains(target)) say.close();
  };
  addEventListener("pointerdown", closeSpeechOutside);

  v.quickToggle.onclick = () => {
    const hidden = v.quickTools.hidden = !v.quickTools.hidden;
    v.quickToggle.dataset.tLabel = hidden ? "quickShow" : "quickHide";
    v.quickToggle.setAttribute("aria-label", t()[hidden ? "quickShow" : "quickHide"]);
    v.quickToggle.setAttribute("aria-expanded", String(!hidden));
    emotes.close();
    say.close();
  };

  /** 서버가 준 저장으로 바꾸고 화면을 다시 */
  const setSave = (s: Save) => {
    // 고른 색이 바뀜 = 옷가게에서 바꾼 게 받아들여짐
    if (s.color >= 0 && s.color !== save.color) myColor = s.color;
    // 데리고 다니는 펫의 친밀도 단계가 올랐으면 하트
    const was = heldPet();
    const now = s.pets.find((p) => p.kind === s.pet);
    if (was && now && was.kind === now.kind && bondLevel(now) > bondLevel(was)) pets.pat(me, null);
    // 서버가 지운 칸(끝난 블랙잭 판 bj 같은)은 JSON 에 안 오니 여기서도 지운다: 안 그러면 예전 값이 남는다
    for (const k of Object.keys(save) as (keyof Save)[]) if (!(k in s)) delete save[k];
    Object.assign(save, s);
    nickPop.saved(save.nick);
    mySkill = skillOf(save.stats);
    if (seedInHand !== null && !(save.seeds[seedInHand] > 0)) seedInHand = null;
    hud.update(dayTime(life.clock()), save, shownCoins());
    bag.refresh();
    boxOpener.refresh();
    shop.refresh();
    costume.refresh();
    wardrobe.refresh();
    boatShop.refresh();
    shipDress.refresh();
    tank.refresh();
    petShop.refresh();
    collector.refresh();
    stash.refresh();
    crateWin.refresh();
    gacha.refresh();
    slot.refresh();
    bj.refresh();
    farm.refresh();
    digShop.refresh();
    dex.refresh();
    meCard.refresh();
    feats.refresh();
    mail.refresh();
    // 잡은 것·주운 것은 손에 들 때 알린다 (holdUp), 팔기·의뢰·사기 같은 건 지금
    if (!landing.has(me)) feats.noticeDone();
  };

  /** 잠자리채: 가장 가까운 곤충 쪽으로 휘두른다 (잡혔는지는 서버가) */
  const swing = () => {
    const b = life.bugNear(seen.bugs, myPos);
    if (!b) return;
    const d = Math.hypot(b.x - myPos.x, b.y - myPos.y) || 1;
    const dir = { x: (b.x - myPos.x) / d, y: (b.y - myPos.y) / d };
    lastDir = dir;
    netWait = SWING_TIME;
    sound.play("net");
    crowd.swing(me, dir);
    toWorld({ k: "net", key: b.key });
  };

  /** 발밑의 것 줍기 (떨어진 것 또는 내가 방금 버린 것 중 가까운 것): 그쪽으로 쪼그려 앉아 집는다 (주웠는지는 서버가) */
  const pick = () => {
    const f = life.findNear(seen.finds, myPos);
    const k = dropBack.near(myPos);
    const far = (p: { x: number; y: number } | null) => (p ? Math.hypot(p.x - myPos.x, p.y - myPos.y) : Infinity);
    const target = far(k) <= far(f) ? k : f;
    if (!target) return;
    pickWait = PICK_TIME;
    sound.play("pick");
    crowd.pick(me, { x: Math.sign(target.x - myPos.x) || 1, y: 0 });
    if (k && target === k) {
      dropBack.take(k);
      toWorld({ k: "undrop", id: k.id });
    } else if (f) toWorld({ k: "pick", key: f.key });
  };

  /** 곁에서 파티 요청할 수 있는 가장 가까운 사람 (파티가 없거나 내가 파티장일 때) */
  const mateNear = (): number => {
    const party = gc.town?.party();
    if (!party || (party.length && party[0] !== me)) return -1;
    let best = -1;
    let bd = PARTY_R;
    players.forEach((p, s) => {
      const at = crowd.pos(s);
      if (!p || !at || s === me || party.includes(s)) return;
      const d = Math.hypot(at.x - myPos.x, at.y - myPos.y);
      if (d < bd) {
        bd = d;
        best = s;
      }
    });
    return best;
  };

  /** 곁의 펫 쓰다듬기 (모두에게 하트). 내 펫이면 친밀도 (서버도 같은 간격으로 센다) */
  let patBondAt = -Infinity;
  const pat = () => {
    if (patSeat < 0 || patWait > 0) return;
    patWait = 0.8;
    pets.pat(patSeat, myPos);
    gc.send({ k: "pat", s: patSeat } satisfies NetMsg);
    if (patSeat === me && performance.now() - patBondAt >= BOND_PAT_GAP) {
      patBondAt = performance.now();
      toWorld({ k: "pet-pat" });
    }
  };

  /** 데리고 다니는 내 펫 */
  const heldPet = () => save.pets.find((p) => p.kind === save.pet) ?? null;
  /**
   * 내 펫에게 지시 (o: 0 이리 와 · 1 기다려 · 2 산책해): 내 머리 위 말풍선과 펫의 답을 방 사람에게도.
   * 배고프면 기다려 · 산책해는 안 듣고, 친밀도가 낮으면 잘 안 따른다 (OBEY). 호출은 늘 듣는다: 멀리서 못 찾게 되지 않게
   */
  const orderPet = (o: 0 | 1 | 2) => {
    const pet = heldPet();
    const shown = pets.get(me);
    if (!pet || !shown || orderWait > 0) return;
    // 기다려 · 산책해는 연타 못 하게 조금 길게
    orderWait = o === 0 ? 0.5 : ORDER_GAP;
    const r: 0 | 1 | 2 = o === 0 ? 0 : isHungry(pet, life.now()) ? 1 : Math.random() < OBEY[bondLevel(pet) - 1] ? 0 : 2;
    if (!r) {
      myPo = o === 0 ? null : { m: o, x: Math.round(shown.x), y: Math.round(shown.y), t: Math.round(life.clock() * 10) / 10 };
      poKind = pet.kind;
    }
    const tx = t();
    bubble(me, o === 0 ? tx.petSayCall : o === 1 ? tx.petSayWait : tx.petSayFree);
    pets.order(me, o, r, myPos);
    gc.send({ k: "order", o, r } satisfies NetMsg);
  };
  v.petFeed.onclick = () => toWorld({ k: "pet-feed" });
  v.petWait.onclick = () => orderPet(1);
  v.petFree.onclick = () => orderPet(2);
  v.petCall.onclick = () => orderPet(0);
  /**
   * 펫 버튼 (배 버튼 줄에 같이, 글자 없이 아이콘만): 내 펫 곁에서 배고프면 먹이 주기 (사료가 없으면 꺼짐),
   * 쓰다듬을 수 있는 거리에서 따라올 때 기다려, 기다릴 때도 산책해, 지시한 동안은 어디서나 펫 호출. 배 위에서는 먹이 주기 · 호출만
   */
  const petButtons = () => {
    const pet = heldPet();
    const p = pets.get(me);
    if (!pet || !p || !ready || indoors || editing) return null;
    const d = Math.hypot(p.x - myPos.x, p.y - myPos.y);
    const near = d < PET_NEAR;
    const beside = d < PAT_R;
    const ashore = !boats.mine();
    return {
      feed: near && isHungry(pet, life.now()) && !p.eat,
      food: (save.food[0] ?? 0) > 0,
      dog: !!PET_KINDS[pet.kind]?.dog,
      wait: beside && ashore && !myPo,
      free: beside && ashore && myPo?.m !== 2,
      call: !!myPo,
    };
  };

  /** 뿅망치로 때릴 수 있는 곁의 사람 (없으면 -1). 낚시 · 금속탐지기 · 물 주기 · 배치 중에는 손이 없어서, 텐트 안에서는 안 된다. 배 위 · 선실에서는 된다 */
  const bonkTarget = () => (!ready || indoors || editing || (inCabin && cabinRoom.editing()) || detector.on() || fisher.busy() || watering.has(me) ? -1 : bonks.near(me));
  v.bonkBtn.append(iconEl(TOY_HAMMER));
  v.bonkBtn.onclick = () => {
    const s = bonkTarget();
    if (s >= 0 && bonks.swing(me, s)) gc.send({ k: "bonk", s } satisfies NetMsg);
  };

  const sitting = createSitting(me, players);
  v.sitBtn.onclick = () => sitting.toggle();

  /** 눈덩이 줍기 · 던지기 버튼, 밀기 */
  const snow = createSnow({
    me, send: toWorld, sweep: sound.sweep,
    tell: (m) => gc.send(m satisfies NetMsg),
    burst: (x, y, colors, n) => { if (!inCabin && !indoors) fx.burst(x, y, colors, n); },
  });
  /** 손이 비었고 땅에 있을 때 */
  const handsFree = () => ready && !boats.mine() && !indoors && !inCabin && !editing && !watering.has(me) && !detector.on() && !fisher.busy() && !crowd.picking(me) && !panels.current();
  v.snowBtn.onclick = () => {
    if (handsFree()) snow.act(myPos, lastDir);
  };

  const cocoa = createCocoa(sound.sweep);
  const canDrink = () => handsFree() && nearCocoa(myPos) && !cocoa.busy(me);
  v.cocoaBtn.onclick = () => {
    if (canDrink() && cocoa.drink(me)) gc.send({ k: "cocoa" } satisfies NetMsg);
  };

  const askBoat = (m: WorldIn) => {
    boatAsk = true;
    toWorld(m);
  };
  let lastView: ReturnType<typeof camera> | undefined;
  const giftVisible = () => ready && CHRISTMAS.enabled;
  function openGift() {
    if (!giftVisible() || fisher.busy() || watering.has(me) || boats.mine()) return;
    if (!nearLoot(CHRISTMAS, myPos)) {
      overMe(t().tooFar, "#bfe6ff");
      return;
    }
    if (!lootReady(CHRISTMAS, save.lootTimes, life.now())) {
      overMe(t().giftTomorrow, "#ffd1e3");
      return;
    }
    if (pickWait > 0) return;
    pickWait = PICK_TIME;
    toWorld({ k: "loot", id: CHRISTMAS.id });
  }
  const act = () => {
    if (panels.current() || nickPop.isOpen() || !ready || watering.has(me)) return;
    if (inCabin) {
      const target = cabinRoom.target();
      if (!target) return;
      if (target.kind === "door") {
        setCabin(false);
        return toWorld({ k: "cabin-out" });
      }
      if (target.kind === "stairs") return cabinRoom.climb();
      if (target.kind === "stash") return stash.open();
      if (target.kind === "tank" || target.kind === "viv") return tank.open(target.cx, target.cy);
      if (target.kind === "lift") return toWorld({ k: "cabin-lift", cx: target.cx, cy: target.cy });
      if (target.kind === "place") return toWorld({ k: "cabin-place", f: cabinRoom.placing(), cx: target.cx, cy: target.cy });
      return;
    }
    if (indoors) {
      if (!leavingTent) {
        leavingTent = true;
        toWorld({ k: "tent-exit" });
      }
      return;
    }
    if (detector.on()) return detector.act();
    if (kind === "digshop") return digShop.open();
    if (kind === "place" && editing && ghost) return toWorld({ k: "place", kind: ghost.kind, cx: ghost.cx, cy: ghost.cy });
    if (kind === "lift" && editing) return toWorld({ k: "lift", id: liftId });
    if (kind === "supply") return farm.supply();
    if (!editing && plot) {
      const { bed, slot } = plot;
      if (kind === "plant" && seedInHand !== null) return toWorld({ k: "plant", id: bed.id, slot, crop: seedInHand });
      if (kind === "water" || kind === "harvest") return toWorld({ k: kind, id: bed.id, slot });
    }
    if (kind === "tent" && structure) return toWorld({ k: "tent", id: structure.id });
    if (kind === "placeNo") return;
    if (kind === "loot") return openGift();
    if (kind === "pick") return pick();
    if (kind === "net") return swing();
    if (kind === "haunt") {
      if (!gc.town) return;
      sound.play("click");
      return gc.town.openHaunt();
    }
    // 낚시 버튼을 누르면 끌던 조이스틱을 놓는다 (손가락이 남아 있으면 바로 "움직임"으로 찌를 걷어 버린다)
    if (fisher.press(myPos, aim)) return input.release();
    if (kind === "shop") shop.open();
    else if (kind === "costume") costume.open();
    else if (kind === "boatshop") boatShop.open();
    else if (kind === "petshop") petShop.open();
    else if (kind === "collector") collector.open();
    else if (kind === "stash") stash.open();
    else if (kind === "gacha") gacha.open(gachaAt(myPos));
    else if (kind === "slot" || kind === "slotSee") slot.open();
    else if (kind === "bj" || kind === "bjSee") bj.open();
    else if (kind === "full") bag.open();
  };
  // 던지기는 누르는 동안 재고 떼면 던진다 (톡이면 지금처럼 가장 멀리). 다른 행동은 클릭 때.
  // 던질 수 없게 됐으면 (배가 움직임 등) aim 이 없어 안 던진다
  /** 가장 멀리 던지는 거리 (낚싯대가 좋으면 더) */
  const reach = () => CAST_THROW + ROD_RANGE * save.rod;
  const letGo = () => fisher.release(myPos, reach(), (d) => (aim ? castTarget(myPos, lastDir, d) : null));
  let castPress = false;
  v.act.onpointerdown = (e) => {
    castPress = kind === "cast";
    if (!castPress) return;
    v.act.setPointerCapture(e.pointerId);
    act();
  };
  v.act.onpointerup = letGo;
  v.act.onpointercancel = letGo;
  v.act.onclick = () => {
    if (castPress) castPress = false;
    else {
      act();
      letGo(); // 누름·뗌이 한 번에 오는 클릭 (키보드 등)은 톡
    }
  };
  v.partyBtn.onclick = () => {
    if (mate >= 0 && !panels.current()) gc.town?.invite(mate);
  };
  v.petPat.onclick = () => {
    if (!panels.current()) pat();
  };
  v.crateOpen.onclick = () => {
    if (ready && crateHere && !panels.current() && !nickPop.isOpen()) toWorld({ k: "crate", key: crateHere.key });
  };
  v.boatBoard.onclick = () => {
    const b = boardNear();
    if (b) askBoat({ k: "board", id: b.id });
  };
  v.boatHelm.onclick = () => toWorld({ k: "helm" });
  v.boatOff.onclick = () => askBoat({ k: "off" });
  v.boatCabin.onclick = () => {
    if (!ready || rideShip() < 0 || panels.current()) return;
    // 키를 잡은 채로 들어가면 선실에 있는 동안 아무도 키를 못 잡는다: 놓고 들어간다
    if (boats.mine()?.helm === me) toWorld({ k: "helm" });
    guestFurn = [];
    guestRooms = [0];
    guestFresh = boats.mine()?.owner !== me;
    if (guestFresh) showLoading("loadingCabin");
    setCabin(true);
    toWorld({ k: "cabin-in" });
  };
  v.boatLaunch.onclick = () => askBoat({ k: "launch" });
  v.boatRecall.onclick = () => askBoat({ k: "recall" });
  v.boatLife.onclick = () => askBoat({ k: "lifeboat" });
  /** 주인이 나가 시간이 다 된 배에 타 있으면 서버에 한 번 알린다 (서버는 타이머가 없어 다음 메시지 때 구명보트로 옮긴다) */
  let lateSent = -1;
  /** 물가에서 배를 띄울 자리가 있나 (자리·배 목록이 바뀔 때만 다시 센다). out: 띄워 둔 내 배 (있으면 그 배가 옮겨 온다) */
  let launchKey = "";
  let launchOk = false;
  const canLaunch = (out: Boat | undefined) => {
    const kind = out ? out.kind : save.boat;
    const hull = out ? hullOf(out) : (save.ships[shipIndex(kind)]?.look.hull ?? 0);
    const key = `${kind},${hull},${out?.id},${Math.round(myPos.x / 8)},${Math.round(myPos.y / 8)},${boats.all().length}`;
    if (key !== launchKey) {
      launchKey = key;
      launchOk = kind >= 0 && !!launchSpot(kind, myPos, boats.all().filter((o) => o.id !== out?.id), 0, hull);
    }
    return launchOk;
  };
  /** 지금 탈 수 있는 곁의 배: 땅에서, 또는 선 구명보트에서 */
  const boardNear = () => {
    const b = boats.mine();
    if (!ready || indoors || inCabin || editing || detector.on() || fisher.busy() || (b && (!isLifeboat(b) || b.moving))) return null;
    return boats.boardable(myPos);
  };
  /**
   * 배 버튼: 키·상자는 아이콘과 글자, 나머지는 글자만 (뿅망치·펫 버튼은 아이콘만). 탔을 때: 키는 (주인만) 내가 잡았거나, 아무도 안 잡았고 내가 키 곁에 섰을 때, 내리기는 배가 섰고 내가 선 곳 곁에 땅이 있을 때,
   * 탈출(구명보트)은 배에 탄 누구나, 내리기가 떠 있거나 내가 키를 잡았으면 숨긴다 (구명보트 위에서는 내리기·남의 배 타기만).
   * 땅에서: 타기는 탈 수 있는 배가 곁에 섰을 때, 띄우기는 곁에 띄울 바다가 있을 때 (띄워 둔 내 배가 있으면 옮겨 온다), 회수는 내가 안 탄 내 배가 곁에 있을 때 (손님이 타 있어도).
   * 상자 열기는 배를 세우고 뱃전 곁에 나무 상자가 있을 때.
   * 펫 버튼과 뿅망치 (곁에 사람이 있을 때, 선실에서는 이것만), 파티 요청 (나란히 붙어 섰을 때), 쓰다듬기 (남의 펫도)도 같은 줄
   */
  const showBoatBar = () => {
    const b = boats.mine();
    const bonk = bonkTarget() >= 0;
    if (inCabin) {
      const key = `cabin,${bonk}`;
      if (key === boatBar) return;
      boatBar = key;
      for (const el of v.boatBar.querySelectorAll("button")) el.hidden = el !== v.bonkBtn || !bonk;
      v.boatBar.hidden = !bonk;
      return;
    }
    const raft = !!b && isLifeboat(b);
    const off = !!boats.landing();
    const helm = b ? (b.helm === me ? "me" : b.helm < 0 && boats.atHelm() ? "free" : "no") : "";
    const helmBtn = !!b && !raft && b.owner === me && helm !== "no" && !boats.bridged(); // 운전은 주인만, 다리 밑에서는 못 놓는다
    const lifeBtn = !!b && !raft && !off && helm !== "me"; // 땅에 내릴 수 있거나 운전 중이면 숨긴다
    const mineOut = b ? undefined : boats.all().find((x) => x.owner === me && !isLifeboat(x));
    const idle = !b && ready && !indoors && !fisher.busy();
    const recall = idle && !!mineOut && !mineOut.moving && canRecall(mineOut, myPos);
    // 내 배에 바로 탈 수 있으면 띄우기(옮겨 오기)는 안 보인다
    const launch = idle && !(mineOut && !mineOut.moving && canBoard(mineOut, me, myPos)) && canLaunch(mineOut);
    const myOn = boats.myOn();
    const cabinBtn = !!b && !raft && !boats.bridged() && rideShip() >= 0 && !!myOn && nearCabinDoor(b, myOn);
    const pet = petButtons();
    const petKey = pet ? `${pet.feed},${pet.food},${pet.dog},${pet.wait},${pet.free},${pet.call}` : "";
    const crate = !!crateHere;
    const board = !!boardNear();
    const party = mate >= 0;
    const patBtn = patSeat >= 0;
    const sat = sitting.seat() !== undefined;
    const sitBtn = sat || sitting.canSit();
    const snowBtn = snow.button(myPos, handsFree());
    const drinkBtn = canDrink();
    const key = (b ? `${helm},${helmBtn},${lifeBtn},${off},${cabinBtn},${crate}` : `${launch},${recall}`) + `|${petKey}|${bonk}|${board}|${party}|${patBtn}|${sitBtn}|${sat}|${snowBtn}|${drinkBtn}`;
    if (key === boatBar) return;
    boatBar = key;
    v.bonkBtn.hidden = !bonk;
    v.sitBtn.hidden = !sitBtn;
    v.cocoaBtn.hidden = !drinkBtn;
    v.snowBtn.hidden = !snowBtn;
    v.snowBtn.textContent = t()[snowBtn === "throw" ? "act_cast" : "act_pick"];
    v.sitBtn.classList.toggle("ghost", sat);
    v.sitBtn.textContent = t()[sat ? "sitUp" : "sit"];
    v.petFeed.hidden = !pet?.feed;
    v.petFeed.disabled = !pet?.food;
    v.petFeed.querySelector<SVGElement>(".pet-feed-dog")!.style.display = pet?.dog ? "" : "none";
    v.petFeed.querySelector<SVGElement>(".pet-feed-cat")!.style.display = pet?.dog ? "none" : "";
    v.petWait.hidden = !pet?.wait;
    v.petFree.hidden = !pet?.free;
    v.petCall.hidden = !pet?.call;
    const petAny = !!pet && (pet.feed || pet.wait || pet.free || pet.call);
    v.boatBar.hidden = !(party || patBtn || crate || board || helmBtn || lifeBtn || off || cabinBtn || launch || recall || petAny || bonk || sitBtn || snowBtn || drinkBtn);
    v.partyBtn.hidden = !party;
    v.petPat.hidden = !patBtn;
    v.crateOpen.hidden = !crate;
    v.boatBoard.hidden = !board;
    v.boatHelm.hidden = !helmBtn;
    v.boatOff.hidden = !(b && off);
    v.boatCabin.hidden = !cabinBtn;
    v.boatLife.hidden = !lifeBtn;
    v.boatLaunch.hidden = !launch;
    v.boatRecall.hidden = !recall;
    if (!b) return;
    v.boatHelm.classList.toggle("ghost", b.helm === me);
    v.boatHelm.querySelector("span")!.textContent = t()[b.helm === me ? "helmOff" : "helmOn"];
  };
  const boatNo: Partial<Record<NoWhy, "noCoins" | "noBerth" | "tooFar" | "hasBoat">> = { bad: "noCoins", full: "noBerth", far: "tooFar", gone: "tooFar", own: "hasBoat" };
  v.bagBtn.onclick = () => { if (!indoors) bag.open(); };
  v.dexBtn.onclick = () => dex.open();
  v.mapBtn.onclick = () => map.open();
  v.meBtn.onclick = () => meCard.open();
  v.wardBtn.onclick = () => wardrobe.open();
  v.featBtn.onclick = () => feats.open();
  v.mailBtn.onclick = () => mail.open();
  const input = createInput(v.canvas, {
    tap: (event) => {
      if (editing || indoors || inCabin || panels.current()) return;
      if (lastView && giftVisible()) {
        const rect = v.canvas.getBoundingClientRect();
        const x = (event.clientX - rect.left - lastView.ox) / lastView.scale;
        const y = (event.clientY - rect.top - lastView.oy) / lastView.scale;
        if (Math.abs(x - CHRISTMAS.at.x) <= 21 && Math.abs(y - CHRISTMAS.at.y) <= 21) return openGift();
      }
      fisher.tap(myPos);
    },
    act,
    actUp: letGo,
    bag: () => { if (!indoors && !nickPop.isOpen()) { if (panels.current() === v.bagPanel) panels.close(); else bag.open(); } },
  });

  const texts = () => {
    modeShown = "";
    applyTexts(gc.root, t());
    applyTexts(gc.menu, t());
    fx.font = getComputedStyle(document.documentElement).getPropertyValue("--font");
    hud.refreshLang();
    bag.refresh();
    boxOpener.refresh();
    shop.refresh();
    dex.refresh();
    meCard.refresh();
    wardrobe.refresh();
    feats.refresh();
    mail.refresh();
    collector.refresh();
    stash.refresh();
    crateWin.refresh();
    gacha.refresh();
    slot.refreshLang();
    bj.refreshLang();
    farm.refresh();
    map.refresh();
    nickPop.refresh();
    say.refresh();
    boatBar = "";
  };
  texts();
  const offLang = onLangChange(texts);

  /** 서버가 확인한 포획: 물고기는 찌에서 끌어 올리고, 곤충·주운 것은 잠깐 뒤에 손에 든다 */
  /** 잡음·주움 (picked: 바닥에서 주운 것: 찌에서 끌려오지 않고 바로 손에 든다) */
  function caughtBy(who: number, c: Catch, rec: DexRec, picked = false, up = false) {
    const from = picked ? null : who === me ? myReelFrom : (players[who]?.bob ?? null);
    if (who === me) {
      if (isFish(c) && from) sound.play("reel");
      myReelFrom = null;
    }
    if (who !== me) {
      const pos = players[who];
      if (pos && !pos.cabin && pos.tent === undefined) {
        sound.nearby(picked ? "pick" : c.bug ? "net" : "reel", crowd.pos(who) ?? pos);
      }
    }
    landing.add(who, c, rec, from, up);
  }

  /** 손에 들 때: 꽃잎, 들어 올림, 알림 하나 (랭크 업 › 변종 › 등급업 › 내 도감에 처음·최고. 도감·기록은 서버가 적는다) */
  function holdUp(who: number, c: Catch, rec: DexRec, up: boolean) {
    const p = posOf(who);
    // 감정 전 유물은 등급 색을 안 섞는다
    fx.burst(p.x, p.y - 30, c.dig && isDirty(c) ? PETALS : [...PETALS, itemColor(c)], 14);
    if (who === me) {
      // 파낸 것은 탐지기 소리 (detector.ts)
      if (!c.dig) sound.play("catch");
      // 알림 칸은 하나라 가장 드문 랭크 업이 먼저, 다음 업적 달성
      if (!meCard.noticeRankUp() && !feats.noticeDone()) {
        if (c.dig) digNotice(v.discoveries, c, t()[DIG_TITLE[DIGS[c.sp].kind]]);
        else if (c.v || c.shine) variantNotice(v.discoveries, c);
        else if (up) tierUpNotice(v.discoveries, c);
        else if (rec) catchNotice(v.discoveries, c, rec === "new" ? "isNew" : "isBest");
      }
      myHeld = holdItem(c, CATCH_TIME);
    } else if (players[who]) {
      if (!players[who].cabin && players[who].tent === undefined) sound.nearby("catch", p);
      crowd.hold(who, holdItem(c, CATCH_TIME), players[who]);
    }
  }

  /** 로딩창 다시 띄우기 (남의 배 선실: 주인의 방 넓이·가구가 올 때까지, 작은 방이 보였다가 커지지 않게) */
  function showLoading(key: "loading" | "loadingCabin") {
    clearTimeout(loadingTimer);
    const p = v.loading.querySelector<HTMLElement>("p")!;
    p.dataset.t = key;
    p.textContent = t()[key];
    loadingAt = performance.now();
    v.loading.hidden = false;
    v.loading.classList.remove("done");
  }

  /** 로딩창 걷기: 첫 입장은 내 저장(모습·자리)이 처음 오면 (다시 연결될 때는 안 띄운다), 선실은 주인의 방이 오면 */
  function hideLoading(min = LOADING_MIN) {
    if (v.loading.hidden || v.loading.classList.contains("done")) return;
    clearTimeout(loadingTimer);
    const wait = Math.max(0, min - (performance.now() - loadingAt));
    loadingTimer = window.setTimeout(() => {
      v.loading.classList.add("done");
      loadingTimer = window.setTimeout(() => (v.loading.hidden = true), LOADING_FADE);
    }, wait);
  }

  function onWorld(m: WorldOut) {
    if (m.k === "hello") {
      watering.clear();
      indoors = leavingTent = false;
      life.sync(m, fisher.bob());
      crates.sync(m.caught, m.crates);
      snow.sync(m.caught, m.snow);
      pets.clear();
      landing.clear();
      boats.clear();
      boats.set(m.boats);
      decos.set(m.decos);
      boatAsk = false;
      myReelFrom = null;
      players.fill(null);
      for (const o of m.players) players[o.s] = o.p;
      lastSent = "";
      // 서버가 정한 내 자리 (다시 들어오면 있던 곳). 서버가 잠들었다 깨서 다시 들어온 거면(곁이면) 카메라는 그대로
      // (새로 만들면 찌 쪽으로 가 있던 화면이 내 자리로 튀었다가 돌아온다)
      const far = Math.hypot(m.p.x - myPos.x, m.p.y - myPos.y) > 200;
      myPos.x = m.p.x;
      myPos.y = m.p.y;
      if (!ready || far) camera = createCamera(myPos);
      if (!ready) hideLoading();
      else bj.rejoined();
      pendingSale = false;
      pendingCrop = null;
      ready = true;
      setSave(m.save);
      meCard.sync();
      feats.sync();
      myColor = m.color;
      tellColors();
      // 서버가 잠들었다 깨면 선실에 있던 것과 선실 안 자리를 잊는다: 아직 선실 배에 타 있으면 다시 들어간다고 알리고 내 자리도 다시 보낸다
      if (inCabin && rideShip() >= 0) {
        cabinRoom.clearOthers();
        cabinSent = "";
        toWorld({ k: "cabin-in" });
      } else setCabin(false);
      const old = m.fresh ? takeOldSave() : null;
      if (old) {
        importing = true;
        toWorld({ k: "import", save: old });
      }
      // 침몰에서 벌어 온 돈
      if (wreckOwed()) toWorld({ k: "wreck", coins: wreckOwed() });
      const oldDex = takeOldDex();
      dexMoving = !!oldDex && m.save.dex.moved < DEX_MOVES;
      if (dexMoving) toWorld({ k: "dex-import", dex: oldDex });
      else if (oldDex) dropOldDex();
    } else if (m.k === "rejoin") {
      // 배 목록은 그대로 둔다: 이어 오는 hello 가 통째로 바꾼다 (그 사이에 비우면 탄 배가 없는 것으로 보여 선실에서 내보낸다)
      toWorld({ k: "join" });
    } else if (m.k === "cabin-view") {
      guestFurn = m.furn;
      guestRooms = m.rooms;
      if (guestFresh && inCabin) cabinRoom.toDoor();
      if (guestFresh) hideLoading(LOADING_CABIN);
      guestFresh = false;
    } else if (m.k === "cabin-at") {
      cabinRoom.other(m.s, m.p);
    } else if (m.k === "boats") {
      const was = !!boats.mine();
      const spot = boats.landing();
      boats.set(m.boats, m.no);
      boatAsk = false;
      boatShop.refresh();
      // 내렸으면 서버가 정한 땅 (곧 pos 로 온다) 쪽으로 먼저
      if (was && !boats.mine() && spot) Object.assign(myPos, spot);
    } else if (m.k === "sail") boats.sail(m.id, m.x, m.y, m.f);
    else if (m.k === "decos") {
      decos.set(m.decos);
    } else if (m.k === "garden") {
      const before = decos.all().find(d => d.id === m.deco.id);
      decos.update(m.deco);
      if (m.water) {
        const { who, slot } = m.water;
        const p = who === me ? myPos : players[who] ?? plotCenter(m.deco, slot);
        watering.set(who, { started: time, left: plotCenter(m.deco, slot).x < p.x });
        if (who === me) { sound.play("water"); input.release(); }
        else sound.nearby("water", p);
      } else if (before) {
        for (let i = 0; i < GARDEN_SLOTS; i++) {
          const planted = !!m.deco.plants?.[i];
          if (planted === !!before.plants?.[i]) continue;
          const action = planted ? "plant" : "harvest";
          if (pendingCrop?.confirmed && pendingCrop.action === action && pendingCrop.id === m.deco.id && pendingCrop.slot === i) {
            sound.play(action);
            pendingCrop = null;
          } else sound.nearby(action, plotCenter(m.deco, i));
        }
      }
    } else if (m.k === "tent") {
      indoors = m.id !== null;
      leavingTent = false;
      lastSent = "";
      if (indoors) {
        fisher.reset();
        input.release();
      }
    }
    else if (m.k === "me") {
      players[m.s] = m.p;
      tellColors();
    } else if (m.k === "out") {
      watering.delete(m.s);
      snow.out(m.s);
      players[m.s] = null;
      cabinRoom.other(m.s, null);
      tellColors();
    }
    else if (m.k === "pos") {
      myPos.x = m.p.x;
      myPos.y = m.p.y;
    } else if (m.k === "dropped") pets.dropped(m);
    else if (m.k === "kept") dropBack.add(m);
    else if (m.k === "snow" || m.k === "snow-ball" || m.k === "snow-gone") snow.onWorld(m);
    else if (m.k === "spot") spot.got(m.t);
    else if (m.k === "mails") mail.set(m.mails);
    else if (m.k === "box") boxOpener.got(m.coins);
    else if (m.k === "wreck") {
      addWreckOwed(-m.coins);
      earned = m.coins;
    }
    else if (m.k === "save") {
      if (!importing) {
        // 빙고 슬롯은 건 돈·받은 돈을 기계 소리로 알린다
        if (m.save.coins < save.coins && slot.shownCoins() === null && bj.shownCoins() === null) sound.play("buy");
        if (pendingSale && m.save.coins > save.coins) {
          sound.play("sell");
          pendingSale = false;
        }
        // 심기·수확은 개인 저장이 해당 밭 변경보다 먼저 도착한다.
        if (pendingCrop) {
          pendingCrop.confirmed = pendingCrop.action === "plant"
            ? save.seeds.some((n, i) => n > (m.save.seeds[i] ?? 0))
            : m.save.produce.some((n, i) => n > (save.produce[i] ?? 0));
        }
      }
      if (importing) {
        importing = false;
        dropOldSave();
      }
      if (dexMoving && m.save.dex.moved > 0) {
        dexMoving = false;
        dropOldDex();
      }
      setSave(m.save);
      tellColors();
    } else if (m.k === "loot-result" && m.id === CHRISTMAS.id) {
      if (m.reward === null) {
        const icon = document.createElement("canvas");
        icon.width = icon.height = 36;
        const c = icon.getContext("2d")!;
        c.translate(18, 20);
        c.scale(.65, .65);
        drawParcel(c, 0);
        discoveryNotice(v.discoveries, icon, t().giftTitle, t().giftDone);
      } else {
        const name = HATS[m.reward][getLang()];
        const particle = (name.charCodeAt(name.length - 1) - 44032) % 28 ? "을" : "를";
        const message = getLang() === "ja" ? name + "を手に入れた" : name + particle + " 얻었다";
        const icon = kidCanvas(myColor, { ...save, hat: m.reward }, 36, .5, 18);
        discoveryNotice(v.discoveries, icon, t().giftTitle, message);
      }
    } else if (m.k === "quest-paid") {
      collector.paid(m.amount);
    } else if (m.k === "caught") {
      life.caught(m.key);
      if (m.rest) life.caught(m.rest);
      caughtBy(m.who, { sp: m.sp, size: m.size, v: m.v, shine: m.shine }, m.rec, false, !!m.up);
    } else if (m.k === "bugged") {
      life.caught(m.key);
      if (m.who !== me) {
        // 잡은 사람이 그 곤충 쪽으로 휘두른 모습
        const b = bugByKey(life.seedOf(), m.key, life.clock());
        const p = posOf(m.who);
        if (b) {
          const d = Math.hypot(b.x - p.x, b.y - p.y) || 1;
          crowd.swing(m.who, { x: (b.x - p.x) / d, y: (b.y - p.y) / d });
        }
      }
      caughtBy(m.who, { sp: m.sp, size: m.size, bug: true }, m.rec);
    } else if (m.k === "found") {
      // 떨어진 것 또는 방금 버린 것 (at: 버린 자리, 바닥 물고기면 치운다)
      const at = m.at ? dropSpot(m.at.x, m.at.y) : findByKey(life.seedOf(), m.key, life.clock());
      // 다른 사람: 그 사람이 주운 쪽으로 앉아서 줍는 모습
      if (m.who !== me) {
        const p = posOf(m.who);
        crowd.pick(m.who, { x: at ? Math.sign(at.x - p.x) || 1 : 1, y: 0 });
      }
      if (m.at) pets.undropped({ who: m.who, ...m.at });
      else life.caught(m.key);
      caughtBy(m.who, { sp: m.sp, size: m.size, v: m.v, shine: m.shine, bug: m.bug, find: m.find }, m.rec, true);
    } else if (m.k === "gacha") gacha.got(m.theme, m.prize);
    else if (m.k === "slot") slot.got(m.stops);
    else if (m.k === "seat") {
      // 슬롯 기계에 앉은 사람: 남이면 구경 (이름은 창 아래 줄에)
      seats.slot = [m.s];
      slot.seat(m.s >= 0 && m.s !== me ? players[m.s]?.nick ?? "" : null);
    } else if (m.k === "slot-see") slot.see(m.stops);
    else if (m.k === "bjt") {
      // 블랙잭 탁자: 두 자리에 앉은 사람과 판 모습 (다 남이면 구경)
      seats.bj = m.s;
      bj.table(m);
    }
    else if (m.k === "crate") {
      crates.set(m);
      if (m.who === me) crateWin.open(m);
      else crateWin.update(m);
    } else if (m.k === "dug") {
      // 금속탐지기로 판 자리: 나는 예고 뒤에 꺼내 들고 (detector.ts), 남은 구멍 · 잠깐 뒤에 들어 보인다
      if (m.who === me) return detector.dug(m.sp);
      detector.holeAt({ x: m.x, y: m.y });
      if (m.sp !== null && players[m.who]) landing.add(m.who, { sp: m.sp, size: 0, dig: true }, null, null);
    } else if (m.k === "no") {
      if (m.key === "nick") return nickPop.refused(m.why);
      if (m.key === "dig") {
        detector.refused(m.why === "full");
        return digShop.rejected();
      }
      if (m.key === "appraise") return digShop.rejected();
      if (m.key === "gacha") return gacha.rejected();
      if (m.key === "box") return boxOpener.close();
      if (m.key === "slot") return slot.rejected();
      if (m.key === "bj") return bj.rejected();
      if (m.key === "feat") return feats.refresh();
      if (m.key === "mail") return mail.rejected(m.why === "full");
      if (m.key === "wreck") return;
      if (m.key === "sell") pendingSale = false;
      if (m.key === "garden") pendingCrop = null;
      if (m.key === "loot") {
        if (m.why === "far") overMe(t().tooFar, "#bfe6ff");
        return;
      }
      if (m.key === "quest") return collector.rejected(m.why === "far");
      if (m.key === "dex") {
        dexMoving = false;
        return dropOldDex();
      }
      if (m.key === "pet-leave") return petShop.refresh();
      if (m.key === "boat-use") return boatShop.refresh();
      if (m.key === "ship") return shipDress.refresh();
      if (m.key === "cabin") return tank.refresh();
      if (m.key === "cabin-in") return setCabin(false);
      if (m.key === "furn") {
        boatShop.refresh();
        overMe(m.why === "full" ? t().act_full : t().farmRejected, "#ffd1e3");
        return;
      }
      if (m.key === "sell") {
        shop.refresh();
        boatShop.refresh();
        digShop.rejected();
        if (!farm.reject(m.key)) overMe(t().farmRejected, "#ffd1e3");
        return;
      }
      if (m.key === "crate") {
        crateWin.refresh();
        if (m.why === "full") overMe(t().act_full, "#ffd1e3");
        else if (m.why === "far") overMe(t().tooFar, "#bfe6ff");
        return;
      }
      if (m.key === "stash") {
        stash.rejected();
        if (m.why === "full") overMe(t().act_full, "#ffd1e3");
        return;
      }
      if (m.key === "garden" || m.key === "supply" || m.key === "tent") {
        if (m.why !== "fast" && !farm.reject(m.key)) overMe(m.why === "full" ? t().act_full : t().farmRejected, "#ffd1e3");
        return;
      }
      if (m.key === "deco") {
        if (m.why !== "fast") overMe(m.why === "full" ? t().act_full : t().placeNo, "#ffd1e3");
        return;
      }
      // 배: 빌리기·타기·내리기가 안 됨
      if (boatAsk && !m.key) {
        boatAsk = false;
        const why = boatNo[m.why];
        if (why) overMe(t()[why], "#bfe6ff");
        return;
      }
      // 옷가게·상점에서 안 됨 (색을 누가 먼저 가져감 등): 창만 다시
      if (m.why === "bad" && !m.key) {
        costume.refresh();
        wardrobe.refresh();
        return;
      }
      // 버린 것 다시 줍기: 안 되면 바닥에 되돌린다 (글자는 가방 꽉일 때만)
      if (m.key?.startsWith("d:")) {
        dropBack.refused(m.key, m.why);
        if (m.why === "full") overMe(t().act_full, "#ffd1e3");
        return;
      }
      // 떨어진 것: 이미 없으면 내 화면에서도 치운다 (도망간 게 아니라 글자는 가방 꽉일 때만)
      if (m.key?.startsWith("p:")) {
        if (m.why === "gone") life.caught(m.key);
        if (m.why === "full") overMe(t().act_full, "#ffd1e3");
        return;
      }
      const b = m.key ? seen.bugs.find((x) => x.key === m.key) : null;
      if (b) life.flee(b, myPos, life.clock());
      overMe(m.why === "full" ? t().act_full : t().fled, "#ffd1e3");
    }
  }

  gc.onMessage((data, from) => {
    if (!data || typeof data !== "object") return;
    const m = data as NetMsg;
    if (m.k === "brag") {
      const p = players[from];
      const c = m.c;
      if (!p || !c || typeof c !== "object" || from === me) return;
      if (c.dig) {
        // 파낸 것: 번호 · 감정 상태만 (크기 없음)
        if (!Number.isInteger(c.sp) || !DIGS[c.sp] || c.size !== 0 || c.v !== undefined || c.shine !== undefined) return;
        if (c.cond !== undefined && (!isRelic(c) || !Number.isInteger(c.cond) || c.cond < 0 || c.cond >= CONDITIONS.length)) return;
      } else {
        const species = c.find ? FINDS : c.bug ? BUGS : SPECIES;
        if (!Number.isInteger(c.sp) || !species[c.sp] || !Number.isFinite(c.size) || c.size <= 0 || c.size > species[c.sp].max) return;
        if (c.v !== undefined && (!isFish(c) || !Number.isInteger(c.v) || c.v < 1 || c.v >= VARIANT_COUNT)) return;
        if (c.shine !== undefined && (!isFish(c) || c.shine !== true)) return;
        if (c.cond !== undefined) return;
      }
      crowd.hold(from, holdItem(c, BRAG_TIME), p);
      const color = PLAYER_COLORS[colorOf(from) % PLAYER_COLORS.length][0];
      bragNotice(v.brags, c, color, () => gc.send({ k: "cheer" } satisfies NetMsg, from));
      return;
    }
    if (m.k === "cheer") {
      fx.burst(myPos.x, myPos.y - 20, ["#ff6b8a", "#ffd1e3", "#ffffff"], 22);
      bubble(from, `♥ ${t().nice}!`);
      return;
    }
    if (m.k === "emote") crowd.emote(from, m.e);
    if (m.k === "pat" && Number.isInteger(m.s)) pets.pat(m.s, crowd.pos(from));
    if (m.k === "bonk") bonks.hear(from, m.s);
    if (m.k === "snow") snow.hear(from, m);
    if (m.k === "cocoa" && from !== me) cocoa.hear(from);
    if (m.k === "order" && (m.o === 0 || m.o === 1 || m.o === 2)) {
      const tx = t();
      bubble(from, m.o === 0 ? tx.petSayCall : m.o === 1 ? tx.petSayWait : tx.petSayFree);
      pets.order(from, m.o, m.r === 1 || m.r === 2 ? m.r : 0, crowd.pos(from));
    }
    if (m.k === "typing" && from !== me) typing.hear(from, m.on === true);
    if (m.k === "say") {
      const p = cleanSay(m);
      if (p) bubble(from, sayText(p));
      typing.hear(from, false);
    }
  });
  // 새 버전으로 바꾸려고 새로 불러와도 되는 때 (app/src/update.ts): 서 있고, 창·낚시·탐지기처럼 하던 일이 없다
  gc.calm(() => ready && !walking && !boats.mine()?.moving && !indoors && !inCabin && !editing && !panels.current() && !nickPop.isOpen() && !say.isOpen() && v.emotePop.hidden
    && !fisher.busy() && !landing.has(me) && !myHeld && !detector.on() && !watering.has(me) && !crowd.picking(me) && !cocoa.busy(me) && snow.button(myPos, true) !== "throw");
  gc.world.onMessage((data) => onWorld(data as WorldOut));
  toWorld({ k: "join", ...spot.take() });

  const stopLoop = startLoop((dt) => {
    time += dt;
    bragWait = Math.max(0, bragWait - dt);
    netWait = Math.max(0, netWait - dt);
    patWait = Math.max(0, patWait - dt);
    orderWait = Math.max(0, orderWait - dt);
    pickWait = Math.max(0, pickWait - dt);
    thanksT = Math.max(0, thanksT - dt);

    // 걷기 (창이 열려 있으면 멈춤)
    const open = !!panels.current() || indoors || nickPop.isOpen();
    if (open) {
      input.release();
      emotes.close();
      say.close();
    }
    for (const [seat, action] of watering) {
      if (time - action.started >= WATER_ANIM_TIME) watering.delete(seat);
    }
    const wateringNow = watering.has(me);
    if (inCabin && rideShip() < 0) setCabin(false);
    if (inCabin && !open) cabinRoom.update(dt, input.readDir());
    // 금속탐지기: 배 · 텐트 · 선실에서는 내려놓는다, 파는 동안은 서 있는다
    if (detector.on() && (boats.mine() || indoors || inCabin || save.detector !== 1)) detector.set(false);
    const dir = open || wateringNow || inCabin || detector.busy() ? { x: 0, y: 0 } : input.readDir();
    const moving = Math.hypot(dir.x, dir.y) > 0.2;
    walking = moving;
    detector.update(dt, myPos, dir, ready && !open);
    if (moving) {
      const d = Math.hypot(dir.x, dir.y);
      lastDir = { x: dir.x / d, y: dir.y / d };
    }
    // 배에 타면 걷지 않는다: 키를 잡았으면 배를 몰고, 배가 움직이면 (탄 사람 모두) 낚시는 그만
    const boat = boats.mine();
    // 구명보트: 늘 키를 잡은 채 (서 있으면 다른 배처럼 낚시)
    const raft = !!boat && isLifeboat(boat);
    const sail = boats.update(dt, boat && moving ? dir : { x: 0, y: 0 });
    if (boat?.moving && fisher.busy()) fisher.reset();
    if (sail) toWorld(sail);
    if (boat && waitLeft(boat, life.now()) <= 0 && lateSent !== boat.id) {
      lateSent = boat.id;
      toWorld({ k: "lifeboat" });
    }
    // 키를 안 잡았으면 갑판 위를 걷는다
    if (boat && boat.helm !== me && fisher.canWalk(moving)) boats.walk(dir, WALK_SPEED, dt);
    const deck = boats.stand(myPos);
    if (deck) Object.assign(myPos, deck);
    else if (fisher.canWalk(moving) && !crowd.picking(me)) walk(myPos, dir, WALK_SPEED * snow.drag(), dt, decos.blocker(myPos));
    fisher.update(dt);
    // 모닥불 의자: 걷거나 다른 일을 시작하면 일어난다
    sitting.update(myPos, ready && !boat && !moving && !indoors && !inCabin && !editing && !wateringNow && !detector.on() && !fisher.busy() && !crowd.picking(me));
    // 찌가 물에 있는 동안은 화면이 꺼지지 않게
    wake.set(!!fisher.bob());
    snow.push(dt, myPos, moving && handsFree() ? dir : null, life.seedOf(), life.clock());
    showBoatBar();

    // 마을: 같이 보는 물고기·곤충 + 내 화면에서만 생기는 일 (내 찌를 문 물고기)
    const clock = life.clock();
    const bob = fisher.bob();
    const f = life.frame(clock, dt, me, players, myPos, bob, fisher.waiting(), save.bait > 0, mySkill);
    seen = f;
    if (f.bite) fisher.bite(f.bite);

    // 행동 버튼: 가게·옷가게 앞, 발밑에 떨어진 게 있으면 줍기, 곤충이 곁에 있으면 잡기, 물가면 던지기 (보는 쪽 물)
    // 배 위에서는 배가 섰을 때 낚시만
    const ashore = !boat;
    // 금속탐지기를 들었으면 메인 버튼은 파기만 (가게 · 낚시 · 줍기 · 밭은 안 된다)
    const digging = detector.on();
    const supplyNear = ashore && !editing && !digging && nearSupply(myPos);
    const canTend = ashore && ready && !editing && !digging && !open && !wateringNow && !fisher.busy();
    plot = canTend ? gardenTarget(decos.all(), myPos, lastDir) : null;
    structure = canTend ? decos.all().find((d) => d.kind === TENT_DECO && nearStructure(d, myPos)) : undefined;
    const plant = plot?.bed.plants?.[plot.slot];
    const plotAction = !plot ? null : !plant ? (seedInHand !== null ? "plant" : null)
      : !plant.watered ? "water" : cropStage(plant, life.now()) === 3 ? "harvest" : null;
    const shopNear = ashore && nearShop(myPos);
    const hauntNear = ashore && !!gc.town && nearHaunt(myPos);
    const costumeNear = ashore && nearCostume(myPos);
    const boatShopNear = ashore && nearBoatShop(myPos);
    const petShopNear = ashore && nearPetShop(myPos);
    const collectorNear = ashore && nearCollector(myPos);
    const stashNear = ashore && nearStash(myPos);
    const gachaNear = ashore && gachaAt(myPos) >= 0;
    const slotNear = ashore && nearSlot(myPos);
    const bjNear = ashore && nearBlackjack(myPos);
    const digShopNear = ashore && nearDigShop(myPos);
    const free = ready && !editing && !digging && !indoors && !inCabin && !structure && !plotAction && !supplyNear && !fisher.busy() && !shopNear && !hauntNear && !costumeNear && !boatShopNear && !digShopNear && !petShopNear && !collectorNear && !stashNear && !gachaNear && !slotNear && !bjNear && (ashore || !boat.moving);
    aim = free ? castTarget(myPos, lastDir, reach()) : null;
    mate = free && ashore ? mateNear() : -1;
    const spot = shopNear ? "shop" : hauntNear ? "haunt" : costumeNear ? "costume" : boatShopNear ? "boatshop" : digShopNear ? "digshop" : petShopNear ? "petshop" : collectorNear ? "collector" : stashNear ? "stash" : gachaNear ? "gacha" : slotNear ? (seatedOther("slot") ? "slotSee" : "slot") : bjNear ? (seatedOther("bj") ? "bjSee" : "bj") : null;
    const findHere = free && (!!life.findNear(f.finds, myPos) || (ashore && !!dropBack.near(myPos)));
    // 먼바다 나무 상자: 배를 세우고 뱃전 곁이면 열기. 열어 둔 상자에서 멀어지거나 가라앉으면 창을 닫는다
    seaCrates = crates.list(life.seedOf(), clock);
    const hull = boat ? (q: Vec) => hullDist(boat.kind, boat, q) : null;
    crateHere = free && hull && !boat?.moving ? crates.near(seaCrates, hull) : null;
    const crateOpen = crateWin.key();
    if (crateOpen) {
      const c = seaCrates.find((x) => x.key === crateOpen);
      if (!c || !hull || hull(c) > CRATE_REACH + 20) panels.close();
    }
    crateWin.tick(dt);
    gacha.frame(performance.now());
    boxOpener.frame(performance.now());
    slot.frame(performance.now());
    bj.frame(performance.now());
    wardrobe.frame(time);
    patSeat = free && ashore ? pets.near(myPos) : -1;
    kind = netWait > 0 || pickWait > 0 || !ready || boat?.moving ? "busy" : fisher.act(aim, spot, findHere, free && !!life.bugNear(f.bugs, myPos));
    if (kind !== "busy" && !indoors && !fisher.busy()) {
      if (supplyNear) kind = "supply";
      else if (structure) kind = "tent";
      else if (plotAction) kind = plotAction;
      else if (free && ashore && giftVisible() && nearLoot(CHRISTMAS, myPos)) kind = "loot";
    }
    // 꾸미기: 놓기 모드면 놓기 (다 썼거나 배에 탔으면 끝), 아니면 던질 데가 없을 때 곁의 장식 치우기
    const placing = decos.placing();
    if (placing !== null && (boat || !((save.decos[placing] ?? 0) > 0))) decos.stop();
    ghost = editing && ashore && kind !== "busy" ? decos.ghost(myPos, lastDir) : null;
    liftId = -1;
    if (ghost) kind = ghost.ok ? "place" : "placeNo";
    else if (editing && ashore && kind !== "busy") {
      const target = decos.near(myPos, lastDir);
      if (!target?.plants?.some(Boolean)) liftId = target?.id ?? -1;
    }
    if (editing && ashore && !ghost && liftId < 0) kind = "edit";
    if (liftId >= 0) kind = "lift";
    if (wateringNow) kind = "watering";
    if (indoors) kind = "tentExit";
    if (inCabin) {
      const target = cabinRoom.target();
      kind = !target ? "none" : target.kind === "door" ? "tentExit" : target.kind === "stairs" ? (cabinRoom.floor() ? "stairsDown" : "stairsUp") : target.kind;
    }
    if (digging) kind = ready ? detector.actKind() : "busy";
    v.placeBar.hidden = decos.placing() === null;
    hud.setAct(kind);
    showModeBtn();

    // 내 캐릭터: 바뀌었을 때만, 초당 SEND_HZ 번까지
    // 배에 타 있으면 갑판 자리를 보낸다 (배가 움직여도 다시 보내지 않게 마을 자리는 서버가 아는 배 자리로)
    const on = boats.myOn();
    // 지시를 받은 펫을 바꾸거나 맡겼으면 지시는 없던 일로
    if (myPo && save.pet !== poKind) myPo = null;
    const mine: Player = { ...(boats.sentPos() ?? roundWalkable(myPos)), on: on && { x: Math.round(on.x), y: Math.round(on.y) }, bob, hat: save.hat, hair: save.hair, eye: save.eye, blush: save.blush, shape: save.shape, outfit: save.outfit, color: myColor, fk: life.target(), pet: null, po: myPo ?? undefined, dg: detector.dg(), sit: sitting.seat(), rs: save.rodSkin < 0 ? undefined : save.rodSkin, fx: save.fx < 0 ? undefined : save.fx };
    sendIn -= dt;
    if (ready && !indoors && !inCabin && sendIn <= 0) {
      const key = JSON.stringify(mine);
      if (key !== lastSent || time >= resendAt) {
        sendIn = 1 / SEND_HZ;
        resendAt = key !== lastSent ? time + RESEND_AFTER : Infinity;
        lastSent = key;
        toWorld({ k: "me", p: mine });
      }
    }

    // 선실 안 내 자리: 걸을 때만, 초당 SEND_HZ 번까지 (같은 선실 사람에게 보인다)
    cabinSendIn -= dt;
    if (ready && inCabin) {
      const at = cabinRoom.pos();
      const key = `${Math.round(at.x)},${Math.round(at.y)}`;
      if (key !== cabinSent && cabinSendIn <= 0) {
        cabinSendIn = 1 / SEND_HZ;
        cabinSent = key;
        toWorld({ k: "cabin-at", p: { x: Math.round(at.x), y: Math.round(at.y) } });
      }
    }

    for (const l of landing.update(dt)) holdUp(l.who, l.c, l.rec, l.up);
    if (myHeld && (myHeld.left -= dt) <= 0) myHeld = null;
    // 그리는 건 실제 위치 (보낸 값은 반올림이라 그대로 그리면 눈이 떨린다).
    // 선실 안이면 섬 대신 같은 선실 사람만 선실 자리로 (따라가기·걸음·든 것·감정은 섬과 같다)
    const chars = inCabin
      ? crowd.update(cabinRoom.view(players), me, { ...mine, ...cabinRoom.pos(), on: null, bob: null }, null, myHeld, () => null, dt)
      : crowd.update(players, me, { ...mine, x: myPos.x, y: myPos.y }, fisher.shownBob(), myHeld, (s) => boats.rider(s, s === me ? boats.myOn() : (players[s]?.on ?? null)), dt, detector.tool());
    const visibleChars = inCabin ? chars : chars.filter(c => c.seat === me ? !indoors : players[c.seat]?.tent === undefined && !players[c.seat]?.cabin);
    bonks.update(dt, visibleChars);
    snow.update(dt, visibleChars);
    cocoa.update(dt, visibleChars, me);
    const names = nameTags.step(dt, me, visibleChars, (s) => players[s]?.nick ?? "", (s) => titleName(players[s]?.title ?? -1));
    const shownBoats = boats.all();
    if (ready) sound.update(dt, me, myPos, inCabin ? cabinRoom.pos() : null, indoors, boat,
      visibleChars, seat => seat === me ? on : crowd.get(seat)?.deck ?? null, shownBoats);
    // 펫: 내 펫은 내 저장에서, 다른 사람 펫은 서버가 넣어 준 것 (선실에는 안 따라온다: 섬에 그대로)
    const myPet = save.pets.find((p) => p.kind === save.pet) ?? null;
    dropBack.update(dt);
    if (!inCabin) {
      pets.update(dt, chars.map((c) => ({
        seat: c.seat, pos: c.pos, pet: c.seat === me ? myPet : (players[c.seat]?.pet ?? null),
        po: c.seat === me ? myPo : (players[c.seat]?.po ?? null), boat: shownBoats.find((b) => b.riders.includes(c.seat)) ?? null,
      })), life.now(), clock);
    }
    for (const b of bubbles) b.t -= dt;
    bubbles = bubbles.filter((b) => b.t > 0);
    const talk = typing.step(dt, visibleChars, bubbles, reducedMotion.matches);

    fx.update(dt);
    const focus = bob ? { x: (myPos.x * 2 + bob.x) / 3, y: (myPos.y * 2 + bob.y) / 3 } : { x: myPos.x, y: myPos.y - hauntLift(myPos) - rise(me, myPos) };
    const cam = camera(v.canvas, focus, dt);
    lastView = cam;
    const day = dayTime(clock);
    // 던지기 버튼을 누르는 중: 낚싯대를 들고, 꾹 누르면 게이지와 떨어질 곳
    const far = fisher.aiming(reach());
    const castHold = kind === "cast" && fisher.holding() ? { gauge: fisher.gauge(), mark: far === null ? null : castTarget(myPos, lastDir, far) } : null;
    if (inCabin) cabinRoom.draw(ctx, v.canvas, time, chars, { t: time, font: fx.font, reducedMotion: reducedMotion.matches, me, pick: null, seedInHand: null, watering: NO_WATERING, dip: 0, cast: null }, talk, names);
    else draw(ctx, {
      time: day,
      snowTracks,
      reducedMotion: reducedMotion.matches,
      fish: f.fish,
      reeling: landing.reeling((s) => {
        const p = s === me ? myPos : crowd.pos(s);
        return p && { x: p.x + 11, y: p.y - 8 - rise(s, p) };
      }, time),
      bugs: f.bugs,
      finds: f.finds,
      flocks: flocksAt(life.seedOf(), clock),
      crates: seaCrates,
      kept: inCabin ? [] : dropBack.all(),
      cam,
      snow: snow.items,
      chars: visibleChars,
      now: life.now(),
      color: myColor,
      seedInHand: editing ? null : seedInHand,
      plotMark: plot && kind === plotAction ? { id: plot.bed.id, slot: plot.slot } : null,
      me,
      t: time,
      watering,
      fx,
      dip: fisher.dip(),
      alert: fisher.alert(),
      cast: castHold,
      bubbles: talk,
      greet: thanksT > 0 ? t().thanks : shopNear ? t().welcome : null,
      boats: shownBoats,
      boatman: boatShopNear ? t().boatman : null,
      collector: collectorNear && !panels.current() ? t().collectorHello : null,
      ring: fisher.ring(),
      pick: mate >= 0 ? mate : null,
      pets: pets.all(),
      foods: pets.foods(),
      patPick: patSeat,
      names,
      decos: decos.all(),
      ghost,
      lift: liftId,
      dig: { ground: detector.drawGround, top: detector.drawTop },
      slot: slot.look(),
      bj: bj.look(),
    });
    hud.update(day, save, shownCoins());
    if (earned && v.loading.hidden) {
      sound.play("sell");
      overMe(`+${earned.toLocaleString()}`, "#ffe08a");
      earned = 0;
    }
    // 지도 (열려 있을 때만): 선실 안이면 따라가던 자리가 선실 좌표라, 남은 받은 자리 · 탄 배 자리로
    map.frame(() => ({
      me: { seat: me, pos: myPos, color: myColor, look: save },
      others: players.flatMap((p, s) => p && s !== me
        ? [{ seat: s, pos: (inCabin ? boats.rider(s, p.on)?.pos : crowd.pos(s)) ?? p, color: colorOf(s), look: p }] : []),
      boat: shownBoats.find((b) => b.owner === me && !b.riders.includes(me)) ?? null,
    }));
    collector.tick();
  });

  return () => {
    keepLook(myLook());
    sound.destroy();
    spot.stop();
    clearTimeout(loadingTimer);
    nickPop.stop();
    say.stop();
    fisher.reset();
    wake.destroy();
    toWorld({ k: "leave" });
    stopLoop();
    input.destroy();
    emotes.destroy();
    removeEventListener("pointerdown", closeSpeechOutside);
    removeEventListener("keydown", closeSpeechOnEscape);
    panels.destroy();
    map.destroy();
    offLang();
  };
}
