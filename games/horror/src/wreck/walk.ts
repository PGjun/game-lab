import { move } from "./body";
import { act, letGo } from "./deeds";
import { DOLL_M, stepDoll, turnDoll } from "./doll";
import { LIFT } from "./goods";
import { enter, nookAt, stepHidden } from "./hide";
import { caged, press } from "./lift";
import { H, SLOPE, stairX, THICK } from "./map";
import { depthAt } from "./sea";
import { BODY, BREATH, emit, FLOAT, type Input, noise, type Player, REST, type Sim, take } from "./sim";

export const G = 980,
  RUN = 150,
  JUMP = 345;
/** 이보다 기울면 발이 미끄러진다 */
const SLIP = 0.11;
/** 발소리. 통신으로 늦게 듣는 친구는 노래가 멈춘 것도 그만큼 늦게 안다: 그 사이에 디딘 걸음은 봐준다 */
const tread = (s: Sim, p: Player, k: number): void => {
  if (!p.under && !(s.foe.mode === "hush" && s.foe.t < p.lag)) noise(s, p, k);
};
/** 배가 크게 출렁였다: 뛰거나 무거운 것을 끌던 사람은 넘어져 미끄러진다. 멈춰 섰거나 계단 난간을 잡았으면 버틴다 */
export function lurch(s: Sim, p: Player): void {
  if (
    p.out ||
    p.taken > 0 ||
    p.down > 0 ||
    p.nook >= 0 ||
    p.swim ||
    p.stair >= 0 ||
    !p.ground ||
    !(Math.abs(p.input.mx) > 0.7 || (p.hold && p.hold.k.m > LIFT && p.input.mx))
  )
    return;
  p.down = 1;
  letGo(s, p, "slip");
  p.vx = Math.sign(s.sea.push) * 210;
  emit(s, "slip", p, 1, { who: p.id });
  noise(s, p, 170);
}
/** 뛰었다가 내려오며 발이 계단에 닿으면 그 칸에 선다. 발이 조금(20) 모자라면 아래 칸으로 끌려가 올라선다. 내려가는 쪽으로 뛰는 중이면 앞을 그냥 지나간다 */
function mount(s: Sim, p: Player, q: Input, x: number, y: number): boolean {
  if (p.ground || p.vy < -40 || p.swim || p.down > 0 || q.my > 0.4) return false;
  const k = s.ship.stairs.findIndex((l) => {
    const at = (px: number) => l.d * H + ((px - l.x) / (l.x2 - l.x)) * H,
      now = at(p.x);
    if (now < l.d * H + THICK || now > (l.d + 1) * H - 12) return false;
    return (q.my < -0.3 || Math.abs(q.mx) < 0.2 || Math.sign(q.mx) === Math.sign(l.x - l.x2)) && p.y >= now && (y <= at(x) + 2 || p.y - now < 20);
  });
  if (k < 0) return false;
  const fall = p.vy;
  p.stair = k;
  p.vx = p.vy = 0;
  p.stepT = 46;
  emit(s, "land", p, Math.max(120, fall), { who: p.id });
  noise(s, p, Math.max(60, Math.min(420, fall * 0.32)));
  return true;
}
export function stepPlayer(s: Sim, p: Player, dt: number): void {
  if (p.out) return;
  if (p.doll) {
    stepDoll(s, p, p.input, dt);
    return;
  }
  if (p.taken > 0) {
    p.taken -= dt;
    if (p.taken <= 0) turnDoll(s, p);
    return;
  }
  p.dark = Math.max(0, p.dark - dt);
  p.down = Math.max(0, p.down - dt);
  // 저주받은 거울을 든 사람은 좌우가 바뀐다
  const q = p.down > 0 ? REST : p.hold?.kind === "mirror" ? { ...p.input, mx: -p.input.mx } : p.input,
    heavy = p.hold && p.hold.k.m > LIFT ? p.hold : null,
    wet = depthAt(s.sea, p),
    bulk = p.hold ? p.hold.k.m : p.mate >= 0 ? DOLL_M : 0;
  if (p.nook >= 0) {
    stepHidden(s, p, q, dt);
    return;
  }
  if (q.ride) press(s, p, q.ride);
  if (q.act) act(s, p);
  if (p.nook >= 0) return;
  if (q.toss) {
    if (p.mate >= 0 || (p.hold && p.hold.k.m <= LIFT)) letGo(s, p, "toss");
    else act(s, p);
  }
  // 물: 허리까지 차면 뜨고, 가만히 있으면 얼굴이 물 밖에 나오는 높이(FLOAT)에 머문다. 머리가 잠기면 숨이 준다
  const under = wet > BODY - 4;
  if (under !== p.under) {
    p.under = under;
    emit(s, "splash", p, 1, { who: p.id });
  }
  p.swim = wet > (p.swim ? 8 : 26) && !caged(s.lift, p);
  p.breath = under ? p.breath - dt : Math.min(BREATH, p.breath + dt * 5);
  if (p.breath <= 0) {
    take(s, p, "gasp");
    return;
  }
  // 계단: 끝에서 위·아래를 누르면 오르내린다. 다음 계단은 떨어져 있어, 계속 눌러도 그 층에서 멈춘다
  if (!heavy && p.stair < 0 && (p.ground || p.swim) && p.down <= 0 && Math.abs(q.my) > 0.42) {
    const k = s.ship.stairs.findIndex((l) =>
      q.my < 0 ? Math.abs(l.x2 - p.x) < 32 && Math.abs(p.y - (l.d + 1) * H) < 26 : Math.abs(l.x - p.x) < 32 && Math.abs(p.y - l.d * H) < 26,
    );
    if (k >= 0) {
      const l = s.ship.stairs[k];
      p.stair = k;
      p.vx = p.vy = 0;
      p.y = q.my > 0 ? l.d * H + 1 : (l.d + 1) * H - 1;
    }
    // 물에 떠 있으면 물 밖으로 나온 계단 가운데로도 올라선다
    else if (p.swim && q.my < 0) {
      const m = s.ship.stairs.findIndex((l) => p.y > l.d * H + THICK + 8 && p.y < (l.d + 1) * H && Math.abs(stairX(l, p.y) - p.x) < 34);
      if (m >= 0) {
        p.stair = m;
        p.vx = p.vy = 0;
      }
    }
  }
  // 아래를 꾹 밀면 버튼 없이도 숨는다
  if (p.stair < 0 && q.my > 0.7 && Math.abs(q.mx) < 0.2 && !heavy && p.down <= 0) {
    const n = nookAt(s, p);
    if (n) {
      enter(s, p, n);
      return;
    }
  }
  if (p.stair >= 0) {
    const l = s.ship.stairs[p.stair],
      top = l.d * H,
      foot = top + H,
      dir = Math.sign(l.x2 - l.x),
      w = Math.abs(q.my) > 0.2 ? q.my : q.mx * dir,
      quiet = Math.abs(w) < 0.7,
      v = Math.abs(w) < 0.12 ? 0 : Math.sign(w) * RUN * (quiet ? 0.5 : 0.95) * (1 - bulk * 0.035) * (p.under ? 0.68 : 1);
    p.y += v * dt * (H / SLOPE);
    p.x += (stairX(l, p.y) - p.x) * Math.min(1, dt * 16);
    p.stride = v ? Math.min(1, Math.abs(v) / 90) : 0;
    p.step += Math.abs(v) * dt * 0.075;
    p.still = v ? 0 : p.still + dt;
    if (v) {
      p.face = Math.sign(v) * dir;
      p.stepT -= Math.abs(v) * dt;
      if (p.stepT < 0) {
        p.stepT = 46;
        emit(s, "step", p, quiet ? 0 : 1, { who: p.id });
        tread(s, p, quiet ? 12 : 90);
      }
    }
    if (p.y <= top) {
      p.y = top;
      p.stair = -1;
      p.ground = true;
    } else if (p.y >= foot) {
      p.y = foot;
      p.stair = -1;
      p.ground = true;
    } else if (q.jump && p.y - BODY > top + THICK + 8) {
      p.stair = -1;
      p.vy = -JUMP * 0.5;
      p.vx = q.mx * RUN;
      if (q.mx) p.face = Math.sign(q.mx);
    }
    return;
  }
  const pull = Math.sin(s.sea.tilt),
    size = Math.min(1, Math.abs(q.mx)),
    steep = p.ground && !p.swim ? Math.max(0, Math.abs(pull) - SLIP) : 0;
  // 버틴다: 살금살금 걷거나 잠깐 가만히 서 있으면 덜 미끄러진다
  const steady = p.down <= 0 && (size > 0 ? size < 0.7 : p.still > 0.3);
  let top = RUN;
  if (heavy) {
    const n = heavy.held.length;
    top = Math.min(96, (heavy.k.m > 20 ? 46 : 74) * (1 + (n - 1) * 0.65));
  } else top *= 1 - bulk * 0.035;
  if (p.swim) top *= 0.68;
  else if (wet > 8) top *= 0.8;
  const with_ = Math.sign(q.mx) * pull;
  top *= with_ < 0 ? Math.max(heavy ? 0.14 : 0.3, 1 + with_ * (heavy ? 3 : 2.2)) : 1 + Math.min(0.55, with_ * (heavy ? 2 : 1.4));
  const want = q.mx * Math.max(12, top) + Math.sign(pull) * steep * (steady ? 210 : 560) + (p.ground || p.swim ? 0 : pull * 260),
    grip = p.down > 0 ? 2.2 : p.swim ? 11 : p.ground ? (steep && !steady ? 4.5 : 11) : 4.5;
  p.vx += (want - p.vx) * Math.min(1, dt * grip);
  if (q.mx && !heavy) p.face = Math.sign(q.mx);
  if (p.swim) {
    const rest = p.hold?.k.sink ? (wet < 30 ? 60 : 0) : Math.max(-60, Math.min(60, (FLOAT - wet) * 6)),
      to = q.my > 0.2 || (q.my < -0.2 && wet > FLOAT + 14) ? q.my * 92 : rest;
    p.vy += (to - p.vy) * Math.min(1, dt * 5);
    if (q.jump) {
      p.vy = wet < 48 ? -JUMP * 0.92 : -150;
      emit(s, "splash", p, 1, { who: p.id });
      noise(s, p, p.under ? 0 : 110);
    }
  } else {
    p.vy = Math.min(640, p.vy + G * dt);
    if (q.jump && p.ground && !heavy) {
      p.vy = -JUMP * (bulk ? 0.93 : 1);
      emit(s, "jump", p, 1, { who: p.id });
    }
  }
  const drop = p.ground && q.my > 0.7 && !size,
    air = !p.ground,
    x0 = p.x,
    y0 = p.y,
    hit = move(s, p, 9, BODY, dt, !drop && !(p.swim && q.my > 0.3));
  if (!heavy && mount(s, p, q, x0, y0)) return;
  if (Math.abs(hit.side) > 165 && !p.swim) {
    emit(s, "thud", p, Math.abs(hit.side), { who: p.id });
    noise(s, p, 150);
  }
  if (p.ground && air && hit.fall > 150 && !p.swim) {
    emit(s, "land", p, hit.fall, { who: p.id });
    noise(s, p, Math.min(420, hit.fall * 0.32));
    if (hit.fall > 560) {
      p.down = 0.8;
      letGo(s, p, "slip");
    }
  }
  const v = Math.abs(p.vx);
  p.still = size > 0.1 || (air && !p.swim) ? 0 : p.still + dt;
  p.stride = p.ground || p.swim ? Math.min(1, v / 90) * (size ? 1 : 0) : 0.6;
  p.step += v * dt * 0.075;
  if ((p.ground || p.swim) && size) {
    p.stepT -= v * dt;
    if (p.stepT < 0) {
      const loud = v > 84 && !p.under;
      p.stepT = 46;
      emit(s, wet > 6 ? "splash" : "step", p, loud ? 1 : 0, { who: p.id });
      tread(s, p, loud ? (wet > 6 ? 130 : 90) : heavy ? 60 : 12);
    }
  }
  if (heavy) {
    // 무거운 것: 잡은 쪽에 붙어 같이 간다. 너무 멀어지면 놓친다
    const side = Math.sign(heavy.x - p.x) || p.face,
      to = p.x + side * (heavy.k.r + 11);
    p.face = side;
    heavy.vx += (p.vx + (to - heavy.x) * 9 - heavy.vx) * Math.min(1, dt * 12);
    if (Math.abs(heavy.x - p.x) > heavy.k.r + 34 || Math.abs(heavy.y - p.y) > 40) letGo(s, p);
  }
}
