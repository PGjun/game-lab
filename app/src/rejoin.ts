import { roomCounts } from "@party/net";
import { t, type TextKey } from "./texts";
import { ui } from "./ui";

/**
 * 끊긴 방에 다시 들어가기 (배포·통신 끊김·폰에서 잠깐 다른 앱).
 * 서버가 그 방을 다시 받아 줄 때까지 기다렸다가 페이지를 새로 불러온다: 배포 뒤라면 새 화면 코드로 바뀌고,
 * 새로 연 페이지는 그 방에 바로 들어간다 (main.ts 가 takeRejoin 으로 꺼낸다). 1분 안이면 서버가 있던 자리·탄 배로 넣어 준다.
 * 앱이 뒤로 가 있는 동안은 묻지 않고, 돌아오면 바로 묻는다.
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
/** 이 페이지를 연 뒤 앱을 뒤로 보낸 적 있나 (그러면 곧 또 끊겨도 되풀이가 아니다) */
let wentAway = false;
/** 끊겨서가 아니라 새 버전으로 바꾸려고 이어 들어왔나 (배포 뒤 몇 분은 방 서버가 따로 끊길 수 있어, 곧 끊겨도 되풀이가 아니다) */
let renewed = false;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) wentAway = true;
});

/** 페이지를 열 때 한 번: 이어 들어갈 방 번호 (없으면 null) · 새 버전으로 바꾸려고 스스로 새로 불러온 것인가 */
export function takeRejoin(): { code: string; renewed: boolean } | null {
  const raw = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  try {
    const v = JSON.parse(raw ?? "null") as { code?: unknown; at?: unknown; renew?: unknown } | null;
    if (typeof v?.code !== "string" || typeof v.at !== "number" || Date.now() - v.at > FRESH) return null;
    rejoinedAt = Date.now();
    renewed = v.renew === true;
    return { code: v.code, renewed };
  } catch {
    return null;
  }
}

/** 이 페이지가 끊겨서 새로 불러와 이어 들어온 것인가 */
export const rejoined = () => rejoinedAt > 0;

/** 다시 연결 중 · 업데이트 중 표시 */
export const showRejoin = (on: boolean, key: TextKey = "reconnecting") => {
  const label = ui.reconnect.querySelector<HTMLElement>("[data-t]")!;
  label.dataset.t = key;
  label.textContent = t()[key];
  ui.reconnect.hidden = !on;
};

/** 새 버전으로 바꾸려고 새로 불러온다 (update.ts). code: 있던 방 (첫 화면이면 null) */
export function renew(code: string | null): void {
  if (code) sessionStorage.setItem(KEY, JSON.stringify({ code, at: Date.now(), renew: true }));
  showRejoin(true, "updating");
  // 표시가 한 번 그려진 뒤에
  setTimeout(() => location.reload(), 50);
}

/**
 * 끊겼을 때: 서버가 그 방을 받아 주면 새로 불러온다. 못 하면 fail (gone: 방이 없어짐).
 * 돌려준 함수로 그만둔다 (직접 나갈 때)
 */
export function rejoin(code: string, fail: (gone: boolean) => void): () => void {
  if (rejoinedAt && Date.now() - rejoinedAt < LOOP && !wentAway && !renewed) {
    fail(false);
    return () => {};
  }
  showRejoin(true);
  let start = Date.now();
  let stopped = false;
  let timer = 0;
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onShow);
    showRejoin(false);
  };
  // 앱으로 돌아오면 바로 (그만두기까지 기다린 시간도 다시 센다)
  const onShow = () => {
    if (document.hidden || stopped) return;
    clearTimeout(timer);
    start = Date.now();
    void attempt(FIRST_WAIT);
  };
  const attempt = async (wait: number) => {
    if (document.hidden) return;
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
  document.addEventListener("visibilitychange", onShow);
  void attempt(FIRST_WAIT);
  return stop;
}
