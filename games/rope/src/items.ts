import {
  EFFECT_KINDS, EFFECT_TIME, H, ITEM_R, MAX_HEARTS, PLAYER_R, W,
  type GameEvent, type ItemKind, type State,
} from "./types";

/** 아이템이 바닥에 남아 있는 시간 */
export const ITEM_LIFE = 8;
const MAX_ON_FIELD = 2;

export function tickEffects(s: State, dt: number): void {
  for (const k of EFFECT_KINDS) s.effects[k] = Math.max(0, s.effects[k] - dt);
}

export function updateItems(s: State, dt: number, ev: GameEvent[]): void {
  s.itemIn -= dt;
  if (s.itemIn <= 0 && s.items.length < MAX_ON_FIELD) {
    s.itemIn = 7 + Math.random() * 4;
    s.items.push({
      id: s.nextId++,
      kind: pickKind(s),
      x: 60 + Math.random() * (W - 120),
      y: 80 + Math.random() * (H - 140),
      life: ITEM_LIFE,
    });
  }
  s.items = s.items.filter((it) => {
    it.life -= dt;
    if (it.life <= 0) return false;
    const taken = s.players.some((p) => Math.hypot(it.x - p.x, it.y - p.y) < PLAYER_R + ITEM_R);
    if (!taken) return true;
    if (it.kind === "heart") s.hearts = Math.min(MAX_HEARTS, s.hearts + 1);
    else s.effects[it.kind] = EFFECT_TIME[it.kind];
    ev.push({ e: "item", x: it.x, y: it.y, kind: it.kind });
    return false;
  });
}

function pickKind(s: State): ItemKind {
  const kinds: ItemKind[] = s.hearts < MAX_HEARTS ? ["heart", "rope", "slow", "shield"] : ["rope", "slow", "shield"];
  return kinds[Math.floor(Math.random() * kinds.length)];
}
