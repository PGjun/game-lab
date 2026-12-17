import { PICK_TIME } from "./crowd"
import { CAST_TIME } from "./fishing"

// 소리와 찌의 움직임은 같은 초 단위 시각을 사용한다.
export const fishing = {
  splash: CAST_TIME, taps: [1.58, 2.3], bite: 3.02, hook: 3.52, catch: 4.32, end: 6.6,
}

export const parts = [
  { name: "찌 던지기", start: 0, length: fishing.splash },
  { name: "퐁당", start: fishing.splash, length: .85 },
  { name: "첫 입질", start: fishing.taps[0], length: .55 },
  { name: "두 번째 입질", start: fishing.taps[1], length: .55 },
  { name: "본입질", start: fishing.bite, length: fishing.hook-fishing.bite },
  { name: "챔질", start: fishing.hook, length: .5 },
  { name: "릴 감기", start: fishing.hook+.07, length: .73 },
  { name: "포획", start: fishing.catch, length: fishing.end-fishing.catch },
]

export const pickupTime = .312
export const pickupEnd = PICK_TIME + fishing.end - fishing.catch

export function pickupSequence(rate: number) {
  const data = new Float32Array(Math.round(rate*pickupEnd))
  data.set(effect(false,rate))
  data.set(effect(true,rate,parts.length-1),Math.round(rate*PICK_TIME))
  return data
}

export const splashPart = 1

export function effect(fish: boolean, rate: number, part?: number, variant = 0) {
  const data = new Float32Array(Math.round(rate * (fish ? fishing.end : .85)))
  function mix(at: number, duration: number, sample: (t: number, u: number) => number) {
    const offset = Math.round(at*rate)
    for (let i=0; i<duration*rate; i++) {
      const t = i/rate
      data[offset+i] += sample(t,t/duration) * Math.min(1,t*800,(duration-t)*60)
    }
  }

  // 두 저역 필터의 차이로 바람, 물보라, 릴의 마찰음을 만든다.
  function rush(at: number, duration: number, level: number, from: number, to: number) {
    let fast = 0, slow = 0
    mix(at,duration,(_,u) => {
      const noise = Math.random()*2-1
      const k = from+(to-from)*u
      fast += k*(noise-fast)
      slow += k*.19*(fast-slow)
      return (fast-slow)*level*Math.sin(Math.PI*u)**2
    })
  }
  function ring(at: number, hz: number, level: number, life: number, attack=.008) {
    mix(at,life,(t,u) => level*(1-Math.exp(-t/attack))*Math.exp(-5*u)*Math.sin(2*Math.PI*hz*t))
  }
  function castSplash(at: number) {
    // 물방울마다 공명 주파수가 올라가다 안정되는 속도와 감쇠를 다르게 둔다.
    function drop(delay: number, hz: number, gain: number, life: number, rise: number) {
      mix(at+delay,life,(t,u) => {
        const cycles = hz*(t + rise*(t + .024*Math.expm1(-t/.024)))
        return gain*Math.sin(2*Math.PI*cycles)*Math.exp(-6*u)
      })
    }
    if (variant === 0) {
      // 가벼운 찌 하나가 수면을 뚫는 짧고 둥근 소리
      rush(at,.062,.21,.54,.12)
      drop(.009,365,.26,.17,.68)
      drop(.038,740,.063,.10,.28)
      rush(at+.025,.15,.085,.32,.06)
    } else if (variant === 1) {
      // 수면 아래로 깊게 잠긴 뒤 공기가 한 번 더 빠져나온다.
      rush(at,.12,.32,.25,.055)
      drop(.006,148,.29,.27,.48)
      drop(.083,268,.17,.24,.69)
      rush(at+.095,.23,.11,.17,.035)
      drop(.218,620,.05,.12,.23)
    } else {
      // 얕게 퍼지는 잔물보라와 불규칙하게 떨어지는 작은 물방울
      rush(at,.074,.32,.72,.22)
      rush(at+.018,.26,.22,.36,.055)
      drop(.013,305,.15,.115,.23)
      for (let i=0; i<34; i++) {
        const delay = .024+.36*Math.random()**2
        drop(delay,470+Math.random()*1450,.046*(1-delay*2),.04+Math.random()*.07,.16)
      }
    }
  }
  if (fish) {
    const { splash,taps,bite,hook,catch: landed } = fishing
    // 챔질과 릴처럼 시간이 겹치는 소리도 개별 재생할 수 있게 분리한다.
    const sounds = [
      () => {
        rush(0,.29,.31,.09,.72)
        ring(.015,192,.12,.16)
      },
      () => castSplash(splash),
      ...taps.map((at,i) => () => {
        ring(at,390-i*65,.14,.15,.002)
        rush(at,.085,.12,.42,.12)
      }),
      () => {
        // 찌가 급히 잠기는 저음과 뒤늦게 올라오는 공기 방울
        rush(bite,.105,.32,.46,.08)
        mix(bite,.22,(t,u) => .26*Math.exp(-6*u)*Math.sin(2*Math.PI*(122*t+2.8*(1-Math.exp(-48*t)))))
        rush(bite+.046,.24,.17,.22,.045)
        for (const [delay,hz,level] of [[.072,325,.125],[.126,525,.074],[.197,680,.038]]) {
          mix(bite+delay,.132,(t,u) => level*Math.exp(-6*u)*Math.sin(2*Math.PI*hz*t*(1+1.9*t)))
        }
      },
      () => {
        // 낚싯대가 휘며 줄이 팽팽해지는 순간과 수면에서 튀는 물
        rush(hook,.145,.35,.08,.75)
        ring(hook+.045,176,.16,.14,.002)
        mix(hook+.056,.21,(t,u) => .095*Math.exp(-4*u)*Math.sin(2*Math.PI*(395*t+440*t*t)))
        rush(hook+.082,.086,.29,.76,.25)
        rush(hook+.112,.305,.2,.35,.055)
        for (const delay of [.16,.197,.24,.318]) rush(hook+delay,.032,.095,.62,.18)
      },
      () => {
        // 손잡이가 가속한 뒤 멎으며 톱니 간격과 마찰음이 함께 변한다.
        const start = hook+.07
        rush(start,.69,.095,.32,.14)
        for (let i=0; i<19; i++) {
          const u = i/18
          const at = start+.65*(u+.29*Math.sin(2*Math.PI*u)/(2*Math.PI))
          const force = (.68+.32*Math.sin(Math.PI*u))*(i%4 === 0 ? 1 : .76)
          rush(at,.012,.31*force,.85,.34)
          ring(at,780+90*Math.sin(i*1.7),.093*force,.033,.0008)
          ring(at+.006,312,.082*force,.046,.001)
        }
        ring(start+.665,190,.12,.063,.001)
      },
      () => {
        for (const [i,hz] of [293.66,440,554.37,659.25].entries()) {
          ring(landed+i*.074,hz,.131,1.12)
          ring(landed+i*.074,hz*2.003,.048,.32)
        }
      },
    ]
    if (part !== undefined) {
      sounds[part]()
      const { start, length } = parts[part]
      return data.slice(Math.round(start*rate),Math.round((start+length)*rate))
    }
    sounds.forEach(play => play())
  } else {
    // 모래가 쓸리고 손에 가볍게 닿는 소리
    rush(.15,.2,.12,.12,.48)
    rush(pickupTime,.056,.22,.58,.14)
    ring(pickupTime,228,.17,.13,.002)
    ring(pickupTime+.012,415,.065,.09,.003)
    rush(.37,.18,.095,.32,.08)
  }
  return data
}
