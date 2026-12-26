/**
 * 새 버전으로 스스로 바꾸기: 배포해도 방 서버가 접속을 안 끊을 수 있어서(Cloudflare 가 미룬다), 켜 둔 게임이 직접 알아본다.
 * 사이트의 version.json (vite.config.ts 가 만든다, 무료로 나가는 파일이라 서버를 안 깨운다)이 이 페이지의 이름표와 다르면
 * 한가할 때 페이지를 새로 불러온다. 방에 있었으면 그 자리로 돌아온다 (rejoin.ts 의 renew)
 */

/** 물어보는 틈 · 앱으로 돌아왔을 때는 이만큼만 지났어도 다시 묻는다 */
const EVERY = 3 * 60_000;
const BACK_GAP = 20_000;
/** 새 버전을 안 뒤: 한가한지 보는 틈 · 이만큼 이어서 한가하면 바꾼다. LATE 가 지나도록 못 바꿨으면 잠깐만 한가해도 (쉬지 않고 낚는 사람도 바뀌게) */
const LOOK = 250;
const CALM = 3000;
const LATE = 3 * 60_000;
/** 새로 불러왔는데도 예전 것이 왔으면(아직 다 안 퍼짐) 같은 버전은 이만큼 뒤에 다시 한다 */
const RETRY = 10 * 60_000;
const KEY = "update";

/** 이 페이지의 이름표 (개발 서버에는 없다) */
const mine = document.querySelector<HTMLMetaElement>('meta[name="version"]')?.content;

const tried = (v: string): boolean => {
  try {
    const k = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { v?: unknown; at?: unknown } | null;
    return k?.v === v && typeof k.at === "number" && Date.now() - k.at < RETRY;
  } catch {
    return false;
  }
};

/** calm: 지금 새로 불러와도 되나 (하던 일이 없나) · renew: 새로 불러온다 */
export function watchUpdate(calm: () => boolean, renew: () => void): void {
  if (!mine) return;
  let asked = Date.now();
  let looking = 0;

  const wait = (v: string) => {
    if (looking) return;
    const found = Date.now();
    /** 한가해진 때 (아니면 0) */
    let since = 0;
    looking = window.setInterval(() => {
      const now = Date.now();
      since = !document.hidden && navigator.onLine && calm() ? since || now : 0;
      if (!since || (now - since < CALM && now - found < LATE)) return;
      clearInterval(looking);
      sessionStorage.setItem(KEY, JSON.stringify({ v, at: Date.now() }));
      renew();
    }, LOOK);
  };
  const ask = async () => {
    if (document.hidden || looking) return;
    asked = Date.now();
    try {
      const res = await fetch("./version.json", { cache: "no-store" });
      const { v } = (res.ok ? await res.json() : {}) as { v?: unknown };
      if (typeof v === "string" && v !== mine && !tried(v)) wait(v);
    } catch {
      // 못 물었으면 다음에
    }
  };
  setInterval(() => void ask(), EVERY);
  document.addEventListener("visibilitychange", () => {
    if (Date.now() - asked > BACK_GAP) void ask();
  });
}
