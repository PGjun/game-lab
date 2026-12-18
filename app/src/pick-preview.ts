import { drawFind } from "../../games/fish/src/findart";
import { drawKid } from "../../games/fish/src/kid";
import { heldPose, holdItem } from "../../games/fish/src/sprites";

/**
 * 줍기 모션 시안: 걸어와 멈춤 → 쪼그려 앉음 → 손을 뻗어 집음 → 일어남 → 게임처럼 손에 들어 올려 보여 줌.
 * 실제 게임 시간(초) 기준, 빠르기로 늦춰 볼 수 있다
 */
const canvas = document.querySelector("canvas")!;
const ctx = canvas.getContext("2d")!;
const item = document.querySelector<HTMLSelectElement>("#item")!;
const speed = document.querySelector<HTMLSelectElement>("#speed")!;
const S = 3;
const W = canvas.width / S;
const H = canvas.height / S;
const SPOT = { x: W / 2, y: H * 0.72 };
const ITEM = { x: SPOT.x + 13, y: SPOT.y + 15 };

/** 구간 (초): 걸어옴 · 앉음 · 집음 · 일어남 · 들어 올려 보여 줌 (게임의 포획물 들기와 같음) · 쉼 */
const WALK = 1;
const DOWN = 0.18;
const GRAB = 0.22;
const UP = 0.2;
const HOLD = 2.8;
const REST = 0.9;
const ALL = WALK + DOWN + GRAB + UP + HOLD + REST;

const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
let clock = 0;
let last = performance.now();

function frame(now: number) {
  clock += ((now - last) / 1000) * Number(speed.value);
  last = now;
  const t = clock % ALL;
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.fillStyle = "#cfe39b";
  ctx.fillRect(0, 0, W, H);

  // 걸어옴
  const walkK = Math.min(1, t / WALK);
  const x = SPOT.x - 50 * (1 - ease(walkK));
  let crouch = 0;
  let reach = 0;
  let held = false;
  let hold = -1;
  let k = t - WALK;
  if (k >= 0) {
    if (k < DOWN) crouch = ease(k / DOWN);
    else if ((k -= DOWN) < GRAB) {
      crouch = 1;
      reach = ease(Math.min(1, k / (GRAB * 0.6)));
      held = k > GRAB * 0.6;
    } else if ((k -= GRAB) < UP) {
      crouch = 1 - ease(k / UP);
      reach = 1 - ease(k / UP);
      held = true;
    } else if ((k -= UP) < HOLD) hold = k;
  }

  const sp = Number(item.value);
  const pos = { x, y: SPOT.y };
  // 바닥에 있는 것 (집기 전)
  if (!held && hold < 0) drawFind(ctx, sp, ITEM.x, ITEM.y, 9);
  const walking = walkK < 1;
  const shown = hold >= 0 ? { ...holdItem({ sp, size: 9, find: true }, HOLD), left: HOLD - hold } : null;
  const heldItem = shown ? heldPose(ctx, pos, shown, "system-ui, sans-serif", false) : undefined;
  drawKid(ctx, pos, 2, clock, {
    heldItem,
    look: heldItem ? { x: 0.8, y: -0.8 } : { x: crouch > 0.3 ? 0.6 : walking ? 1 : 0.3, y: crouch > 0.3 ? 0.9 : 0.2 },
    hair: 1, eye: 0, blush: 0, shape: 0, outfit: -1, hat: -1,
    step: x * 0.18, stride: walking ? 1 : 0,
    crouch, reach,
  });
  // 손에 든 것 (오른손 자리)
  if (held) {
    const hx = x + 11 + reach * 2;
    const ty = SPOT.y + 16 - 21 + 8 * crouch;
    const hy = ty + 11 + reach * (8 - 8 * crouch);
    drawFind(ctx, sp, hx, hy, 9);
  }
  requestAnimationFrame(frame);
}
document.querySelector("#again")!.addEventListener("click", () => (clock = 0));
requestAnimationFrame(frame);
