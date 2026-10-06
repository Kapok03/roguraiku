import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { EnemyKind } from '../core/enemies';

export interface EnemyModel {
  root: THREE.Group;
  body: THREE.Group;
  mats: THREE.MeshLambertMaterial[];
  baseColors: THREE.Color[];
  wings: THREE.Object3D[];
  legs: THREE.Object3D[];
  height: number;
}

const geo = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.IcosahedronGeometry(0.5, 1),
  sphereSmooth: new THREE.SphereGeometry(0.5, 16, 12),
  cone: new THREE.ConeGeometry(0.5, 1, 6),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  torus: new THREE.TorusGeometry(0.5, 0.06, 6, 16, Math.PI),
  wing: (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(1, 0.35);
    s.lineTo(0.85, -0.1);
    s.lineTo(0.6, 0.05);
    s.lineTo(0.45, -0.25);
    s.lineTo(0.25, -0.05);
    s.lineTo(0, -0.2);
    return new THREE.ShapeGeometry(s);
  })(),
};

type PartRole = 'static' | 'leg' | 'free' | 'glow' | 'trans';

const glowCache = new Map<number, THREE.MeshBasicMaterial>();
function glowMat(color: number) {
  let m = glowCache.get(color);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color });
    glowCache.set(color, m);
  }
  return m;
}
const placeholder = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

function colored(g: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const src = g.index ? g.toNonIndexed() : g.clone();
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', src.getAttribute('position'));
  out.setAttribute('normal', src.getAttribute('normal'));
  const n = src.getAttribute('position').count;
  const c = new THREE.Color(color);
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  out.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return out;
}

class Builder {
  root = new THREE.Group();
  body = new THREE.Group();

  constructor() {
    this.root.add(this.body);
  }

  add(
    g: THREE.BufferGeometry,
    color: number,
    pos: [number, number, number],
    scale: [number, number, number],
    rot: [number, number, number] = [0, 0, 0],
    parent: THREE.Object3D = this.body,
    opts: { emissive?: number; transparent?: boolean; opacity?: number; side?: THREE.Side; leg?: boolean } = {},
  ) {
    let role: PartRole = parent === this.body ? 'static' : 'free';
    if (opts.leg) role = 'leg';
    if (opts.emissive) role = 'glow';
    if (opts.transparent) role = 'trans';
    const m = new THREE.Mesh(role === 'glow' ? g : colored(g, color), role === 'glow' ? glowMat(color) : placeholder);
    m.position.set(...pos);
    m.scale.set(...scale);
    m.rotation.set(...rot);
    m.castShadow = role !== 'glow';
    m.userData.role = role;
    m.userData.opacity = opts.opacity ?? 1;
    m.userData.side = opts.side ?? THREE.FrontSide;
    parent.add(m);
    return m;
  }

  eyes(y: number, z: number, spread: number, size: number, color = 0xffe066, parent: THREE.Object3D = this.body) {
    this.add(geo.box, color, [-spread, y, z], [size, size * 0.8, size * 0.4], [0, 0, 0], parent, { emissive: color });
    this.add(geo.box, color, [spread, y, z], [size, size * 0.8, size * 0.4], [0, 0, 0], parent, { emissive: color });
  }

  /** merge all static parts into one geometry → template */
  done(height: number, baseR = 0.5): THREE.Group {
    // board-game miniature stand
    if (baseR > 0) {
      this.add(geo.cyl, 0x22223b, [0, 0.05, 0], [baseR * 2, 0.1, baseR * 2]);
      this.add(geo.cyl, 0xc9a227, [0, 0.11, 0], [baseR * 2 - 0.08, 0.02, baseR * 2 - 0.08]);
    }
    const statics = this.body.children.filter((c) => (c as THREE.Mesh).isMesh && c.userData.role === 'static') as THREE.Mesh[];
    const geos: THREE.BufferGeometry[] = [];
    for (const m of statics) {
      m.updateMatrix();
      geos.push(m.geometry.clone().applyMatrix4(m.matrix));
      this.body.remove(m);
    }
    if (geos.length) {
      const merged = new THREE.Mesh(mergeGeometries(geos, false)!, placeholder);
      merged.castShadow = true;
      merged.userData.role = 'static';
      this.body.add(merged);
    }
    this.root.userData.height = height;
    return this.root;
  }
}

const templates = new Map<EnemyKind, THREE.Group>();

export function buildEnemy(kind: EnemyKind, color: number): EnemyModel {
  let tpl = templates.get(kind);
  if (!tpl) {
    tpl = buildTemplate(kind, color);
    templates.set(kind, tpl);
  }
  const root = tpl.clone(true);
  const body = root.children[0] as THREE.Group;
  const opaque = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const mats: THREE.MeshLambertMaterial[] = [opaque];
  const sideMats = new Map<string, THREE.MeshLambertMaterial>();
  const wings: THREE.Object3D[] = [];
  const legs: THREE.Object3D[] = [];
  root.traverse((o) => {
    if (o.userData.wing) wings.push(o);
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const role = o.userData.role as PartRole;
    if (role === 'glow') return;
    if (role === 'leg') legs.push(m);
    const op = (o.userData.opacity as number | undefined) ?? 1;
    const side = (o.userData.side as THREE.Side | undefined) ?? THREE.FrontSide;
    if (op < 1 || side !== THREE.FrontSide) {
      const key = `${op}|${side}`;
      let mm = sideMats.get(key);
      if (!mm) {
        mm = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: op < 1, opacity: op, side });
        sideMats.set(key, mm);
        mats.push(mm);
      }
      m.material = mm;
    } else m.material = opaque;
  });
  return { root, body, mats, baseColors: mats.map(() => new THREE.Color(0)), wings, legs, height: tpl.userData.height };
}

function goblin(b: Builder, skin: number, cloth: number, scale = 1) {
  const s = scale;
  b.add(geo.box, cloth, [0, 0.55 * s, 0], [0.7 * s, 0.7 * s, 0.5 * s]);
  b.add(geo.box, skin, [0, 1.12 * s, 0.02], [0.62 * s, 0.52 * s, 0.52 * s]);
  b.add(geo.cone, skin, [-0.42 * s, 1.2 * s, 0], [0.18 * s, 0.4 * s, 0.12 * s], [0, 0, Math.PI / 2.4]);
  b.add(geo.cone, skin, [0.42 * s, 1.2 * s, 0], [0.18 * s, 0.4 * s, 0.12 * s], [0, 0, -Math.PI / 2.4]);
  b.eyes(1.16 * s, 0.28 * s, 0.13 * s, 0.11 * s, 0xffd60a);
  b.add(geo.box, 0x3d2b1f, [-0.18 * s, 0.12 * s, 0], [0.2 * s, 0.3 * s, 0.24 * s], [0, 0, 0], b.body, { leg: true });
  b.add(geo.box, 0x3d2b1f, [0.18 * s, 0.12 * s, 0], [0.2 * s, 0.3 * s, 0.24 * s], [0, 0, 0], b.body, { leg: true });
}

function buildTemplate(kind: EnemyKind, color: number): THREE.Group {
  const b = new Builder();
  switch (kind) {
    case 'grunt': {
      goblin(b, color, 0x7f5539);
      b.add(geo.box, 0x6f4518, [0.45, 0.75, 0.15], [0.1, 0.75, 0.1], [0.5, 0, 0.2]);
      return b.done(1.5);
    }
    case 'archer': {
      goblin(b, 0x6bbf59, 0xc9a227);
      b.add(geo.cone, 0xb08918, [0, 1.48, 0], [0.62, 0.45, 0.62]);
      b.add(geo.torus, 0x8b5a2b, [0.42, 0.75, 0.15], [0.7, 0.7, 0.7], [0, Math.PI / 2, Math.PI / 2]);
      return b.done(1.7);
    }
    case 'runner': {
      b.add(geo.box, color, [0, 0.55, -0.1], [0.55, 0.45, 1.1]);
      b.add(geo.box, color, [0, 0.75, 0.55], [0.45, 0.42, 0.45]);
      b.add(geo.box, 0x6c757d, [0, 0.65, 0.85], [0.25, 0.2, 0.3]);
      b.add(geo.cone, color, [-0.14, 1.03, 0.5], [0.12, 0.25, 0.12]);
      b.add(geo.cone, color, [0.14, 1.03, 0.5], [0.12, 0.25, 0.12]);
      b.eyes(0.82, 0.78, 0.11, 0.08, 0xff4d6d);
      b.add(geo.box, color, [0, 0.7, -0.75], [0.12, 0.12, 0.45], [0.6, 0, 0]);
      for (const [x, z] of [[-0.2, 0.3], [0.2, 0.3], [-0.2, -0.45], [0.2, -0.45]] as const) {
        b.add(geo.box, 0x5c636a, [x, 0.17, z], [0.14, 0.36, 0.14], [0, 0, 0], b.body, { leg: true });
      }
      return b.done(1.2, 0.6);
    }
    case 'tank': {
      b.add(geo.box, 0x495057, [0, 0.85, 0], [1.3, 1.1, 0.9]);
      b.add(geo.box, color, [0, 1.65, 0.05], [0.8, 0.6, 0.7]);
      b.add(geo.box, 0x6c757d, [0, 1.92, 0.05], [0.9, 0.25, 0.8]);
      b.add(geo.cone, 0xe9ecef, [-0.45, 2.12, 0], [0.15, 0.45, 0.15], [0, 0, 0.6]);
      b.add(geo.cone, 0xe9ecef, [0.45, 2.12, 0], [0.15, 0.45, 0.15], [0, 0, -0.6]);
      b.add(geo.box, 0x868e96, [-0.8, 1.35, 0], [0.45, 0.35, 0.7]);
      b.add(geo.box, 0x868e96, [0.8, 1.35, 0], [0.45, 0.35, 0.7]);
      b.add(geo.box, 0x8d6e63, [0, 0.95, 0.55], [1.1, 1.2, 0.12]);
      b.add(geo.box, 0xadb5bd, [0, 0.95, 0.62], [0.35, 0.35, 0.06]);
      b.eyes(1.7, 0.4, 0.17, 0.12, 0xff6b35);
      b.add(geo.box, 0x343a40, [-0.3, 0.2, 0], [0.38, 0.4, 0.45], [0, 0, 0], b.body, { leg: true });
      b.add(geo.box, 0x343a40, [0.3, 0.2, 0], [0.38, 0.4, 0.45], [0, 0, 0], b.body, { leg: true });
      return b.done(2.4, 0.85);
    }
    case 'bat': {
      b.add(geo.sphere, color, [0, 0, 0], [0.55, 0.5, 0.55]);
      b.add(geo.cone, color, [-0.15, 0.32, 0], [0.12, 0.25, 0.12]);
      b.add(geo.cone, color, [0.15, 0.32, 0], [0.12, 0.25, 0.12]);
      b.eyes(0.05, 0.25, 0.1, 0.08, 0xff4d6d);
      const wl = new THREE.Group();
      const wr = new THREE.Group();
      wl.position.set(-0.2, 0.05, 0);
      wr.position.set(0.2, 0.05, 0);
      b.body.add(wl, wr);
      b.add(geo.wing, 0x5a189a, [0, 0, 0], [-0.9, 0.9, 1], [Math.PI / 2, 0, 0], wl, { side: THREE.DoubleSide });
      b.add(geo.wing, 0x5a189a, [0, 0, 0], [0.9, 0.9, 1], [Math.PI / 2, 0, 0], wr, { side: THREE.DoubleSide });
      wl.userData.wing = wr.userData.wing = true;
      return b.done(0.8, 0);
    }
    case 'shaman': {
      b.add(geo.cone, color, [0, 0.7, 0], [0.9, 1.4, 0.9]);
      b.add(geo.box, 0x6bbf59, [0, 1.55, 0], [0.5, 0.45, 0.45]);
      b.add(geo.cone, 0x1b4332, [0, 1.95, 0], [0.55, 0.5, 0.55]);
      b.eyes(1.58, 0.23, 0.11, 0.09, 0x80ffdb);
      b.add(geo.cyl, 0x6f4518, [0.5, 1.0, 0.1], [0.07, 1.9, 0.07]);
      b.add(geo.sphere, 0x80ffdb, [0.5, 2.0, 0.1], [0.3, 0.3, 0.3], [0, 0, 0], b.body, { emissive: 0x2ec4b6 });
      return b.done(2.2, 0.55);
    }
    case 'slime':
    case 'slimelet': {
      const s = kind === 'slime' ? 1.3 : 0.75;
      b.add(geo.sphereSmooth, color, [0, 0.4 * s, 0], [1.1 * s, 0.85 * s, 1.1 * s], [0, 0, 0], b.body, { transparent: true, opacity: 0.85 });
      b.add(geo.sphereSmooth, 0xffffff, [0, 0.5 * s, 0], [0.5 * s, 0.35 * s, 0.5 * s], [0, 0, 0], b.body, { transparent: true, opacity: 0.25 });
      b.eyes(0.5 * s, 0.45 * s, 0.17 * s, 0.13 * s, 0x03045e);
      return b.done(0.9 * s, 0.6 * s);
    }
    case 'scorpion': {
      b.add(geo.box, color, [0, 0.35, 0], [0.8, 0.35, 1.0]);
      b.add(geo.box, 0xb08968, [0, 0.4, 0.55], [0.55, 0.3, 0.35]);
      b.eyes(0.5, 0.73, 0.12, 0.08, 0x111111);
      for (const sx of [-1, 1]) {
        b.add(geo.box, color, [sx * 0.55, 0.35, 0.75], [0.18, 0.15, 0.45], [0, sx * 0.4, 0]);
        b.add(geo.box, 0x7f5539, [sx * 0.7, 0.35, 1.0], [0.28, 0.15, 0.2]);
        for (const z of [-0.3, 0, 0.3]) b.add(geo.box, 0x7f5539, [sx * 0.5, 0.18, z], [0.35, 0.08, 0.08], [0, 0, sx * 0.4], b.body, { leg: true });
      }
      b.add(geo.box, color, [0, 0.65, -0.55], [0.18, 0.18, 0.5], [0.9, 0, 0]);
      b.add(geo.box, color, [0, 1.0, -0.45], [0.16, 0.16, 0.4], [-0.3, 0, 0]);
      b.add(geo.cone, 0x6f1d1b, [0, 1.15, -0.2], [0.12, 0.3, 0.12], [1.6, 0, 0]);
      return b.done(1.0, 0.55);
    }
    case 'mummy': {
      b.add(geo.box, color, [0, 0.6, 0], [0.62, 0.9, 0.42]);
      b.add(geo.box, color, [0, 1.3, 0.02], [0.5, 0.5, 0.48]);
      for (const y of [0.35, 0.65, 0.95, 1.2, 1.45]) b.add(geo.box, 0xcbb994, [0, y, 0.22], [0.64, 0.05, 0.04], [0, 0, (y * 7) % 0.3 - 0.15]);
      b.eyes(1.33, 0.26, 0.12, 0.1, 0x80ffdb);
      b.add(geo.box, color, [-0.42, 0.95, 0.3], [0.16, 0.16, 0.6]);
      b.add(geo.box, color, [0.42, 0.95, 0.3], [0.16, 0.16, 0.6]);
      b.add(geo.box, 0xcbb994, [-0.16, 0.12, 0], [0.2, 0.3, 0.24], [0, 0, 0], b.body, { leg: true });
      b.add(geo.box, 0xcbb994, [0.16, 0.12, 0], [0.2, 0.3, 0.24], [0, 0, 0], b.body, { leg: true });
      return b.done(1.7);
    }
    case 'snowman': {
      b.add(geo.sphereSmooth, color, [0, 0.45, 0], [0.95, 0.85, 0.95]);
      b.add(geo.sphereSmooth, color, [0, 1.1, 0], [0.65, 0.6, 0.65]);
      b.add(geo.cone, 0xff7b00, [0, 1.12, 0.38], [0.1, 0.32, 0.1], [Math.PI / 2, 0, 0]);
      b.eyes(1.22, 0.29, 0.12, 0.08, 0x111111);
      b.add(geo.cyl, 0x222222, [0, 1.45, 0], [0.42, 0.08, 0.42]);
      b.add(geo.cyl, 0x222222, [0, 1.6, 0], [0.3, 0.3, 0.3]);
      b.add(geo.box, 0xd62828, [0, 0.8, 0], [0.7, 0.12, 0.7]);
      b.add(geo.box, 0x7f5539, [-0.55, 0.65, 0], [0.06, 0.06, 0.6], [0, 0, 0.9]);
      b.add(geo.box, 0x7f5539, [0.55, 0.65, 0], [0.06, 0.06, 0.6], [0, 0, -0.9]);
      return b.done(1.6, 0.5);
    }
    case 'snowball': {
      b.add(geo.sphereSmooth, color, [0, 0.35, 0], [0.7, 0.7, 0.7]);
      b.eyes(0.42, 0.33, 0.1, 0.07, 0x111111);
      return b.done(0.7, 0.35);
    }
    case 'yeti':
    case 'boss_yetiking': {
      const king = kind === 'boss_yetiking';
      if (king) {
        b.body.scale.setScalar(2);
        b.add(geo.box, 0xffd60a, [0, 2.45, 0.05], [0.7, 0.18, 0.6], [0, 0, 0], b.body, { emissive: 0x7a5c00 });
        for (const x of [-0.25, 0, 0.25]) b.add(geo.cone, 0xffd60a, [x, 2.65, 0.05], [0.1, 0.25, 0.1], [0, 0, 0], b.body, { emissive: 0x7a5c00 });
      }
      b.add(geo.box, color, [0, 1.0, 0], [1.3, 1.3, 0.9]);
      b.add(geo.box, 0xe0fbfc, [0, 1.95, 0.05], [0.8, 0.65, 0.7]);
      b.add(geo.box, 0x5e6472, [0, 1.85, 0.4], [0.5, 0.35, 0.05]);
      b.eyes(2.0, 0.42, 0.16, 0.1, 0x023e8a);
      b.add(geo.cone, 0xf8f9fa, [-0.3, 2.35, 0], [0.12, 0.35, 0.12], [0, 0, 0.5]);
      b.add(geo.cone, 0xf8f9fa, [0.3, 2.35, 0], [0.12, 0.35, 0.12], [0, 0, -0.5]);
      b.add(geo.box, color, [-0.85, 0.9, 0.1], [0.4, 1.3, 0.4]);
      b.add(geo.box, color, [0.85, 0.9, 0.1], [0.4, 1.3, 0.4]);
      b.add(geo.box, 0xa9d6e5, [-0.3, 0.2, 0], [0.42, 0.4, 0.5], [0, 0, 0], b.body, { leg: true });
      b.add(geo.box, 0xa9d6e5, [0.3, 0.2, 0], [0.42, 0.4, 0.5], [0, 0, 0], b.body, { leg: true });
      return king ? b.done(4.8, 1.8) : b.done(2.4, 0.85);
    }
    case 'imp': {
      b.add(geo.sphere, 0xffb703, [0, 0, 0], [0.55, 0.6, 0.55], [0, 0, 0], b.body, { emissive: 0xffb703 });
      b.add(geo.cone, 0xff4800, [0, 0.45, -0.05], [0.4, 0.7, 0.4], [-0.3, 0, 0], b.body, { emissive: 0xff4800 });
      b.add(geo.cone, 0xff7b00, [-0.18, 0.25, 0], [0.15, 0.35, 0.15], [0, 0, 0.6], b.body, { emissive: 0xff7b00 });
      b.add(geo.cone, 0xff7b00, [0.18, 0.25, 0], [0.15, 0.35, 0.15], [0, 0, -0.6], b.body, { emissive: 0xff7b00 });
      b.eyes(0.05, 0.27, 0.1, 0.08, 0x370617);
      return b.done(0.9, 0);
    }
    case 'magma':
    case 'boss_titan': {
      const titan = kind === 'boss_titan';
      if (titan) {
        b.body.scale.setScalar(2);
        for (const x of [-0.5, 0.5]) b.add(geo.cone, 0xff7b00, [x, 2.4, 0], [0.18, 0.5, 0.18], [0, 0, -x], b.body, { emissive: 0xff4800 });
      }
      b.add(geo.sphere, 0x3d0c02, [0, 1.0, 0], [1.4, 1.4, 1.1]);
      b.add(geo.sphere, 0x3d0c02, [0, 1.95, 0.05], [0.8, 0.7, 0.7]);
      for (const [x, y, z] of [[-0.4, 1.1, 0.5], [0.35, 0.8, 0.52], [0.1, 1.45, 0.45], [-0.2, 0.6, 0.45]] as const)
        b.add(geo.box, 0xff7b00, [x, y, z], [0.3, 0.08, 0.05], [0, 0, x * 2], b.body, { emissive: 0xff7b00 });
      b.eyes(2.0, 0.37, 0.17, 0.12, 0xffba08);
      b.add(geo.sphere, 0x3d0c02, [-0.95, 1.0, 0.1], [0.55, 0.8, 0.55]);
      b.add(geo.sphere, 0x3d0c02, [0.95, 1.0, 0.1], [0.55, 0.8, 0.55]);
      b.add(geo.box, 0x2b0a02, [-0.35, 0.22, 0], [0.45, 0.45, 0.5], [0, 0, 0], b.body, { leg: true });
      b.add(geo.box, 0x2b0a02, [0.35, 0.22, 0], [0.45, 0.45, 0.5], [0, 0, 0], b.body, { leg: true });
      return titan ? b.done(5.0, 1.9) : b.done(2.5, 0.9);
    }
    case 'ghost': {
      b.add(geo.sphereSmooth, color, [0, 0.55, 0], [0.75, 0.8, 0.7], [0, 0, 0], b.body, { transparent: true, opacity: 0.7 });
      b.add(geo.cone, color, [0, -0.05, 0], [0.75, 0.8, 0.7], [Math.PI, 0, 0], b.body, { transparent: true, opacity: 0.6 });
      b.eyes(0.62, 0.33, 0.13, 0.12, 0x10002b);
      b.add(geo.box, 0x10002b, [0, 0.42, 0.34], [0.16, 0.12, 0.04]);
      return b.done(1.5, 0);
    }
    case 'skeleton': {
      b.add(geo.box, color, [0, 0.65, 0], [0.18, 0.8, 0.18]);
      for (const y of [0.55, 0.72, 0.89]) b.add(geo.box, color, [0, y, 0], [0.55, 0.07, 0.32]);
      b.add(geo.box, color, [0, 1.3, 0.02], [0.48, 0.46, 0.46]);
      b.add(geo.box, 0x222222, [-0.12, 1.32, 0.24], [0.13, 0.13, 0.02]);
      b.add(geo.box, 0x222222, [0.12, 1.32, 0.24], [0.13, 0.13, 0.02]);
      b.add(geo.box, color, [-0.36, 0.75, 0], [0.1, 0.7, 0.1], [0.2, 0, 0.1]);
      b.add(geo.box, color, [0.36, 0.75, 0.1], [0.1, 0.7, 0.1], [0.5, 0, -0.1]);
      b.add(geo.box, 0x6c757d, [0.42, 0.95, 0.45], [0.06, 0.06, 0.8]);
      b.add(geo.box, color, [-0.13, 0.15, 0], [0.1, 0.35, 0.1], [0, 0, 0], b.body, { leg: true });
      b.add(geo.box, color, [0.13, 0.15, 0], [0.1, 0.35, 0.1], [0, 0, 0], b.body, { leg: true });
      return b.done(1.7, 0.45);
    }
    case 'mage': {
      goblin(b, 0x6bbf59, color);
      b.add(geo.cone, 0x5a189a, [0, 1.55, 0], [0.7, 0.75, 0.7]);
      b.add(geo.cyl, 0x6f4518, [0.45, 0.85, 0.15], [0.07, 1.5, 0.07]);
      b.add(geo.sphere, 0xe0aaff, [0.45, 1.62, 0.15], [0.25, 0.25, 0.25], [0, 0, 0], b.body, { emissive: 0x9d4edd });
      return b.done(1.8);
    }
    case 'cobra': {
      for (let i = 0; i < 3; i++) b.add(geo.torus, color, [0, 0.12 + i * 0.12, 0], [0.9 - i * 0.18, 0.9 - i * 0.18, 2.2], [Math.PI / 2, 0, i]);
      b.add(geo.cyl, color, [0, 0.75, 0.05], [0.28, 0.9, 0.28], [0.2, 0, 0]);
      b.add(geo.box, 0xd4a373, [0, 1.15, 0.12], [0.6, 0.45, 0.18]);
      b.add(geo.box, color, [0, 1.25, 0.28], [0.3, 0.22, 0.35]);
      b.eyes(1.32, 0.42, 0.09, 0.07, 0xffd60a);
      return b.done(1.3, 0.55);
    }
    case 'icewitch': {
      b.add(geo.cone, color, [0, 0.75, 0], [0.95, 1.5, 0.95]);
      b.add(geo.box, 0xf1faee, [0, 1.6, 0.02], [0.45, 0.45, 0.42]);
      b.add(geo.cone, 0x48cae4, [0, 2.1, 0], [0.7, 0.8, 0.7]);
      b.eyes(1.63, 0.22, 0.1, 0.08, 0x023e8a);
      b.add(geo.cyl, 0xcaf0f8, [0.5, 1.0, 0.15], [0.07, 1.8, 0.07]);
      b.add(geo.sphere, 0xcaf0f8, [0.5, 1.95, 0.15], [0.28, 0.4, 0.28], [0, 0, 0], b.body, { emissive: 0x4cc9f0 });
      return b.done(2.0);
    }
    case 'salamander': {
      b.add(geo.box, color, [0, 0.4, 0], [0.6, 0.38, 1.3]);
      b.add(geo.box, color, [0, 0.5, 0.8], [0.45, 0.35, 0.5]);
      b.add(geo.box, 0xffba08, [0, 0.4, 1.05], [0.35, 0.12, 0.2], [0, 0, 0], b.body, { emissive: 0xff7b00 });
      b.eyes(0.62, 0.95, 0.15, 0.08, 0xffd60a);
      b.add(geo.cone, color, [0, 0.45, -1.0], [0.3, 0.9, 0.3], [-Math.PI / 2, 0, 0]);
      for (const z of [-0.4, 0.4]) for (const x of [-0.38, 0.38]) b.add(geo.box, 0x9d0208, [x, 0.15, z], [0.14, 0.3, 0.14], [0, 0, 0], b.body, { leg: true });
      for (const z of [-0.3, 0, 0.3]) b.add(geo.cone, 0xffba08, [0, 0.68, z], [0.12, 0.25, 0.12], [0, 0, 0], b.body, { emissive: 0xff4800 });
      return b.done(1.0, 0.6);
    }
    case 'banshee': {
      b.add(geo.sphereSmooth, color, [0, 0.5, 0], [0.6, 0.7, 0.55], [0, 0, 0], b.body, { transparent: true, opacity: 0.75 });
      b.add(geo.cone, color, [0, -0.1, 0], [0.7, 0.9, 0.6], [Math.PI, 0, 0], b.body, { transparent: true, opacity: 0.55 });
      b.add(geo.box, 0xe0aaff, [0, 0.6, -0.22], [0.7, 0.9, 0.12], [0.2, 0, 0], b.body, { transparent: true, opacity: 0.8 });
      b.eyes(0.58, 0.27, 0.11, 0.1, 0xff006e);
      b.add(geo.box, 0x10002b, [0, 0.38, 0.28], [0.14, 0.18, 0.04]);
      return b.done(1.4, 0);
    }
    case 'boss_worm': {
      const segs = 7;
      for (let i = 0; i < segs; i++) {
        const k = i / (segs - 1);
        const r = 1.3 - k * 0.5;
        b.add(geo.sphere, i % 2 ? color : 0xb08968, [0, 0.4 + Math.sin(k * Math.PI) * 1.6 + k * 0.8, -1.8 + k * 3.2], [r, r, r * 1.1]);
      }
      b.add(geo.cyl, 0x3d0c02, [0, 2.0, 1.75], [0.7, 0.2, 0.7], [Math.PI / 2.4, 0, 0]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        b.add(geo.cone, 0xfff3b0, [Math.cos(a) * 0.32, 2.0 + Math.sin(a) * 0.3, 1.85], [0.1, 0.25, 0.1], [Math.PI / 2, 0, 0]);
      }
      b.eyes(2.55, 1.45, 0.35, 0.14, 0xff4800);
      return b.done(3.0, 1.6);
    }
    case 'boss_pharaoh': {
      b.add(geo.cone, 0xf1faee, [0, 1.1, 0], [1.6, 2.2, 1.4]);
      b.add(geo.box, color, [0, 1.6, 0.35], [0.9, 1.2, 0.2]);
      b.add(geo.box, 0x1d3557, [0, 2.4, 0], [0.9, 0.5, 0.75]);
      b.add(geo.box, 0xc68b59, [0, 2.75, 0.05], [0.62, 0.62, 0.58]);
      for (let i = 0; i < 4; i++) b.add(geo.box, i % 2 ? color : 0x1d3557, [0, 3.15 - i * 0.18, -0.05], [1.05 - i * 0.05, 0.16, 0.7]);
      b.add(geo.cone, color, [0, 3.45, 0.2], [0.14, 0.35, 0.14], [0.3, 0, 0], b.body, { emissive: 0x7a5c00 });
      b.eyes(2.8, 0.3, 0.15, 0.1, 0x80ffdb);
      b.add(geo.cyl, color, [0.95, 1.8, 0.3], [0.1, 3.0, 0.1]);
      b.add(geo.torus, color, [0.95, 3.35, 0.3], [0.5, 0.5, 0.5], [0, 0, 0], b.body, { emissive: 0x7a5c00 });
      return b.done(4.2, 1.3);
    }
    case 'boss_phoenix': {
      b.add(geo.sphere, 0xffba08, [0, 0, 0], [1.2, 1.1, 1.6], [0, 0, 0], b.body, { emissive: 0xff7b00 });
      b.add(geo.sphere, 0xffd60a, [0, 0.7, 0.9], [0.7, 0.7, 0.7], [0, 0, 0], b.body, { emissive: 0xffb703 });
      b.add(geo.cone, 0xffd60a, [0, 0.62, 1.4], [0.16, 0.45, 0.16], [Math.PI / 2, 0, 0], b.body, { emissive: 0xffb703 });
      for (const x of [-0.25, 0, 0.25]) b.add(geo.cone, 0xff4800, [x, 1.2, 0.8], [0.12, 0.5, 0.12], [-0.3, 0, x], b.body, { emissive: 0xff4800 });
      for (const x of [-0.3, 0, 0.3]) b.add(geo.cone, 0xff4800, [x, 0, -1.5], [0.25, 1.4, 0.25], [-Math.PI / 2.3, 0, x], b.body, { emissive: 0xd00000 });
      b.eyes(0.8, 1.2, 0.2, 0.1, 0x370617);
      const wl = new THREE.Group();
      const wr = new THREE.Group();
      wl.position.set(-0.55, 0.3, 0);
      wr.position.set(0.55, 0.3, 0);
      b.body.add(wl, wr);
      b.add(geo.wing, 0xff7b00, [0, 0, 0], [-3.4, 2.6, 1], [Math.PI / 2, 0, 0], wl, { side: THREE.DoubleSide });
      b.add(geo.wing, 0xff7b00, [0, 0, 0], [3.4, 2.6, 1], [Math.PI / 2, 0, 0], wr, { side: THREE.DoubleSide });
      wl.userData.wing = wr.userData.wing = true;
      return b.done(2.2, 0);
    }
    case 'boss_reaper': {
      b.add(geo.cone, 0x10002b, [0, 1.2, 0], [1.5, 2.6, 1.3]);
      b.add(geo.sphere, 0x10002b, [0, 2.65, 0.05], [0.95, 0.95, 0.9]);
      b.add(geo.sphere, 0x000000, [0, 2.55, 0.32], [0.6, 0.6, 0.4]);
      b.eyes(2.62, 0.55, 0.15, 0.12, 0xff006e);
      b.add(geo.cyl, 0x6f4518, [0.95, 1.9, 0.3], [0.1, 3.4, 0.1], [0, 0, -0.15]);
      b.add(geo.box, 0xced4da, [0.55, 3.45, 0.3], [1.1, 0.12, 0.06], [0, 0, 0.35], b.body, { emissive: 0x495057 });
      return b.done(3.2, 0);
    }
    case 'boss_lich': {
      b.add(geo.cone, 0x3c096c, [0, 1.1, 0], [1.5, 2.2, 1.3]);
      b.add(geo.box, 0x240046, [0, 2.25, 0], [1.2, 0.5, 0.8]);
      b.add(geo.box, 0xe5e5e5, [0, 2.75, 0.05], [0.6, 0.6, 0.58]);
      b.add(geo.box, 0x222222, [-0.14, 2.78, 0.35], [0.16, 0.16, 0.02]);
      b.add(geo.box, 0x222222, [0.14, 2.78, 0.35], [0.16, 0.16, 0.02]);
      b.eyes(2.78, 0.37, 0.14, 0.07, 0x80ffdb);
      b.add(geo.box, 0xffd60a, [0, 3.12, 0.05], [0.66, 0.15, 0.62], [0, 0, 0], b.body, { emissive: 0x7a5c00 });
      for (const x of [-0.22, 0.22]) b.add(geo.cone, 0xffd60a, [x, 3.3, 0.05], [0.1, 0.25, 0.1], [0, 0, 0], b.body, { emissive: 0x7a5c00 });
      b.add(geo.cyl, 0x343a40, [1.0, 1.9, 0.3], [0.1, 3.2, 0.1]);
      b.add(geo.sphere, color, [1.0, 3.6, 0.3], [0.45, 0.45, 0.45], [0, 0, 0], b.body, { emissive: 0x7b2cbf });
      return b.done(4.0, 1.3);
    }
    case 'boss_ogre': {
      const s = 1.9;
      b.add(geo.box, color, [0, 1.0 * s, 0], [1.4 * s, 1.3 * s, 1.0 * s]);
      b.add(geo.box, 0x6f1d1b, [0, 0.55 * s, 0.02], [1.45 * s, 0.35 * s, 1.05 * s]);
      b.add(geo.box, color, [0, 1.95 * s, 0.1], [0.85 * s, 0.75 * s, 0.75 * s]);
      b.add(geo.box, 0xffd60a, [0, 2.42 * s, 0.1], [0.75 * s, 0.22 * s, 0.68 * s], [0, 0, 0], b.body, { emissive: 0x7a5c00 });
      for (const x of [-0.28, 0, 0.28]) b.add(geo.cone, 0xffd60a, [x * s, 2.65 * s, 0.1], [0.12 * s, 0.3 * s, 0.12 * s], [0, 0, 0], b.body, { emissive: 0x7a5c00 });
      b.eyes(2.0 * s, 0.48 * s, 0.2 * s, 0.13 * s, 0xff2d00);
      b.add(geo.box, 0xfff3b0, [-0.25 * s, 1.68 * s, 0.48 * s], [0.08 * s, 0.2 * s, 0.05 * s]);
      b.add(geo.box, 0xfff3b0, [0.25 * s, 1.68 * s, 0.48 * s], [0.08 * s, 0.2 * s, 0.05 * s]);
      b.add(geo.box, color, [-0.95 * s, 1.15 * s, 0], [0.45 * s, 1.2 * s, 0.45 * s]);
      b.add(geo.box, color, [0.95 * s, 1.15 * s, 0.2], [0.45 * s, 1.2 * s, 0.45 * s], [0.5, 0, 0]);
      b.add(geo.cyl, 0x582f0e, [1.0 * s, 1.0 * s, 0.75 * s], [0.25 * s, 1.6 * s, 0.25 * s], [1.2, 0, 0]);
      b.add(geo.box, 0x432818, [-0.38 * s, 0.22 * s, 0], [0.5 * s, 0.45 * s, 0.6 * s], [0, 0, 0], b.body, { leg: true });
      b.add(geo.box, 0x432818, [0.38 * s, 0.22 * s, 0], [0.5 * s, 0.45 * s, 0.6 * s], [0, 0, 0], b.body, { leg: true });
      return b.done(5.2, 2.3);
    }
    case 'boss_dragon':
    case 'boss_frostdragon': {
      const s = 1.6;
      b.add(geo.sphere, color, [0, 0, 0], [1.4 * s, 1.0 * s, 2.0 * s]);
      b.add(geo.sphere, 0xffba08, [0, -0.25 * s, 0.2 * s], [1.0 * s, 0.6 * s, 1.6 * s]);
      b.add(geo.box, color, [0, 0.45 * s, 1.15 * s], [0.45 * s, 0.45 * s, 0.9 * s], [-0.6, 0, 0]);
      const head = new THREE.Group();
      head.position.set(0, 0.85 * s, 1.65 * s);
      b.body.add(head);
      b.add(geo.box, color, [0, 0, 0.2 * s], [0.75 * s, 0.6 * s, 0.95 * s], [0, 0, 0], head);
      b.add(geo.box, 0x9d0208, [0, -0.2 * s, 0.55 * s], [0.6 * s, 0.25 * s, 0.6 * s], [0, 0, 0], head);
      b.add(geo.cone, 0xfff3b0, [-0.25 * s, 0.45 * s, -0.1 * s], [0.12 * s, 0.5 * s, 0.12 * s], [-0.6, 0, 0], head);
      b.add(geo.cone, 0xfff3b0, [0.25 * s, 0.45 * s, -0.1 * s], [0.12 * s, 0.5 * s, 0.12 * s], [-0.6, 0, 0], head);
      b.eyes(0.15 * s, 0.6 * s, 0.22 * s, 0.12 * s, 0xffd60a, head);
      b.add(geo.cone, color, [0, -0.1 * s, -1.6 * s], [0.4 * s, 1.6 * s, 0.4 * s], [-Math.PI / 2, 0, 0]);
      const wl = new THREE.Group();
      const wr = new THREE.Group();
      wl.position.set(-0.55 * s, 0.4 * s, 0);
      wr.position.set(0.55 * s, 0.4 * s, 0);
      b.body.add(wl, wr);
      b.add(geo.wing, 0x6a040f, [0, 0, 0], [-2.8 * s, 2.4 * s, 1], [Math.PI / 2, 0, 0], wl, { side: THREE.DoubleSide });
      b.add(geo.wing, 0x6a040f, [0, 0, 0], [2.8 * s, 2.4 * s, 1], [Math.PI / 2, 0, 0], wr, { side: THREE.DoubleSide });
      wl.userData.wing = wr.userData.wing = true;
      return b.done(2.5, 0);
    }
    case 'boss_lord': {
      const s = 2.0;
      b.add(geo.cone, color, [0, 1.1 * s, 0], [1.6 * s, 2.2 * s, 1.6 * s]);
      b.add(geo.box, 0x240046, [0, 2.15 * s, 0], [1.3 * s, 0.6 * s, 0.9 * s]);
      b.add(geo.box, 0x10002b, [0, 2.75 * s, 0.05], [0.75 * s, 0.75 * s, 0.7 * s]);
      b.add(geo.cone, 0xe0aaff, [-0.4 * s, 3.25 * s, 0], [0.16 * s, 0.75 * s, 0.16 * s], [0, 0, 0.5]);
      b.add(geo.cone, 0xe0aaff, [0.4 * s, 3.25 * s, 0], [0.16 * s, 0.75 * s, 0.16 * s], [0, 0, -0.5]);
      b.eyes(2.8 * s, 0.38 * s, 0.17 * s, 0.13 * s, 0xff006e);
      b.add(geo.box, 0xff006e, [0, 2.55 * s, 0.38 * s], [0.45 * s, 0.08 * s, 0.05 * s], [0, 0, 0], b.body, { emissive: 0x9d0040 });
      const ring = new THREE.Group();
      ring.position.y = 2.3 * s;
      b.body.add(ring);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        b.add(geo.box, 0xf8f9fa, [Math.cos(a) * 1.6 * s, 0, Math.sin(a) * 1.6 * s], [0.35 * s, 0.35 * s, 0.35 * s], [a, a, 0], ring, { emissive: 0x7b2cbf });
      }
      ring.userData.wing = true;
      return b.done(7, 2.1);
    }
  }
}

/** The player's piece: a glossy red king pawn. */
export function buildCommander(): THREE.Group {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xc1121f, roughness: 0.3, metalness: 0.05 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc300, roughness: 0.25, metalness: 0.6 });
  const part = (geom: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number], sc: [number, number, number]) => {
    const m = new THREE.Mesh(geom, mat);
    m.position.set(...p);
    m.scale.set(...sc);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  part(geo.cyl, red, [0, 0.12, 0], [1.1, 0.24, 1.1]);
  part(geo.cyl, red, [0, 0.3, 0], [0.8, 0.14, 0.8]);
  part(new THREE.CylinderGeometry(0.18, 0.42, 1, 16), red, [0, 0.85, 0], [1, 1, 1]);
  part(geo.cyl, red, [0, 1.38, 0], [0.62, 0.1, 0.62]);
  part(geo.sphereSmooth, red, [0, 1.72, 0], [0.62, 0.62, 0.62]);
  part(geo.cyl, gold, [0, 2.06, 0], [0.42, 0.14, 0.42]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    part(geo.cone, gold, [Math.cos(a) * 0.17, 2.2, Math.sin(a) * 0.17], [0.09, 0.18, 0.09]);
  }
  // invisible pivot kept for the throw animation (the whole piece hops)
  const arm = new THREE.Group();
  g.add(arm);
  g.userData.arm = arm;
  return g;
}

export const sharedGeo = geo;
