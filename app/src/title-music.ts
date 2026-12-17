import { onTownVolumeChange, townVolume } from "@party/ui";

function start() {
  const events = new AbortController();
  const options = { signal: events.signal, capture: true };
  let worker: Worker | undefined;
  let ctx: AudioContext | undefined;
  let gain: GainNode | undefined;
  let volume = townVolume().music;

  function resume() {
    if (document.hidden || !volume) return;
    if (!ctx) {
      const audio = ctx = new AudioContext();
      const output = gain = audio.createGain();
      output.gain.value = 0;
      output.connect(audio.destination);
      worker = new Worker(new URL("./title-music.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = ({ data }: MessageEvent<[Float32Array, Float32Array]>) => {
        worker?.terminate();
        worker = undefined;
        if (events.signal.aborted) return;
        const buffer = audio.createBuffer(2, data[0].length, 24000);
        data.forEach((samples, i) => buffer.getChannelData(i).set(samples));
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(output);
        output.gain.setTargetAtTime(volume, audio.currentTime, .35);
        source.start();
      };
    }
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
  }

  // 자동 재생이 제한된 브라우저는 첫 입력에서 오디오를 다시 시작한다.
  for (const event of ["pointerdown", "pointerup", "keydown", "click"]) {
    window.addEventListener(event, resume, options);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void ctx?.suspend().catch(() => {});
    else resume();
  }, options);
  const unsubscribe = onTownVolumeChange(() => {
    const next = townVolume().music;
    if (volume === next) return;
    volume = next;
    if (ctx && !worker) gain?.gain.setTargetAtTime(volume, ctx.currentTime, .025);
    resume();
  });
  resume();
  return () => {
    events.abort();
    unsubscribe();
    worker?.terminate();
    const audio = ctx;
    if (!audio) return;
    if (worker || audio.state !== "running") {
      void audio.close();
      return;
    }
    gain?.gain.setTargetAtTime(0, audio.currentTime, .09);
    window.setTimeout(() => void audio.close(), 600);
  };
}

let stop: (() => void) | undefined;

export function titleMusic(on: boolean) {
  if (on && !stop && window.AudioContext) stop = start();
  if (!on) {
    stop?.();
    stop = undefined;
  }
}
