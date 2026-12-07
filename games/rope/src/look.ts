import { Heart, MoveHorizontal, Shield, Snowflake } from "lucide";
import type { IconNode } from "@party/ui";
import type { ItemKind } from "./types";

export const ITEM_LOOK: Record<ItemKind, { color: string; icon: IconNode; fill: boolean }> = {
  heart: { color: "#ff7088", icon: Heart, fill: true },
  rope: { color: "#f2b53a", icon: MoveHorizontal, fill: false },
  slow: { color: "#5fb8ee", icon: Snowflake, fill: false },
  shield: { color: "#36b386", icon: Shield, fill: true },
};
