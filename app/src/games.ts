import { bike } from "@party/bike";
import { boss } from "@party/boss";
import { dodge } from "@party/dodge";
import { fish } from "@party/fish";
import { rope } from "@party/rope";
import type { GameModule } from "@party/ui";

/** 게임 목록 (여기에 넣으면 목록에 나온다) */
export const GAMES: GameModule[] = [rope, bike, dodge, boss, fish];
