// Grafica delle trappole mobili: ogni vista legge lo stato della trappola a ogni frame.
import * as THREE from 'three';

const BOX = new THREE.BoxGeometry(1, 1, 1);
BOX.userData.shared = true;

function mat(color, emissive = '#000000') {
  return new THREE.MeshLambertMaterial({ color, emissive });
}
function box(parent, m, w, h, d, x, y, z) {
  const mesh = new THREE.Mesh(BOX, m);
  mesh.scale.set(w, h, d); mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function rockView(trap) {
  const g = new THREE.Group();
  const stone = mat('#6d6258'), dark = mat('#4a423b');
  const rock = new THREE.Group(); g.add(rock);
  box(rock, stone, 0.9, 0.7, 0.8, 0, 0.45, 0);
  box(rock, dark, 0.6, 0.3, 0.6, 0.05, 0.9, 0);
  box(rock, dark, 0.3, 0.25, 0.5, -0.2, 0.1, 0.05);
  const crack = box(g, mat('#2a241f'), 1.0, 0.1, 0.6, 0, 0, 0); // crepa nel soffitto
  return {
    group: g,
    update(t, dt, time) {
      g.position.set(t.x, 0, 0);
      crack.position.y = t.top - 0.02;
      rock.visible = t.state !== 'gone';
      const shake = t.state === 'shake' ? Math.sin(time * 60) * 0.06 : 0;
      rock.position.set(shake, t.ry, 0);
    },
  };
}

function logsView() {
  const g = new THREE.Group();
  const bark = mat('#6b4423'), ring = mat('#c8955a');
  // catasta di partenza (sullo sfondo)
  const pile = new THREE.Group(); g.add(pile);
  for (let i = 0; i < 3; i++) box(pile, bark, 1.6, 0.5, 0.5, 0, 0.25 + i * 0.5, -0.9 + (i % 2) * 0.1);
  const pool = [];
  const makeLog = () => {
    const l = new THREE.Group();
    box(l, bark, 0.8, 0.8, 1.2, 0, 0, 0);
    box(l, ring, 0.5, 0.5, 1.22, 0, 0, 0);
    box(l, mat('#3d2412'), 0.12, 0.12, 1.24, 0, 0, 0);
    g.add(l);
    return l;
  };
  return {
    group: g,
    update(t) {
      pile.position.set(t.x + 0.6, t.y, 0);
      while (pool.length < t.logs.length) pool.push(makeLog());
      pool.forEach((l, i) => {
        const log = t.logs[i];
        l.visible = !!log;
        if (log) { l.position.set(log.body.x, log.body.y + 0.4, 0); l.rotation.z = log.spin; }
      });
    },
  };
}

function dropperView(trap) {
  const g = new THREE.Group();
  const crusher = trap.type === 'crusher';
  const wood = mat('#5a3a1e'), steel = mat('#c9ced8', '#1a1d22'), warn = mat('#ff4030', '#000000');
  const h = trap.top - trap.y;
  let head;
  if (crusher) {
    head = new THREE.Group(); g.add(head);
    box(head, mat('#5d5a58'), 1.9, 1, 0.9, 0, -0.5, 0);
    for (let i = 0; i < 4; i++) box(head, steel, 0.25, 0.25, 0.25, -0.7 + i * 0.47, -1.08, 0);
    const chain = box(g, mat('#3a3a40'), 0.12, 1, 0.12, 0, 0, 0);
    head.userData.chain = chain;
  } else {
    box(g, wood, 0.18, h, 0.3, -0.55, h / 2, 0);
    box(g, wood, 0.18, h, 0.3, 0.55, h / 2, 0);
    box(g, wood, 1.3, 0.25, 0.4, 0, h - 0.12, 0);
    head = new THREE.Group(); g.add(head);
    box(head, steel, 0.9, 0.55, 0.08, 0, -0.28, 0);
    box(head, mat('#8a9099'), 0.9, 0.12, 0.1, 0, -0.02, 0);
  }
  const light = box(g, warn, 0.14, 0.14, 0.14, crusher ? 1.1 : 0.55, crusher ? 0 : h + 0.1, 0.2);
  return {
    group: g,
    update(t, dt, time) {
      g.position.set(t.x, t.y, 0);
      const bottom = t.bottom - t.y;
      const vib = t.warning ? Math.sin(time * 70) * 0.03 : 0;
      if (crusher) {
        head.position.set(vib, bottom + 1, 0);
        const chain = head.userData.chain;
        const len = Math.max(0.05, t.top - t.y - (bottom + 1));
        chain.scale.y = len; chain.position.y = t.top - t.y - len / 2;
        light.position.y = t.top - t.y - 0.4;
      } else head.position.set(vib, bottom + 0.55, 0);
      warn.emissive.setRGB(t.warning || t.state === 'falling' ? 1 : 0.1, 0.05, 0.02);
    },
  };
}

function pendulumView(trap) {
  const g = new THREE.Group();
  const arm = new THREE.Group(); g.add(arm);
  const r = trap.radius;
  box(arm, mat('#3a3a40'), 0.1, r, 0.1, 0, -r / 2, 0);
  const blade = new THREE.Group(); blade.position.y = -r; arm.add(blade);
  box(blade, mat('#c9ced8', '#1a1d22'), 1.1, 0.5, 0.08, 0, 0, 0);
  box(blade, mat('#6b4423'), 0.2, 0.7, 0.14, 0, 0.1, 0);
  box(g, mat('#4a4d55'), 0.4, 0.3, 0.4, 0, 0, 0);
  return {
    group: g,
    update(t) { g.position.set(t.x, t.top - 0.1, 0); arm.rotation.z = t.angle; },
  };
}

function dartsView() {
  const g = new THREE.Group();
  const stone = mat('#8a7a5a'), dark = mat('#4a3f2a');
  box(g, stone, 0.8, 1.6, 0.6, 0, 0.8, -0.7);
  box(g, dark, 0.5, 0.14, 0.62, 0, 1.25, -0.7);
  box(g, dark, 0.12, 0.12, 0.62, -0.15, 1.0, -0.7);
  box(g, dark, 0.12, 0.12, 0.62, 0.15, 1.0, -0.7);
  const slitMat = mat('#2a1a0a');
  box(g, slitMat, 0.06, 0.16, 0.8, -0.42, 0.25, -0.4);
  return {
    group: g,
    update(t) {
      g.position.set(t.x, t.y, 0);
      slitMat.emissive.setRGB(t.warning ? 1 : 0, t.warning ? 0.5 : 0, 0);
    },
  };
}

function fireView() {
  const g = new THREE.Group();
  box(g, mat('#3a3a40'), 0.9, 0.12, 0.7, 0, 0.06, 0);
  for (let i = 0; i < 3; i++) box(g, mat('#1a1a1a'), 0.08, 0.13, 0.6, -0.25 + i * 0.25, 0.07, 0);
  const flame = new THREE.Group(); g.add(flame);
  const core = mat('#fff2a0', '#ffcc33'), outer = mat('#ff6a1a', '#ff3300');
  const parts = [];
  for (let i = 0; i < 6; i++) {
    parts.push(box(flame, i % 2 ? outer : core, 0.5 - i * 0.05, 0.45, 0.4 - i * 0.04, 0, 0.3 + i * 0.4, 0));
  }
  const sparks = new THREE.Group(); g.add(sparks);
  for (let i = 0; i < 4; i++) box(sparks, core, 0.08, 0.08, 0.08, (i - 1.5) * 0.15, 0.25, 0);
  return {
    group: g,
    update(t, dt, time) {
      g.position.set(t.x, t.y, 0);
      flame.visible = t.state === 'on';
      sparks.visible = t.state === 'warn';
      parts.forEach((p, i) => { p.position.x = Math.sin(time * 20 + i) * 0.06; });
      sparks.children.forEach((s, i) => { s.position.y = 0.25 + ((time * 3 + i * 0.3) % 0.8); });
    },
  };
}

const VIEWS = { rock: rockView, logs: logsView, guillotine: dropperView, crusher: dropperView, pendulum: pendulumView, darts: dartsView, fire: fireView };

export function createTrapView(trap) {
  return VIEWS[trap.type](trap);
}
