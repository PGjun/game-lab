import { stepCount, type Cue } from "./soundCues"

export const variants = [
  ["grass","잔디 A · 폭신한 풀밭","芝生 A・やわらかな芝"],
  ["grass","잔디 B · 풀잎 스침","芝生 B・葉ずれ"],
  ["sand","모래 A · 고운 모래","砂 A・細かな砂"],
  ["sand","모래 B · 젖은 백사장","砂 B・濡れた砂浜"],
] as const

// 완만하게 시작하고 끝나는 마찰음. 두 필터의 차이로 날카로운 고역을 줄인다.
function texture(data: Float32Array, rate: number) {
  return (at: number, seconds: number, gain: number, band: number, peak: number) => {
    let high=0, low=0
    const offset=Math.round(at*rate)
    const count=Math.round(seconds*rate)
    for (let i=0;i<count;i++) {
      const u=i/count
      const env=Math.sin(Math.PI*.5*(u<peak ? u/peak : (1-u)/(1-peak)))
      high+=band*(2*Math.random()-1-high)
      low+=band*.24*(high-low)
      data[(offset+i)%data.length]+=gain*env*env*(high-low)
    }
  }
}

// 낚싯대와 잠자리채가 공기를 가르는 짧은 바람. 끝에서 고역부터 가라앉는다.
export function softSwing(rate: number) {
  const data = new Float32Array(Math.ceil(.24*rate))
  const air = texture(data,rate)
  air(0,.23,.22,.052,.42)
  air(.026,.126,.058,.125,.55)
  let low = 0
  for (let i=0;i<data.length;i++) {
    low += .22*(data[i]-low)
    data[i] = low
  }
  return data
}

// 최고 속도에서는 약 184ms마다 착지한다. 다음 발까지 적어도 80ms를 비운다.
export function groundStep(surface: "grass" | "sand" | "snow", fast: boolean, rate: number) {
  const stretch = fast ? 1 : 1.55
  const data = new Float32Array(Math.ceil(.104*stretch*rate))
  const noise = texture(data,rate)
  const shade = .94 + Math.random()*.12
  function layer(start: number, length: number, gain: number, band: number, peak: number) {
    noise(start*stretch,length*stretch,gain,band*shade,peak)
  }
  if (surface === "grass") {
    // 발바닥에 눌린 풀과 옆으로 살짝 벌어지는 잎.
    layer(0,.078,.154,.048,.33)
    layer(.015,.043,.027,.13,.42)
    layer(.038,.052,.037,.075,.27)
  } else if (surface === "snow") {
    // 눈이 눌리며 뭉치는 두 구간에 작은 결정이 부서지는 소리를 겹친다.
    layer(0,.094,.129,.056,.41)
    layer(.031,.069,.055,.142,.38)
    for (const center of [.026,.057]) {
      for (let i=0;i<12;i++) {
        layer(center+.019*Math.random(),.006+.011*Math.random(),.023,.24,.32)
      }
    }
  } else {
    // 짧게 파이는 모래 위로 작은 알갱이가 흩어진다.
    layer(0,.062,.114,.064,.35)
    layer(.022,.075,.047,.112,.31)
    for (let i=0;i<10;i++) {
      const t = Math.random()
      layer(.023+.052*t,.009+.013*Math.random(),.015*(1-.65*t),.19,.4)
    }
  }
  // 고역의 거친 결을 부드럽게 하고 끝부분을 무음으로 마무리한다.
  let smooth = 0
  for (let i=0;i<data.length;i++) {
    smooth += .36*(data[i]-smooth)
    data[i] = smooth
  }
  return data
}

export function trialSteps(cue: Cue, variant: number, rate: number, singleStep=false) {
  const interval=cue[4]!
  const data=new Float32Array(Math.round((singleStep ? .36 : cue[3])*rate))
  const brush=texture(data,rate)
  const speed=interval/.36
  for (let i=0;i<(singleStep ? 1 : stepCount);i++) {
    const at=(singleStep ? .032 : .12)+i*interval
    const weight=(i%2 ? .85 : 1)*(.93+.14*Math.random())
    const len=speed*(.93+.14*Math.random())
    if (variant===0) {
      brush(at-.02,.147*len,.093*weight,.055,.27)
      brush(at+.024*len,.116*len,.027*weight,.16,.46)
    } else if (variant===1) {
      brush(at-.03,.112*len,.06*weight,.072,.45)
      for (let j=0;j<5;j++) {
        brush(at+Math.random()*.093*len,.075*len,.019*weight,.16+Math.random()*.13,.46)
      }
    } else if (variant===2) {
      brush(at-.02,.13*len,.082*weight,.075,.3)
      brush(at+.052*len,.207*len,.039*weight,.19,.35)
      for (let j=0;j<16;j++) brush(at+(.077+Math.random()*.12)*len,.022*len,.009,.31,.35)
    } else {
      brush(at-.016,.1*len,.119*weight,.063,.29)
      brush(at+.092*len,.122*len,.063*weight,.108,.68)
      brush(at+.16*len,.062*len,.026*weight,.23,.25)
    }
  }
  const gain = [1.65,1.85,1.38,1.28][variant]
  for (let i=0;i<data.length;i++) data[i]*=gain
  return data
}

// 먼바다에서는 파도가 깨지는 대신 긴 너울과 뱃전에 닿는 작은 물결만 겹친다.
export function openSea(rate: number) {
  const data = new Float32Array(18*rate)
  const wash = texture(data,rate)
  for (let i=0;i<12;i++) {
    wash(i*1.5,4.9,.117,.038,.53)
    wash(i*1.5+.34,3.2,.026,.14,.6)
  }
  for (const t of [.62,3.51,5.77,9.4,13.3,16.1]) {
    wash(t,.96,.058,.085,.26)
    wash(t+.22,1.42,.03,.21,.31)
    for (let j=0;j<9;j++) wash(t+.16+Math.random()*.75,.084,.014,.35,.33)
  }
  return data
}
