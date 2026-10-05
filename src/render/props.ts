import * as THREE from 'three';

/** Tabletop decorations next to the board; each stage has its own set. */
type Maker = (r: () => number) => THREE.Object3D;

const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const cone = new THREE.ConeGeometry(0.5, 1, 8);
const pyr = new THREE.ConeGeometry(0.5, 1, 4);
const sph = new THREE.SphereGeometry(0.5, 14, 10);
const oct = new THREE.OctahedronGeometry(0.5, 0);
const ico = new THREE.DodecahedronGeometry(0.5, 0);

function mat(color: number, emissive = 0, extra: THREE.MeshLambertMaterialParameters = {}) {
  return new THREE.MeshLambertMaterial({ color, emissive, flatShading: true, ...extra });
}

function part(g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], s: [number, number, number], rot: [number, number, number] = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(...p);
  mesh.scale.set(...s);
  mesh.rotation.set(...rot);
  mesh.castShadow = true;
  g.add(mesh);
  return mesh;
}

const deck: Maker = (r) => {
  const g = new THREE.Group();
  const face = mat([0x264653, 0x9d0208, 0x5a189a][Math.floor(r() * 3)]);
  const edge = mat(0xf1e9d2);
  const n = 6 + Math.floor(r() * 8);
  for (let k = 0; k < n; k++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 3.8), [edge, edge, face, edge, edge, edge]);
    c.position.y = k * 0.08;
    c.rotation.y = (r() - 0.5) * 0.15;
    c.castShadow = true;
    g.add(c);
  }
  return g;
};

const coins: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0xffc300, 0x3a2a00);
  for (let k = 0; k < 7; k++) {
    const spill = k > 4;
    part(g, cyl, m, [spill ? r() * 1.5 : 0, 0.07 + (spill ? 0 : k * 0.14), spill ? r() * 1.5 : 0], [1.1, 0.14, 1.1]);
  }
  return g;
};

// ── desert ──
const cactus: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0x2d6a4f);
  const h = 2.2 + r() * 1.5;
  part(g, cyl, m, [0, h / 2, 0], [0.7, h, 0.7]);
  for (const side of [-1, 1]) {
    if (r() < 0.3) continue;
    const y = h * (0.4 + r() * 0.3);
    part(g, cyl, m, [side * 0.55, y, 0], [0.45, 0.25, 0.45], [0, 0, Math.PI / 2]);
    part(g, cyl, m, [side * 0.75, y + 0.45, 0], [0.42, 0.9, 0.42]);
  }
  return g;
};
const pyramid: Maker = (r) => {
  const g = new THREE.Group();
  const s = 3 + r() * 2;
  part(g, pyr, mat(0xe0b872), [0, s * 0.35, 0], [s, s * 0.7, s], [0, Math.PI / 4, 0]);
  return g;
};
const sandRocks: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0xc68b59);
  for (let k = 0; k < 3; k++) part(g, ico, m, [r() * 2 - 1, 0.3, r() * 2 - 1], [0.6 + r(), 0.5 + r() * 0.5, 0.6 + r()], [r(), r(), r()]);
  part(g, sph, mat(0xf1faee), [0.2, 0.25, 0.1], [0.55, 0.5, 0.6]); // a bleached skull-ish stone
  return g;
};

// ── snow ──
const snowPine: Maker = (r) => {
  const g = new THREE.Group();
  part(g, cyl, mat(0x5e3b26), [0, 0.5, 0], [0.35, 1, 0.35]);
  const h = 2.4 + r() * 1.6;
  for (let k = 0; k < 3; k++) {
    const s = (1.9 - k * 0.45) * (h / 3.4);
    part(g, cone, mat(0x2d6a4f), [0, 1.1 + k * h * 0.27, 0], [s, h * 0.42, s]);
    part(g, cone, mat(0xf8f9fa), [0, 1.25 + k * h * 0.27 + h * 0.08, 0], [s * 0.75, h * 0.25, s * 0.75]);
  }
  return g;
};
const iceCrystals: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0xa9def9, 0x1d6fa3, { transparent: true, opacity: 0.85 });
  for (let k = 0; k < 4; k++) {
    const h = 1 + r() * 2;
    part(g, oct, m, [r() * 1.6 - 0.8, h / 2, r() * 1.6 - 0.8], [0.6, h, 0.6], [r() * 0.4, r() * 3, r() * 0.4]);
  }
  return g;
};
const snowmanDeco: Maker = () => {
  const g = new THREE.Group();
  const w = mat(0xf8f9fa);
  part(g, sph, w, [0, 0.6, 0], [1.3, 1.2, 1.3]);
  part(g, sph, w, [0, 1.5, 0], [0.85, 0.8, 0.85]);
  part(g, cone, mat(0xff7b00), [0, 1.5, 0.5], [0.12, 0.4, 0.12], [Math.PI / 2, 0, 0]);
  part(g, cyl, mat(0x222222), [0, 2.0, 0], [0.6, 0.35, 0.6]);
  return g;
};

// ── volcano ──
const volcano: Maker = (r) => {
  const g = new THREE.Group();
  const s = 3.5 + r() * 1.5;
  part(g, cone, mat(0x3d2b24), [0, s * 0.4, 0], [s, s * 0.8, s]);
  part(g, cyl, mat(0xff4800, 0xff4800), [0, s * 0.78, 0], [s * 0.28, 0.1, s * 0.28]);
  return g;
};
const lavaRocks: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0x2b2522);
  const glow = mat(0xff7b00, 0xff4800);
  for (let k = 0; k < 4; k++) {
    const s = 0.6 + r() * 1.1;
    part(g, ico, k === 0 ? glow : m, [r() * 2.4 - 1.2, s * 0.35, r() * 2.4 - 1.2], [s, s * 0.8, s], [r(), r(), r()]);
  }
  return g;
};
const emberCrystals: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0xffba08, 0xe85d04);
  for (let k = 0; k < 3; k++) {
    const h = 1 + r() * 1.6;
    part(g, oct, m, [r() * 1.4 - 0.7, h / 2, r() * 1.4 - 0.7], [0.5, h, 0.5], [r() * 0.5, r() * 3, 0]);
  }
  return g;
};

// ── graveyard ──
const tombstones: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0x8d8a96);
  for (let k = 0; k < 2 + Math.floor(r() * 2); k++) {
    const t = new THREE.Group();
    part(t, box, m, [0, 0.7, 0], [1.1, 1.4, 0.3]);
    part(t, cyl, m, [0, 1.4, 0], [1.1, 0.3, 1.1], [Math.PI / 2, 0, 0]);
    part(t, box, mat(0x5c5866), [0, 0.9, 0.16], [0.5, 0.08, 0.02]);
    t.position.set(k * 1.6 - 1, 0, r() * 1.2 - 0.6);
    t.rotation.set(0, (r() - 0.5) * 0.4, (r() - 0.5) * 0.25);
    g.add(t);
  }
  return g;
};
const deadTree: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0x3c3236);
  const h = 3 + r() * 1.5;
  part(g, cyl, m, [0, h / 2, 0], [0.4, h, 0.4]);
  for (let k = 0; k < 4; k++) {
    const y = h * (0.5 + k * 0.12);
    const a = r() * Math.PI * 2;
    part(g, cyl, m, [Math.cos(a) * 0.5, y, Math.sin(a) * 0.5], [0.15, 1.3, 0.15], [Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9]);
  }
  return g;
};
const pumpkins: Maker = (r) => {
  const g = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const s = 0.7 + r() * 0.6;
    const p = new THREE.Group();
    part(p, sph, mat(0xf77f00), [0, s * 0.4, 0], [s * 1.2, s * 0.85, s * 1.2]);
    part(p, cyl, mat(0x386641), [0, s * 0.85, 0], [0.12, 0.3, 0.12]);
    part(p, box, mat(0xffd166, 0xffb703), [0, s * 0.45, s * 0.58], [s * 0.5, s * 0.12, 0.02]);
    p.position.set(r() * 2 - 1, 0, r() * 2 - 1);
    g.add(p);
  }
  return g;
};

// ── demon realm ──
const darkCrystals: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0x9d4edd, 0x5a189a);
  for (let k = 0; k < 4; k++) {
    const h = 1.2 + r() * 2.4;
    part(g, oct, m, [r() * 1.6 - 0.8, h / 2, r() * 1.6 - 0.8], [0.6, h, 0.6], [r() * 0.4, r() * 3, r() * 0.4]);
  }
  return g;
};
const obelisk: Maker = (r) => {
  const g = new THREE.Group();
  const h = 3.5 + r() * 2;
  part(g, box, mat(0x10002b), [0, h / 2, 0], [0.9, h, 0.9]);
  part(g, pyr, mat(0x10002b), [0, h + 0.4, 0], [1.25, 0.8, 1.25], [0, Math.PI / 4, 0]);
  part(g, box, mat(0xff006e, 0xff006e), [0, h * 0.6, 0.46], [0.2, 0.6, 0.02]);
  return g;
};
const skullPile: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0xe5e5e5);
  const eye = mat(0x111111);
  for (let k = 0; k < 4; k++) {
    const s = new THREE.Group();
    part(s, sph, m, [0, 0.35, 0], [0.7, 0.65, 0.75]);
    part(s, sph, eye, [-0.14, 0.38, 0.3], [0.16, 0.16, 0.08]);
    part(s, sph, eye, [0.14, 0.38, 0.3], [0.16, 0.16, 0.08]);
    s.position.set(r() * 1.4 - 0.7, k > 2 ? 0.5 : 0, r() * 1.4 - 0.7);
    s.rotation.y = r() * 1.2 - 0.6;
    g.add(s);
  }
  return g;
};

const SETS: Maker[][] = [
  [deck, coins], // grassland also gets the big dice from the world
  [cactus, pyramid, sandRocks, cactus],
  [snowPine, iceCrystals, snowmanDeco, snowPine],
  [volcano, lavaRocks, emberCrystals, lavaRocks],
  [tombstones, deadTree, pumpkins, tombstones],
  [darkCrystals, obelisk, skullPile, darkCrystals],
];

/** positions along both sides of the board, on the tabletop */
const SPOTS: [number, number][] = [
  [-13, -6], [13.5, -12], [-14, -24], [12.5, -30], [-13, -40], [14, -46],
  [-17, 0], [17, -3], [-18, -17], [18, -22], [-17.5, -33], [17.5, -38], [-16, -52], [16, -55],
];

export function buildStageProps(theme: number, tableY: number, dice: (i: number, r: () => number) => THREE.Object3D): THREE.Group {
  let seed = 42 + theme * 101;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const set = SETS[Math.min(theme, SETS.length - 1)];
  const group = new THREE.Group();
  SPOTS.forEach(([x, z], i) => {
    // a few board-game pieces (dice / coins) everywhere so it still feels like a tabletop
    const o = i % 5 === 2 ? dice(i, r) : i % 7 === 4 ? coins(r) : set[i % set.length](r);
    o.position.x += x;
    o.position.z += z;
    o.position.y += tableY;
    o.rotation.y += r() * Math.PI * 2;
    group.add(o);
  });
  return group;
}
