import { openSea, trialSteps, variants } from "../../games/fish/src/soundTextures"
import { campfire, scatterPops, shore } from "../../games/fish/src/ambience"
import { quietSong } from "./sound-music"
import { getLang } from "@party/ui/lang"
import { groups, synthCue, type Cue } from "../../games/fish/src/soundCues"
import { drawCue, previewWalk } from "./sound-cue-scene"
import { effect, parts, pickupSequence, splashPart } from "../../games/fish/src/soundEffects"
import { drawScene } from "./sound-scene"

const rate = 24000
const tau = 2 * Math.PI

function render(id: number) {
  if (id === 4) return pickupSequence(rate)
  if (id === 2 || id === 3) return effect(id === 2, rate)
  const evening = id === 1
  const beat = 60 / (evening ? 54 : 64)
  const bar = beat * (evening ? 4 : 3)
  const data = new Float32Array(Math.round(rate * 12 * bar))
  // 마디를 넘는 잔향은 다음 반복의 첫 부분에 겹친다.
  function layer(start: number, length: number, sample: (t: number) => number) {
    const offset = Math.round(start * rate)
    for (let i = 0; i < rate * length; i++) {
      const t = i / rate
      data[(offset + i) % data.length] += sample(t) * Math.min(1, (length - t) * 40)
    }
  }

  // 낮은 3박자 기타 왈츠, 저녁은 4박자 건반과 숨이 섞인 관악기
  const harmony = evening ? [
    [39,55,62,65],[43,58,62,65],[41,56,60,63],[46,56,60,62],
    [39,55,58,62],[36,55,58,63],[32,55,60,63],[37,53,59,63],
    [43,53,58,62],[36,52,58,62],[41,51,56,60],[34,53,56,62],
  ] : [
    [41,57,60,64],[45,55,60,64],[46,57,62,65],[48,58,62,67],
    [41,55,57,64],[38,53,57,60],[43,53,58,62],[36,52,58,62],
    [46,53,57,62],[45,55,61,64],[43,53,58,65],[36,55,58,64],
  ]
  // 위치(박), 음높이, 길이(박)
  const phrases = evening ? [
    [[1.5,70,1],[2.5,67,1.4]], [[.5,65,2.5]], [[1,60,1],[2,63,1.6]], [],
    [[0,62,1.5],[2,65,.5],[2.5,67,1]], [[0,63,2.6]], [[2,60,.8],[3,62,.7]], [[0,65,2]],
    [[1,58,1],[2,62,1]], [[0,64,1.6],[2,67,1.6]], [[0,68,1],[1,65,2]], [[.5,62,1.7]],
  ] : [
    [[.5,69,1],[1.5,67,.5],[2,64,1]], [[1,60,1.6]], [[0,62,1],[1,65,1.8]], [[1.5,67,.5],[2,70,.8]],
    [[0,69,2]], [[1,65,.6],[2,64,.8]], [[0,62,1.5],[2,58,1]], [],
    [[.5,65,.5],[1,69,1],[2,72,.8]], [[0,73,1],[1.5,69,1]], [[0,70,1],[1,67,1.5]], [[.5,64,1]],
  ]
  function play(start: number, note: number, duration: number, gain: number, wind = false) {
    const w = tau * 440 * 2 ** ((note - 69) / 12)
    let breath = 0
    layer(start, duration + .55, t => {
      const phase = w*t + .09*Math.sin(29*t) * Math.min(t,1)
      const release = Math.exp(-Math.max(0,t-duration)*10)
      if (wind) {
        breath += .24*(Math.random()*2 - 1 - breath)
        return gain * release * (1-Math.exp(-14*t)) * (.93+.07*Math.cos(8*t))
          * (Math.sin(phase)+.14*Math.sin(phase*2)+.065*breath)
      }
      const attack = 1 - Math.exp(-(evening ? 36 : 110)*t)
      const body = Math.sin(phase) + .27*Math.sin(phase*1.002)
      const edge = .32*Math.sin(phase*2.001) + .16*Math.sin(phase*3.004)
      return gain*attack*release*Math.exp(-(evening ? .83 : 1.45)*t)
        * (body + edge*Math.exp(-4*t))
    })
  }
  harmony.forEach(([bass,...chord], i) => {
    const start = i*bar
    play(start, bass, bar*.79, .115)
    chord.forEach((n,j) => {
      const offset = evening ? .07*j : .96+.026*j
      play(start+offset*beat, n, beat*(evening ? 3 : .8), .047)
      if (!evening && i%3 !== 1) play(start+2.04*beat+j*.018,n,.46,.026)
    })
    if (evening) play(start+beat*2.55,chord[i%3]+12,1.6,.038)
    for (const [pos,n,len] of phrases[i]) {
      play(start+pos*beat+.036,n,len*beat,evening ? .085 : .124,evening)
    }
  })
  return data
}

const slider = document.querySelector('input')!
const sea = document.querySelector<HTMLInputElement>('#sea')!
const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tests > button:not([data-song])'))
const fullCount = buttons.length
const panel = document.querySelector('.parts')!
for (const part of parts) {
  const button = document.createElement('button')
  const name = document.createElement('strong')
  name.textContent = part.name
  button.append('▶ ', name)
  panel.append(button)
  buttons.push(button)
}
const ja = getLang() === "ja"
const cues = new Map<number,Cue>()
const trials = new Map<number,number>()
function previewCue(cue: Cue, variant: number | undefined, rate: number) {
  const interval = cue[4]
  if (!interval) return synthCue(cue,rate)
  // 애니메이션의 착지 시점은 유지하고 두 걸음마다 한 번만 재생한다.
  const data = new Float32Array(Math.round(cue[3]*rate))
  const walk = previewWalk(interval,cue[3])
  for (let i=0; i<walk.count; i+=2) {
    const step = variant === undefined ? synthCue(cue,rate,true) : trialSteps(cue,variant,rate,true)
    const offset = Math.round((.12+i*walk.interval-.032)*rate)
    for (let j=0; j<step.length && offset+j<data.length; j++) data[offset+j]+=step[j]
  }
  return data
}
const canvasContext = document.querySelector("canvas")!.getContext("2d")!
for (const [ko,title,items] of groups) {
  const heading = document.createElement("h2")
  heading.textContent = ja ? title : ko
  const grid = document.createElement("div")
  grid.className = "tests cue-grid"
  if (items[0].length === 5) grid.classList.add("footsteps")
  function addCue(cue: Cue, variant?: number) {
    const button = document.createElement("button")
    const name = document.createElement("strong")
    name.textContent = ja ? cue[2] : cue[1]
    if (variant !== undefined) {
      trials.set(buttons.length,variant)
      const speed = cue[4] === .36 ? (ja ? "歩き" : "보통") : (ja ? "早歩き" : "빠름")
      name.textContent = variants[variant][ja ? 2 : 1] + " · " + speed
    }
    const play = document.createElement("span")
    play.textContent = "▶"
    if (cue[0]==="fireA" || cue[0]==="fireB" || cue[0]==="boat") {
      button.setAttribute("aria-pressed","false")
      play.textContent = "↻"
    }
    button.append(play,name)
    grid.append(button)
    cues.set(buttons.length,cue)
    buttons.push(button)
  }
  for (const cue of items) {
    addCue(cue)
    if (cue[4] !== .23) continue
    variants.forEach(([surface],index) => {
      if (surface !== cue[0]) return
      for (const step of items) if (step[0] === surface) addCue(step,index)
    })
  }
  document.querySelector("main")!.append(heading,grid)
}
const boatCue = [...cues.values()].find(c => c[0] === "boat")!
const newSongs = Array.from(document.querySelectorAll<HTMLButtonElement>("button[data-song]"))
const musicButtons = [...buttons.slice(0,2), ...newSongs]
buttons.push(...newSongs)

function paintScene(id: number, elapsed: number) {
  if (id === 6) {
    const moving = cues.get(scenes.get(3)?.id ?? -1)?.[0] === "boat"
    return drawCue(canvasContext, boatCue, elapsed, !moving)
  }
  const song = buttons[id].dataset.song
  if (song) return drawScene(song==="tide" ? 1 : 0,elapsed)
  const cue = cues.get(id)
  const part = parts[id-fullCount]
  if (cue) drawCue(canvasContext,cue,elapsed)
  else drawScene(part ? 2 : id, elapsed+(part?.start ?? 0))
}
let context: AudioContext
let output: GainNode
let coast: GainNode
const buffers: AudioBuffer[] = []
const options = document.querySelectorAll<HTMLButtonElement>('.splashes button')
const splashes = Array.from(options, (_,i) => effect(true, rate, splashPart, i))
const splashId = fullCount + splashPart
let selected = 0
options.forEach((option,i) => {
  option.onclick = () => {
    options[selected].setAttribute('aria-pressed','false')
    selected = i
    option.setAttribute('aria-pressed','true')
    buttons[splashId].click()
  }
})
const active: {source: AudioBufferSourceNode, gain: GainNode}[] = []

slider.oninput = () => output?.gain.setTargetAtTime(slider.valueAsNumber / 100, context.currentTime, .015)
sea.oninput = () => coast?.gain.setTargetAtTime(sea.valueAsNumber / 100, context.currentTime, .04)
const recordings = {
  fireA: new URL("./campfire/embers.wav",import.meta.url),
  ...campfire,
}
async function loadRecording(url: URL) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(response.statusText)
  return context.decodeAudioData(await response.arrayBuffer())
}
let pops: AudioBuffer | undefined
let ambientRequest = 0

buttons.forEach((button, id) => {
  button.onclick = async () => {
    if (!context) {
      context = new AudioContext()
      output = context.createGain()
      output.gain.value = slider.valueAsNumber / 100
      output.connect(context.destination)
      coast = context.createGain()
      coast.gain.value = sea.valueAsNumber / 100
      coast.connect(output)
    }
    void context.resume()
    const part = parts[id-fullCount]
    const cue = cues.get(id)
    const ambient = !!cue && button.hasAttribute("aria-pressed")
    const waves = id === 5 || id === 6
    const song = button.dataset.song
    const loop = musicButtons.includes(button) || waves || ambient
    const slot = ambient ? 3 : waves ? 2 : loop ? 0 : 1
    if (ambient) {
      const request = ++ambientRequest
      const key = cue[0]
      if ((key==="fireA" || key==="fireB") && !buffers[id]) {
        try {
          const [loopBuffer, samples] = await Promise.all([
            loadRecording(recordings[key]), pops ?? loadRecording(recordings.pops),
          ])
          buffers[id] = loopBuffer
          pops = samples
        } catch {
          if (request===ambientRequest) label.textContent = ja ? "録音を読み込めませんでした" : "녹음을 불러오지 못했어요"
          return
        }
        if (request!==ambientRequest) return
      }
    }
    const previous = active[slot]
    if (previous) {
      previous.gain.gain.setTargetAtTime(0, context.currentTime, .035)
      previous.source.stop(context.currentTime + .2)
    }
    if (loop) {
      const stop = button.getAttribute('aria-pressed') === 'true'
      const peers = ambient ? buttons.filter(b => b.closest(".cue-grid") && b.hasAttribute("aria-pressed")) : waves ? buttons.slice(5,7) : musicButtons
      for (const b of peers) {
        const playing = b === button && !stop
        b.setAttribute('aria-pressed', String(playing))
        b.querySelector('span')!.textContent = ambient ? (playing ? "■" : "↻") : playing ? '■ 정지' : '▶ 재생'
      }
      if (stop) return clearScene(slot)
    }
    // 가방과 상자는 같은 버퍼를 써서 마찰음까지 동일하게 들린다.
    const shared = cue?.[0] === "chest" ? "open" : cue?.[0] === "chestClose" ? "close" : null
    const audioId = shared ? [...cues].find(([,item]) => item[0] === shared)![0] : id
    if (song && !buffers[audioId]) {
      const channels = quietSong(song==="tide",rate)
      const buffer = context.createBuffer(2,channels[0].length,rate)
      channels.forEach((channel,i)=>buffer.getChannelData(i).set(channel))
      buffers[audioId] = buffer
    }
    if (!buffers[audioId]) {
      const variant = trials.get(id)
      const water = id === 6 ? openSea : shore
      const data = cue ? previewCue(cue,variant,rate) :
        waves ? water(rate) : part ? effect(true, rate, id-fullCount) : render(id)
      buffers[audioId] = context.createBuffer(waves ? 2 : 1, data.length, rate)
      buffers[audioId].getChannelData(0).set(data)
      if (waves) buffers[audioId].getChannelData(1).set(water(rate))
    }
    // 전체 재생에서도 선택한 시안의 동일한 파형을 사용한다.
    if (id === 2 || id === splashId) {
      const offset = id === 2 ? Math.round(parts[splashPart].start * rate) : 0
      buffers[audioId].getChannelData(0).set(splashes[selected],offset)
    }
    const source = context.createBufferSource()
    source.buffer = buffers[audioId]
    source.loop = loop
    const gain = context.createGain()
    const fire = cue?.[0]==="fireA" || cue?.[0]==="fireB"
    if (waves || fire) {
      gain.gain.value = 0
      gain.gain.setTargetAtTime(1, context.currentTime, .4)
    }
    source.connect(gain).connect(waves ? coast : output)
    paintScene(id,0) // 처음 방문한 지형을 그린 뒤 오디오 시계를 시작한다.
    const start = context.currentTime
    source.start(start)
    if (pops && fire) scatterPops(context,source,gain,pops)
    scenes.set(slot, { id, start })
    if (!loop) {
      document.querySelector('button.playing')?.classList.remove('playing')
      button.classList.add('playing')
      source.onended = () => {
        if (active[slot].source !== source) return
        button.classList.remove('playing')
        clearScene(slot)
      }
    }
    showScene()
    active[slot] = {source, gain}
  }
})

const scenes = new Map<number, { id: number, start: number }>()
const canvas = document.querySelector("canvas")!
const label = document.querySelector("output")!
let frame = 0

function clearScene(slot: number) {
  scenes.delete(slot)
  showScene()
}

function showScene() {
  cancelAnimationFrame(frame)
  const scene = [...scenes.values()].sort((a,b) => b.start-a.start)[0]
  label.textContent = scene ? buttons[scene.id].querySelector("strong")!.textContent : document.querySelector("h1")!.textContent
  function paint() {
    paintScene(scene?.id ?? 0, scene ? context.currentTime-scene.start : 0)
    if (scene) frame = requestAnimationFrame(paint)
  }
  paint()
}

new ResizeObserver(() => {
  const scale = Math.min(devicePixelRatio,2)
  canvas.width = canvas.clientWidth*scale
  canvas.height = canvas.clientHeight*scale
  showScene()
}).observe(canvas)
