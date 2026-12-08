// Power-up che escono dai blocchi bonus.
import { RULES } from '../config.js';
import { makeBody, moveBody } from './physics.js';

export class Pickup {
  constructor(kind, x, y, value = 0) {
    this.kind = kind;            // 'heart' | 'boomerang' | 'star' | 'coin'
    this.value = value;          // monete (solo per 'coin')
    this.body = makeBody(x, y, kind === 'coin' ? 0.45 : 0.6, kind === 'coin' ? 0.45 : 0.6);
    this.body.vy = 6;
    this.body.vx = 0;
    this.magnet = false;
    this.ttl = kind === 'coin' ? 12 : RULES.PICKUP_LIFETIME;
    this.alive = true;
    this.age = 0;
  }
  get blinking() { return this.ttl < 2; }
  update(dt, session) {
    if (!this.alive) return;
    this.age += dt;
    this.ttl -= dt;
    if (this.ttl <= 0) { this.alive = false; return; }
    if (this.kind === 'coin' && this.age > 0.3) {
      // calamita: la moneta vola verso Alex
      const p = session.player.body;
      const dx = p.x - this.body.x, dy = p.y + 0.8 - this.body.y;
      const d = Math.hypot(dx, dy);
      if (this.magnet || d < 3.5) {
        this.magnet = true;
        const s = Math.min(d, 12 * dt);
        if (d > 0) { this.body.x += (dx / d) * s; this.body.y += (dy / d) * s; }
        return;
      }
    }
    moveBody(this.body, session.grid, dt);
    if (this.body.y < 1) this.alive = false;
  }
}
