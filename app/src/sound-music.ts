// 두 곡 모두 마지막 음의 잔향을 첫 마디에 이어 붙인다.
export function quietSong(tide: boolean, rate: number) {
  const beat = 60 / (tide ? 48 : 52)
  const bar = beat * (tide ? 3 : 4)
  const length = Math.round(16 * bar * rate)
  const left = new Float32Array(length)
  const right = new Float32Array(length)
  type Voice = "felt" | "strings" | "reed"
  const samples = new Map<string,Float32Array>()

  function note(at: number, midi: number, volume: number, voice: Voice, pan: number) {
    const key = voice + midi
    let sample = samples.get(key)
    if (!sample) {
      const w = 2*Math.PI*440*2**((midi-69)/12)
      const bow = voice === "strings"
      const felt = voice === "felt"
      const seconds = bow ? 7 : felt ? 4.8 : 3.6
      sample = new Float32Array(Math.round(rate*seconds))
      for (let i=0;i<sample.length;i++) {
        const t=i/rate
        const p=w*t
        const attack=1-Math.exp(-t/(bow ? .64 : felt ? .021 : .095))
        const tail=Math.min(1,(seconds-t)/.48)
        const env=attack*tail*Math.exp(-t*(bow ? .45 : felt ? 1.28 : 1.04))
        const core=Math.sin(p)+.28*Math.sin(p*1.0016)
        const color=bow ? .21*Math.sin(p*2.002)+.081*Math.sin(p*3.001) :
          felt ? (.27*Math.sin(p*2.0007)+.09*Math.sin(p*3.002))*Math.exp(-2.6*t) :
            .145*Math.sin(p*3)*Math.exp(-t)
        sample[i]=env*(core+color)
      }
      samples.set(key,sample)
    }
    const offset=Math.round(at*rate)
    for (let i=0;i<sample.length;i++) {
      const k=(offset+i)%length
      const v=volume*sample[i]
      left[k]+=v*(1-pan)
      right[k]+=v*(1+pan)
    }
  }

  // 낮잠: 낮은 피아노가 두세 음씩 주고받고, 네 마디마다 한 번씩 쉰다.
  // 물결: 현의 화음이 겹쳐 바뀌는 동안 짧은 나무 관악기 음색이 가끔 들어온다.
  const chords = tide ? [
    [45,52,59,61],[45,54,59,62],[44,52,59,64],[42,52,57,61],
    [38,54,57,64],[40,52,56,62],[45,52,57,61],[45,52,59,64],
    [47,54,57,62],[44,52,56,59],[42,49,57,64],[40,52,57,61],
    [38,50,57,61],[37,52,57,61],[35,50,54,61],[40,52,57,59],
  ] : [
    [43,54,59,62],[42,54,57,62],[40,55,59,62],[36,52,55,62],
    [45,52,55,60],[38,54,60,64],[43,50,59,62],[43,52,57,59],
    [36,55,59,64],[47,54,57,62],[45,52,55,60],[38,52,57,60],
    [40,55,59,62],[36,52,59,62],[45,52,55,59],[38,50,55,57],
  ]
  const melody = tide ? [
    [], [[1,66]], [[.5,64],[2,61]], [],
    [[1.5,57]], [[0,59]], [[.5,61]], [],
    [[.5,62],[2,66]], [[1,64]], [], [[1,61]],
    [[.5,59],[1.5,57]], [], [[1,54]], [],
  ] : [
    [[1.5,64],[2.5,62]], [[.5,57],[2,59]], [[1,55]], [],
    [[.5,60],[1.5,64],[3,67]], [[1,66],[2.5,64]], [[.5,62]], [],
    [[2,59],[3,60]], [[.5,62],[2.5,57]], [[1,55],[2,52]], [],
    [[.5,59],[2,62]], [[1.5,64],[2.5,59]], [[1,57]], [],
  ]
  chords.forEach(([bass,a,b,c],i)=>{
    const start=i*bar
    if (tide) {
      note(start,bass,.055,"strings",0)
      note(start+.12,a,.038,"strings",-.23)
      note(start+.32,b,.032,"strings",.2)
      note(start+.62,c,.028,"strings",.11)
      if (i%4===3) note(start+beat, b,.033,"felt",-.13)
    } else {
      note(start,bass,.053,"felt",-.1)
      note(start+.08,a,.034,"felt",-.22)
      note(start+beat*(i%2 ? 1.5 : .51),b,.031,"felt",.21)
      note(start+beat*2.02,c,.027,"felt",.08)
      note(start+.15,a,.023,"strings",.14)
    }
    for (const [pos,n] of melody[i]) {
      note(start+pos*beat+.045,n,tide ? .039 : .051,tide ? "reed" : "felt",.09)
    }
  })
  // 짧고 약한 반사음으로 소리의 모서리만 풀어 준다.
  const dryL=left.slice(), dryR=right.slice()
  for (const [delay,level] of [[.073,.12],[.139,.08],[.227,.046]]) {
    const offset=Math.round(delay*rate)
    for (let i=0;i<length;i++) {
      const k=(i+offset)%length
      left[k]+=dryR[i]*level
      right[k]+=dryL[i]*level
    }
  }
  return [left,right]
}
