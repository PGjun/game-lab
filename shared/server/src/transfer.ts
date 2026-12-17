import { DurableObject } from "cloudflare:workers";
import type { Env } from "./index";

/**
 * 계정 코드 하나 = Transfer 하나 (이름: 코드). 그 코드가 누구 것인지(pid)만 적어 둔다.
 * 코드가 맞는지·한 번만 쓰이는지는 Player 가 정한다 (여기는 찾아보기용). 다 쓴 코드는 지운다.
 */
export class Transfer extends DurableObject<Env> {
  async set(pid: string): Promise<void> {
    await this.ctx.storage.put("pid", pid);
  }

  async pid(): Promise<string | null> {
    return (await this.ctx.storage.get<string>("pid")) ?? null;
  }

  async clear(): Promise<void> {
    await this.ctx.storage.deleteAll();
  }
}
