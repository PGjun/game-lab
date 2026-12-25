import { BLOB_R } from "@party/art";
import { hatArt, outfitArt, type HatArt } from "./costumeart";
import type { OutfitArt } from "./kid";
import type { Vec } from "./types";

/**
 * 둥둥 떠다니는 사람 (한곳에서 정한다): 옷·머리 장식·효과 그림 가운데 하나에라도 float 을 적으면 떠다니고,
 * 떠 있는 동안은 눈 발자국도 발소리도 없다 (render.ts·townSound.ts 가 aloft 를 묻는다). 땅에 닿는 도구를 들면 내려선다.
 * 새로 뜨는 물건은 그 그림에 float 한 줄만 적는다: OutfitArt·HatArt (costumeart.ts), Follower (fxart.ts)
 */
/** 떠 있는 높이 · 오르내림 · 기울기 */
export type FloatArt = { lift: number; bob: number; tilt: number };
/** 뜨는지 보는 데 필요한 모습 (KidLook·Char 를 그대로 넘긴다) */
export type Floater = {
  outfit: number;
  hat: number;
  /** 옷 시안 (있으면 outfit 대신) */
  draft?: OutfitArt;
  /** 곁을 따라다니는 효과 */
  fx?: { float?: FloatArt } | null;
  /** 땅에 닿는 도구 (금속탐지기·삽) */
  tool?: object | null;
};

/** 여럿이 뜨는 것이면 옷 → 장식 → 효과 순서로 하나만 */
const artOf = (o: Floater): FloatArt | undefined => {
  if (o.tool) return undefined;
  const hat: HatArt | undefined = hatArt[o.hat];
  return (o.draft ?? outfitArt[o.outfit])?.float ?? hat?.float ?? o.fx?.float;
};
/** 발이 땅에 안 닿는지 */
export const aloft = (o: Floater): boolean => !!artOf(o);
/** 가장 높이 뜰 때 (머리 위 이름·말풍선을 그만큼 올린다) */
export const floatTop = (o: Floater): number => {
  const f = artOf(o);
  return f ? f.lift + f.bob : 0;
};

/** 떠 있는 만큼: 높이 · 기울기 (걷는 쪽으로 더 기운다) */
export type Float = { lift: number; tilt: number };
/** 지금 뜬 만큼 (앉으면 앉은 만큼 내려온다) */
export function floatOf(o: Floater & { crouch?: number; sit?: { k: number }; look: Vec; stride: number }, t: number): Float | null {
  const f = artOf(o);
  const k = 1 - Math.max(o.crouch ?? 0, o.sit?.k ?? 0);
  if (!f || k <= 0) return null;
  return { lift: (f.lift + Math.sin(t * 1.7) * f.bob) * k, tilt: (Math.sin(t * 1.1) * f.tilt + o.look.x * o.stride * 0.1) * k };
}
/** 마을 자리 q 를 떠서 기운 몸(p)에서 본 자리로 (낚싯줄 끝처럼 제자리에 있는 것) */
export function intoFloat(p: Vec, f: Float, q: Vec): Vec {
  const gy = p.y + BLOB_R;
  const dx = q.x - p.x;
  const dy = q.y - gy + f.lift;
  const cos = Math.cos(f.tilt);
  const sin = Math.sin(f.tilt);
  return { x: p.x + dx * cos + dy * sin, y: gy + dy * cos - dx * sin };
}
