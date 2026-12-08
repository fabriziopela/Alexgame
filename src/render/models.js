// Personaggi e oggetti voxel costruiti a cubi, con animazioni procedurali.
import * as THREE from 'three';

const BOX = new THREE.BoxGeometry(1, 1, 1);
BOX.userData.shared = true;

class Kit {
  constructor() { this.mats = new Map(); this.list = []; }
  mat(color, emissive) {
    const k = color + (emissive || '');
    if (!this.mats.has(k)) {
      const m = new THREE.MeshLambertMaterial({ color, emissive: emissive || '#000000' });
      m.userData.baseEmissive = new THREE.Color(emissive || '#000000');
      this.mats.set(k, m); this.list.push(m);
    }
    return this.mats.get(k);
  }
  box(parent, w, h, d, x, y, z, color, emissive) {
    const m = new THREE.Mesh(BOX, this.mat(color, emissive));
    m.scale.set(w, h, d); m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  /** Lampeggio (bianco/rosso) su tutti i materiali del modello. */
  flash(color, amount) {
    for (const m of this.list) {
      if (amount > 0) m.emissive.copy(m.userData.baseEmissive).lerp(color, amount);
      else m.emissive.copy(m.userData.baseEmissive);
    }
  }
}

function limb(kit, parent, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g;
}

function pickaxe(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, 0.07, 0.78, 0.07, 0, 0.32, 0, '#8a5a2b');
  kit.box(g, 0.56, 0.1, 0.1, 0, 0.7, 0, '#9aa3ad');
  kit.box(g, 0.12, 0.12, 0.12, 0.3, 0.66, 0, '#cfd6de');
  kit.box(g, 0.12, 0.12, 0.12, -0.3, 0.66, 0, '#cfd6de');
  kit.box(g, 0.12, 0.08, 0.12, 0, 0.7, 0, '#6d747c');
  parent.add(g);
  return g;
}

function humanoid(kit, c) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const legL = limb(kit, body, -0.12, c.hip, 0), legR = limb(kit, body, 0.12, c.hip, 0);
  for (const leg of [legL, legR]) {
    kit.box(leg, 0.22, c.hip - 0.14, 0.26, 0, -(c.hip - 0.14) / 2, 0, c.pants);
    kit.box(leg, 0.24, 0.16, 0.3, 0, -c.hip + 0.08, 0.02, c.boots);
  }
  const torsoH = c.shoulder - c.hip + 0.05;
  kit.box(body, 0.5, torsoH, 0.3, 0, c.hip + torsoH / 2, 0, c.shirt);
  const head = new THREE.Group(); head.position.set(0, c.shoulder + 0.02, 0); body.add(head);
  kit.box(head, 0.44, 0.44, 0.42, 0, 0.22, 0, c.skin);
  const armL = limb(kit, body, -0.34, c.shoulder - 0.04, 0), armR = limb(kit, body, 0.34, c.shoulder - 0.04, 0);
  for (const arm of [armL, armR]) {
    kit.box(arm, 0.17, 0.42, 0.2, 0, -0.2, 0, c.sleeve);
    kit.box(arm, 0.15, 0.14, 0.18, 0, -0.47, 0, c.hand);
  }
  return { root, body, head, legL, legR, armL, armR, torsoH };
}

function setFacing(root, facing, dt, k = 14) {
  const target = facing > 0 ? Math.PI / 2 - 0.42 : -Math.PI / 2 + 0.42;
  root.rotation.y += (target - root.rotation.y) * Math.min(1, dt * k);
}

const RED = new THREE.Color('#ff2a2a'), WHITE = new THREE.Color('#ffffff'), GOLD = new THREE.Color('#ffd84a');

export function makeMiner() {
  const kit = new Kit();
  const c = { hip: 0.62, shoulder: 1.16, pants: '#2f4f8f', boots: '#3a2718', shirt: '#d9482b', sleeve: '#d9482b', hand: '#f0bf96', skin: '#f0bf96' };
  const r = humanoid(kit, c);
  // salopette e dettagli
  kit.box(r.body, 0.36, 0.3, 0.04, 0, 0.82, 0.16, '#2f4f8f');
  kit.box(r.body, 0.06, 0.32, 0.04, -0.15, 1.02, 0.16, '#2f4f8f');
  kit.box(r.body, 0.06, 0.32, 0.04, 0.15, 1.02, 0.16, '#2f4f8f');
  kit.box(r.body, 0.52, 0.08, 0.32, 0, 0.66, 0, '#5a3a1e'); // cintura
  // volto
  kit.box(r.head, 0.08, 0.08, 0.02, -0.1, 0.24, 0.215, '#1d1a22');
  kit.box(r.head, 0.08, 0.08, 0.02, 0.1, 0.24, 0.215, '#1d1a22');
  kit.box(r.head, 0.18, 0.05, 0.02, 0, 0.1, 0.215, '#a8604a');
  kit.box(r.head, 0.46, 0.14, 0.12, 0, 0.36, -0.18, '#6b3f22'); // capelli dietro
  // elmetto con lampada
  kit.box(r.head, 0.52, 0.16, 0.5, 0, 0.5, 0, '#f4c430');
  kit.box(r.head, 0.58, 0.04, 0.6, 0, 0.42, 0.02, '#e0a91c');
  kit.box(r.head, 0.14, 0.12, 0.06, 0, 0.5, 0.27, '#fff3b0', '#fff0a0');
  // fazzoletto
  kit.box(r.body, 0.4, 0.08, 0.32, 0, 1.16, 0.01, '#f2e04a');
  const pick = pickaxe(kit, r.armL);
  pick.position.set(0, -0.5, 0.05);
  pick.rotation.x = Math.PI / 2;
  let t = 0;
  return {
    group: r.root, kit, pick,
    animate(p, dt) {
      t += dt;
      setFacing(r.root, p.facing, dt);
      const b = p.body;
      const speed = Math.abs(b.vx);
      let legA = 0, armA = 0, bob = 0;
      if (p.state === 'run') { legA = Math.sin(t * 15) * 0.75; armA = -legA * 0.8; bob = Math.abs(Math.sin(t * 15)) * 0.05; }
      else if (p.state === 'idle') { bob = Math.sin(t * 2.5) * 0.015; }
      r.legL.rotation.x = legA; r.legR.rotation.x = -legA;
      if (p.state === 'jump' || p.state === 'fall') { r.legL.rotation.x = -0.5; r.legR.rotation.x = 0.35; }
      r.armR.rotation.x = armA;
      // braccio col piccone
      if (p.swing > 0) {
        const k = 1 - p.swing / 0.3;
        const e = k < 0.35 ? k / 0.35 : 1;
        r.armL.rotation.x = -2.8 + e * 2.6 + (k > 0.6 ? (k - 0.6) * 0.5 : 0);
      } else if (p.throwAnim > 0) {
        r.armL.rotation.x = -1.6;
      } else {
        r.armL.rotation.x = -armA * 0.6 - 0.25;
      }
      pick.visible = !(p.boomerang > 0 && p.throwAnim <= 0 && p._boomerangOut);
      r.body.position.y = bob;
      r.body.rotation.z = p.state === 'hurt' ? 0.25 : 0;
      r.body.rotation.x = Math.min(0.15, speed * 0.02);
      // lampeggi
      const blink = p.invuln > 0 && Math.floor(t * 18) % 2 === 0;
      r.root.visible = !blink || p.state === 'hurt';
      if (p.star > 0) kit.flash(GOLD, 0.45 + Math.sin(t * 20) * 0.25);
      else if (p.state === 'hurt') kit.flash(RED, 0.7);
      else kit.flash(null, 0);
    },
  };
}

function undead(kind) {
  const kit = new Kit();
  const isMummy = kind === 'mummy';
  const c = isMummy
    ? { hip: 0.66, shoulder: 1.24, pants: '#cfc3a0', boots: '#a99d7c', shirt: '#ddd2b0', sleeve: '#ddd2b0', hand: '#c9bc98', skin: '#d8cca8' }
    : { hip: 0.66, shoulder: 1.24, pants: '#4a3f6b', boots: '#2c2633', shirt: '#3e7f8a', sleeve: '#3e7f8a', hand: '#6fae6a', skin: '#6fae6a' };
  const r = humanoid(kit, c);
  const eyeCol = isMummy ? '#ffcc33' : '#b01818';
  const eyeL = kit.box(r.head, 0.09, 0.07, 0.02, -0.1, 0.25, 0.215, eyeCol, isMummy ? '#aa7700' : '#400000');
  kit.box(r.head, 0.09, 0.07, 0.02, 0.1, 0.25, 0.215, eyeCol, isMummy ? '#aa7700' : '#400000');
  if (isMummy) {
    for (let i = 0; i < 4; i++) kit.box(r.body, 0.52, 0.04, 0.32, 0, 0.75 + i * 0.13, 0, '#b8ab88');
    for (let i = 0; i < 3; i++) kit.box(r.head, 0.46, 0.035, 0.44, 0, 0.08 + i * 0.13, 0, '#b8ab88');
    kit.box(r.armR, 0.06, 0.3, 0.06, 0.05, -0.7, 0.05, '#cfc3a0'); // benda penzolante
  } else {
    kit.box(r.head, 0.2, 0.06, 0.02, 0, 0.1, 0.215, '#2b4a2a');
    kit.box(r.body, 0.2, 0.16, 0.04, 0.12, 0.85, 0.16, '#6fae6a'); // strappo
    kit.box(r.head, 0.46, 0.1, 0.44, 0, 0.42, -0.02, '#2f3b25');
  }
  const eyeMat = eyeL.material;
  let t = Math.random() * 10;
  return {
    group: r.root, kit,
    animate(e, dt) {
      t += dt;
      setFacing(r.root, e.dir, dt, 8);
      const moving = Math.abs(e.body.vx) > 0.2;
      const rate = e.state === 'charge' ? 18 : isMummy ? 6 : 8;
      const legA = moving ? Math.sin(t * rate) * 0.55 : 0;
      r.legL.rotation.x = legA; r.legR.rotation.x = -legA;
      const reach = -1.45 + Math.sin(t * 3) * 0.08;
      r.armL.rotation.x = reach + (moving ? Math.sin(t * rate) * 0.1 : 0);
      r.armR.rotation.x = reach - (moving ? Math.sin(t * rate) * 0.1 : 0);
      r.body.rotation.z = Math.sin(t * 2) * 0.05;
      r.body.rotation.x = e.state === 'windup' ? -0.25 : e.state === 'charge' ? 0.3 : 0.08;
      if (isMummy) {
        const glow = e.state === 'windup' ? 1 : e.state === 'charge' ? 0.8 : 0.25;
        eyeMat.emissive.setRGB(glow, glow * 0.6, 0);
        eyeMat.userData.baseEmissive.copy(eyeMat.emissive);
      }
      if (e.flash > 0) kit.flash(WHITE, 0.8);
      else kit.flash(null, 0);
    },
  };
}

export const makeZombie = () => undead('zombie');
export const makeMummy = () => undead('mummy');

/** Piccone lanciato (rotante). */
export function makeThrownPickaxe() {
  const kit = new Kit();
  const g = new THREE.Group();
  const p = pickaxe(kit, g);
  p.position.y = -0.45;
  return { group: g, kit };
}

const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
const STAR = ['...X...', '..XXX..', 'XXXXXXX', '.XXXXX.', '.XX.XX.', 'X.....X'];

function pixelShape(kit, rows, color, edge, size = 0.09) {
  const g = new THREE.Group();
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === 'X') kit.box(g, size, size, size * 1.6, (x - (row.length - 1) / 2) * size, ((rows.length - 1) / 2 - y) * size, 0, color, edge);
  }));
  return g;
}

export function makePickup(kind) {
  if (kind === 'coin') return makeCoin();
  const kit = new Kit();
  const g = new THREE.Group();
  let inner;
  if (kind === 'heart') inner = pixelShape(kit, HEART, '#ff3b4f', '#5a0010');
  else if (kind === 'star') inner = pixelShape(kit, STAR, '#ffd84a', '#7a5a00');
  else { inner = new THREE.Group(); const p = pickaxe(kit, inner); p.position.y = -0.4; p.scale.setScalar(0.75); for (const m of kit.list) m.emissive.set('#164a66'); inner.rotation.z = 0.6; }
  g.add(inner);
  let t = Math.random() * 6;
  return {
    group: g, kit,
    animate(pk, dt) {
      t += dt;
      inner.position.y = 0.35 + Math.sin(t * 4) * 0.08;
      inner.rotation.y = t * 2.4;
      g.visible = !pk.blinking || Math.floor(t * 10) % 2 === 0;
    },
  };
}

// ---------- Nuovi mostri ----------

/** Pipistrello delle caverne: corpo piccolo, ali che battono, occhi rossi. */
export function makeBat() {
  const kit = new Kit();
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  kit.box(body, 0.34, 0.3, 0.3, 0, 0.25, 0, '#7a5a8a', '#1a0a20');
  kit.box(body, 0.28, 0.24, 0.26, 0, 0.5, 0.02, '#8e6aa0', '#1a0a20');
  kit.box(body, 0.08, 0.12, 0.06, -0.1, 0.66, 0, '#8e6aa0');
  kit.box(body, 0.08, 0.12, 0.06, 0.1, 0.66, 0, '#8e6aa0');
  kit.box(body, 0.06, 0.05, 0.02, -0.06, 0.52, 0.15, '#ff3030', '#ff2020');
  kit.box(body, 0.06, 0.05, 0.02, 0.06, 0.52, 0.15, '#ff3030', '#ff2020');
  const wingL = new THREE.Group(); wingL.position.set(-0.17, 0.32, 0); body.add(wingL);
  const wingR = new THREE.Group(); wingR.position.set(0.17, 0.32, 0); body.add(wingR);
  kit.box(wingL, 0.55, 0.05, 0.34, -0.27, 0, 0, '#5a3f66', '#120818');
  kit.box(wingR, 0.55, 0.05, 0.34, 0.27, 0, 0, '#5a3f66', '#120818');
  let t = Math.random() * 5;
  return {
    group: g, kit,
    animate(e, dt) {
      t += dt;
      const flap = Math.sin(t * (e.state === 'dive' ? 30 : 18)) * 0.7;
      wingL.rotation.z = flap; wingR.rotation.z = -flap;
      body.rotation.y = e.dir > 0 ? 0.6 : -0.6;
      body.rotation.x = e.state === 'dive' ? 0.6 : 0;
      kit.flash(WHITE, e.flash > 0 ? 0.8 : 0);
    },
  };
}

/** Scorpione: basso, chele e coda che si alza prima dello scatto. */
export function makeScorpion() {
  const kit = new Kit();
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const shell = '#b5652a', dark = '#7a3f17';
  kit.box(body, 0.7, 0.22, 0.42, 0, 0.2, 0, shell);
  kit.box(body, 0.3, 0.18, 0.36, 0.42, 0.2, 0, dark);
  for (const z of [-0.14, 0.14]) {
    kit.box(body, 0.22, 0.12, 0.12, 0.62, 0.22, z * 1.6, dark);
    kit.box(body, 0.14, 0.14, 0.16, 0.76, 0.22, z * 1.6, shell);
  }
  for (let i = 0; i < 3; i++) for (const z of [-0.26, 0.26]) kit.box(body, 0.06, 0.16, 0.06, -0.2 + i * 0.2, 0.08, z, dark);
  kit.box(body, 0.05, 0.05, 0.02, 0.56, 0.3, 0.1, '#111111');
  kit.box(body, 0.05, 0.05, 0.02, 0.56, 0.3, -0.1, '#111111');
  const tail = new THREE.Group(); tail.position.set(-0.32, 0.28, 0); body.add(tail);
  kit.box(tail, 0.14, 0.14, 0.14, -0.08, 0.06, 0, shell);
  kit.box(tail, 0.12, 0.14, 0.12, -0.14, 0.2, 0, shell);
  kit.box(tail, 0.12, 0.14, 0.12, -0.1, 0.34, 0, shell);
  const sting = kit.box(tail, 0.1, 0.16, 0.1, 0.0, 0.44, 0, '#2a2a2a', '#300000');
  let t = Math.random() * 5;
  return {
    group: g, kit,
    animate(e, dt) {
      t += dt;
      body.rotation.y = e.dir > 0 ? 0 : Math.PI;
      const raise = e.state === 'windup' ? 0.9 : e.state === 'dash' ? 0.6 : 0.2 + Math.sin(t * 3) * 0.08;
      tail.rotation.z = -raise;
      sting.material.emissive.setRGB(e.state === 'windup' ? 0.8 : 0.2, 0, 0);
      sting.material.userData.baseEmissive.copy(sting.material.emissive);
      body.position.y = Math.abs(Math.sin(t * (e.state === 'dash' ? 30 : 10))) * 0.02;
      kit.flash(WHITE, e.flash > 0 ? 0.8 : 0);
    },
  };
}

/** Fantasma del minatore: semitrasparente, con elmetto spento e lanterna. */
export function makeGhost() {
  const kit = new Kit();
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const col = '#bfe6ff';
  kit.box(body, 0.6, 0.7, 0.4, 0, 0.6, 0, col, '#4a7fa0');
  kit.box(body, 0.46, 0.42, 0.4, 0, 1.15, 0, col, '#4a7fa0');
  kit.box(body, 0.52, 0.12, 0.46, 0, 1.38, 0, '#8aa0b0', '#203040');
  for (let i = 0; i < 4; i++) kit.box(body, 0.14, 0.22, 0.36, -0.22 + i * 0.15, 0.2 - (i % 2) * 0.08, 0, col, '#4a7fa0');
  kit.box(body, 0.1, 0.12, 0.02, -0.1, 1.17, 0.21, '#0a1a2a');
  kit.box(body, 0.1, 0.12, 0.02, 0.1, 1.17, 0.21, '#0a1a2a');
  kit.box(body, 0.14, 0.1, 0.02, 0, 1.03, 0.21, '#0a1a2a');
  const lamp = kit.box(body, 0.14, 0.18, 0.14, 0.36, 0.7, 0.1, '#9ff6ff', '#60e0ff');
  for (const m of kit.list) { m.transparent = true; m.depthWrite = false; }
  let t = Math.random() * 5, op = 0.85;
  return {
    group: g, kit,
    animate(e, dt) {
      t += dt;
      body.position.y = Math.sin(t * 2.2) * 0.1;
      body.rotation.y = e.dir > 0 ? 0.5 : -0.5;
      const target = e.visible ? 0.85 : 0.16;
      op += (target - op) * Math.min(1, dt * 8);
      for (const m of kit.list) m.opacity = op;
      lamp.scale.setScalar(0.14 * (1 + Math.sin(t * 6) * 0.1) / 0.14);
      kit.flash(WHITE, e.flash > 0 ? 0.8 : 0);
    },
  };
}

/** Salamandra di fuoco: corpo lungo, macchie luminose, bocca che si illumina. */
export function makeSalamander() {
  const kit = new Kit();
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const skin = '#c2341f', spot = '#ffb020';
  kit.box(body, 0.8, 0.26, 0.36, 0, 0.26, 0, skin);
  kit.box(body, 0.34, 0.26, 0.32, 0.5, 0.32, 0, skin);
  const mouth = kit.box(body, 0.16, 0.08, 0.26, 0.68, 0.26, 0, '#3a0a00', '#200000');
  kit.box(body, 0.06, 0.06, 0.02, 0.6, 0.4, 0.16, '#ffee80', '#ffaa00');
  kit.box(body, 0.06, 0.06, 0.02, 0.6, 0.4, -0.16, '#ffee80', '#ffaa00');
  for (let i = 0; i < 3; i++) kit.box(body, 0.12, 0.04, 0.14, -0.25 + i * 0.22, 0.4, 0, spot, '#ff7000');
  const tail = new THREE.Group(); tail.position.set(-0.4, 0.26, 0); body.add(tail);
  kit.box(tail, 0.4, 0.16, 0.2, -0.2, 0, 0, skin);
  kit.box(tail, 0.25, 0.1, 0.12, -0.5, 0, 0, spot, '#ff5000');
  const legs = [];
  for (const [x, z] of [[0.25, 0.2], [0.25, -0.2], [-0.25, 0.2], [-0.25, -0.2]]) {
    const l = new THREE.Group(); l.position.set(x, 0.18, z); body.add(l);
    kit.box(l, 0.1, 0.18, 0.1, 0, -0.08, 0, '#8a2010');
    legs.push(l);
  }
  let t = Math.random() * 5;
  return {
    group: g, kit,
    animate(e, dt) {
      t += dt;
      body.rotation.y = e.dir > 0 ? 0 : Math.PI;
      const moving = Math.abs(e.body.vx) > 0.1;
      legs.forEach((l, i) => { l.rotation.z = moving ? Math.sin(t * 10 + i * 1.6) * 0.5 : 0; });
      tail.rotation.y = Math.sin(t * 4) * 0.4;
      const glow = e.state === 'windup' ? 1 : 0.15;
      mouth.material.emissive.setRGB(glow, glow * 0.45, 0);
      mouth.material.userData.baseEmissive.copy(mouth.material.emissive);
      kit.flash(WHITE, e.flash > 0 ? 0.8 : 0);
    },
  };
}

/** Golem di pietra: grande, a blocchi, con cristalli luminosi. */
export function makeGolem() {
  const kit = new Kit();
  const c = { hip: 0.9, shoulder: 1.75, pants: '#6b6f78', boots: '#4a4d55', shirt: '#7d828c', sleeve: '#7d828c', hand: '#5e626b', skin: '#8a8f99' };
  const r = humanoid(kit, c);
  r.body.scale.set(1.5, 1, 1.4);
  r.head.scale.set(0.9, 0.8, 0.9);
  kit.box(r.body, 0.16, 0.16, 0.04, -0.12, 1.4, 0.16, '#6ff6ff', '#20a0c0');
  kit.box(r.body, 0.12, 0.12, 0.04, 0.14, 1.2, 0.16, '#6ff6ff', '#20a0c0');
  const eyeL = kit.box(r.head, 0.1, 0.06, 0.02, -0.1, 0.24, 0.215, '#ffb030', '#aa5500');
  kit.box(r.head, 0.1, 0.06, 0.02, 0.1, 0.24, 0.215, '#ffb030', '#aa5500');
  kit.box(r.body, 0.6, 0.14, 0.34, 0, 1.78, 0, '#5e626b');
  const eyeMat = eyeL.material;
  let t = Math.random() * 5;
  return {
    group: r.root, kit,
    animate(e, dt) {
      t += dt;
      setFacing(r.root, e.dir, dt, 5);
      const moving = Math.abs(e.body.vx) > 0.2;
      const rate = e.state === 'charge' ? 12 : 4;
      const legA = moving ? Math.sin(t * rate) * 0.4 : 0;
      r.legL.rotation.x = legA; r.legR.rotation.x = -legA;
      r.armL.rotation.x = e.state === 'windup' ? -2.4 : -legA * 0.6;
      r.armR.rotation.x = e.state === 'windup' ? -2.4 : legA * 0.6;
      r.body.rotation.x = e.state === 'charge' ? 0.35 : 0.05;
      const glow = e.state === 'windup' || e.state === 'charge' ? 1 : 0.35;
      eyeMat.emissive.setRGB(glow, glow * 0.5, 0);
      eyeMat.userData.baseEmissive.copy(eyeMat.emissive);
      kit.flash(WHITE, e.flash > 0 ? 0.6 : 0);
    },
  };
}

/** Zombie élite: zombie con elmetto da minatore ammaccato e spallacci. */
export function makeEliteZombie() {
  const v = undead('zombie');
  const kit = v.kit;
  const head = v.group.children[0].children.find((c) => c.position.y > 1);
  if (head) {
    kit.box(head, 0.52, 0.14, 0.5, 0, 0.5, 0, '#7a7f88');
    kit.box(head, 0.56, 0.04, 0.58, 0, 0.42, 0.02, '#5e626b');
  }
  return v;
}

// ---------- Oggetti ----------

/** Moneta d'oro a pixel, che ruota. */
export function makeCoin() {
  const kit = new Kit();
  const g = new THREE.Group();
  const inner = new THREE.Group(); g.add(inner);
  const rows = ['.XXX.', 'XXOXX', 'XOXOX', 'XXOXX', '.XXX.'];
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    kit.box(inner, 0.08, 0.08, 0.06, (x - 2) * 0.08, (2 - y) * 0.08, 0, ch === 'O' ? '#fff2a0' : '#f4c430', ch === 'O' ? '#806000' : '#5a4000');
  }));
  let t = Math.random() * 6;
  return {
    group: g, kit,
    animate(pk, dt) {
      t += dt;
      inner.position.y = 0.22;
      inner.rotation.y = t * 6;
      g.visible = !pk.blinking || Math.floor(t * 10) % 2 === 0;
    },
  };
}

export function makeFireball() {
  const kit = new Kit();
  const g = new THREE.Group();
  kit.box(g, 0.32, 0.32, 0.32, 0, 0, 0, '#ffcc33', '#ff9900');
  kit.box(g, 0.44, 0.2, 0.2, 0, 0, 0, '#ff6a1a', '#ff3300');
  kit.box(g, 0.2, 0.44, 0.2, 0, 0, 0, '#ff6a1a', '#ff3300');
  return { group: g, kit, animate(p, dt) { g.rotation.z += dt * 10; g.rotation.x += dt * 7; } };
}

export function makeDart() {
  const kit = new Kit();
  const g = new THREE.Group();
  kit.box(g, 0.45, 0.05, 0.05, 0, 0, 0, '#6b4a2a');
  kit.box(g, 0.1, 0.09, 0.09, -0.26, 0, 0, '#cfd6de');
  kit.box(g, 0.08, 0.14, 0.02, 0.22, 0, 0, '#d84a3a');
  return { group: g, kit, animate() {} };
}
