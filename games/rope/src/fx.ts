import { ITEM_LOOK } from "./look";
import type { GameEvent, ItemKind } from "./types";

/** 꽃잎·잎사귀 (빙글빙글 돌며 천천히 떨어진다) */
type Particle = {
  x: number; y: number; vx: number; vy: number; rot: number; vr: number;
  life: number; max: number; color: string; size: number;
};
type Floater = { x: number; y: number; text: string; color: string; life: number };

const FLOAT_TIME = 0.9;

const PETALS = ["#ffffff", "#ffd1e3", "#fff1a6", "#8fd06a"];

/** 화면에만 보이는 효과 (꽃잎, +1 글자, 흔들림). 방장·손님이 각자 그린다. */
export class Fx {
  particles: Particle[] = [];
  floaters: Floater[] = [];
  shake = 0;
  flash = 0;
  /** 플레이어별 맞은 뒤 깜빡이는 시간 */
  hurt: [number, number] = [0, 0];
  font = "sans-serif";

  constructor(private itemLabel: (kind: ItemKind) => string) {}

  apply(ev: GameEvent): void {
    switch (ev.e) {
      case "cut":
        this.burst(ev.x, ev.y, PETALS, 14);
        this.float(ev.x, ev.y, "+1", "#ffffff");
        break;
      case "hit":
        this.burst(ev.x, ev.y, ["#e85d6a", "#ffffff"], 18);
        this.shake = 0.35;
        this.flash = 0.35;
        this.hurt[ev.who] = 0.9;
        break;
      case "block":
        this.burst(ev.x, ev.y, ["#86dbad", "#ffffff"], 12);
        break;
      case "item": {
        const { color } = ITEM_LOOK[ev.kind];
        this.burst(ev.x, ev.y, [color, "#ffffff"], 20);
        this.float(ev.x, ev.y - 6, this.itemLabel(ev.kind), color);
        break;
      }
      case "bossIn":
        this.shake = 0.5;
        break;
      case "bossHit":
        this.burst(ev.x, ev.y, ["#ffd1e3", "#f2b53a", "#ffffff", "#c48b55"], 18);
        this.shake = Math.max(this.shake, 0.15);
        break;
      case "bossDown":
        this.burst(ev.x, ev.y, [...PETALS, "#ffb27d", "#7cc8ff"], 60);
        this.float(ev.x, ev.y - 20, "+10", "#f2b53a");
        this.shake = 0.5;
        break;
    }
  }

  clear(): void {
    this.particles = [];
    this.floaters = [];
    this.shake = this.flash = 0;
    this.hurt = [0, 0];
  }

  private burst(x: number, y: number, colors: string[], n: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 180;
      const max = 0.5 + Math.random() * 0.4;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 12,
        life: max, max, color: colors[i % colors.length], size: 2.5 + Math.random() * 2.5,
      });
    }
  }

  private float(x: number, y: number, text: string, color: string) {
    this.floaters.push({ x, y, text, color, life: FLOAT_TIME });
  }

  update(dt: number): void {
    this.shake = Math.max(0, this.shake - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.hurt = [Math.max(0, this.hurt[0] - dt), Math.max(0, this.hurt[1] - dt)];
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy = p.vy * 0.92 + 40 * dt;
      p.rot += p.vr * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) {
      f.y -= 40 * dt;
      f.life -= dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  /** 흔들림 만큼 화면을 밀 거리 */
  shakeOffset(): { x: number; y: number } {
    const a = this.shake * 24;
    return { x: (Math.random() - 0.5) * a, y: (Math.random() - 0.5) * a };
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.5);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 1.4, p.size * 0.8, p.rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `22px ${this.font}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(92,63,36,0.9)";
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.min(1, (f.life / FLOAT_TIME) * 2);
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}
