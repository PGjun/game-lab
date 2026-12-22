/**
 * 공포 방탈출 소리 (모두 합성): 바람과 낮은 울림, 문·발소리, 귀신의 흥얼거림, 심장, 쫓길 때의 현.
 * 폰 스피커는 아주 낮은 소리를 못 내서 낮은 소리마다 120Hz 위 성분을 섞는다.
 */
import { onTownVolumeChange, townVolume } from "@party/ui";

type Out = { vol: number; pan?: number; wet?: number; far?: number };

/** 자장가 (음 높이 Hz, 0 은 쉼) */
const E4 = 329.6, D4 = 293.7, C4 = 261.6, B3 = 246.9, A3 = 220, GS3 = 207.7;
const TUNE = [E4, 0, D4, C4, A3, 0, B3, C4, D4, 0, C4, B3, GS3, 0, 0, 0, E4, 0, D4, C4, A3, 0, C4, B3, A3, 0, 0, 0, 0, 0];
const BEAT = 0.56;

export type SoundState = {
  /** 귀신까지 걸어서 거리 · 좌우(-1~1) · 벽에 가렸나 */
  far: number; pan: number; behind: boolean;
  humming: boolean; chase: boolean; hidden: boolean;
  power: boolean; tv: { near: number; pan: number };
  /** 심장이 뛰는 정도 0~1 · 숨찬 정도 0~1 */
  heart: number; breath: number;
};

export type HorrorSound = ReturnType<typeof createHorrorSound>;
export function createHorrorSound() {
  let ac: AudioContext | undefined;
  let master: GainNode, room: ConvolverNode, white: AudioBuffer;
  let wind: GainNode, windCut: BiquadFilterNode, drone: GainNode, strings: GainNode, stringCut: BiquadFilterNode, tv: GainNode, tvPan: StereoPannerNode, buzz: GainNode;
  let hum: GainNode, humPan: StereoPannerNode, humCut: BiquadFilterNode, voice: OscillatorNode, voice2: OscillatorNode, note: GainNode;
  let nextNote = 0, noteAt = 0, nextBeat = 0, nextBreath = 0, nextTick = 0;

  /** 설정의 효과음 크기 (처음 크기 55% 가 이 소리의 원래 크기) */
  const level = () => Math.min(1.6, (0.9 * townVolume().effects) / 0.55);
  const offVolume = onTownVolumeChange(() => { if (ac) master.gain.setTargetAtTime(level(), ac.currentTime, 0.02); });

  function build(c: AudioContext): void {
    master = c.createGain();
    master.gain.value = level();
    const squash = c.createDynamicsCompressor();
    squash.threshold.value = -16;
    squash.ratio.value = 5;
    master.connect(squash).connect(c.destination);
    white = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = white.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // 빈 집 울림
    const len = Math.floor(c.sampleRate * 1.9);
    const tail = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const t = tail.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < len; i++) { low += ((Math.random() * 2 - 1) - low) * 0.42; t[i] = low * (1 - i / len) ** 3.2; }
    }
    room = c.createConvolver();
    room.buffer = tail;
    const back = gain(0.75, master);
    room.connect(back);

    const loop = (type: BiquadFilterType, freq: number, q: number, to: AudioNode): BiquadFilterNode => {
      const s = c.createBufferSource(), f = c.createBiquadFilter();
      s.buffer = white; s.loop = true;
      f.type = type; f.frequency.value = freq; f.Q.value = q;
      s.connect(f).connect(to);
      s.start(0, Math.random());
      return f;
    };
    wind = gain(0, master);
    windCut = loop("bandpass", 320, 3.5, wind);
    drone = gain(0, master);
    for (const [f, v] of [[55, 0.5], [58.3, 0.4], [116.5, 0.16], [123.8, 0.13], [185, 0.05]]) osc("sine", f, gain(v, drone));
    stringCut = c.createBiquadFilter();
    stringCut.type = "lowpass"; stringCut.frequency.value = 500;
    strings = gain(0, master);
    stringCut.connect(strings);
    strings.connect(gain(0.5, room));
    for (const f of [220, 233.1, 246.9, 261.6, 466.2, 493.9]) osc("sawtooth", f * (1 + (Math.random() - 0.5) * 0.006), gain(0.07, stringCut));
    tvPan = c.createStereoPanner();
    tvPan.connect(master);
    tv = gain(0, tvPan);
    loop("bandpass", 2400, 0.6, tv);
    buzz = gain(0, master);
    osc("sawtooth", 120, gain(0.05, buzz));

    humPan = c.createStereoPanner();
    humPan.connect(master);
    humPan.connect(gain(0.9, room));
    humCut = c.createBiquadFilter();
    humCut.type = "lowpass"; humCut.frequency.value = 900;
    humCut.connect(humPan);
    hum = gain(0, humCut);
    note = gain(0, hum);
    voice = osc("triangle", A3, gain(0.6, note));
    voice2 = osc("sine", A3 * 2, gain(0.18, note));
    // 떨리는 목소리
    const vib = gain(3.2);
    osc("sine", 4.6, vib);
    vib.connect(voice.frequency);
    loop("bandpass", 1100, 1.2, gain(0.06, note));
  }
  function gain(v: number, to?: AudioNode): GainNode {
    const g = ac!.createGain();
    g.gain.value = v;
    if (to) g.connect(to);
    return g;
  }
  function osc(type: OscillatorType, f: number, to: AudioNode): OscillatorNode {
    const o = ac!.createOscillator();
    o.type = type; o.frequency.value = f;
    o.connect(to);
    o.start();
    return o;
  }

  /** 한 번 나고 마는 소리의 출구: 크기 모양 · 좌우 · 울림 · 먼 소리는 먹먹하게(far 0~1) */
  function out(o: Out, at: number, attack: number, len: number): AudioNode {
    const g = ac!.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol), at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    const f = ac!.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 9000 * (1 - (o.far ?? 0)) ** 2 + 420;
    const p = ac!.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, o.pan ?? 0));
    g.connect(f).connect(p);
    p.connect(master);
    const w = o.wet ?? 0.3;
    if (w) p.connect(gain(w, room));
    return g;
  }
  function tone(type: OscillatorType, f0: number, f1: number, delay: number, len: number, o: Out, attack = 0.006): void {
    if (!ac || o.vol <= 0.0005) return;
    const at = ac.currentTime + delay;
    const s = ac.createOscillator();
    s.type = type;
    s.frequency.setValueAtTime(f0, at);
    s.frequency.exponentialRampToValueAtTime(f1, at + len);
    s.connect(out(o, at, attack, len));
    s.start(at);
    s.stop(at + len + 0.05);
  }
  function noise(type: BiquadFilterType, f0: number, f1: number, q: number, delay: number, len: number, o: Out, attack = 0.005): void {
    if (!ac || o.vol <= 0.0005) return;
    const at = ac.currentTime + delay;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter();
    s.buffer = white;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, at);
    f.frequency.exponentialRampToValueAtTime(f1, at + len);
    s.connect(f).connect(out(o, at, attack, len));
    s.start(at, Math.random());
    s.stop(at + len + 0.05);
  }
  /** 삐걱: 나무가 걸렸다 풀렸다 하는 불규칙한 톡톡을 좁게 거른 것 */
  function creak(len: number, base: number, o: Out): void {
    if (!ac) return;
    let t = 0;
    while (t < len) {
      const k = t / len;
      noise("bandpass", base * (1 + k * 0.5) * (0.96 + Math.random() * 0.08), base * (1.1 + k * 0.5), 16, t, 0.05, { ...o, vol: o.vol * (0.5 + Math.random() * 0.5) * 3 });
      t += 0.014 + Math.abs(Math.sin(k * 5 + base)) * 0.03;
    }
  }
  const thud = (o: Out, f = 92): void => {
    tone("sine", f, f * 0.42, 0, 0.32, o);
    tone("triangle", f * 2.3, f * 1.1, 0, 0.12, { ...o, vol: o.vol * 0.5 });
    noise("lowpass", 700, 160, 0.7, 0, 0.16, { ...o, vol: o.vol * 0.8 });
  };
  /** 알아들을 수 없는 속삭임 */
  function whisper(o: Out, n = 7): void {
    let t = 0;
    for (let i = 0; i < n; i++) {
      const len = 0.09 + Math.random() * 0.15;
      noise("bandpass", 900 + Math.random() * 1600, 700 + Math.random() * 1500, 5, t, len, { ...o, vol: o.vol * 2.2 }, 0.03);
      noise("highpass", 4200, 5200, 0.7, t, len * 0.6, { ...o, vol: o.vol * 0.35 }, 0.02);
      t += len * (0.75 + Math.random() * 0.8);
    }
  }

  return {
    /** 첫 손가락에서 소리를 연다 (브라우저 규칙) */
    unlock(): void {
      if (!ac) { ac = new AudioContext(); build(ac); }
      if (!document.hidden) void ac.resume();
    },
    pause(): void { void ac?.suspend(); },
    destroy(): void { offVolume(); void ac?.close(); ac = undefined; },
    /** 매 프레임: 이어지는 소리의 크기와 다음 박자 */
    update(s: SoundState): void {
      if (!ac || ac.state !== "running") return;
      const now = ac.currentTime;
      const to = (p: AudioParam, v: number, k = 0.3) => p.setTargetAtTime(v, now, k);
      const near = Math.max(0, 1 - s.far / 620);
      to(wind.gain, s.hidden ? 0.05 : 0.11, 0.8);
      to(windCut.frequency, 300 + 130 * Math.sin(now * 0.23) + 60 * Math.sin(now * 0.71), 0.5);
      to(drone.gain, 0.13 + near * 0.16 + (s.chase ? 0.08 : 0), 0.6);
      to(strings.gain, s.chase ? 0.34 : near > 0.72 ? (near - 0.72) * 0.4 : 0, s.chase ? 0.12 : 0.9);
      to(stringCut.frequency, s.chase ? 2300 + 600 * Math.sin(now * 9) : 480, 0.1);
      to(tv.gain, s.power ? 0.17 * s.tv.near ** 2 : 0, 0.2);
      to(tvPan.pan, s.tv.pan, 0.1);
      to(buzz.gain, s.power ? 0.1 : 0, 0.4);
      to(hum.gain, s.humming ? 0.02 + 0.42 * near ** 1.7 : 0, s.humming ? 0.5 : 0.05);
      to(humPan.pan, s.pan, 0.15);
      to(humCut.frequency, s.behind ? 520 : 2400, 0.25);
      if (now >= noteAt) {
        const f = TUNE[nextNote++ % TUNE.length];
        noteAt = Math.max(now, noteAt + BEAT);
        if (f) {
          const off = 1 + (Math.random() - 0.5) * 0.012;
          voice.frequency.setTargetAtTime(f * off, now, 0.035);
          voice2.frequency.setTargetAtTime(f * 2 * off, now, 0.035);
          note.gain.setTargetAtTime(0.9, now, 0.06);
        } else note.gain.setTargetAtTime(0.0001, now, 0.22);
      }
      if (s.heart > 0.02 && now >= nextBeat) {
        nextBeat = now + 1.05 - 0.6 * s.heart;
        const v = 0.12 + 0.5 * s.heart;
        for (const [d, k] of [[0, 1], [0.15, 0.7]]) {
          tone("sine", 68, 42, d, 0.16, { vol: v * k, wet: 0 });
          tone("sine", 150, 92, d, 0.09, { vol: v * k * 0.42, wet: 0 });
        }
      }
      if ((s.breath > 0.25 || s.hidden) && now >= nextBreath) {
        const v = s.hidden ? 0.035 : 0.03 + 0.1 * s.breath;
        const len = s.hidden ? 0.75 : 0.36;
        noise("bandpass", 900, 1500, 1.4, 0, len, { vol: v, wet: 0.05 }, len * 0.45);
        noise("bandpass", 1200, 600, 1.2, len * 1.15, len * 1.1, { vol: v * 0.9, wet: 0.05 }, len * 0.2);
        nextBreath = now + len * (s.hidden ? 3.4 : 2.5);
      }
      // 어디선가 가끔 나는 집 소리
      if (now >= nextTick) {
        if (nextTick) {
          const pan = Math.random() * 1.6 - 0.8;
          const r = Math.random();
          if (r < 0.45) creak(0.5 + Math.random() * 0.5, 260 + Math.random() * 320, { vol: 0.07, pan, wet: 0.9, far: 0.5 });
          else if (r < 0.75) for (let i = 0; i < 3; i++) tone("sine", 1250 + Math.random() * 300, 900, i * (0.4 + Math.random() * 0.3), 0.07, { vol: 0.03, pan, wet: 1 });
          else thud({ vol: 0.1, pan, wet: 1, far: 0.75 }, 70);
        }
        nextTick = now + 7 + Math.random() * 11;
      }
    },
    step(run: boolean): void {
      noise("lowpass", run ? 900 : 520, 180, 0.8, 0, run ? 0.12 : 0.09, { vol: run ? 0.34 : 0.13, wet: run ? 0.35 : 0.12 });
      tone("sine", run ? 128 : 104, 62, 0, 0.09, { vol: run ? 0.3 : 0.1, wet: 0.2 });
      if (Math.random() < 0.1) creak(0.16, 420, { vol: 0.05, wet: 0.4 });
    },
    /** 귀신 발: 젖은 맨발이 끌리는 소리 */
    ghostStep(near: number, pan: number, chase: boolean): void {
      const o: Out = { vol: (chase ? 0.55 : 0.2) * near ** 1.4, pan, far: 1 - near, wet: 0.5 };
      noise("lowpass", 1300, 240, 1, 0, 0.12, o);
      tone("sine", 96, 50, 0, 0.12, { ...o, vol: o.vol * 0.9 });
      if (!chase) noise("bandpass", 700, 1300, 1.5, 0.1, 0.26, { ...o, vol: o.vol * 0.4 }, 0.08);
    },
    doorOpen(near: number, pan: number, loud: boolean): void {
      creak(loud ? 0.22 : 0.62, loud ? 520 : 330, { vol: (loud ? 0.22 : 0.13) * near, pan, far: 1 - near, wet: 0.5 });
      if (loud) thud({ vol: 0.34 * near, pan, far: 1 - near, wet: 0.6 }, 110);
    },
    doorClose(near: number, pan: number): void {
      thud({ vol: 0.26 * near, pan, far: 1 - near, wet: 0.8 }, 86);
      tone("square", 1500, 900, 0.05, 0.03, { vol: 0.03 * near, pan, far: 1 - near });
    },
    /** 멀리서 쾅 */
    slam(pan: number): void { thud({ vol: 0.6, pan, far: 0.55, wet: 1.4 }, 74); },
    locked(): void {
      for (const d of [0, 0.09, 0.2]) { tone("square", 420, 260, d, 0.04, { vol: 0.07 }); noise("bandpass", 1800, 1100, 3, d, 0.05, { vol: 0.2 }); }
    },
    click(): void { tone("square", 900, 300, 0, 0.03, { vol: 0.09 }); noise("lowpass", 2600, 500, 1, 0, 0.05, { vol: 0.2 }); },
    beep: (n: number): void => tone("square", 740 + n * 22, 740 + n * 22, 0, 0.09, { vol: 0.05, wet: 0.2 }),
    wrong(): void { for (const d of [0, 0.17]) tone("sawtooth", 196, 190, d, 0.14, { vol: 0.16, wet: 0.5 }); },
    drawer(): void { creak(0.4, 380, { vol: 0.12, wet: 0.3 }); noise("lowpass", 900, 300, 1, 0.3, 0.14, { vol: 0.22 }); },
    paper(): void { noise("highpass", 2400, 4200, 0.6, 0, 0.16, { vol: 0.09 }, 0.03); noise("highpass", 3000, 1900, 0.6, 0.14, 0.14, { vol: 0.07 }, 0.03); },
    pick(): void { tone("triangle", 1900, 1500, 0, 0.08, { vol: 0.1, wet: 0.5 }); tone("triangle", 2500, 2100, 0.07, 0.14, { vol: 0.09, wet: 0.5 }); },
    hide(): void { creak(0.3, 300, { vol: 0.12, wet: 0.2 }); noise("lowpass", 700, 220, 0.8, 0.22, 0.2, { vol: 0.24, wet: 0.2 }); },
    /** 두꺼비집이 붙는 소리와 집 전체가 웅 */
    power(): void {
      thud({ vol: 0.6, wet: 0.9 }, 100);
      tone("sawtooth", 44, 120, 0.1, 1.5, { vol: 0.16, wet: 0.6 }, 0.5);
    },
    lampOut(pan: number): void { thud({ vol: 0.42, pan, wet: 1 }, 120); tone("sine", 2300, 700, 0, 0.12, { vol: 0.05, pan, wet: 0.8 }); },
    safe(): void { for (let i = 0; i < 4; i++) tone("square", 520, 400, i * 0.08, 0.03, { vol: 0.08 }); creak(0.5, 240, { vol: 0.12, wet: 0.5 }); },
    /** 자물쇠에 열쇠가 걸려 덜그럭거린다 */
    keyTurn(): void { noise("bandpass", 2600, 1500, 5, 0, 0.05, { vol: 0.3 }); tone("square", 1100 + Math.random() * 500, 700, 0, 0.035, { vol: 0.06 }); },
    whisper: (pan: number, vol = 0.1): void => whisper({ vol, pan, wet: 0.8 }),
    /** 낮게 긁는 현 하나: 무언가 서 있다 */
    sting(): void {
      for (const f of [146.8, 155.6, 311.1]) tone("sawtooth", f, f * 0.985, 0, 2.6, { vol: 0.05, wet: 1.2, far: 0.55 }, 0.25);
    },
    /** 고개를 돌렸다 */
    suspect(): void { for (const f of [932, 988]) tone("sine", f, f * 1.02, 0, 1.3, { vol: 0.07, wet: 1 }, 0.5); },
    /** 쫓기 시작: 숨을 들이켜는 비명 */
    shriek(pan: number, near: number): void {
      const v = 0.4 + 0.6 * near;
      noise("bandpass", 700, 3100, 3, 0, 0.5, { vol: 0.8 * v, pan, wet: 0.7 }, 0.32);
      for (const f of [620, 661, 1180]) tone("sawtooth", f, f * 1.75, 0.26, 0.95, { vol: 0.13 * v, pan, wet: 0.9 }, 0.08);
      noise("bandpass", 2600, 1300, 2, 0.3, 0.9, { vol: 0.42 * v, pan, wet: 0.9 }, 0.05);
      thud({ vol: 0.6 * v, wet: 0.8 }, 70);
    },
    caught(): void {
      noise("bandpass", 1100, 2700, 1.4, 0, 1.1, { vol: 1.1, wet: 0.7 }, 0.04);
      for (const f of [415, 440, 622, 880, 932]) tone("sawtooth", f * 1.3, f * 0.82, 0, 1.3, { vol: 0.15, wet: 0.6 }, 0.02);
      thud({ vol: 0.9, wet: 0.6 }, 84);
    },
    /** 오르골: 자장가 첫머리 */
    musicBox(pan: number, vol: number): void {
      [E4, D4, C4, A3, B3, C4, D4].forEach((f, i) => tone("sine", f * 4 * (1 + (Math.random() - 0.5) * 0.008), f * 4, i * 0.42 + (i > 3 ? 0.4 : 0), 1.1, { vol: vol * (1 - i * 0.07), pan, wet: 1.1, far: 0.2 }));
    },
    // ---------- 같이 하는 것 ----------
    /** 친구 발소리: 마른 발. 귀신은 젖은 발이 끌린다 */
    friendStep(near: number, pan: number, run: boolean): void {
      const o: Out = { vol: (run ? 0.4 : 0.17) * near ** 1.3, pan, far: 1 - near, wet: 0.35 };
      noise("lowpass", run ? 900 : 560, 190, 0.8, 0, 0.1, o);
      tone("sine", run ? 128 : 104, 62, 0, 0.09, { ...o, vol: o.vol * 0.8 });
    },
    /** 무전: 지직, 삑. 흉내 낸 것은 끝의 삑이 없고 길게 늘어진다 */
    radio(mine: boolean, fake: boolean): void {
      const vol = mine ? 0.12 : 0.26, len = fake ? 0.85 : 0.2;
      noise("bandpass", 1900, 1500, 1.1, 0, len, { vol, wet: 0.1 }, 0.01);
      if (fake) whisper({ vol: 0.07, wet: 0.5 }, 4);
      else tone("square", 1180, 1180, len, 0.07, { vol: vol * 0.22, wet: 0.1 });
    },
    /** 갇힌 사람이 안에서 두드린다 */
    knock(near: number, pan: number): void {
      for (const d of [0, 0.17, 0.34]) {
        const o: Out = { vol: 0.5 * near ** 1.2, pan, far: (1 - near) * 0.8, wet: 0.6 };
        tone("sine", 150, 82, d, 0.12, o);
        noise("bandpass", 420, 260, 2, d, 0.08, o);
      }
    },
    /** 못 박힌 판자를 뜯는다 */
    pry(): void { creak(1.1, 300, { vol: 0.2, wet: 0.5 }); thud({ vol: 0.3, wet: 0.5 }, 120); },
    /** 어디선가 친구가 잡혔다: 짧은 비명이 뚝 끊기고 문이 쾅 */
    friendCaught(pan: number, near: number): void {
      const o: Out = { vol: 0.12 + 0.2 * near, pan, far: 0.55 * (1 - near), wet: 1.1 };
      for (const f of [540, 548, 1090]) tone("sawtooth", f, f * 1.5, 0, 0.5, { ...o, vol: o.vol * 0.5 }, 0.04);
      noise("bandpass", 1500, 2300, 2.4, 0.02, 0.45, o, 0.05);
      tone("sine", 92, 40, 0.62, 0.4, { ...o, vol: o.vol * 3 });
      noise("lowpass", 700, 160, 0.7, 0.62, 0.2, { ...o, vol: o.vol * 2.4 });
    },
    // ---------- 학교 (school-*) ----------
    /** 구두 굽: 다가오는 동안만 또각또각 */
    heel(near: number, pan: number, fast: boolean): void {
      const o: Out = { vol: (fast ? 0.5 : 0.36) * near ** 1.5, pan, far: (1 - near) * 0.75, wet: 0.7 };
      tone("sine", 410, 190, 0, 0.05, o, 0.002);
      noise("bandpass", 2300, 1300, 2.4, 0, 0.035, { ...o, vol: o.vol * 1.3 }, 0.002);
      noise("bandpass", 1500, 900, 2.4, 0.075, 0.03, { ...o, vol: o.vol * 0.55 }, 0.002);
    },
    /** 바로 뒤에 서 있다: 들이켜는 숨과 낮은 울림 */
    behind(): void {
      noise("bandpass", 900, 2600, 2.2, 0, 0.34, { vol: 0.75, wet: 0.35 }, 0.26);
      for (const f of [233, 247, 494]) tone("sawtooth", f, f * 0.97, 0.3, 1.2, { vol: 0.1, wet: 0.8 }, 0.02);
      thud({ vol: 0.7, wet: 0.5 }, 70);
    },
    /** 피아노 건반 (0~4). 조금 틀어진 소리 */
    note(i: number, vol = 0.6, pan = 0): void {
      const f = [A3, C4, D4, E4, GS3][i % 5] ?? A3;
      for (const [k, v] of [[1, 0.5], [2.01, 0.2], [3.02, 0.08], [1.012, 0.24]]) tone("triangle", f * k, f * k * 0.997, 0, 1.5, { vol: vol * v, pan, wet: 0.8 }, 0.004);
      noise("lowpass", 900, 300, 1, 0, 0.04, { vol: vol * 0.16, pan });
    },
    /** 의자를 끌어 앉는 소리 */
    sit(near: number, pan: number): void {
      noise("bandpass", 540, 720, 7, 0, 0.42, { vol: 0.5 * near + 0.05, pan, far: 1 - near, wet: 0.9 }, 0.06);
      creak(0.3, 460, { vol: 0.14 * near + 0.02, pan, wet: 0.8 });
      thud({ vol: 0.16 * near, pan, far: 1 - near, wet: 0.7 }, 120);
    },
    /** 벽시계가 친다 */
    strike(near: number, pan: number): void {
      for (const d of [0, 0.9]) for (const [f, v] of [[392, 0.2], [784.6, 0.09], [1178, 0.05]]) tone("sine", f, f * 0.996, d, 1.8, { vol: v * near, pan, wet: 0.9 }, 0.004);
    },
    /** 수업 종: 음이 처지며 늘어진다 */
    chime(): void {
      [440, 349.2, 392, 261.6, 261.6, 392, 440, 349.2].forEach((f, i) => {
        const d = i * 0.52 + (i > 3 ? 0.4 : 0), slack = 1 - i * 0.012;
        for (const [k, v] of [[1, 0.2], [2, 0.06], [2.76, 0.04]]) tone("sine", f * k * slack, f * k * slack * 0.985, d, 1.7, { vol: v, wet: 1.1 }, 0.008);
      });
      tone("sawtooth", 58, 41, 0, 4.4, { vol: 0.18, wet: 0.7 }, 1.4);
    },
    /** 방송 스피커: 잡음 사이로 누군가 숨을 쉰다 */
    speaker(near: number, pan: number): void {
      noise("bandpass", 1700, 1400, 1.4, 0, 2.4, { vol: 0.16 * near, pan, wet: 0.7 }, 0.03);
      tone("square", 2080, 2080, 0, 0.09, { vol: 0.03 * near, pan, wet: 0.7 });
      whisper({ vol: 0.12 * near, pan, wet: 1 }, 5);
    },
    exit(): void {
      creak(0.9, 260, { vol: 0.2, wet: 0.5 });
      thud({ vol: 0.4, wet: 0.6 }, 80);
      noise("bandpass", 500, 900, 0.8, 0.5, 3.4, { vol: 0.22, wet: 0.2 }, 1.2);
    },
  };
}
