import { DurableObject } from "cloudflare:workers";

/** 마을 씨앗과 태어난 때 */
type VillageData = { seed: number; born: number };
/** 열기 결과 (열쇠가 틀리면 null): 저장(JSON 글), 서버에 아직 저장 없음, 쓰기 권리 */
export type OpenResult = { save: string | null; fresh: boolean; lease: string } | null;

const sha256 = async (s: string) => {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

/**
 * 사람 하나 = Player 하나 (이름: 기기가 만든 id). 저장(돈·가방)과 내 마을(씨앗)을 갖고 있다.
 * 비밀 열쇠(key)를 처음 온 것으로 정해 두고, 다른 열쇠로는 못 연다.
 * 한 번에 한 방만 쓸 수 있다 (lease): 새로 열면 예전 방의 저장 쓰기는 거절 → 두 탭으로 복사하기 막기.
 */
export class Player extends DurableObject {
  async open(key: string): Promise<OpenResult> {
    const h = await sha256(key);
    const stored = await this.ctx.storage.get<string>("key");
    if (stored && stored !== h) return null;
    const lease = crypto.randomUUID();
    const save = await this.ctx.storage.get<string>("save");
    await this.ctx.storage.put(stored ? { lease } : { key: h, lease });
    return { save: save ?? null, fresh: save === undefined, lease };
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
