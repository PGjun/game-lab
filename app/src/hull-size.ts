import { drawBoatBack, drawBoatFront } from "../../games/fish/src/boat";
import type { ShownBoat } from "../../games/fish/src/boatctl";
import { BOAT_KINDS, LIFEBOAT, shipIndex } from "../../games/fish/src/boats";
import { HULL_SIZES, landBoxOf, type HullSize } from "../../games/fish/src/hullsize";
import { freshShip, LOOK_COUNT } from "../../games/fish/src/ships";

/** 배 크기 재기 페이지: 게임 배 그림을 그려 보고 선체 크기를 읽는다 (규칙은 hullsize.ts) */
/** 살피는 범위 (배 자리 기준 px) · 읽는 배율 */
const X = 260, TOP = -220, BOTTOM = 80, RES = 2;

function shown(kind: number, hull: number): ShownBoat {
  const ship = shipIndex(kind) < 0 ? undefined : { look: { ...freshShip().look, hull }, lv: 0 };
  return { id: 0, kind, owner: 0, x: 0, y: 0, f: 1, helm: -1, riders: [], vx: 0, vy: 0, moving: false, ship } as ShownBoat;
}
function canvas(kind: number, hull: number): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = X * 2 * RES;
  cv.height = (BOTTOM - TOP) * RES;
  const c = cv.getContext("2d", { willReadFrequently: true })!;
  c.setTransform(RES, 0, 0, RES, X * RES, -TOP * RES);
  drawBoatBack(c, shown(kind, hull), 0);
  drawBoatFront(c, shown(kind, hull), 0);
  return cv;
}
/** 선체는 넓은 줄이 이어진 곳: 돛·선실·굴뚝은 좁아서 빠진다. 바닥은 둥글어 조금 좁은 줄까지 */
function measure(cv: HTMLCanvasElement): HullSize {
  const px = cv.getContext("2d")!.getImageData(0, 0, cv.width, cv.height).data;
  const rows = Array.from({ length: cv.height }, (_, y) => {
    let a = -1, z = -1, n = 0;
    for (let x = 0; x < cv.width; x++) if (px[(y * cv.width + x) * 4 + 3] > 128) { if (a < 0) a = x; z = x; n++; }
    return { n, half: (z - a) / 2 / RES };
  });
  const most = Math.max(...rows.map((r) => r.n)), at = (y: number) => TOP + y / RES;
  const top = rows.findIndex((r) => r.n > most * 0.72), bottom = rows.reduce((last, r, y) => (r.n > most * 0.25 ? y : last), 0);
  return [at(top), at(bottom), rows[Math.round(bottom - (bottom - top) * 0.6)].half];
}

const list = document.querySelector(".hull-list")!;
const lines: string[] = [], changed: string[] = [];
for (const kind of [...BOAT_KINDS.keys(), LIFEBOAT]) {
  const sizes = Array.from({ length: shipIndex(kind) < 0 ? 1 : LOOK_COUNT.hull }, (_, hull) => {
    const cv = canvas(kind, hull), size = measure(cv), b = landBoxOf(size), was = HULL_SIZES[kind]?.[hull];
    if (!was || was.some((v, i) => v !== size[i])) changed.push(`${kind}번 배 ${hull}번 선체`);
    const c = cv.getContext("2d")!;
    c.strokeStyle = "#e00";
    c.strokeRect(-b.w, b.y0, b.w * 2, b.y1 - b.y0);
    cv.style.cssText = "display: inline-block; width: 300px; margin: 0 8px 8px 0";
    cv.title = `${kind}번 배 ${hull}번 선체`;
    list.append(cv);
    return size;
  });
  lines.push(`  ${kind}: [${sizes.map((s) => `[${s.join(", ")}]`).join(", ")}],`);
}
document.querySelector(".hull-table")!.textContent = lines.join("\n");
document.querySelector(".hull-state")!.textContent = changed.length ? `표와 다름: ${changed.join(", ")}` : "표와 같음";
