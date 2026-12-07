import { RotateCcw, Star, Timer, Trophy } from "lucide";
import { mountIcons } from "@party/ui";
import "./style.css";

/** 게임 화면 DOM (캔버스, HUD, 알림판, 행동 버튼, 결과 창) */
export function buildView(root: HTMLElement) {
  root.classList.add("g-dodge");
  root.innerHTML = `
    <canvas class="stage"></canvas>
    <div class="pad pad-l" hidden></div>
    <div class="pad pad-r" hidden></div>
    <div class="hud">
      <div class="pill hearts"></div>
      <div class="pill time"><i data-icon="timer"></i><span class="time-num">30</span></div>
      <div class="pill score"><i data-icon="star"></i><span class="score-num">0</span></div>
    </div>
    <div class="banner" hidden>
      <span class="banner-icon"></span>
      <b class="banner-text"></b>
      <span class="banner-num"></span>
    </div>
    <div class="actions"></div>
    <section class="overlay under final" hidden>
      <div class="panel result">
        <div class="result-icon"><i data-icon="trophy"></i></div>
        <h2 class="final-title"></h2>
        <div class="row final-scores">
          <div class="pill fs" style="--c: var(--pink)"><span class="dot"></span><i data-icon="star"></i><span class="fs-num"></span></div>
          <div class="pill fs" style="--c: var(--sky)"><span class="dot"></span><i data-icon="star"></i><span class="fs-num"></span></div>
        </div>
        <button class="btn again"><i data-icon="rotate-ccw"></i><span data-t="again"></span></button>
      </div>
    </section>`;
  mountIcons(root, { RotateCcw, Star, Timer, Trophy });
  const q = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  return {
    canvas: q<HTMLCanvasElement>(".stage"),
    padL: q(".pad-l"),
    padR: q(".pad-r"),
    hearts: q(".hearts"),
    time: q(".time-num"),
    score: q(".score-num"),
    banner: q(".banner"),
    bannerIcon: q(".banner-icon"),
    bannerText: q(".banner-text"),
    bannerNum: q(".banner-num"),
    actions: q(".actions"),
    final: q(".final"),
    finalTitle: q(".final-title"),
    finalScores: [...root.querySelectorAll<HTMLElement>(".fs")],
    again: q<HTMLButtonElement>(".again"),
  };
}

export type DodgeView = ReturnType<typeof buildView>;
