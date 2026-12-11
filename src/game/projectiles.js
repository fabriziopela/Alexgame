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
      if (this.onImpact) this.onImpact(session);
    }
  }
}

export class Fireball extends Projectile {
  constructor(x, y, vx, vy) { super('fireball', x, y, vx, vy, 0.45, 0.45, 0.5); }
}

export class Dart extends Projectile {
  constructor(x, y, vx) { super('dart', x, y, vx, 0, 0.55, 0.18, 0); }
}

/** Pozione di veleno della Regina: all'impatto lascia una piccola nube. */
export class Potion extends Projectile {
  constructor(x, y, vx, vy) { super('potion', x, y, vx, vy, 0.4, 0.45, 0.5); }
  onImpact(session) {
    let y = Math.floor(this.y) + 1;
    while (y > 1 && !session.grid.isSolid(Math.floor(this.x), y - 1)) y--;
    session.projectiles.push(new PoisonCloud(this.x, y));
  }
}

/** Nube di veleno: ferma, dura 0,3 s, larga 1,2 blocchi. */
export class PoisonCloud {
  constructor(x, y) { this.kind = 'cloud'; this.x = x; this.y = y; this.life = 0.3; this.alive = true; this.age = 0; }
  get box() { return { x: this.x, y: this.y, w: 1.2, h: 0.8 }; }
  update(dt) { this.age += dt; this.life -= dt; if (this.life <= 0) this.alive = false; }
}

/** Sabbia dal soffitto: 0,7 s di preavviso (polvere), poi cade per 0,5 s su una striscia larga 2. */
export class SandFall {
  constructor(x, top, floor) {
    this.kind = 'sand'; this.x = x; this.top = top; this.floor = floor;
    this.age = 0; this.alive = true; this.smashable = false; this.fell = false;
    this.y = top;
  }
  get falling() { return this.age >= 0.7; }
  get box() { return this.falling ? { x: this.x, y: this.floor, w: 2, h: this.top - this.floor } : null; }
  update(dt, session) {
    this.age += dt;
    if (this.falling && !this.fell) { this.fell = true; session.emit('sand', { x: this.x, y: this.floor }); }
    if (this.age >= 1.2) this.alive = false;
  }
}
