/**
 * 밸런스 표를 여러 코어로 나눠 셈한다: 일꾼(worker.ts, 따로 띄운 node 프로세스)마다 셈 하나씩 받아 돌려준다.
 * 셈마다 씨앗이 정해져 있어 나눠 셈해도 차례로 셈한 것과 결과가 같다.
 */
import { cpus } from "node:os";
import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { Job, JobResult } from "./worker";

export async function runJobs<J extends Job>(jobs: J[]): Promise<JobResult<J>[]> {
  const out: JobResult<J>[] = new Array(jobs.length);
  let next = 0;
  const size = Math.max(1, Math.min(jobs.length, 4, cpus().length - 1));
  const one = () =>
    new Promise<void>((done, fail) => {
      const w = fork(fileURLToPath(new URL("./worker.ts", import.meta.url)), { execArgv: ["--import", "tsx"] });
      const give = () => {
        if (next >= jobs.length) {
          w.disconnect();
          done();
          return;
        }
        const id = next++;
        w.once("message", (r: JobResult<J>) => {
          out[id] = r;
          give();
        });
        w.send(jobs[id]);
      };
      w.on("error", fail);
      give();
    });
  await Promise.all(Array.from({ length: size }, one));
  return out;
}
