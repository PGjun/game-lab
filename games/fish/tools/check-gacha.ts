import { buy, freshSave, importSave, loadedSave, parseGoods, type Save } from "../src/economy";
import { COSTS, costOf, GEAR_COUNT, GEAR_OWNED, odds, ownsPrize, pullPrize, THEMES, TICKET_GIFT, TICKET_PRICE, TICKETS_MAX, type Prize } from "../src/gacha";
import { FX_NAMES, ROD_SKINS } from "../src/shop";
import { createVillage } from "../src/village";
import { GACHAS, gachaAt, SPAWN, walkable } from "../src/world";

/** 테마 뽑기 검사 (check-map.ts 가 부른다): 기계 자리 · 확률·뽑기권 · 서버 심판 · 옷가게와 옛 저장으로는 못 얻음 · 저장 복원 */
export function checkGacha(check: (name: string, ok: boolean, detail?: string) => void): void {
  const fronts = GACHAS.map((g) => ({ x: g.x, y: g.y + 26 }));
  const [front] = fronts;
  check("뽑기: 테마마다 기계가 하나, 앞은 걸을 수 있고 그 테마가 뜬다", GACHAS.length === THEMES.length && fronts.every((p, i) => walkable(p) && gachaAt(p) === i));

  const has = (s: Save, p: Prize) => (p.slot === "outfit" ? s.outfits : p.slot === "hat" ? s.hats : p.slot === "rodSkin" || p.slot === "fx" ? s[GEAR_OWNED[p.slot]] : s.styles[p.slot]).filter((id) => id === p.id).length;
  const cost = COSTS.reduce((a, b) => a + b, 0);
  check("뽑기: 낚싯대·효과 수와 이름이 맞는다", GEAR_COUNT.rodSkin === ROD_SKINS.length && GEAR_COUNT.fx === FX_NAMES.length);
  THEMES.forEach(({ name, ticket, prizes }, theme) => {
    const label = `뽑기 ${name.ko}`;
    check(`${label}: 10개, 번호가 안 겹친다`, prizes.length === COSTS.length && new Set(prizes.map((p) => `${p.slot}:${p.id}`)).size === prizes.length);
    check(`${label}: 확률 합이 1, 가진 것은 0`, Math.abs(odds(prizes, () => false).reduce((a, b) => a + b, 0) - 1) < 1e-9 &&
      Math.abs(odds(prizes, (p) => p.grade === 0).reduce((a, b) => a + b, 0) - 1) < 1e-9 && odds(prizes, (p) => p === prizes[0])[0] === 0);
    for (const rand of [() => 0, () => 0.999999999, Math.random]) {
      const s = { ...freshSave(), tickets: 0, [ticket]: cost };
      const got = prizes.map(() => pullPrize(s, theme, rand));
      check(`${label}: 뽑기권 ${cost}장으로 겹치지 않고 다 모은다`, new Set(got).size === prizes.length && !got.includes(null) && s[ticket] === 0 && prizes.every((p) => has(s, p) === 1));
      s[ticket] = 5;
      check(`${label}: 다 모으면 더 못 뽑는다`, costOf(prizes.length) === 0 && pullPrize(s, theme) === null && s[ticket] === 5);
      const back = loadedSave(JSON.parse(JSON.stringify(s)));
      check(`${label}: 저장에서 그대로 돌아온다`, back[ticket] === 5 && prizes.every((p) => ownsPrize(back, p)));
      const old = importSave(s);
      check(`${label}: 기기 저장 가져오기로는 못 얻는다`, old.tickets === TICKET_GIFT && old.xmasTickets === 0 && prizes.every((p) => !ownsPrize(old, p)));
    }
    for (const p of prizes) {
      const g = p.slot === "outfit" ? { kind: "outfit", outfit: p.id } : p.slot === "hat" ? { kind: "hat", hat: p.id } : { kind: "style", part: p.slot, id: p.id };
      check(`${label}: ${p.slot} ${p.id} 옷가게에서 못 산다`, !parseGoods(g) && (p.slot === "rodSkin" || p.slot === "fx" || !buy({ ...freshSave(), coins: 1e6 }, g as never)));
      // 걸친 채 저장하면 걸친 채로, 안 가졌으면 벗은 채로
      const base = p.slot === "outfit" || p.slot === "hat" || p.slot === "rodSkin" || p.slot === "fx" ? -1 : 0;
      check(`${label}: ${p.slot} ${p.id} 안 가진 것은 걸친 저장도 안 받는다`, loadedSave({ ...freshSave(), [p.slot]: p.id, styles: freshSave().styles })[p.slot] === base &&
        importSave({ ...freshSave(), [p.slot]: p.id })[p.slot] === base);
    }
  });
  // 무게대로 나온다: 첫 뽑기에서 보통이 전설보다 훨씬 많다
  const { prizes } = THEMES[0];
  const chance = odds(prizes, () => false);
  const count = prizes.map(() => 0);
  for (let i = 0; i < 20000; i++) count[pullPrize({ ...freshSave(), tickets: 1 }, 0, () => (i + 0.5) / 20000)!]++;
  check("뽑기: 보이는 확률대로 나온다", count.every((n, i) => Math.abs(n / 20000 - chance[i]) < 0.001));

  // 서버 심판
  const v = createVillage({ seed: 1, born: 0 }, new Map());
  // 첫 뽑기권: 새 사람도 예전 저장도 한 번만
  const { ticketGift: _, tickets: __, ...before } = freshSave();
  const given = loadedSave(before);
  check("뽑기: 첫 뽑기권은 누구나 한 번만 받는다", freshSave().tickets === TICKET_GIFT && given.tickets === TICKET_GIFT && loadedSave(given).tickets === TICKET_GIFT &&
    loadedSave({ ...given, tickets: 0 }).tickets === 0 && loadedSave({ ...before, tickets: 2 }).tickets === 2 + TICKET_GIFT);
  v.join(0, { ...freshSave(), tickets: 0, coins: TICKET_PRICE.tickets * 2 }, false, 0, front);
  v.join(1, freshSave(), false, 0, { ...SPAWN[0] });
  const no = (o: ReturnType<typeof v.take>) => o.some((x) => x.m.k === "no" && x.m.key === "gacha") && !o.some((x) => x.m.k === "gacha");
  const s = v.saveOf(0)!;
  check("뽑기: 뽑기권이 없으면 거절", no(v.take(0, { k: "gacha", theme: 0 }, 1000)));
  v.take(0, { k: "buy", g: { kind: "ticket", ticket: "tickets" } }, 1100);
  check("뽑기: 기계 곁에서 뽑기권을 산다", s.tickets === 1 && s.coins === TICKET_PRICE.tickets);
  check("뽑기: 이벤트 뽑기권은 다른 기계에서 못 산다", no(v.take(0, { k: "buy", g: { kind: "ticket", ticket: "xmasTickets" } }, 1150)) && s.xmasTickets === 0 && s.coins === TICKET_PRICE.tickets);
  check("뽑기: 없는 테마는 거절", [9, -1, 0.5, "0", null].every((theme) => no(v.take(0, { k: "gacha", theme } as never, 1200))) && s.tickets === 1);
  const out = v.take(0, { k: "gacha", theme: 0 }, 1300);
  const got = out.find((o) => o.m.k === "gacha");
  check("뽑기: 나온 것은 본인에게만, 저장보다 먼저 온다", got?.m.k === "gacha" && got.to === 0 && ownsPrize(s, prizes[got.m.prize]) && s.tickets === 0 &&
    out.findIndex((o) => o.m.k === "gacha") < out.findIndex((o) => o.m.k === "save"));
  // 다른 테마는 그 기계 곁에서만, 뽑기권도 그 기계 것만
  const w = createVillage({ seed: 1, born: 0 }, new Map());
  THEMES.forEach((theme, i) => {
    const other = (i + 1) % THEMES.length;
    const spare = theme.ticket === "tickets" ? "xmasTickets" : "tickets";
    // 다른 기계에서 먼 쪽에 선다 (서버는 걸음이 늦게 온 만큼 넉넉히 본다)
    w.join(i, { ...freshSave(), tickets: 1, xmasTickets: 1, coins: TICKET_PRICE[theme.ticket] }, false, 0, { x: fronts[i].x + Math.sign(fronts[i].x - fronts[other].x) * 30, y: fronts[i].y });
    check(`뽑기 ${THEMES[i].name.ko}: 이 기계에서는 이 테마만 나온다`, no(w.take(i, { k: "gacha", theme: other }, 1000)) && w.saveOf(i)![theme.ticket] === 1 &&
      w.take(i, { k: "gacha", theme: i }, 1500).some((o) => o.m.k === "gacha" && o.m.theme === i && ownsPrize(w.saveOf(i)!, THEMES[i].prizes[o.m.prize])) && w.saveOf(i)![theme.ticket] === 0 && w.saveOf(i)![spare] === 1);
    check(`뽑기 ${THEMES[i].name.ko}: 다른 뽑기권만 있으면 못 뽑고, 제 값에 제 뽑기권을 산다`, no(w.take(i, { k: "gacha", theme: i }, 2000)) &&
      no(w.take(i, { k: "buy", g: { kind: "ticket", ticket: spare } }, 2500)) && !no(w.take(i, { k: "buy", g: { kind: "ticket", ticket: theme.ticket } }, 3000)) &&
      w.saveOf(i)![theme.ticket] === 1 && w.saveOf(i)![spare] === 1 && w.saveOf(i)!.coins === 0);
  });
  const far = v.saveOf(1)!;
  far.coins = TICKET_PRICE.tickets;
  far.tickets = 1;
  check("뽑기: 먼 곳에서는 못 사고 못 뽑는다", no(v.take(1, { k: "buy", g: { kind: "ticket", ticket: "tickets" } }, 1000)) && no(v.take(1, { k: "gacha", theme: 0 }, 1100)) && far.coins === TICKET_PRICE.tickets && far.tickets === 1);
  check("뽑기: 뽑기권은 정한 수까지만", (["tickets", "xmasTickets"] as const).every((ticket) => !buy({ ...freshSave(), coins: 1e6, [ticket]: TICKETS_MAX }, { kind: "ticket", ticket })) && !parseGoods({ kind: "ticket" }) && !parseGoods({ kind: "ticket", ticket: "coins" }));

  // 낚싯대 모습·효과: 가진 것만 쓰고, 남에게도 가진 것만 보인다
  for (const slot of ["rodSkin", "fx"] as const) {
    const bad = (id: number) => v.take(1, { k: "gear", slot, id }, 2000).some((o) => o.m.k === "no");
    far[GEAR_OWNED[slot]] = [];
    check(`뽑기: ${slot} 안 가진 것은 못 쓴다`, bad(0) && far[slot] === -1);
    far[GEAR_OWNED[slot]] = [0];
    check(`뽑기: ${slot} 가진 것은 쓰고 벗는다`, !bad(0) && far[slot] === 0 && loadedSave(far)[slot] === 0 && !bad(-1) && far[slot] === -1);
  }
  check("뽑기: 말이 안 되는 칸은 거절", v.take(1, { k: "gear", slot: "coins", id: 0 } as never, 2100).some((o) => o.m.k === "no"));
}
