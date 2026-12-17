export const campfire = {
  fireB: new URL("./campfire/sticks.wav",import.meta.url),
  pops: new URL("./campfire/pops.wav",import.meta.url),
}

// 파도가 부서지는 소리와 뒤늦게 빠지는 포말을 서로 다른 대역으로 섞는다.
export function shore(rate: number) {
  const data = new Float32Array(rate * 32)
  let low = 0, mid = 0, foam = 0
  let swell = 0, wash = 0
  for (let i = 0; i < data.length; i++) {
    if (i % 120 === 0) {
      const t = i / rate
      swell = wash = 0
      for (const [peak, strength] of [[3,1],[10,.64],[15.8,.88],[24.6,1.12],[29,.48]]) {
        const d = (t - peak + 48) % 32 - 16
        swell += strength * Math.exp(-((d / (d < 0 ? 1.45 : 2.3)) ** 2))
        wash += strength * Math.exp(-(((d - .92) / 1.6) ** 2))
      }
      // 작은 파도는 그대로 두고 크게 부서지는 마루와 뒤따르는 포말만 누른다.
      swell -= .42 * Math.max(0, swell - .4) ** 2
      wash -= .5 * Math.max(0, wash - .4) ** 2
    }
    const white = Math.random() * 2 - 1
    low += .034 * (white - low)
    mid += .16 * (white - mid)
    foam += .58 * (white - foam)
    data[i] = low * (.14 + .51 * swell) + (mid - low) * (.026 + .11 * swell)
      + (foam - mid) * (.006 + .058 * wash)
  }
  return data
}

// 루프와 다른 간격으로 실제 불티 샘플을 섞고 정지할 때 예약된 소리도 정리한다.
export function scatterPops(context: AudioContext, loop: AudioBufferSourceNode, gain: GainNode, samples: AudioBuffer) {
  let next: AudioBufferSourceNode
  function schedule() {
    if (context.state === "closed") return
    next = context.createBufferSource()
    next.buffer = samples
    next.connect(gain)
    next.onended = schedule
    next.start(context.currentTime+1.3+Math.random()*3.4,Math.floor(Math.random()*4)*.25,.25)
  }
  schedule()
  loop.onended = () => {
    next.onended = null
    next.stop()
  }
}
