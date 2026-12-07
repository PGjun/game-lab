import {
  AIR_TIME, BIKE_HL, BIKE_HW, BIKE_Y, BOOST, DRAG, DRAG_FLAT, H, HEARTS, HIT_SLOW, HURT_INV, JUMP_CD, JUMP_MIN,
  MAX_SPEED, PEDAL_PUSH, PEDAL_SAME, PUDDLE_SLOW, READY_TIME, ROAD_L, ROAD_R, START_SPEED, STEER_SPEED, W, meters,
  type Foot, type GameEvent, type Obj, type ObjKind, type State,
} from "./types";

export function newState(game = 0): State {
  return {
    game, phase: "ready", timer: READY_TIME, x: W / 2, speed: 0, dist: 0, air: 0, jumpCd: 0, lastFoot: null,
    hearts: HEARTS, inv: 0, apples: 0, objs: [], spawnAt: 300, nextId: 1,
  };
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** 핸들: 좌우로 */
export function steer(x: number, dirX: number, dt: number): number {
  return clamp(x + dirX * STEER_SPEED * dt, ROAD_L + BIKE_HW, ROAD_R - BIKE_HW);
}

/** 페달 한 번 */
export function pedal(s: State, foot: Foot): void {
  if (s.phase !== "play") return;
  s.speed = Math.min(MAX_SPEED, s.speed + (foot === s.lastFoot ? PEDAL_SAME : PEDAL_PUSH));
  s.lastFoot = foot;
}

/** 점프 (어느 정도 빨라야 뜬다) */
export const canJump = (s: State) => s.phase === "play" && s.air <= 0 && s.jumpCd <= 0 && s.speed >= JUMP_MIN;
export function jump(s: State): void {
  if (canJump(s)) s.air = AIR_TIME;
}

/** 줄 사이 거리: 멀리 갈수록 촘촘 */
const gap = (s: State) => Math.max(140, 270 - meters(s) * 0.35);

function add(s: State, kind: ObjKind, x: number, y: number, w: number, h: number): void {
  s.objs.push({ id: s.nextId++, kind, x, y, w, h });
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const roadW = ROAD_R - ROAD_L;

/** 위에서 새 줄이 내려온다 */
function spawnRow(s: State): void {
  const y = -50;
  const r = Math.random();
  const m = meters(s);
  if (r < 0.34) {
    // 바위: 핸들로 피한다 (점프로는 못 넘음)
    const n = m > 150 && Math.random() < 0.5 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const d = rand(38, 50);
      add(s, "rock", rand(ROAD_L + d / 2, ROAD_R - d / 2), y - i * 70, d, d);
    }
  } else if (r < 0.6) {
    // 통나무: 페달로 점프 (짧은 건 핸들로 비켜도 됨)
    const full = m > 120 && Math.random() < 0.4;
    const w = full ? roadW : roadW * rand(0.45, 0.62);
    const x = full ? W / 2 : Math.random() < 0.5 ? ROAD_L + w / 2 : ROAD_R - w / 2;
    add(s, "log", x, y, w, 24);
  } else if (r < 0.75) {
    // 웅덩이: 피하거나 넘는다. 빠지면 느려짐
    const w = rand(100, 150);
    add(s, "puddle", rand(ROAD_L + w / 2, ROAD_R - w / 2), y, w, 56);
  } else if (r < 0.93) {
    // 사과 줄
    const x = rand(ROAD_L + 20, ROAD_R - 20);
    for (let i = 0; i < 3; i++) add(s, "apple", x, y - i * 42, 28, 28);
  } else {
    // 바람 발판: 밟으면 빨라짐
    add(s, "boost", rand(ROAD_L + 30, ROAD_R - 30), y, 54, 64);
  }
}

/** 자전거와 겹치나 (판정은 그림보다 조금 작게) */
function overlaps(s: State, o: Obj, shrink: number): boolean {
  return Math.abs(o.x - s.x) < (o.w / 2) * shrink + BIKE_HW && Math.abs(o.y - BIKE_Y) < (o.h / 2) * shrink + BIKE_HL;
}

/** 방장만: 한 프레임 진행 */
export function step(s: State, dt: number): GameEvent[] {
  const ev: GameEvent[] = [];
  if (s.phase === "ready") {
    s.timer -= dt;
    if (s.timer <= 0) {
      s.phase = "play";
      s.speed = START_SPEED;
    }
    return ev;
  }
  if (s.phase !== "play") return ev;

  s.speed = Math.max(0, s.speed - (s.speed * DRAG + DRAG_FLAT) * dt);
  s.dist += s.speed * dt;
  s.inv = Math.max(0, s.inv - dt);
  s.jumpCd = Math.max(0, s.jumpCd - dt);
  if (s.air > 0) {
    s.air -= dt;
    if (s.air <= 0) {
      s.air = 0;
      s.jumpCd = JUMP_CD;
      ev.push({ e: "land", x: s.x, y: BIKE_Y });
    }
  }

  moveObjs(s.objs, s.speed, dt);
  s.objs = s.objs.filter((o) => o.y - o.h / 2 < H + 20);
  while (s.dist >= s.spawnAt) {
    spawnRow(s);
    s.spawnAt += gap(s);
  }

  const onGround = s.air <= 0;
  for (const o of s.objs) {
    if (o.used) continue;
    if (o.kind === "apple") {
      if (overlaps(s, o, 1)) {
        o.used = true;
        s.apples++;
        ev.push({ e: "apple", x: o.x, y: o.y });
      }
    } else if (o.kind === "boost") {
      if (onGround && overlaps(s, o, 0.9)) {
        o.used = true;
        s.speed = Math.min(MAX_SPEED, s.speed + BOOST);
        ev.push({ e: "boost", x: o.x, y: o.y });
      }
    } else if (o.kind === "puddle") {
      if (onGround && overlaps(s, o, 0.75)) {
        o.used = true;
        s.speed *= PUDDLE_SLOW;
        ev.push({ e: "splash", x: s.x, y: BIKE_Y });
      }
    } else if ((o.kind === "rock" || onGround) && overlaps(s, o, 0.7) && s.inv <= 0) {
      // 바위는 떠 있어도 부딪힌다
      o.used = true;
      s.hearts--;
      s.inv = HURT_INV;
      s.speed *= HIT_SLOW;
      ev.push({ e: "hit", x: s.x, y: BIKE_Y - BIKE_HL });
      if (s.hearts <= 0) s.phase = "over";
    }
  }
  s.objs = s.objs.filter((o) => !(o.used && o.kind === "apple"));
  return ev;
}

/** 길 위의 것들이 내려온다 (손님도 다음 상태까지 미리 움직인다) */
export function moveObjs(objs: Obj[], speed: number, dt: number): void {
  for (const o of objs) o.y += speed * dt;
}
