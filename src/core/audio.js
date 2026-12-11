// Audio sintetizzato con Web Audio: nessun file da scaricare.
// Effetti brevi + musica a pattern (diversa per esterni e miniere).

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

const SONGS = {
  boss: {
    bpm: 150, wave: 'sawtooth', bassWave: 'square',
    lead: [69, 0, 70, 69, 0, 73, 74, 0, 69, 0, 70, 69, 0, 65, 64, 0, 69, 0, 70, 69, 0, 73, 76, 0, 74, 0, 73, 70, 0, 69, 0, 0],
    bass: [45, 45, 0, 45, 46, 0, 45, 0, 45, 45, 0, 45, 41, 0, 40, 0, 45, 45, 0, 45, 46, 0, 45, 0, 50, 0, 49, 0, 46, 0, 45, 0],
  },
  outdoor: {
    bpm: 128, wave: 'square', bassWave: 'triangle',
    lead: [72, 0, 76, 79, 0, 76, 74, 0, 72, 0, 69, 72, 0, 74, 76, 0, 77, 0, 76, 74, 0, 72, 74, 0, 76, 0, 72, 69, 0, 67, 69, 0],
    bass: [48, 0, 48, 0, 55, 0, 55, 0, 53, 0, 53, 0, 55, 0, 55, 0, 50, 0, 50, 0, 53, 0, 53, 0, 48, 0, 48, 0, 43, 0, 43, 0],
  },
  indoor: {
    bpm: 104, wave: 'triangle', bassWave: 'sawtooth',
    lead: [69, 0, 0, 72, 0, 71, 0, 69, 0, 0, 64, 0, 67, 0, 69, 0, 72, 0, 0, 74, 0, 72, 0, 71, 0, 0, 67, 0, 64, 0, 0, 0],
    bass: [45, 0, 45, 45, 0, 0, 45, 0, 43, 0, 43, 43, 0, 0, 43, 0, 41, 0, 41, 41, 0, 0, 41, 0, 40, 0, 40, 40, 0, 0, 44, 0],
  },
};

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.musicName = null;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
  }

  /** Va chiamato dentro un gesto dell'utente (requisito dei browser mobili). */
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.55 : 0;
        this.master.connect(this.ctx.destination);
        this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = 0.9; this.sfxBus.connect(this.master);
        this.musicBus = this.ctx.createGain(); this.musicBus.gain.value = 0.22; this.musicBus.connect(this.master);
        const len = this.ctx.sampleRate * 0.5;
        this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noise.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      // iOS può lasciare il contesto 'interrupted' dopo una telefonata: riprendi se non è attivo
      if (this.ctx.state !== 'running') this.ctx.resume();
    } catch { this.ctx = null; }
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.05);
  }

  suspend() { try { this.ctx && this.ctx.suspend(); } catch { /* */ } }
  resume() { try { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume(); } catch { /* */ } }

  tone(freq, dur, { type = 'square', vol = 0.3, slide = 0, delay = 0, bus } = {}) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(bus || this.sfxBus);
    o.start(t); o.stop(t + dur + 0.02);
  }

  burst(dur, { vol = 0.3, freq = 1200, q = 1, delay = 0 } = {}) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxBus);
    s.start(t); s.stop(t + dur + 0.02);
  }

  play(name) {
    if (!this.ctx || !this.enabled) return;
    switch (name) {
      case 'jump': this.tone(300, 0.16, { slide: 2.2, vol: 0.18 }); break;
      case 'swing': this.burst(0.09, { freq: 2500, q: 0.7, vol: 0.15 }); break;
      case 'chip': this.burst(0.07, { freq: 900, q: 3, vol: 0.3 }); this.tone(180, 0.06, { type: 'triangle', vol: 0.2 }); break;
      case 'break': this.burst(0.2, { freq: 600, q: 0.8, vol: 0.4 }); this.tone(140, 0.12, { type: 'triangle', slide: 0.5, vol: 0.25 }); break;
      case 'bonus': [0, 4, 7, 12].forEach((n, i) => this.tone(NOTE(76 + n), 0.12, { delay: i * 0.05, vol: 0.18 })); break;
      case 'pickup': [0, 7, 12].forEach((n, i) => this.tone(NOTE(79 + n), 0.14, { type: 'triangle', delay: i * 0.06, vol: 0.25 })); break;
      case 'hurt': this.tone(220, 0.35, { type: 'sawtooth', slide: 0.35, vol: 0.28 }); this.burst(0.15, { freq: 300, vol: 0.25 }); break;
      case 'enemyHit': this.tone(160, 0.1, { type: 'square', slide: 0.6, vol: 0.2 }); this.burst(0.06, { freq: 1500, vol: 0.2 }); break;
      case 'enemyDie': this.tone(260, 0.4, { type: 'sawtooth', slide: 0.2, vol: 0.22 }); this.burst(0.3, { freq: 400, q: 0.5, vol: 0.25 }); break;
      case 'windup': this.tone(110, 0.45, { type: 'sawtooth', slide: 1.8, vol: 0.12 }); break;
      case 'throw': this.burst(0.25, { freq: 3000, q: 2, vol: 0.12 }); break;
      case 'clink': this.tone(1600, 0.08, { type: 'square', vol: 0.12 }); break;
      case 'tick': this.tone(1046, 0.06, { type: 'square', vol: 0.12 }); break;
      case 'starOn': [0, 4, 7, 11, 14].forEach((n, i) => this.tone(NOTE(72 + n), 0.1, { delay: i * 0.04, vol: 0.18 })); break;
      case 'respawn': this.tone(440, 0.2, { type: 'triangle', slide: 1.5, vol: 0.18 }); break;
      case 'win': [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => this.tone(NOTE(72 + n), 0.22, { delay: i * 0.11, vol: 0.22 })); break;
      case 'lose': [0, -3, -6, -10].forEach((n, i) => this.tone(NOTE(64 + n), 0.3, { type: 'triangle', delay: i * 0.18, vol: 0.25 })); break;
      case 'click': this.tone(660, 0.05, { type: 'square', vol: 0.1 }); break;
      case 'coin': this.tone(NOTE(88), 0.06, { type: 'square', vol: 0.12 }); this.tone(NOTE(95), 0.1, { type: 'square', vol: 0.12, delay: 0.05 }); break;
      case 'coinBlock': [0, 5, 9].forEach((n, i) => this.tone(NOTE(84 + n), 0.08, { type: 'triangle', vol: 0.15, delay: i * 0.04 })); break;
      case 'buy': [0, 4, 7, 12, 16].forEach((n, i) => this.tone(NOTE(76 + n), 0.12, { type: 'square', vol: 0.14, delay: i * 0.06 })); break;
      case 'batDive': this.tone(1800, 0.12, { type: 'square', slide: 1.4, vol: 0.06 }); this.tone(2200, 0.08, { type: 'square', vol: 0.05, delay: 0.08 }); break;
      case 'scorpionDash': this.burst(0.15, { freq: 4000, q: 4, vol: 0.12 }); this.tone(300, 0.1, { type: 'sawtooth', slide: 2, vol: 0.1 }); break;
      case 'ghost': this.tone(330, 0.6, { type: 'sine', slide: 1.5, vol: 0.08 }); this.tone(495, 0.6, { type: 'sine', slide: 0.7, vol: 0.06 }); break;
      case 'fireball': this.burst(0.3, { freq: 500, q: 0.6, vol: 0.2 }); this.tone(180, 0.25, { type: 'sawtooth', slide: 0.5, vol: 0.12 }); break;
      case 'golem': this.tone(70, 0.6, { type: 'sawtooth', slide: 0.6, vol: 0.25 }); this.burst(0.4, { freq: 200, vol: 0.2 }); break;
      case 'rockShake': this.burst(0.5, { freq: 150, q: 0.5, vol: 0.18 }); break;
      case 'rockShatter': this.burst(0.35, { freq: 400, q: 0.6, vol: 0.35 }); this.tone(90, 0.2, { type: 'triangle', slide: 0.5, vol: 0.25 }); break;
      case 'log': this.burst(0.5, { freq: 250, q: 0.8, vol: 0.15 }); break;
      case 'logBreak': this.burst(0.2, { freq: 700, q: 1, vol: 0.3 }); break;
      case 'blade': this.tone(1400, 0.05, { type: 'square', vol: 0.1 }); this.burst(0.18, { freq: 3500, q: 2, vol: 0.16, delay: 0.05 }); break;
      case 'crusher': this.tone(60, 0.35, { type: 'square', slide: 0.5, vol: 0.3 }); this.burst(0.3, { freq: 120, vol: 0.3 }); break;
      case 'pendulum': this.burst(0.25, { freq: 2500, q: 3, vol: 0.06 }); break;
      case 'dart': this.burst(0.08, { freq: 3000, q: 5, vol: 0.12 }); this.tone(900, 0.08, { type: 'square', slide: 0.6, vol: 0.06 }); break;
      case 'fire': this.burst(0.8, { freq: 350, q: 0.4, vol: 0.25 }); break;
      case 'projectileHit': this.burst(0.1, { freq: 1200, q: 1, vol: 0.12 }); break;
      case 'cameraFocus': [0, 3, 7, 10, 14].forEach((n, i) => this.tone(NOTE(74 + n), 0.3, { type: 'sine', vol: 0.1, delay: i * 0.08 })); break;
      case 'bossEmerge': this.burst(1.0, { freq: 90, q: 0.4, vol: 0.5 }); this.tone(50, 1.0, { type: 'sawtooth', slide: 2, vol: 0.3 }); break;
      case 'potion': this.tone(700, 0.15, { type: 'sine', slide: 1.6, vol: 0.12 }); break;
      case 'summon': this.tone(220, 0.6, { type: 'sawtooth', slide: 0.5, vol: 0.18 }); this.tone(233, 0.6, { type: 'sawtooth', slide: 0.5, vol: 0.12 }); break;
      case 'sandWarn': this.burst(0.7, { freq: 2500, q: 0.6, vol: 0.08 }); break;
      case 'sand': this.burst(0.5, { freq: 600, q: 0.5, vol: 0.35 }); break;
      case 'bossHit': this.tone(520, 0.12, { type: 'square', slide: 0.6, vol: 0.2 }); this.burst(0.08, { freq: 2000, vol: 0.2 }); break;
      case 'bossPhase': this.tone(330, 0.5, { type: 'sawtooth', slide: 1.5, vol: 0.2 }); break;
      case 'bossDefeated': [12, 7, 3, 0, -5].forEach((n, i) => this.tone(NOTE(64 + n), 0.3, { type: 'sawtooth', delay: i * 0.12, vol: 0.18 })); break;
      case 'beam': [0, 4, 7, 12, 16, 19].forEach((n, i) => this.tone(NOTE(72 + n), 0.6, { type: 'sine', delay: i * 0.15, vol: 0.12 })); break;
      case 'gateOpen': this.tone(80, 0.6, { type: 'square', slide: 1.3, vol: 0.18 }); this.burst(0.5, { freq: 300, vol: 0.2 }); break;
      case 'fragment': [0, 4, 7, 11, 14, 19, 24].forEach((n, i) => this.tone(NOTE(76 + n), 0.18, { type: 'triangle', delay: i * 0.06, vol: 0.2 })); break;
      default: break;
    }
  }

  music(name) {
    if (this.musicName === name) return;
    this.musicName = name;
    clearInterval(this.timer); this.timer = null;
    if (!name || !this.ctx) return;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 60);
  }

  schedule() {
    const c = this.ctx; const song = SONGS[this.musicName];
    if (!c || !song) return;
    const stepDur = 60 / song.bpm / 2;
    while (this.nextTime < c.currentTime + 0.25) {
      const i = this.step % song.lead.length;
      const t = this.nextTime - c.currentTime;
      if (t >= 0) {
        if (song.lead[i]) this.tone(NOTE(song.lead[i]), stepDur * 0.9, { type: song.wave, vol: 0.12, delay: t, bus: this.musicBus });
        if (song.bass[i]) this.tone(NOTE(song.bass[i]), stepDur * 1.6, { type: song.bassWave, vol: 0.16, delay: t, bus: this.musicBus });
        if (i % 4 === 0) this.tone(70, 0.08, { type: 'sine', vol: 0.25, slide: 0.5, delay: t, bus: this.musicBus });
      }
      this.nextTime += stepDur;
      this.step++;
    }
  }
}
