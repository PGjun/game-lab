import type { NameTag } from "./sprites";
import type { Vec } from "./types";

/** 이만큼 곁에 오면 남의 머리 위에 닉네임이 보인다 (펫 쓰다듬기 PAT_R 보다 넓게) */
export const NAME_REACH = 120;
/** 나타나고 사라지는 빠르기 (1초에 이만큼) */
const FADE = 6;

/**
 * 곁에 온 사람 닉네임 (단 칭호가 있으면 위에 작게): 다가가면 서서히 보이고 멀어지면 서서히 사라진다. 내 이름은 안 그린다 (내 정보 창에 있다).
 * 그리기는 sprites.ts 의 drawNames (섬·선실 같이). reach: 보이는 거리 (시안에서 바꿔 본다)
 */
export function createNameTags(reach: () => number = () => NAME_REACH) {
  const shown = new Map<number, number>();
  return {
    /** 매 프레임. people: 지금 그리는 사람들 (나 포함), nickOf: 자리 → 닉네임 (아직 없으면 ""), titleOf: 자리 → 칭호 (없으면 "") */
    step(dt: number, me: number, people: readonly { seat: number; pos: Vec }[], nickOf: (seat: number) => string, titleOf: (seat: number) => string = () => ""): NameTag[] {
      const my = people.find((c) => c.seat === me)?.pos;
      const out: NameTag[] = [];
      const here = new Set<number>();
      for (const c of people) {
        if (c.seat === me) continue;
        const text = nickOf(c.seat);
        if (!text) continue;
        here.add(c.seat);
        const near = !!my && Math.hypot(c.pos.x - my.x, c.pos.y - my.y) <= reach();
        const a = Math.max(0, Math.min(1, (shown.get(c.seat) ?? 0) + (near ? dt : -dt) * FADE));
        shown.set(c.seat, a);
        if (a > 0) out.push({ seat: c.seat, text, title: titleOf(c.seat), a });
      }
      // 나갔거나 안 보이게 된 사람은 잊는다 (다시 오면 처음부터 서서히)
      for (const s of shown.keys()) if (!here.has(s)) shown.delete(s);
      return out;
    },
  };
}
