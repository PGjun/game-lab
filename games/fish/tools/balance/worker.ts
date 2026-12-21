/** 밸런스 표 일꾼 (pool.ts 가 띄운다): 받은 셈 하나를 해서 돌려준다 */
import { fishJob, type FishAvg, type FishJob } from "./fishing";
import { bugRun, crateRun, findRun } from "./gather";

export type Job = { kind: "fish"; seed: number; t0: number; job: FishJob } | { kind: "finds" | "bugs" | "crate"; seed: number; t0: number; dur: number };
export type JobResult<J extends Job> = J extends { kind: "fish" } ? FishAvg : { n: number; coins: number };

function run(j: Job) {
  if (j.kind === "fish") return fishJob(j.seed, j.t0, j.job);
  return j.kind === "finds" ? findRun(j.seed, j.t0, j.dur) : j.kind === "crate" ? crateRun(j.seed, j.t0, j.dur) : bugRun(j.seed, j.t0, j.dur);
}

process.on("message", (j: Job) => process.send?.(run(j)));
