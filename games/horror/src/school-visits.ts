import type { Kind } from "./school-teacher";

/**
 * 선생님이 언제, 어떤 방식으로 올지 정한다 (앞장만). 시작할 때는 소리도 때도 비슷해서 진짜인지 알 수 없다.
 * 진짜 추격 뒤에는 길게 쉬고, 헛것이 이어지면 다음은 꼭 진짜다.
 */
/** 조용한 초: 처음 · 이름표를 다 놓을 무렵 (여기에 들쑥날쑥을 곱한다) · 추격이나 등 뒤 다음에 더 쉬는 초 · 한 명 늘 때마다 잦아지는 몫 */
const QUIET = { from: 9, to: 4 };
const AFTER = 5;
const MORE = 0.35;
/** 등 뒤에 서 있기는 아껴 쓴다: 한 판에 이만큼, 이만큼 겪은 뒤부터 */
const BEHIND_MAX = 2;
const BEHIND_FROM = 2;
/** 헛것이 이어지는 가장 많은 수 */
const FAKES = 2;

export type Visits = ReturnType<typeof createVisits>;
export function createVisits() {
  let last: Kind = "chase", fakes = 0, count = 0, behinds = 0;
  return {
    /** 지금 온 것을 적는다 */
    came(k: Kind): void {
      last = k;
      count++;
      if (k === "behind") behinds++;
      fakes = k === "chase" || k === "behind" ? 0 : fakes + 1;
    },
    /** 다음에 올 방식 */
    next(): Kind {
      if (fakes >= FAKES) return "chase";
      const bag: [Kind, number][] = [["chase", last === "chase" ? 2 : 4], ["heard", last === "heard" ? 0 : 3], ["watch", last === "watch" ? 0 : 3], ["behind", count >= BEHIND_FROM && behinds < BEHIND_MAX && last !== "behind" ? 3 : 0]];
      let r = Math.random() * bag.reduce((a, [, w]) => a + w, 0);
      return bag.find(([, w]) => (r -= w) < 0)?.[0] ?? "chase";
    },
    /** 그때까지 조용한 초. hung: 놓은 이름표 몫 0~1 */
    quiet(hung: number, players: number): number {
      const base = QUIET.from + (QUIET.to - QUIET.from) * hung + (last === "chase" || last === "behind" ? AFTER : 0);
      return (base * (0.5 + Math.random() * 1.1)) / (1 + MORE * (players - 1));
    },
  };
}
