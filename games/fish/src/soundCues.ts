import { effect, parts } from "./soundEffects"

function footsteps(key: "grass" | "sand" | "snow" | "deck", ko: string, ja: string) {
  return [
    [key, ko+" · 보통 걸음", ja+"・歩き", 2.4, .36],
    [key, ko+" · 빠른 걸음", ja+"・早歩き", 1.6, .23],
  ] as const
}

export const groups = [
  ["환경음", "環境音", [
    ["fireA","모닥불 A · 잔잔한 불길","焚き火 A・穏やかな炎",10],
    ["fireB","모닥불 B · 가까운 장작","焚き火 B・近くの薪",10],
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

export function synthCue([action,,,duration,interval]: Cue, rate: number, singleStep = false) {
  const key = action==="chest" ? "open" : action==="chestClose" ? "close" : action
  const data = new Float32Array(Math.round((singleStep ? .36 : duration)*rate))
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
    case "grass": case "snow": case "sand": case "deck":
      if (!interval) break
      for (let i=0;i<(singleStep ? 1 : stepCount);i++) {
        const at=(singleStep ? .032 : .12)+i*interval, weight=i%2 ? .84 : 1
        const fast=interval<.3
        const contact=fast ? .7 : 1
        if (key==="deck") {
          tone(at,131+i%2*9,.14*weight,.23*contact,-14)
          tone(at,296+random()*15,.066,.108*contact)
          brush(at,.059*contact,.18,.35,.08)
          tone(at+.054*contact,198,.046,.11*contact)
        } else if (key==="sand") {
          // 발바닥이 닿을 때 낮게 눌리고, 발끝에서 고운 모래가 뒤로 쓸린다.
          brush(at-.018,.125*contact,.19*weight,.083,.26)
          brush(at+.012,.215*contact,.087*weight,.21,.4)
          brush(at+.088*contact,.17*contact,fast ? .067 : .052,.35,.28)
        } else {
          tone(at,96+random()*16,.039*weight,.14*contact,-24)
          const snow=key==="snow"
          brush(at-.032,(snow ? .29 : .14)*contact,.115*weight,snow ? .18 : .33,.23)
          for (let j=0;j<(snow?52:12);j++) {
            brush(at+random()**2*(snow ? .21 : .115)*contact,(snow ? .011 : .038)*contact,snow ? .018 : .027,snow ? .44 : .28)
          }
          if (!snow) brush(at+.084*contact,.095*contact,.035,.46,.48)
        }
      }
      break
    case "net": case "bug":
      brush(0,.28,.31,.18,.53)
      brush(.046,.21,.16,.67,.57)
      brush(.18,.14,.105,.41,.12)
      tone(.19,203,.07,.095,-52)
      if (key==="bug") data.set(effect(true,rate,parts.length-1),Math.round(bugCatch*rate))
      break
    case "water":
      brush(.12,.58,.13,.37,.45)
      for (let i=0;i<62;i++) {
        const at=.17+random()*.49
        brush(at,.044,.074,.69)
        tone(at,480+random()*1050,.026,.039,350)
      }
      break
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
