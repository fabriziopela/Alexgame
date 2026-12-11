// Sessione di un livello: regole, timer, punteggio, eventi per render/audio/UI.
import { RULES, SCORE } from '../config.js';
import { T, TILE_INFO } from '../world/tiles.js';
import { Player } from './player.js';
import { Enemy } from './enemies.js';
import { Boomerang } from './boomerang.js';
import { Pickup } from './pickups.js';
import { aabbOverlap, SPIKE_H } from './physics.js';
import { BASE_FX } from './upgrades.js';
import { createTrap, trapInRange } from './traps.js';
import { SandQueen } from './boss.js';

const PIT_Y = 1;
const BOSS_FROZEN = new Set(['intro', 'emerge', 'fight', 'beam']);
const SPIKE_CYCLE = 3.5;
const SPIKE_UP = 2.0;

export class Session {
  constructor(level, fx = BASE_FX, { bossLooted = false } = {}) {
    this.level = level;
    this.fx = fx;
    // scontro con il boss (livello 4): idle → intro → waiting → emerge → fight → beam → done
    this.bossLooted = bossLooted;
    this.bossState = level.boss ? 'idle' : null;
    this.queen = null;
    this.bossTimer = 0;
    this.recipe = level.recipe;
    this.grid = level.grid;
    this.player = new Player(level.spawn.x, level.spawn.y);
    this.enemies = level.enemies.map((e) => new Enemy(e.type, e.x, e.y, level.recipe));
    this.pickups = [];
    this.projectiles = [];
    this.traps = (level.traps || []).map(createTrap);
    this.boomerangs = [];
    this.time = level.recipe.time;
    this.elapsed = 0;
    this.score = 0;
    this.damageScale = 1; // 0,5 durante lo scontro con il boss (mezzo cuore)
    this.coins = 0;
    this.banked = false;
    this.status = 'intro';
    this.lostReason = null;
    this.events = [];
    this.cameraX = this.player.body.x;
    this.stats = { blocks: 0, enemies: 0, hurts: 0, powerups: 0 };
    this.lastTick = Math.ceil(this.time);
    for (const rs of level.retractSpikes) rs.up = true;
    this.updateSpikes();
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }
  drainEvents() { const e = this.events; this.events = []; return e; }

  start() { if (this.status === 'intro') this.status = 'playing'; }
  pause() { if (this.status === 'playing') { this.status = 'paused'; this.emit('pause'); } }
  resume() { if (this.status === 'paused') { this.status = 'playing'; this.emit('resume'); } }

  progress() {
    const a = this.level.spawn.x, b = this.level.exitX;
    return Math.max(0, Math.min(1, (this.player.body.x - a) / (b - a)));
  }

  boomerangActive() { return this.boomerangs.length > 0; }
  spawnBoomerang(player) {
    const opts = { range: this.fx.boomerangRange, returnMult: this.fx.boomerangReturn };
    this.boomerangs.push(new Boomerang(player, opts));
    if (this.fx.boomerangDouble) this.boomerangs.push(new Boomerang(player, { ...opts, angleDeg: 25 }));
  }

  /** Invincibilità livello 3: rompe i blocchi rompibili che Alex tocca. */
  starSmash() {
    const p = this.player, b = p.body, g = this.grid;
    const cells = [];
    const dir = b.vx !== 0 ? Math.sign(b.vx) : p.facing;
    const cx = Math.floor(b.x + dir * (b.w / 2 + 0.15));
    for (let y = Math.floor(b.y + 0.05); y <= Math.floor(b.y + b.h - 0.05); y++) cells.push([cx, y]);
    if (b.vy > 0) for (const x of [Math.floor(b.x - b.w / 2 + 0.05), Math.floor(b.x + b.w / 2 - 0.05)]) cells.push([x, Math.floor(b.y + b.h + 0.1)]);
    const cg = this.level.colGround;
    for (const [x, y] of cells) {
      const info = TILE_INFO[g.get(x, y)];
      if (!info.solid || !info.breakable) continue;
      // mai sotto la superficie calpestabile: niente tunnel nel terreno
      if (cg && (cg[x] < 0 || y < cg[x])) continue;
      const r = g.hit(x, y, 99);
      if (!r) continue;
      this.emit('break', { x, y, id: r.id, bonus: r.wasBonus });
      this.onTileBroken(x, y, r);
    }
  }

  updateSpikes() {
    for (const rs of this.level.retractSpikes) {
      const up = (this.elapsed + rs.phase) % SPIKE_CYCLE < SPIKE_UP;
      if (up !== rs.up) { rs.up = up; this.emit(up ? 'spikesUp' : 'spikesDown', { x: rs.x, y: rs.y }); }
    }
  }

  spikeIsUp(x, y) {
    const rs = this.level.retractSpikes.find((r) => r.x === x && r.y === y);
    return rs ? rs.up : true;
  }

  /** Pericolo toccato dal giocatore, tenendo conto degli spuntoni retrattili. */
  playerHazard() {
    const b = this.player.body;
    const x0 = Math.floor(b.x - b.w / 2 + 0.12), x1 = Math.floor(b.x + b.w / 2 - 0.12);
    let found = null;
    for (let ty = Math.floor(b.y + 0.02); ty <= Math.floor(b.y + b.h - 0.12); ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const id = this.grid.get(tx, ty);
        const h = TILE_INFO[id].hazard;
        if (h === 'lava') return 'lava';
        if (h === 'spikes' && b.y < ty + SPIKE_H && (id !== T.SPIKES_RETRACT || this.spikeIsUp(tx, ty))) found = 'spikes';
      }
    }
    return found;
  }

  update(dt, input) {
    if (this.status !== 'playing') return;
    this.elapsed += dt;
    // il timer resta fermo per tutto lo scontro con il boss
    if (!this.bossFreezesTimer()) this.time = Math.max(0, this.time - dt);
    const sec = Math.ceil(this.time);
    if (sec !== this.lastTick) {
      this.lastTick = sec;
      if (sec <= RULES.TIMER_WARNING && sec > 0) this.emit('tick', { sec });
    }
    if (this.time <= 0) { this.lose('time'); return; }
    this.updateSpikes();

    const p = this.player;
    const hadStar = p.star > 0;
    if (hadStar && this.fx.starBreaksBlocks) this.starSmash();
    p.update(dt, input, this);
    if (hadStar && p.star <= 0) this.emit('starOff');
    this.cameraX = p.body.x;
    if (this.bossState) this.updateBoss(dt);

    for (const e of this.enemies) e.update(dt, this);
    for (const bm of this.boomerangs) bm.update(dt, this);
    this.boomerangs = this.boomerangs.filter((bm) => bm.alive);
    for (const pk of this.pickups) {
      pk.update(dt, this);
      if (pk.alive && pk.age > 0.25 && aabbOverlap(p.body, pk.body)) {
        if (pk.kind === 'fragment') this.collectFragment(pk);
        else if (pk.kind === 'coin') this.collectCoin(pk);
        else this.applyPickup(pk);
      }
    }
    this.pickups = this.pickups.filter((pk) => pk.alive);

    // Contatto con i nemici (il fantasma trasparente non tocca e non si tocca).
    const hitBox = { x: p.body.x, y: p.body.y + 0.1, w: p.body.w * 0.8, h: p.body.h * 0.85 };
    for (const e of this.enemies) {
      if (!e.harmful() || !aabbOverlap(hitBox, e.body)) continue;
      if (p.star > 0) { if (!e.isBoss) { e.kill(this, true); this.scoreEnemy(e); } }
      else this.hurtPlayer(e.body.x);
    }
    // Trappole (solo vicino alla camera).
    for (const tr of this.traps) {
      if (!trapInRange(tr, this.cameraX)) continue;
      tr.update(dt, this);
      for (const box of tr.hurtBoxes()) {
        if (!aabbOverlap(hitBox, box)) continue;
        this.hurtPlayer(tr.x);
        if (tr.onHitPlayer) tr.onHitPlayer(this, box);
        break;
      }
    }
    // Proiettili.
    for (const pr of this.projectiles) {
      pr.update(dt, this);
      const box = pr.box;
      if (pr.alive && box && aabbOverlap(hitBox, box)) {
        if (pr.kind !== 'sand' && pr.kind !== 'cloud') pr.alive = false;
        this.hurtPlayer(pr.x);
      }
    }
    this.projectiles = this.projectiles.filter((pr) => pr.alive);

    // Pericoli e buche.
    const hz = this.playerHazard();
    if (p.body.y < PIT_Y || hz === 'lava') {
      if (p.star <= 0) this.hurtPlayer(p.body.x, false, true);
      if (this.status === 'playing') this.respawn();
    } else if (hz === 'spikes') {
      if (this.hurtPlayer(p.body.x - p.facing, true)) { p.body.vy = 10; }
    }

    if (this.status === 'playing' && p.body.x >= this.level.exitX) this.win();
  }

  hurtPlayer(fromX, knock = true, force = false) {
    // il mezzo cuore vale solo nello scontro e dentro la sala (calcolato al momento del colpo)
    const scale = this.level.boss ? (['emerge', 'fight', 'beam'].includes(this.bossState) && this.inBossRoom() ? 0.5 : 1) : this.damageScale;
    const ok = this.player.hurt(this, fromX, knock, force, scale);
    if (ok) {
      this.stats.hurts++;
      if (this.player.hearts <= 0) this.lose('hearts');
    }
    return ok;
  }

  standable(x, y) {
    const g = this.grid;
    return g.isSolid(x, y - 1) && !g.isSolid(x, y) && !g.isSolid(x, y + 1)
      && !TILE_INFO[g.get(x, y)].hazard && !TILE_INFO[g.get(x, y - 1)].hazard;
  }

  /** Riporta il giocatore sull'ultimo punto sicuro (o il più vicino valido). */
  respawn() {
    const p = this.player;
    const sx = Math.floor(p.lastSafe.x), sy = p.lastSafe.y;
    let spot = null;
    for (let d = 0; d < 40 && !spot; d++) {
      for (const x of d === 0 ? [sx] : [sx - d, sx + d]) {
        if (x < 0 || x >= this.grid.w) continue;
        if (this.standable(x, sy)) { spot = { x, y: sy }; break; }
        for (let y = 2; y < this.grid.h - 1; y++) if (this.standable(x, y)) { spot = { x, y }; break; }
        if (spot) break;
      }
    }
    if (!spot) spot = { x: Math.floor(this.level.spawn.x), y: this.level.spawn.y };
    const b = p.body;
    b.x = spot.x + 0.5; b.y = spot.y; b.vx = 0; b.vy = 0;
    p.lastSafe = { x: b.x, y: b.y };
    p.invuln = Math.max(p.invuln, 1.0);
    p.hurtTime = 0;
    p.inputLock = 0.5;
    this.emit('respawn', { x: b.x, y: b.y });
  }

  collectFragment(pk) {
    pk.alive = false;
    this.coins += pk.value;
    this.fragmentTaken = true;
    this.emit('fragment', { value: pk.value, x: pk.body.x, y: pk.body.y });
  }

  /** true se Alex è dentro la sala della piramide. */
  inBossRoom() {
    const b = this.level.boss, x = this.player.body.x;
    return !!b && x >= b.wallX && x <= b.gateX + 0.5;
  }

  /** Timer fermo durante lo scontro; in attesa del primo passo solo se Alex è nella sala. */
  bossFreezesTimer() {
    return BOSS_FROZEN.has(this.bossState) || (this.bossState === 'waiting' && this.inBossRoom());
  }

  /** Regia e regole dello scontro con il boss. */
  updateBoss(dt) {
    const b = this.level.boss, p = this.player;
    // mezzo cuore solo nello scontro e dentro la sala
    this.damageScale = ['emerge', 'fight', 'beam'].includes(this.bossState) && this.inBossRoom() ? 0.5 : 1;
    if (this.bossState === 'idle') {
      if (p.body.x < b.entryX) return;
      if (this.bossLooted) { this.bossState = 'waiting'; this.waitFromX = p.body.x; return; }
      this.bossState = 'intro';
      this.bossTimer = 1;
      p.inputLock = 1;
      p.body.vx = 0;
      this.emit('cameraFocus', { x: b.pedestalX + 0.5, y: b.floor + 1, duration: 1 });
    } else if (this.bossState === 'intro') {
      this.bossTimer -= dt;
      if (this.bossTimer <= 0) { this.bossState = 'waiting'; this.waitFromX = p.body.x; }
    } else if (this.bossState === 'waiting') {
      if (p.body.x >= this.waitFromX + 1) {
        this.bossState = 'emerge';
        this.queen = new SandQueen(b, this.recipe);
        this.enemies.push(this.queen);
        this.emit('bossEmerge', { x: b.spawnX + 0.5, y: b.floor });
      }
    } else if (this.bossState === 'emerge') {
      if (this.queen.state !== 'emerge') this.bossState = 'fight';
    } else if (this.bossState === 'fight') {
      if (!this.queen.alive) {
        this.bossState = 'beam';
        this.bossTimer = 2;
        for (const e of this.enemies) if (e.summoned && e.alive) e.kill(this, false);
        this.emit('beam', { x: this.queen.body.x, y: this.queen.body.y });
      }
    } else if (this.bossState === 'beam') {
      this.bossTimer -= dt;
      if (this.bossTimer <= 0) {
        this.bossState = 'done';
        for (let y = b.floor; y < b.floor + 3; y++) this.grid.set(b.gateX, y, T.AIR);
        this.emit('gateOpen', { x: b.gateX, y: b.floor });
        if (!this.bossLooted) {
          const f = new Pickup('fragment', b.pedestalX + 0.5, b.floor + 1, 200);
          f.ttl = Infinity;
          this.pickups.push(f);
        }
      }
    }
  }

  collectCoin(pk) {
    pk.alive = false;
    this.coins += pk.value;
    this.emit('coin', { value: pk.value, x: pk.body.x, y: pk.body.y, total: this.coins });
  }

  onTileBroken(x, y, r) {
    this.stats.blocks++;
    const coinKey = `${x},${y}`;
    const coins = this.level.coinLoot ? this.level.coinLoot.get(coinKey) : 0;
    if (coins) {
      this.level.coinLoot.delete(coinKey);
      for (let i = 0; i < coins; i++) {
        const c = new Pickup('coin', x + 0.5, y, 1);
        c.body.vx = (i - (coins - 1) / 2) * 1.6;
        c.body.vy = 6 + (i % 2);
        this.pickups.push(c);
      }
      this.emit('coinBlock', { x, y, coins });
    }
    this.score += r.wasBonus ? SCORE.BONUS_BLOCK : SCORE.BLOCK;
    if (r.wasBonus) {
      const kind = this.level.bonusLoot.get(`${x},${y}`) || 'heart';
      this.level.bonusLoot.delete(`${x},${y}`);
      this.pickups.push(new Pickup(kind, x + 0.5, y));
      this.emit('bonus', { x, y, kind });
    }
  }

  /** Distrugge proiettili, tronchi e massi in caduta nel riquadro (piccone o boomerang). */
  smashProjectiles(box) {
    for (const tr of this.traps) for (const hb of tr.hittable()) if (aabbOverlap(box, hb)) tr.smash(this, hb);
    for (const pr of this.projectiles) {
      if (pr.smashable === false || !pr.box) continue;
      if (pr.alive && aabbOverlap(box, pr.box)) { pr.alive = false; this.emit('projectileHit', { x: pr.x, y: pr.y, kind: pr.kind }); }
    }
  }

  damageEnemy(e, dir) {
    if (e.canBeHit && !e.canBeHit()) return;
    // il piccone leggendario non vale contro il boss: toglie un solo colpo
    if (this.fx.oneHitKill && e.alive && !e.isBoss) e.hp = Math.min(e.hp, 1);
    e.damage(this, dir);
    if (!e.alive) this.scoreEnemy(e);
  }

  scoreEnemy(e) {
    this.stats.enemies++;
    this.score += e.isBoss ? 1000 : e.type === 'mummy' ? SCORE.MUMMY : SCORE.ZOMBIE;
  }

  applyPickup(pk) {
    pk.alive = false;
    const p = this.player;
    this.stats.powerups++;
    if (pk.kind === 'heart') {
      if (p.heal()) this.score += SCORE.POWERUP;
      else this.score += SCORE.HEART_FULL;
    } else if (pk.kind === 'boomerang') {
      p.boomerang = RULES.BOOMERANG_TIME;
      this.score += SCORE.POWERUP;
    } else if (pk.kind === 'star') {
      p.star = this.fx.starTime;
      this.score += SCORE.POWERUP;
      this.emit('starOn');
    }
    this.emit('pickup', { kind: pk.kind, x: p.body.x, y: p.body.y });
  }

  win() {
    this.status = 'won';
    this.timeBonus = Math.ceil(this.time) * SCORE.PER_SECOND_LEFT;
    this.score += this.timeBonus;
    this.emit('win', { score: this.score, time: this.recipe.time - this.time });
  }

  lose(reason) {
    if (this.status === 'lost') return;
    this.status = 'lost';
    this.lostReason = reason;
    this.emit('lose', { reason });
  }
}
