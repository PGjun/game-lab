import { groundStep, softSwing } from "./soundTextures"
import { effect, parts } from "./soundEffects"

function footsteps(key: "grass" | "sand" | "snow" | "deck", ko: string, ja: string) {
  return [
    [key, ko+" · 보통 걸음", ja+"・歩き", 2.4, .36],
    [key, ko+" · 빠른 걸음", ja+"・早歩き", 1.6, .23],
  ] as const
}

export const groups = [
  ["환경음", "環境音", [
    ["fireB","모닥불","焚き火",10],
    ["boat","배가 가르는 물살","船の引き波",8],
  ]],
  ["발소리", "足音", [
    ...footsteps("grass","잔디","芝生"),
    ...footsteps("sand","모래","砂"),
    ...footsteps("snow","눈","雪"),
    ...footsteps("deck","나무 데크","桟橋"),
  ]],
  ["채집·텃밭", "採集・畑", [
    ["net","잠자리채 휘두르기","虫あみ",.65], ["bug","잠자리채 → 포획","虫あみ → 捕獲",2.88],
    ["water","물뿌리개","じょうろ",1], ["plant","씨앗 심기","種まき",1],
    ["harvest","수확","収穫",1.2],
  ]],
  ["UI·알림", "操作・通知", [
    ["open","가방 열기","かばんを開く",.75], ["close","가방 닫기","かばんを閉じる",.75],
    ["click","버튼 클릭","ボタン",.48], ["buy","구매","購入",.8], ["sell","판매","売却",.8],
    ["notice","공통 알림 · 도감 등록·자랑","共通通知・図鑑・自慢",1.45],
    ["chest","상자 열기","箱を開く",.75], ["chestClose","상자 닫기","箱を閉じる",.75],
  ]],
] as const
export type Cue = typeof groups[number][2][number]
export const stepCount = 6
export const bugCatch = .6

export function stepGain(deck: boolean, pace: number) {
  const strength = 1 + .12*(Math.random()+Math.random()-1)
  return deck ? strength : strength*(1-.12*pace)
}

export function synthCue([action,,,duration,interval]: Cue, rate: number) {
  const key = action==="chest" ? "open" : action==="chestClose" ? "close" : action
  const fast = interval === .23
  if (key === "grass" || key === "sand" || key === "snow") {
    const step = groundStep(key,fast,rate)
    for (let i=0;i<step.length;i++) step[i]*=1.1
    return step
  }
  const data = new Float32Array(Math.round((interval ? .36 : duration)*rate))
  function add(start: number, length: number, sample: (t: number,u: number)=>number) {
    const offset = Math.round(start*rate)
    for (let i=0; i<length*rate; i++) {
      const t=i/rate
      data[(offset+i)%data.length] += sample(t,t/length)*Math.min(1,t*1600,(length-t)*140)
    }
  }
  function tone(at: number, hz: number, amp: number, len: number, glide=0) {
    add(at,len,(t,u)=>amp*Math.sin(2*Math.PI*t*(hz+glide*u*.5))*Math.exp(-5*u))
  }
  // 빠른 필터와 느린 필터의 차이로 마찰음의 대역을 좁힌다.
  function brush(at: number, len: number, amp: number, cutoff: number, attack=.2) {
    let fast=0, slow=0
    add(at,len,(_,u)=>{
      fast += cutoff*(Math.random()*2-1-fast)
      slow += cutoff*.14*(fast-slow)
      const env = u<attack ? u/attack : (1-u)/(1-attack)
      return amp*(fast-slow)*env*env
    })
  }
  const random = Math.random
  switch (key) {
    case "boat":
      for (let i=0;i<40;i++) {
        const at=i*.2, crest=.7+.3*Math.sin(i*Math.PI/5)
        brush(at,1.24,.265,.046,.45)
        brush(at,.68,.075*crest,.25,.35)
        for (let j=0;j<6;j++) brush(at+random()*.2,.072,.036*crest,.48)
      }
      break
    case "deck": {
      const contact = fast ? .7 : 1
      tone(.032,131,.14,.23*contact,-14)
      tone(.032,296+random()*15,.066,.108*contact)
      brush(.032,.059*contact,.18,.35,.08)
      tone(.032+.054*contact,198,.046,.11*contact)
      for (let i=0;i<data.length;i++) data[i]*=.65
      break
    }
    case "net": case "bug":
      data.set(softSwing(rate))
      if (key==="bug") data.set(effect(true,rate,parts.length-1),Math.round(bugCatch*rate))
      break
    case "water": {
      // 물뿌리개가 기울면 여러 구멍에서 물이 쏟아지고, 잠시 뒤 흙에 닿는다.
      let stream=0, spray=0, low=0
      add(.12,.56,(t,u)=>{
        const flow=Math.min(1,t/.085,(.56-t)/.14)
        const white=random()*2-1
        stream+=.068*(white-stream)
        spray+=.31*(white-spray)
        low+=.019*(stream-low)
        return .75*flow*(.19*(stream-low)+.058*(spray-stream))*(.94+.06*Math.sin(28*u))
      })
      // 작은 물방울은 부드럽게 부서지고, 큰 방울만 짧게 울린다.
      function patter(at: number, size: number) {
        brush(at,.018+.026*size,.045+.061*size,.26+.22*random(),.16)
        if (size<.62) return
        const hz=(340+random()*470)/size
        add(at+.002,.034+.029*size,(t,u)=>
          .052*size*Math.exp(-5*u)*Math.sin(2*Math.PI*hz*t*(1+.24*u)))
      }
      for (let i=0;i<120;i++) {
        const at=.18+.49*random()
        patter(at,random()*Math.min(1,(at-.16)/.105,(.7-at)/.115))
      }
      patter(.684,.88)
      patter(.733,.69)
      patter(.815,.43)
      break
    }
    case "plant": case "harvest":
      brush(.12,.26,.17,.22,.66)
      if (key==="plant") {
        for (let i=0;i<4;i++) tone(.24+i*.036,420+i*37,.054,.044)
        brush(.36,.24,.14,.33)
      } else {
        brush(.26,.16,.19,.52,.48)
        tone(.34,189,.16,.16,530)
        brush(.39,.25,.12,.39)
      }
      break
    case "open": case "close":
      for (let i=0;i<10;i++) brush(.012*i,.021,.06,key==="open"?.22+i*.033:.55-i*.033)
      brush(0,.18,.087,.29,.41)
      tone(.104,key==="open"?348:232,.061,.12,key==="open"?120:-60)
      break
    case "click":
      brush(0,.026,.066,.5,.1)
      tone(0,422,.067,.057,-85)
      break
    case "buy": case "sell":
      tone(0,key==="buy"?660:494,.057,.115)
      tone(.064,key==="buy"?494:740,.055,.16)
      break
    case "notice":
      add(0,.39,(t,u)=>.061*(1-Math.exp(-135*t))*Math.exp(-5*u)*
        (Math.sin(2*Math.PI*587*t)+.46*Math.sin(2*Math.PI*880*t)))
      break
  }
  return data
}
