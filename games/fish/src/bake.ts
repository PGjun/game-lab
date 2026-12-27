/**
 * 안 바뀌는 그림을 한 번 구워 두고 붙인다: 매 프레임 선·곡선을 다시 긋는 대신 그림 한 장 붙이기 (느린 폰에서 큰 차이).
 * 움직이는 물건은 안 움직이는 부분만 굽고, 움직이는 부분은 구운 그림을 옮기거나(흔들림) 따로 그린다.
 */

/** 그림이 들어갈 네모 (그리는 곳 좌표) */
export type Box = { x: number; y: number; w: number; h: number };

/** 구운 그림을 이만큼까지 두고, 오래 안 쓴 것부터 버린다 */
const KEEP = 160;
const cache = new Map<string, HTMLCanvasElement>();

/** 이 앞글자로 구운 그림을 모두 버린다: 다시 안 쓸 큰 그림이 폰 메모리를 차지하지 않게 */
export function dropBaked(prefix: string): void {
  for (const [id, img] of cache)
    if (id.startsWith(prefix)) {
      img.width = img.height = 0;
      cache.delete(id);
    }
}

/** 굽는 해상도: 지금 변환의 배율을 0.25 단위로 올려 잡는다 (조금 크게 구워야 붙일 때 안 흐리다) */
function resOf(ctx: CanvasRenderingContext2D, scale: number): number {
  const m = ctx.getTransform();
  // 기울인 화면에서는 배율이 소수 끝자리에서 흔들린다: 딱 떨어지는 배율(2 등)이 두 장으로 구워지지 않게 조금 뺀다
  return Math.max(0.25, Math.ceil(Math.hypot(m.a, m.b) * scale * 4 - 1e-4) / 4);
}

/**
 * key 그림을 box 에 붙인다 (처음이면 paint 로 굽는다). paint 는 box 와 같은 좌표로 그린다.
 * key 는 그림이 같으면 같아야 한다 (밤낮처럼 그림이 바뀌는 것은 key 에 넣는다).
 * scale: 붙일 때 지금 변환보다 더 키우면 그만큼 크게 굽는다 (나무 크기 등)
 */
export function drawBaked(ctx: CanvasRenderingContext2D, key: string, box: Box, paint: (c: CanvasRenderingContext2D) => void, scale = 1): void {
  const res = resOf(ctx, scale);
  const id = `${key}@${res}`;
  let img = cache.get(id);
  if (img) {
    cache.delete(id);
    cache.set(id, img);
  } else {
    let reuse: HTMLCanvasElement | undefined;
    if (cache.size >= KEEP) {
      const [old, cv] = cache.entries().next().value!;
      cache.delete(old);
      reuse = cv;
    }
    img = reuse ?? document.createElement("canvas");
    img.width = Math.ceil(box.w * res);
    img.height = Math.ceil(box.h * res);
    const c = img.getContext("2d")!;
    c.setTransform(res, 0, 0, res, -box.x * res, -box.y * res);
    c.clearRect(box.x, box.y, box.w, box.h);
    paint(c);
    cache.set(id, img);
  }
  ctx.drawImage(img, box.x, box.y, img.width / res, img.height / res);
}
