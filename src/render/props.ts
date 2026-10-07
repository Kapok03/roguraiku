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

// ── sky ──
const cloud: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0xffffff, 0x334455);
  for (let k = 0; k < 5; k++) {
    const s = 1 + r() * 1.2;
    part(g, sph, m, [k * 0.9 - 1.8, 2.5 + r() * 0.5, r() * 0.8 - 0.4], [s * 1.3, s, s]);
  }
  return g;
};
const floatIsland: Maker = (r) => {
  const g = new THREE.Group();
  const s = 2 + r();
  part(g, cone, mat(0x8d6e63), [0, 2.2, 0], [s, s * 0.9, s], [Math.PI, 0, 0]);
  part(g, cyl, mat(0x80b918), [0, 2.7, 0], [s, 0.25, s]);
  part(g, cyl, mat(0x6f4518), [0.2, 3.2, 0], [0.18, 0.9, 0.18]);
  part(g, sph, mat(0x55a630), [0.2, 3.85, 0], [0.9, 0.8, 0.9]);
  return g;
};
const pillar: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0xf8f9fa);
  const h = 2.5 + r() * 2;
  part(g, box, m, [0, 0.15, 0], [1.3, 0.3, 1.3]);
  part(g, cyl, m, [0, h / 2 + 0.3, 0], [0.8, h, 0.8]);
  if (r() < 0.6) part(g, box, m, [0, h + 0.45, 0], [1.3, 0.3, 1.3]);
  return g;
};

// ── deep sea ──
const coral: Maker = (r) => {
  const g = new THREE.Group();
  const cols = [0xff70a6, 0xff9770, 0xffd670];
  for (let k = 0; k < 5; k++) {
    const h = 0.8 + r() * 1.8;
    const a = r() * Math.PI * 2;
    part(g, cyl, mat(cols[k % 3], 0x220011), [Math.cos(a) * 0.6, h / 2, Math.sin(a) * 0.6], [0.25, h, 0.25], [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3]);
    part(g, sph, mat(cols[k % 3]), [Math.cos(a) * (0.6 + h * 0.15), h, Math.sin(a) * (0.6 + h * 0.15)], [0.4, 0.4, 0.4]);
  }
  return g;
};
const shell: Maker = (r) => {
  const g = new THREE.Group();
  const s = 1.2 + r() * 0.8;
  part(g, sph, mat(0xffe5ec), [0, s * 0.3, 0], [s * 1.6, s * 0.6, s * 1.4]);
  for (let k = -2; k <= 2; k++) part(g, box, mat(0xffc2d1), [k * s * 0.25, s * 0.55, 0], [0.08, 0.05, s * 1.2], [0, k * 0.25, 0]);
  part(g, sph, mat(0xffffff, 0x666666), [0, s * 0.45, s * 0.6], [0.4, 0.4, 0.4]);
  return g;
};
const seaweed: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0x2d6a4f, 0x081c15);
  for (let k = 0; k < 4; k++) {
    let y = 0;
    const x = r() * 1.6 - 0.8;
    const z = r() * 1.6 - 0.8;
    for (let j = 0; j < 4; j++) {
      part(g, box, m, [x + Math.sin(j) * 0.2, y + 0.4, z], [0.3, 0.8, 0.08], [0, 0, Math.sin(j * 1.7) * 0.3]);
      y += 0.75;
    }
  }
  return g;
};

// ── clockwork ──
const gear = (g: THREE.Group, m: THREE.Material, x: number, y: number, z: number, s: number) => {
  part(g, cyl, m, [x, y, z], [s, 0.3, s], [Math.PI / 2, 0, 0]);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    part(g, box, m, [x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, z], [s * 0.18, s * 0.18, 0.3], [0, 0, a]);
  }
};
const gears: Maker = (r) => {
  const g = new THREE.Group();
  const brass = mat(0xd4a017, 0x2a1f00);
  const s = 2 + r();
  gear(g, brass, 0, s * 0.62, 0, s);
  gear(g, mat(0xb08968), s * 0.75, s * 0.4, 0.4, s * 0.6);
  return g;
};
const pipes: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0x8d99ae);
  const h = 2.5 + r() * 2;
  part(g, cyl, m, [0, h / 2, 0], [0.6, h, 0.6]);
  part(g, cyl, m, [0.6, h, 0], [0.5, 1.4, 0.5], [0, 0, Math.PI / 2]);
  part(g, cyl, mat(0xe0a458), [0, h * 0.35, 0], [0.75, 0.2, 0.75]);
  part(g, sph, mat(0xf8f9fa, 0x444444), [1.4, h + 0.4, 0], [0.8, 0.6, 0.8]); // steam puff
  return g;
};
const boltPile: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0x6c757d);
  for (let k = 0; k < 5; k++) {
    const b = new THREE.Group();
    part(b, cyl, m, [0, 0.5, 0], [0.25, 1, 0.25]);
    part(b, cyl, mat(0x495057), [0, 1.05, 0], [0.55, 0.2, 0.55]);
    b.position.set(r() * 2 - 1, 0, r() * 2 - 1);
    b.rotation.set(Math.PI / 2, r() * 3, 0);
    b.position.y = 0.3;
    g.add(b);
  }
  return g;
};

// ── swamp ──
const mushrooms: Maker = (r) => {
  const g = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const h = 0.8 + r() * 1.6;
    const p = new THREE.Group();
    part(p, cyl, mat(0xf1e9d2), [0, h / 2, 0], [0.35, h, 0.35]);
    part(p, sph, mat(k % 2 ? 0x9d4edd : 0x70e000, k % 2 ? 0x240046 : 0x1b3a00), [0, h, 0], [1.2, 0.6, 1.2]);
    p.position.set(r() * 2 - 1, 0, r() * 2 - 1);
    g.add(p);
  }
  return g;
};
const swampTree: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0x4a4e3a);
  const h = 3 + r() * 1.5;
  part(g, cyl, m, [0, h / 2, 0], [0.55, h, 0.55]);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + r();
    part(g, cyl, m, [Math.cos(a) * 0.5, 0.35, Math.sin(a) * 0.5], [0.2, 0.9, 0.2], [Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8]);
  }
  part(g, sph, mat(0x606c38), [0, h + 0.4, 0], [2.2, 1.0, 2.2]);
  for (let k = 0; k < 3; k++) part(g, box, mat(0x90a955), [r() * 1.4 - 0.7, h - 0.3, r() * 1.4 - 0.7], [0.08, 1.2, 0.08]);
  return g;
};
const bubbles: Maker = (r) => {
  const g = new THREE.Group();
  part(g, cyl, mat(0x38b000, 0x0f3d00), [0, 0.04, 0], [3, 0.08, 2.4]);
  const m = mat(0xccff33, 0x335500, { transparent: true, opacity: 0.8 });
  for (let k = 0; k < 4; k++) {
    const s = 0.3 + r() * 0.4;
    part(g, sph, m, [r() * 2 - 1, s * 0.4, r() * 1.6 - 0.8], [s, s, s]);
  }
  return g;
};

// ── chaos ──
const planet: Maker = (r) => {
  const g = new THREE.Group();
  const s = 1.6 + r() * 1.2;
  part(g, sph, mat([0x4cc9f0, 0xf72585, 0xffd60a][Math.floor(r() * 3)], 0x221144), [0, s + 1.2, 0], [s, s, s]);
  part(g, cyl, mat(0xe0aaff, 0x3c096c), [0, s + 1.2, 0], [s * 1.8, 0.04, s * 1.8], [0.4, 0, 0.2]);
  return g;
};
const voidShards: Maker = (r) => {
  const g = new THREE.Group();
  for (let k = 0; k < 5; k++) {
    const h = 0.8 + r() * 2.6;
    part(g, oct, mat(k % 2 ? 0x4cc9f0 : 0xf72585, k % 2 ? 0x1b4f72 : 0x6a0033), [r() * 2 - 1, h / 2 + r() * 0.8, r() * 2 - 1], [0.5, h, 0.5], [r(), r() * 3, r()]);
  }
  return g;
};
const portalRing: Maker = () => {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.22, 8, 24), mat(0x240046, 0x3c096c));
  ring.position.y = 1.8;
  ring.castShadow = true;
  g.add(ring);
  part(g, cyl, mat(0x7209b7, 0x7209b7, { transparent: true, opacity: 0.6 }), [0, 1.8, 0], [2.7, 0.05, 2.7], [Math.PI / 2, 0, 0]);
  return g;
};

// ── 「・極」 stages: makers that take a colour so each stage can tint them ──
const crystalCluster = (color: number, glow = color): Maker => (r) => {
  const g = new THREE.Group();
  const m = mat(color, glow, { transparent: true, opacity: 0.92 });
  for (let k = 0; k < 5; k++) {
    const h = 0.9 + r() * 2.4;
    part(g, oct, m, [r() * 2 - 1, h / 2, r() * 2 - 1], [0.45 + r() * 0.3, h, 0.45 + r() * 0.3], [(r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6]);
  }
  return g;
};
const spires = (color: number, glow = 0): Maker => (r) => {
  const g = new THREE.Group();
  const m = mat(color, glow);
  for (let k = 0; k < 3; k++) {
    const h = 2.5 + r() * 3;
    part(g, pyr, m, [k * 1.1 - 1.1, h / 2, r() - 0.5], [0.9, h, 0.9], [0, r() * 3, (r() - 0.5) * 0.2]);
  }
  return g;
};
const ruins = (color: number): Maker => (r) => {
  const g = new THREE.Group();
  const m = mat(color);
  for (let k = 0; k < 3; k++) {
    const h = 0.8 + r() * 2.6;
    part(g, cyl, m, [k * 1.3 - 1.3, h / 2, r() - 0.5], [0.7, h, 0.7]);
    if (r() < 0.5) part(g, box, m, [k * 1.3 - 1.3 + 0.6, 0.2, r() + 0.6], [1.4, 0.4, 0.6], [0, r() * 3, 0]);
  }
  return g;
};
const lanterns = (glow: number): Maker => (r) => {
  const g = new THREE.Group();
  const pole = mat(0x2b2118);
  const light = mat(glow, glow);
  for (let k = 0; k < 2; k++) {
    const x = k * 1.6 - 0.8;
    const h = 2.2 + r() * 1.2;
    part(g, cyl, pole, [x, h / 2, 0], [0.12, h, 0.12]);
    part(g, box, light, [x, h + 0.25, 0], [0.45, 0.55, 0.45]);
    part(g, pyr, pole, [x, h + 0.65, 0], [0.6, 0.35, 0.6]);
  }
  return g;
};
const moonOrb = (color: number, glow: number): Maker => (r) => {
  const g = new THREE.Group();
  part(g, sph, mat(color, glow), [0, 3.4 + r(), 0], [2, 2, 2]);
  part(g, cyl, mat(0x2b2118), [0, 1.2, 0], [0.18, 2.4, 0.18]);
  return g;
};

// ── ハロウィン ──
const jackOLantern: Maker = (r) => {
  const g = new THREE.Group();
  const body = mat(0xff7518, 0x3a1500);
  const face = mat(0xffd60a, 0xffb703);
  for (let k = 0; k < 2; k++) {
    const s = 0.9 + r() * 0.7;
    const x = k * 1.7 - 0.85;
    part(g, sph, body, [x, s * 0.42, 0], [s * 1.2, s * 0.85, s * 1.2]);
    part(g, cyl, mat(0x386641), [x, s * 0.9, 0], [0.12, 0.3, 0.12]);
    // glowing eyes and mouth facing the board
    part(g, pyr, face, [x - s * 0.2, s * 0.52, s * 0.55], [0.18, 0.2, 0.05], [0, 0, Math.PI]);
    part(g, pyr, face, [x + s * 0.2, s * 0.52, s * 0.55], [0.18, 0.2, 0.05], [0, 0, Math.PI]);
    part(g, box, face, [x, s * 0.3, s * 0.57], [s * 0.5, 0.1, 0.05]);
  }
  return g;
};
const candles: Maker = (r) => {
  const g = new THREE.Group();
  const wax = mat(0xf1e9d2);
  const flame = mat(0xffb703, 0xff7b00);
  for (let k = 0; k < 4; k++) {
    const h = 0.6 + r() * 1.2;
    const x = r() * 2 - 1;
    const z = r() * 2 - 1;
    part(g, cyl, wax, [x, h / 2, z], [0.25, h, 0.25]);
    part(g, cone, flame, [x, h + 0.15, z], [0.14, 0.3, 0.14]);
  }
  return g;
};
const witchHat: Maker = (r) => {
  const g = new THREE.Group();
  const black = mat(0x1b1029);
  part(g, cyl, black, [0, 0.06, 0], [2.6, 0.12, 2.6]);
  part(g, cone, black, [0, 1.3, 0], [1.4, 2.5, 1.4], [0.15, 0, (r() - 0.5) * 0.3]);
  part(g, cyl, mat(0x9d4edd, 0x3c096c), [0, 0.35, 0], [1.45, 0.3, 1.45]);
  return g;
};
const cauldron: Maker = () => {
  const g = new THREE.Group();
  part(g, sph, mat(0x22223b), [0, 0.8, 0], [2, 1.6, 2]);
  part(g, cyl, mat(0x70e000, 0x38b000), [0, 1.45, 0], [1.5, 0.12, 1.5]);
  part(g, sph, mat(0x9ef01a, 0x38b000), [0.3, 1.6, 0.1], [0.4, 0.4, 0.4]);
  part(g, sph, mat(0x9ef01a, 0x38b000), [-0.35, 1.55, -0.2], [0.3, 0.3, 0.3]);
  return g;
};
const ghostDeco: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0xf8f9fa, 0x444444, { transparent: true, opacity: 0.85 });
  const y = 1.6 + r();
  part(g, sph, m, [0, y, 0], [1.2, 1.2, 1.2]);
  part(g, cone, m, [0, y - 0.8, 0], [1.2, 1.4, 1.2], [Math.PI, 0, 0]);
  part(g, sph, mat(0x111111), [-0.22, y + 0.1, 0.5], [0.18, 0.25, 0.1]);
  part(g, sph, mat(0x111111), [0.22, y + 0.1, 0.5], [0.18, 0.25, 0.1]);
  return g;
};

/** ハロウィン: the props every stage gets while the season is on */
const HALLOWEEN_SET: Maker[] = [jackOLantern, tombstones, witchHat, candles, pumpkins, deadTree, cauldron, ghostDeco];

const SETS: Maker[][] = [
  [deck, coins], // grassland also gets the big dice from the world
  [cactus, pyramid, sandRocks, cactus],
  [snowPine, iceCrystals, snowmanDeco, snowPine],
  [volcano, lavaRocks, emberCrystals, lavaRocks],
  [tombstones, deadTree, pumpkins, tombstones],
  [darkCrystals, obelisk, skullPile, darkCrystals],
  [cloud, floatIsland, pillar, cloud],
  [coral, shell, seaweed, coral],
  [gears, pipes, boltPile, gears],
  [mushrooms, swampTree, bubbles, mushrooms],
  [planet, voidShards, portalRing, voidShards],
  // ── 危険度11〜20（・極）: new looks ──
  [ruins(0xd4a373), crystalCluster(0xffd166, 0x7f5539), pyramid, lanterns(0xffb703)], // 砂漠・極: night desert
  [crystalCluster(0x7bdff2, 0x3a0ca3), snowPine, spires(0xcaf0f8, 0x4361ee), crystalCluster(0xb388ff, 0x5a189a)], // 氷雪・極: aurora
  [spires(0x1b1b1b, 0x6a040f), lavaRocks, crystalCluster(0xff0054, 0x9d0208), volcano], // 火山・極: obsidian
  [tombstones, moonOrb(0xd00000, 0x6a040f), deadTree, lanterns(0xff0033)], // 墓地・極: blood moon
  [spires(0x3c096c, 0x240046), crystalCluster(0xff006e, 0x7209b7), skullPile, obelisk], // 魔界・極: abyss
  [cloud, moonOrb(0xffafcc, 0xff7b00), pillar, lanterns(0xffd166)], // 天空・極: sunset sky
  [crystalCluster(0x00f5d4, 0x006d77), coral, spires(0x023047, 0x00b4d8), bubbles], // 深海・極: trench
  [gears, crystalCluster(0x39ff14, 0x007f5f), pipes, lanterns(0x00e5ff)], // 機械・極: neon factory
  [mushrooms, crystalCluster(0xb5179e, 0x560bad), swampTree, bubbles], // 毒沼・極: toxic
  [crystalCluster(0xffd700, 0x7f5539), spires(0x0b0b0b, 0xb08900), planet, voidShards], // 混沌・極: cosmic gold
];

/** positions along both sides of the board, on the tabletop */
const SPOTS: [number, number][] = [
  [-13, -6], [13.5, -12], [-14, -24], [12.5, -30], [-13, -40], [14, -46],
  [-17, 0], [17, -3], [-18, -17], [18, -22], [-17.5, -33], [17.5, -38], [-16, -52], [16, -55],
];

export function buildStageProps(theme: number, tableY: number, dice: (i: number, r: () => number) => THREE.Object3D, halloween = false): THREE.Group {
  let seed = 42 + theme * 101;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const set = halloween ? HALLOWEEN_SET : SETS[Math.min(theme, SETS.length - 1)];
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
