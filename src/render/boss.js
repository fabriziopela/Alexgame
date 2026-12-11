// Grafica della piramide e della Regina delle Sabbie: boss, attacchi, frammento viola, fascio di luce.
import * as THREE from 'three';
import { tileTexture, A } from './textures.js';

const BOX = new THREE.BoxGeometry(1, 1, 1);
BOX.userData.shared = true;
const mat = (color, emissive = '#000000', extra = {}) => new THREE.MeshLambertMaterial({ color, emissive, ...extra });
function box(parent, m, w, h, d, x, y, z) {
  const mesh = new THREE.Mesh(BOX, m);
  mesh.scale.set(w, h, d); mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/** Regina delle Sabbie: corpo a stecchini scuro, testa con caschetto nero, copricapo a righe blu e oro. */
export function makeSandQueen() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const limb = mat('#1a1410', '#000000');
  const gold = mat('#f4c430', '#5a4000'), blue = mat('#2a5fb8', '#0a1a40'), skin = mat('#c8955a'), hair = mat('#0e0a12');
  const eyeMat = mat('#7ff6ff', '#40c0ff');
  // gambe e corpo (stecchini)
  const legL = new THREE.Group(); legL.position.set(-0.12, 0.9, 0); body.add(legL);
  const legR = new THREE.Group(); legR.position.set(0.12, 0.9, 0); body.add(legR);
  box(legL, limb, 0.07, 0.9, 0.07, 0, -0.45, 0); box(legR, limb, 0.07, 0.9, 0.07, 0, -0.45, 0);
  box(body, limb, 0.08, 0.75, 0.08, 0, 1.25, 0);
  box(body, gold, 0.34, 0.12, 0.12, 0, 1.5, 0); // collare d'oro
  const armL = new THREE.Group(); armL.position.set(-0.08, 1.5, 0); body.add(armL);
  const armR = new THREE.Group(); armR.position.set(0.08, 1.5, 0); body.add(armR);
  box(armL, limb, 0.06, 0.7, 0.06, 0, -0.35, 0); box(armR, limb, 0.06, 0.7, 0.06, 0, -0.35, 0);
  box(armR, gold, 0.1, 0.1, 0.1, 0, -0.72, 0); // bracciale
  // testa
  const head = new THREE.Group(); head.position.set(0, 1.62, 0); body.add(head);
  box(head, skin, 0.36, 0.38, 0.34, 0, 0.2, 0);
  box(head, hair, 0.46, 0.44, 0.24, 0, 0.18, -0.12);          // caschetto dietro
  box(head, hair, 0.44, 0.1, 0.4, 0, 0.36, 0.02);            // frangia
  for (let i = 0; i < 4; i++) box(head, i % 2 ? gold : blue, 0.5, 0.08, 0.42, 0, 0.44 + i * 0.07, -0.02); // copricapo a righe
  box(head, gold, 0.06, 0.16, 0.06, 0, 0.52, 0.22);           // cobra
  box(head, gold, 0.1, 0.05, 0.06, 0, 0.6, 0.24);
  box(head, eyeMat, 0.08, 0.05, 0.02, -0.08, 0.22, 0.18);
  box(head, eyeMat, 0.08, 0.05, 0.02, 0.08, 0.22, 0.18);
  box(head, mat('#0a0a0a'), 0.12, 0.02, 0.02, 0.12, 0.22, 0.18); // trucco
  box(head, mat('#0a0a0a'), 0.12, 0.02, 0.02, -0.12, 0.22, 0.18);
  // aura dorata quando è vulnerabile
  const aura = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  aura.position.y = 1.1; g.add(aura);
  const all = [limb, gold, blue, skin, hair];
  let t = 0, fade = 1;
  return {
    group: g,
    animate(q, dt, session) {
      t += dt;
      body.rotation.y = q.dir > 0 ? 0.6 : -0.6;
      const flying = q.state === 'rise' || q.state === 'attack' || q.state === 'land';
      const sw = Math.sin(t * (flying ? 9 : 4));
      legL.rotation.x = flying ? 0.5 + sw * 0.15 : sw * 0.1;
      legR.rotation.x = flying ? 0.3 - sw * 0.15 : -sw * 0.1;
      armL.rotation.z = flying ? -1.2 + sw * 0.3 : -0.3;
      armR.rotation.z = flying ? 1.2 - sw * 0.3 : 0.3;
      if (q.state === 'attack') armR.rotation.x = -1.5 + Math.sin(t * 6) * 0.4; else armR.rotation.x = 0;
      body.position.y = Math.sin(t * 3) * 0.06;
      aura.material.opacity = q.state === 'ground' ? 0.18 + Math.sin(t * 8) * 0.08 : 0;
      eyeMat.emissive.set(q.state === 'attack' ? '#ff40ff' : '#40c0ff');
      for (const m of all) m.emissive.setRGB(q.flash > 0 ? 0.9 : 0, q.flash > 0 ? 0.9 : 0, q.flash > 0 ? 0.9 : 0);
      // portata via dal fascio di luce
      if (session && session.bossState === 'beam') {
        fade = Math.max(0, fade - dt * 0.5);
        g.position.y += dt * 2.2 * (1 - fade + 0.3);
        g.scale.setScalar(0.3 + fade * 0.7);
      }
      g.visible = !(session && (session.bossState === 'done')) && fade > 0.02;
    },
  };
}

/** Frammento con venature viola (cristallo luminoso). */
export function makeFragment() {
  const g = new THREE.Group();
  const inner = new THREE.Group(); g.add(inner);
  const purple = mat('#8a3ad8', '#4a0a90'), vein = mat('#f0b8ff', '#c060ff'), dark = mat('#3a1060', '#1a0030');
  box(inner, purple, 0.28, 0.6, 0.28, 0, 0.3, 0);
  box(inner, dark, 0.2, 0.42, 0.2, -0.2, 0.21, 0.04);
  box(inner, purple, 0.18, 0.36, 0.18, 0.2, 0.18, -0.03);
  box(inner, vein, 0.04, 0.5, 0.3, 0.06, 0.3, 0);
  box(inner, vein, 0.3, 0.04, 0.3, 0, 0.44, 0);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#c060ff', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(1.6, 1.6, 1); glow.position.y = 0.35; g.add(glow);
  let t = Math.random() * 6;
  return {
    group: g,
    animate(_, dt) { t += dt; inner.rotation.y = t * 1.5; inner.position.y = 0.1 + Math.sin(t * 2.5) * 0.06; glow.material.opacity = 0.45 + Math.sin(t * 4) * 0.15; },
  };
}

export function makePotion() {
  const g = new THREE.Group();
  box(g, mat('#3fd46a', '#106a20'), 0.26, 0.26, 0.26, 0, 0, 0);
  box(g, mat('#8a6a4a'), 0.1, 0.12, 0.1, 0, 0.18, 0);
  box(g, mat('#c8ffd8', '#40a060'), 0.08, 0.08, 0.27, -0.06, 0.04, 0);
  return { group: g, animate(_, dt) { g.rotation.z += dt * 9; } };
}

export function makeCloud() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: '#5aff7a', transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 5; i++) box(g, m, 0.5, 0.4, 0.5, (i - 2) * 0.25, 0.2 + (i % 2) * 0.2, 0);
  let t = 0;
  return { group: g, animate(c, dt) { t += dt; g.scale.setScalar(1 + t * 1.5); m.opacity = Math.max(0, 0.55 - t * 1.2); } };
}

/** Colonna di sabbia: prima polvere che cade (preavviso), poi la cascata. */
export function makeSandFall(sand) {
  const g = new THREE.Group();
  const h = sand.top - sand.floor;
  const dustMat = new THREE.MeshBasicMaterial({ color: '#e8cf8c', transparent: true, opacity: 0.7 });
  const dust = [];
  for (let i = 0; i < 8; i++) dust.push(box(g, dustMat, 0.08, 0.08, 0.08, (Math.random() - 0.5) * 1.8, h - Math.random() * 0.5, 0.2));
  const fall = box(g, mat('#e0c078', '#302008'), 1.9, h, 0.9, 0, h / 2, 0);
  return {
    group: g,
    animate(sd, dt) {
      g.position.set(sd.x, sd.floor, 0);
      fall.visible = sd.falling;
      for (const d of dust) { d.visible = !sd.falling; d.position.y -= dt * 4; if (d.position.y < h - 1.5) d.position.y = h; }
      if (sd.falling) { const k = Math.min(1, (sd.age - 0.7) / 0.15); fall.scale.y = h * k; fall.position.y = h - (h * k) / 2; }
    },
  };
}

/** Fascio di luce che porta via il boss. */
export function makeBeam() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 14, 16, 1, true), m);
  col.position.y = 7; g.add(col);
  let t = 0;
  return { group: g, update(dt) { t += dt; m.opacity = Math.min(0.75, t * 1.5) * (t > 1.8 ? Math.max(0, 1 - (t - 1.8) * 3) : 1); col.rotation.y += dt; }, done: () => t > 2.2 };
}

/** Sala della piramide: piedistallo, torce, facciata esterna. */
export function makePyramidDecor(b) {
  const g = new THREE.Group();
  const stone = mat('#c9a463'), dark = mat('#8a6a3a'), fire = new THREE.MeshBasicMaterial({ color: '#ffb84a' });
  // interno della piramide: parete di fondo e soffitto visibili, luce calda
  const w0 = b.x1 - b.wallX + 1, h0 = b.ceil - b.floor;
  const wallTex = tileTexture(A.PYRAMID, w0, h0);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w0, h0), new THREE.MeshLambertMaterial({ map: wallTex, color: '#8a7050' }));
  back.position.set(b.wallX + w0 / 2, b.floor + h0 / 2, -1.6);
  g.add(back);
  for (const z of [-1.0, 0.9]) box(g, mat('#6a5232'), w0, 0.6, 0.1, b.wallX + w0 / 2, b.ceil - 0.3, z); // cornicioni
  // piedistallo del frammento
  const ped = box(g, stone, 1.0, 0.6, 0.8, b.pedestalX + 0.5, b.floor + 0.3, 0);
  box(g, dark, 1.2, 0.12, 0.9, b.pedestalX + 0.5, b.floor + 0.62, 0);
  // torce sulle pareti di fondo
  const torches = [];
  for (let x = b.x0 + 3; x < b.x1; x += 6) {
    box(g, dark, 0.15, 0.6, 0.15, x + 0.5, b.floor + 3.2, -1.5);
    torches.push(box(g, fire, 0.25, 0.3, 0.25, x + 0.5, b.floor + 3.65, -1.5));
  }
  // facciata a gradoni sopra l'ingresso, sullo sfondo
  const w = 30, steps = 9;
  for (let i = 0; i < steps; i++) {
    const width = w - i * 3.2;
    box(g, i % 2 ? stone : mat('#d6b06a'), width, 1.4, 2, b.wallX + 12, b.floor + 9 + i * 1.4, -3.5);
  }
  return { group: g, pedestal: ped, torches };
}
