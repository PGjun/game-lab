import { openSea } from "../../games/fish/src/soundTextures"
import { campfire, scatterPops, shore } from "../../games/fish/src/ambience"
import { townVolume } from "@party/ui"
import { getLang } from "@party/ui/lang"
import { groups, stepGain, synthCue, type Cue } from "../../games/fish/src/soundCues"
import { drawCue, previewWalk } from "./sound-cue-scene"
import { effect, parts, pickupSequence } from "../../games/fish/src/soundEffects"
import { drawScene } from "./sound-scene"
import { campTitle } from "./camp-title"

const rate = 24000
const ja = getLang() === "ja"
const main = document.querySelector("main")!
const canvas = document.querySelector("canvas")!
const ctx = canvas.getContext("2d")!
const label = document.querySelector("output")!
const title = document.querySelector("h1")!
if (ja) {
  document.documentElement.lang = "ja"
  document.title = title.textContent = "アワータウンのサウンド"
  main.querySelector("a")!.textContent = "← テスト一覧"
}
main.querySelector("small")!.textContent = ja
  ? "ゲーム内の音量で始まります。ここでの変更は保存されません。↻ は繰り返し再生します。"
  : "게임 설정 음량으로 시작해요. 여기서 바꾼 음량은 저장되지 않아요. ↻ 표시는 반복 재생돼요."

type Channel = "music" | "ambience" | "effects" | "ui"
type Slot = "music" | "coast" | "ambient" | "action"
type Clip = {
  name: string
  draw: (time: number) => void
  make: () => Float32Array | readonly [Float32Array, Float32Array]
  slot?: Slot
  volume?: number
  fire?: boolean
  wide?: boolean
  shared?: string
}
type Playing = {
  button: HTMLButtonElement
  clip: Clip
  start: number
  source: AudioBufferSourceNode
  gain: GainNode
}
const active = new Map<Slot,Playing>()
const levels = townVolume()
const buses = new Map<Channel,GainNode>()
const cache = new Map<Clip | string,AudioBuffer>()
let context: AudioContext
let frame = 0
let request = 0
let pops: AudioBuffer | undefined

function showScene() {
  cancelAnimationFrame(frame)
  const scene = [...active.values()].pop()
  label.textContent = scene?.clip.name ?? title.textContent
  function paint() {
    if (!scene) return drawScene(0,0)
    scene.clip.draw(context.currentTime-scene.start)
    frame = requestAnimationFrame(paint)
  }
  paint()
}

function pressed(button: HTMLButtonElement, loop: boolean, on: boolean) {
  button.setAttribute("aria-pressed",String(on))
  button.querySelector("span")!.textContent = on ? "■" : loop ? "↻" : "▶"
}

async function recording(url: URL) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(response.statusText)
  return context.decodeAudioData(await response.arrayBuffer())
}

async function play(button: HTMLButtonElement, clip: Clip, channel: Channel) {
  context ??= new AudioContext()
  void context.resume()
  let bus = buses.get(channel)
  if (!bus) {
    bus = context.createGain()
    bus.gain.value = levels[channel]
    bus.connect(context.destination)
    buses.set(channel,bus)
  }
  const slot = clip.slot ?? "action"
  const loop = slot !== "action"
  const token = slot === "ambient" ? ++request : 0
  const old = active.get(slot)
  if (old) {
    active.delete(slot)
    pressed(old.button,loop,false)
    const fade = loop ? .32 : .025
    old.gain.gain.setTargetAtTime(0,context.currentTime,fade)
    old.source.stop(context.currentTime+fade*7)
    showScene()
    if (old.button === button) return
  }
  const cacheKey = clip.shared ?? clip
  let buffer = cache.get(cacheKey)
  if (!buffer) {
    if (clip.fire) {
      try {
        const loaded = await Promise.all([recording(campfire.fireB),recording(campfire.pops)])
        if (token !== request) return
        buffer = loaded[0]
        pops = loaded[1]
      } catch {
        if (token === request) label.textContent = ja ? "録音を読み込めませんでした" : "녹음을 불러오지 못했어요"
        return
      }
    } else {
      const data = clip.make()
      const channels = data instanceof Float32Array ? [data] : data
      buffer = context.createBuffer(channels.length,channels[0].length,rate)
      channels.forEach((samples,i)=>buffer!.getChannelData(i).set(samples))
    }
    cache.set(cacheKey,buffer)
  }
  const source = context.createBufferSource()
  source.buffer = buffer
  source.loop = loop
  const gain = context.createGain()
  gain.gain.value = loop ? 0 : 1
  source.connect(gain).connect(bus)
  clip.draw(0)
  const start = context.currentTime
  if (loop) gain.gain.setTargetAtTime(clip.volume ?? 1,start,.35)
  source.start(start)
  if (clip.fire && pops) scatterPops(context,source,gain,pops)
  active.set(slot,{button,clip,start,source,gain})
  pressed(button,loop,true)
  if (!loop) source.onended = () => {
    if (active.get(slot)?.source !== source) return
    active.delete(slot)
    pressed(button,false,false)
    showScene()
  }
  showScene()
}

function section(channel: Channel, name: string) {
  const header = document.createElement("div")
  header.className = "controls"
  const heading = document.createElement("h2")
  heading.textContent = name
  const control = document.createElement("label")
  const slider = document.createElement("input")
  slider.type = "range"
  slider.setAttribute("aria-label",name)
  slider.value = String(Math.round(levels[channel]*100))
  const value = document.createElement("span")
  value.textContent = slider.value+"%"
  slider.oninput = () => {
    value.textContent = slider.value+"%"
    levels[channel] = slider.valueAsNumber/100
    buses.get(channel)?.gain.setTargetAtTime(levels[channel],context.currentTime,.02)
  }
  control.append(slider,value)
  header.append(heading,control)
  main.append(header)
  return (subtitle?: string) => {
    if (subtitle) {
      const h = document.createElement("h3")
      h.textContent = subtitle
      main.append(h)
    }
    const grid = document.createElement("div")
    grid.className = "tests"
    main.append(grid)
    return (clip: Clip) => {
      const button = document.createElement("button")
      if (clip.wide) button.className = "wide"
      const text = document.createElement("strong")
      text.textContent = clip.name
      button.append(document.createElement("span"),text)
      pressed(button,!!clip.slot,false)
      button.onclick = () => play(button,clip,channel)
      grid.append(button)
    }
  }
}

function renderCue(cue: Cue) {
  const interval = cue[4]
  if (!interval) return synthCue(cue,rate)
  const walk = previewWalk(interval,cue[3])
  const data = new Float32Array(Math.round(cue[3]*rate))
  const deck = cue[0] === "deck"
  const steps = Array.from({length: deck ? 1 : 4},()=>synthCue(cue,rate))
  for (let i=0;i<walk.count;i+=2) {
    const step = steps[Math.floor(Math.random()*steps.length)]
    const offset = Math.round((.12+i*walk.interval)*rate)
    const gain = stepGain(deck,interval === .23 ? 1 : 0)
    for (let j=0;j<step.length && offset+j<data.length;j++) data[offset+j]+=step[j]*gain
  }
  return data
}

function item(cue: Cue): Clip {
  return {name:cue[ja ? 2 : 1],draw:t=>drawCue(ctx,cue,t),make:()=>renderCue(cue)}
}

const [environment,steps,gather,ui] = groups
const [fire,boat] = environment[2]
const music = section("music",ja ? "BGM" : "배경음악")(ja ? "タイトル曲の試聴 · 32秒" : "타이틀곡 시안 · 32초")
music({name:ja ? "焚き火のそばの空席" : "모닥불 옆 빈자리",slot:"music",wide:true,
  draw:t=>drawScene(0,t),make:()=>campTitle(rate)})
const ambience = section("ambience",environment[ja ? 1 : 0])()
ambience({name:ja ? "海岸の波" : "해안가 파도",slot:"coast",volume:.48,draw:t=>drawScene(5,t),make:()=>[shore(rate),shore(rate)]})
ambience({name:ja ? "穏やかな沖合" : "잔잔한 먼바다",slot:"coast",volume:.48,
  draw:t=>drawCue(ctx,boat,t,!active.has("ambient") || !!active.get("ambient")?.clip.fire),make:()=>[openSea(rate),openSea(rate)]})
ambience({...item(boat),slot:"ambient",volume:.55})
ambience({...item(fire),slot:"ambient",fire:true})

const effects = section("effects",ja ? "効果音" : "효과음")
const fish = effects(ja ? "釣り" : "낚시")
fish({name:ja ? "釣り · 投げてから捕獲まで" : "낚시 한 판 · 던지기부터 포획까지",wide:true,draw:t=>drawScene(2,t),make:()=>effect(true,rate)})
const partNames = ["投げる","ポチャン","最初のアタリ","二度目のアタリ","本アタリ","合わせ","巻き取り","捕獲"]
parts.forEach((part,i)=>fish({name:ja ? partNames[i] : part.name,
  draw:t=>drawScene(2,t+part.start),make:()=>effect(true,rate,i)}))
const walk = effects(steps[ja ? 1 : 0])
for (const cue of steps[2]) walk(item(cue))
const collect = effects(gather[ja ? 1 : 0])
collect({name:ja ? "拾う" : "줍기",draw:t=>drawScene(3,t),make:()=>effect(false,rate)})
collect({name:ja ? "拾う → 捕獲" : "줍기 → 포획",draw:t=>drawScene(4,t),make:()=>pickupSequence(rate)})
for (const cue of gather[2]) collect(item(cue))
const controls = section("ui",ja ? "操作音" : "UI 소리")()
for (const cue of ui[2]) {
  const key = cue[0]
  const shared = key === "open" || key === "chest" || key === "shop" ? "click" : key
  controls({...item(cue),shared})
}

new ResizeObserver(() => {
  canvas.width = canvas.clientWidth*devicePixelRatio
  canvas.height = canvas.clientHeight*devicePixelRatio
  showScene()
}).observe(canvas)
