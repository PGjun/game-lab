/**
 * 사료 그림: 봉투 (펫샵 · 가방 칸 · 바닥에 버린 것), 밥그릇 (펫이 먹을 때 입 앞 바닥).
 * 펫 돌보기 시안(app/src/pet-care-preview.ts)에서 정한 모양.
 */

const TAU = Math.PI * 2;

/** 사료 봉투 (가운데 기준, 높이 30쯤: 봉투 윗단 -15 ~ 바닥 +14) */
export function drawSack(c: CanvasRenderingContext2D): void {
  c.save();
  c.fillStyle = "rgba(68,87,42,0.16)";
  c.beginPath();
  c.ellipse(0, 14, 13, 3, 0, 0, TAU);
  c.fill();
  // 봉투 몸통 (아래가 살짝 볼록)
  c.fillStyle = "#e9b96e";
  c.beginPath();
  c.moveTo(-10, -10);
  c.lineTo(10, -10);
  c.quadraticCurveTo(13, 3, 11, 13);
  c.quadraticCurveTo(0, 15.5, -11, 13);
  c.quadraticCurveTo(-13, 3, -10, -10);
  c.fill();
  // 접힌 윗단
  c.fillStyle = "#d39a4f";
  c.beginPath();
  c.moveTo(-10.5, -15);
  c.lineTo(10.5, -15);
  c.lineTo(10, -9);
  c.lineTo(-10, -9);
  c.closePath();
  c.fill();
  c.strokeStyle = "#b57b38";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(-10, -9);
  c.lineTo(10, -9);
  c.stroke();
  // 딱지와 발바닥
  c.fillStyle = "#fff5df";
  c.beginPath();
  c.roundRect(-7, -5, 14, 12, 3);
  c.fill();
  c.fillStyle = "#e5604f";
  c.beginPath();
  c.ellipse(0, 3, 3, 2.4, 0, 0, TAU);
  c.fill();
  for (const [dx, dy] of [[-3.4, -0.6], [-1.2, -2.2], [1.2, -2.2], [3.4, -0.6]]) {
    c.beginPath();
    c.arc(dx, dy, 1.1, 0, TAU);
    c.fill();
  }
  // 봉투 밖으로 굴러 나온 사료 알
  c.fillStyle = "#c98a4b";
  for (const [dx, dy] of [[12, 13], [14.5, 12], [-13, 13.5]]) {
    c.beginPath();
    c.arc(dx, dy, 1.4, 0, TAU);
    c.fill();
  }
  c.restore();
}

/** 밥그릇 (x, y: 바닥 자리) */
export function drawBowl(c: CanvasRenderingContext2D, x: number, y: number): void {
  c.save();
  c.translate(x, y);
  c.fillStyle = "rgba(68,87,42,0.18)";
  c.beginPath();
  c.ellipse(0, 1, 9, 2.6, 0, 0, TAU);
  c.fill();
  c.fillStyle = "#e5604f";
  c.beginPath();
  c.moveTo(-8, -5);
  c.lineTo(8, -5);
  c.quadraticCurveTo(7, 1, 0, 1);
  c.quadraticCurveTo(-7, 1, -8, -5);
  c.fill();
  c.fillStyle = "#b8473b";
  c.beginPath();
  c.ellipse(0, -5, 8, 2.2, 0, 0, TAU);
  c.fill();
  c.fillStyle = "#c98a4b";
  for (const [dx, dy] of [[-4, -6.2], [-1, -6.8], [2.5, -6.3], [5, -5.6], [0.5, -5.4], [-3, -5]]) {
    c.beginPath();
    c.arc(dx, dy, 1.3, 0, TAU);
    c.fill();
  }
  c.restore();
}
