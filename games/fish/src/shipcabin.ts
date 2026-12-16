import { coral, cream, darkTeal, fill, line, navy, oval, plant, porthole, round, wood, type BoatColor } from "./shiputil";

/** 중형·대형 선박 선실 24가지 (배열 순서가 look.cabin, number 는 그림 번호: 기본 선실이 맨 앞) 외관 그림 */
export type CabinDesign = {
  number: number;
  wall: string;
  roof: string;
  doorX?: number;
  helmPostX?: number;
  rightEdge: number;
  windows: Array<[x: number, y: number, width: number, height: number]>;
  portholes?: Array<[x: number, y: number, radius: number]>;
};

export const cabinDesigns: CabinDesign[] = [
  {
    number: 9, wall: "M175 104 H264 Q271 104 271 112 V148 Q271 154 264 154 H180 Q174 154 174 148Z",
    roof: "M166 104 Q166 98 174 98 H267 Q276 98 280 105 Q281 108 275 108 H170 Q166 108 166 104Z",
    doorX: 184, rightEdge: 271,
    windows: [[220, 116, 41, 24]],
  },
  {
    number: 2, wall: "M165 145 L169 112 H244 Q263 110 296 145 Q303 154 290 154 H175 Q165 154 165 145Z",
    roof: "M165 110 Q165 108 172 108 H234 Q248 108 262 112 Q264 114 258 114 H174 Q168 114 165 110Z",
    doorX: 175, rightEdge: 298,
    windows: [],
  },
  {
    number: 3, wall: "M171 100 H269 V143 Q269 154 258 154 H182 Q171 154 171 143Z",
    roof: "M157 101 Q170 76 220 73 Q270 76 283 101 Q285 107 277 107 H163 Q155 107 157 101Z",
    doorX: 184, rightEdge: 269,
    windows: [], portholes: [[240, 125, 13]],
  },
  {
    number: 4, wall: "M153 96 H227 V115 H262 Q283 115 289 146 Q291 154 281 154 H164 Q153 154 153 144Z",
    roof: "M146 95 L151 90 Q153 89 157 89 H224 L240 92 Q244 93 240 96 L233 99 H148 Q142 99 146 95Z M222 111 H265 Q282 111 287 122 H222Z",
    doorX: 165, rightEdge: 289,
    windows: [[229, 127, 43, 16]], portholes: [[209, 119, 10]],
  },
  {
    number: 5, wall: "M141 97 Q141 88 155 88 H254 Q277 88 284 143 Q286 154 274 154 H154 Q141 154 141 141Z",
    roof: "M132 92 L138 85 Q140 84 144 84 H266 L290 89 Q295 90 291 93 L280 97 H136 Q129 97 132 92Z",
    doorX: 156, rightEdge: 284,
    windows: [], portholes: [[202, 124, 11], [231, 124, 11]],
  },
  {
    number: 6, wall: "M140 105 H244 Q270 105 302 143 Q311 154 293 154 H150 Q140 154 140 144Z",
    roof: "M132 103 L141 97 H246 L280 101 Q284 102 280 105 L272 108 H134 Q128 108 132 103Z",
    doorX: 155, rightEdge: 305,
    windows: [],
  },
  {
    number: 7, wall: "M147 95 Q147 87 161 87 H265 Q279 87 279 102 V142 Q279 154 267 154 H158 Q147 154 147 143Z",
    roof: "M133 97 C140 76 162 66 213 66 C264 66 286 76 293 97 Q295 103 287 103 H139 Q131 103 133 97Z",
    doorX: 161, rightEdge: 279,
    windows: [[193, 109, 77, 36]],
  },
  {
    number: 8, wall: "M160 90 H252 V154 H168 Q160 154 160 146Z",
    roof: "M152 88 Q152 82 160 82 H327 L345 86 Q350 91 342 91 H156 Q152 91 152 88Z",
    doorX: 172, helmPostX: 330.5, rightEdge: 344,
    windows: [[208, 114, 33, 23]],
  },
  {
    number: 1, wall: "M160 109 Q160 95 179 95 H250 Q276 95 285 130 L290 146 Q292 154 282 154 H170 Q160 154 160 144Z",
    roof: "M153 101 L158 95 Q160 93 166 93 H264 L288 98 Q292 99 288 102 L278 105 H156 Q150 105 153 101Z",
    doorX: 174, rightEdge: 290,
    windows: [[215, 114, 27, 23], [246, 114, 26, 23]],
  },
  {
    number: 10, wall: "M150 150 L162 100 H288 L281 139 Q280 154 269 154 H155 Q150 154 150 150Z",
    roof: "M153 101 L167 94 H295 Q300 94 296 99 L289 104 H156 Q150 104 153 101Z",
    doorX: 166, rightEdge: 285,
    windows: [[201, 112, 36, 25], [241, 112, 34, 25]],
  },
  {
    number: 11, wall: "M165 145 V101 H241 Q260 101 267 129 L271 145 Q273 154 260 154 H175 Q165 154 165 145Z",
    roof: "M157 98 Q168 92 194 92 H233 Q250 92 261 100 Q264 104 257 104 H161 Q153 104 157 98Z",
    doorX: 178, rightEdge: 271,
    windows: [], portholes: [[235, 129, 19]],
  },
  {
    number: 12, wall: "M142 146 L150 108 H276 Q282 108 284 116 L294 146 Q296 154 287 154 H149 Q141 154 142 146Z",
    roof: "M141 105 L161 99 H260 L289 105 Q294 110 284 110 H144 Q137 110 141 105Z",
    doorX: 155, rightEdge: 294,
    windows: [], portholes: [[205, 131, 12], [236, 131, 12], [267, 131, 12]],
  },
  {
    number: 13, wall: "M161 102 H279 V143 Q279 154 266 154 H174 Q161 154 161 143Z",
    roof: "M151 103 Q159 67 220 67 Q281 67 289 103 Q291 107 285 107 H155 Q149 107 151 103Z",
    doorX: 207, rightEdge: 279, windows: [],
  },
  {
    number: 14, wall: "M150 118 Q151 105 172 105 H265 Q287 105 288 123 L283 148 Q282 154 274 154 H164 Q156 154 155 148Z",
    roof: "M139 116 Q145 98 173 86 Q212 71 255 84 Q289 95 299 116 Q300 121 290 120 Q216 107 148 120 Q137 122 139 116Z",
    rightEdge: 288, windows: [],
  },
  {
    number: 15, wall: "M161 100 H260 Q283 103 283 146 Q283 154 271 154 H175 Q162 154 161 142Z",
    roof: "M145 79 Q168 99 210 95 Q271 88 293 111 Q241 104 194 113 Q158 119 145 79Z",
    doorX: 239, rightEdge: 283, windows: [],
  },
  {
    number: 16, wall: "M146 96 H288 V154 H146Z",
    roof: "M133 97 L144 89 H290 L301 97 Q304 101 296 101 H138 Q131 101 133 97Z",
    doorX: 204, rightEdge: 288, windows: [],
  },
  {
    number: 17, wall: "M158 133 Q158 103 188 101 H252 Q274 101 282 131 Q287 154 264 154 H179 Q158 154 158 133Z",
    roof: "M150 119 Q157 92 203 91 Q198 76 183 69 Q212 65 229 91 Q276 93 288 118 Q262 105 231 109 Q181 103 150 119Z",
    doorX: 213, rightEdge: 284,
    windows: [], portholes: [[187, 130, 16], [259, 129, 11]],
  },
  {
    number: 18, wall: "M151 104 H282 V144 Q282 154 270 154 H166 Q151 154 151 142Z",
    roof: "M141 101 Q212 92 292 101 L285 108 H147Z",
    doorX: 247, rightEdge: 282, windows: [[160, 115, 77, 28]],
  },
  {
    number: 19, wall: "M159 103 H279 L285 154 H153Z",
    roof: "M137 89 Q216 112 301 89 Q289 120 219 110 Q151 120 137 89Z",
    rightEdge: 285, windows: [],
  },
  {
    number: 20, wall: "M151 113 L233 105 Q257 104 295 147 Q300 154 285 154 H166Z",
    roof: "M119 93 L215 99 L251 97 L274 109 L173 113 L144 110 L166 106Z",
    doorX: 173, rightEdge: 295, windows: [],
  },
  {
    number: 21, wall: "M166 143 Q166 90 219 88 Q267 87 279 145 Q280 154 265 154 H179 Q165 154 166 143Z",
    roof: "M150 120 Q167 81 221 83 Q259 73 288 112 Q246 114 221 97 Q195 119 150 120Z",
    doorX: 207, rightEdge: 279, windows: [],
  },
  {
    number: 22, wall: "M147 117 L181 92 H259 L289 118 L275 154 H161Z",
    roof: "M138 120 L184 83 H249 L299 120 L260 110 L217 91 L178 110Z",
    rightEdge: 289, windows: [],
  },
  {
    number: 23, wall: "M150 125 Q165 97 206 97 H258 L292 142 Q296 154 284 154 H164 Q150 154 150 125Z",
    roof: "M137 121 C158 75 195 118 228 87 Q257 62 291 103 Q267 91 251 108 Q215 128 187 114 Q162 108 137 121Z",
    doorX: 236, rightEdge: 292, windows: [], portholes: [[183, 133, 12], [214, 135, 10]],
  },
  {
    number: 24, wall: "M152 101 H276 V154 H152Z",
    roof: "M142 105 L164 90 H261 L286 105Z",
    doorX: 166, rightEdge: 276, windows: [[204, 121, 59, 23]],
  },
];
export function cabinDetails(ctx: CanvasRenderingContext2D, cabin: CabinDesign, roof: BoatColor, aspect: number) {
  switch (cabin.number) {
    case 1: // 창가 꽃상자
      for (const [x, y, color] of [[220, 131, coral], [235, 128, "#ffc368"], [250, 132, coral], [265, 129, "#ffc368"]] as const) {
        oval(ctx, x, 137, 9, 4, "#779666");
        oval(ctx, x, y, 7, 4, color);
        oval(ctx, x, y, 4, 6, color);
        oval(ctx, x, y, 2, 1.5, cream);
      }
      round(ctx, 212, 138, 62, 9, 4, "#bc8056");
      round(ctx, 209, 137, 68, 4, 2, wood);
      break;
    case 2: // 선체 방향으로 길게 이어지는 조종실 유리
      fill(ctx, "M208 137 V124 Q208 119 214 119 H243 Q255 119 279 139 Q282 142 275 142 H213 Q208 142 208 137Z", roof.bottom);
      fill(ctx, "M212 138 V123 H238 L248 138Z M244 123 Q252 123 271 138 H254Z", "#84cbdc");
      fill(ctx, "M224 123 H233 L222 138 H213Z", "#b9e5ea");
      round(ctx, 209, 146, 44, 3, 1.5, coral);
      break;
    case 3: // 고양이 귀와 얼굴
      fill(ctx, "M166 95 Q160 56 173 61 L203 80 M238 80 L267 61 Q280 56 274 95", roof.side);
      fill(ctx, "M174 83 L173 69 L188 78Z M252 78 L267 69 L266 83Z", "#f3ad98");
      for (const x of [204, 236]) oval(ctx, x, 89, 3, 3, cream);
      line(ctx, "M212 95 Q216 99 220 94 Q224 99 228 95", cream, 2);
      break;
    case 4: // 낚시점의 물고기 간판과 진열대
      fill(ctx, "M238 97 L250 103 Q263 90 282 104 Q269 119 250 108 L238 114Z", coral);
      oval(ctx, 272, 103, 2, 1.5, darkTeal);
      round(ctx, 222, 142, 59, 5, 2, wood);
      for (const x of [238, 250, 262]) {
        round(ctx, x - 3, 131, 6, 10, 3, cream);
        round(ctx, x - 3, 131, 6, 5, 2, coral);
      }
      break;
    case 5: // 증기선 구명환
      ctx.save();
      ctx.translate(258, 126);
      ctx.scale(1, aspect);
      oval(ctx, 0, 0, 14, 14, coral);
      line(ctx, "M0 -11 V11 M-11 0 H11", "#fffaf0", 6);
      oval(ctx, 0, 0, 7, 7, roof.bottom);
      ctx.restore();
      break;
    case 6: // 카페 차양과 커피잔
      round(ctx, 188, 115, 83, 27, 5, "#8f654d");
      for (let i = 0; i < 9; i++) {
        const x = 185 + i * 10;
        const fabric = i % 2 ? cream : coral;
        round(ctx, x, 106, 10, 17, 5, fabric);
        round(ctx, x, 106, 10, 11, 1, fabric);
      }
      round(ctx, 183, 140, 96, 6, 3, wood);
      line(ctx, "M225 130 Q234 130 225 136", cream, 2);
      round(ctx, 212, 128, 13, 12, 4, cream);
      ctx.save();
      ctx.translate(253, 139);
      ctx.scale(0.52, 0.52);
      plant(ctx, 0, 0);
      ctx.restore();
      break;
    case 7: // 유리 온실
      fill(ctx, "M146 97 Q157 74 210 73 V97Z M216 73 Q269 74 280 97 H216Z", "#a9dce3");
      line(ctx, "M174 98 Q177 80 194 71 M252 98 Q249 80 232 71", roof.side, 5);
      for (const [x, scale] of [[206, 0.53], [228, 0.84], [252, 0.65]]) {
        ctx.save();
        ctx.translate(x, 142);
        ctx.scale(scale, scale);
        plant(ctx, 0, 0);
        ctx.restore();
      }
      round(ctx, 191, 143, 79, 5, 2, wood);
      break;
    case 13: // 천체 관측실
      ctx.save();
      ctx.translate(225, 72);
      ctx.rotate(-0.48);
      round(ctx, -7, -5, 42, 10, 3, "#ffc66e");
      round(ctx, 14, -8, 28, 16, 3, roof.bottom);
      round(ctx, 37, -11, 7, 22, 3, "#ffda86");
      round(ctx, 44, -7, 4, 14, 2, "#9adbe5");
      ctx.restore();
      fill(ctx, "M204 75 A13 13 0 1 0 218 93 Q201 94 204 75Z", "#ffda86");
      fill(ctx, "M174 90 l3 -7 3 7 6 2 -6 2 -3 6 -3 -6 -6 -2Z M247 84 l3 -7 3 7 6 2 -6 2 -3 6 -3 -6 -6 -2Z", cream);
      for (const x of [183, 257]) {
        ctx.save();
        ctx.translate(x, 131);
        ctx.scale(1, aspect);
        oval(ctx, 0, 0, 14, 14, navy);
        fill(ctx, "M0 -11 L3 -3 L10 0 L3 3 L0 11 L-3 3 L-10 0 L-3 -3Z", "#ffdc80");
        ctx.restore();
      }
      break;
    case 14: // 등껍질 무늬와 중앙 승강구
      line(ctx, "M173 87 L190 99 L181 114 M190 99 H242 L255 85 M242 99 L252 114", "#bfdaa0", 4);
      fill(ctx, "M197 154 V138 L207 120 H231 L241 138 V154Z", roof.bottom);
      fill(ctx, "M204 154 V139 L211 126 H227 L234 139 V154Z", "#865f47");
      for (const x of [177, 261]) {
        ctx.save();
        ctx.translate(x, 134);
        ctx.scale(1, aspect);
        fill(ctx, "M-15 0 L-8 -13 H8 L15 0 L8 13 H-8Z", "#79aa73");
        fill(ctx, "M-10 0 L-5 -9 H5 L10 0 L5 9 H-5Z", "#a2d9df");
        ctx.restore();
      }
      break;
    case 15: // 깃털 처마와 금빛 왕관
      fill(ctx, "M154 82 Q179 94 216 94 Q182 105 154 82Z M145 94 Q170 106 195 105 Q159 118 145 94Z M149 109 Q167 116 187 111 Q164 126 149 109Z", "#fff9ec");
      fill(ctx, "M218 92 L213 77 L225 83 L232 71 L239 83 L251 77 L246 92Z", "#f0b751");
      oval(ctx, 232, 85, 3, 3.5, coral);
      for (const x of [183, 212]) {
        round(ctx, x - 12, 116, 24, 30, 12, roof.bottom);
        round(ctx, x - 9, 119, 18, 24, 9, "#a3dbe1");
      }
      break;
    case 16: // 외륜 여객선
      for (const x of [175, 259]) {
        round(ctx, x - 9, 58, 18, 32, 2, "#bb6051");
        round(ctx, x - 9, 70, 18, 6, 0, cream);
        round(ctx, x - 13, 54, 26, 8, 3, roof.bottom);
      }
      for (const x of [151, 176, 235, 260]) {
        round(ctx, x, 110, 22, 31, 11, roof.bottom);
        round(ctx, x + 3, 113, 16, 25, 8, "#94cdd8");
        round(ctx, x, 124, 22, 17, 0, roof.bottom);
        round(ctx, x + 3, 124, 16, 17, 0, "#94cdd8");
      }
      for (const x of [144, 232]) {
        round(ctx, x, 141, 58, 5, 2, coral);
        round(ctx, x, 150, 58, 4, 1, roof.side);
      }
      break;
    case 17: // 등지느러미 아래의 흰 무늬와 물방울 창
      fill(ctx, "M167 106 Q181 92 198 97 Q188 106 167 106Z", cream);
      fill(ctx, "M241 98 Q257 96 270 107 Q254 107 241 98Z", cream);
      oval(ctx, 247, 142, 3, 3 * aspect, "#8bc8d9");
      oval(ctx, 254, 146, 2, 2 * aspect, "#8bc8d9");
      break;
    case 8: // 개방형 조타실의 창턱과 처마 아래 황동 종
      round(ctx, 223, 116, 3, 19, 1, roof.bottom);
      round(ctx, 205, 137, 39, 4, 2, "#bc8056");
      round(ctx, 166, 99, 80, 3, 1.5, wood);
      line(ctx, "M264 94 V100", "#88694f", 2.5);
      oval(ctx, 264, 110, 2.5, 2, "#9d673b");
      fill(ctx, "M256 109 Q259 106 259 103 A5 5 0 0 1 269 103 Q269 106 272 109Z", "#ffc768");
      break;
    case 18:
      fill(ctx, "M175 98 A41 28 0 0 1 257 98Z", "#f8a34f");
      line(ctx, "M216 57 V64 M180 65 L186 71 M253 65 L247 71 M163 81 L171 84 M270 81 L262 84", "#ffd071", 5);
      line(ctx, "M185 117 V141 M212 117 V141", roof.bottom, 3);
      break;
    case 19:
      round(ctx, 168, 116, 101, 38, 3, "#875045");
      for (const x of [174, 197, 220, 243]) {
        round(ctx, x, 119, 19, 31, 1, "#ffd492");
        line(ctx, `M${x + 9} 120 v30 M${x} 134 h19`, "#b36a4d", 2);
      }
      for (const x of [148, 290]) {
        line(ctx, `M${x} 101 v28`, "#98503d", 2);
        oval(ctx, x, 118, 7, 9, coral);
      }
      break;
    case 20:
      fill(ctx, "M206 116 L245 112 L277 140 H205Z", "#344c74");
      fill(ctx, "M214 120 L241 117 L264 135 H212Z", "#9ddae2");
      fill(ctx, "M202 145 L277 144 L241 150Z", coral);
      break;
    case 21:
      fill(ctx, "M216 89 Q176 77 182 57 Q207 55 216 89 Q217 55 250 57 Q242 84 216 89Z", "#9bc662");
      line(ctx, "M160 115 L219 90 L275 108", "#c1df89", 3);
      fill(ctx, "M181 142 Q169 125 191 117 Q205 131 181 142Z M257 142 Q233 131 247 117 Q269 125 257 142Z", roof.bottom);
      oval(ctx, 187, 130, 6, 7, "#a7dedd");
      oval(ctx, 251, 130, 6, 7, "#a7dedd");
      break;
    case 22:
      fill(ctx, "M200 154 V129 L218 111 L236 129 V154Z", roof.bottom);
      line(ctx, "M218 117 V154", "#ffc66e", 2);
      for (const x of [179, 257]) {
        fill(ctx, `M${x} 111 l16 15 -16 18 -16 -18Z`, "#e87573");
        fill(ctx, `M${x} 116 l11 10 -11 12 -11 -12Z`, "#ffd071");
      }
      fill(ctx, "M183 84 L218 65 L250 84 L218 96Z", "#ffc66e");
      fill(ctx, "M183 84 L218 65 V84 H250 L218 96 V84Z", "#e87573");
      break;
    case 23:
      fill(ctx, "M151 103 Q167 90 193 98 Q212 103 231 84 Q263 58 290 102 Q268 83 251 95 Q223 116 192 106 Q166 98 151 103Z", "#94e2e2");
      oval(ctx, 212, 83, 5, 5, cream);
      oval(ctx, 198, 90, 3, 3, cream);
      break;
    case 24:
      for (let i = 0; i < 9; i++) {
        round(ctx, 142 + i * 16, 103, 16, 13, 5, i % 2 ? cream : roof.side);
      }
      line(ctx, "M233 123 V143", roof.bottom, 3);
      round(ctx, 200, 144, 67, 5, 2, coral);
      break;
  }
}

export function drawCabinExterior(ctx: CanvasRenderingContext2D, cabin: CabinDesign, roof: BoatColor, aspect: number) {
  if (cabin.number === 1 || cabin.number === 5) {
    const steam = cabin.number === 5;
    const x = steam ? 218 : 246;
    const y = steam ? 53 : 78;
    const width = steam ? 24 : 15;
    round(ctx, x, y, width, 36, 3, coral);
    if (steam) round(ctx, x, y + 13, width, 7, 0, cream);
    round(ctx, x - 3, y, width + 6, 7, 3, roof.bottom);
  }
  if (cabin.helmPostX !== undefined) {
    const x = cabin.helmPostX;
    line(ctx, `M${x - 17} 92 L${x} 107`, cream, 5);
    round(ctx, x - 3.5, 90, 7, 64, 2, cream);
    round(ctx, x - 5, 106, 10, 4, 1, roof.side);
    round(ctx, x - 7, 147, 14, 7, 2, roof.bottom);
    round(ctx, x - 7, 147, 14, 2, 1, wood);
  }
  fill(ctx, cabin.wall, cream);
  ctx.save();
  ctx.translate(0, cabin.number === 2 ? 1.5 : 3);
  fill(ctx, cabin.roof, roof.bottom);
  ctx.restore();
  fill(ctx, cabin.roof, roof.side);
  const { doorX } = cabin;
  if (doorX !== undefined) {
    const doorTop = cabin.number === 2 ? 119 : 115;
    round(ctx, doorX, doorTop, 26, 154 - doorTop, 8, roof.bottom);
    ctx.save();
    ctx.translate(doorX + 13, doorTop + 11);
    ctx.scale(1, aspect);
    oval(ctx, 0, 0, 7, 7, "#8bc8d9");
    oval(ctx, -2.4, -2.8, 3.3, 1.4, "#c8e7e9");
    ctx.restore();
    oval(ctx, doorX + 20, 142, 1.6, 1.6, "#efc981");
  }
  for (const [x, y, w, h] of cabin.windows) {
    round(ctx, x, y, w, h, 8, roof.bottom);
    round(ctx, x + 3, y + 3, w - 6, h - 6, 5, "#8bc8d9");
    round(ctx, x + 6, y + 5, Math.min(w - 12, 15), 1.5, 1, "#c8e7e9");
  }
  for (const [x, y, r] of cabin.portholes ?? []) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, aspect);
    porthole(ctx, 0, 0, r, roof.bottom);
    ctx.restore();
  }
  cabinDetails(ctx, cabin, roof, aspect);
}
