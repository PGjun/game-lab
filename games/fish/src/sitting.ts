import type { Player, Vec } from "./types";
import { nearSeat, seatNear } from "./world";

/**
 * 모닥불 통나무 의자에 앉기 (내 쪽): 걸어온 자리는 그대로 두고 앉은 의자 번호만 `Player.sit` 로 보낸다.
 * 의자로 옮겨 앉은 모습은 저마다 자기 화면에서 그린다 (crowd.ts), 한 의자에 한 명은 서버가 본다 (village.ts)
 */
export function createSitting(me: number, players: readonly (Player | null)[]) {
  let on = -1;
  let near = -1;
  const taken = () => players.flatMap((p, s) => (p && s !== me && p.sit !== undefined ? [p.sit] : []));
  return {
    /** 매 프레임: 앉을 수 있는 때(ok)가 아니거나 자리를 뺏겼거나 의자에서 멀어졌으면 일어난다 */
    update(pos: Vec, ok: boolean) {
      if (on >= 0 && (!ok || !nearSeat(pos, on) || taken().includes(on))) on = -1;
      near = ok && on < 0 ? seatNear(pos, taken()) : -1;
    },
    /** 버튼: 앉아 있으면 일어나고, 곁에 빈 의자가 있으면 앉는다 */
    toggle() {
      on = on >= 0 ? -1 : near;
    },
    stand() {
      on = -1;
    },
    /** 앉은 의자 번호 (없으면 undefined) */
    seat: () => (on >= 0 ? on : undefined),
    canSit: () => near >= 0,
  };
}
