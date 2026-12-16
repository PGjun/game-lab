import { roomCounts } from "@party/net";
import { ui } from "./ui";

/**
 * 끊긴 방에 다시 들어가기 (배포·통신 끊김).
 * 서버가 그 방을 다시 받아 줄 때까지 기다렸다가 페이지를 새로 불러온다: 배포 뒤라면 새 화면 코드로 바뀌고,
 * 새로 연 페이지는 그 방에 바로 들어간다 (main.ts 가 takeRejoin 으로 꺼낸다).
 */
const KEY = "rejoin";
/** 새로 불러온 뒤 이 안에 연 페이지만 이어 들어간다 (오래된 표시는 버린다) */
const FRESH = 60_000;
/** 이어 들어온 지 이만큼 안에 또 끊기면 다시 하지 않는다 (계속 끊기면 첫 화면으로) */
const LOOP = 10_000;
/** 이만큼 못 붙으면 그만둔다 */
const GIVE_UP = 60_000;
const FIRST_WAIT = 1000;
const MAX_WAIT = 8000;

/** 이 페이지가 이어 들어온 때 (아니면 0) */
let rejoinedAt = 0;

/** 페이지를 열 때 한 번: 이어 들어갈 방 번호 (없으면 null) */
export function takeRejoin(): string | null {
  const raw = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  try {
    const v = JSON.parse(raw ?? "null") as { code?: unknown; at?: unknown } | null;
    if (typeof v?.code !== "string" || typeof v.at !== "number" || Date.now() - v.at > FRESH) return null;
    rejoinedAt = Date.now();
    return v.code;
  } catch {
    return null;
  }
}

/** 이 페이지가 끊겨서 새로 불러와 이어 들어온 것인가 */
export const rejoined = () => rejoinedAt > 0;

/** 다시 연결 중 표시 */
export const showRejoin = (on: boolean) => {
  ui.reconnect.hidden = !on;
};

/**
 * 끊겼을 때: 서버가 그 방을 받아 주면 새로 불러온다. 못 하면 fail (gone: 방이 없어짐).
 * 돌려준 함수로 그만둔다 (직접 나갈 때)
 */
export function rejoin(code: string, fail: (gone: boolean) => void): () => void {
  if (rejoinedAt && Date.now() - rejoinedAt < LOOP) {
    fail(false);
    return () => {};
  }
  showRejoin(true);
  const start = Date.now();
  let stopped = false;
  let timer = 0;
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    showRejoin(false);
  };
  const attempt = async (wait: number) => {
    // 오프라인이면 물어보지 않고 기다린다 (새로 부르면 브라우저 오류 화면이 뜬다)
    const n = navigator.onLine ? (await roomCounts([code]))[code] : undefined;
    if (stopped) return;
    if (n === -1) {
      stop();
      return fail(true);
    }
    if (n !== undefined) {
      sessionStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
      location.reload();
      return;
    }
    if (Date.now() - start > GIVE_UP) {
      stop();
      return fail(false);
    }
    timer = window.setTimeout(() => void attempt(Math.min(wait * 2, MAX_WAIT)), wait);
  };
  timer = window.setTimeout(() => void attempt(FIRST_WAIT), FIRST_WAIT);
  return stop;
}
