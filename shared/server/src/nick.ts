import { DurableObject } from "cloudflare:workers";
import type { Env } from "./index";

/** 아무도 못 쓰게 막은 이름 (사람 id 대신 적는다) */
const BLOCKED = "blocked";

/**
 * 닉네임 하나 = Nick 하나 (이름: 겹침 열쇠 nickKey). 잡은 사람(pid)만 적어 둔다 → 같은 닉네임은 한 사람만.
 * 방이 닉네임을 정하거나 바꿀 때만 부른다 (처음 자동 이름 한 번 + 바꿀 때마다 새 이름 잡기·예전 이름 놓기, 저장은 pid 하나).
 */
export class Nick extends DurableObject<Env> {
  /** 비었거나 이미 이 사람 것이면 이 사람 것으로 두고 true, 남의 것이면 false */
  async claim(pid: string): Promise<boolean> {
    const had = await this.ctx.storage.get<string>("pid");
    if (had !== undefined) return had === pid;
    await this.ctx.storage.put("pid", pid);
    return true;
  }

  /** 이 이름을 가진 사람 (없으면 null): 운영자가 닉네임으로 우편을 보내거나 찾아볼 때 */
  async owner(): Promise<string | null> {
    const pid = await this.ctx.storage.get<string>("pid");
    return pid && pid !== BLOCKED ? pid : null;
  }

  /** 이 사람 이름을 아무도 못 쓰게 막는다 (운영자가 이름을 바꾸게 할 때, player.ts 의 renick) */
  async block(pid: string): Promise<void> {
    if ((await this.ctx.storage.get<string>("pid")) === pid) await this.ctx.storage.put("pid", BLOCKED);
  }

  /** 이 사람 것이면 놓아 준다 (바꾼 뒤 예전 이름: 다른 사람이 쓸 수 있게) */
  async release(pid: string): Promise<void> {
    if ((await this.ctx.storage.get<string>("pid")) === pid) await this.ctx.storage.deleteAll();
  }
}
