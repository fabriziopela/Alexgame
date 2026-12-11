// Mostri: zombie, mummie e i nuovi tipi (pipistrello, scorpione, fantasma, salamandra, golem, zombie élite).
import { RULES, PHYS } from '../config.js';
import { makeBody, moveBody, overlapsHazard } from './physics.js';
import { Fireball } from './projectiles.js';

const ZOMBIE_SIGHT = 6;
const MUMMY_SIGHT = 5;
const WINDUP = 0.5;
const CHARGE_TIME = 0.8;
const CHARGE_MULT = 2.2;

/** Dimensioni, resistenza e velocità per tipo (r = ricetta del livello). */
export const ENEMY_DEFS = {
  zombie: { w: 0.7, h: 1.8, hp: (r) => r.zombieHp, speed: (r) => r.enemySpeed },
  zombieElite: { w: 0.7, h: 1.8, hp: (r) => r.zombieHp + 1, speed: (r) => r.enemySpeed * 1.15 },
  mummy: { w: 0.7, h: 1.8, hp: (r) => r.mummyHp, speed: (r) => r.enemySpeed * 0.7 },
  bat: { w: 0.7, h: 0.5, hp: () => 1, speed: (r) => r.enemySpeed * 1.1, flying: true },
  scorpion: { w: 0.9, h: 0.6, hp: () => 2, speed: (r) => r.enemySpeed * 1.1 },
  ghost: { w: 0.7, h: 1.4, hp: () => 2, speed: () => 1.2, flying: true, phasing: true },
  salamander: { w: 1.0, h: 0.7, hp: () => 2, speed: (r) => r.enemySpeed * 0.5 },
  golem: { w: 1.1, h: 2.3, hp: () => 5, speed: (r) => r.enemySpeed * 0.55, heavy: true },
};

const GHOST_VISIBLE = 2.5;
const GHOST_HIDDEN = 1.5;
const GHOST_FADE_IN = 0.3; // il fantasma diventa pericoloso solo a comparsa completata

export class Enemy {
  constructor(type, x, y, recipe) {
    const def = ENEMY_DEFS[type] || ENEMY_DEFS.zombie;
    this.type = type;
    this.def = def;
    this.body = makeBody(x, y, def.w, def.h);
    if (def.flying) this.body.gravity = 0;
    this.hp = def.hp(recipe);
    this.maxHp = this.hp;
    this.speed = def.speed(recipe);
    this.dir = -1;
    this.active = false;
    this.alive = true;
    this.state = type === 'bat' ? 'fly' : 'patrol';
    this.timer = 0;
    this.cooldown = 0;
    this.flash = 0;
    this.anim = (x * 7.3) % 10;
    this.home = { x, y };
    this.visible = true;
    this.visibleFor = 99;
    this.cycle = (x * 0.37) % (GHOST_VISIBLE + GHOST_HIDDEN);
  }

  /** Il fantasma trasparente non può essere colpito. */
  canBeHit() { return this.alive && this.visible; }
  /** Il contatto fa male solo se il mostro è vivo, attivo e visibile. */
  harmful() { return this.alive && this.active && this.visible && !(this.emerging > 0) && (this.type !== 'ghost' || this.visibleFor >= GHOST_FADE_IN); }

  updateVisibility(dt) {
    if (this.type !== 'ghost') return;
    this.cycle = (this.cycle + dt) % (GHOST_VISIBLE + GHOST_HIDDEN);
    const was = this.visible;
    this.visible = this.cycle < GHOST_VISIBLE;
    this.visibleFor = this.visible ? (was ? this.visibleFor + dt : 0) : 0;
  }

  /** true se davanti (nella direzione d) c'è un bordo, un muro o un pericolo. */
  blocked(grid, d) {
    const b = this.body;
    const ax = Math.floor(b.x + d * (b.w / 2 + 0.15));
    const fy = Math.round(b.y);
    return !grid.isSolid(ax, fy - 1) || grid.isSolid(ax, fy) || (b.h > 1 && grid.isSolid(ax, fy + 1))
      || grid.hazardAt(ax, fy) !== null;
  }

  update(dt, session) {
    if (!this.alive) return;
    const b = this.body;
    const camX = session.cameraX ?? session.player.body.x;
    this.active = Math.abs(b.x - camX) <= RULES.ENEMY_ACTIVE_RANGE;
    if (!this.active) return;
    if (this.emerging > 0) { this.emerging -= dt; return; } // sta uscendo dal terreno
    this.anim += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.cooldown = Math.max(0, this.cooldown - dt);
    const wasVisible = this.visible;
    this.updateVisibility(dt);
    if (this.type === 'ghost' && this.visible && !wasVisible) session.emit('ghost', { x: b.x, y: b.y });

    if (this.state === 'hit') {
      this.timer -= dt;
      b.vx *= 0.9;
      if (this.def.flying) b.vy *= 0.9;
      if (this.timer <= 0) this.state = this.type === 'bat' ? 'climb' : 'patrol';
    } else {
      const behave = BEHAVIOURS[this.type] || BEHAVIOURS.zombie;
      behave(this, dt, session);
    }

    if (this.def.phasing) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      return;
    }
    moveBody(b, session.grid, dt);
    if (!this.def.flying && (b.y < 1 || overlapsHazard(b, session.grid) === 'lava')) this.kill(session, false);
  }

  damage(session, dir) {
    if (!this.alive) return;
    this.hp--;
    this.flash = 0.2;
    const b = this.body;
    if (this.hp <= 0) { this.kill(session, true); return; }
    this.state = 'hit';
    this.timer = 0.25;
    const k = this.def.heavy ? 0.35 : 1;
    b.vx = dir * 4 * k;
    b.vy = this.def.flying ? 1 : 4 * k;
    session.emit('enemyHit', { x: b.x, y: b.y, enemy: this.type });
  }

  kill(session, byPlayer) {
    this.alive = false;
    this.state = 'dead';
    session.emit('enemyDie', { x: this.body.x, y: this.body.y, enemy: this.type, byPlayer });
  }
}

function patrol(e, grid, mult = 0.5) {
  const b = e.body;
  if (b.onGround && e.blocked(grid, e.dir)) e.dir = -e.dir;
  b.vx = e.dir * e.speed * mult;
}

/** Inseguimento a terra (zombie). */
function zombie(e, dt, s) {
  const b = e.body, p = s.player.body;
  const dx = p.x - b.x, dy = Math.abs(p.y - b.y);
  if (Math.abs(dx) < ZOMBIE_SIGHT && dy < 2.5) {
    e.state = 'chase';
    e.dir = Math.sign(dx) || e.dir;
    b.vx = e.blocked(s.grid, e.dir) || Math.abs(dx) < 0.3 ? 0 : e.dir * e.speed;
  } else {
    e.state = 'patrol';
    patrol(e, s.grid);
  }
}

/** Carica preceduta da un segnale (mummia, golem). */
function charger(e, dt, s) {
  const b = e.body, p = s.player.body;
  const dx = p.x - b.x, dy = Math.abs(p.y - b.y);
  if (e.state === 'windup') {
    b.vx = 0;
    e.timer -= dt;
    if (e.timer <= 0) { e.state = 'charge'; e.timer = CHARGE_TIME; }
  } else if (e.state === 'charge') {
    e.timer -= dt;
    b.vx = e.blocked(s.grid, e.dir) ? 0 : e.dir * e.speed * CHARGE_MULT;
    if (e.timer <= 0) { e.state = 'patrol'; e.cooldown = 1.2; }
  } else {
    e.state = 'patrol';
    if (e.cooldown <= 0 && Math.abs(dx) < MUMMY_SIGHT && dy < 2) {
      e.state = 'windup';
      e.timer = WINDUP;
      e.dir = Math.sign(dx) || e.dir;
      s.emit('windup', { x: b.x, y: b.y, enemy: e.type });
    } else patrol(e, s.grid);
  }
}

/** Pipistrello: volo ondulato, picchiata se Alex è sotto, poi risale. */
function bat(e, dt, s) {
  const b = e.body, p = s.player.body;
  const dx = p.x - b.x;
  if (e.state === 'dive') {
    const tx = e.target.x - b.x, ty = e.target.y - b.y;
    const d = Math.hypot(tx, ty);
    if (d < 0.4 || e.timer <= 0 || b.hitWall || (b.onGround && b.vy <= 0)) { e.state = 'climb'; e.cooldown = 1.5; return; }
    e.timer -= dt;
    b.vx = (tx / d) * 7; b.vy = (ty / d) * 7;
    e.dir = Math.sign(b.vx) || e.dir;
  } else if (e.state === 'climb') {
    b.vx = (e.home.x - b.x) * 1.2;
    b.vy = Math.min(3.5, (e.home.y - b.y) * 3);
    if (Math.abs(e.home.y - b.y) < 0.2) e.state = 'fly';
  } else {
    e.state = 'fly';
    const t = e.anim;
    b.vx = Math.cos(t * 0.9) * e.speed * 0.8;
    b.vy = (e.home.y + Math.sin(t * (Math.PI * 2 / 1.6)) * 0.6 - b.y) * 4;
    e.dir = Math.sign(b.vx) || e.dir;
    if (e.cooldown <= 0 && Math.abs(dx) < 4 && p.y < b.y - 0.8) {
      e.state = 'dive';
      e.timer = 1.2;
      e.target = { x: p.x, y: p.y + 0.6 };
      s.emit('batDive', { x: b.x, y: b.y });
    }
  }
}

/** Scorpione: avvisa alzando la coda e scatta. */
function scorpion(e, dt, s) {
  const b = e.body, p = s.player.body;
  const dx = p.x - b.x, dy = Math.abs(p.y - b.y);
  if (e.state === 'windup') {
    b.vx = 0;
    e.timer -= dt;
    if (e.timer <= 0) { e.state = 'dash'; e.timer = 0.45; s.emit('scorpionDash', { x: b.x, y: b.y }); }
  } else if (e.state === 'dash') {
    e.timer -= dt;
    b.vx = e.blocked(s.grid, e.dir) ? 0 : e.dir * e.speed * 3;
    if (e.timer <= 0) { e.state = 'patrol'; e.cooldown = 1.2; }
  } else if (e.cooldown <= 0 && Math.abs(dx) < 3.5 && dy < 1) {
    e.state = 'windup';
    e.timer = 0.35;
    e.dir = Math.sign(dx) || e.dir;
  } else {
    e.state = 'patrol';
    patrol(e, s.grid, 0.6);
  }
}

/** Fantasma: vola verso Alex attraversando i blocchi. */
function ghost(e, dt, s) {
  const b = e.body, p = s.player.body;
  const tx = p.x - b.x, ty = p.y + 0.3 - b.y;
  const d = Math.hypot(tx, ty) || 1;
  b.vx = (tx / d) * e.speed;
  b.vy = (ty / d) * e.speed + Math.sin(e.anim * 2) * 0.3;
  e.dir = Math.sign(tx) || e.dir;
  e.state = e.visible ? 'haunt' : 'fade';
}

/** Salamandra: cammina piano e sputa palle di fuoco ad arco. */
function salamander(e, dt, s) {
  const b = e.body, p = s.player.body;
  const dx = p.x - b.x, dy = Math.abs(p.y - b.y);
  if (e.state === 'windup') {
    b.vx = 0;
    e.timer -= dt;
    if (e.timer <= 0) {
      // traiettoria ad arco calcolata per arrivare dove si trova Alex
      const x0 = b.x + e.dir * 0.6, y0 = b.y + 0.5;
      const g = PHYS.GRAVITY * 0.5, vx = 5;
      const T = Math.max(0.3, Math.abs(p.x - x0) / vx);
      const vy = Math.min(11, (p.y + 0.9 - y0 + (g * T * T) / 2) / T);
      const f = new Fireball(x0, y0, e.dir * vx, vy);
      s.projectiles.push(f);
      s.emit('fireball', { x: b.x, y: b.y });
      e.state = 'patrol';
      e.cooldown = 2.2;
    }
  } else if (e.cooldown <= 0 && Math.abs(dx) < 8 && dy < 3) {
    e.state = 'windup';
    e.timer = 0.4;
    e.dir = Math.sign(dx) || e.dir;
  } else {
    e.state = 'patrol';
    patrol(e, s.grid, 0.6);
  }
}

const BEHAVIOURS = { zombie, zombieElite: zombie, mummy: charger, golem: charger, bat, scorpion, ghost, salamander };
