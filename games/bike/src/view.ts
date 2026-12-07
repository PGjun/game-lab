import { Apple, ChevronsUp, Flag, Footprints, Gauge, RotateCcw, Star, Trophy } from "lucide";
import { mountIcons } from "@party/ui";
import "./style.css";

/** 게임 화면 DOM (캔버스, HUD, 알림판, 페달 버튼, 결과 창) */
export function buildView(root: HTMLElement) {
  root.classList.add("g-bike");
  root.innerHTML = `
    <canvas class="stage"></canvas>
    <div class="hud">
      <div class="pill hearts"></div>
      <div class="pill dist"><i data-icon="flag"></i><span class="dist-num">0</span>m</div>
      <div class="pill apples"><i data-icon="apple"></i><span class="apple-num">0</span></div>
    </div>
    <div class="pill speed"><i data-icon="gauge"></i><span class="speed-bar"><span class="speed-fill"></span></span></div>
    <div class="banner" hidden>
      <span class="banner-icon"></span>
      <b class="banner-text"></b>
      <span class="banner-num"></span>
    </div>
    <div class="pedals" hidden>
      <button class="act-btn pedal pedal-l" style="--c: var(--sky)"><i data-icon="footprints"></i></button>
      <button class="act-btn jump" style="--c: var(--apricot)"><i data-icon="chevrons-up"></i><span class="cool"></span></button>
      <button class="act-btn pedal pedal-r" style="--c: var(--sky)"><i data-icon="footprints"></i></button>
    </div>
    <section class="overlay under over" hidden>
      <div class="panel result">
        <div class="result-icon"><i data-icon="trophy"></i></div>
        <h2 data-t="over"></h2>
        <div class="result-big"><i data-icon="star"></i><span class="final">0</span></div>
        <p class="label best-line">
          <span data-t="best"></span> <span class="best">0</span>
          <span class="badge new-best" data-t="newBest" hidden></span>
        </p>
        <button class="btn again"><i data-icon="rotate-ccw"></i><span data-t="again"></span></button>
      </div>
    </section>`;
  mountIcons(root, { Apple, ChevronsUp, Flag, Footprints, Gauge, RotateCcw, Star, Trophy });
  const q = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  return {
    canvas: q<HTMLCanvasElement>(".stage"),
    hearts: q(".hearts"),
    dist: q(".dist-num"),
    apples: q(".apple-num"),
    speedFill: q(".speed-fill"),
    banner: q(".banner"),
    bannerIcon: q(".banner-icon"),
    bannerText: q(".banner-text"),
    bannerNum: q(".banner-num"),
    pedals: q(".pedals"),
    pedalL: q<HTMLButtonElement>(".pedal-l"),
    pedalR: q<HTMLButtonElement>(".pedal-r"),
    jump: q<HTMLButtonElement>(".jump"),
    jumpCool: q(".jump .cool"),
    over: q(".over"),
    final: q(".final"),
    best: q(".best"),
    newBest: q(".new-best"),
    again: q<HTMLButtonElement>(".again"),
  };
}

export type BikeView = ReturnType<typeof buildView>;
