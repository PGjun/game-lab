import { DurableObject } from "cloudflare:workers";
import type { Env } from "./index";

/**
 * 닉네임 하나 = Nick 하나 (이름: 겹침 열쇠 nickKey). 먼저 잡은 사람(pid)만 적어 둔다 → 같은 닉네임은 한 사람만.
 * 방이 닉네임을 정할 때만 부른다 (사람마다 거의 한 번, 저장은 pid 하나).
 */
export class Nick extends DurableObject<Env> {
  /** 비었거나 이미 이 사람 것이면 이 사람 것으로 두고 true, 남의 것이면 false */
  async claim(pid: string): Promise<boolean> {
    const had = await this.ctx.storage.get<string>("pid");
    if (had !== undefined) return had === pid;
    await this.ctx.storage.put("pid", pid);
    return true;
  }
}
