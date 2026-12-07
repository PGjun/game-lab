import { RotateCcw, Star, Trophy } from "lucide";
import { mountIcons } from "@party/ui";
import "./style.css";

/** 게임 화면 DOM (캔버스, HUD, 게임 끝 창) */
export function buildView(root: HTMLElement) {
  root.classList.add("g-rope");
  root.innerHTML = `
    <canvas class="stage"></canvas>
    <div class="hud">
      <div class="hud-left">
        <div class="pill hearts"></div>
        <div class="effects"></div>
      </div>
      <div class="pill score"><i data-icon="star"></i><span class="score-num">0</span></div>
    </div>
    <section class="overlay under over" hidden>
      <div class="panel result">
        <div class="result-icon"><i data-icon="trophy"></i></div>
        <h2 data-t="gameOver"></h2>
        <div class="result-big"><i data-icon="star"></i><span class="final">0</span></div>
        <p class="label best-line">
          <span data-t="best"></span> <span class="best">0</span>
          <span class="badge new-best" data-t="newBest" hidden></span>
        </p>
        <button class="btn again"><i data-icon="rotate-ccw"></i><span data-t="again"></span></button>
      </div>
    </section>`;
  mountIcons(root, { RotateCcw, Star, Trophy });
  const q = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  return {
    canvas: q<HTMLCanvasElement>(".stage"),
    hearts: q(".hearts"),
    effects: q(".effects"),
    score: q(".score-num"),
    over: q(".over"),
    final: q(".final"),
    best: q(".best"),
    newBest: q(".new-best"),
    again: q<HTMLButtonElement>(".again"),
  };
}

export type RopeView = ReturnType<typeof buildView>;
