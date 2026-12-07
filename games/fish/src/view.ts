import { BookOpen, Fish, RotateCcw, Trophy, X } from "lucide";
import { mountIcons } from "@party/ui";
import "./style.css";

/** 게임 화면 DOM (캔버스, HUD, 잡은 물고기 카드, 도감, 결과 창) */
export function buildView(root: HTMLElement) {
  root.classList.add("g-fish");
  root.innerHTML = `
    <canvas class="stage"></canvas>
    <div class="hud">
      <div class="pill daytime"><span class="day-icon"></span><span class="day-bar"><span class="day-fill"></span></span></div>
      <div class="pill count"><i data-icon="fish"></i><span class="count-num">0</span></div>
      <button class="icon-btn dex-btn" data-t-label="dex"><i data-icon="book-open"></i></button>
    </div>
    <div class="card" hidden>
      <div class="card-fish"></div>
      <b class="card-name"></b>
      <span class="card-size"></span>
      <div class="card-tags"></div>
    </div>
    <section class="overlay under dex-panel" hidden>
      <div class="panel">
        <button class="icon-btn panel-close dex-close"><i data-icon="x"></i></button>
        <h2 class="panel-title" data-t="dex"></h2>
        <div class="dex-grid"></div>
      </div>
    </section>
    <section class="overlay under final" hidden>
      <div class="panel result">
        <div class="result-icon"><i data-icon="trophy"></i></div>
        <h2 data-t="today"></h2>
        <div class="awards"></div>
        <button class="btn again"><i data-icon="rotate-ccw"></i><span data-t="again"></span></button>
      </div>
    </section>`;
  mountIcons(root, { BookOpen, Fish, RotateCcw, Trophy, X });
  const q = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  return {
    canvas: q<HTMLCanvasElement>(".stage"),
    dayIcon: q(".day-icon"),
    dayFill: q(".day-fill"),
    count: q(".count-num"),
    dexBtn: q<HTMLButtonElement>(".dex-btn"),
    card: q(".card"),
    cardFish: q(".card-fish"),
    cardName: q(".card-name"),
    cardSize: q(".card-size"),
    cardTags: q(".card-tags"),
    dexPanel: q(".dex-panel"),
    dexClose: q<HTMLButtonElement>(".dex-close"),
    dexGrid: q(".dex-grid"),
    final: q(".final"),
    awards: q(".awards"),
    again: q<HTMLButtonElement>(".again"),
  };
}

export type FishView = ReturnType<typeof buildView>;
