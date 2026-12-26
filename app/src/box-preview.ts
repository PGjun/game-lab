import { mountIcons } from "@party/ui";
import "../../games/fish/src/style.css";
import "./style.css";
import { ChevronLeft, Coins } from "lucide";
import { BOX_LOOKS, boxCanvas } from "../../games/fish/src/boxart";
import { BOX_KINDS, BOX_ODDS, MONEY_BOX } from "../../games/fish/src/boxes";
import { createBoxSound } from "../../games/fish/src/boxsound";
import { createBoxOpener } from "../../games/fish/src/boxui";
import { freshSave, openBox } from "../../games/fish/src/economy";

/** 랜덤 상자 시안: 게임의 여는 장면(boxui.ts) 그대로, 서버 대신 이 페이지가 게임 규칙(openBox)으로 뽑는다 (저장 없음) */
const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
mountIcons(document.body, { ChevronLeft, Coins });

let ac: AudioContext | null = null;
const synth = {
  tone(freq: number, delay: number, len: number, vol: number, type: OscillatorType = "triangle") {
    ac ??= new AudioContext();
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    const at = ac.currentTime + delay;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.005);
    g.gain.linearRampToValueAtTime(0, at + len);
    o.connect(g).connect(ac.destination);
    o.start(at);
    o.stop(at + len + 0.02);
  },
  noise() {},
};

const save = freshSave();
save.boxes[MONEY_BOX] = 99;
const force = $<HTMLSelectElement>("#force");
force.append(new Option("확률대로", ""), ...BOX_ODDS.map(([c, p]) => new Option(`${c.toLocaleString("ko")}냥 (${p}%)`, String(c))));
/** 고른 돈이 나오는 자리의 숫자 */
const pickOf = (coins: number) => BOX_ODDS.slice(0, BOX_ODDS.findIndex(([c]) => c === coins)).reduce((a, [, p]) => a + p, 0) / 100;
const opener = createBoxOpener($(".g-fish"), save, createBoxSound(synth), (kind) => {
  // 서버 흉내: 조금 늦게 준다
  window.setTimeout(() => {
    const before = save.coins;
    const coins = openBox(save, kind, () => (force.value ? pickOf(Number(force.value)) : Math.random()))!;
    save.coins = before;
    opener.got(coins);
    save.coins = before + coins;
    opener.refresh();
  }, 120);
});
$("#open").onclick = () => opener.open(MONEY_BOX);
$("#looks").append(...Array.from({ length: BOX_LOOKS }, (_, i) => {
  const f = document.createElement("figure");
  f.append(boxCanvas(i, 130, 104, 1.6), boxCanvas(i, 44, 32, 0.5), BOX_KINDS[i]?.name.ko ?? "꾸미기 상자 (나중에)");
  return f;
}));

const frame = (ms: number) => {
  $("#coins").textContent = (opener.shownCoins() ?? save.coins).toLocaleString("ko");
  opener.frame(ms);
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
