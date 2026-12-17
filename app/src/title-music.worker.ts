import { campTitle } from "./camp-title";

// 첫 화면의 애니메이션과 입력을 막지 않도록 합성은 별도 스레드에서 한다.
const [left, right] = campTitle(24000);
self.postMessage([left, right], { transfer: [left.buffer, right.buffer] });
