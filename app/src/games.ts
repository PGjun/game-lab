import { bike } from "@party/bike";
import { boss } from "@party/boss";
import { dodge } from "@party/dodge";
import { fish } from "@party/fish";
import { HAUNTS } from "@party/horror";
import { rope } from "@party/rope";
import type { GameModule } from "@party/ui";

/** 방에 들어가면 바로 나오는 마을 */
export const TOWN: GameModule = fish;
/** 게임장 미니게임 (여기에 넣으면 게임장에 나온다) */
export const GAMES: GameModule[] = [rope, bike, dodge, boss];
/** 귀신의 집 공포게임 (목록은 games/horror 의 index.ts) */
export { HAUNTS };
export const gameOf = (id: string): GameModule | undefined => [...GAMES, ...HAUNTS].find((g) => g.id === id);
