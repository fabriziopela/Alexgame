// Trappole mobili. Ognuna ha un ciclo prevedibile e un preavviso visibile.
// Coordinate: x = centro, y = livello del terreno su cui poggia la trappola, top = primo blocco del soffitto.
import { PHYS } from '../config.js';
import { makeBody, moveBody } from './physics.js';
import { Dart } from './projectiles.js';

const ACTIVE_RANGE = 22;

class Trap {
  constructor(def) {
    this.type = def.type;
    this.x = def.x;
    this.y = def.y;
    this.top = def.top ?? def.y + 7;
    this.t = 0;
    this.phase = def.phase ?? 0;
    this.state = 'idle';
    this.warning = false;
  }
  hurtBoxes() { return []; }
  hittable() { return []; }
  smash() {}
  inRange(camX) { return Math.abs(this.x - camX) <= ACTIVE_RANGE; }
}

/** Masso dal soffitto: trema, cade, si frantuma, si riforma. */
class Rock extends Trap {
  constructor(def) { super(def); this.ry = this.top - 0.9; this.vy = 0; this.timer = 0; }
  update(dt, s) {
    this.t += dt;
    const p = s.player.body;
    this.warning = this.state === 'shake';
    if (this.state === 'idle') {
      if (Math.abs(p.x - this.x) < 1.2 && p.y < this.ry) { this.state = 'shake'; this.timer = 0.6; s.emit('rockShake', { x: this.x, y: this.ry }); }
    } else if (this.state === 'shake') {
      this.timer -= dt;
      if (this.timer <= 0) { this.state = 'fall'; this.vy = 0; }
    } else if (this.state === 'fall') {
      this.vy -= PHYS.GRAVITY * dt;
      this.ry += this.vy * dt;
      if (this.ry <= this.y) this.shatter(s);
    } else if (this.state === 'gone') {
      this.timer -= dt;
      if (this.timer <= 0) { this.state = 'idle'; this.ry = this.top - 0.9; s.emit('rockReform', { x: this.x, y: this.ry }); }
    }
  }
  shatter(s) {
    this.state = 'gone'; this.timer = 4;
    s.emit('rockShatter', { x: this.x, y: Math.max(this.ry, this.y) });
  }
  hurtBoxes() { return this.state === 'fall' ? [{ x: this.x, y: this.ry, w: 0.9, h: 0.9 }] : []; }
  hittable() { return this.hurtBoxes(); }
  smash(s) { this.shatter(s); }
  onHitPlayer(s) { this.shatter(s); }
}

/** Tronchi che rotolano verso sinistra dal punto di partenza. */
class Logs extends Trap {
  constructor(def) { super(def); this.logs = []; this.timer = 1.5 + this.phase; this.spawned = 0; }
  update(dt, s) {
    this.t += dt;
    const p = s.player.body;
    const near = p.x < this.x + 2 && this.x - p.x < 20;
    this.warning = near && this.timer < 0.6;
    if (near) {
      this.timer -= dt;
      if (this.timer <= 0) {
        const b = makeBody(this.x, this.y + 0.05, 0.8, 0.8);
        b.vx = -4;
        this.logs.push({ body: b, spin: 0 });
        this.spawned++;
        this.timer = 4;
        s.emit('log', { x: this.x, y: this.y });
      }
    }
    for (const l of this.logs) {
      l.body.vx = -4;
      moveBody(l.body, s.grid, dt);
      l.spin += dt * 5;
      if (l.body.hitWall) l.dead = true;
      if (l.body.y < 1 || l.body.x < this.x - 40) l.dead = true;
    }
    this.logs = this.logs.filter((l) => !l.dead);
  }
  /** Attiva se il punto di partenza o un tronco è vicino alla camera. */
  inRange(camX) { return super.inRange(camX) || this.logs.some((l) => Math.abs(l.body.x - camX) <= ACTIVE_RANGE); }
  hurtBoxes() { return this.logs.map((l) => ({ x: l.body.x, y: l.body.y, w: 0.8, h: 0.8, log: l })); }
  hittable() { return this.hurtBoxes(); }
  smash(s, box) {
    if (box?.log) box.log.dead = true;
    this.logs = this.logs.filter((l) => !l.dead);
    s.emit('logBreak', { x: box?.x ?? this.x, y: this.y });
  }
  onHitPlayer(s, box) { this.smash(s, box); }
}

/** Ciclo su → cade → giù → risale (ghigliottina e pressa). */
class Dropper extends Trap {
  constructor(def, scale, width) {
    super(def);
    this.width = width;
    this.times = [1.6, 0.15, 0.5, 0.8].map((v) => v * scale);
    this.period = this.times.reduce((a, b) => a + b, 0);
    this.state = 'up';
    this.pos = 0; // 0 = alto, 1 = giù
  }
  update(dt, s) {
    this.t += dt;
    const [u, f, d] = this.times;
    const c = (this.t + this.phase) % this.period;
    const prev = this.state;
    if (c < u) { this.state = 'up'; this.pos = 0; this.warning = c > u - 0.3; }
    else if (c < u + f) { this.state = 'falling'; this.pos = (c - u) / f; this.warning = false; }
    else if (c < u + f + d) { this.state = 'down'; this.pos = 1; }
    else { this.state = 'rising'; this.pos = 1 - (c - u - f - d) / this.times[3]; }
    if (prev !== this.state && this.state === 'falling') s.emit(this.type === 'crusher' ? 'crusher' : 'blade', { x: this.x, y: this.y });
  }
  /** Quota del bordo inferiore della lama/blocco. */
  get bottom() { return (this.top - 1) - (this.top - 1 - this.y) * this.pos; }
  hurtBoxes() {
    if (this.state !== 'falling' && this.state !== 'down') return [];
    const b = this.bottom;
    return [{ x: this.x, y: b, w: this.width, h: this.type === 'crusher' ? this.top - b : 0.6 }];
  }
}

/** Ascia a pendolo appesa al soffitto. */
class Pendulum extends Trap {
  constructor(def) { super(def); this.angle = 0; this.radius = Math.max(2, this.top - this.y - 0.9); this.lastSide = 0; }
  update(dt, s) {
    this.t += dt;
    this.angle = 1.1 * Math.sin((2 * Math.PI * (this.t + this.phase)) / 2.6);
    const side = Math.sign(this.angle);
    if (side !== this.lastSide && side !== 0) { this.lastSide = side; s.emit('pendulum', { x: this.x, y: this.y }); }
    this.state = 'swing';
  }
  get end() { return { x: this.x + Math.sin(this.angle) * this.radius, y: this.top - Math.cos(this.angle) * this.radius }; }
  hurtBoxes() { const e = this.end; return [{ x: e.x, y: e.y - 0.45, w: 0.9, h: 0.9 }]; }
}

/** Fessura che spara dardi all'altezza dei piedi verso sinistra. */
class Darts extends Trap {
  constructor(def) { super(def); this.timer = 1.2 + this.phase; this.fired = 0; this.lastDartY = 0; }
  update(dt, s) {
    this.t += dt;
    this.timer -= dt;
    this.warning = this.timer < 0.4;
    if (this.timer <= 0) {
      this.timer = 2.5;
      this.lastDartY = this.y + 0.25;
      s.projectiles.push(new Dart(this.x - 0.6, this.lastDartY, -7));
      this.fired++;
      s.emit('dart', { x: this.x, y: this.y });
    }
    this.state = this.warning ? 'warn' : 'idle';
  }
}

/** Bocchetta nel pavimento: spenta → scintille → fiamma. */
class Fire extends Trap {
  constructor(def) { super(def); this.state = 'off'; }
  update(dt, s) {
    this.t += dt;
    const c = (this.t + this.phase) % 3.5;
    const prev = this.state;
    this.state = c < 1.8 ? 'off' : c < 2.3 ? 'warn' : 'on';
    this.warning = this.state === 'warn';
    if (prev !== 'on' && this.state === 'on') s.emit('fire', { x: this.x, y: this.y });
  }
  hurtBoxes() { return this.state === 'on' ? [{ x: this.x, y: this.y, w: 0.8, h: 2.5 }] : []; }
}

const TRAPS = {
  rock: (d) => new Rock(d),
  logs: (d) => new Logs(d),
  guillotine: (d) => new Dropper(d, 1, 0.8),
  crusher: (d) => new Dropper(d, 1.3, 1.9),
  pendulum: (d) => new Pendulum(d),
  darts: (d) => new Darts(d),
  fire: (d) => new Fire(d),
};

export const TRAP_TYPES = Object.keys(TRAPS);

export function createTrap(def) {
  const make = TRAPS[def.type];
  if (!make) throw new Error(`Trappola sconosciuta: ${def.type}`);
  return make(def);
}

export const trapInRange = (trap, camX) => trap.inRange(camX);
