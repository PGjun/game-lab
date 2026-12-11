import { DurableObject } from "cloudflare:workers";
import type { Env } from "./index";

/** 마을 씨앗과 태어난 때 */
type VillageData = { seed: number; born: number };
/** 열기 결과 (열쇠가 틀리면 null): 저장(JSON 글), 서버에 아직 저장 없음 */
export type OpenResult = { save: string | null; fresh: boolean } | null;

const sha256 = async (s: string) => {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

/**
 * 사람 하나 = Player 하나 (이름: 기기가 만든 id). 저장(돈·가방)과 내 마을(씨앗)을 갖고 있다.
 * 비밀 열쇠(key)를 처음 온 것으로 정해 두고, 다른 열쇠로는 못 연다.
 * 한 번에 한 곳만 쓸 수 있다 (lease): 새로 열면 앞서 맡은 방(room)이 남은 저장을 쓰고 그 사람을 내보낸 뒤에 넘긴다.
 * 그래서 새 곳은 늘 마지막 저장을 받고(가방·맵이 어긋나 복사되지 않게), 그 뒤 예전 방의 쓰기는 거절된다.
 */
export class Player extends DurableObject<Env> {
  /** 열기는 하나씩 (앞 방을 비우는 사이에 다른 열기가 끼어들지 않게) */
  private opening: Promise<unknown> = Promise.resolve();

  /** room: 여는 방(Room id), lease: 그 방이 정한 쓰기 권리 */
  open(key: string, room: string, lease: string): Promise<OpenResult> {
    const p = this.opening.then(() => this.openNow(key, room, lease));
    this.opening = p.catch(() => {});
    return p;
  }

  private async openNow(key: string, room: string, lease: string): Promise<OpenResult> {
    const h = await sha256(key);
    const stored = await this.ctx.storage.get<string>("key");
    if (stored && stored !== h) return null;
    // 앞서 맡은 방이 있으면 남은 저장을 먼저 쓰게 한다 (그동안 그 방이 부르는 store 는 예전 권리로 받아진다)
    const held = await this.ctx.storage.get<string>("lease");
    const heldRoom = await this.ctx.storage.get<string>("room");
    if (held && heldRoom) {
      try {
        await this.env.ROOMS.get(this.env.ROOMS.idFromString(heldRoom)).release(held);
      } catch {
        // 예전 방이 안 받으면 넘어간다 (그 방의 늦은 쓰기는 권리가 바뀌어 거절된다)
      }
    }
    const save = await this.ctx.storage.get<string>("save");
    await this.ctx.storage.put(stored ? { lease, room } : { key: h, lease, room });
    return { save: save ?? null, fresh: save === undefined };
  }

  /** 저장 쓰기 (지금 이 사람을 맡은 방만). save: JSON 글 */
  async store(lease: string, save: string): Promise<boolean> {
    if ((await this.ctx.storage.get<string>("lease")) !== lease) return false;
    await this.ctx.storage.put("save", save);
    return true;
  }

  /** 내 마을 (없으면 새로 만든다) */
  async village(): Promise<VillageData> {
    let v = await this.ctx.storage.get<VillageData>("village");
    if (!v) {
      v = { seed: crypto.getRandomValues(new Uint32Array(1))[0], born: Date.now() };
      await this.ctx.storage.put("village", v);
    }
    return v;
  }
}
