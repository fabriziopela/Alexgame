// HUD: cuori, timer, punteggio, power-up attivo, avanzamento.
import { RULES } from '../config.js';

const HEART_SVG = `<svg class="heart" viewBox="0 0 7 6" shape-rendering="crispEdges"><path fill="#3a0a10" d="M1 0h2v1h1V0h2v1h1v3H6v1H5v1H2V5H1V4H0V1h1z"/><path fill="#ff3b4f" d="M1 1h2v1h1V1h2v2H5v1H4v1H3V4H2V3H1z"/><path fill="#ffd0d6" d="M1 1h1v1H1z"/></svg>`;

export const formatTime = (s) => {
  const t = Math.max(0, Math.ceil(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

export class Hud {
  constructor() {
    this.el = document.getElementById('hud');
    this.hearts = document.getElementById('hearts');
    this.timer = document.getElementById('timer');
    this.score = document.getElementById('score');
    this.coins = document.querySelector('#hud-coins b');
    this.coinPill = document.getElementById('hud-coins');
    this.power = document.getElementById('power');
    this.powerIcon = document.getElementById('power-icon');
    this.powerFill = document.getElementById('power-fill');
    this.progFill = document.getElementById('progress-fill');
    this.progHead = document.getElementById('progress-head');
    // ogni cuore: sagoma grigia sotto, cuore rosso sopra (tagliato a metà per il mezzo cuore)
    this.hearts.innerHTML = `<span class="hslot">${HEART_SVG.replace('class="heart"', 'class="heart bg"')}${HEART_SVG.replace('class="heart"', 'class="heart fg"')}</span>`.repeat(RULES.MAX_HEARTS);
    this.last = {};
    this.shownScore = 0;
    this.bossBar = document.getElementById('boss-bar');
    // 15 tacche: le prime 5 viola (fase 1), poi arancioni (fase 2), poi rosse (fase 3)
    this.bossBar.querySelector('.segs').innerHTML = Array.from({ length: 15 }, (_, i) => `<i class="seg p${1 + Math.floor((14 - i) / 5)}"></i>`).join('');
    this.segs = [...this.bossBar.querySelectorAll('.seg')];
  }
  show(on) { this.el.classList.toggle('hidden', !on); }
  reset() { this.last = {}; this.shownScore = 0; }

  update(s, dt) {
    const p = s.player;
    if (this.last.hearts !== p.hearts) {
      [...this.hearts.children].forEach((h, i) => {
        const fill = Math.max(0, Math.min(1, p.hearts - i)); // 1 pieno, 0,5 mezzo, 0 vuoto
        const prev = this.last.hearts === undefined ? fill : Math.max(0, Math.min(1, this.last.hearts - i));
        h.classList.toggle('lost', fill <= 0);
        h.classList.toggle('half', fill > 0 && fill < 1);
        if (this.last.hearts !== undefined && fill !== prev) {
          h.classList.remove('pop'); void h.getBoundingClientRect(); h.classList.add('pop');
        }
      });
      this.last.hearts = p.hearts;
    }
    const t = formatTime(s.time);
    if (this.last.time !== t) {
      this.timer.textContent = t;
      this.timer.classList.toggle('warn', s.time <= RULES.TIMER_WARNING);
      this.last.time = t;
    }
    // il punteggio "conta" verso il valore reale
    this.shownScore += (s.score - this.shownScore) * Math.min(1, dt * 10);
    if (Math.abs(s.score - this.shownScore) < 1) this.shownScore = s.score;
    const sc = String(Math.round(this.shownScore));
    if (this.last.score !== sc) { this.score.textContent = sc; this.last.score = sc; }
    if (this.last.coins !== s.coins) {
      this.coins.textContent = s.coins;
      if (this.last.coins !== undefined && s.coins > this.last.coins) { this.coinPill.classList.remove('bump'); void this.coinPill.offsetWidth; this.coinPill.classList.add('bump'); }
      this.last.coins = s.coins;
    }
    let kind = null, frac = 0;
    if (p.star > 0) { kind = 'star'; frac = p.star / (s.fx?.starTime || RULES.STAR_TIME); }
    else if (p.boomerang > 0) { kind = 'boomerang'; frac = p.boomerang / RULES.BOOMERANG_TIME; }
    if (this.last.power !== kind) {
      this.power.classList.toggle('hidden', !kind);
      this.power.classList.toggle('star', kind === 'star');
      this.powerIcon.textContent = kind === 'star' ? '★' : '⛏';
      this.last.power = kind;
    }
    if (kind) this.powerFill.style.width = `${(frac * 100).toFixed(1)}%`;
    const showBoss = s.bossState === 'emerge' || s.bossState === 'fight';
    if (this.last.boss !== showBoss) { this.bossBar.classList.toggle('hidden', !showBoss); this.last.boss = showBoss; }
    if (s.queen && this.last.bossHits !== s.queen.hits) {
      // si svuota da destra a sinistra
      this.segs.forEach((seg, i) => seg.classList.toggle('lost', i >= 15 - s.queen.hits));
      this.last.bossHits = s.queen.hits;
    }
    const pr = `${(s.progress() * 100).toFixed(1)}%`;
    if (this.last.pr !== pr) { this.progFill.style.width = pr; this.progHead.style.left = pr; this.last.pr = pr; }
  }
}
