import { Heart, MoveHorizontal, Shield, Snowflake } from "lucide";
import type { IconNode } from "@party/ui";
import type { ItemKind } from "./types";

/** 플레이어 색: [몸, 테두리] — 0=방장(분홍), 1=손님(하늘) */
export const PLAYER_COLORS: [string, string][] = [
  ["#ff8fc7", "#c4588f"],
  ["#7cc8ff", "#3f8fcf"],
];

export const ITEM_LOOK: Record<ItemKind, { color: string; icon: IconNode; fill: boolean }> = {
  heart: { color: "#ff7088", icon: Heart, fill: true },
  rope: { color: "#f2b53a", icon: MoveHorizontal, fill: false },
  slow: { color: "#5fb8ee", icon: Snowflake, fill: false },
  shield: { color: "#36b386", icon: Shield, fill: true },
};
