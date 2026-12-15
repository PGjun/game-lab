import { getLang } from "@party/ui";

if (getLang() === "ja") {
  document.documentElement.lang = "ja";
  document.title = "アワータウン 入村時の読み込み画面";
  document.querySelector(".loading-back")!.textContent = "← テスト一覧";
  document.querySelector("[role=status] p")!.textContent = "プレイヤー情報を読み込み中";
}
