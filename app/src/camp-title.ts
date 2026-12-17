// 모닥불 옆 빈자리 · 6/8박자, 점4분음표 60 BPM
export function campTitle(rate: number) {
  const chords = [
    [43,50,59,62], [42,50,57,64], [40,47,55,62], [38,45,54,57],
    [36,43,52,59], [35,43,50,55], [33,40,48,55], [38,45,55,57],
    [43,50,59,62], [47,54,57,62], [48,55,59,64], [47,55,62,67],
    [45,52,55,60], [38,45,54,60], [43,50,55,59], [38,45,52,57],
  ]
  const length = rate*2*chords.length
  const left = new Float32Array(length), right = new Float32Array(length)
  const tau = 2*Math.PI
  const hz = (key: number) => 440*2**((key-69)/12)
  function mix(at: number, samples: Float32Array, gain: number, pan: number) {
    let j = Math.round(at*rate)%length
    for (const x of samples) {
      left[j] += x*gain*(1-pan)
      right[j] += x*gain*(1+pan)
      if (++j === length) j = 0
    }
  }

  // 지판 쪽에서 뜯은 줄. 높은 배음은 먼저 사라지고 두 줄의 미세한 울림만 남는다.
  const strings = new Map<number,Float32Array>()
  function pluck(at: number, key: number, gain: number, pan: number) {
    let wave = strings.get(key)
    if (!wave) {
      const freq = hz(key)
      wave = new Float32Array(Math.round(rate*(key<50 ? 2.7 : 2.15)))
      for (let i=0;i<wave.length;i++) {
        const t = i/rate
        const p = tau*freq*(t+.00024*(1-Math.exp(-33*t)))
        const decay = Math.exp(-(key<50 ? 1.95 : 2.5)*t)
        const body = .76*Math.sin(p)+.24*Math.sin(p*1.0016)
        const over = .38*Math.sin(2.001*p)+.19*Math.sin(3.004*p)+.07*Math.sin(5.009*p)
        const touch = .08*Math.sin(7.02*p)*Math.exp(-46*t)
        wave[i] = (body+over*decay+touch)*decay*(1-Math.exp(-220*t))*Math.min(1,(wave.length-i)/(rate*.09))
      }
      strings.set(key,wave)
    }
    mix(at,wave,gain,pan)
  }
  chords.forEach(([bass,mid,third,top],bar)=>{
    const start = bar*2
    pluck(start,bass,.083,-.04)
    pluck(start+.347,third,.043,-.3)
    pluck(start+.682,top,.041,.22)
    pluck(start+1.006,mid,.054,-.12)
    if (bar%4!==3) {
      pluck(start+1.367,bar%2 ? top : third,.035,.26)
      if (bar%4===0) pluck(start+1.676,mid,.026,-.22)
    } else {
      pluck(start+1.03,bar===7 ? 54 : third,.038,.24)
    }
  })

  // 두 마디씩 숨을 고르는 낮은 피리와 그 사이를 받는 기타 가락.
  const phrases = [
    [0,1,71,1.8],[0,3,69,.94],[0,4,67,1.7],[1,0,64,2.6],[1,3,62,2.1],
    [2,1,64,1],[2,2,67,1],[2,3,71,2.5],[3,0,69,3.4],
    [4,1,67,1.7],[4,3,64,1],[4,4,62,1.7],[5,0,59,2.5],[5,3,62,2.3],
    [8,1,71,1.8],[8,3,69,1],[8,4,67,1.6],[9,0,74,3],[9,3,71,1.8],
    [10,0,72,2],[10,2,71,1],[10,3,67,2.4],[11,0,64,1.9],[11,2,62,2.5],
    [12,1,64,1.8],[12,3,67,1],[12,4,69,1.6],[13,0,66,2.6],[13,3,62,2],
    [14,0,67,4.3],
  ]
  for (const [bar,beat,key,hold] of phrases) {
    const duration = hold/3+.075
    const wave = new Float32Array(Math.round(duration*rate))
    const freq = hz(key)
    for (let i=0;i<wave.length;i++) {
      const t = i/rate
      const env = Math.sin(Math.PI*.5*Math.min(1,t/.085,(duration-t)/.17))**2
      const p = tau*freq*(t+.00047*Math.exp(-26*t))+.13*Math.sin(29*t)*Math.min(1,t*3)
      wave[i] = env*(1-.26*t/duration)*(Math.sin(p)+.105*Math.sin(2*p)+.055*Math.sin(3*p))
    }
    mix(bar*2+beat/3+.018,wave,.052,.09)
  }
  for (const [bar,beat,key] of [[6,0,60],[6,2,64],[6,3,67],[6,5,71],[7,0,69],[7,3,66],
    [14,4,62],[14,5,59],[15,0,57],[15,3,62],[15,5,69]]) {
    pluck(bar*2+beat/3+.026,key,.058,.24)
  }
  // 마지막 마디의 반사음도 다음 첫 박으로 연결한다.
  const dryL = left.slice(), dryR = right.slice()
  for (const [delay,gain] of [[.043,.095],[.089,.066],[.161,.043],[.279,.029]]) {
    let j = Math.round(delay*rate)
    for (let i=0;i<length;i++) {
      left[j] += dryR[i]*gain
      right[j] += dryL[i]*gain
      if (++j===length) j=0
    }
  }
  return [left,right] as const
}
