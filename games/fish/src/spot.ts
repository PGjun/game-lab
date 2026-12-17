import type { Vec } from "./types";

/**
 * 자리 쪽지 (서버가 도장 찍어 준 내 자리, 서버 `shared/server/src/spot.ts`): 배포·폰에서 잠깐 다른 앱으로 끊겨
 * 페이지를 새로 불러도, 1분 안이면 다시 들어갈 때 쪽지와 지금 자리·탄 배 자리를 보여 줘서 그 자리로 돌아간다.
 * 앱이 뒤로 갈 때와 페이지를 떠날 때 이 탭에만 적어 둔다
 */
const KEY = "spot";
/** 끊긴 지 이만큼 지나면 쪽지를 안 쓴다 (처음 자리에서 다시) */
const BACK = 60_000;

type Kept = { t: string; at: Vec; boat: Vec | null; when: number };
export type SpotBack = { spot: string; at: Vec; boat?: Vec };

/** here: 지금 내 자리와 탄 배 자리 (아직 안 들어왔으면 null) */
export function createSpot(here: () => { at: Vec; boat: Vec | null } | null) {
  let token: string | null = null;
  const keep = () => {
    const p = token ? here() : null;
    if (p) sessionStorage.setItem(KEY, JSON.stringify({ t: token!, ...p, when: Date.now() } satisfies Kept));
  };
  const onHide = () => {
    if (document.hidden) keep();
  };
  document.addEventListener("visibilitychange", onHide);
  addEventListener("pagehide", keep);
  return {
    got(t: string) {
      token = t;
    },
    /** 들어갈 때 보낼 것 (한 번 꺼내면 지운다) */
    take(): SpotBack | null {
      const raw = sessionStorage.getItem(KEY);
      sessionStorage.removeItem(KEY);
      try {
        const k = JSON.parse(raw ?? "null") as Kept | null;
        if (typeof k?.t !== "string" || !(Date.now() - k.when <= BACK)) return null;
        return { spot: k.t, at: k.at, ...(k.boat && { boat: k.boat }) };
      } catch {
        return null;
      }
    },
    stop() {
      document.removeEventListener("visibilitychange", onHide);
      removeEventListener("pagehide", keep);
    },
  };
}
