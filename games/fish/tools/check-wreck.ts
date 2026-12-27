import { COINS_MAX, freshSave, importSave, loadedSave } from "../src/economy";
import { createVillage, type Out } from "../src/village";
import { payWreck, WRECK_HOLD, WRECK_RATE } from "../src/wreckpay";

/** 침몰에서 번 돈 받기 검사 (check-map.ts 가 부른다): 그대로 줌 · 꾸며 보내도 한도 안 · 다시 불러와도 한도가 이어짐 */
export function checkWreck(check: (name: string, ok: boolean, detail?: string) => void): void {
  const now = Date.UTC(2026, 11, 28, 3), MIN = 60_000;
  const s = { ...freshSave(), coins: 100 };
  check("침몰: 번 만큼 그대로 받는다", payWreck(s, 3450, now, COINS_MAX) === 3450 && s.coins === 3550);
  check("침몰: 이상한 값은 안 준다", [0, -5, 1.5, NaN, Infinity, "100", null, undefined].every((v) => payWreck(s, v, now, COINS_MAX) === 0) && s.coins === 3550);

  // 한 시간 동안 1초마다 큰 돈을 달라고 해도: 처음 한도 + 한 시간 몫
  const cheat = { ...freshSave(), coins: 0 };
  for (let i = 0; i <= 3600; i++) payWreck(cheat, WRECK_HOLD, now + i * 1000, COINS_MAX);
  check("침몰: 꾸며 보내도 한도 안에서만", cheat.coins <= WRECK_HOLD + 60 * WRECK_RATE && cheat.coins >= WRECK_HOLD + 59 * WRECK_RATE, String(cheat.coins));
  const back = loadedSave(JSON.parse(JSON.stringify(cheat)));
  check("침몰: 다시 들어와도 한도가 이어진다", back.wreckFrom === cheat.wreckFrom && payWreck(back, 5000, now + 60 * MIN, COINS_MAX) === 0 && importSave(cheat).wreckFrom === 0);
  // 아주 잘하는 사람: 5분마다 4,000 씩 세 시간
  const good = { ...freshSave(), coins: 0 };
  for (let i = 1; i <= 36; i++) payWreck(good, 4000, now + i * 5 * MIN, COINS_MAX);
  check("침몰: 잘하는 사람은 깎이지 않는다", good.coins === 144_000, String(good.coins));
  const rich = { ...freshSave(), coins: COINS_MAX - 10 };
  check("침몰: 가질 수 있는 돈을 넘지 않는다", payWreck(rich, 500, now, COINS_MAX) === 10 && rich.coins === COINS_MAX);

  const v = createVillage({ seed: 1, born: now }, new Map());
  v.join(0, { ...freshSave(), coins: 0 }, false, now, null, null);
  const told = (out: Out[], k: string) => out.some((o) => o.to === 0 && o.m.k === k);
  const out = v.take(0, { k: "wreck", coins: 3000 }, now + 1000);
  check("침몰: 서버가 주고 저장과 기록에 남긴다", told(out, "wreck") && told(out, "save") && v.saveOf(0)!.coins === 3000 && v.saveOf(0)!.stats.wreck === 3000);
  check("침몰: 못 주면 저장을 안 바꾼다", !told(v.take(0, { k: "wreck", coins: -1 }, now + 2000), "save") && v.saveOf(0)!.coins === 3000);
}
