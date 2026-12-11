// La Regina delle Sabbie: boss del livello 4. 15 colpi, 3 fasi (cambio ogni 5 colpi).
// Ciclo di ogni fase: sale in volo → attacca → atterra → resta a terra 5 s (unico momento in cui si colpisce).
import { PHYS } from '../config.js';
import { makeBody } from './physics.js';
import { Enemy } from './enemies.js';
import { Potion, SandFall } from './projectiles.js';

export const BOSS_HITS = 15;
const HITS_PER_PHASE = 5;
const EMERGE_TIME = 1.2;
const RISE_TIME = 0.8;
const LAND_TIME = 0.8;
const GROUND_TIME = 5;
const FLY_HEIGHT = 4.5;

/** Momenti dell'attacco di ogni fase (secondi dall'inizio) e durata totale. */
const SCHEDULE = {
  1: { at: [0.4, 2.4, 4.4], end: 5.4 },   // 3 pozioni, 2 s di distanza
  2: { at: [0.5, 3.5], end: 4.5 },        // 2 ondate di 3 mummie, 3 s di distanza
  3: { at: [0.5, 2.5, 4.5], end: 5.5 },   // 3 cadute di sabbia, 2 s di distanza
};

export class SandQueen {
  constructor(arena, recipe) {
    this.arena = arena;
    this.recipe = recipe;
    this.type = 'sandQueen';
    this.isBoss = true;
    this.body = makeBody(arena.spawnX + 0.5, arena.floor - 2, 0.8, 2.0);
    this.body.gravity = 0;
    this.hits = 0;
    this.hp = BOSS_HITS;
    this.maxHp = BOSS_HITS;
    this.alive = true;
    this.active = true;
    this.visible = true;
    this.state = 'emerge';
    this.timer = EMERGE_TIME;
    this.actionT = 0;
    this.done = 0;
    this.flash = 0;
    this.dir = -1;
    this.anim = 0;
    this.fromY = this.body.y;
  }

  get phase() { return Math.min(3, 1 + Math.floor(this.hits / HITS_PER_PHASE)); }
  /** Si colpisce solo mentre è a terra. */
  canBeHit() { return this.alive && this.state === 'ground'; }
  /** Il contatto fa male solo a terra (in volo è irraggiungibile). */
  harmful() { return this.alive && this.state === 'ground'; }

  beginRise() {
    this.state = 'rise';
    this.timer = RISE_TIME;
    this.fromY = this.body.y;
  }

  update(dt, s) {
    if (!this.alive) return;
    const b = this.body, a = this.arena, p = s.player.body;
    this.anim += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.dir = p.x >= b.x ? 1 : -1;
    const flyY = a.floor + FLY_HEIGHT;
    const centerX = (a.x0 + a.x1) / 2;
    if (this.state === 'emerge') {
      this.timer -= dt;
      b.y = a.floor - 2 + 2 * Math.min(1, 1 - this.timer / EMERGE_TIME);
      if (this.timer <= 0) { b.y = a.floor; this.beginRise(); }
    } else if (this.state === 'rise') {
      this.timer -= dt;
      const k = 1 - Math.max(0, this.timer) / RISE_TIME;
      b.y = this.fromY + (flyY - this.fromY) * k;
      if (this.timer <= 0) { this.state = 'attack'; this.actionT = 0; this.done = 0; }
    } else if (this.state === 'attack') {
      this.actionT += dt;
      // volteggia sopra la sala
      b.x += ((centerX + Math.sin(this.anim * 0.9) * 7) - b.x) * Math.min(1, dt * 1.5);
      b.y = flyY + Math.sin(this.anim * 2.4) * 0.25;
      const plan = SCHEDULE[this.phase];
      while (this.done < plan.at.length && this.actionT >= plan.at[this.done]) {
        this.act(s);
        this.done++;
      }
      if (this.actionT >= plan.end) { this.state = 'land'; this.timer = LAND_TIME; this.fromY = b.y; }
    } else if (this.state === 'land') {
      this.timer -= dt;
      const k = 1 - Math.max(0, this.timer) / LAND_TIME;
      b.y = this.fromY + (a.floor - this.fromY) * k;
      if (this.timer <= 0) { b.y = a.floor; this.state = 'ground'; this.timer = GROUND_TIME; s.emit('bossLand', { x: b.x, y: b.y }); }
    } else if (this.state === 'ground') {
      this.timer -= dt;
      if (this.timer <= 0) this.beginRise();
    }
    b.x = Math.max(a.x0 + 1, Math.min(a.x1 - 1, b.x));
  }

  /** Esegue un attacco della fase corrente. */
  act(s) {
    const b = this.body, a = this.arena, p = s.player.body;
    if (this.phase === 1) {
      // pozione ad arco verso Alex
      const g = PHYS.GRAVITY * 0.5, T = 1.1;
      const x0 = b.x, y0 = b.y + 0.4;
      s.projectiles.push(new Potion(x0, y0, (p.x - x0) / T, (p.y + 0.8 - y0 + (g * T * T) / 2) / T));
      s.emit('potion', { x: x0, y: y0 });
    } else if (this.phase === 2) {
      // 3 mummie da un colpo, mai sopra Alex (almeno 3 blocchi): la più a sinistra, la più a destra e una in mezzo
      const free = [];
      for (let x = a.x0 + 1.5; x <= a.x1 - 1.5; x += 1) if (Math.abs(x - p.x) >= 3) free.push(x);
      const spots = free.length >= 3 ? [free[0], free[free.length - 1], free[Math.floor(free.length / 2)]] : free;
      for (const x of spots) {
        const m = new Enemy('mummy', x, a.floor, this.recipe);
        m.hp = 1; m.maxHp = 1; m.summoned = true;
        m.emerging = 0.6; // esce dalla sabbia: per un attimo non si muove e non fa male
        s.enemies.push(m);
        s.emit('mummyEmerge', { x, y: a.floor });
      }
      s.emit('summon', { x: b.x, y: b.y });
    } else {
      // sabbia dal soffitto sopra Alex (preavviso 0,7 s)
      const x = Math.max(a.x0 + 1, Math.min(a.x1 - 1, Math.floor(p.x) + 0.5));
      s.projectiles.push(new SandFall(x, a.ceil, a.floor));
      s.emit('sandWarn', { x, y: a.ceil });
    }
  }

  damage(s, dir) {
    if (!this.canBeHit()) return;
    this.hits++;
    this.hp = BOSS_HITS - this.hits;
    this.flash = 0.25;
    s.emit('bossHit', { x: this.body.x, y: this.body.y, hits: this.hits });
    if (this.hits >= BOSS_HITS) {
      this.alive = false;
      this.state = 'defeated';
      s.emit('bossDefeated', { x: this.body.x, y: this.body.y });
    } else if (this.hits % HITS_PER_PHASE === 0) {
      s.emit('bossPhase', { phase: this.phase });
      this.beginRise();
    }
  }

  kill(s) { this.alive = false; this.state = 'defeated'; }
}
