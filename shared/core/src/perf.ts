/**
 * 개발용 프레임 시간 표시: 개발 서버에서 F2 를 누르면 켜지고 다시 누르면 꺼진다. 화면 왼쪽 위에 한 프레임이 얼마나 걸리는지와 오래 걸린 구간을 보여 준다.
 * 안 켜면 아무것도 재지 않는다 (출시판에는 키도 안 단다). 기준은 한 프레임 16.7ms (1초 60장).
 * - 간격: 프레임 사이 실제 시간 (브라우저가 그림을 화면에 내는 시간까지). 이게 16.7ms를 넘으면 끊겨 보인다
 * - JS: 우리 코드가 쓴 시간. 간격이 긴데 JS가 짧으면 그리기 명령 자체(그림 크기·효과)가 무거운 것
 * - 낼 수 있는 장: 1000 / JS. 간격은 모니터 주기(60·144·240Hz)에 묶이니, 모니터 한도와 상관없이 우리 코드가 1초에 몇 장까지 되는지 본다 (그래픽 칩이 칠하는 시간은 빠진다)
 * - 구간: lap(이름)으로 나눈 시간. 나머지는 구간 밖 (움직임·판정 등)
 */
/** 켜고 끄는 키 */
const KEY = "F2";
let on = false;
let hooked = false;
/** 지금 재고 있나 */
export const perfOn = (): boolean => on;

/** 개발 서버에서만 켜고 끄는 키를 단다 (한 번만) */
export function perfKey(): void {
  if (hooked || !import.meta.env.DEV) return;
  hooked = true;
  addEventListener("keydown", (e) => {
    if (e.key !== KEY || e.repeat) return;
    e.preventDefault();
    on = !on;
    reset();
    if (!on) perfStop();
  });
}

/** 숫자를 새로 보여 주는 간격 (ms): 매 프레임 바꾸면 그것도 일이다 */
const SHOW_MS = 500;
/** 이보다 긴 간격은 세지 않는다 (ms): 탭이 뒤로 가 멈췄던 것 */
const SKIP_GAP = 1000;

const sums = new Map<string, number>();
let cur: string | null = null;
let curAt = 0;
let frames = 0;
let gapSum = 0;
let gapMax = 0;
let jsSum = 0;
let jsMax = 0;
let shownAt = 0;
let el: HTMLElement | null = null;

/** 구간 나누기: 앞 구간을 닫고 name 구간을 연다 (null: 닫기만) */
export function lap(name: string | null): void {
  if (!on) return;
  const now = performance.now();
  if (cur) sums.set(cur, (sums.get(cur) ?? 0) + now - curAt);
  cur = name;
  curAt = now;
}

/** startLoop 이 부른다: 한 프레임 끝 (gap: 앞 프레임과의 간격, js: 이번 프레임에 쓴 시간, ms) */
export function frameDone(gap: number, js: number, now: number): void {
  lap(null);
  if (gap > SKIP_GAP) return;
  frames++;
  gapSum += gap;
  gapMax = Math.max(gapMax, gap);
  jsSum += js;
  jsMax = Math.max(jsMax, js);
  if (now - shownAt < SHOW_MS) return;
  shownAt = now;
  show();
  reset();
}

function reset() {
  sums.clear();
  cur = null;
  frames = gapSum = gapMax = jsSum = jsMax = 0;
}

const ms = (v: number) => v.toFixed(1);
/** 한 장에 v ms 걸리면 1초에 낼 수 있는 장 수 (모니터 주기와 상관없이, 그래픽 칩이 칠하는 시간은 빠진다) */
const fps = (v: number) => (v > 0 ? Math.round(1000 / v) : "∞");

function show() {
  if (!frames) return;
  if (!el) {
    el = document.createElement("div");
    el.style.cssText =
      "position:fixed;left:4px;top:64px;max-width:calc(100vw - 64px);z-index:9999;pointer-events:none;white-space:pre-wrap;padding:4px 6px;border-radius:6px;" +
      "background:rgba(0,0,0,0.6);color:#fff;font:11px/1.35 ui-monospace,monospace";
    document.body.append(el);
  }
  const gap = gapSum / frames;
  const js = jsSum / frames;
  const parts = [...sums].map(([k, v]) => [k, v / frames] as const).sort((a, b) => b[1] - a[1]);
  const rest = js - parts.reduce((n, [, v]) => n + v, 0);
  el.style.color = gap > 17.5 ? "#ffb3b3" : "#fff";
  el.textContent =
    `간격 ${ms(gap)}ms (최대 ${ms(gapMax)}) · 화면 ${Math.round(1000 / gap)}장 (모니터 한도)\n` +
    `JS ${ms(js)}ms (최대 ${ms(jsMax)}) · 낼 수 있는 ${fps(js)}장 (느릴 때 ${fps(jsMax)}장)\n` +
    [...parts.map(([k, v]) => `${k} ${ms(v)}`), `나머지 ${ms(Math.max(0, rest))}`].join(" · ");
}

/** 루프가 멈추거나 껐다: 표시를 치운다 */
export function perfStop(): void {
  el?.remove();
  el = null;
}
