// Schermata negozio: una scheda per potenziamento, acquisto in due tocchi (Compra → Conferma).
import { UPGRADES, UPGRADE_KEYS, MAX_LEVEL, nextCost, buyUpgrade } from '../game/upgrades.js';

const NAMES = { pickaxe: 'Piccone', star: 'Invincibilità', boomerang: 'Piccone-boomerang', income: 'Guadagno' };
const ICONS = { pickaxe: '⛏', star: '★', boomerang: '↺', income: '%' };
const CONFIRM_MS = 3000;
const LOCK_MS = 450;
const coin = '<span class="coin-ico"></span>';
/** Pulsante su due righe (azione sopra, prezzo sotto): entra anche nelle schede strette. */
const label = (action, cost) => `<span class="btn-act">${action}</span><span class="btn-price">${coin} ${cost}</span>`;

export class Shop {
  /** @param {(save:object, key:string) => void} onBought chiamato dopo un acquisto riuscito */
  constructor(onBought) {
    this.grid = document.getElementById('shop-grid');
    this.coins = document.querySelector('#shop-coins b');
    this.onBought = onBought;
    this.pending = null;
    this.lockUntil = 0;
    this.grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-buy]');
      if (btn && !btn.disabled) this.press(btn.dataset.buy);
    });
  }

  open(save) { this.save = save; this.pending = null; this.render(); }

  press(key) {
    const now = performance.now();
    if (now < this.lockUntil) return; // evita doppi acquisti con tocchi ripetuti
    if (this.pending !== key) {
      this.pending = key;
      // la conferma richiede un secondo tocco deliberato, non un doppio tocco rapido
      this.lockUntil = now + LOCK_MS;
      clearTimeout(this.pendingTimer);
      this.pendingTimer = setTimeout(() => { this.pending = null; this.render(); }, CONFIRM_MS);
      this.render();
      return;
    }
    this.pending = null;
    clearTimeout(this.pendingTimer);
    const r = buyUpgrade(this.save, key);
    this.lockUntil = now + LOCK_MS;
    if (r.ok) this.onBought(this.save, key);
    this.render(r.ok ? key : null);
  }

  render(boughtKey = null) {
    const s = this.save;
    this.coins.textContent = s.coins;
    this.grid.innerHTML = UPGRADE_KEYS.map((key) => {
      const lvl = s.upgrades[key];
      const cost = nextCost(s.upgrades, key);
      const next = cost === null ? null : UPGRADES[key][lvl];
      const max = MAX_LEVEL[key];
      const pips = Array.from({ length: max }, (_, i) => `<i class="pip${i < lvl ? ' on' : ''}"></i>`).join('');
      let button, missing = '';
      if (cost === null) button = `<button class="btn" data-buy="${key}" disabled>MAX</button>`;
      else if (s.coins < cost) {
        button = `<button class="btn" data-buy="${key}" disabled>${coin} ${cost}</button>`;
        missing = `Ti mancano ${cost - s.coins} monete`;
      } else if (this.pending === key) button = `<button class="btn confirm" data-buy="${key}">${label('CONFERMA', cost)}</button>`;
      else button = `<button class="btn primary" data-buy="${key}">${label('COMPRA', cost)}</button>`;
      return `<div class="shop-card${boughtKey === key ? ' bought' : ''}" data-key="${key}">
        <div class="shop-icon" aria-hidden="true">${ICONS[key]}</div>
        <h3>${NAMES[key]}</h3>
        <div class="pips" aria-label="Livello ${lvl} di ${max}">${pips}</div>
        <p class="shop-level">Livello ${lvl} di ${max}</p>
        <p class="shop-next">${next ? `<b>${next.title}</b><br>${next.desc}` : 'Potenziamento al massimo.'}</p>
        ${button}
        <p class="shop-missing">${missing}</p>
      </div>`;
    }).join('');
  }
}
