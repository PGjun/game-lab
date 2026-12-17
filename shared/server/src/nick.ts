import { DurableObject } from "cloudflare:workers";
import type { Env } from "./index";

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

  /** 이 사람 것이면 놓아 준다 (바꾼 뒤 예전 이름: 다른 사람이 쓸 수 있게) */
  async release(pid: string): Promise<void> {
    if ((await this.ctx.storage.get<string>("pid")) === pid) await this.ctx.storage.deleteAll();
  }
}
