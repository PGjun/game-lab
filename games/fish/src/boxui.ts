import { getLang } from "@party/ui";
import { BOX_ODDS } from "./boxes";
import { createBoxScene } from "./boxscene";
import type { BoxSound } from "./boxsound";
import { canOpenBox, type Save } from "./economy";
import { t } from "./texts";
import "./box.css";

/** 서버 답이 이만큼 안 오면 닫는다 (ms) */
const REPLY_WAIT = 5000;

/**
 * 랜덤 상자 열기 (가방 창 위를 덮는 장면): 누르면 상자가 떨어지고 서버에 묻는다 → 답이 오면 두드려 연다 (village.ts box).
 * 나온 돈은 이미 저장에 있고, 열리기 전에는 안 보인다 (HUD 도 shownCoins). 가방 창이 닫히면 같이 닫힌다.
 */
export function createBoxOpener(root: HTMLElement, save: Save, sound: BoxSound, send: (kind: number) => void) {
  const stage = document.createElement("div");
  stage.className = "box-open";
  stage.hidden = true;
  const canvas = document.createElement("canvas");
  const text = document.createElement("div");
  text.className = "box-won";
  text.setAttribute("role", "status");
  const btns = document.createElement("div");
  btns.className = "box-btns";
  const button = (cls: string, click: () => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `btn small ${cls}`;
    b.onclick = click;
    btns.append(b);
    return b;
  };
  const ok = button("ghost", close);
  const more = button("mint", () => begin(kind));
  stage.append(canvas, text, btns);
  root.append(stage);

  let kind = 0;
  /** 서버에 물어본 때 (0 = 안 기다림) · 나온 돈 · 열리기 전까지 보일 돈 (null = 지금 돈) */
  let asked = 0;
  let won = 0;
  let before: number | null = null;
  /** 열린 때 (0 = 아직, ms): 숫자가 차오른다 · 다 차오름 */
  let opened = 0;
  let done = true;
  const scene = createBoxScene(canvas, sound, () => {
    before = null;
    opened = performance.now();
    text.classList.remove("hint");
  });

  const labels = () => {
    ok.textContent = t().ok;
    more.textContent = `${t().boxMore} ×${save.boxes[kind]}`;
    more.hidden = !canOpenBox(save, kind);
    btns.classList.toggle("wait", !done);
    if (!opened) text.textContent = t().boxTap;
  };
  function begin(k: number) {
    if (!done || !canOpenBox(save, k)) return;
    kind = k;
    asked = performance.now();
    opened = 0;
    done = false;
    text.className = "box-won hint";
    stage.hidden = false;
    labels();
    scene.start(kind);
    send(kind);
  }
  function close() {
    stage.hidden = true;
    asked = 0;
    before = null;
    done = true;
    scene.stop();
  }
  stage.onclick = (e) => {
    if (!(e.target as Element).closest("button")) scene.tap(performance.now() / 1000);
  };

  return {
    open: begin,
    close,
    /** 서버가 뽑은 돈 (저장보다 먼저 온다). 그새 닫았으면 저장에만 */
    got(coins: number) {
      if (!asked) return;
      asked = 0;
      won = coins;
      before = save.coins;
      scene.set(Math.max(0, BOX_ODDS.findIndex(([c]) => c === coins)));
    },
    /** 저장·언어가 바뀔 때 */
    refresh: () => { if (!stage.hidden) labels(); },
    /** 열리기 전에는 나온 돈을 안 보인다 (아니면 null) */
    shownCoins: () => before,
    frame(ms: number) {
      if (stage.hidden) return;
      if (asked && ms - asked > REPLY_WAIT) return close();
      scene.frame(ms / 1000);
      if (!opened || done) return;
      // 큰돈일수록 조금 더 오래 차오른다
      const p = Math.min(1, (ms - opened) / (350 + BOX_ODDS.findIndex(([c]) => c === won) * 170));
      const now = `+${(p < 1 ? Math.round((won * (1 - (1 - p) ** 2)) / 10) * 10 : won).toLocaleString(getLang())}`;
      if (now !== text.textContent) {
        text.textContent = now;
        if (p < 1) sound.count();
      }
      if (p < 1) return;
      done = true;
      text.classList.add("pop");
      labels();
    },
  };
}
export type BoxOpener = ReturnType<typeof createBoxOpener>;
