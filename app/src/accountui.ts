import { accountCode, CODE_LEN, hasIdentity, identity, redeemCode, showCode, tidyCode } from "@party/net";
import { t, type TextKey } from "./texts";
import { copyText, ui } from "./ui";

/**
 * 계정 (서버 account.ts, 기기 @party/net 의 account.ts).
 * - 첫 화면: 계정 없는 기기는 "게스트로 시작" 뒤에 방 만들기·입장. 오른쪽 아래 "계정 불러오기"는 모두에게 (계정이 있으면 사라진다고 알림)
 * - 설정 창: 계정 코드 보기 → 그 자리가 "새 코드" (예전 코드는 못 쓰게)
 * - 첫 화면에 들어오면 아래에 잠깐 "게스트로 로그인했어요" (자동으로 들어간 걸 알게)
 * 불러오면 이 기기의 계정이 바뀌니 페이지를 새로 부른다 (다시 불린 뒤엔 "계정을 불러왔어요").
 */
const LOADED = "party.loaded";
/** 알림이 떠 있는 시간 (ms, style.css 의 acct-toast 애니메이션과 같게) */
const TOAST_TIME = 2600;

type View = "guest" | "home" | "load";
/** 언어가 바뀌면 다시 쓰려고 글자 키로 기억 */
let loadMsg: TextKey | null = null;
let note: TextKey | null = null;

function view(v: View) {
  ui.guestPanel.hidden = v !== "guest";
  ui.homePanel.hidden = v !== "home";
  ui.loadPanel.hidden = v !== "load";
  ui.loadBack.hidden = v !== "load";
  ui.acctLink.hidden = v === "load";
}
const homeView = () => view(hasIdentity() ? "home" : "guest");

let toastTimer = 0;
/** 아래에 잠깐 뜨는 알림 */
function toast(key: TextKey) {
  ui.acctToast.textContent = t()[key];
  ui.acctToast.hidden = true;
  void ui.acctToast.offsetWidth; // 떠 있는 중에 또 오면 애니메이션을 처음부터
  ui.acctToast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (ui.acctToast.hidden = true), TOAST_TIME);
}

function setLoadMsg(key: TextKey | null) {
  loadMsg = key;
  ui.acctMsg.textContent = key ? t()[key] : "";
}

function setNote(key: TextKey | null) {
  note = key;
  ui.acctNote.textContent = key ? t()[key] : "";
  ui.acctNote.classList.toggle("bad", key === "err_connect");
}

/** 설정 창을 열 때: 코드는 다시 가려 둔다 */
function resetRows() {
  ui.acctRows.hidden = !hasIdentity();
  ui.acctShow.hidden = false;
  ui.acctRenew.hidden = true;
  ui.acctCodeShow.hidden = true;
  ui.acctCode.textContent = "";
  setNote(null);
}

/** 내 코드 받아 보이기 (renew: 새 코드) */
async function fetchCode(renew: boolean) {
  const btn = renew ? ui.acctRenew : ui.acctShow;
  btn.disabled = true;
  const code = await accountCode(renew);
  btn.disabled = false;
  if (!code) return setNote("err_connect");
  ui.acctCode.textContent = showCode(code);
  ui.acctCodeShow.hidden = false;
  ui.acctShow.hidden = true;
  ui.acctRenew.hidden = false;
  setNote(renew ? "acctOld" : null);
}

/** settingsPanel: 계정 코드 줄을 붙일 설정 창. 돌려준 open 은 설정 창을 열 때 부른다 */
export function setupAccount(settingsPanel: HTMLElement): { open: () => void } {
  settingsPanel.append(ui.acctRows);

  ui.guest.onclick = () => {
    identity();
    view("home");
    toast("guestIn");
  };
  ui.acctLink.onclick = () => {
    ui.acctInput.value = "";
    ui.acctGo.disabled = true;
    ui.acctWarn.hidden = !hasIdentity();
    setLoadMsg(null);
    view("load");
    ui.acctInput.focus();
  };
  ui.loadBack.onclick = homeView;
  ui.acctInput.oninput = () => {
    const code = tidyCode(ui.acctInput.value);
    ui.acctInput.value = showCode(code);
    ui.acctGo.disabled = code.length < CODE_LEN;
    setLoadMsg(null);
  };
  ui.loadPanel.onsubmit = async (e) => {
    e.preventDefault();
    if (ui.acctGo.disabled) return;
    ui.acctGo.disabled = true;
    const r = await redeemCode(ui.acctInput.value);
    if (r === "ok") {
      sessionStorage.setItem(LOADED, "1");
      location.reload();
      return;
    }
    setLoadMsg(r === "bad" ? "acctBad" : "err_connect");
    ui.acctGo.disabled = false;
  };

  ui.acctShow.onclick = () => void fetchCode(false);
  ui.acctRenew.onclick = () => void fetchCode(true);
  ui.acctCopy.onclick = () => copyText(ui.acctCopy, ui.acctCode.textContent ?? "");

  homeView();
  return { open: resetRows };
}

/** 페이지를 열어 첫 화면에 왔을 때 (끊겨서 바로 방에 다시 들어갈 때는 안 부른다): 계정이 있으면 자동으로 들어갔다고 알린다 */
export function greetAccount(): void {
  if (sessionStorage.getItem(LOADED)) {
    sessionStorage.removeItem(LOADED);
    toast("acctLoaded");
  } else if (hasIdentity()) toast("guestIn");
}

/** 언어가 바뀌었을 때 남아 있는 알림 글 다시 쓰기 */
export function refreshAccount(): void {
  setLoadMsg(loadMsg);
  setNote(note);
}
