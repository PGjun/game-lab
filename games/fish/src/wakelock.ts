/**
 * 화면 켜 두기 (낚시 중에만): 찌가 물에 있는 동안 화면이 꺼지지 않게 브라우저에 부탁한다.
 * 탭이 뒤로 가면 브라우저가 풀어 버리니, 다시 보이면 또 부탁한다. 안 되는 기기면 그냥 전처럼 꺼진다.
 */
export function createWakeLock() {
  let want = false;
  let lock: WakeLockSentinel | null = null;
  let asking = false;

  const ask = async () => {
    if (!want || lock || asking || document.visibilityState !== "visible" || !("wakeLock" in navigator)) return;
    asking = true;
    try {
      const l = await navigator.wakeLock.request("screen");
      l.addEventListener("release", () => {
        if (lock === l) lock = null;
      });
      lock = l;
      // 부탁하는 사이 낚시를 그만뒀으면 바로 푼다
      if (!want) void free();
    } catch {
      // 배터리 절약 모드 등으로 거절: 전처럼 꺼진다
    }
    asking = false;
  };
  const free = async () => {
    const l = lock;
    lock = null;
    await l?.release().catch(() => {});
  };
  const onVisible = () => void ask();
  document.addEventListener("visibilitychange", onVisible);

  return {
    /** 지금 낚시 중인가 (매 프레임 불러도 바뀔 때만 일한다) */
    set(on: boolean) {
      if (on === want) return;
      want = on;
      if (on) void ask();
      else void free();
    },
    destroy() {
      want = false;
      void free();
      document.removeEventListener("visibilitychange", onVisible);
    },
  };
}
