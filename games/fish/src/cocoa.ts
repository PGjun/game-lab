import { BLOB_R } from "@party/art";
import type { Sweep } from "./bonk";
import type { Char } from "./chardraw";
import type { KidLook } from "./kid";
import { TRINKETS } from "./isle/sites";
import { MUGS, mug } from "./isle/trinkets";
import type { Vec } from "./types";

/**
 * 광장 탁자의 코코아 마시기 (분위기만: 돈·낚시에 영향 없음). 뿅망치처럼 서버 심판 없이 방 사람에게 바로 알리고 (NetMsg 의 cocoa),
 * 저마다 자기 화면에서 두 손으로 컵을 들어 마신다.
 */

/** 다 마시기까지 (초) · 컵을 입에 대는 [시작, 끝] */
const DRINK = 2.3;
const SIP = [0.6, 1.6] as const;
const TABLE = TRINKETS.find((o) => o.kind === "cocoa")!;
/** 탁자에서 이만큼 안 (발에서) */
const NEAR = 58;
const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/** 컵을 입으로 올린 정도 (0 가슴 앞 ~ 1 입) */
const lifted = (e: number) => Math.min(ease((e - SIP[0] + 0.3) / 0.3), ease((SIP[1] + 0.3 - e) / 0.3));

export const nearCocoa = (p: Vec, slack = 0) => Math.hypot(p.x - TABLE.x, (p.y + BLOB_R - TABLE.y) * 1.2) < NEAR + slack;

export function createCocoa(sweep: Sweep) {
  const drinking = new Map<number, number>();
  let people: readonly Char[] = [];
  const start = (seat: number) => {
    if (drinking.has(seat)) return false;
    drinking.set(seat, 0);
    return true;
  };
  return {
    busy: (seat: number) => drinking.has(seat),
    /** 내가 마신다 (마시는 중이면 false) */
    drink: start,
    /** 남이 마신다고 왔다: 내 화면에서도 탁자 곁일 때만 */
    hear(from: number) {
      const at = people.find((c) => c.seat === from)?.pos;
      if (at && nearCocoa(at, 100)) start(from);
    },
    /** 한 프레임: 마시는 사람에게 모습을 얹는다 (안 보이게 된 사람 것은 지운다) */
    update(dt: number, chars: readonly Char[], me: number) {
      people = chars;
      for (const [seat, e] of drinking) {
        const c = chars.find((o) => o.seat === seat);
        const now = e + dt;
        if (!c || now >= DRINK) {
          drinking.delete(seat);
          continue;
        }
        drinking.set(seat, now);
        // 홀짝
        if (e < SIP[0] && now >= SIP[0]) sweep(520, 880, 0, 0.12, 0.03, "sine", seat === me ? undefined : c.pos);
      }
      for (const c of chars) c.cocoa = drinking.get(c.seat);
    },
  };
}

/** 컵을 두 손으로 든 모습 (e 마시기 시작하고 지난 초) */
export function cocoaPose(ctx: CanvasRenderingContext2D, c: Char, e: number): Pick<KidLook, "look" | "heldItem"> {
  const up = lifted(e), out = Math.min(1, ease(e / 0.25), ease((DRINK - e) / 0.25)), y = c.pos.y + 4 - 8.5 * up;
  return {
    look: { x: 0, y: up > 0.5 ? -0.3 : 0.5 },
    heldItem: {
      spread: 8, handY: y,
      draw: (bob) => {
        const base = ctx.globalAlpha;
        ctx.globalAlpha = base * out;
        mug(ctx, c.pos.x, y - bob + 5, MUGS[c.seat % MUGS.length][2]);
        ctx.globalAlpha = base;
      },
    },
  };
}
