import { BLOB_R } from "@party/art/size";
import { onTownVolumeChange, townVolume } from "@party/ui";
import { campfire, scatterPops, shore } from "./ambience";
import { onDeck, onPier } from "./decks";
import { groundAt, inVillage, shoreDist } from "./island";
import { openSea, softSwing } from "./soundTextures";
import { speedOf } from "./boats";
import { groups, stepGain, synthCue, type Cue } from "./soundCues";
import { effect, splashPart } from "./soundEffects";
import type { Char } from "./chardraw";
import type { ShownBoat } from "./boatctl";
import { aloft } from "./floating";
import { CAST_TIME } from "./fishing";
import { WALK_SPEED, type Vec } from "./types";
import type { FishView } from "./view";
import { CAMPFIRE } from "./world";

const RATE = 24000;
const fishingParts = { cast: 0, splash: splashPart, tap: 2, tap2: 3, bite: 4, hook: 5, reel: 6, catch: 7 };
export type FishingSound = keyof typeof fishingParts;
type Step = "grass" | "sand" | "snow" | "deck";
/** 발밑 소리 (흙길 · 돌바닥은 풀밭 소리) */
const floorOf = (p: Vec): Step => {
  const g = groundAt({ x: p.x, y: p.y + BLOB_R });
  return g === "sand" || g === "snow" ? g : "grass";
};
type Action = FishingSound | "pick" | "net" | "water" | "plant" | "harvest" |
  "click" | "notice" | "buy" | "sell";
type Loop = "fire" | "waves" | "sea" | "boat";
const cues: readonly Cue[] = groups.flatMap(([, , items]) => Array.from<Cue>(items));

export function createTownSound(root: HTMLElement, view: FishView) {
  let context: AudioContext | undefined;
  let buses: Record<"ambience" | "effects" | "ui" | "others", GainNode>;
  const uiSounds = new Set<Action | Step>(["click", "notice", "buy", "sell"]);
  let volume = townVolume();
  const events = new AbortController();
  const buffers = new Map<string, AudioBuffer>();
  const loops = new Map<Loop, { source: AudioBufferSourceNode; gain: GainNode; level: number; retireAt: number }>();
  const targets = { fire: 0, waves: 0, sea: 0, boat: 0 };
  let loadingFire = false;
  let retryAfter = 0;

  function unlock() {
    if (!(volume.effects || volume.ui || volume.ambience) || document.hidden || !window.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      const bus = (level: number, output: AudioNode) => {
        const gain = context!.createGain();
        gain.gain.value = level;
        gain.connect(output);
        return gain;
      };
      const effects = bus(volume.effects, context.destination);
      buses = {
        effects, others: bus(Number(volume.others), effects),
        ambience: bus(volume.ambience, context.destination), ui: bus(volume.ui, context.destination),
      };
    }
    if (context.state !== "running") void context.resume().catch(() => {});
  }
  for (const event of ["pointerdown", "pointerup", "keydown", "click"]) {
    window.addEventListener(event, unlock, { capture: true, signal: events.signal });
  }
  const offVolume = onTownVolumeChange(() => {
    volume = townVolume();
    unlock();
    if (context) {
      for (const key of ["effects", "ambience", "ui", "others"] as const)
        buses[key].gain.setTargetAtTime(Number(volume[key]), context.currentTime, .015);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void context?.suspend().catch(() => {});
    else if (context) unlock();
  }, { signal: events.signal });

  function buffer(key: string, make: () => Float32Array) {
    let audio = buffers.get(key);
    if (!audio) {
      const data = make();
      audio = context!.createBuffer(key === "waves" || key === "sea" ? 2 : 1, data.length, RATE);
      audio.getChannelData(0).set(data);
      if (audio.numberOfChannels === 2) audio.getChannelData(1).set(make());
      buffers.set(key, audio);
    }
    return audio;
  }
  let lastNotice = -Infinity;
  function play(key: Action | Step, fast = false, nearby?: Vec, strength = 1) {
    const channel = uiSounds.has(key) ? "ui" : "effects";
    if (!context || !volume[channel] || document.hidden) return;
    const level = nearby ? proximity(nearby) : 1;
    if (!level) return;
    if (key === "notice") {
      if (context.currentTime-lastNotice < .35) return;
      lastNotice = context.currentTime;
    }
    const ground = key === "grass" || key === "sand" || key === "deck" || key === "snow";
    const sample = ground && key !== "deck" ? Math.floor(Math.random()*4) : "";
    const swing = key === "cast" || key === "net";
    const sound = buffer(swing ? "swing" : (fast ? key + "-fast" : key) + sample, () => {
      if (swing) return softSwing(RATE);
      if (key === "pick") return effect(false, RATE);
      if (key in fishingParts) return effect(true, RATE, fishingParts[key as FishingSound]);
      const cue = cues.find(c => c[0] === key && (!ground || (c[4] === .23) === fast))!;
      return synthCue(cue, RATE);
    });
    const source = context.createBufferSource();
    source.buffer = sound;
    if (nearby || strength !== 1) {
      const gain = context.createGain();
      gain.gain.value = level * strength;
      source.connect(gain).connect(nearby ? buses.others : buses[channel]);
    } else source.connect(buses[channel]);
    source.start();
  }

  // 광장 근처에서 녹음을 불러온다. 늦게 도착한 응답은 다음 갱신에서 거리를 다시 확인한다.
  async function loadFire(ctx: AudioContext) {
    loadingFire = true;
    try {
      await Promise.all(Object.entries(campfire).map(async ([key, url]) => {
        const response = await fetch(url, { signal: events.signal });
        if (!response.ok) throw new Error(response.statusText);
        const decoded = await ctx.decodeAudioData(await response.arrayBuffer());
        if (context === ctx) buffers.set(key, decoded);
      }));
    } catch {
      retryAfter = performance.now() + 30000;
    } finally {
      loadingFire = false;
    }
  }
  function mix(key: Loop) {
    if (!context) return;
    const level = targets[key];
    let track = loops.get(key);
    if (!track && level > 0) {
      if (key === "fire" && !(buffers.has("fireB") && buffers.has("pops"))) return;
      const source = context.createBufferSource();
      source.buffer = key === "fire" ? buffers.get("fireB")! : buffer(key, () =>
        key === "waves" ? shore(RATE) : key === "sea" ? openSea(RATE) : synthCue(cues.find(c => c[0] === "boat")!, RATE));
      source.loop = true;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(gain).connect(buses.ambience);
      source.start(0, context.currentTime % source.buffer.duration);
      if (key === "fire") scatterPops(context, source, gain, buffers.get("pops")!);
      track = { source, gain, level: 0, retireAt: Infinity };
      loops.set(key, track);
    }
    if (!track) return;
    const now = context.currentTime;
    if (track.level !== level) {
      const rising = level > track.level;
      const fade = key === "fire" ? (rising ? .45 : .62)
        : key === "boat" ? (rising ? .32 : .74) : (rising ? .55 : .85);
      track.level = level;
      track.gain.gain.setTargetAtTime(level, now, fade);
      // 감쇠 중 다시 가까워지거나 출발하면 재생 중인 환경음을 그대로 이어 쓴다.
      track.retireAt = level ? Infinity : now + 7*fade;
    }
    if (now >= track.retireAt) {
      track.source.stop();
      loops.delete(key);
    }
  }

  const notices = new MutationObserver(records => {
    if (records.some(r => r.addedNodes.length)) play("notice");
  });
  for (const box of [view.discoveries, view.brags]) notices.observe(box, { childList: true });
  root.addEventListener("click", e => {
    const button = e.target instanceof Element && e.target.closest("button");
    if (button && button !== view.act && button !== view.bagBtn && !button.matches(".panel-close")) play("click");
  }, { capture: true, signal: events.signal });

  let listener: Vec | undefined;
  let inCabin = false;
  let nextMix = 0;
  let lastMix = 0;
  const boatPositions = new Map<number, Vec>();
  const walkers = new Map<number, { last: Vec; deck: boolean; cycle: number; bob: boolean; splash: number }>();

  // 첫 등장과 화면 전환은 이동이나 던지기로 처리하지 않는다.
  function proximity(pos: Vec) {
    if (!volume.others || !listener) return 0;
    const d = Math.hypot(listener.x-pos.x, listener.y-pos.y);
    return .3 * Math.max(0, Math.min(1, (360-d)/300)) ** 2;
  }
  function nearby(key: Action, pos: Vec | undefined) {
    if (pos && !inCabin) play(key, false, pos);
  }
  function walk(dt: number, c: Char, local: Vec | null, mine: boolean) {
    const pos = local ?? c.pos;
    const deck = !!local;
    // 같은 발이 착지할 때마다 재생한다.
    const cycle = Math.floor((c.step - Math.PI/2) / (2*Math.PI));
    const prev = walkers.get(c.seat);
    if (!prev || prev.deck !== deck) {
      walkers.set(c.seat, { last: {...pos}, deck, cycle, bob: !!c.bob, splash: 0 });
      return;
    }
    if (!mine && !inCabin) {
      if (c.bob && !prev.bob) {
        nearby("cast", c.pos);
        prev.splash = CAST_TIME;
      }
      if (!c.bob) prev.splash = 0;
      else if (prev.splash > 0 && (prev.splash -= dt) <= 0) nearby("splash", c.bob);
      prev.bob = !!c.bob;
    }
    const distance = Math.hypot(pos.x-prev.last.x, pos.y-prev.last.y);
    Object.assign(prev.last, pos);
    const landed = cycle > prev.cycle;
    prev.cycle = cycle;
    if (!landed || aloft(c) || dt <= 0 || distance <= 20*dt || distance > 40) return;
    const fast = distance > dt * 120;
    const floor = deck || onDeck(pos) ? "deck" : floorOf(pos);
    const pace = Math.max(0, Math.min(1, (distance/dt - 90)/(WALK_SPEED - 90)));
    play(floor, fast, mine ? undefined : c.pos, stepGain(floor === "deck", pace));
  }
  /** 짧은 합성음 (금속탐지기 삐 · 감정 등, digsound.ts): 효과음 크기를 따른다. delay 초 뒤에 len 초 */
  function tone(freq: number, delay: number, len: number, vol: number, type: OscillatorType = "triangle") {
    if (!context || !volume.effects || document.hidden) return;
    const at = context.currentTime + delay;
    const o = context.createOscillator();
    const g = context.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.005);
    g.gain.setValueAtTime(vol, at + len - 0.015);
    g.gain.linearRampToValueAtTime(0, at + len);
    o.connect(g).connect(buses.effects);
    o.start(at);
    o.stop(at + len + 0.02);
  }
  /** 치솟거나 내려오는 짧은 합성음 (뿅망치 뿅, bonk.ts). pos 가 있으면 남의 소리: 멀수록 작게, 다른 플레이어 효과음 설정을 따른다 */
  function sweep(from: number, to: number, delay: number, len: number, vol: number, type: OscillatorType, pos?: Vec) {
    if (!context || !volume.effects || document.hidden) return;
    const level = vol * (pos ? proximity(pos) : 1);
    if (!level) return;
    const at = context.currentTime + delay;
    const o = context.createOscillator();
    const g = context.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + 0.006);
    g.gain.setValueAtTime(level, at + len * 0.6);
    g.gain.linearRampToValueAtTime(0, at + len);
    o.connect(g).connect(pos ? buses.others : buses.effects);
    o.start(at);
    o.stop(at + len + 0.02);
  }
  /** 짧은 잡음 (len 초, 거르는 높이 cut, 크기 vol): 삽질 · 천으로 닦기 */
  function noise(len: number, cut: number, vol: number, type: BiquadFilterType = "lowpass") {
    if (!context || !volume.effects || document.hidden) return;
    const key = `noise${len}`;
    const sound = buffer(key, () => {
      const d = new Float32Array(Math.floor(RATE * len));
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
      return d;
    });
    const src = context.createBufferSource();
    const f = context.createBiquadFilter();
    const g = context.createGain();
    src.buffer = sound;
    f.type = type;
    f.frequency.value = cut;
    g.gain.value = vol;
    src.connect(f).connect(g).connect(buses.effects);
    src.start();
  }
  return {
    play, nearby, tone, sweep, noise,
    update(dt: number, me: number, world: Vec, cabinPos: Vec | null, tent: boolean, aboard: ShownBoat | null | undefined,
      chars: readonly Char[], deckOf: (seat: number) => Vec | null, boats: readonly ShownBoat[]) {
      if (!context || document.hidden || tent || inCabin !== !!cabinPos) walkers.clear();
      inCabin = !!cabinPos;
      listener = tent ? undefined : cabinPos ?? world;
      if (!context || document.hidden) return;
      for (const seat of walkers.keys()) {
        if (!chars.some(c => c.seat === seat)) walkers.delete(seat);
      }
      if (!tent) for (const c of chars) {
        if (c.seat !== me && !proximity(c.pos)) {
          walkers.delete(c.seat);
          continue;
        }
        walk(dt, c, inCabin ? c.pos : deckOf(c.seat), c.seat === me);
      }
      nextMix -= dt;
      if (nextMix > 0) return;
      nextMix = .12;
      const outside = volume.ambience > 0 && !inCabin && !tent;
      const fireDistance = Math.hypot(world.x-CAMPFIRE.x,world.y-CAMPFIRE.y);
      if (outside && fireDistance < 340 && !loadingFire && performance.now() >= retryAfter &&
          (!buffers.has("fireB") || !buffers.has("pops"))) void loadFire(context);
      const warmth = outside ? Math.max(0, Math.min(1, (180-fireDistance)/105)) : 0;
      targets.fire = warmth*warmth*(3-2*warmth);
      // 파도 · 먼 물결은 섬 바깥에서만 (항구 · 물길은 잔잔하다). 바다로 나간 잔교는 끝까지 파도가 닿게 한다.
      const atSea = !inVillage(world);
      const waveRange = atSea && !aboard && onPier(world) ? 720 : 265;
      const shoreMix = outside ? Math.max(0, 1-shoreDist(world)/waveRange) : 0;
      targets.waves = .48*shoreMix;
      targets.sea = outside && aboard && atSea ? .48*(1-shoreMix) : 0;
      // 동승자와 주변 배도 화면에 표시된 이동량으로 물살 세기를 구한다.
      const elapsed = context.currentTime - lastMix;
      lastMix = context.currentTime;
      targets.boat = 0;
      for (const id of boatPositions.keys()) {
        if (!boats.some(b => b.id === id)) boatPositions.delete(id);
      }
      for (const boat of boats) {
        const prev = boatPositions.get(boat.id);
        boatPositions.set(boat.id, { x: boat.x, y: boat.y });
        if (!outside || !prev || elapsed <= 0 || !boat.moving) continue;
        const speed = Math.hypot(boat.x-prev.x, boat.y-prev.y)/elapsed;
        const distanceGain = boat.id === aboard?.id ? 1 : proximity(boat);
        const wake = .55 * Math.min(1, speed/speedOf(boat)) * distanceGain;
        targets.boat = Math.max(targets.boat, wake);
      }
      mix("fire");
      mix("waves");
      mix("sea");
      mix("boat");
    },
    destroy() {
      events.abort();
      notices.disconnect();
      offVolume();
      void context?.close();
      context = undefined;
    },
  };
}
