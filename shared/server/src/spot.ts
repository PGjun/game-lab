import { speedOf, type Boat } from "@party/fish/boats";
import { WALK_SPEED, type Vec } from "@party/fish/types";

/**
 * 자리 쪽지: 서버가 "이 사람이 이 방에서 언제 어디 있었고 어느 배에 탔다"를 적고 도장(HMAC)을 찍어 기기에 준다.
 * 배포·폰에서 잠깐 다른 앱으로 끊겨 서버가 다 잊어도, 다시 들어올 때 기기가 보여 주면 그 자리로 넣어 준다.
 * 도장 열쇠는 방 저장소에 한 번만 적는다 (쪽지는 저장하지 않는다).
 * r: 방, a: 적은 때, s: 그때 자리 번호, b: 탄 배 (빌려 놓고 안 탄 배 포함)
 */
export type Spot = { r: string; a: number; s: number; x: number; y: number; b: Boat | null };
/** 같은 사람에게 쪽지를 다시 주는 간격 (ms): 움직였거나 배가 바뀌었을 때만 */
export const SPOT_GAP = 2000;
/** 안 움직여도 이만큼 지나면 새로 준다 (ms) */
export const SPOT_REFRESH = 10 * 60_000;
/** 이보다 오래된 쪽지는 안 받는다 (ms): 한참 전 자리로 순간이동 못 하게 */
const SPOT_MAX = 30 * 60_000;
/** 쪽지 글 최대 길이 */
const SPOT_LEN = 2048;
/** 기기가 말한 지금 자리를 받아 주는 여유 (초): 마지막 쪽지 뒤 이만큼 더 걷거나 배가 갔을 수 있다 */
const CLAIM_SLACK = 1.5;

const enc = new TextEncoder();
const toB64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** 이 방의 도장 열쇠 (없으면 만들어 방 저장소에 한 번 적는다) */
export async function spotKey(storage: DurableObjectStorage): Promise<CryptoKey> {
  let raw = await storage.get<string>("spotKey");
  if (!raw) {
    raw = toB64(crypto.getRandomValues(new Uint8Array(32)));
    await storage.put("spotKey", raw);
  }
  return crypto.subtle.importKey("raw", fromB64(raw), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function makeSpot(key: CryptoKey, s: Spot): Promise<string> {
  const body = btoa(JSON.stringify(s));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(body)));
  return `${body}.${toB64(sig)}`;
}

/** 도장이 맞고 이 방 것이고 너무 오래되지 않은 쪽지만 (아니면 null) */
export async function readSpot(key: CryptoKey, token: unknown, room: string, now: number): Promise<Spot | null> {
  if (typeof token !== "string" || token.length > SPOT_LEN) return null;
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined) return null;
  try {
    if (!(await crypto.subtle.verify("HMAC", key, fromB64(sig), enc.encode(body)))) return null;
    const s = JSON.parse(atob(body)) as Spot;
    return s.r === room && now - s.a <= SPOT_MAX && s.a <= now + 60_000 ? s : null;
  } catch {
    return null;
  }
}

const isVec = (p: unknown): p is Vec =>
  !!p && typeof p === "object" && Number.isFinite((p as Vec).x) && Number.isFinite((p as Vec).y);

/**
 * 기기가 말한 지금 자리와 탄 배 자리: 쪽지 자리에서 SPOT_GAP 동안 갈 수 있는 거리 안이면 그대로 (마지막 쪽지 뒤에 조금 더 갔을 수 있다),
 * 아니면 쪽지 자리. 꾸며서 얻는 건 몇 걸음뿐이다
 */
export function claimed(s: Spot, at: unknown, boat: unknown): { at: Vec; ride: Boat | null } {
  const reach = (p: unknown, from: Vec, speed: number): Vec =>
    isVec(p) && Math.hypot(p.x - from.x, p.y - from.y) <= speed * (SPOT_GAP / 1000 + CLAIM_SLACK) ? { x: p.x, y: p.y } : { x: from.x, y: from.y };
  return { at: reach(at, s, WALK_SPEED), ride: s.b ? { ...s.b, ...reach(boat, s.b, speedOf(s.b)) } : null };
}
