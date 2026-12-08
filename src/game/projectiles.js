// Proiettili nemici: palle di fuoco (salamandra) e dardi (trappole).
import { PHYS } from '../config.js';

class Projectile {
  constructor(kind, x, y, vx, vy, w, h, gravity) {
    this.kind = kind;
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.w = w; this.h = h;
    this.gravity = gravity;
    this.alive = true;
    this.age = 0;
  }
  /** Riquadro di collisione (x centro, y base). */
  get box() { return { x: this.x, y: this.y - this.h / 2, w: this.w, h: this.h }; }
  update(dt, session) {
    if (!this.alive) return;
    this.age += dt;
    this.vy -= PHYS.GRAVITY * this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.age > 5 || this.y < 0 || session.grid.isSolid(Math.floor(this.x), Math.floor(this.y))) {
      this.alive = false;
      session.emit('projectileHit', { x: this.x, y: this.y, kind: this.kind });
    }
  }
}

export class Fireball extends Projectile {
  constructor(x, y, vx, vy) { super('fireball', x, y, vx, vy, 0.45, 0.45, 0.5); }
}

export class Dart extends Projectile {
  constructor(x, y, vx) { super('dart', x, y, vx, 0, 0.55, 0.18, 0); }
}
