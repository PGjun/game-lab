import { coral, cream, fill, line, navy, oval, type BoatColor } from "./shiputil";

/** 돛 15가지 (look.sail: 0 없음 · 1 흰 돛 · 2 줄무늬 · 3 초승달 · 4 해돋이 · 5 노을 · 6 제비 · 7 새잎 · 8 가오리연 · 9 파도 · 10 별밤 · 11 거북 · 12 백조 · 13 외륜선 · 14 고래) */
export const SAILS = ["none", "plain", "stripe", "moon", "sun", "fan", "wings", "leaf", "kite", "wave", "night", "turtle", "swan", "paddle", "whale"];

export function drawPatternedSail(ctx: CanvasRenderingContext2D, sail: string, color: BoatColor) {
  switch (sail) {
    case "sun":
      line(ctx, "M-9 12 H84", "#946443", 4);
      fill(ctx, "M-4 13 H79 Q66 45 82 81 Q41 94 -4 82 Q10 50 -4 13Z", cream);
      oval(ctx, 40, 49, 17, 19, "#f29958");
      fill(ctx, "M2 57 Q22 50 41 58 T75 57 L77 66 Q56 73 39 66 T0 66Z", "#6bb9bf");
      fill(ctx, "M-1 72 Q16 65 39 72 T79 71 L82 81 Q41 94 -4 82Z", color.side);
      break;
    case "fan":
      fill(ctx, "M3 9 Q32 6 61 25 L79 48 L86 73 L72 91 L3 79Z", "#de7660");
      fill(ctx, "M4 10 Q30 6 61 25 L4 28Z M4 45 L79 48 L86 73 L4 62Z", "#f5a66f");
      line(ctx, "M1 9 L31 9 L61 25 L2 28 M2 45 L79 48 M2 62 L86 73 M2 79 L72 91", "#994f43", 2.5);
      break;
    case "wings":
      fill(ctx, "M-4 8 Q-13 34 -43 43 Q-23 42 -4 53Z", color.side);
      fill(ctx, "M-9 28 Q-16 37 -30 41 L-9 39Z", cream);
      fill(ctx, "M5 8 L83 81 Q52 72 5 89 Q21 48 5 8Z", "#fff4da");
      fill(ctx, "M13 35 L59 72 L35 73 L15 53Z", color.side);
      fill(ctx, "M15 60 L28 74 L12 78Z", coral);
      break;
    case "leaf":
      fill(ctx, "M3 90 Q5 27 81 6 Q74 21 81 40 L69 47 L80 46 Q74 86 3 90Z", "#82b76f");
      fill(ctx, "M4 89 Q5 27 81 6 Q54 55 4 89Z", "#b8d780");
      line(ctx, "M0 92 Q48 60 76 13 M27 71 L31 42 M48 51 L66 54 M25 72 L48 74", "#f4eab1", 3);
      break;
    case "kite":
      line(ctx, "M1 11 L47 3 M2 60 L40 80", "#99714b", 2);
      fill(ctx, "M46 2 L89 33 L40 81 L6 30Z", "#ffc666");
      fill(ctx, "M46 2 L44 32 L6 30Z M44 32 L89 33 L40 81Z", "#df6972");
      fill(ctx, "M44 22 L56 32 L43 45 L32 31Z", cream);
      line(ctx, "M40 80 Q53 94 73 85", "#ffe2a3", 2);
      fill(ctx, "M49 81 L63 93 L65 82 L49 92Z", coral);
      break;
    case "wave":
      fill(ctx, "M4 11 C99 -3 100 60 74 88 Q43 77 4 90 Q24 54 4 11Z", "#39739b");
      fill(ctx, "M12 70 Q30 68 41 42 Q55 13 77 38 Q62 31 58 46 Q53 61 81 60 L79 72 Q53 63 34 76 L8 80Z", "#90deda");
      fill(ctx, "M26 61 Q42 50 43 36 C50 14 77 20 78 42 Q71 30 63 37 Q62 31 55 34 Q57 43 48 45 Q41 60 26 61Z", cream);
      oval(ctx, 30, 35, 3, 3, cream);
      oval(ctx, 36, 25, 2, 2, cream);
      break;
    case "night":
      fill(ctx, "M3 6 Q33 23 79 17 Q55 51 86 82 L52 73 L32 90 L4 80 Q17 44 3 6Z", "#514e89");
      line(ctx, "M18 59 L32 36 L52 52 L65 30", "#b7a9dc", 2);
      for (const [x, y] of [[18, 59], [32, 36], [65, 30]]) oval(ctx, x, y, 3, 3, cream);
      fill(ctx, "M52 35 L56 48 L67 52 L56 56 L52 70 L48 56 L37 52 L48 48Z", "#ffdb79");
      break;
    case "turtle":
      fill(ctx, "M4 9 Q53 2 78 34 L86 65 Q55 91 4 85 L13 49Z", "#dceaa4");
      fill(ctx, "M29 29 L50 25 L64 43 L56 63 L34 67 L20 49Z", "#679d79");
      line(ctx, "M29 29 L20 9 M50 25 L57 17 M64 43 L80 41 M56 63 L65 77 M34 67 L27 85 M20 49 H13", "#89b579", 4);
      break;
    case "swan":
      fill(ctx, "M4 90 Q18 32 90 4 Q87 27 60 43 L85 32 Q81 51 53 62 L72 58 Q55 83 4 90Z", "#fff8eb");
      fill(ctx, "M5 88 Q59 51 74 22 Q36 42 5 88Z", "#f9d4cd");
      line(ctx, "M2 91 Q35 58 62 34", "#ebb357", 3);
      break;
    case "paddle":
      line(ctx, "M-5 9 H80 M-5 48 H88", "#8c563c", 3);
      fill(ctx, "M2 10 H78 L69 41 Q39 36 2 43Z M2 49 H86 L77 89 Q42 80 2 88Z", "#fff0d2");
      fill(ctx, "M16 10 H35 L31 39 L14 41Z M50 10 H67 L60 40 H43Z M17 49 H36 L32 84 L14 86Z M54 49 H74 L66 87 L47 85Z", "#da6355");
      break;
    case "whale":
      fill(ctx, "M5 4 Q101 37 85 84 Q45 70 5 89 Q20 50 5 4Z", "#72cbd8");
      fill(ctx, "M40 72 Q41 54 32 51 Q20 47 21 30 Q39 30 46 45 Q56 34 70 39 Q67 54 54 55 Q48 57 49 70Z", "#345988");
      line(ctx, "M17 71 Q29 64 42 70 T74 69", cream, 4);
      oval(ctx, 43, 30, 4, 4, cream);
      oval(ctx, 51, 23, 2, 2, cream);
      break;
  }
}

/** fold: 접은 정도 (0 활짝 ~ 1 접음). 다리 밑을 지날 때 돛대째 밑동으로 내려간다 */
export function drawSail(ctx: CanvasRenderingContext2D, x: number, sail: string, color: BoatColor, fold = 0) {
  if (sail === "none") return;
  ctx.save();
  ctx.translate(x, 13 + 121 * 0.84 * fold);
  ctx.scale(1, 1 - 0.84 * fold);
  line(ctx, "M0 121 V0", "#88694f", 4);
  oval(ctx, 0, 0, 3.5, 3.5, "#efc981");
  ctx.scale(1, 0.88);
  if (sail !== "plain" && sail !== "stripe" && sail !== "moon") {
    drawPatternedSail(ctx, sail, color);
    ctx.restore();
    return;
  }
  const cloth = "M4 5 Q65 51 80 87 Q43 80 4 93 Q18 52 4 5Z";
  fill(ctx, cloth, sail === "moon" ? navy : cream);
  ctx.clip(new Path2D(cloth));
  if (sail === "stripe") {
    fill(ctx, "M0 27 Q36 20 63 25 V39 Q32 34 0 41Z M0 55 Q47 44 80 53 V67 Q47 58 0 69Z", color.side);
  } else if (sail === "moon") {
    fill(ctx, "M37 43 A15 15 0 1 0 53 65 Q32 67 37 43Z M51 46 L53 51 L58 53 L53 55 L51 60 L49 55 L44 53 L49 51Z", "#ffe39f");
  }
  fill(ctx, "M0 5 Q27 49 10 91 L0 96Z M0 86 Q46 74 82 84 V98 H0Z", "#74432726");
  ctx.restore();
}

