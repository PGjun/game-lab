import { onTownVolumeChange, townVolume } from "@party/ui";
import type { Mat } from "./goods";

/** 배 소리: 모두 합성음. 멀면 작고, 다른 층 소리는 바닥에 막혀 먹먹하다. 무서운 것은 소리가 커질 때가 아니라 노래가 뚝 끊기고 조용해질 때다 */
type O = { to?: number; type?: OscillatorType; delay?: number; soft?: number };
/** wall: 사이에 낀 바닥 수 (0 이면 같은 층) */
type At = { vol: number; pan: number; wall?: number };
export function createSound() {
  let ac: AudioContext | null = null,
    out: GainNode,
    bed: GainNode,
    close = false,
    room: GainNode,
    grit: AudioBuffer,
    wet: BiquadFilterNode,
    seaG: GainNode,
    waterG: GainNode,
    droneG: GainNode,
    rainG: GainNode,
    beat = 0,
    song = 0,
    songAt = 0,
    breathAt = 0,
    dripAt = 0,
    groanAt = 6,
    eerieAt = 0,
    lastEerie = -1;
  const here: At = { vol: 1, pan: 0 },
    /** 설정의 효과음 크기 (처음 크기 55% 가 이 소리의 원래 크기) */
    level = () => Math.min(1.5, (0.85 * townVolume().effects) / 0.55),
    offVolume = onTownVolumeChange(() => {
      if (ac) out.gain.setTargetAtTime(level(), ac.currentTime, 0.02);
    });
  function chain(a: At): AudioNode {
    const p = ac!.createStereoPanner(),
      g = ac!.createGain();
    p.pan.value = Math.max(-0.8, Math.min(0.8, a.pan));
    g.gain.value = a.vol;
    if (a.wall) {
      const b = ac!.createBiquadFilter();
      b.type = "lowpass";
      b.Q.value = 0.4;
      b.frequency.value = Math.max(210, 5200 * 0.105 ** Math.min(1, a.wall) * 0.62 ** Math.max(0, a.wall - 1));
      g.connect(b);
      b.connect(p);
    } else g.connect(p);
    p.connect(close ? out : bed);
    if (a.vol < 0.75) p.connect(room);
    return g;
  }
  /** 붙잡힌 순간: 배 안의 모든 소리가 뚝 끊기고, 코앞의 작은 소리만 남는다. 크게 울리지 않는다 */
  function alone(sec: number, play: () => void): void {
    if (!ac) return;
    const t = ac.currentTime;
    bed.gain.cancelScheduledValues(t);
    bed.gain.setTargetAtTime(0, t, 0.02);
    bed.gain.setTargetAtTime(1, t + sec, 0.9);
    close = true;
    play();
    close = false;
  }
  function noise(
    len: number,
    f: number,
    vol: number,
    a: At = here,
    o: { to?: number; type?: BiquadFilterType; delay?: number; q?: number; soft?: number } = {},
  ): void {
    if (!ac || vol * a.vol < 0.004) return;
    const t = ac.currentTime + (o.delay ?? 0),
      s = ac.createBufferSource(),
      b = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = grit;
    b.type = o.type ?? "lowpass";
    b.frequency.setValueAtTime(f, t);
    if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + len);
    b.Q.value = o.q ?? 0.7;
    if (o.soft) {
      g.gain.setValueAtTime(0.0008, t);
      g.gain.exponentialRampToValueAtTime(vol, t + o.soft);
    } else g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(b);
    b.connect(g);
    g.connect(chain(a));
    s.start(t, Math.random());
    s.stop(t + len + 0.02);
  }
  function tone(f: number, len: number, vol: number, a: At = here, o: O = {}): void {
    if (!ac || vol * a.vol < 0.003) return;
    const t = ac.currentTime + (o.delay ?? 0),
      s = ac.createOscillator(),
      g = ac.createGain();
    s.type = o.type ?? "sine";
    s.frequency.setValueAtTime(f, t);
    if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + len);
    g.gain.setValueAtTime(0.0008, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (o.soft ?? 0.004));
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(g);
    g.connect(chain(a));
    s.start(t);
    s.stop(t + len + 0.02);
  }
  /** 이어지는 소리의 크기: 매 프레임 불러도 바뀔 때만 건다 (건 것이 쌓이면 폰에서 점점 무거워진다) */
  const aims = new Map<AudioParam, number>();
  function aim(p: AudioParam, v: number, k: number): void {
    const was = aims.get(p);
    if (was !== undefined && (v === was || (v !== 0 && Math.abs(v - was) < Math.max(0.002, was * 0.04)))) return;
    aims.set(p, v);
    p.setTargetAtTime(v, ac!.currentTime, k);
  }
  const thump = (a: At, vol: number): void => tone(105, 0.15, vol, a, { to: 58 });
  const loop = (f: number, type: BiquadFilterType, q: number): GainNode => {
    const s = ac!.createBufferSource(),
      b = ac!.createBiquadFilter(),
      g = ac!.createGain();
    s.buffer = grit;
    s.loop = true;
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    g.gain.value = 0;
    s.connect(b);
    b.connect(g);
    g.connect(bed);
    s.start();
    return g;
  };
  const PIANO = [98, 116.5, 131, 147, 175, 196, 233, 262, 294, 349, 392];
  // 직접 지은 단조 왈츠: 나팔 목으로 흥얼거린다
  const SONG: readonly (readonly [number, number])[] = [
    [220, 0.55],
    [262, 0.55],
    [330, 1.05],
    [311, 0.55],
    [330, 0.55],
    [262, 1.1],
    [247, 0.55],
    [262, 0.55],
    [294, 1.05],
    [262, 0.55],
    [247, 0.55],
    [220, 1.5],
    [0, 0.6],
    [220, 0.55],
    [262, 0.55],
    [349, 1.05],
    [330, 0.55],
    [294, 0.55],
    [262, 1.1],
    [208, 0.55],
    [247, 0.55],
    [220, 1.9],
    [0, 1.1],
  ];
  /** 나팔을 거친 목소리: 떨리고 코맹맹이다 */
  function voice(f: number, len: number, vol: number, a: At): void {
    if (!ac || vol * a.vol < 0.003) return;
    const t = ac.currentTime,
      o = ac.createOscillator(),
      o2 = ac.createOscillator(),
      lfo = ac.createOscillator(),
      dep = ac.createGain(),
      b = ac.createBiquadFilter(),
      g = ac.createGain();
    o.type = "sawtooth";
    o2.type = "triangle";
    o.frequency.value = f;
    o2.frequency.value = f * 0.503;
    lfo.frequency.value = 4.6;
    dep.gain.value = f * 0.014;
    lfo.connect(dep);
    dep.connect(o.frequency);
    dep.connect(o2.frequency);
    b.type = "bandpass";
    b.frequency.value = 760;
    b.Q.value = 2.6;
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.09);
    g.gain.setValueAtTime(vol, t + len * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(b);
    o2.connect(b);
    b.connect(g);
    g.connect(chain(a));
    for (const q of [o, o2, lfo]) {
      q.start(t);
      q.stop(t + len + 0.02);
    }
  }
  /** 사람 목소리 한 마디: f 는 높이, a1·a2 는 입 모양. 숨이 섞여 샌다 */
  function vowel(f: number, to: number, len: number, vol: number, a: At, delay: number, a1: number, a2: number): void {
    if (!ac || vol * a.vol < 0.003) return;
    const t = ac.currentTime + delay,
      o = ac.createOscillator(),
      g = ac.createGain(),
      end = chain(a);
    o.type = "sawtooth";
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0008, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.05, len * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    for (const [q, k] of [
      [a1, 1],
      [a2, 0.5],
    ] as const) {
      const b = ac.createBiquadFilter(),
        m = ac.createGain();
      b.type = "bandpass";
      b.frequency.value = q;
      b.Q.value = 6;
      m.gain.value = k * 2.4;
      o.connect(b);
      b.connect(m);
      m.connect(g);
    }
    g.connect(end);
    o.start(t);
    o.stop(t + len + 0.02);
    noise(len * 0.8, a2, vol * 0.22, a, { type: "bandpass", q: 1.6, delay, soft: 0.02 });
  }
  /** 배 어딘가에서 가끔 나는 소리. 괴물이 내는 소리(콧노래·장화·구두·훌쩍임·노크)와 겹치지 않는 것만 둔다 */
  const EERIE: readonly ((side: number) => void)[] = [
    // 먼 복도의 여자 웃음: 흐흐흐, 늘어지다 멎는다
    (q) => {
      const a = { vol: 0.6, pan: q * 0.7, wall: 0.55 };
      let d = 0;
      for (let i = 0; i < 8; i++) {
        const f = 430 - i * 17 + Math.random() * 14;
        vowel(f, f * 0.84, 0.13 + i * 0.012, 0.3 - i * 0.026, a, d, 520, 1750);
        d += 0.17 + i * 0.017;
      }
      vowel(300, 214, 1, 0.12, a, d + 0.15, 430, 1500);
    },
    // 귓가의 속삭임: 말은 안 들린다
    (q) => {
      const a = { vol: 1, pan: q * 0.8 };
      let d = 0;
      for (let i = 0; i < 9; i++) {
        const l = 0.07 + Math.random() * 0.12;
        noise(l, 1500 + Math.random() * 2200, 0.12, a, { type: "bandpass", q: 2.4, delay: d, soft: l * 0.4 });
        d += l + (i % 4 === 3 ? 0.24 : 0.03);
      }
    },
    // 위층을 맨발로 달려가는 작은 발
    (q) => {
      for (let i = 0; i < 9; i++)
        tone(104 + (i % 2) * 9, 0.08, 0.17, { vol: 0.7 - i * 0.045, pan: q * (0.8 - i * 0.18), wall: 0.8 }, { to: 58, delay: i * 0.155 });
    },
    // 태엽이 풀려 가는 오르골
    (q) => {
      const a = { vol: 0.55, pan: q * 0.6, wall: 0.35 };
      let d = 0;
      [659, 784, 740, 659, 494, 523, 466].forEach((f, i) => {
        const g = f * (1 - i * 0.008);
        tone(g, 1.1, 0.12, a, { delay: d });
        tone(g * 3.01, 0.3, 0.025, a, { delay: d });
        d += 0.3 + i * 0.075;
      });
    },
    // 저 혼자 열리는 문
    (q) => {
      const a = { vol: 0.65, pan: q * 0.75, wall: 0.3 };
      let d = 0;
      for (let i = 0; i < 15; i++) {
        const f = 250 + i * 13 + Math.random() * 60;
        tone(f, 0.06, 0.12, a, { type: "sawtooth", to: f * 1.12, delay: d, soft: 0.015 });
        d += 0.05 + Math.random() * 0.07;
      }
      tone(82, 0.2, 0.16, a, { to: 44, delay: d + 0.5 });
    },
    // 누가 피아노 건반 하나를 누른다. 조금 뒤, 어긋난 음 하나 더
    (q) => {
      const a = { vol: 0.6, pan: q * 0.6, wall: 0.45 };
      for (const [f, d] of [
        [147, 0],
        [156, 1.5],
      ] as const) {
        tone(f, 2.4, 0.16, a, { type: "triangle", delay: d });
        tone(f * 2.01, 1.3, 0.07, a, { delay: d });
      }
    },
    // 멀리서 길게 부르는 목소리
    (q) => {
      const a = { vol: 0.5, pan: q * 0.7, wall: 0.7 };
      vowel(262, 330, 0.7, 0.24, a, 0, 640, 1150);
      vowel(330, 233, 1.7, 0.26, a, 0.62, 560, 980);
    },
  ];
  return {
    start() {
      if (ac) {
        void ac.resume();
        return;
      }
      ac = new AudioContext();
      out = ac.createGain();
      out.gain.value = level();
      bed = ac.createGain();
      bed.connect(out);
      wet = ac.createBiquadFilter();
      wet.type = "lowpass";
      wet.frequency.value = 16000;
      const press = ac.createDynamicsCompressor();
      out.connect(wet);
      wet.connect(press);
      press.connect(ac.destination);
      grit = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = grit.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const conv = ac.createConvolver(),
        ir = ac.createBuffer(2, ac.sampleRate * 1.8, ac.sampleRate);
      for (let k = 0; k < 2; k++) {
        const q = ir.getChannelData(k);
        for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3;
      }
      conv.buffer = ir;
      room = ac.createGain();
      room.gain.value = 0.3;
      room.connect(conv);
      conv.connect(bed);
      seaG = loop(190, "lowpass", 0.5);
      waterG = loop(800, "bandpass", 0.6);
      droneG = loop(62, "lowpass", 4);
      rainG = loop(3600, "highpass", 0.3);
    },
    /** 화면이 가려진 동안 */
    pause() {
      void ac?.suspend();
    },
    destroy() {
      offVolume();
      void ac?.close();
      ac = null;
    },
    /** 매 프레임: 바다·물·비·불안. hush 면 배까지 숨을 죽인다. under 면 물속처럼 먹먹하다 */
    air(o: { sea: number; water: number; rain: number; dread: number; hush: boolean; under: boolean }, now: number) {
      if (!ac) return;
      const q = o.hush ? 0.12 : 1,
        k = o.hush ? 0.12 : 0.5;
      aim(seaG.gain, o.sea * q, k);
      aim(waterG.gain, o.water * q, k);
      aim(rainG.gain, o.rain * (o.hush ? 0.4 : 1), k);
      aim(droneG.gain, o.dread, 0.3);
      aim(wet.frequency, o.under ? 420 : 16000, 0.06);
      if (o.hush) return;
      if (now > dripAt) {
        dripAt = now + 1.5 + Math.random() * 4;
        const a = { vol: 0.3 + Math.random() * 0.4, pan: Math.random() * 1.6 - 0.8 };
        tone(1150 + Math.random() * 500, 0.05, 0.05, a, { to: 2100 });
      }
      if (now > groanAt) {
        groanAt = now + 7 + Math.random() * 11;
        const a = { vol: 0.6, pan: Math.random() * 1.6 - 0.8 },
          f = 68 + Math.random() * 50;
        tone(f, 1.7, 0.09, a, { type: "sawtooth", to: f * 0.72, soft: 0.6 });
      }
    },
    /** 배 안이 조용할 때 25~55초에 한 번, 바로 앞 것과 다른 소리로 */
    eerie(calm: boolean, now: number) {
      if (!ac) return;
      if (!eerieAt) eerieAt = now + 14 + Math.random() * 10;
      if (now < eerieAt) return;
      if (!calm) {
        eerieAt = now + 5;
        return;
      }
      eerieAt = now + 25 + Math.random() * 30;
      let i = Math.floor(Math.random() * (EERIE.length - 1));
      if (i >= lastEerie && lastEerie >= 0) i++;
      lastEerie = i;
      EERIE[i](Math.random() < 0.5 ? -1 : 1);
    },
    heart(k: number, now: number) {
      if (k <= 0 || now < beat) return;
      beat = now + 1 - k * 0.52;
      tone(58, 0.15, 0.7 * k, here, { to: 40 });
      tone(52, 0.13, 0.46 * k, here, { to: 36, delay: 0.17 });
    },
    /** 내 떨리는 숨: 가까이 있을 때 숨을 죽이고 있으면 들린다 */
    breath(k: number, now: number) {
      if (k <= 0 || now < breathAt) return;
      breathAt = now + 1.5;
      noise(0.5, 1500, 0.045 * k, here, { type: "bandpass", soft: 0.3, q: 2 });
      noise(0.6, 900, 0.05 * k, here, { type: "bandpass", soft: 0.2, q: 2, delay: 0.72 });
    },
    hum(a: At, go: boolean, now: number) {
      if (!ac) return;
      if (!go) {
        songAt = Math.max(songAt, now + 0.25);
        return;
      }
      if (now < songAt) return;
      const [f, len] = SONG[song++ % SONG.length];
      songAt = now + len * 0.72;
      if (f) voice(f, len * 0.82, 0.5, a);
    },
    /** 노래가 끊긴다: 바늘 튀는 소리 하나, 그리고 아무 소리도 없다 */
    hush(a: At) {
      const b = { ...a, vol: Math.max(0.35, a.vol) };
      songAt = 0;
      noise(0.03, 2600, 0.4, b);
      tone(150, 0.1, 0.2, b, { to: 60 });
    },
    step(a: At, loud: boolean) {
      if (loud) {
        tone(118, 0.06, 0.09, a, { to: 66 });
        noise(0.05, 520, 0.075, a);
      } else noise(0.05, 340, 0.02, a);
    },
    splash(a: At) {
      noise(0.24, 1300, 0.2, a, { to: 420, type: "bandpass" });
    },
    land(a: At, v: number) {
      const k = Math.min(1, v / 520);
      tone(92, 0.16, 0.5 * k, a, { to: 46 });
      noise(0.09, 700, 0.35 * k, a);
    },
    /** 머리 위·발밑의 발소리: 나무다리 딱, 장화 끄는 스윽 */
    peg(a: At, fast: boolean) {
      tone(fast ? 190 : 150, 0.1, 0.75, a, { type: "triangle", to: 74 });
      noise(0.03, 1700, 0.32, a);
      if (!fast) noise(0.34, 430, 0.13, a, { delay: 0.26, type: "bandpass", soft: 0.12 });
    },
    hit(m: Mat, v: number, a: At) {
      const k = Math.min(1, v / 190);
      if (a.wall) thump(a, 0.42 * k); // 다른 층이면 바닥을 치는 쿵만 넘어온다
      if (m === "glass") [1870, 2650, 3420].forEach((f, i) => tone(f * (0.97 + Math.random() * 0.06), 0.16 + i * 0.03, 0.12 * k, a, { delay: i * 0.012 }));
      else if (m === "metal") [420, 1130, 1790].forEach((f, i) => tone(f, 0.5 - i * 0.1, 0.17 * k, a, { type: i ? "sine" : "triangle" }));
      else if (m === "piano") {
        for (let i = 0; i < 5; i++)
          tone(PIANO[Math.floor(Math.random() * PIANO.length)], 1.3, 0.17 * (0.4 + k * 0.6), a, { type: "triangle", delay: i * 0.03 * Math.random() });
        tone(55, 0.4, 0.4 * k, a, { to: 38 });
      } else if (m === "clock") {
        [392, 784, 1180].forEach((f, i) => tone(f, 1.6 - i * 0.4, 0.2 / (i + 1), a));
        tone(110, 0.14, 0.4 * k, a, { to: 60 });
      } else if (m === "horn") {
        tone(233, 0.32, 0.18 * k, a, { type: "sawtooth", to: 175 });
        tone(311, 0.3, 0.1 * k, a, { type: "sawtooth", to: 240 });
        noise(0.1, 700, 0.3 * k, a);
      } else {
        tone(130, 0.14, 0.45 * k, a, { to: 62 });
        noise(0.07, 1100, 0.32 * k, a, { to: 300 });
      }
    },
    shatter(a: At) {
      if (a.wall) thump(a, 0.5);
      noise(0.35, 5200, 0.4, a, { type: "highpass" });
      for (let i = 0; i < 9; i++) tone(1700 + Math.random() * 3200, 0.1 + Math.random() * 0.16, 0.12, a, { delay: Math.random() * 0.24 });
    },
    drag(m: number, mat: Mat, a: At) {
      if (mat === "piano") {
        tone(PIANO[Math.floor(Math.random() * 5)], 0.8, 0.07, a, { type: "triangle" });
        noise(0.3, 380, 0.16, a, { soft: 0.08 });
      } else noise(0.3, 240 + 900 / m, 0.13 + m * 0.005, a, { type: "bandpass", soft: 0.08, q: 1.4 });
    },
    grab() {
      noise(0.05, 1300, 0.12);
      tone(330, 0.05, 0.07);
    },
    drop(a: At, m: number) {
      tone(150 - Math.min(70, m * 3), 0.09, 0.16 + m * 0.006, a, { to: 60 });
    },
    load(k: number) {
      (k > 1500 ? [392, 523, 659, 784] : k > 500 ? [392, 523, 659] : [392, 523]).forEach((f, i) =>
        tone(f, 0.26, 0.1, here, { delay: i * 0.08, type: "triangle" }),
      );
    },
    toss(a: At) {
      noise(0.14, 900, 0.09, a, { to: 1900, type: "bandpass", soft: 0.05 });
    },
    creak() {
      tone(84, 1.4, 0.32, here, { type: "sawtooth", to: 52, soft: 0.3 });
      tone(127, 1.2, 0.1, here, { type: "sawtooth", to: 82, soft: 0.25, delay: 0.15 });
      noise(1.4, 280, 0.25, here, { soft: 0.6, to: 110 });
    },
    wave() {
      noise(2.4, 700, 0.6, here, { to: 110, soft: 0.35 });
      tone(42, 1.7, 0.6, here, { to: 30, soft: 0.2 });
    },
    thunder() {
      noise(2.6, 420, 0.85, here, { to: 60, soft: 0.05 });
      noise(1.4, 900, 0.3, here, { to: 120, delay: 0.12 });
      tone(38, 2, 0.5, here, { to: 26, soft: 0.1 });
    },
    chime(a: At) {
      [523, 415].forEach((f, i) => {
        tone(f, 1.7, 0.2, a, { delay: i * 0.6 });
        tone(f * 2.02, 1.1, 0.07, a, { delay: i * 0.6 });
      });
    },
    lever(a: At) {
      tone(260, 0.06, 0.25, a, { type: "square", to: 120 });
      noise(0.05, 2400, 0.3, a);
      tone(880, 0.5, 0.07, a, { delay: 0.12 });
    },
    rattle(a: At) {
      for (let i = 0; i < 4; i++) {
        noise(0.05, 1500, 0.09, a, { delay: i * 0.13, type: "bandpass", q: 3 });
      }
      tone(52, 0.6, 0.16, a, { type: "triangle", soft: 0.08 });
    },
    stop(a: At) {
      tone(120, 0.2, 0.4, a, { to: 50 });
      tone(988, 0.9, 0.12, a, { delay: 0.1 });
    },
    /** 들었다: 나팔 목 깊은 데서 낮게 으르렁거린다 */
    rush(a: At) {
      const b = { ...a, vol: Math.max(0.4, a.vol) };
      voice(82, 1.7, 0.5, b);
      voice(87, 1.6, 0.42, b);
      voice(41, 1.8, 0.5, b);
      noise(1.1, 300, 0.3, b, { to: 900, soft: 0.7, type: "bandpass", q: 1.6 });
    },
    /** 나팔이 숨을 길게 들이마신다 → 뚝 → 귓가에 내쉬는 숨 */
    caught() {
      alone(1.9, () => {
        noise(0.66, 260, 0.3, here, { to: 1500, soft: 0.6, type: "bandpass", q: 2.2 });
        tone(39, 0.66, 0.4, here, { to: 52, soft: 0.55 });
        tone(36, 0.7, 0.6, here, { to: 25, delay: 0.7 });
        noise(0.95, 1000, 0.1, here, { to: 380, soft: 0.3, type: "bandpass", q: 1.6, delay: 1.15 });
      });
    },
    gasp() {
      alone(1.5, () => {
        noise(0.6, 420, 0.24, here, { to: 130 });
        tone(54, 0.8, 0.4, here, { to: 28 });
      });
    },
    wake() {
      noise(0.7, 1500, 0.2, here, { type: "bandpass", soft: 0.45, delay: 0.9 });
    },
    lamp() {
      for (let i = 0; i < 3; i++) noise(0.02, 3200, 0.2, here, { delay: i * 0.22 });
    },
    stun(a: At) {
      tone(233, 0.9, 0.4, a, { type: "sawtooth", to: 60 });
      noise(0.25, 800, 0.5, a);
    },
    squash(a: At) {
      tone(320, 0.22, 0.3, a, { type: "triangle", to: 90 });
      noise(0.12, 600, 0.45, a);
    },
    scream(a: At) {
      tone(740, 0.55, 0.16, a, { type: "triangle", to: 420, soft: 0.03 });
    },
    /** 미끄러짐 · 벽에 쿵 */
    slip(a: At) {
      noise(0.42, 1500, 0.3, a, { type: "bandpass", to: 500, q: 1.6 });
      tone(110, 0.16, 0.4, a, { to: 50, delay: 0.1 });
    },
    thud(a: At) {
      tone(86, 0.15, 0.5, a, { to: 44 });
      noise(0.07, 500, 0.35, a);
    },
    /** 빈손 아이: 훌쩍임, 안고 흥얼거림, 젖은 맨발, 울음 */
    sob(a: At) {
      tone(620, 0.2, 0.09, a, { type: "triangle", to: 520, soft: 0.05 });
      tone(660, 0.16, 0.07, a, { type: "triangle", to: 540, soft: 0.04, delay: 0.27 });
      noise(0.24, 2300, 0.05, a, { type: "bandpass", soft: 0.12, delay: 0.5 });
    },
    coo(a: At) {
      [523, 440, 494].forEach((f, i) => tone(f, 0.55, 0.055, a, { type: "triangle", soft: 0.12, delay: i * 0.5 }));
    },
    slap(a: At, fast: boolean) {
      noise(0.07, fast ? 1500 : 1000, fast ? 0.3 : 0.15, a, { type: "bandpass", q: 1.2 });
    },
    wail(a: At) {
      const b = { ...a, vol: Math.max(0.35, a.vol) };
      voice(392, 1.1, 0.24, b);
      voice(415, 1.9, 0.2, b);
      voice(196, 2, 0.2, b);
      noise(1.8, 1400, 0.06, b, { type: "bandpass", soft: 0.5, q: 3 });
    },
    snatch(a: At) {
      noise(0.12, 1700, 0.3, a, { type: "bandpass" });
      tone(494, 0.4, 0.09, a, { type: "triangle", to: 660, soft: 0.06, delay: 0.1 });
    },
    /** 귓가의 자장가가 늘어지다가 멎는다 */
    hug() {
      alone(1.9, () => {
        [
          [659, 0],
          [523, 0.3],
          [587, 0.66],
          [415, 1.14],
        ].forEach(([f, d], i) => {
          tone(f, 0.75, 0.1, here, { delay: d, to: f * (0.985 - i * 0.02) });
          tone(f * 1.012, 0.7, 0.05, here, { delay: d });
        });
        tone(50, 0.2, 0.5, here, { to: 34, delay: 0.1 });
        tone(48, 0.2, 0.4, here, { to: 32, delay: 0.62 });
        tone(46, 0.24, 0.3, here, { to: 30, delay: 1.3 });
      });
    },
    /** 도둑게: 딱! 다다닥, 뒤집힘 */
    snap(a: At) {
      noise(0.03, 3600, 0.7, a, { type: "highpass" });
      tone(980, 0.07, 0.3, a, { type: "square", to: 300 });
    },
    scuttle(a: At) {
      for (let i = 0; i < 3; i++) noise(0.018, 3000, 0.13, a, { type: "bandpass", q: 4, delay: i * 0.045 });
    },
    flip(a: At) {
      tone(260, 0.12, 0.25, a, { type: "triangle", to: 120 });
      for (let i = 0; i < 5; i++) noise(0.02, 2600, 0.13, a, { type: "bandpass", q: 4, delay: 0.12 + i * 0.07 });
    },
    /** 장어: 물 밑에서 크게 저음, 물린 순간 */
    ripple(a: At, first: boolean) {
      noise(first ? 1.3 : 0.5, 340, first ? 0.5 : 0.22, a, { to: 120, soft: 0.14 });
      if (first) tone(55, 1.3, 0.4, a, { to: 36, soft: 0.2 });
    },
    bite() {
      alone(1.9, () => {
        noise(0.4, 260, 0.4, here, { to: 90 });
        tone(46, 0.9, 0.6, here, { to: 26 });
        for (let i = 0; i < 9; i++) {
          const f = 210 + Math.random() * 260;
          tone(f, 0.09, 0.09, here, { to: f * 1.7, soft: 0.02, delay: 0.42 + i * 0.12 + Math.random() * 0.06 });
        }
      });
    },
    /** 안내원: 또각 구두 소리, 붙잡힌 순간 */
    click(a: At) {
      tone(1250, 0.03, 0.22, a, { type: "triangle", to: 500 });
      noise(0.025, 2600, 0.2, a, { type: "bandpass" });
    },
    greet() {
      alone(1.9, () => {
        // 콧소리로 웃는다 → 등불이 꺼지는 틱 → 손톱으로 긁는 듯한 현과 바닥을 치는 저음 → 뚝
        noise(0.5, 1250, 0.05, here, { soft: 0.25, type: "bandpass", q: 2 });
        [0.36, 0.46].forEach((d) => tone(392, 0.09, 0.05, here, { to: 350, delay: d, soft: 0.03 }));
        noise(0.02, 2600, 0.14, here, { delay: 0.61 });
        [1109, 1175, 1245, 1319].forEach((f, i) => tone(f, 0.62, 0.05, here, { type: "triangle", to: f * 0.94, soft: 0.02 + i * 0.02, delay: 0.765 }));
        noise(0.6, 900, 0.16, here, { to: 340, type: "bandpass", q: 3, soft: 0.05, delay: 0.765 });
        tone(44, 0.9, 0.75, here, { to: 24, delay: 0.765 });
      });
    },
    /** 옷장 문·식탁보 · 노크 · 벌컥 */
    tuck(a: At, door: boolean) {
      noise(0.22, door ? 700 : 1500, 0.07, a, { type: "bandpass", soft: 0.08, to: door ? 380 : 900 });
      if (door) tone(170, 0.22, 0.05, a, { type: "triangle", to: 128, soft: 0.06 });
    },
    knock(a: At) {
      [0, 0.34, 0.68].forEach((d) => {
        tone(168, 0.09, 0.5, a, { to: 96, delay: d });
        noise(0.025, 900, 0.2, a, { delay: d });
      });
    },
    pry(a: At, door: boolean) {
      if (door) {
        tone(120, 0.32, 0.12, a, { type: "sawtooth", to: 210, soft: 0.1 });
        tone(74, 0.16, 0.5, a, { to: 40, delay: 0.26 });
      }
      noise(0.26, 1100, 0.18, a, { type: "bandpass", to: 420 });
    },
    /** 헝겊이 풀썩 주저앉고 태엽 오르골이 두 음 · 누르면 삑 · 버둥 */
    doll(a: At) {
      noise(0.2, 520, 0.3, a, { to: 160, soft: 0.02 });
      [
        [880, 0.35],
        [831, 0.8],
      ].forEach(([f, d]) => tone(f, 0.9, 0.06, a, { delay: d, type: "triangle", to: f * 0.985 }));
    },
    squeak(a: At) {
      tone(700, 0.1, 0.2, a, { type: "triangle", to: 1480, soft: 0.012 });
      noise(0.12, 2300, 0.05, a, { type: "bandpass", q: 3 });
      tone(1240, 0.2, 0.15, a, { type: "triangle", to: 620, soft: 0.02, delay: 0.13 });
    },
    wiggle(a: At) {
      noise(0.12, 800, 0.16, a, { type: "bandpass", to: 420, soft: 0.02 });
    },
    /** 승강기 버튼: 딸깍 */
    press(a: At) {
      noise(0.03, 2100, 0.16, a, { type: "bandpass" });
      tone(620, 0.05, 0.05, a, { delay: 0.015, type: "triangle" });
    },
    /** 말썽 부리는 물건: 앵무새, 태엽 감기, 병정 걸음, 퍼덕, 거울이 속삭인다 */
    squawk(a: At) {
      const n = 2 + Math.floor(Math.random() * 2);
      let d = 0;
      for (let i = 0; i < n; i++) {
        const f = 560 + Math.random() * 220;
        vowel(f, f * (i % 2 ? 1.35 : 0.78), 0.15, 0.42, a, d, 1250, 2900);
        d += 0.17;
      }
      noise(0.2, 3100, 0.12, a, { type: "bandpass", q: 2, delay: d, soft: 0.03 });
    },
    wind(a: At) {
      for (let i = 0; i < 7; i++) {
        noise(0.016, 3000, 0.16, a, { type: "bandpass", q: 3, delay: i * 0.055 });
        tone(900 + i * 60, 0.02, 0.05, a, { type: "triangle", delay: i * 0.055 });
      }
    },
    tick(a: At) {
      noise(0.014, 3600, 0.13, a, { type: "bandpass", q: 4 });
      tone(1650, 0.02, 0.035, a, { type: "triangle" });
    },
    flap(a: At, big: boolean) {
      for (let i = 0; i < (big ? 4 : 2); i++) {
        noise(0.06, 1000, big ? 0.4 : 0.22, a, { type: "bandpass", to: 420, delay: i * 0.085 });
        tone(130, 0.06, big ? 0.3 : 0.16, a, { to: 70, delay: i * 0.085 });
      }
    },
    curse() {
      [880, 1047, 831].forEach((f, i) => tone(f, 0.7, 0.07, here, { to: f * 1.06, soft: 0.55, delay: i * 0.16 }));
      noise(0.8, 2600, 0.05, here, { type: "bandpass", q: 3, soft: 0.6 });
    },
    /** 전등이 지직거린다 · 퉁 나간다 · 다시 켜진다 · 바로 앞에 누가 서 있다 */
    flicker() {
      let d = 0;
      for (let i = 0; i < 9; i++) {
        const l = 0.05 + Math.random() * 0.16;
        tone(100, l, 0.13, here, { type: "sawtooth", delay: d, soft: 0.01 });
        noise(0.018, 3400, 0.16, here, { type: "bandpass", delay: d });
        d += l + 0.08 + Math.random() * 0.24;
      }
    },
    dark() {
      tone(74, 0.9, 0.85, here, { to: 27 });
      noise(0.16, 520, 0.45, here);
      tone(230, 1.9, 0.12, here, { type: "sawtooth", to: 34 });
    },
    light() {
      noise(0.03, 2600, 0.3);
      noise(0.02, 3200, 0.2, here, { delay: 0.16 });
      tone(50, 1, 0.22, here, { type: "triangle", to: 100, soft: 0.4 });
    },
    loom() {
      [1109, 1175, 1245].forEach((f, i) => tone(f, 0.85, 0.055, here, { type: "triangle", to: f * 0.95, soft: 0.02 + i * 0.02, delay: 0.08 }));
      tone(46, 0.8, 0.7, here, { to: 26, delay: 0.08 });
    },
    laugh(side: number) {
      if (ac) EERIE[0](side);
    },
    zap(a: At) {
      for (let i = 0; i < 5; i++) tone(1400 - i * 170, 0.06, 0.08, a, { type: "triangle", to: 260, delay: i * 0.05 });
      noise(0.3, 3400, 0.13, a, { type: "highpass" });
    },
    pop(a: At) {
      tone(700, 0.3, 0.16, a, { to: 210 });
      noise(0.16, 1500, 0.2, a, { type: "bandpass" });
    },
    bell() {
      [659, 1318, 1980, 2637].forEach((f, i) => tone(f, 1.8 - i * 0.3, 0.22 / (i + 1), here));
    },
    end(good: boolean) {
      (good ? [220, 262, 330, 440] : [220, 208, 196, 165]).forEach((f, i) => tone(f, 0.8, 0.16, here, { delay: i * 0.24, type: "triangle" }));
    },
  };
}
