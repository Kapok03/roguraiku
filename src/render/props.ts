import * as THREE from 'three';
import type { SeasonId } from '../config/seasons';

/**
 * Tabletop decorations next to the board.
 *
 * Everything here is meant to read as a real piece of the board game lying on the table:
 *  - painted terrain miniatures on round bases (the kind used for tabletop wargames),
 *    with flying things (clouds, ghosts, floating rocks) on clear acrylic flight stands
 *  - game components: card decks with printed backs, cardboard tokens, wooden meeples,
 *    a sand timer, a rolled map, the rulebook, coins and a candle on dark stages
 * Colours are muted "hand-painted" tones instead of saturated neon.
 */
type Maker = (r: () => number) => THREE.Object3D;

const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const cyl24 = new THREE.CylinderGeometry(0.5, 0.5, 1, 24);
const baseGeo = new THREE.CylinderGeometry(0.5, 0.54, 1, 24);
const cone = new THREE.ConeGeometry(0.5, 1, 8);
const pyr = new THREE.ConeGeometry(0.5, 1, 4);
const sph = new THREE.SphereGeometry(0.5, 12, 8);
const oct = new THREE.OctahedronGeometry(0.5, 0);
const lump = new THREE.DodecahedronGeometry(0.5, 0);
const prism = new THREE.CylinderGeometry(0.5, 0.5, 1, 3);
const ring = new THREE.TorusGeometry(0.5, 0.08, 6, 20);
const hex = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
const cyl7 = new THREE.CylinderGeometry(0.5, 0.5, 1, 7);
const cone7 = new THREE.ConeGeometry(0.5, 1, 7);
const openCone8 = new THREE.ConeGeometry(0.5, 1, 8, 1, true);
const taper8 = new THREE.CylinderGeometry(0.4, 0.5, 1, 8);
const halfCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1, false, 0, Math.PI);
const dome = new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
const card = new THREE.BoxGeometry(2.2, 0.06, 3.2);
const bookGeo = new THREE.BoxGeometry(3.4, 0.35, 4.6);
const mapGeo = new THREE.PlaneGeometry(3, 1.5);
const veilGeo = new THREE.CircleGeometry(0.85, 20);
const anchorArc = new THREE.TorusGeometry(0.6, 0.09, 6, 12, Math.PI);
const frustum9 = new THREE.CylinderGeometry(0.2, 0.5, 1, 9);
const thinRing = new THREE.TorusGeometry(0.5, 0.025, 4, 32);
const lilyGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1, false, 0.45, Math.PI * 2 - 0.45);
const obeliskGeo = new THREE.CylinderGeometry(0.34, 0.5, 1, 4);
/** open bowl (lower half of a sphere) */
const bowlGeo = new THREE.SphereGeometry(0.5, 12, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);

/** a flat outline extruded to `depth`, centred on z */
function flatShape(pts: number[][], depth: number, bevel = 0): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}
// wings grow from the root at the origin towards +x
const batWingGeo = flatShape([[0, 0], [0, 0.2], [0.35, 0.6], [1, 0.82], [0.88, 0.38], [0.7, 0.46], [0.58, 0.14], [0.4, 0.26], [0.24, -0.02]], 0.05);
const featherWingGeo = flatShape([[0, 0], [0, 0.22], [0.5, 0.5], [1.1, 0.62], [0.98, 0.3], [0.85, 0.44], [0.72, 0.1], [0.58, 0.3], [0.42, -0.04], [0.28, 0.14], [0.14, -0.08]], 0.05);
const boltGeo = flatShape([[0, 1], [0.38, 1], [0.16, 0.42], [0.42, 0.42], [-0.12, -0.7], [0.04, 0.08], [-0.22, 0.08]], 0.08);
const starGeo = flatShape([...Array(10).keys()].map((k) => {
  const a = (k / 10) * Math.PI * 2 + Math.PI / 2;
  const rr = k % 2 ? 0.2 : 0.5;
  return [Math.cos(a) * rr, Math.sin(a) * rr];
}), 0.08);
/** kite shield, face towards +z */
const shieldGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.5, 0.6);
  s.lineTo(0.5, 0.6);
  s.quadraticCurveTo(0.52, -0.25, 0, -0.95);
  s.quadraticCurveTo(-0.52, -0.25, -0.5, 0.6);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -0.04);
  return g;
})();
/** scythe blade: a crescent from the snath (origin) out to +x */
const bladeGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0.08);
  s.quadraticCurveTo(0.7, 0.42, 1.45, -0.15);
  s.quadraticCurveTo(0.7, 0.12, 0, -0.1);
  s.lineTo(0, 0.08);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -0.02);
  return g;
})();
/** coffin lying flat, 0 ≤ y ≤ 1, head towards -z */
const coffinGeo = (() => {
  const g = flatShape([[-0.26, -1], [0.26, -1], [0.42, 0.4], [0.3, 1], [-0.3, 1], [-0.42, 0.4]], 1);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0.5, 0);
  return g;
})();
/** palm frond / long feather: serrated leaf along +x, drooping towards the tip */
const frondGeo = (() => {
  const top: number[][] = [];
  const bot: number[][] = [];
  for (let k = 1; k <= 9; k++) {
    const x = k / 10;
    const w = 0.2 * Math.sin(Math.PI * x) * (k % 2 ? 1 : 0.65);
    top.push([x, w]);
    bot.unshift([x, -w]);
  }
  const g = flatShape([[0, 0.02], ...top, [1, 0], ...bot, [0, -0.02]], 0.03);
  g.rotateX(Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setY(i, p.getY(i) - 0.45 * x * x);
  }
  g.computeVertexNormals();
  return g;
})();

/** tapering tube along a curve (tentacles, serpent necks); also returns where it ends */
function taperTube(pts: [number, number, number][], r0: number, r1: number) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const N = 20;
  const R = 7;
  const geo = new THREE.TubeGeometry(curve, N, 1, R, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const c = curve.getPointAt(t);
    const rad = r0 + (r1 - r0) * t;
    for (let j = 0; j <= R; j++) {
      const idx = i * (R + 1) + j;
      v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(rad).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return { geo, curve, r0, r1, tip: curve.getPointAt(1), dir: curve.getTangentAt(1) };
}
const tentacleA = taperTube([[0, -0.2, 0], [0.12, 0.8, 0], [0.5, 1.6, 0.1], [0.32, 2.3, 0.2], [-0.15, 2.5, 0.2], [-0.32, 2.12, 0.15]], 0.32, 0.04);
const tentacleB = taperTube([[0, -0.2, 0], [-0.1, 0.7, 0.1], [0.2, 1.3, 0.2], [0.6, 1.55, 0.15], [0.85, 1.35, 0.05]], 0.26, 0.04);
const serpentNeck = taperTube([[0, -0.2, 0], [0.1, 0.8, -0.1], [-0.15, 1.6, 0], [0.05, 2.25, 0.3], [0.1, 2.5, 0.75]], 0.3, 0.17);

function mat(color: number, emissive = 0, extra: THREE.MeshLambertMaterialParameters = {}) {
  return new THREE.MeshLambertMaterial({ color, emissive, flatShading: true, ...extra });
}
const acrylic = () => mat(0xdfeff5, 0, { transparent: true, opacity: 0.35, depthWrite: false });

function part(g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], p: [number, number, number], s: [number, number, number], rot: [number, number, number] = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(...p);
  mesh.scale.set(...s);
  mesh.rotation.set(...rot);
  mesh.castShadow = true;
  g.add(mesh);
  return mesh;
}

/** lighten (f > 1) or darken (f < 1) a colour */
function shade(c: number, f: number): number {
  const col = new THREE.Color(c);
  if (f >= 1) col.lerp(new THREE.Color(0xffffff), Math.min(1, f - 1));
  else col.multiplyScalar(f);
  return col.getHex();
}

/**
 * Painted miniature base: dark bevelled rim, a top in the terrain colour and a little
 * flock/gravel scattered on it. Returns the height of the top surface.
 */
function base(g: THREE.Group, r: () => number, rad: number, ground: number, rim = 0x2a2420, oval = 1): number {
  part(g, baseGeo, mat(rim), [0, 0.13, 0], [rad * 2, 0.26, rad * 2 * oval]);
  part(g, cyl24, mat(ground), [0, 0.265, 0], [rad * 1.9, 0.03, rad * 1.9 * oval]);
  const lite = mat(shade(ground, 1.18));
  const dark = mat(shade(ground, 0.72));
  for (let k = 0; k < 7; k++) {
    const a = r() * Math.PI * 2;
    const d = rad * (0.35 + r() * 0.55);
    const s = 0.12 + r() * 0.16;
    part(g, lump, k % 2 ? lite : dark, [Math.cos(a) * d, 0.29, Math.sin(a) * d * oval], [s, s * 0.6, s]);
  }
  return 0.28;
}

/** clear acrylic flight stand; returns the height of the peg top */
function flightStand(g: THREE.Group, h: number): number {
  const m = acrylic();
  part(g, cyl24, m, [0, 0.06, 0], [1.6, 0.12, 1.6]);
  part(g, cyl, m, [0, h / 2, 0], [0.12, h, 0.12]);
  return h;
}

/** triangular roof with its ridge along x (width = depth across z, h = peak height) */
function roof(g: THREE.Group, m: THREE.Material, p: [number, number, number], len: number, width: number, h: number) {
  const mesh = part(g, prism, m, [p[0], p[1] + h / 3, p[2]], [width / 0.866, len, h / 0.75]);
  mesh.rotation.order = 'YXZ';
  mesh.rotation.set(-Math.PI / 2, Math.PI / 2, 0);
}

// ───────────────────────── printed textures (cached) ─────────────────────────

const texCache = new Map<string, THREE.CanvasTexture>();
function cachedTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}
const css = (c: number) => '#' + c.toString(16).padStart(6, '0');

type Emblem = 'diamond' | 'sun' | 'snow' | 'flame' | 'moon' | 'eye' | 'feather' | 'wave' | 'gear' | 'drop' | 'star' | 'pumpkin' | 'holly' | 'blossom' | 'firework';

/** simple printed emblem, drawn as an ink outline the way a card-back ornament would be */
function drawEmblem(g: CanvasRenderingContext2D, e: Emblem, x: number, y: number, s: number) {
  g.save();
  g.translate(x, y);
  g.beginPath();
  switch (e) {
    case 'diamond':
      g.moveTo(0, -s); g.lineTo(s * 0.7, 0); g.lineTo(0, s); g.lineTo(-s * 0.7, 0); g.closePath();
      g.moveTo(0, -s * 0.5); g.lineTo(s * 0.35, 0); g.lineTo(0, s * 0.5); g.lineTo(-s * 0.35, 0); g.closePath();
      break;
    case 'sun':
      g.arc(0, 0, s * 0.42, 0, Math.PI * 2);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        g.moveTo(Math.cos(a) * s * 0.58, Math.sin(a) * s * 0.58);
        g.lineTo(Math.cos(a) * s * (k % 2 ? 0.8 : 1), Math.sin(a) * s * (k % 2 ? 0.8 : 1));
      }
      break;
    case 'snow':
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const cx = Math.cos(a), cy = Math.sin(a);
        g.moveTo(0, 0); g.lineTo(cx * s, cy * s);
        const bx = cx * s * 0.6, by = cy * s * 0.6;
        g.moveTo(bx, by); g.lineTo(bx + Math.cos(a + 0.7) * s * 0.3, by + Math.sin(a + 0.7) * s * 0.3);
        g.moveTo(bx, by); g.lineTo(bx + Math.cos(a - 0.7) * s * 0.3, by + Math.sin(a - 0.7) * s * 0.3);
      }
      break;
    case 'flame':
      g.moveTo(0, -s);
      g.bezierCurveTo(s * 0.8, -s * 0.2, s * 0.7, s * 0.8, 0, s * 0.9);
      g.bezierCurveTo(-s * 0.7, s * 0.8, -s * 0.8, -s * 0.1, -s * 0.2, -s * 0.4);
      g.bezierCurveTo(-s * 0.15, 0, 0, 0, 0, -s);
      g.moveTo(0, s * 0.1);
      g.bezierCurveTo(s * 0.35, s * 0.35, s * 0.3, s * 0.75, 0, s * 0.75);
      g.bezierCurveTo(-s * 0.3, s * 0.75, -s * 0.3, s * 0.4, 0, s * 0.1);
      break;
    case 'moon':
      g.arc(0, 0, s * 0.85, Math.PI * 0.3, Math.PI * 1.7);
      g.arc(s * 0.35, 0, s * 0.62, Math.PI * 1.55, Math.PI * 0.45, true);
      g.moveTo(s * 0.6, -s * 0.15); g.arc(s * 0.5, -s * 0.15, s * 0.1, 0, Math.PI * 2);
      break;
    case 'eye':
      g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.9, s, 0); g.quadraticCurveTo(0, s * 0.9, -s, 0);
      g.moveTo(s * 0.32, 0); g.arc(0, 0, s * 0.32, 0, Math.PI * 2);
      break;
    case 'feather':
      g.moveTo(-s * 0.6, s); g.quadraticCurveTo(-s * 0.5, -s * 0.4, s * 0.6, -s);
      g.quadraticCurveTo(s * 0.4, s * 0.2, -s * 0.6, s);
      for (let k = 1; k < 5; k++) {
        const t = k / 5;
        g.moveTo(-s * 0.6 + t * s * 1.2 * 0.8, s - t * 2 * s * 0.85);
        g.lineTo(-s * 0.6 + t * s * 1.2 * 0.8 + s * 0.25, s - t * 2 * s * 0.85 + s * 0.05);
      }
      break;
    case 'wave':
      for (let row = -1; row <= 1; row++) {
        g.moveTo(-s, row * s * 0.5);
        for (let k = 0; k < 4; k++) g.quadraticCurveTo(-s + (k + 0.5) * s * 0.5, row * s * 0.5 - s * 0.3, -s + (k + 1) * s * 0.5, row * s * 0.5);
      }
      break;
    case 'gear':
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const rr = k % 2 ? s * 0.72 : s;
        g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        g.lineTo(Math.cos(a + Math.PI / 8) * rr, Math.sin(a + Math.PI / 8) * rr);
      }
      g.closePath();
      g.moveTo(s * 0.3, 0); g.arc(0, 0, s * 0.3, 0, Math.PI * 2);
      break;
    case 'drop':
      g.moveTo(0, -s);
      g.bezierCurveTo(s * 0.2, -s * 0.5, s * 0.75, 0, s * 0.75, s * 0.35);
      g.arc(0, s * 0.35, s * 0.75, 0, Math.PI);
      g.bezierCurveTo(-s * 0.75, 0, -s * 0.2, -s * 0.5, 0, -s);
      g.moveTo(-s * 0.3, s * 0.3); g.quadraticCurveTo(-s * 0.3, s * 0.65, 0, s * 0.7);
      break;
    case 'star':
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = k % 2 ? s * 0.42 : s;
        g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      g.closePath();
      g.moveTo(s * 1.15, 0); g.arc(0, 0, s * 1.15, 0, Math.PI * 2);
      break;
    case 'pumpkin':
      g.ellipse(0, s * 0.1, s * 0.9, s * 0.7, 0, 0, Math.PI * 2);
      g.moveTo(0, -s * 0.6); g.quadraticCurveTo(-s * 0.35, s * 0.1, 0, s * 0.8);
      g.moveTo(0, -s * 0.6); g.quadraticCurveTo(s * 0.35, s * 0.1, 0, s * 0.8);
      g.moveTo(0, -s * 0.6); g.lineTo(s * 0.12, -s * 0.95);
      break;
    case 'holly':
      for (const d of [-1, 1]) {
        g.moveTo(0, 0);
        g.quadraticCurveTo(d * s * 0.5, -s * 0.55, d * s, -s * 0.2);
        g.quadraticCurveTo(d * s * 0.55, s * 0.15, 0, 0);
      }
      for (let k = 0; k < 3; k++) {
        const a = Math.PI / 2 + (k - 1) * 0.7;
        g.moveTo(Math.cos(a) * s * 0.35 + s * 0.17, Math.sin(a) * s * 0.35);
        g.arc(Math.cos(a) * s * 0.35, Math.sin(a) * s * 0.35, s * 0.17, 0, Math.PI * 2);
      }
      break;
    case 'blossom':
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        const cx = Math.cos(a) * s * 0.5, cy = Math.sin(a) * s * 0.5;
        g.moveTo(cx + s * 0.38, cy);
        g.arc(cx, cy, s * 0.38, 0, Math.PI * 2);
      }
      g.moveTo(s * 0.15, 0); g.arc(0, 0, s * 0.15, 0, Math.PI * 2);
      break;
    case 'firework':
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        g.moveTo(Math.cos(a) * s * 0.25, Math.sin(a) * s * 0.25);
        g.lineTo(Math.cos(a) * s * (k % 2 ? 0.7 : 1), Math.sin(a) * s * (k % 2 ? 0.7 : 1));
      }
      break;
  }
  g.stroke();
  g.restore();
}

/** card back: coloured field, double frame, corner flourishes and a centre emblem */
function cardBackTex(back: number, ink: number, emblem: Emblem) {
  return cachedTex(`card:${back}:${ink}:${emblem}`, 160, 232, (g) => {
    g.fillStyle = '#efe6d2';
    g.fillRect(0, 0, 160, 232);
    g.fillStyle = css(back);
    g.fillRect(10, 10, 140, 212);
    g.strokeStyle = css(ink);
    g.lineWidth = 3;
    g.strokeRect(18, 18, 124, 196);
    g.lineWidth = 1.5;
    g.strokeRect(24, 24, 112, 184);
    // diagonal lattice, like a printed card back
    g.save();
    g.beginPath();
    g.rect(24, 24, 112, 184);
    g.clip();
    g.globalAlpha = 0.18;
    for (let k = -240; k < 240; k += 14) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 232, 232); g.stroke();
      g.beginPath(); g.moveTo(k + 232, 0); g.lineTo(k, 232); g.stroke();
    }
    g.restore();
    g.fillStyle = css(back);
    g.beginPath();
    g.arc(80, 116, 38, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 3;
    g.beginPath();
    g.arc(80, 116, 38, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 3.5;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    drawEmblem(g, emblem, 80, 116, 24);
    for (const [x, y] of [[32, 32], [128, 32], [32, 200], [128, 200]]) {
      g.beginPath();
      g.arc(x, y, 4, 0, Math.PI * 2);
      g.fillStyle = css(ink);
      g.fill();
    }
  });
}

/** round cardboard token face: printed ring with an emblem */
function tokenTex(col: number, ink: number, emblem: Emblem) {
  return cachedTex(`tok:${col}:${ink}:${emblem}`, 128, 128, (g) => {
    g.fillStyle = css(col);
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = css(ink);
    g.lineWidth = 4;
    g.beginPath();
    g.arc(64, 64, 52, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(64, 64, 45, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 4;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    drawEmblem(g, emblem, 64, 64, 26);
  });
}

/** printed cover of the rulebook */
function bookTex(cover: number, ink: number, emblem: Emblem) {
  return cachedTex(`book:${cover}:${ink}:${emblem}`, 192, 256, (g) => {
    g.fillStyle = css(cover);
    g.fillRect(0, 0, 192, 256);
    g.strokeStyle = css(ink);
    g.lineWidth = 4;
    g.strokeRect(14, 14, 164, 228);
    g.lineWidth = 1.5;
    g.strokeRect(22, 22, 148, 212);
    g.fillStyle = css(ink);
    g.fillRect(36, 44, 120, 8);
    g.fillRect(52, 60, 88, 5);
    g.lineWidth = 4;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    drawEmblem(g, emblem, 96, 150, 40);
    g.fillRect(60, 210, 72, 4);
  });
}

/** parchment map drawn in ink */
function mapTex() {
  return cachedTex('map', 256, 128, (g) => {
    g.fillStyle = '#e6d3a8';
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#7a5a36';
    g.lineWidth = 2;
    g.setLineDash([6, 5]);
    g.beginPath();
    g.moveTo(20, 100); g.bezierCurveTo(70, 30, 120, 120, 170, 50); g.lineTo(230, 30);
    g.stroke();
    g.setLineDash([]);
    g.beginPath();
    g.moveTo(222, 22); g.lineTo(238, 38); g.moveTo(238, 22); g.lineTo(222, 38);
    g.stroke();
    for (const [x, y] of [[60, 40], [120, 90], [190, 95]]) {
      g.beginPath();
      g.moveTo(x - 10, y + 6); g.lineTo(x, y - 8); g.lineTo(x + 10, y + 6);
      g.stroke();
    }
  });
}

/**
 * columns of carved hieroglyph-like signs (4 columns, one per obelisk face).
 * With bg black / ink white it doubles as an emissive mask for glowing runes.
 */
function glyphTex(bg: number, ink: number) {
  return cachedTex(`glyph:${bg}:${ink}`, 128, 256, (g) => {
    g.fillStyle = css(bg);
    g.fillRect(0, 0, 128, 256);
    g.strokeStyle = css(ink);
    g.fillStyle = css(ink);
    g.lineWidth = 2.5;
    g.lineCap = 'round';
    for (let col = 0; col < 4; col++) {
      const cx = col * 32 + 16;
      for (let row = 0; row < 7; row++) {
        const cy = 22 + row * 33;
        g.beginPath();
        switch ((row + col * 3) % 6) {
          case 0: // eye
            g.moveTo(cx - 9, cy); g.quadraticCurveTo(cx, cy - 8, cx + 9, cy); g.quadraticCurveTo(cx, cy + 7, cx - 9, cy);
            g.moveTo(cx + 2, cy); g.arc(cx, cy, 2, 0, Math.PI * 2);
            g.moveTo(cx - 2, cy + 5); g.lineTo(cx - 5, cy + 11);
            break;
          case 1: // ankh
            g.ellipse(cx, cy - 6, 4, 5, 0, 0, Math.PI * 2);
            g.moveTo(cx, cy - 1); g.lineTo(cx, cy + 12); g.moveTo(cx - 7, cy + 2); g.lineTo(cx + 7, cy + 2);
            break;
          case 2: // bird
            g.moveTo(cx - 8, cy + 8); g.lineTo(cx - 2, cy + 2); g.lineTo(cx + 6, cy + 2); g.lineTo(cx + 9, cy - 4);
            g.moveTo(cx - 2, cy + 2); g.lineTo(cx - 1, cy + 10); g.moveTo(cx + 4, cy + 2); g.lineTo(cx + 4, cy + 10);
            break;
          case 3: // water
            for (let k = 0; k < 3; k++) {
              g.moveTo(cx - 9, cy - 5 + k * 5);
              for (let s = 0; s < 3; s++) g.lineTo(cx - 6 + s * 6, cy - 7 + k * 5 + (s % 2) * 4);
            }
            break;
          case 4: // sun disc
            g.arc(cx, cy, 6, 0, Math.PI * 2);
            g.moveTo(cx + 1.5, cy); g.arc(cx, cy, 1.5, 0, Math.PI * 2);
            break;
          default: // reed
            g.moveTo(cx, cy + 10); g.lineTo(cx, cy - 8); g.quadraticCurveTo(cx + 7, cy - 6, cx + 3, cy);
            break;
        }
        g.stroke();
      }
    }
  });
}

/** clock face / pressure gauge: cream dial, hour ticks and two hands */
function clockTex() {
  return cachedTex('clock', 128, 128, (g) => {
    g.fillStyle = '#2b2620';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#efe3c2';
    g.beginPath();
    g.arc(64, 64, 58, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#2b2620';
    g.lineCap = 'round';
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      g.lineWidth = k % 3 ? 3 : 6;
      g.beginPath();
      g.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44);
      g.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54);
      g.stroke();
    }
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(64, 64); g.lineTo(64 - 22, 64 - 18); g.stroke();
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + 30, 64 - 30); g.stroke();
    g.fillStyle = '#8c2f2f';
    g.beginPath(); g.arc(64, 64, 6, 0, Math.PI * 2); g.fill();
  });
}

// ───────────────────────── game components ─────────────────────────

/** a deck of cards with a printed back, a couple of cards fanned off the top */
const deck = (back: number, ink: number, emblem: Emblem): Maker => (r) => {
  const g = new THREE.Group();
  const edge = mat(0xefe6d2);
  const face = new THREE.MeshLambertMaterial({ map: cardBackTex(back, ink, emblem) });
  const sides = mat(shade(0xefe6d2, 0.85));
  const n = 8 + Math.floor(r() * 6);
  for (let k = 0; k < n; k++) {
    const c = new THREE.Mesh(card, [sides, sides, face, edge, sides, sides]);
    c.position.y = 0.03 + k * 0.06;
    c.rotation.y = (r() - 0.5) * 0.06;
    c.castShadow = true;
    g.add(c);
  }
  for (let k = 0; k < 2; k++) {
    const c = new THREE.Mesh(card, [sides, sides, face, edge, sides, sides]);
    c.position.set(1.6 + k * 0.7, 0.03 + k * 0.06, 0.4 + k * 0.3);
    c.rotation.y = 0.4 + k * 0.35 + r() * 0.2;
    c.castShadow = true;
    g.add(c);
  }
  return g;
};

/** a stack of punched cardboard tokens plus a couple lying loose */
const tokens = (col: number, ink: number, emblem: Emblem): Maker => (r) => {
  const g = new THREE.Group();
  const top = new THREE.MeshLambertMaterial({ map: tokenTex(col, ink, emblem) });
  const side = mat(0xcbb994);
  const back = mat(shade(col, 0.8));
  const n = 3 + Math.floor(r() * 3);
  for (let k = 0; k < n + 2; k++) {
    const loose = k >= n;
    const t = new THREE.Mesh(cyl24, [side, top, back]);
    t.scale.set(1.3, 0.14, 1.3);
    t.position.set(loose ? 1.2 + r() * 0.8 : (r() - 0.5) * 0.08, 0.07 + (loose ? 0 : k * 0.14), loose ? (r() - 0.5) * 1.6 : (r() - 0.5) * 0.08);
    t.rotation.y = r() * Math.PI * 2;
    t.castShadow = true;
    g.add(t);
  }
  return g;
};

// classic meeple silhouette, extruded like the wooden pieces
const meepleGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.5, 0);
  s.lineTo(-0.18, 0.02);
  s.lineTo(0, 0.32);
  s.lineTo(0.18, 0.02);
  s.lineTo(0.5, 0);
  s.quadraticCurveTo(0.5, 0.12, 0.3, 0.5);
  s.lineTo(0.56, 0.6);
  s.quadraticCurveTo(0.66, 0.72, 0.52, 0.78);
  s.lineTo(0.18, 0.74);
  s.absarc(0, 0.92, 0.2, -0.4, Math.PI + 0.4, false);
  s.lineTo(-0.52, 0.78);
  s.quadraticCurveTo(-0.66, 0.72, -0.56, 0.6);
  s.lineTo(-0.3, 0.5);
  s.quadraticCurveTo(-0.5, 0.12, -0.5, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1, curveSegments: 6 });
  geo.translate(0, 0, -0.16);
  return geo;
})();

/** wooden meeples: a couple standing and one knocked over */
const meeples = (col: number): Maker => (r) => {
  const g = new THREE.Group();
  const m = mat(col);
  const n = 2 + Math.floor(r() * 2);
  for (let k = 0; k <= n; k++) {
    const knocked = k === n;
    const mp = new THREE.Mesh(meepleGeo, m);
    mp.scale.setScalar(1.25);
    if (knocked) {
      // lying on its back a little way in front of the others
      mp.rotation.set(-Math.PI / 2, 0, (r() - 0.5) * 1.2);
      mp.position.set(0.3 + r() * 0.6, 0.26, 2.7);
    } else {
      // standing in a loose row, far enough apart that the arms don't intersect
      mp.rotation.y = (r() - 0.5) * 0.7;
      mp.position.set(k * 1.75 - 1.2, 0, (k % 2) * 0.7 + (r() - 0.5) * 0.3);
    }
    mp.castShadow = true;
    g.add(mp);
  }
  return g;
};

/** turned-wood sand timer */
const hourglass = (sand: number): Maker => () => {
  const g = new THREE.Group();
  const wood = mat(0x7a4a2a);
  const glass = mat(0xe8f4f8, 0, { transparent: true, opacity: 0.3, depthWrite: false });
  const s = mat(sand);
  part(g, cyl24, wood, [0, 0.12, 0], [1.6, 0.24, 1.6]);
  part(g, cyl24, wood, [0, 2.88, 0], [1.6, 0.24, 1.6]);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    part(g, cyl, wood, [Math.cos(a) * 0.65, 1.5, Math.sin(a) * 0.65], [0.12, 2.6, 0.12]);
  }
  part(g, cone, glass, [0, 2.1, 0], [1, 1.3, 1], [Math.PI, 0, 0]);
  part(g, cone, glass, [0, 0.9, 0], [1, 1.3, 1]);
  part(g, cone, s, [0, 0.62, 0], [0.9, 0.7, 0.9]); // the pile in the bottom bulb
  part(g, cone, s, [0, 2.45, 0], [0.5, 0.35, 0.5], [Math.PI, 0, 0]); // what is left on top
  return g;
};

const coins: Maker = (r) => {
  const g = new THREE.Group();
  const m = mat(0xd9a521, 0x2a1d00);
  const rim = mat(0xa87b14);
  for (let k = 0; k < 7; k++) {
    const spill = k > 4;
    const c = new THREE.Mesh(cyl24, [rim, m, m]);
    c.scale.set(1.1, 0.14, 1.1);
    c.position.set(spill ? r() * 1.5 : 0, 0.07 + (spill ? 0 : k * 0.14), spill ? r() * 1.5 : 0);
    c.castShadow = true;
    g.add(c);
  }
  return g;
};

/** the rulebook lying on the table, slightly turned */
const rulebook = (cover: number, ink: number, emblem: Emblem): Maker => () => {
  const g = new THREE.Group();
  const coverMat = new THREE.MeshLambertMaterial({ map: bookTex(cover, ink, emblem) });
  const pages = mat(0xf2ead6);
  const back = mat(shade(cover, 0.8));
  const b = new THREE.Mesh(bookGeo, [pages, back, coverMat, back, pages, pages]);
  b.position.y = 0.18;
  b.castShadow = true;
  g.add(b);
  return g;
};

/** rolled-up parchment map with one end open */
const scrollMap: Maker = () => {
  const g = new THREE.Group();
  const paper = mat(0xe6d3a8);
  part(g, cyl, paper, [0, 0.35, 0], [0.7, 3, 0.7], [0, 0, Math.PI / 2]);
  part(g, cyl, mat(0x8c2f2f), [0.4, 0.35, 0], [0.75, 0.25, 0.75], [0, 0, Math.PI / 2]);
  const sheet = new THREE.Mesh(mapGeo, new THREE.MeshLambertMaterial({ map: mapTex(), side: THREE.DoubleSide }));
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.set(0, 0.02, 1.1);
  g.add(sheet);
  return g;
};

/** a wooden dice tower with its tray, the game's emblem on the front and a die that just came out */
const diceTower = (wood: number, col: number, ink: number, emblem: Emblem): Maker => (r) => {
  const g = new THREE.Group();
  const w = mat(wood);
  const dw = mat(shade(wood, 0.8));
  part(g, box, w, [0, 1.6, -0.5], [1.4, 3.2, 0.12]);
  for (const s of [-1, 1]) part(g, box, w, [s * 0.7, 1.6, 0], [0.12, 3.2, 1.12]);
  part(g, box, w, [0, 2.15, 0.5], [1.4, 2.1, 0.12]);
  for (let k = 0; k < 4; k++) part(g, box, dw, [(k % 2 ? 1 : -1) * 0.55, 3.3, (k < 2 ? 1 : -1) * 0.42], [0.3, 0.22, 0.28]);
  const face = new THREE.MeshLambertMaterial({ map: tokenTex(col, ink, emblem) });
  part(g, cyl24, [dw, face, dw], [0, 2.3, 0.57], [0.9, 0.04, 0.9], [Math.PI / 2, 0, 0]);
  // the tray in front, with low rims
  part(g, box, dw, [0, 0.05, 1.3], [1.6, 0.1, 1.6]);
  part(g, box, w, [0, 0.15, 2.06], [1.6, 0.3, 0.08]);
  for (const s of [-1, 1]) part(g, box, w, [s * 0.78, 0.15, 1.3], [0.08, 0.3, 1.6]);
  const die = new THREE.Group();
  die.position.set((r() - 0.5) * 0.6, 0.3, 1.45);
  die.rotation.y = r() * 3;
  part(die, box, mat(0xf2ede0), [0, 0, 0], [0.4, 0.4, 0.4]);
  for (const [px, pz] of [[-0.1, -0.1], [0, 0], [0.1, 0.1]]) part(die, cyl, mat(0x1b1b2f), [px, 0.2, pz], [0.07, 0.01, 0.07]);
  g.add(die);
  return g;
};

/** a little rack of potion bottles (alchemy / witch stages) */
const potions = (liquids: number[]): Maker => (r) => {
  const g = new THREE.Group();
  const wood = mat(0x6b4a2e);
  part(g, box, wood, [0, 0.06, 0], [2.0, 0.12, 0.7]);
  part(g, box, wood, [0, 0.4, -0.31], [2.0, 0.7, 0.08]);
  const glass = mat(0xdfeff5, 0, { transparent: true, opacity: 0.35, depthWrite: false });
  const cork = mat(0x9a7046);
  liquids.slice(0, 3).forEach((c, k) => {
    const x = (k - 1) * 0.62;
    const liquid = mat(c, shade(c, 0.35));
    if (k === 1) {
      part(g, cyl, liquid, [x, 0.42, 0], [0.32, 0.55, 0.32]);
      part(g, cyl, glass, [x, 0.5, 0], [0.4, 0.76, 0.4]);
      part(g, cyl, cork, [x, 0.95, 0], [0.22, 0.16, 0.22]);
    } else {
      part(g, sph, liquid, [x, 0.36, 0], [0.42, 0.32, 0.42]);
      part(g, sph, glass, [x, 0.4, 0], [0.52, 0.52, 0.52]);
      part(g, cyl, glass, [x, 0.74, 0], [0.16, 0.28, 0.16]);
      part(g, cyl, cork, [x, 0.92, 0], [0.18, 0.12, 0.18]);
    }
  });
  // one that rolled off the rack
  const c = liquids[liquids.length - 1];
  part(g, sph, mat(c, shade(c, 0.35)), [0.6, 0.2, 0.9], [0.3, 0.3, 0.3]);
  part(g, cyl, glass, [0.85, 0.2, 1.05], [0.12, 0.25, 0.12], [Math.PI / 2, 0, -1.0 + r() * 0.2]);
  return g;
};

/** a lit candle on a brass dish (dark stages) */
const candle =(flameCol = 0xffb703): Maker => (r) => {
  const g = new THREE.Group();
  const brass = mat(0xb08d57);
  part(g, cyl24, brass, [0, 0.08, 0], [1.6, 0.16, 1.6]);
  const h = 1.4 + r() * 1.2;
  part(g, cyl, mat(0xefe6cf), [0, 0.16 + h / 2, 0], [0.55, h, 0.55]);
  part(g, sph, mat(0xefe6cf), [0.28, 0.16 + h * 0.75, 0.05], [0.14, 0.4, 0.14]); // a wax drip
  part(g, cone, mat(flameCol, flameCol), [0, 0.16 + h + 0.25, 0], [0.18, 0.42, 0.18]);
  const handle = new THREE.Mesh(ring, brass);
  handle.position.set(0.95, 0.12, 0);
  handle.rotation.x = Math.PI / 2;
  handle.scale.setScalar(0.6);
  g.add(handle);
  return g;
};

// ───────────────────────── terrain miniatures ─────────────────────────

const broadleaf = (leaf: number, ground: number, trunk = 0x5c3d24): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.3, ground);
  const h = 1.4 + r() * 0.6;
  part(g, cyl, mat(trunk), [0, y + h / 2, 0], [0.32, h, 0.32]);
  const lm = mat(leaf);
  const lm2 = mat(shade(leaf, 1.15));
  part(g, lump, lm, [0, y + h + 0.6, 0], [1.9, 1.6, 1.9], [r(), r(), 0]);
  part(g, lump, lm2, [0.55, y + h + 1.0, 0.2], [1.2, 1.1, 1.2], [r(), r(), 0]);
  part(g, lump, lm, [-0.5, y + h + 0.9, -0.3], [1.1, 1, 1.1], [r(), r(), 0]);
  return g;
};

const stoneWell = (stone: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.4, ground);
  const sm = mat(stone);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    part(g, box, k % 2 ? sm : mat(shade(stone, 0.85)), [Math.cos(a) * 0.75, y + 0.35, Math.sin(a) * 0.75], [0.5, 0.7, 0.3], [0, -a, 0]);
  }
  part(g, cyl24, mat(0x3a5a6a), [0, y + 0.5, 0], [1.2, 0.04, 1.2]);
  const wood = mat(0x6b4a2e);
  part(g, box, wood, [-0.85, y + 1.2, 0], [0.14, 1.6, 0.14]);
  part(g, box, wood, [0.85, y + 1.2, 0], [0.14, 1.6, 0.14]);
  roof(g, mat(0x8c3b2e), [0, y + 2.0, 0], 2.1, 1.3, 0.8);
  return g;
};

const fence = (wood: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.4, ground, 0x2a2420, 0.55);
  const m = mat(wood);
  for (let k = 0; k < 4; k++) part(g, box, m, [k * 0.8 - 1.2, y + 0.55, 0], [0.16, 1.1 + r() * 0.15, 0.16], [0, 0, (r() - 0.5) * 0.12]);
  part(g, box, m, [0, y + 0.85, 0], [2.6, 0.14, 0.08]);
  part(g, box, m, [0, y + 0.45, 0], [2.6, 0.14, 0.08], [0, 0, 0.04]);
  part(g, lump, mat(0xc9a95c), [0.5, y + 0.35, 0.45], [0.8, 0.6, 0.6]); // hay tuft
  return g;
};

const snowPine = (ground = 0xe9eef2): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.2, ground);
  part(g, cyl, mat(0x5c3d24), [0, y + 0.4, 0], [0.3, 0.8, 0.3]);
  const h = 2.4 + r() * 1.2;
  const green = mat(0x2f5544);
  const snow = mat(0xf4f6f8);
  for (let k = 0; k < 3; k++) {
    const s = (1.9 - k * 0.45) * (h / 3.2);
    const ty = y + 0.9 + k * h * 0.26;
    part(g, cone, green, [0, ty, 0], [s, h * 0.38, s]);
    part(g, cone, snow, [0, ty + h * 0.1, 0], [s * 0.7, h * 0.2, s * 0.7]);
  }
  return g;
};

const logCabin = (ground: number, snowy: boolean): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, ground);
  const log = mat(0x7a5232);
  const log2 = mat(0x6b4529);
  for (let k = 0; k < 5; k++) {
    part(g, cyl, k % 2 ? log : log2, [0, y + 0.15 + k * 0.28, 0.75], [0.3, 2.2, 0.3], [0, 0, Math.PI / 2]);
    part(g, cyl, k % 2 ? log : log2, [0, y + 0.15 + k * 0.28, -0.75], [0.3, 2.2, 0.3], [0, 0, Math.PI / 2]);
  }
  part(g, box, log2, [0, y + 0.7, 0], [1.9, 1.4, 1.4]);
  roof(g, mat(snowy ? 0xf4f6f8 : 0x5a3a2a), [0, y + 1.4, 0], 2.4, 1.9, 0.9);
  part(g, box, mat(0x4a3a2a), [0.6, y + 2.0, 0.3], [0.28, 0.7, 0.28]); // chimney
  part(g, box, mat(0xf2c66b, 0x6a4a10), [0.96, y + 0.75, 0], [0.02, 0.35, 0.35]); // lit window
  return g;
};

const iceRocks = (ice: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.3, ground);
  const m = mat(ice, 0, { transparent: true, opacity: 0.9 });
  for (let k = 0; k < 4; k++) {
    const h = 0.8 + r() * 1.6;
    part(g, oct, m, [r() * 1.4 - 0.7, y + h * 0.4, r() * 1.4 - 0.7], [0.6, h, 0.6], [(r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5]);
  }
  return g;
};

/** basalt with thin glowing cracks */
const basalt = (rock: number, glow: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.4, ground);
  const m = mat(rock);
  for (let k = 0; k < 5; k++) {
    const h = 0.8 + r() * 1.8;
    part(g, hex, m, [r() * 1.4 - 0.7, y + h / 2, r() * 1.4 - 0.7], [0.55, h, 0.55], [0, r(), 0]);
  }
  const gm = mat(glow, glow);
  for (let k = 0; k < 3; k++) part(g, box, gm, [r() * 1.6 - 0.8, y + 0.02, r() * 1.6 - 0.8], [0.9, 0.03, 0.06], [0, r() * 3, 0]);
  return g;
};

const ventCone = (rock: number, glow: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, ground);
  const h = 1.8 + r() * 0.6;
  const w = 2.7;
  const rm = mat(rock);
  part(g, frustum9, rm, [0, y + h / 2, 0], [w, h, w]);
  // the crater: a dark rim around a glowing lava pool, just below the lip
  part(g, cyl, mat(shade(rock, 0.6)), [0, y + h + 0.01, 0], [w * 0.36, 0.04, w * 0.36]);
  part(g, cyl, mat(glow, glow), [0, y + h + 0.03, 0], [w * 0.28, 0.04, w * 0.28]);
  // a lava run down the front slope, lying on the surface
  const lava = mat(glow, glow);
  const slope = Math.atan((w * 0.5 - w * 0.1) / h);
  for (let k = 0; k < 2; k++) {
    const t = 0.3 + k * 0.42;
    const rad = w * 0.5 - (w * 0.4) * t;
    part(g, box, lava, [k * 0.1 - 0.04, y + h * t, rad + 0.03], [0.3 - k * 0.08, h * 0.48, 0.05], [-slope, 0, k * 0.12]);
  }
  part(g, cyl, lava, [0.05, y + 0.02, w * 0.5 + 0.12], [0.5, 0.03, 0.35]); // the pool it ends in
  // smoke column rising straight out of the crater
  const smoke = mat(0x8a8480, 0x2a2624, { transparent: true, opacity: 0.6, depthWrite: false });
  part(g, sph, smoke, [0, y + h + 0.35, 0], [0.62, 0.55, 0.62]);
  part(g, sph, smoke, [0.12, y + h + 0.8, 0.05], [0.8, 0.65, 0.8]);
  part(g, sph, smoke, [0.3, y + h + 1.3, 0.1], [0.95, 0.7, 0.9]);
  for (let k = 0; k < 3; k++) part(g, lump, mat(shade(rock, 0.8)), [Math.cos(k * 2.3) * 1.3, y + 0.12, Math.sin(k * 2.3) * 1.1 - 0.2], [0.45, 0.3, 0.4]);
  return g;
};

const charredStump = (ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.1, ground);
  const m = mat(0x2b2522);
  const h = 1 + r() * 1.2;
  part(g, cyl, m, [0, y + h / 2, 0], [0.6, h, 0.6]);
  for (let k = 0; k < 3; k++) {
    const a = r() * Math.PI * 2;
    part(g, cyl, m, [Math.cos(a) * 0.4, y + h * 0.7, Math.sin(a) * 0.4], [0.14, 1, 0.14], [Math.sin(a) * 0.8, 0, Math.cos(a) * 0.8]);
  }
  part(g, box, mat(0xd9480f, 0x9a2a00), [0, y + h + 0.01, 0], [0.4, 0.02, 0.4]);
  return g;
};

const graves = (stone: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, ground, 0x2a2420, 0.7);
  const m = mat(stone);
  const n = 2 + Math.floor(r() * 2);
  for (let k = 0; k < n; k++) {
    const t = new THREE.Group();
    part(t, box, m, [0, 0.55, 0], [0.75, 1.1, 0.22]);
    part(t, cyl, m, [0, 1.1, 0], [0.75, 0.22, 0.75], [Math.PI / 2, 0, 0]);
    part(t, box, mat(shade(stone, 0.7)), [0, 0.75, 0.12], [0.4, 0.06, 0.02]);
    part(t, box, mat(shade(stone, 0.7)), [0, 0.85, 0.12], [0.06, 0.3, 0.02]);
    t.position.set(k * 1 - (n - 1) * 0.5, y, (r() - 0.5) * 0.4);
    t.rotation.set((r() - 0.5) * 0.2, (r() - 0.5) * 0.4, (r() - 0.5) * 0.3);
    g.add(t);
    part(g, sph, mat(shade(ground, 0.85)), [t.position.x, y, t.position.z + 0.42], [0.62, 0.2, 0.72]); // the mound, kept on the base
  }
  return g;
};

const bareTree = (bark: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.2, ground);
  const m = mat(bark);
  const h = 2.6 + r() * 1.2;
  part(g, cone, m, [0, y + h / 2, 0], [0.6, h, 0.6]);
  for (let k = 0; k < 5; k++) {
    const by = y + h * (0.4 + k * 0.11);
    const a = r() * Math.PI * 2;
    const len = 1.2 - k * 0.12;
    part(g, cone, m, [Math.cos(a) * len * 0.45, by + len * 0.3, Math.sin(a) * len * 0.45], [0.16, len, 0.16], [Math.sin(a) * 1, 0, -Math.cos(a) * 1]);
  }
  return g;
};

const ironFence = (lampCol: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.4, ground, 0x2a2420, 0.55);
  const iron = mat(0x2b2b30);
  for (let k = 0; k < 7; k++) {
    part(g, cyl, iron, [k * 0.38 - 1.14, y + 0.6, 0], [0.07, 1.2, 0.07]);
    part(g, cone, iron, [k * 0.38 - 1.14, y + 1.27, 0], [0.12, 0.16, 0.12]);
  }
  part(g, box, iron, [0, y + 1.0, 0], [2.4, 0.06, 0.06]);
  part(g, box, iron, [0, y + 0.3, 0], [2.4, 0.06, 0.06]);
  // lamp post at one end
  part(g, cyl, iron, [1.3, y + 1.1, 0], [0.12, 2.2, 0.12]);
  part(g, box, mat(lampCol, lampCol), [1.3, y + 2.35, 0], [0.32, 0.4, 0.32]);
  part(g, pyr, iron, [1.3, y + 2.65, 0], [0.5, 0.25, 0.5], [0, Math.PI / 4, 0]);
  return g;
};

/** standing stones around a faintly glowing rune slab */
const runeCircle = (stone: number, glow: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.7, ground);
  const m = mat(stone);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    const h = 0.9 + r() * 0.9;
    part(g, box, m, [Math.cos(a) * 1.15, y + h / 2, Math.sin(a) * 1.15], [0.35, h, 0.25], [0, -a, (r() - 0.5) * 0.2]);
  }
  part(g, cyl24, mat(shade(stone, 0.8)), [0, y + 0.08, 0], [1.2, 0.16, 1.2]);
  part(g, cyl24, mat(glow, glow), [0, y + 0.17, 0], [0.7, 0.02, 0.7]);
  return g;
};

const hornSpire = (stone: number, accent: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.2, ground);
  const m = mat(stone);
  const h = 2.6 + r() * 1.4;
  part(g, box, mat(shade(stone, 0.85)), [0, y + 0.25, 0], [1.2, 0.5, 1.2]);
  part(g, pyr, m, [0, y + 0.5 + h / 2, 0], [0.9, h, 0.9], [0, Math.PI / 4, 0]);
  for (const s of [-1, 1]) part(g, cone, mat(0xd8cfc0), [s * 0.45, y + 0.5 + h * 0.62, 0], [0.18, 0.9, 0.18], [0, 0, -s * 0.9]);
  part(g, box, mat(accent, accent), [0, y + 0.5 + h * 0.35, 0.33], [0.12, 0.35, 0.02]);
  return g;
};

const bones = (ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.1, ground);
  const bone = mat(0xd8cfc0);
  const hole = mat(0x2a2420);
  part(g, sph, bone, [0, y + 0.32, 0], [0.7, 0.62, 0.72]);
  part(g, sph, hole, [-0.13, y + 0.36, 0.3], [0.15, 0.15, 0.06]);
  part(g, sph, hole, [0.13, y + 0.36, 0.3], [0.15, 0.15, 0.06]);
  for (let k = 0; k < 4; k++) part(g, cyl, bone, [r() * 1.2 - 0.6, y + 0.08, r() * 1.2 - 0.6], [0.1, 0.8, 0.1], [Math.PI / 2, 0, r() * 3]);
  return g;
};

const cloudStand = (col: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = flightStand(g, 2.4 + r() * 0.8);
  const m = mat(col);
  const m2 = mat(shade(col, 0.88));
  for (let k = 0; k < 5; k++) {
    const s = 0.8 + r() * 0.6;
    part(g, sph, k % 2 ? m : m2, [k * 0.6 - 1.2, y + 0.3 + (k === 2 ? 0.3 : 0), (r() - 0.5) * 0.5], [s * 1.3, s, s]);
  }
  return g;
};

const islandStand = (grass: number, rock: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = flightStand(g, 1.8 + r() * 0.6);
  part(g, cone7, mat(rock), [0, y + 0.1, 0], [2, 1.4, 2], [Math.PI, 0, 0]);
  part(g, cyl7, mat(grass), [0, y + 0.85, 0], [2, 0.18, 2]);
  part(g, cyl, mat(0x6b4a2e), [0.2, y + 1.3, 0], [0.16, 0.8, 0.16]);
  part(g, lump, mat(0x6f9a4a), [0.2, y + 1.85, 0], [0.9, 0.8, 0.9]);
  return g;
};

const windmill = (wall: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.3, ground);
  part(g, taper8, mat(wall), [0, y + 1.1, 0], [1.2, 2.2, 1.2]);
  part(g, cone, mat(0x8c3b2e), [0, y + 2.55, 0], [1.3, 0.7, 1.3]);
  part(g, box, mat(0x2a2420), [0, y + 0.35, 0.58], [0.3, 0.5, 0.04]);
  const hub = new THREE.Group();
  hub.position.set(0, y + 2.0, 0.65);
  hub.rotation.z = r();
  const sail = mat(0xefe6d2);
  for (let k = 0; k < 4; k++) {
    const arm = new THREE.Group();
    arm.rotation.z = (k / 4) * Math.PI * 2;
    part(arm, box, mat(0x6b4a2e), [0, 0.8, 0], [0.08, 1.6, 0.06]);
    part(arm, box, sail, [0.18, 0.95, 0], [0.32, 1.1, 0.02]);
    hub.add(arm);
  }
  g.add(hub);
  return g;
};

const coralReef = (ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.3, ground);
  // a sea fan at the back
  const fan = mat(0xa8506a);
  part(g, cyl, fan, [0.25, y + 0.3, -0.45], [0.1, 0.6, 0.1]);
  part(g, cyl24, fan, [0.25, y + 1.15, -0.45], [1.6, 0.05, 1.3], [Math.PI / 2, 0, 0.1]);
  part(g, cyl24, mat(shade(0xa8506a, 0.75)), [0.25, y + 1.15, -0.43], [1.1, 0.05, 0.85], [Math.PI / 2, 0, 0.1]);
  // brain coral
  part(g, dome, mat(0xd9a07a), [-0.55, y, 0.25], [1.05, 1.3, 0.95]);
  for (let k = 0; k < 3; k++) {
    const groove = new THREE.Mesh(thinRing, mat(shade(0xd9a07a, 0.7)));
    groove.position.set(-0.55, y + 0.12 + k * 0.17, 0.25);
    groove.rotation.x = Math.PI / 2;
    const s = 1.02 * Math.sqrt(1 - Math.pow((0.12 + k * 0.17) / 0.65, 2));
    groove.scale.set(s, s * 0.9, 1);
    g.add(groove);
  }
  // tube sponges and staghorn branches
  const tube = mat(0xe0b450);
  for (let k = 0; k < 3; k++) {
    const h = 0.5 + k * 0.25;
    part(g, cyl, tube, [0.55 + k * 0.22, y + h / 2, 0.35 - k * 0.18], [0.24, h, 0.24]);
    part(g, cyl, mat(0x3a2a1a), [0.55 + k * 0.22, y + h + 0.005, 0.35 - k * 0.18], [0.16, 0.02, 0.16]);
  }
  const stag = mat(0xd9776b);
  for (let k = 0; k < 3; k++) {
    const a = -0.6 + k * 0.6;
    part(g, cyl, stag, [-0.2 + Math.sin(a) * 0.3, y + 0.55, -0.1], [0.14, 1.1, 0.14], [0, 0, a]);
    part(g, sph, stag, [-0.2 + Math.sin(a) * 0.85, y + 0.55 + Math.cos(a) * 0.55, -0.1], [0.18, 0.18, 0.18]);
  }
  part(g, starGeo, mat(0xd9603a), [0.1, y + 0.04, 0.85], [0.5, 0.5, 0.6], [-Math.PI / 2, 0, r()]);
  return g;
};

const sunkChest = (ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.3, ground);
  const wood = mat(0x6b4529);
  const band = mat(0x9a8a5a);
  const c = new THREE.Group();
  part(c, box, wood, [0, 0.35, 0], [1.4, 0.7, 0.9]);
  part(c, halfCyl, wood, [0, 0.7, 0], [0.9, 1.4, 0.9], [0, 0, Math.PI / 2]);
  part(c, box, band, [-0.45, 0.4, 0], [0.1, 0.72, 0.92]);
  part(c, box, band, [0.45, 0.4, 0], [0.1, 0.72, 0.92]);
  part(c, box, mat(0xd9a521, 0x2a1d00), [0, 0.68, 0.1], [1.2, 0.08, 0.6]); // coins inside
  c.position.y = y;
  c.rotation.set(0, 0, 0.12);
  g.add(c);
  part(g, cyl, mat(0x4f7a52), [0.8, y + 0.6, 0.5], [0.1, 1.2, 0.1], [0, 0, -0.2]); // seaweed
  return g;
};

const gearTower = (metal: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.3, ground);
  const m = mat(metal);
  const frame = mat(0x4a4038);
  part(g, box, frame, [-0.7, y + 1.2, 0], [0.18, 2.4, 0.18]);
  part(g, box, frame, [0.7, y + 1.2, 0], [0.18, 2.4, 0.18]);
  part(g, box, frame, [0, y + 2.4, 0], [1.6, 0.18, 0.18]);
  const gear = (x: number, gy: number, s: number, mm: THREE.Material) => {
    part(g, cyl24, mm, [x, gy, 0.15], [s, 0.2, s], [Math.PI / 2, 0, 0]);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      part(g, box, mm, [x + Math.cos(a) * s * 0.55, gy + Math.sin(a) * s * 0.55, 0.15], [s * 0.14, s * 0.14, 0.2], [0, 0, a]);
    }
    part(g, cyl, frame, [x, gy, 0.2], [0.14, 0.3, 0.14], [Math.PI / 2, 0, 0]);
  };
  gear(-0.15, y + 1.5, 1.4, m);
  gear(0.55, y + 0.75, 0.8, mat(shade(metal, 0.8)));
  return g;
};

const crates = (ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.4, ground);
  const wood = mat(0x9a7046);
  const slat = mat(0x6b4a2e);
  const crate = (x: number, cy: number, z: number, s: number, ry: number) => {
    const c = new THREE.Group();
    part(c, box, wood, [0, 0, 0], [s, s, s]);
    part(c, box, slat, [0, 0, s / 2 + 0.01], [s * 1.02, 0.1, 0.02], [0, 0, Math.PI / 4]);
    part(c, box, slat, [s / 2 + 0.01, 0, 0], [0.02, 0.1, s * 1.02], [Math.PI / 4, 0, 0]);
    c.position.set(x, cy + s / 2, z);
    c.rotation.y = ry;
    g.add(c);
  };
  crate(-0.4, y, 0.2, 1, r() * 0.4);
  crate(0.6, y, -0.2, 0.8, r() * 0.6);
  crate(-0.3, y + 1, 0.15, 0.7, r());
  return g;
};

const pipeValve = (metal: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.2, ground);
  const m = mat(metal);
  const h = 1.8 + r() * 0.6;
  const brass = mat(0x8a6a3a);
  // an inverted-U pipe with flanged joints
  part(g, cyl, m, [-0.55, y + h / 2, 0], [0.5, h, 0.5]);
  part(g, cyl, m, [0.55, y + h / 2, 0], [0.5, h, 0.5]);
  part(g, cyl, m, [0, y + h, 0], [0.5, 1.6, 0.5], [0, 0, Math.PI / 2]);
  part(g, sph, m, [-0.55, y + h, 0], [0.5, 0.5, 0.5]);
  part(g, sph, m, [0.55, y + h, 0], [0.5, 0.5, 0.5]);
  for (const [x, fy] of [[-0.55, 0.12], [0.55, 0.12], [-0.55, h * 0.55], [0.55, h * 0.55]]) part(g, cyl, brass, [x, y + fy, 0], [0.66, 0.12, 0.66]);
  // a valve wheel on the front of the top pipe, on its spindle
  part(g, cyl, brass, [0, y + h, 0.4], [0.1, 0.4, 0.1], [Math.PI / 2, 0, 0]);
  const wheel = new THREE.Mesh(ring, mat(0x8c2f2f));
  wheel.position.set(0, y + h, 0.6);
  wheel.scale.setScalar(0.75);
  wheel.castShadow = true;
  g.add(wheel);
  for (let k = 0; k < 2; k++) part(g, box, mat(0x8c2f2f), [0, y + h, 0.6], [0.7, 0.05, 0.05], [0, 0, k * Math.PI / 2 + 0.3]);
  // a pressure gauge, and steam hissing out of a leaky joint
  const dial = new THREE.MeshLambertMaterial({ map: clockTex() });
  part(g, cyl24, [brass, dial, brass], [-0.55, y + h * 0.75, 0.3], [0.42, 0.1, 0.42], [Math.PI / 2, 0, 0]);
  const steam = mat(0xe8e8e8, 0x303030, { transparent: true, opacity: 0.55, depthWrite: false });
  part(g, sph, steam, [0.78, y + h * 0.58, 0.1], [0.3, 0.26, 0.3]);
  part(g, sph, steam, [1.0, y + h * 0.66, 0.15], [0.42, 0.34, 0.4]);
  return g;
};

const toadstools = (cap: number, ground: number, glow = 0): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.25, ground);
  const stem = mat(glow ? 0xcfc6d8 : 0xe6dcc4, glow ? shade(glow, 0.25) : 0);
  const gill = mat(shade(cap, 0.55));
  const spot = mat(0xf2ead6, glow ? shade(glow, 0.5) : 0);
  const sizes = [1.5, 1.0, 0.65];
  const a0 = r() * Math.PI * 2;
  for (let k = 0; k < 3; k++) {
    const h = sizes[k] * (glow ? 1.25 : 1);
    const R = (0.75 + h * 0.35) / 2;
    const H = 0.22 + h * 0.08;
    const p = new THREE.Group();
    part(p, cyl, stem, [0, h / 2, 0], [0.2 + h * 0.08, h, 0.2 + h * 0.08], [0, 0, (k - 1) * 0.08]);
    part(p, cyl24, gill, [0, h - 0.01, 0], [R * 1.9, 0.03, R * 1.9]);
    part(p, dome, mat(k === 1 ? shade(cap, 1.15) : cap, glow ? shade(glow, 0.45) : 0), [0, h, 0], [R * 2, H * 2, R * 2]);
    for (let d = 0; d < 4; d++) {
      const da = d * 1.7 + r();
      const dr = R * (0.25 + 0.5 * (d / 4));
      part(p, sph, spot, [Math.cos(da) * dr, h + H * Math.sqrt(1 - (dr / R) ** 2), Math.sin(da) * dr], [0.13, 0.05, 0.13]);
    }
    const a = a0 + k * 2.2;
    const off = k === 0 ? 0.15 : 0.62;
    p.position.set(Math.cos(a) * off, y, Math.sin(a) * off);
    g.add(p);
  }
  return g;
};

const bog = (water: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.5, ground);
  part(g, cyl24, mat(water, 0, { transparent: true, opacity: 0.9 }), [0.1, y + 0.03, 0.1], [2, 0.04, 1.6]);
  const bub = mat(shade(water, 1.25));
  for (let k = 0; k < 3; k++) part(g, sph, bub, [r() * 1 - 0.4, y + 0.06, r() * 0.8 - 0.3], [0.2, 0.12, 0.2]);
  const reed = mat(0x6b7a3a);
  const tail = mat(0x5a3a22);
  for (let k = 0; k < 6; k++) {
    // each reed is its own little group so the cattail head sits on its own stalk
    const h = 0.8 + r() * 0.9;
    const rd = new THREE.Group();
    rd.position.set(-1 + r() * 0.5, y, -0.6 + r() * 1.2);
    rd.rotation.set((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3);
    part(rd, cyl, reed, [0, h / 2, 0], [0.06, h, 0.06]);
    if (k % 2) part(rd, cyl, tail, [0, h - 0.15, 0], [0.13, 0.36, 0.13]);
    g.add(rd);
  }
  // a half-sunk log across the water
  part(g, cyl, mat(0x4a3a28), [0.35, y + 0.08, 0.15], [0.3, 1.4, 0.3], [0, 0.5, Math.PI / 2]);
  return g;
};

const mangrove = (bark: number, leaf: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.3, ground);
  const m = mat(bark);
  const h = 2.4 + r();
  part(g, cyl, m, [0, y + 0.5 + h / 2, 0], [0.45, h, 0.45]);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + r();
    part(g, cyl, m, [Math.cos(a) * 0.45, y + 0.4, Math.sin(a) * 0.45], [0.14, 1, 0.14], [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7]);
  }
  const lm = mat(leaf);
  part(g, lump, lm, [0, y + h + 0.75, 0], [2.1, 1.0, 2.1], [r(), r(), 0]);
  part(g, lump, mat(shade(leaf, 1.12)), [0.4, y + h + 1.1, 0.2], [1.2, 0.8, 1.2], [r(), r(), 0]);
  // hanging moss, each strand starting inside the canopy
  const moss = mat(shade(leaf, 0.75));
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + r();
    const len = 0.7 + r() * 0.5;
    part(g, box, moss, [Math.cos(a) * 0.62, y + h + 0.45 - len / 2, Math.sin(a) * 0.62], [0.09, len, 0.05], [0, a, 0]);
  }
  return g;
};

const crystals = (col: number, glow: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.2, ground);
  const m = mat(col, glow);
  const m2 = mat(shade(col, 1.2), glow);
  for (let k = 0; k < 5; k++) {
    const h = 0.8 + r() * 1.8;
    part(g, oct, k % 2 ? m : m2, [r() * 1.2 - 0.6, y + h * 0.4, r() * 1.2 - 0.6], [0.45 + r() * 0.25, h, 0.45 + r() * 0.25], [(r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6]);
  }
  part(g, lump, mat(0x4a4448), [0.5, y + 0.2, 0.5], [0.8, 0.5, 0.7]);
  return g;
};

const stoneArch = (stone: number, glow: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.5, ground, 0x2a2420, 0.7);
  const m = mat(stone);
  for (let k = 0; k < 9; k++) {
    const a = (k / 8) * Math.PI;
    part(g, box, k % 2 ? m : mat(shade(stone, 0.85)), [Math.cos(a) * 1.05, y + 0.3 + Math.sin(a) * 1.6, 0], [0.5, 0.55, 0.45], [0, 0, a]);
  }
  part(g, box, m, [-1.05, y + 0.15, 0], [0.55, 0.3, 0.5]);
  part(g, box, m, [1.05, y + 0.15, 0], [0.55, 0.3, 0.5]);
  const veil = new THREE.Mesh(veilGeo, mat(glow, glow, { transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  veil.scale.y = 1.4;
  veil.position.set(0, y + 1.1, 0);
  g.add(veil);
  return g;
};

const shardsStand = (col: number, glow: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = flightStand(g, 2 + r() * 0.8);
  const rock = mat(0x4a4448);
  part(g, lump, rock, [0, y + 0.3, 0], [1.4, 1, 1.3], [r(), r(), r()]);
  const m = mat(col, glow);
  for (let k = 0; k < 3; k++) part(g, oct, m, [r() - 0.5, y + 0.8 + r() * 0.3, r() - 0.5], [0.3, 0.9, 0.3], [r() * 0.6, r() * 3, r() * 0.6]);
  return g;
};

// ───────────────────────── signature miniatures ─────────────────────────
// Every stage gets at least one piece that says "this world" at a glance. Their good side
// faces +z; buildStageProps turns the miniatures roughly towards the camera.

/** a small flame: an outer cone with a hotter, brighter core */
function flame(g: THREE.Object3D, p: [number, number, number], s: number, col: number) {
  part(g, cone, mat(col, col), [p[0], p[1] + s * 0.45, p[2]], [s * 0.55, s * 0.9, s * 0.55]);
  const hot = shade(col, 1.45);
  part(g, cone, mat(hot, hot), [p[0], p[1] + s * 0.3, p[2]], [s * 0.3, s * 0.55, s * 0.3]);
}

/** a crow, standing at p and looking along +z after turning by ry */
function crow(g: THREE.Object3D, p: [number, number, number], ry: number) {
  const c = new THREE.Group();
  c.position.set(...p);
  c.rotation.y = ry;
  const b = mat(0x1e1c22);
  part(c, sph, b, [0, 0.15, 0], [0.26, 0.24, 0.42], [-0.3, 0, 0]);
  part(c, sph, b, [0, 0.3, 0.17], [0.18, 0.18, 0.2]);
  part(c, cone, mat(0x5a5048), [0, 0.29, 0.32], [0.06, 0.16, 0.06], [Math.PI / 2, 0, 0]);
  part(c, box, b, [0, 0.1, -0.26], [0.14, 0.03, 0.24], [0.35, 0, 0]);
  for (const s of [-1, 1]) part(c, cyl, mat(0x4a4038), [s * 0.05, 0.02, 0.02], [0.03, 0.1, 0.03]);
  g.add(c);
}

/** ring of stones, a tepee of logs and a fire */
function campfire(g: THREE.Object3D, p: [number, number, number], s: number, fire = 0xf08c2a) {
  const stone = mat(0x7a746a);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    part(g, lump, stone, [p[0] + Math.cos(a) * 0.42 * s, p[1] + 0.07 * s, p[2] + Math.sin(a) * 0.42 * s], [0.24 * s, 0.17 * s, 0.24 * s], [k, k, 0]);
  }
  const wood = mat(0x5c3d24);
  for (let k = 0; k < 3; k++) part(g, cyl, wood, [p[0], p[1] + 0.2 * s, p[2]], [0.09 * s, 0.6 * s, 0.09 * s], [0, k * 2.1, 0.75]);
  flame(g, [p[0], p[1] + 0.12 * s, p[2]], 0.75 * s, fire);
}

// ── 草原: the goblins' camp (goblins, wolves, orcs and the ogre king come from here) ──
const goblinCamp = (ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.7, ground);
  const hide = mat(0x9a7a55);
  const tx = -0.4;
  const tz = -0.35;
  // hide tent, sewn in bands, with the poles poking out of the smoke hole
  part(g, cone, hide, [tx, y + 0.85, tz], [1.9, 1.7, 1.9], [0, Math.PI / 8, 0]);
  const seam = mat(0x6e5236);
  for (const h of [0.35, 0.8]) {
    const sr = new THREE.Mesh(thinRing, seam);
    const rad = 0.95 * (1 - h / 1.7) * 2;
    sr.position.set(tx, y + h, tz);
    sr.rotation.x = Math.PI / 2;
    sr.scale.set(rad, rad, 2);
    g.add(sr);
  }
  const pole = mat(0x5c3d24);
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1;
    part(g, cyl, pole, [tx + Math.cos(a) * 0.1, y + 1.75, tz + Math.sin(a) * 0.1], [0.06, 0.65, 0.06], [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]);
  }
  // dark doorway on the front
  const alpha = Math.atan(0.95 / 1.7);
  part(g, prism, mat(0x2a1e16), [tx, y + 0.3, tz + 0.95 * (1 - 0.3 / 1.7) * 0.92 + 0.03], [0.85, 0.05, 1.15], [-(Math.PI / 2 + alpha), 0, 0]);
  campfire(g, [0.75, y, 0.55], 1);
  part(g, cyl, mat(0x6b4a2e), [0.75, y + 0.14, 1.15], [0.28, 0.9, 0.28], [0, 0.2, Math.PI / 2]); // a log to sit on
  // crude war banner with a skull
  const bx = 0.95;
  const bz = -0.75;
  part(g, cyl, pole, [bx, y + 1.25, bz], [0.09, 2.5, 0.09]);
  part(g, cyl, pole, [bx + 0.35, y + 2.25, bz], [0.06, 0.8, 0.06], [0, 0, Math.PI / 2]);
  part(g, box, mat(0x8c3a2a), [bx + 0.38, y + 1.85, bz], [0.68, 0.75, 0.03], [0, 0, 0.04]);
  part(g, prism, mat(0x8c3a2a), [bx + 0.38, y + 1.38, bz], [0.78, 0.03, 0.4], [-Math.PI / 2, 0, Math.PI]);
  part(g, sph, mat(0xd8cfc0), [bx, y + 2.62, bz], [0.32, 0.3, 0.34]);
  for (const s of [-1, 1]) part(g, sph, mat(0x2a2420), [bx + s * 0.07, y + 2.64, bz + 0.15], [0.08, 0.08, 0.04]);
  return g;
};

// ── 砂漠 ──
const sphinx = (stone: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.7, ground);
  const m = mat(stone);
  const dm = mat(shade(stone, 0.85));
  const stripe = mat(shade(stone, 0.68));
  part(g, box, dm, [0, y + 0.18, -0.05], [1.45, 0.36, 2.7]);
  const b = y + 0.36;
  // the lion's body lying down, paws stretched out in front
  part(g, box, m, [0, b + 0.35, -0.4], [0.95, 0.7, 1.5]);
  part(g, sph, m, [0, b + 0.42, -0.98], [0.98, 0.8, 0.7]);
  for (const s of [-1, 1]) {
    part(g, box, m, [s * 0.28, b + 0.12, 0.72], [0.28, 0.24, 1.0]);
    part(g, box, dm, [s * 0.28, b + 0.12, 1.23], [0.3, 0.2, 0.04]);
  }
  part(g, box, m, [0, b + 0.72, 0.22], [0.82, 0.8, 0.55]);
  // pharaoh's head with a striped nemes headdress
  part(g, box, stripe, [0, b + 1.33, 0.16], [0.82, 0.58, 0.42]);
  part(g, pyr, stripe, [0, b + 1.75, 0.18], [0.7, 0.32, 0.7], [0, Math.PI / 4, 0]);
  part(g, box, m, [0, b + 1.38, 0.36], [0.46, 0.54, 0.36]);
  for (const s of [-1, 1]) part(g, box, stripe, [s * 0.33, b + 1.02, 0.36], [0.16, 0.62, 0.16]);
  part(g, box, dm, [0, b + 1.36, 0.56], [0.1, 0.16, 0.06]);
  part(g, box, dm, [0, b + 0.98, 0.48], [0.12, 0.3, 0.1]);
  for (const s of [-1, 1]) part(g, box, mat(0x3a3028), [s * 0.11, b + 1.48, 0.545], [0.11, 0.04, 0.02]);
  part(g, cyl, m, [0.5, b + 0.12, -0.55], [0.11, 0.9, 0.11], [Math.PI / 2, 0, 0]);
  part(g, lump, mat(shade(ground, 0.92)), [-0.78, y + 0.2, 0.55], [0.8, 0.45, 1.0]); // sand drifting up the plinth
  return g;
};

const oasisPalm = (ground: number, water = 0x4a8a9a, leaf = 0x5f8a3a): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, ground);
  part(g, cyl24, mat(water, 0, { transparent: true, opacity: 0.9 }), [0.4, y + 0.02, 0.4], [1.6, 0.04, 1.25]);
  const stone = mat(0x9a8a72);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3;
    part(g, lump, stone, [0.4 + Math.cos(a) * 0.82, y + 0.08, 0.4 + Math.sin(a) * 0.66], [0.3, 0.2, 0.26], [k, k, 0]);
  }
  const reed = mat(0x7a8a4a);
  for (let k = 0; k < 4; k++) part(g, cyl, reed, [1.05 + k * 0.08, y + 0.35, -0.15 + (k % 2) * 0.12], [0.05, 0.7, 0.05], [0, 0, (k - 1.5) * 0.15]);
  // a ringed trunk curving out over the water
  const bark = mat(0x8a6a44);
  const bark2 = mat(0x6e5236);
  let px = -0.6;
  let py = y;
  const pz = -0.45;
  for (let k = 0; k < 7; k++) {
    const tilt = 0.12 + k * 0.05;
    const segH = 0.44;
    const cx = px + Math.sin(tilt) * segH / 2;
    const cy = py + Math.cos(tilt) * segH / 2;
    part(g, taper8, k % 2 ? bark : bark2, [cx, cy, pz], [0.36 - k * 0.018, segH + 0.04, 0.36 - k * 0.018], [0, 0, -tilt]);
    px += Math.sin(tilt) * segH;
    py += Math.cos(tilt) * segH;
  }
  const lf = mat(leaf);
  const lf2 = mat(shade(leaf, 0.82));
  for (let k = 0; k < 8; k++) part(g, frondGeo, k % 2 ? lf : lf2, [px, py, pz], [1.55, 1, 1.25], [0, (k / 8) * Math.PI * 2 + 0.2, 0.32]);
  const nut = mat(0x5a4028);
  for (let k = 0; k < 3; k++) part(g, sph, nut, [px + Math.cos(k * 2.1) * 0.13, py - 0.08, pz + Math.sin(k * 2.1) * 0.13], [0.17, 0.19, 0.17]);
  return g;
};

const pyramid = (stone: number, ground: number, cap = 0xd9b44a, door = 0): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.7, ground);
  const cx = -0.2;
  const cz = -0.25;
  part(g, pyr, mat(stone), [cx, y + 1.0, cz], [2.6, 2.0, 2.6], [0, Math.PI / 4, 0]);
  // stone courses: slightly proud bands every few layers
  const course = mat(shade(stone, 0.88));
  for (const h of [0.45, 0.95, 1.4]) {
    const half = 0.92 * (1 - h / 2);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      part(g, box, course, [cx + Math.sin(a) * (half + 0.005), y + h, cz + Math.cos(a) * (half + 0.005)], [half * 2, 0.05, 0.02], [0, a, 0]);
    }
  }
  part(g, pyr, mat(cap, shade(cap, 0.15)), [cx, y + 1.8, cz], [0.56, 0.42, 0.56], [0, Math.PI / 4, 0]);
  // the entrance on the front face, tipped back to the slope
  const slope = Math.atan(0.92 / 2);
  part(g, box, mat(door || 0x2a2420, door), [cx, y + 0.38, cz + 0.92 * (1 - 0.38 / 2) + 0.012], [0.3, 0.42, 0.04], [-slope, 0, 0]);
  // a smaller queen's pyramid beside it
  part(g, pyr, mat(shade(stone, 0.93)), [0.92, y + 0.45, 0.68], [1.0, 0.9, 1.0], [0, Math.PI / 4, 0]);
  part(g, lump, mat(shade(ground, 0.92)), [-0.9, y + 0.12, 0.85], [0.9, 0.3, 0.6]);
  return g;
};

/** the half-buried ribcage of a sand worm */
const wormRibs = (bone: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, ground);
  const m = mat(bone);
  for (let k = 0; k < 5; k++) {
    const x = 0.95 - k * 0.42;
    const s = 0.75 + k * 0.08;
    const rib = new THREE.Mesh(anchorArc, m);
    rib.position.set(x, y - 0.04, 0);
    rib.rotation.set(0, Math.PI / 2, (r() - 0.5) * 0.12);
    rib.scale.set(s * 1.05, s * 1.5, 1);
    rib.castShadow = true;
    g.add(rib);
    part(g, lump, m, [x, y + 0.05, 0], [0.32, 0.22, 0.3], [k, 0, 0]);
  }
  // the skull with a round maw full of teeth
  const sx = -1.1;
  part(g, sph, m, [sx, y + 0.35, 0], [0.75, 0.7, 0.95], [0, 0, 0.25]);
  part(g, cyl24, mat(0x3a3028), [sx - 0.28, y + 0.42, 0], [0.5, 0.06, 0.6], [0, 0, 1.3]);
  const tooth = mat(shade(bone, 1.08));
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    part(g, cone, tooth, [sx - 0.3, y + 0.42 + Math.sin(a) * 0.24, Math.cos(a) * 0.24], [0.07, 0.18, 0.07], [Math.cos(a) * 1.3, 0, Math.PI / 2 + Math.sin(a) * 0.9]);
  }
  part(g, lump, mat(shade(ground, 0.9)), [0.2, y + 0.06, 0.75], [1.4, 0.2, 0.4]); // drifted sand
  return g;
};

const obelisk = (stone: number, ground: number, ink: number, glow = 0): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.3, ground);
  const tex = glyphTex(stone, ink);
  const side = glow
    ? new THREE.MeshLambertMaterial({ map: tex, emissive: glow, emissiveMap: glyphTex(0x000000, 0xffffff), flatShading: true })
    : new THREE.MeshLambertMaterial({ map: tex, flatShading: true });
  const top = mat(stone);
  part(g, box, mat(shade(stone, 0.82)), [0, y + 0.2, 0], [1.2, 0.4, 1.2]);
  part(g, box, mat(shade(stone, 0.92)), [0, y + 0.48, 0], [0.95, 0.16, 0.95]);
  const h = 2.8;
  part(g, obeliskGeo, [side, top, top], [0, y + 0.56 + h / 2, 0], [0.75, h, 0.75], [0, Math.PI / 4, 0]);
  part(g, pyr, mat(0xd9b44a, glow ? shade(glow, 0.4) : 0x1a1000), [0, y + 0.56 + h + 0.2, 0], [0.51, 0.4, 0.51], [0, Math.PI / 4, 0]);
  part(g, box, top, [0.7, y + 0.15, 0.55], [0.45, 0.3, 0.4], [0.1, 0.5, 0.05]); // a fallen block
  return g;
};

// ── 砂漠・極: the pharaoh's night ──
const sarcophagus = (gold: number, blue: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.4, ground);
  const au = mat(gold, shade(gold, 0.12));
  const bl = mat(blue);
  part(g, box, mat(0x6a5e56), [0, y + 0.65, -0.62], [1.3, 1.3, 0.45]); // the block it leans on
  const s = new THREE.Group();
  s.position.set(0, y, 0.05);
  s.rotation.x = -0.2;
  part(s, cyl, au, [0, 1.0, 0], [0.9, 2.0, 0.55]);
  for (const h of [0.3, 0.6, 0.9]) {
    const band = new THREE.Mesh(thinRing, bl);
    band.position.y = h;
    band.rotation.x = Math.PI / 2;
    band.scale.set(0.92, 0.57, 3);
    s.add(band);
  }
  part(s, cyl24, bl, [0, 1.62, 0.02], [1.0, 0.14, 0.6]); // broad collar
  for (const k of [-1, 1]) part(s, box, mat(shade(gold, 0.8)), [0, 1.3, 0.27], [0.75, 0.12, 0.08], [0, 0, k * 0.5]); // crossed arms
  part(s, sph, bl, [0, 2.06, -0.03], [0.92, 0.82, 0.6]); // headdress
  for (const h of [1.85, 2.05, 2.25]) part(s, box, au, [0, h, 0.16], [0.9, 0.04, 0.3]);
  part(s, sph, mat(0xc79a5a), [0, 2.04, 0.2], [0.46, 0.56, 0.3]); // the face
  for (const k of [-1, 1]) part(s, box, mat(0x1b1736), [k * 0.09, 2.1, 0.345], [0.11, 0.04, 0.02]);
  part(s, box, bl, [0, 1.74, 0.25], [0.08, 0.2, 0.06]); // beard
  g.add(s);
  // canopic jars
  const jar = mat(0xd8cfb8);
  for (let k = 0; k < 2; k++) {
    part(g, cyl, jar, [0.85 + k * 0.1, y + 0.25, 0.3 - k * 0.55], [0.32, 0.5, 0.32]);
    part(g, sph, k ? mat(0x6a8a8a) : au, [0.85 + k * 0.1, y + 0.55, 0.3 - k * 0.55], [0.3, 0.3, 0.3]);
  }
  return g;
};

const brazier = (stone: number, fire: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.1, ground);
  const m = mat(stone);
  part(g, box, mat(shade(stone, 0.85)), [0, y + 0.15, 0], [0.95, 0.3, 0.95]);
  part(g, cyl, m, [0, y + 1.0, 0], [0.45, 1.4, 0.45]);
  for (const h of [0.38, 1.66]) part(g, cyl, mat(shade(stone, 0.8)), [0, y + h, 0], [0.62, 0.12, 0.62]);
  const iron = mat(0x3a3430, 0, { side: THREE.DoubleSide });
  part(g, bowlGeo, iron, [0, y + 2.18, 0], [1.3, 0.9, 1.3]);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    part(g, box, iron, [Math.cos(a) * 0.35, y + 1.82, Math.sin(a) * 0.35], [0.06, 0.32, 0.06], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]);
  }
  part(g, cyl24, mat(0x2a1a14, shade(fire, 0.35)), [0, y + 2.12, 0], [1.15, 0.05, 1.15]);
  flame(g, [0, y + 2.12, 0], 1.0, fire);
  flame(g, [0.25, y + 2.12, 0.1], 0.6, fire);
  flame(g, [-0.2, y + 2.12, -0.15], 0.5, fire);
  return g;
};

// ── 氷雪 ──
const snowman: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.3, 0xe9eef2);
  const snow = mat(0xf4f6f8);
  part(g, sph, snow, [0, y + 0.6, 0], [1.4, 1.25, 1.4]);
  part(g, sph, snow, [0, y + 1.5, 0], [1.0, 0.95, 1.0]);
  part(g, sph, snow, [0, y + 2.25, 0], [0.72, 0.7, 0.72]);
  const coal = mat(0x222226);
  for (const s of [-1, 1]) part(g, sph, coal, [s * 0.13, y + 2.35, 0.32], [0.09, 0.09, 0.06]);
  for (let k = 0; k < 5; k++) {
    const a = (k - 2) * 0.32;
    part(g, sph, coal, [Math.sin(a) * 0.2, y + 2.13 - Math.cos(a) * 0.04 + 0.04, 0.32], [0.06, 0.06, 0.05]);
  }
  for (let k = 0; k < 3; k++) part(g, sph, coal, [0, y + 1.32 + k * 0.2, 0.47 - Math.abs(k - 1) * 0.03], [0.1, 0.1, 0.06]);
  part(g, cone, mat(0xe07a2a), [0, y + 2.26, 0.54], [0.12, 0.42, 0.12], [Math.PI / 2, 0, 0]);
  // a knitted scarf and a battered top hat
  const scarf = mat(0xa83232);
  const sc = new THREE.Mesh(ring, scarf);
  sc.position.set(0, y + 1.93, 0);
  sc.rotation.x = Math.PI / 2;
  sc.scale.set(0.72, 0.72, 1.4);
  sc.castShadow = true;
  g.add(sc);
  part(g, box, scarf, [0.22, y + 1.68, 0.36], [0.18, 0.5, 0.06], [0.25, 0, 0.15]);
  part(g, cyl24, coal, [0, y + 2.56, 0], [0.75, 0.05, 0.75]);
  part(g, cyl, coal, [0, y + 2.8, 0], [0.48, 0.48, 0.48]);
  part(g, cyl, scarf, [0, y + 2.62, 0], [0.5, 0.08, 0.5]);
  // stick arms with little twigs
  const stick = mat(0x5c3d24);
  for (const s of [-1, 1]) {
    part(g, cyl, stick, [s * 0.78, y + 1.72, 0], [0.06, 1.0, 0.06], [0, 0, -s * 1.0]);
    part(g, cyl, stick, [s * 1.1, y + 2.02, 0], [0.04, 0.3, 0.04], [0, 0, -s * 0.2]);
  }
  for (let k = 0; k < 3; k++) part(g, sph, snow, [-0.75 + k * 0.22, y + 0.12, 0.8 - (k % 2) * 0.2], [0.26, 0.24, 0.26]);
  return g;
};

const igloo = (ground: number, glow = 0): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, ground);
  const ice = mat(0xeef4f8);
  const line = mat(0xb8cad6);
  const cz = -0.25;
  part(g, dome, ice, [0, y, cz], [2.4, 2.6, 2.4]);
  for (const h of [0.32, 0.64, 0.94, 1.17]) {
    const rr = 1.2 * Math.sqrt(1 - (h / 1.3) ** 2) + 0.005;
    const jr = new THREE.Mesh(thinRing, line);
    jr.position.set(0, y + h, cz);
    jr.rotation.x = Math.PI / 2;
    jr.scale.set(rr * 2, rr * 2, 1);
    g.add(jr);
  }
  // vertical joints between the blocks in each row
  for (let row = 0; row < 3; row++) {
    const h = 0.16 + row * 0.32;
    const rr = 1.2 * Math.sqrt(1 - (h / 1.3) ** 2);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2 + row * 0.35;
      if (Math.sin(a) > 0.82) continue; // the tunnel covers this side
      part(g, box, line, [Math.cos(a) * rr, y + h, cz + Math.sin(a) * rr], [0.03, 0.28, 0.03], [0, -a, 0]);
    }
  }
  // entrance tunnel
  part(g, halfCyl, ice, [0, y, 1.0], [1.1, 0.75, 1.1], [0, Math.PI / 2, Math.PI / 2]);
  part(g, halfCyl, mat(glow || 0x2a3440, glow ? shade(glow, 0.6) : 0), [0, y, 1.38], [0.78, 0.02, 0.78], [0, Math.PI / 2, Math.PI / 2]);
  part(g, cyl, mat(0x6b4a2e), [-1.05, y + 0.5, 0.75], [0.07, 1.0, 0.07], [0.2, 0, 0.25]); // fishing spear
  return g;
};

// ── 氷雪・極: the ice witch's spire and the frost dragon ──
const iceSpire = (ice: number, glow: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.4, ground);
  const m = mat(ice, shade(glow, 0.2), { transparent: true, opacity: 0.88 });
  const m2 = mat(shade(ice, 1.15), shade(glow, 0.2), { transparent: true, opacity: 0.88 });
  part(g, oct, m, [0, y + 1.75, 0], [0.95, 4.1, 0.95], [0, Math.PI / 4, 0]);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.4;
    const h = 1.2 + (k % 2) * 0.7;
    part(g, oct, k % 2 ? m : m2, [Math.cos(a) * 0.55, y + h * 0.4, Math.sin(a) * 0.55], [0.45, h, 0.45], [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]);
  }
  // a glowing window and a floating halo of runes around the tip
  part(g, box, mat(glow, glow), [0, y + 2.0, 0.27], [0.16, 0.3, 0.04], [0.06, 0, 0]);
  const halo = new THREE.Mesh(thinRing, mat(glow, glow));
  halo.position.set(0, y + 3.0, 0);
  halo.rotation.set(Math.PI / 2 + 0.25, 0, 0);
  halo.scale.set(1.2, 1.2, 1.5);
  g.add(halo);
  return g;
};

const dragonSkull = (bone: number, ground: number, eye: number, deco: 'ice' | 'gold'): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.7, ground);
  const m = mat(bone);
  const hole = mat(0x1a1618);
  const s = new THREE.Group();
  s.position.set(0, y - 0.12, -0.1);
  s.rotation.set(0.08, -0.75, 0.1); // three-quarter view, so the long snout and horns read
  part(s, lump, m, [0, 0.62, -0.45], [1.5, 1.15, 1.4]);
  part(s, box, m, [0, 0.5, 0.45], [0.8, 0.5, 1.4]);
  part(s, box, m, [0, 0.7, 0.05], [1.0, 0.24, 0.75]); // brow ridge
  for (const k of [-1, 1]) {
    part(s, sph, hole, [k * 0.36, 0.72, -0.08], [0.32, 0.26, 0.3]);
    part(s, sph, mat(eye, eye), [k * 0.4, 0.72, -0.02], [0.1, 0.1, 0.1]);
    part(s, sph, hole, [k * 0.17, 0.66, 1.08], [0.12, 0.08, 0.1]);
    for (let t = 0; t < 4; t++) part(s, cone, mat(shade(bone, 1.1)), [k * 0.36, 0.17, 0.2 + t * 0.26], [0.09, 0.26, 0.09], [Math.PI, 0, 0]);
    // swept-back horns
    const horn = deco === 'gold' ? mat(0xd9b44a, 0x3a2a00) : m;
    part(s, cone, horn, [k * 0.55, 1.15, -0.75], [0.3, 1.5, 0.3], [-1.05, 0, -k * 0.45]);
    part(s, cone, horn, [k * 0.7, 0.75, -0.85], [0.18, 0.8, 0.18], [-1.3, 0, -k * 0.9]);
  }
  part(s, box, m, [0, 0.06, 0.55], [0.72, 0.16, 1.25], [0.12, 0, 0]); // the lower jaw, sagging open
  g.add(s);
  if (deco === 'ice') {
    const ice = mat(0xc8e4f4, shade(eye, 0.15), { transparent: true, opacity: 0.85 });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.6;
      const h = 0.6 + (k % 2) * 0.5;
      part(g, oct, ice, [Math.cos(a) * 1.25, y + h * 0.35, Math.sin(a) * 1.2], [0.35, h, 0.35], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]);
    }
    part(g, sph, mat(0xf4f6f8), [0.15, y + 1.05, -0.65], [0.9, 0.25, 0.8]); // snow on the crown
  } else {
    const coin = mat(0xd9a521, 0x2a1d00);
    for (let k = 0; k < 7; k++) {
      const a = r() * Math.PI * 2;
      const d = 0.9 + r() * 0.55;
      part(g, cyl, coin, [Math.cos(a) * d, y + 0.03 + (k % 3) * 0.06, Math.sin(a) * d], [0.34, 0.06, 0.34], [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3]);
    }
  }
  return g;
};

// ── 火山 ──
const forgeAnvil = (ground: number, glow: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.5, ground);
  part(g, cyl, mat(0x4a3424), [0, y + 0.3, 0], [1.0, 0.6, 1.0]); // the stump it sits on
  const iron = mat(0x3c3c42);
  const a = y + 0.6;
  part(g, box, iron, [0, a + 0.07, 0], [0.9, 0.14, 0.6]);
  part(g, box, iron, [0, a + 0.3, 0], [0.45, 0.32, 0.36]);
  part(g, box, iron, [-0.05, a + 0.59, 0], [1.15, 0.26, 0.52]);
  part(g, cone, iron, [0.88, a + 0.62, 0], [0.38, 0.65, 0.3], [0, 0, -Math.PI / 2]);
  part(g, box, mat(glow, glow), [0, a + 0.77, 0.04], [0.55, 0.1, 0.2]); // a glowing ingot on the face
  // hammer leaning on the stump, quench bucket and a heap of coals
  const ham = new THREE.Group();
  ham.position.set(-0.7, y, 0.55);
  ham.rotation.set(0.15, 0, 0.35);
  part(ham, cyl, mat(0x6b4a2e), [0, 0.55, 0], [0.08, 1.1, 0.08]);
  part(ham, box, iron, [0, 1.12, 0], [0.38, 0.18, 0.2]);
  g.add(ham);
  part(g, cyl, mat(0x5a3a22), [0.85, y + 0.28, -0.7], [0.6, 0.56, 0.6]);
  part(g, cyl, mat(0x2a3a44), [0.85, y + 0.53, -0.7], [0.5, 0.04, 0.5]);
  for (const h of [0.12, 0.44]) part(g, cyl, iron, [0.85, y + h, -0.7], [0.63, 0.05, 0.63]);
  const coal = mat(0x1e1a18);
  const ember = mat(glow, shade(glow, 0.8));
  for (let k = 0; k < 7; k++) part(g, lump, k % 3 ? coal : ember, [-0.75 + (r() - 0.5) * 0.5, y + 0.1 + (k % 2) * 0.08, -0.65 + (r() - 0.5) * 0.4], [0.25, 0.2, 0.25], [k, k, 0]);
  return g;
};

const lavaBridge = (rock: number, glow: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, ground);
  // built with the flow along z, then turned so the bridge is seen side-on
  const c = new THREE.Group();
  c.rotation.y = Math.PI / 2;
  g.add(c);
  const lava = mat(glow, glow);
  part(c, box, lava, [0, y + 0.02, 0], [0.9, 0.04, 2.7]);
  const bubble = mat(shade(glow, 1.3), glow);
  for (let k = 0; k < 3; k++) part(c, sph, bubble, [(r() - 0.5) * 0.5, y + 0.04, -1 + k * 0.9], [0.18, 0.1, 0.18]);
  const bank = mat(shade(rock, 0.85));
  for (let k = 0; k < 8; k++) {
    const side = k % 2 ? 1 : -1;
    part(c, lump, bank, [side * (0.55 + r() * 0.15), y + 0.1, -1.1 + Math.floor(k / 2) * 0.7], [0.35, 0.25, 0.4], [k, k, 0]);
  }
  // a stone bridge over the flow
  const m = mat(rock);
  for (const s of [-1, 1]) part(c, box, m, [s * 0.95, y + 0.37, 0], [0.5, 0.74, 0.7]);
  const arch = new THREE.Mesh(anchorArc, m);
  arch.position.set(0, y + 0.02, 0);
  arch.scale.set(0.9, 0.95, 7);
  arch.castShadow = true;
  c.add(arch);
  part(c, box, m, [0, y + 0.8, 0], [2.5, 0.16, 0.7]);
  for (const s of [-1, 1]) part(c, box, mat(shade(rock, 1.1)), [0, y + 0.95, s * 0.31], [2.5, 0.16, 0.08]);
  return g;
};

// ── 火山・極 ──
const phoenixStand = (plume: number, glow: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = flightStand(g, 2.3 + r() * 0.3);
  const b = new THREE.Group();
  b.position.y = y + 0.25;
  const m = mat(plume, glow);
  const gold = mat(0xf2b134, 0x8a4a00);
  part(b, sph, m, [0, 0, 0], [0.55, 0.5, 0.9], [-0.35, 0, 0]);
  part(b, sph, m, [0, 0.42, 0.4], [0.34, 0.34, 0.36]);
  part(b, cone, gold, [0, 0.4, 0.66], [0.1, 0.3, 0.1], [Math.PI / 2, 0, 0]);
  for (const k of [-1, 1]) part(b, sph, mat(0x1b1b1f), [k * 0.13, 0.48, 0.52], [0.06, 0.06, 0.04]);
  for (let k = 0; k < 3; k++) part(b, cone, gold, [(k - 1) * 0.08, 0.68, 0.3 - k * 0.04], [0.08, 0.4, 0.08], [-0.6 - k * 0.15, 0, (k - 1) * 0.3]);
  for (const k of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(k * 0.2, 0.15, -0.05);
    w.rotation.set(0, k * -0.3, k * 0.45);
    w.scale.x = k;
    part(w, featherWingGeo, m, [0, 0, 0], [1.5, 1.5, 1]);
    part(w, featherWingGeo, gold, [0.05, 0.04, 0.04], [1.0, 1.0, 1]);
    b.add(w);
  }
  for (let k = 0; k < 3; k++) part(b, frondGeo, k === 1 ? gold : m, [0, -0.05, -0.35], [1.5, 1, 1.2], [0, Math.PI / 2 + (k - 1) * 0.3, 0.1]);
  g.add(b);
  return g;
};

// ── 墓地 ──
const mausoleum = (stone: number, ground: number, light: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.65, ground);
  const m = mat(stone);
  const dm = mat(shade(stone, 0.82));
  part(g, box, dm, [0, y + 0.075, 0], [2.2, 0.15, 2.1]);
  part(g, box, m, [0, y + 0.22, 0.02], [1.95, 0.15, 1.85]);
  part(g, box, m, [0, y + 1.05, -0.15], [1.65, 1.5, 1.35]);
  for (const s of [-1, 1]) {
    part(g, cyl, mat(shade(stone, 1.08)), [s * 0.62, y + 1.05, 0.72], [0.24, 1.5, 0.24]);
    part(g, box, dm, [s * 0.62, y + 0.35, 0.72], [0.34, 0.12, 0.34]);
  }
  part(g, box, dm, [0, y + 1.9, -0.02], [1.9, 0.2, 1.7]);
  const rg = new THREE.Group();
  rg.position.set(0, y + 2.0, -0.02);
  rg.rotation.y = Math.PI / 2;
  roof(rg, m, [0, 0, 0], 1.75, 1.95, 0.6);
  g.add(rg);
  // iron-banded door, with lantern light leaking out
  part(g, box, mat(0x2a2428, light ? shade(light, 0.18) : 0), [0, y + 0.82, 0.53], [0.62, 0.95, 0.04]);
  part(g, box, mat(0x4a4448), [0, y + 0.82, 0.555], [0.62, 0.05, 0.02]);
  part(g, box, mat(light, light), [0.45, y + 1.4, 0.56], [0.14, 0.2, 0.08]);
  // a stone cross on the gable and some ivy
  part(g, box, m, [0, y + 2.85, 0.72], [0.09, 0.5, 0.09]);
  part(g, box, m, [0, y + 2.92, 0.72], [0.32, 0.09, 0.09]);
  const ivy = mat(0x4a5a3a);
  for (let k = 0; k < 4; k++) part(g, lump, ivy, [-0.82, y + 0.5 + k * 0.32, 0.3 - k * 0.2], [0.18, 0.35, 0.3], [k, k, 0]);
  return g;
};

const coffin = (wood: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.45, ground);
  const c = new THREE.Group();
  c.position.y = y;
  c.rotation.y = Math.PI / 2;
  const w = mat(wood);
  part(c, coffinGeo, w, [0, 0, 0], [1, 0.42, 1]);
  part(c, coffinGeo, mat(0x6a2a3a), [0, 0.42, 0.03], [0.82, 0.015, 0.86]); // the faded lining
  const bone = mat(0xd8cfc0);
  part(c, sph, bone, [0, 0.52, -0.62], [0.36, 0.3, 0.4]);
  for (const s of [-1, 1]) part(c, sph, mat(0x2a2420), [s * 0.08, 0.56, -0.45], [0.08, 0.08, 0.04]);
  for (let k = 0; k < 4; k++) part(c, cyl, bone, [0, 0.45, -0.2 + k * 0.12], [0.04, 0.42 - Math.abs(k - 1.5) * 0.06, 0.04], [0, 0, Math.PI / 2]);
  part(c, cyl, bone, [0.32, 0.5, 0.2], [0.05, 0.45, 0.05], [0.9, 0, 0.6]); // a hand over the side
  // the lid, propped against the far side
  part(c, coffinGeo, mat(shade(wood, 0.85)), [0.6, 0.05, 0], [1, 0.1, 1], [0, 0, 1.15]);
  g.add(c);
  const wax = mat(0xefe6cf);
  for (const s of [-1, 1]) {
    part(g, cyl, wax, [s * 0.95, y + 0.25, 0.65], [0.18, 0.5, 0.18]);
    flame(g, [s * 0.95, y + 0.5, 0.65], 0.25, 0xffb703);
  }
  return g;
};

// ── 墓地・極 ──
const reaperScythe = (ground: number, glow: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.3, ground);
  part(g, lump, mat(shade(ground, 0.8)), [0, y + 0.1, 0], [1.6, 0.5, 1.4]);
  const bone = mat(0xd8cfc0);
  const hole = mat(0x2a2420);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.3;
    const sx = Math.cos(a) * 0.55;
    const sz = Math.sin(a) * 0.45 + 0.1;
    part(g, sph, bone, [sx, y + 0.3, sz], [0.32, 0.28, 0.34], [0, a, 0]);
    for (const s of [-1, 1]) part(g, sph, hole, [sx + s * 0.07, y + 0.33, sz + 0.15], [0.07, 0.07, 0.04]);
  }
  const sc = new THREE.Group();
  sc.position.set(-0.1, y + 0.1, -0.1);
  sc.rotation.z = 0.12;
  part(sc, cyl, mat(0x2a2024), [0, 1.6, 0], [0.09, 3.2, 0.09]);
  part(sc, cyl, mat(0x2a2024), [0.12, 1.5, 0], [0.06, 0.35, 0.06], [0, 0, Math.PI / 2]);
  part(sc, bladeGeo, mat(0x9aa0a8), [0, 3.1, 0], [1, 1, 1], [0, 0, -0.05]);
  // a lantern hanging from the blade
  part(sc, cyl, mat(0x2b2b30), [0.6, 2.75, 0], [0.02, 0.5, 0.02]);
  part(sc, box, mat(glow, glow), [0.6, 2.4, 0], [0.18, 0.24, 0.18]);
  part(sc, pyr, mat(0x2b2b30), [0.6, 2.57, 0], [0.26, 0.12, 0.26], [0, Math.PI / 4, 0]);
  g.add(sc);
  crow(g, [-0.42, y + 3.25, -0.1], 0.6);
  return g;
};

// ── 魔界 ──
const demonAltar = (stone: number, accent: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.7, ground);
  const m = mat(stone);
  part(g, hex, mat(shade(stone, 0.8)), [0, y + 0.1, 0], [2.9, 0.2, 2.9]);
  part(g, hex, m, [0, y + 0.3, -0.1], [2.2, 0.2, 2.2]);
  const glowM = mat(accent, accent);
  const rr = new THREE.Mesh(thinRing, glowM);
  rr.position.set(0, y + 0.205, 0);
  rr.rotation.x = Math.PI / 2;
  rr.scale.set(2.5, 2.5, 1);
  g.add(rr);
  part(g, box, m, [0, y + 0.75, -0.25], [1.3, 0.7, 0.75]);
  part(g, box, mat(shade(stone, 1.15)), [0, y + 1.16, -0.25], [1.55, 0.14, 0.92]);
  part(g, box, glowM, [0, y + 0.75, 0.13], [0.45, 0.32, 0.02]);
  const bone = mat(0xd8cfc0);
  for (const s of [-1, 1]) part(g, cone, bone, [s * 0.68, y + 1.48, -0.55], [0.17, 0.6, 0.17], [0.15, 0, -s * 0.4]);
  part(g, sph, bone, [0, y + 1.38, -0.32], [0.34, 0.3, 0.36]);
  for (const s of [-1, 1]) part(g, sph, mat(accent, accent), [s * 0.07, y + 1.4, -0.16], [0.07, 0.07, 0.04]);
  // two braziers flanking the steps
  const iron = mat(0x2a2428, 0, { side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    part(g, cyl, m, [s * 1.0, y + 0.65, 0.6], [0.3, 0.7, 0.3]);
    part(g, bowlGeo, iron, [s * 1.0, y + 1.12, 0.6], [0.6, 0.4, 0.6]);
    part(g, cyl24, mat(0x1a1214, shade(accent, 0.3)), [s * 1.0, y + 1.09, 0.6], [0.52, 0.04, 0.52]);
    flame(g, [s * 1.0, y + 1.09, 0.6], 0.6, accent);
  }
  return g;
};

/** a shadow knight's greatsword driven into a rock, his shield and helm beside it */
const shadowSword = (steel: number, accent: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.45, ground);
  part(g, lump, mat(0x3a3440), [0.05, y + 0.25, -0.15], [1.3, 0.75, 1.1], [0.3, 0.6, 0]);
  const st = mat(steel);
  const sw = new THREE.Group();
  sw.position.set(0.05, y + 0.35, -0.1);
  sw.rotation.z = 0.07;
  part(sw, box, st, [0, 0.95, 0], [0.24, 1.9, 0.06]);
  part(sw, box, mat(shade(steel, 0.6)), [0, 1.0, 0.035], [0.05, 1.6, 0.01]);
  part(sw, box, st, [0, 1.95, 0], [0.95, 0.12, 0.16]);
  for (const s of [-1, 1]) part(sw, cone, st, [s * 0.55, 2.0, 0], [0.1, 0.25, 0.1], [0, 0, -s * 0.9]);
  part(sw, cyl, mat(0x2a2024), [0, 2.26, 0], [0.1, 0.5, 0.1]);
  part(sw, oct, mat(accent, accent), [0, 2.6, 0], [0.22, 0.28, 0.22]);
  g.add(sw);
  const sh = new THREE.Group();
  sh.position.set(-0.62, y + 0.68, 0.5);
  sh.rotation.set(-0.35, 0.45, 0.12);
  part(sh, shieldGeo, mat(shade(steel, 0.75)), [0, 0, 0], [0.85, 0.85, 1]);
  part(sh, oct, mat(accent, accent), [0, 0.05, 0.08], [0.22, 0.34, 0.06]);
  g.add(sh);
  const helm = new THREE.Group();
  helm.position.set(0.72, y + 0.24, 0.55);
  helm.rotation.set(0.2, -0.5, 0.25);
  part(helm, sph, st, [0, 0, 0], [0.55, 0.52, 0.6]);
  part(helm, box, mat(0x0e0c10), [0, 0.02, 0.28], [0.36, 0.06, 0.04]);
  for (const s of [-1, 1]) part(helm, cone, mat(0x2a2024), [s * 0.25, 0.25, -0.05], [0.08, 0.35, 0.08], [0, 0, -s * 0.6]);
  g.add(helm);
  return g;
};

// ── 魔界・極 ──
const voidEyeStand = (iris: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = flightStand(g, 2.0 + r() * 0.4);
  const e = new THREE.Group();
  e.position.y = y + 0.72;
  e.rotation.x = 0.25;
  part(e, sph, mat(0xd8ccd4), [0, 0, 0], [1.5, 1.5, 1.5]);
  part(e, cyl24, mat(iris, shade(iris, 0.5)), [0, 0, 0.64], [0.85, 0.08, 0.85], [Math.PI / 2, 0, 0]);
  part(e, box, mat(0x0a0610), [0, 0, 0.69], [0.12, 0.55, 0.04]);
  // fleshy lids and spines around it
  const lid = mat(0x3a2236);
  part(e, dome, lid, [0, 0.12, -0.05], [1.62, 1.1, 1.62], [-0.45, 0, 0]);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    part(e, cone, mat(0x2a1a2a), [Math.cos(a) * 0.62, Math.sin(a) * 0.62, -0.35], [0.14, 0.6, 0.14], [0, 0, a - Math.PI / 2]);
  }
  for (let k = 0; k < 3; k++) part(e, cone, mat(0x2a1a2a), [(k - 1) * 0.3, -0.75, -0.1], [0.12, 0.6, 0.12], [0, 0, Math.PI + (k - 1) * 0.3]);
  g.add(e);
  return g;
};

// ── 天空 ──
const skyGate = (stone: number, cloud: number, gold: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, cloud, 0x5a6a80);
  const puff = mat(0xf8f8f4);
  const puff2 = mat(0xe4e8ee);
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    const s = 0.55 + (k % 3) * 0.12;
    part(g, sph, k % 2 ? puff : puff2, [Math.cos(a) * 1.3, y + 0.12, Math.sin(a) * 1.25], [s * 1.3, s * 0.7, s]);
  }
  const m = mat(stone);
  const dm = mat(shade(stone, 0.88));
  part(g, box, dm, [0, y + 0.14, -0.1], [2.3, 0.28, 1.2]);
  part(g, box, dm, [0, y + 0.07, 0.68], [1.4, 0.14, 0.4]);
  for (const s of [-1, 1]) {
    part(g, box, dm, [s * 0.82, y + 0.36, -0.1], [0.5, 0.16, 0.5]);
    part(g, cyl, m, [s * 0.82, y + 1.45, -0.1], [0.36, 2.1, 0.36]);
    part(g, box, dm, [s * 0.82, y + 2.56, -0.1], [0.52, 0.14, 0.52]);
  }
  part(g, box, m, [0, y + 2.76, -0.1], [2.3, 0.28, 0.62]);
  const rg = new THREE.Group();
  rg.position.set(0, y + 2.9, -0.1);
  rg.rotation.y = Math.PI / 2;
  roof(rg, m, [0, 0, 0], 0.66, 2.4, 0.5);
  g.add(rg);
  part(g, cyl24, mat(gold, shade(gold, 0.35)), [0, y + 3.06, 0.22], [0.36, 0.05, 0.36], [Math.PI / 2, 0, 0]);
  // clouds curling round the column feet
  for (const s of [-1, 1]) part(g, sph, puff, [s * 0.95, y + 0.45, 0.25], [0.7, 0.4, 0.5]);
  return g;
};

const rocNest = (rock: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.5, shade(rock, 0.8));
  part(g, lump, mat(rock), [0, y + 0.4, 0], [2.3, 1.0, 2.0], [0.2, 0.4, 0]);
  part(g, lump, mat(shade(rock, 0.9)), [0.1, y + 0.85, -0.05], [1.7, 0.6, 1.5], [0, 1.2, 0.1]);
  const ny = y + 1.12;
  const twig = mat(0x7a5a3a);
  const twig2 = mat(0x5c4028);
  part(g, cyl24, twig2, [0, ny + 0.05, 0], [1.2, 0.12, 1.2]);
  for (let row = 0; row < 2; row++) {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + row * 0.26;
      const rad = 0.6 + row * 0.06;
      const t = part(g, cyl, k % 2 ? twig : twig2, [Math.cos(a) * rad, ny + 0.1 + row * 0.13, Math.sin(a) * rad], [0.08, 0.75, 0.08], [Math.PI / 2 + (r() - 0.5) * 0.4, -a, 0]);
      t.rotation.order = 'YXZ';
    }
  }
  const egg = mat(0xe8dfc8);
  for (let k = 0; k < 3; k++) part(g, sph, egg, [Math.cos(k * 2.1) * 0.22, ny + 0.32, Math.sin(k * 2.1) * 0.22], [0.34, 0.44, 0.34], [(k - 1) * 0.3, 0, 0.2]);
  part(g, frondGeo, mat(0x8a6a4a), [-0.7, y + 0.6, 0.85], [1.4, 1, 1.4], [-0.2, -0.4, 0.5]); // a dropped feather
  return g;
};

const gargoyle = (stone: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.25, ground);
  const m = mat(stone);
  const dm = mat(shade(stone, 0.85));
  part(g, box, dm, [0, y + 0.6, 0], [1.05, 1.2, 1.05]);
  part(g, box, m, [0, y + 1.275, 0], [1.25, 0.15, 1.25]);
  const f = new THREE.Group();
  f.position.y = y + 1.35;
  part(f, sph, m, [0, 0.3, -0.1], [0.8, 0.55, 0.7]);
  part(f, sph, m, [0, 0.75, 0.05], [0.66, 0.8, 0.58], [0.35, 0, 0]);
  part(f, sph, m, [0, 1.22, 0.24], [0.44, 0.42, 0.46]);
  part(f, box, m, [0, 1.16, 0.48], [0.26, 0.18, 0.24]);
  for (const s of [-1, 1]) {
    part(f, sph, mat(0x2a2420), [s * 0.1, 1.28, 0.44], [0.08, 0.06, 0.04]);
    part(f, cone, dm, [s * 0.14, 1.5, 0.12], [0.1, 0.36, 0.1], [-0.5, 0, -s * 0.3]);
    part(f, cyl, m, [s * 0.28, 0.42, 0.34], [0.14, 0.6, 0.14], [-0.25, 0, 0]);
    part(f, box, dm, [s * 0.28, 0.08, 0.48], [0.2, 0.08, 0.2]);
    part(f, sph, m, [s * 0.36, 0.12, 0.0], [0.3, 0.24, 0.45]);
    const w = new THREE.Group();
    w.position.set(s * 0.22, 0.95, -0.2);
    w.rotation.set(-0.2, s * 0.6, s * 0.5);
    w.scale.x = s;
    part(w, batWingGeo, dm, [0, 0, 0], [1.1, 1.1, 1]);
    f.add(w);
  }
  part(f, cyl, m, [0, 0.15, -0.55], [0.1, 0.6, 0.1], [1.2, 0, 0]); // tail
  g.add(f);
  return g;
};

const stormStand: Maker = (r) => {
  const g = new THREE.Group();
  const y = flightStand(g, 2.6 + r() * 0.4);
  const m = mat(0x6a6e7a);
  const m2 = mat(0x565a66);
  for (let k = 0; k < 6; k++) {
    const s = 0.75 + (k % 3) * 0.2;
    part(g, sph, k % 2 ? m : m2, [k * 0.5 - 1.25, y + 0.35 + (k === 2 || k === 3 ? 0.3 : 0), ((k % 2) - 0.5) * 0.4], [s * 1.25, s * 0.9, s]);
  }
  part(g, boltGeo, mat(0xf2d24a, 0xc09a20), [0.55, y - 0.55, 0.3], [0.8, 1.4, 1], [0, 0, 0.15]);
  return g;
};

// ── 天空・極 ──
const airshipStand = (hull: number, envelope: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = flightStand(g, 2.5 + r() * 0.3);
  const env = mat(envelope);
  const band = mat(0x8c3b2e);
  part(g, sph, env, [0, y + 1.15, 0], [3.2, 1.25, 1.25]);
  for (const x of [-0.85, 0, 0.85]) {
    const rr = 0.625 * Math.sqrt(1 - (x / 1.6) ** 2) + 0.01;
    const b = new THREE.Mesh(thinRing, band);
    b.position.set(x, y + 1.15, 0);
    b.rotation.y = Math.PI / 2;
    b.scale.set(rr * 2, rr * 2, 2);
    g.add(b);
  }
  const wood = mat(hull);
  for (const [sy, sz] of [[0.75, 0.04], [0.04, 0.75]]) part(g, box, mat(shade(envelope, 0.85)), [-1.45, y + 1.15, 0], [0.6, sy, sz]);
  // gondola hanging on ropes
  part(g, box, wood, [0, y + 0.18, 0], [1.3, 0.3, 0.5]);
  part(g, box, mat(shade(hull, 1.2)), [0, y + 0.36, 0], [1.36, 0.06, 0.56]);
  const rope = mat(0x4a3a2a);
  for (const sx of [-0.5, 0.5]) for (const sz of [-0.2, 0.2]) part(g, cyl, rope, [sx * 1.1, y + 0.65, sz * 1.2], [0.025, 0.65, 0.025], [sz * 0.3, 0, -sx * 0.25]);
  const prop = new THREE.Group();
  prop.position.set(-0.78, y + 0.2, 0);
  prop.rotation.x = r();
  part(prop, cyl, mat(0x3a3a40), [0.05, 0, 0], [0.1, 0.2, 0.1], [0, 0, Math.PI / 2]);
  for (let k = 0; k < 2; k++) part(prop, box, wood, [0, 0, 0], [0.04, 0.7, 0.1], [k * Math.PI / 2, 0, 0]);
  g.add(prop);
  part(g, box, mat(0xe0b84a), [0.85, y + 0.55, 0], [0.03, 0.3, 0.02]);
  part(g, prism, mat(0xe0b84a), [0.95, y + 0.63, 0], [0.25, 0.02, 0.2], [-Math.PI / 2, 0, -Math.PI / 2]);
  return g;
};

// ── 深海 ──
const divingHelmet = (ground: number, metal = 0xb87333): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.45, ground);
  const cu = mat(metal);
  const brass = mat(0xc9a54a);
  const glass = mat(0x1e3a44, 0x061418);
  const h = new THREE.Group();
  h.position.set(0, y - 0.05, -0.05);
  h.rotation.set(0.08, 0, 0.14);
  part(h, cyl24, cu, [0, 0.2, 0], [1.7, 0.36, 1.5]);
  part(h, cyl24, brass, [0, 0.42, 0], [1.3, 0.12, 1.3]);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    part(h, sph, brass, [Math.cos(a) * 0.78, 0.4, Math.sin(a) * 0.7], [0.1, 0.1, 0.1]);
  }
  part(h, sph, cu, [0, 1.05, 0], [1.4, 1.4, 1.4]);
  // front window with its grille, side ports and a top port
  part(h, cyl24, brass, [0, 1.0, 0.64], [0.68, 0.16, 0.68], [Math.PI / 2, 0, 0]);
  part(h, cyl24, glass, [0, 1.0, 0.66], [0.52, 0.17, 0.52], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) part(h, box, brass, [s * 0.1, 1.0, 0.76], [0.04, 0.5, 0.04]);
  for (const s of [-1, 1]) {
    part(h, cyl24, brass, [s * 0.64, 1.0, 0], [0.45, 0.14, 0.45], [0, 0, Math.PI / 2]);
    part(h, cyl24, glass, [s * 0.66, 1.0, 0], [0.33, 0.15, 0.33], [0, 0, Math.PI / 2]);
  }
  part(h, cyl24, brass, [0, 1.65, 0.25], [0.3, 0.14, 0.3], [0.4, 0, 0]);
  part(h, cyl, mat(0x3a3a3a), [0.05, 0.75, -0.95], [0.16, 1.0, 0.16], [-0.9, 0, 0.1]); // air hose
  g.add(h);
  const weed = mat(0x4f7a52);
  for (let k = 0; k < 3; k++) {
    const sx = -0.95 + k * 0.15;
    part(g, box, weed, [sx, y + 0.35, 0.5 + k * 0.1], [0.08, 0.7, 0.03], [0, k, 0.15 - k * 0.15]);
    part(g, box, weed, [sx - 0.05, y + 0.9, 0.5 + k * 0.1], [0.07, 0.5, 0.03], [0, k, -0.25 + k * 0.15]);
  }
  part(g, starGeo, mat(0xd9603a), [0.85, y + 0.04, 0.7], [0.5, 0.5, 0.6], [-Math.PI / 2, 0, r()]);
  part(g, dome, mat(0xe8d8c8), [0.6, y, 0.95], [0.32, 0.18, 0.28]);
  return g;
};

const shipwreck = (ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.7, ground);
  // the hull is an open trough, so its inside must render too
  const wood = mat(0x5a4030, 0, { side: THREE.DoubleSide });
  const plank = mat(0x3e2c20);
  const hull = new THREE.Group();
  hull.position.set(0, y + 0.6, 0);
  hull.rotation.set(0.05, 0.1, 0.16);
  part(hull, halfCyl, wood, [0, 0, 0], [1.0, 2.5, 1.4], [0, 0, -Math.PI / 2]);
  // what is left of the deck: the bow half planked over, a few loose boards towards the stern
  const deck = mat(0x7a5a3e);
  part(hull, box, deck, [-0.62, -0.02, 0], [1.25, 0.05, 1.36]);
  for (let k = 0; k < 3; k++) part(hull, box, deck, [0.15 + k * 0.32, -0.02 - k * 0.04, (k - 1) * 0.35], [0.22, 0.04, 0.9 - k * 0.15], [0, (k - 1) * 0.25, 0.05]);
  for (const hy of [-0.12, -0.28]) {
    const hw = 0.7 * Math.sqrt(1 - (hy / 0.5) ** 2);
    for (const s of [-1, 1]) part(hull, box, plank, [0, hy, s * (hw + 0.005)], [2.45, 0.04, 0.02]);
  }
  // ribs sticking up from the broken stern
  for (let k = 0; k < 2; k++) {
    const rib = new THREE.Mesh(anchorArc, wood);
    rib.position.set(1.3 + k * 0.25, 0.25 - k * 0.08, 0);
    rib.rotation.set(0, Math.PI / 2, Math.PI);
    rib.scale.set(1.15, 0.95 - k * 0.2, 1);
    rib.castShadow = true;
    hull.add(rib);
  }
  // the broken mast with a torn sail and a crow's nest
  const mg = new THREE.Group();
  mg.position.set(-0.35, 0, 0);
  mg.rotation.set(0.1, 0, 0.3);
  part(mg, cyl, wood, [0, 1.3, 0], [0.16, 2.6, 0.16]);
  part(mg, box, wood, [0, 2.05, 0], [0.08, 0.08, 1.6]);
  const cloth = mat(0xcfc2a0, 0, { side: THREE.DoubleSide });
  part(mg, box, cloth, [0.05, 1.6, -0.35], [0.02, 0.85, 0.7]);
  part(mg, box, cloth, [0.05, 1.75, 0.42], [0.02, 0.55, 0.5]);
  part(mg, cyl, wood, [0, 2.45, 0], [0.42, 0.22, 0.42]);
  hull.add(mg);
  g.add(hull);
  const weed = mat(0x4f7a52);
  for (let k = 0; k < 3; k++) part(g, box, weed, [-0.8 + k * 0.6, y + 0.3, 0.85], [0.07, 0.6, 0.03], [0, k, 0.2 - k * 0.2]);
  return g;
};

const jellyStand = (bell: number, glow: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = flightStand(g, 2.6 + r() * 0.4);
  const m = mat(bell, glow, { transparent: true, opacity: 0.78, depthWrite: false });
  const b = y + 0.1;
  part(g, sph, mat(shade(bell, 1.25), shade(glow, 1.6)), [0, b + 0.25, 0], [0.7, 0.45, 0.7]);
  part(g, dome, m, [0, b, 0], [1.7, 1.4, 1.7]);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    part(g, sph, m, [Math.cos(a) * 0.82, b, Math.sin(a) * 0.82], [0.24, 0.12, 0.24]);
  }
  const t = mat(shade(bell, 0.9), glow, { transparent: true, opacity: 0.7, depthWrite: false });
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3;
    const tx = Math.cos(a) * 0.55;
    const tz = Math.sin(a) * 0.55;
    part(g, cyl, t, [tx, b - 0.45, tz], [0.05, 0.9, 0.05], [Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15]);
    part(g, cyl, t, [tx * 1.15, b - 1.25, tz * 1.15], [0.04, 0.75, 0.04], [-Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2]);
  }
  for (let k = 0; k < 3; k++) part(g, box, t, [Math.cos(k * 2.1) * 0.18, b - 0.6, Math.sin(k * 2.1) * 0.18], [0.14, 1.2, 0.03], [0, k * 2.1, 0.1]);
  return g;
};

// ── 深海・極 ──
const giantClam = (shell: number, pearl: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.45, ground);
  const sm = mat(shell, 0, { side: THREE.DoubleSide });
  const lip = mat(shade(shell, 1.25));
  part(g, dome, sm, [0, y + 0.42, 0], [2.3, 0.9, 1.8], [Math.PI, 0, 0]);
  const lr = new THREE.Mesh(thinRing, lip);
  lr.position.set(0, y + 0.42, 0);
  lr.rotation.x = Math.PI / 2;
  lr.scale.set(2.3, 1.8, 3);
  g.add(lr);
  part(g, cyl24, mat(0x7a5a8a), [0, y + 0.4, 0], [2.0, 0.04, 1.5]); // the mantle
  const lid = new THREE.Group();
  lid.position.set(0, y + 0.42, -0.85);
  lid.rotation.x = -0.95;
  part(lid, dome, sm, [0, 0, 0.88], [2.3, 0.85, 1.8]);
  const lr2 = new THREE.Mesh(thinRing, lip);
  lr2.position.set(0, 0, 0.88);
  lr2.rotation.x = Math.PI / 2;
  lr2.scale.set(2.3, 1.8, 3);
  lid.add(lr2);
  g.add(lid);
  part(g, sph, mat(pearl, shade(pearl, 0.4)), [0, y + 0.62, 0.1], [0.46, 0.46, 0.46]);
  return g;
};

const krakenArms = (skin: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.7, ground);
  const m = mat(skin);
  const suck = mat(shade(skin, 1.4));
  const arms: [typeof tentacleA, number, number, number, number][] = [
    [tentacleA, -0.5, -0.35, 0.3, 1.1],
    [tentacleB, 0.6, 0.25, 2.8, 0.9],
    [tentacleB, -0.2, 0.85, -1.3, 0.62],
    [tentacleA, 0.75, -0.65, 3.6, 0.68],
  ];
  for (const [tt, x, z, ry, s] of arms) {
    const t = new THREE.Group();
    t.position.set(x, y, z);
    t.rotation.y = ry;
    t.scale.setScalar(s);
    const mesh = new THREE.Mesh(tt.geo, m);
    mesh.castShadow = true;
    t.add(mesh);
    for (let k = 1; k <= 5; k++) {
      const u = 0.15 + k * 0.13;
      const p = tt.curve.getPointAt(u);
      const rad = tt.r0 + (tt.r1 - tt.r0) * u;
      part(t, sph, suck, [p.x, p.y, p.z + rad * 0.85], [rad * 0.7, rad * 0.7, rad * 0.35]);
    }
    g.add(t);
    part(g, lump, mat(shade(ground, 0.75)), [x, y + 0.05, z], [0.7 * s, 0.25, 0.7 * s]); // churned sand
  }
  part(g, cyl, mat(0x8a8f86), [0.2, y + 0.18, 1.1], [0.38, 0.9, 0.38], [Math.PI / 2, 0, 1.1]); // a toppled column drum
  return g;
};

// ── 機械 ──
const steamBoiler = (metal: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, ground);
  const iron = mat(metal);
  const brass = mat(0xb08a3e);
  const dark = mat(0x2b2620);
  for (const x of [-0.5, 0.6]) part(g, box, dark, [x, y + 0.22, 0], [0.25, 0.44, 1.05]);
  part(g, cyl24, iron, [0.1, y + 0.95, 0], [1.3, 1.9, 1.3], [0, 0, Math.PI / 2]);
  part(g, dome, iron, [1.05, y + 0.95, 0], [1.3, 0.5, 1.3], [0, 0, -Math.PI / 2]);
  for (const x of [-0.45, 0.15, 0.75]) {
    const band = new THREE.Mesh(thinRing, brass);
    band.position.set(x, y + 0.95, 0);
    band.rotation.y = Math.PI / 2;
    band.scale.set(1.32, 1.32, 2);
    g.add(band);
  }
  // firebox with a glowing door, and the chimney
  part(g, box, dark, [-1.1, y + 0.55, 0], [0.5, 1.1, 1.0]);
  part(g, box, mat(0xf08c2a, 0xd0601a), [-1.1, y + 0.4, 0.51], [0.3, 0.24, 0.03]);
  part(g, cyl, dark, [-1.1, y + 1.85, 0], [0.32, 1.5, 0.32]);
  part(g, cyl, brass, [-1.1, y + 2.62, 0], [0.44, 0.1, 0.44]);
  const smoke = mat(0x8a8480, 0x202020, { transparent: true, opacity: 0.55, depthWrite: false });
  part(g, sph, smoke, [-1.05, y + 2.95, 0], [0.5, 0.42, 0.5]);
  part(g, sph, smoke, [-0.9, y + 3.35, 0.05], [0.66, 0.5, 0.62]);
  // pressure gauge, whistle and a puff from the safety valve
  part(g, cyl, brass, [0.2, y + 1.65, 0.25], [0.06, 0.2, 0.06]);
  part(g, cyl24, [brass, new THREE.MeshLambertMaterial({ map: clockTex() }), brass], [0.2, y + 1.82, 0.3], [0.42, 0.08, 0.42], [1.1, 0, 0]);
  part(g, cyl, brass, [0.7, y + 1.75, 0], [0.12, 0.3, 0.12]);
  part(g, sph, mat(0xeeeeee, 0x303030, { transparent: true, opacity: 0.55, depthWrite: false }), [0.75, y + 2.05, 0], [0.3, 0.26, 0.3]);
  for (let k = 0; k < 4; k++) part(g, lump, mat(0x1e1c1c), [-0.6 + (k % 2) * 0.2, y + 0.1, 0.9 + (k > 1 ? 0.15 : 0)], [0.25, 0.18, 0.25], [k, k, 0]);
  return g;
};

const clockTower = (wall: number, roofCol: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.3, ground);
  const w = mat(wall);
  const dw = mat(shade(wall, 0.8));
  const brass = mat(0xb08a3e);
  part(g, box, dw, [0, y + 0.15, 0], [1.5, 0.3, 1.5]);
  part(g, box, w, [0, y + 1.3, 0], [1.05, 2.0, 1.05]);
  for (const h of [1.0, 2.3]) part(g, box, dw, [0, y + h, 0], [1.15, 0.1, 1.15]);
  part(g, box, mat(0x2a2420), [0, y + 0.65, 0.53], [0.4, 0.65, 0.02]);
  part(g, box, mat(0x2a2420), [0, y + 1.65, 0.53], [0.2, 0.35, 0.02]);
  part(g, box, w, [0, y + 2.8, 0], [1.35, 1.0, 1.35]);
  const face = new THREE.MeshLambertMaterial({ map: clockTex() });
  const dirs: [number, number, number, number, number][] = [
    [0, 0, 0.68, Math.PI / 2, 0],
    [0, 0, -0.68, -Math.PI / 2, 0],
    [0.68, 0, 0, 0, -Math.PI / 2],
    [-0.68, 0, 0, 0, Math.PI / 2],
  ];
  for (const [x, , z, rx, rz] of dirs) part(g, cyl24, [brass, face, brass], [x, y + 2.8, z], [0.78, 0.06, 0.78], [rx, 0, rz]);
  part(g, pyr, mat(roofCol), [0, y + 3.95, 0], [2.0, 1.3, 2.0], [0, Math.PI / 4, 0]);
  part(g, cyl, brass, [0, y + 4.75, 0], [0.06, 0.5, 0.06]);
  part(g, sph, brass, [0, y + 5.0, 0], [0.16, 0.16, 0.16]);
  // a big exposed gear on the side of the shaft
  const gx = 0.55;
  part(g, cyl24, brass, [gx, y + 1.65, 0], [0.7, 0.08, 0.7], [0, 0, Math.PI / 2]);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    part(g, box, brass, [gx, y + 1.65 + Math.sin(a) * 0.38, Math.cos(a) * 0.38], [0.08, 0.12, 0.12], [a, 0, 0]);
  }
  return g;
};

const cannon = (metal: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.45, ground);
  const wood = mat(0x6b4a2e);
  const iron = mat(metal);
  for (const s of [-1, 1]) part(g, box, wood, [s * 0.3, y + 0.55, -0.1], [0.12, 0.5, 1.2]);
  part(g, box, wood, [0, y + 0.38, -0.1], [0.6, 0.14, 1.1]);
  part(g, box, wood, [0, y + 0.2, -0.85], [0.32, 0.12, 0.9], [-0.3, 0, 0]);
  for (const s of [-1, 1]) {
    part(g, cyl24, wood, [s * 0.44, y + 0.45, 0.15], [0.9, 0.1, 0.9], [0, 0, Math.PI / 2]);
    const rim = new THREE.Mesh(thinRing, iron);
    rim.position.set(s * 0.44, y + 0.45, 0.15);
    rim.rotation.y = Math.PI / 2;
    rim.scale.set(0.9, 0.9, 3);
    g.add(rim);
    for (let k = 0; k < 3; k++) part(g, box, mat(shade(0x6b4a2e, 0.75)), [s * 0.5, y + 0.45, 0.15], [0.02, 0.8, 0.06], [k * Math.PI / 3, 0, 0]);
  }
  const bar = new THREE.Group();
  bar.position.set(0, y + 0.85, 0.05);
  bar.rotation.x = 1.3;
  part(bar, taper8, iron, [0, 0.45, 0], [0.42, 1.8, 0.42]);
  part(bar, cyl, iron, [0, 1.32, 0], [0.42, 0.12, 0.42]);
  part(bar, cyl, mat(0x111111), [0, 1.39, 0], [0.26, 0.02, 0.26]);
  part(bar, sph, iron, [0, -0.5, 0], [0.24, 0.24, 0.24]);
  g.add(bar);
  const ball = mat(0x2a2a2e);
  for (const [bx, by, bz] of [[0.85, 0.15, -0.45], [1.1, 0.15, -0.3], [0.95, 0.15, -0.72], [0.97, 0.38, -0.49]]) part(g, sph, ball, [bx, y + by, bz], [0.3, 0.3, 0.3]);
  part(g, cyl, wood, [-0.9, y + 0.28, -0.45], [0.45, 0.56, 0.45]);
  for (const h of [0.1, 0.46]) part(g, cyl, iron, [-0.9, y + h, -0.45], [0.48, 0.05, 0.48]);
  return g;
};

// ── 機械・極 ──
const teslaCoil = (metal: number, glow: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.25, ground);
  const m = mat(metal);
  part(g, hex, mat(shade(metal, 0.7)), [0, y + 0.18, 0], [1.4, 0.36, 1.4]);
  part(g, cyl, mat(0xd8d0c0), [0, y + 1.3, 0], [0.42, 1.9, 0.42]);
  const copper = mat(0xb87333);
  for (let k = 0; k < 10; k++) {
    const c = new THREE.Mesh(thinRing, copper);
    c.position.set(0, y + 0.55 + k * 0.16, 0);
    c.rotation.x = Math.PI / 2;
    c.scale.set(0.48, 0.48, 2);
    g.add(c);
  }
  const top = new THREE.Mesh(ring, m);
  top.position.set(0, y + 2.35, 0);
  top.rotation.x = Math.PI / 2;
  top.scale.set(1.5, 1.5, 1.5);
  top.castShadow = true;
  g.add(top);
  part(g, sph, mat(glow, glow), [0, y + 2.45, 0], [0.5, 0.5, 0.5]);
  const arc = mat(shade(glow, 1.3), glow);
  part(g, boltGeo, arc, [0.75, y + 2.25, 0.1], [0.35, 0.5, 0.5], [0, 0, 1.0]);
  part(g, boltGeo, arc, [-0.7, y + 2.1, -0.2], [0.3, 0.45, 0.5], [0, 0.5, -2.2]);
  for (const s of [-1, 1]) {
    part(g, cyl, m, [s * 0.65, y + 0.6, 0.25], [0.12, 0.5, 0.12]);
    part(g, sph, m, [s * 0.65, y + 0.9, 0.25], [0.22, 0.22, 0.22]);
  }
  return g;
};

const robotHead = (metal: number, eye: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, ground);
  const m = mat(metal);
  const dm = mat(shade(metal, 0.7));
  const h = new THREE.Group();
  h.position.set(-0.05, y + 0.5, -0.1);
  h.rotation.set(0.15, 0.2, -0.22);
  part(h, box, m, [0, 0, 0], [1.6, 1.3, 1.4]);
  part(h, box, dm, [0, -0.05, 0.71], [1.3, 0.95, 0.04]);
  for (const s of [-1, 1]) {
    part(h, cyl24, mat(0x1a1a20), [s * 0.33, 0.15, 0.72], [0.48, 0.06, 0.48], [Math.PI / 2, 0, 0]);
    part(h, cyl24, mat(eye, eye), [s * 0.33, 0.15, 0.74], [0.34, 0.06, 0.34], [Math.PI / 2, 0, 0]);
    part(h, cyl, dm, [s * 0.85, 0.05, 0], [0.45, 0.16, 0.45], [0, 0, Math.PI / 2]);
  }
  for (let k = 0; k < 4; k++) part(h, box, mat(0x1a1a20), [-0.27 + k * 0.18, -0.32, 0.74], [0.08, 0.26, 0.03]);
  part(h, cyl, dm, [0.4, 0.95, 0], [0.05, 0.6, 0.05]);
  part(h, sph, mat(eye, eye), [0.4, 1.27, 0], [0.14, 0.14, 0.14]);
  for (let k = 0; k < 4; k++) part(h, sph, dm, [-0.6 + k * 0.4, 0.66, 0.55], [0.08, 0.06, 0.08]);
  g.add(h);
  // scrap around it: plates and a loose gear
  for (let k = 0; k < 4; k++) part(g, box, k % 2 ? m : dm, [-1.0 + k * 0.6, y + 0.06, 0.95 - (k % 2) * 0.25], [0.5, 0.06, 0.35], [0.1, k, 0.15]);
  const brass = mat(0xb08a3e);
  part(g, cyl24, brass, [0.95, y + 0.05, -0.75], [0.6, 0.08, 0.6]);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    part(g, box, brass, [0.95 + Math.cos(a) * 0.33, y + 0.05, -0.75 + Math.sin(a) * 0.33], [0.12, 0.08, 0.1], [0, -a, 0]);
  }
  return g;
};

// ── 毒沼 ──
const witchHut = (wood: number, roofCol: number, light: number, ground: number, water: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.7, ground);
  part(g, cyl24, mat(water, 0, { transparent: true, opacity: 0.9 }), [0, y + 0.02, 0.1], [2.6, 0.04, 2.3]);
  const w = mat(wood);
  const dw = mat(shade(wood, 0.75));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(g, cyl, dw, [sx * 0.55, y + 0.6, sz * 0.45], [0.13, 1.25, 0.13], [sz * 0.05, 0, sx * 0.05]);
  part(g, box, w, [0, y + 1.22, 0], [1.6, 0.12, 1.4], [0, 0, 0.04]);
  const hut = new THREE.Group();
  hut.position.set(0, y + 1.28, -0.1);
  hut.rotation.z = -0.07;
  part(hut, box, w, [0, 0.5, 0], [1.2, 1.0, 1.0]);
  for (let k = 0; k < 4; k++) part(hut, box, dw, [-0.45 + k * 0.3, 0.5, 0.505], [0.03, 1.0, 0.02]);
  const rg = new THREE.Group();
  rg.position.set(0, 1.0, 0);
  rg.rotation.z = 0.08;
  roof(rg, mat(roofCol), [0, 0, 0], 1.6, 1.35, 0.95);
  hut.add(rg);
  part(hut, box, mat(0x4a3a30), [0.4, 1.45, -0.2], [0.24, 0.8, 0.24], [0, 0, 0.15]);
  part(hut, box, mat(light, light), [-0.3, 0.55, 0.51], [0.3, 0.3, 0.03]);
  part(hut, box, dw, [-0.3, 0.55, 0.53], [0.32, 0.03, 0.02]);
  part(hut, box, dw, [-0.3, 0.55, 0.53], [0.03, 0.32, 0.02]);
  part(hut, box, mat(0x2a2018), [0.3, 0.33, 0.51], [0.32, 0.62, 0.03]);
  g.add(hut);
  const smoke = mat(light, shade(light, 0.3), { transparent: true, opacity: 0.45, depthWrite: false });
  part(g, sph, smoke, [0.45, y + 3.05, -0.3], [0.4, 0.34, 0.4]);
  part(g, sph, smoke, [0.6, y + 3.4, -0.32], [0.55, 0.42, 0.5]);
  // a ladder up to the door and a broom
  const lad = new THREE.Group();
  lad.position.set(0.3, y, 0.95);
  lad.rotation.x = -0.32;
  for (const s of [-1, 1]) part(lad, cyl, dw, [s * 0.18, 0.65, 0], [0.06, 1.3, 0.06]);
  for (let k = 0; k < 4; k++) part(lad, box, dw, [0, 0.2 + k * 0.3, 0], [0.36, 0.04, 0.05]);
  g.add(lad);
  part(g, cyl, mat(0x7a5a3a), [-0.75, y + 1.75, 0.45], [0.05, 1.0, 0.05], [0, 0, 0.3]);
  part(g, cone, mat(0xb09a5a), [-0.9, y + 1.32, 0.45], [0.22, 0.4, 0.22], [0, 0, 0.3]);
  return g;
};

const lilyPond = (water: number, ground: number, frogCol: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.5, ground);
  part(g, cyl24, mat(water, 0, { transparent: true, opacity: 0.9 }), [0, y + 0.02, 0.05], [2.5, 0.04, 2.1]);
  const pad = mat(0x5a7a3a);
  const pad2 = mat(0x6e8a44);
  const pads: [number, number, number][] = [[0.1, 0.15, 1.0], [-0.7, -0.35, 0.65], [0.75, -0.4, 0.55], [-0.45, 0.6, 0.5], [0.7, 0.55, 0.45]];
  pads.forEach(([px, pz, s], k) => part(g, lilyGeo, k % 2 ? pad : pad2, [px, y + 0.05, pz], [s, 0.03, s], [0, r() * 6, 0]));
  // a water lily flower
  const petal = mat(0xe0a8c0);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    part(g, cone, petal, [-0.7 + Math.cos(a) * 0.08, y + 0.14, -0.35 + Math.sin(a) * 0.08], [0.1, 0.22, 0.06], [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]);
  }
  part(g, sph, mat(0xe8c84a), [-0.7, y + 0.12, -0.35], [0.1, 0.08, 0.1]);
  // the poison frog sitting on the big pad
  const f = new THREE.Group();
  f.position.set(0.1, y + 0.065, 0.15);
  const fm = mat(frogCol);
  part(f, sph, fm, [0, 0.2, 0], [0.7, 0.42, 0.8], [-0.2, 0, 0]);
  part(f, sph, mat(shade(frogCol, 1.3)), [0, 0.13, 0.18], [0.5, 0.25, 0.45]);
  for (const s of [-1, 1]) {
    part(f, sph, fm, [s * 0.17, 0.4, 0.22], [0.2, 0.2, 0.2]);
    part(f, sph, mat(0x1a1a14), [s * 0.19, 0.42, 0.3], [0.09, 0.09, 0.06]);
    part(f, sph, fm, [s * 0.34, 0.1, -0.15], [0.26, 0.18, 0.5]);
    part(f, cyl, fm, [s * 0.2, 0.08, 0.3], [0.08, 0.2, 0.08], [0.4, 0, s * 0.2]);
  }
  for (let k = 0; k < 3; k++) part(f, sph, mat(0x1e2a14), [(k - 1) * 0.15, 0.4, -0.08 + (k % 2) * 0.1], [0.1, 0.03, 0.1]);
  g.add(f);
  const reed = mat(0x6b7a3a);
  for (let k = 0; k < 4; k++) part(g, cyl, reed, [-1.05 + k * 0.1, y + 0.45, 0.35 + (k % 2) * 0.12], [0.05, 0.9, 0.05], [0, 0, (k - 1.5) * 0.12]);
  return g;
};

const swampTotem = (wood: number, ground: number, glow: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.15, ground);
  part(g, lump, mat(shade(ground, 0.8)), [0, y + 0.08, 0], [1.0, 0.35, 0.9]);
  const w = mat(wood);
  part(g, cyl, w, [0, y + 1.3, 0], [0.24, 2.6, 0.24], [0, 0, 0.05]);
  part(g, box, w, [0.06, y + 2.05, 0], [1.4, 0.1, 0.1]);
  const bone = mat(0xd8cfc0);
  part(g, sph, bone, [0.07, y + 2.72, 0], [0.55, 0.5, 0.6]);
  part(g, box, bone, [0.07, y + 2.47, 0.12], [0.36, 0.14, 0.3]);
  for (const s of [-1, 1]) {
    part(g, sph, mat(0x1a1612), [0.07 + s * 0.12, y + 2.75, 0.24], [0.14, 0.14, 0.08]);
    part(g, sph, mat(glow, glow), [0.07 + s * 0.12, y + 2.75, 0.26], [0.06, 0.06, 0.04]);
    part(g, cone, bone, [0.07 + s * 0.3, y + 3.0, -0.05], [0.1, 0.45, 0.1], [0, 0, -s * 0.7]);
  }
  // charms hanging from the crossbar
  const str = mat(0x3a3028);
  for (const [x, len] of [[-0.55, 0.55], [-0.25, 0.35], [0.4, 0.45], [0.65, 0.6]]) {
    part(g, cyl, str, [x + 0.06, y + 2.0 - len / 2, 0], [0.02, len, 0.02]);
    if (x < 0) part(g, cyl, bone, [x + 0.06, y + 2.0 - len, 0], [0.06, 0.25, 0.06], [0, 0, Math.PI / 2]);
    else part(g, sph, mat(glow, shade(glow, 0.5), { transparent: true, opacity: 0.85 }), [x + 0.06, y + 1.95 - len, 0], [0.16, 0.2, 0.16]);
  }
  for (let k = 0; k < 3; k++) part(g, dome, mat(0x9a7a5a), [-0.55 + k * 0.2, y + 0.12, 0.5 - k * 0.1], [0.28 - k * 0.04, 0.16, 0.28 - k * 0.04]);
  return g;
};

// ── 毒沼・極 ──
const hydraNecks = (skin: number, eye: number, ground: number, water: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.7, ground);
  part(g, cyl24, mat(water, 0, { transparent: true, opacity: 0.9 }), [0, y + 0.02, 0], [2.8, 0.04, 2.6]);
  const m = mat(skin);
  const belly = mat(shade(skin, 1.3));
  const eyeM = mat(eye, eye);
  const fwd = new THREE.Vector3(0, 0, 1);
  const necks: [number, number, number, number][] = [[-0.6, -0.3, 0.5, 1.0], [0.55, -0.45, -0.45, 1.15], [0.05, 0.5, 0.15, 0.78]];
  for (const [x, z, ry, s] of necks) {
    const n = new THREE.Group();
    n.position.set(x, y, z);
    n.rotation.y = ry;
    n.scale.setScalar(s);
    const mesh = new THREE.Mesh(serpentNeck.geo, m);
    mesh.castShadow = true;
    n.add(mesh);
    const h = new THREE.Group();
    h.position.copy(serpentNeck.tip);
    h.quaternion.setFromUnitVectors(fwd, serpentNeck.dir.clone().setY(serpentNeck.dir.y * 0.3).normalize());
    part(h, box, m, [0, 0.04, 0.2], [0.42, 0.3, 0.62]);
    part(h, box, belly, [0, -0.14, 0.24], [0.34, 0.1, 0.55], [0.25, 0, 0]);
    for (const sd of [-1, 1]) {
      part(h, sph, eyeM, [sd * 0.17, 0.12, 0.25], [0.09, 0.09, 0.09]);
      part(h, cone, mat(0x2a2a1e), [sd * 0.14, 0.24, -0.08], [0.08, 0.35, 0.08], [-1.1, 0, -sd * 0.3]);
      part(h, cone, mat(0xe8e0c8), [sd * 0.12, -0.12, 0.44], [0.04, 0.12, 0.04], [Math.PI, 0, 0]);
    }
    n.add(h);
    g.add(n);
    const rip = new THREE.Mesh(thinRing, mat(shade(water, 1.3)));
    rip.position.set(x, y + 0.05, z);
    rip.rotation.x = Math.PI / 2;
    rip.scale.set(0.9 * s, 0.9 * s, 1);
    g.add(rip);
  }
  return g;
};

// ── 混沌 ──
const orrery = (brass: number, ground: number, sun: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.55, ground);
  const b = mat(brass);
  part(g, cyl24, b, [0, y + 0.08, 0], [1.0, 0.16, 1.0]);
  part(g, taper8, b, [0, y + 0.85, 0], [0.22, 1.4, 0.22]);
  const hy = y + 1.6;
  part(g, cyl, mat(shade(brass, 0.8)), [0, hy, 0], [0.3, 0.12, 0.3]);
  part(g, sph, mat(sun, sun), [0, hy + 0.28, 0], [0.55, 0.55, 0.55]);
  const radii = [0.6, 0.95, 1.3];
  const cols = [0x8aa0c0, 0xc0704a, 0xd9c08a];
  const sizes = [0.2, 0.26, 0.32];
  radii.forEach((rad, k) => {
    const a = r() * Math.PI * 2;
    const ay = hy - 0.02 - k * 0.06;
    part(g, box, b, [Math.cos(a) * rad / 2, ay, Math.sin(a) * rad / 2], [rad, 0.04, 0.05], [0, -a, 0]);
    const post = 0.18 + k * 0.05;
    part(g, cyl, b, [Math.cos(a) * rad, ay + post / 2, Math.sin(a) * rad], [0.04, post, 0.04]);
    part(g, sph, mat(cols[k]), [Math.cos(a) * rad, ay + post + sizes[k] / 2, Math.sin(a) * rad], [sizes[k], sizes[k], sizes[k]]);
    const orbit = new THREE.Mesh(thinRing, b);
    orbit.position.set(0, ay, 0);
    orbit.rotation.x = Math.PI / 2;
    orbit.scale.set(rad * 2, rad * 2, 1);
    g.add(orbit);
    if (k === 2) {
      const sat = new THREE.Mesh(thinRing, mat(0xc9b07a));
      sat.position.set(Math.cos(a) * rad, ay + post + sizes[k] / 2, Math.sin(a) * rad);
      sat.rotation.set(Math.PI / 2 + 0.4, 0, 0.2);
      sat.scale.set(0.6, 0.6, 2);
      g.add(sat);
    }
  });
  return g;
};

const telescope = (brass: number, wood: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.3, ground);
  const w = mat(wood);
  const b = mat(brass);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.5;
    part(g, cyl, w, [Math.cos(a) * 0.4, y + 0.88, Math.sin(a) * 0.4], [0.08, 1.85, 0.08], [-Math.sin(a) * 0.43, 0, Math.cos(a) * 0.43]);
  }
  part(g, cyl, b, [0, y + 1.78, 0], [0.22, 0.14, 0.22]);
  const t = new THREE.Group();
  t.position.set(0, y + 1.88, 0);
  t.rotation.z = -0.95;
  part(t, cyl, b, [0, 0.3, 0], [0.28, 1.9, 0.28]);
  part(t, cyl, b, [0, 1.15, 0], [0.38, 0.4, 0.38]);
  part(t, cyl, mat(0x1e2a3a, 0x0a1420), [0, 1.36, 0], [0.3, 0.02, 0.3]);
  part(t, cyl, b, [0, -0.75, 0], [0.13, 0.3, 0.13]);
  for (const h of [-0.3, 0.55]) part(t, cyl, w, [0, h, 0], [0.32, 0.1, 0.32]);
  g.add(t);
  // a little celestial globe on the ground
  part(g, cyl, b, [-0.75, y + 0.15, 0.55], [0.3, 0.3, 0.3]);
  part(g, sph, mat(0x2a3a6a), [-0.75, y + 0.5, 0.55], [0.45, 0.45, 0.45]);
  const mer = new THREE.Mesh(thinRing, b);
  mer.position.set(-0.75, y + 0.5, 0.55);
  mer.rotation.z = 0.4;
  mer.scale.set(0.55, 0.55, 2);
  g.add(mer);
  return g;
};

// ── 混沌・極 ──
const armillary = (gold: number, ground: number, glow: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.35, ground);
  const au = mat(gold, shade(gold, 0.15));
  part(g, cyl24, au, [0, y + 0.08, 0], [1.0, 0.16, 1.0]);
  part(g, taper8, au, [0, y + 0.6, 0], [0.24, 0.9, 0.24]);
  const cy = y + 1.95;
  const cradle = new THREE.Mesh(anchorArc, au);
  cradle.position.set(0, cy, 0);
  cradle.rotation.z = Math.PI;
  cradle.scale.set(1.75, 1.75, 0.6);
  g.add(cradle);
  const sph3 = new THREE.Group();
  sph3.position.set(0, cy, 0);
  sph3.rotation.z = 0.41;
  const ringAt = (rx: number, ry: number, s: number) => {
    const m = new THREE.Mesh(thinRing, au);
    m.rotation.set(rx, ry, 0);
    m.scale.set(s, s, 2.5);
    m.castShadow = true;
    sph3.add(m);
  };
  ringAt(0, 0, 1.8);
  ringAt(0, Math.PI / 2, 1.8);
  ringAt(Math.PI / 2, 0, 1.8);
  ringAt(Math.PI / 2 + 0.41, 0, 1.7);
  part(sph3, cyl, au, [0, 0, 0], [0.04, 2.2, 0.04]);
  part(sph3, sph, mat(glow, glow), [0, 0, 0], [0.4, 0.4, 0.4]);
  g.add(sph3);
  return g;
};

const monolithStand = (stone: number, glow: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = flightStand(g, 1.6 + r() * 0.3);
  const side = new THREE.MeshLambertMaterial({ map: glyphTex(stone, shade(stone, 1.4)), emissive: glow, emissiveMap: glyphTex(0x000000, 0xffffff), flatShading: true });
  const top = mat(stone);
  const m = new THREE.Group();
  m.position.y = y + 1.25;
  m.rotation.set(0.08, 0, 0.12);
  part(m, obeliskGeo, [side, top, top], [0, 0, 0], [0.8, 2.6, 0.8], [0, Math.PI / 4, 0]);
  part(m, pyr, top, [0, 1.48, 0], [0.54, 0.36, 0.54], [0, Math.PI / 4, 0]);
  // a gilded ring passing through it, with shards riding on it
  const orbit = new THREE.Mesh(thinRing, mat(glow, shade(glow, 0.4)));
  orbit.rotation.set(Math.PI / 2 + 0.3, 0, 0);
  orbit.scale.set(2.0, 2.0, 2.5);
  m.add(orbit);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.4;
    part(m, oct, mat(glow, shade(glow, 0.4)), [Math.cos(a) * 1.0, Math.sin(a) * 1.0 * Math.sin(0.3), Math.sin(a) * 1.0 * Math.cos(0.3)], [0.18, 0.3, 0.18]);
  }
  g.add(m);
  return g;
};

// ── ハロウィン: scarecrow with a jack-o'-lantern head ──
const scarecrow: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.2, 0x5a4a32);
  const wood = mat(0x6b4a2e);
  part(g, cyl, wood, [0, y + 1.4, 0], [0.14, 2.8, 0.14]);
  part(g, cyl, wood, [0, y + 2.1, 0], [0.1, 1.9, 0.1], [0, 0, Math.PI / 2]);
  const shirt = mat(0x5a3a5a);
  const straw = mat(0xd9b45a);
  part(g, box, shirt, [0, y + 1.8, 0], [0.75, 0.85, 0.36]);
  part(g, box, mat(0x8a6a3a), [0.18, y + 1.65, 0.19], [0.22, 0.22, 0.02]);
  for (const s of [-1, 1]) {
    part(g, box, shirt, [s * 0.62, y + 2.08, 0], [0.55, 0.26, 0.3]);
    part(g, cone, straw, [s * 0.98, y + 2.08, 0], [0.2, 0.28, 0.2], [0, 0, -s * Math.PI / 2]);
  }
  for (let k = 0; k < 3; k++) part(g, cone, straw, [(k - 1) * 0.22, y + 1.28, 0], [0.18, 0.3, 0.18], [Math.PI, 0, (k - 1) * 0.3]);
  const s = 0.7;
  const hy = y + 2.32;
  const body = mat(0xd9772a);
  for (let l = 0; l < 5; l++) part(g, sph, body, [Math.cos(l * 1.26) * s * 0.18, hy + s * 0.4, Math.sin(l * 1.26) * s * 0.18], [s * 0.75, s * 0.8, s * 0.75]);
  const face = mat(0xf2b134, 0x8a4a00);
  for (const k of [-1, 1]) part(g, pyr, face, [k * s * 0.18, hy + s * 0.5, s * 0.58], [0.14, 0.16, 0.05], [0, 0, Math.PI]);
  part(g, box, face, [0, hy + s * 0.3, s * 0.57], [s * 0.4, 0.07, 0.05]);
  part(g, cyl24, mat(0x1b1029), [0, hy + s * 0.78, 0], [0.95, 0.04, 0.95], [0.12, 0, 0.08]);
  part(g, cone, mat(0x1b1029), [0.04, hy + s * 0.78 + 0.4, -0.04], [0.55, 0.85, 0.55], [-0.2, 0, -0.18]);
  crow(g, [0.88, y + 2.15, 0], -0.4);
  return g;
};

// ── ハロウィン ──
const pumpkinPatch: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.5, 0x5a4a32);
  const face = mat(0xf2b134, 0x8a4a00);
  for (let k = 0; k < 3; k++) {
    const s = 0.7 + r() * 0.5;
    const p = new THREE.Group();
    const body = mat(k === 1 ? 0xc9651e : 0xd9772a);
    for (let l = 0; l < 5; l++) part(p, sph, body, [Math.cos(l * 1.26) * s * 0.18, s * 0.4, Math.sin(l * 1.26) * s * 0.18], [s * 0.75, s * 0.8, s * 0.75]);
    part(p, cyl, mat(0x4f5a2a), [0, s * 0.85, 0], [0.12, 0.3, 0.12], [0.2, 0, 0.1]);
    if (k === 0) {
      part(p, pyr, face, [-s * 0.18, s * 0.5, s * 0.5], [0.16, 0.18, 0.04], [0, 0, Math.PI]);
      part(p, pyr, face, [s * 0.18, s * 0.5, s * 0.5], [0.16, 0.18, 0.04], [0, 0, Math.PI]);
      part(p, box, face, [0, s * 0.3, s * 0.52], [s * 0.42, 0.08, 0.04]);
    }
    p.position.set(k * 0.9 - 0.9, y, (r() - 0.5) * 0.8);
    p.rotation.y = (r() - 0.5) * 0.6;
    g.add(p);
  }
  part(g, cyl, mat(0x4f5a2a), [0, y + 0.06, 0.6], [0.06, 2.2, 0.06], [0, 0.3, Math.PI / 2]); // vine
  return g;
};

const cauldron: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.3, 0x4a4038);
  const iron = mat(0x3c3a44);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    part(g, cyl, iron, [Math.cos(a) * 0.55, y + 0.2, Math.sin(a) * 0.55], [0.12, 0.4, 0.12]);
  }
  part(g, sph, iron, [0, y + 0.85, 0], [1.6, 1.2, 1.6]);
  part(g, cyl24, iron, [0, y + 1.35, 0], [1.3, 0.14, 1.3]);
  part(g, cyl24, mat(0x7a9a3a, 0x2a3a0a), [0, y + 1.38, 0], [1.1, 0.04, 1.1]);
  part(g, sph, mat(0x9ab04a, 0x2a3a0a), [0.25, y + 1.45, 0.1], [0.25, 0.18, 0.25]);
  for (let k = 0; k < 4; k++) part(g, lump, mat(k % 2 ? 0x6b4a2e : 0x4a3220), [Math.cos(k) * 0.4, y + 0.1, Math.sin(k) * 0.4 + 0.2], [0.18, 0.18, 0.9], [0, k, 0]);
  part(g, box, mat(0xd9480f, 0x7a2000), [0, y + 0.08, 0.2], [0.5, 0.06, 0.5]);
  return g;
};

const ghostStand: Maker = (r) => {
  const g = new THREE.Group();
  const y = flightStand(g, 1.6 + r() * 0.6);
  const m = mat(0xeef0ea, 0, { transparent: true, opacity: 0.9 });
  part(g, sph, m, [0, y + 1.2, 0], [1.1, 1.1, 1.1]);
  part(g, openCone8, m, [0, y + 0.65, 0], [1.25, 1.3, 1.25]); // the sheet flaring out below the head
  for (let k = 0; k < 5; k++) part(g, cone, m, [Math.cos(k * 1.26) * 0.5, y - 0.08, Math.sin(k * 1.26) * 0.5], [0.3, 0.3, 0.3], [Math.PI, 0, 0]);
  part(g, sph, mat(0x1b1b1f), [-0.2, y + 1.3, 0.48], [0.16, 0.24, 0.06]);
  part(g, sph, mat(0x1b1b1f), [0.2, y + 1.3, 0.48], [0.16, 0.24, 0.06]);
  part(g, sph, mat(0x1b1b1f), [0, y + 1.0, 0.5], [0.16, 0.18, 0.06]);
  return g;
};

// ── クリスマス ──
/** a fir decorated with baubles, a garland and a star, presents underneath */
const xmasTree: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.5, 0xe9eef2);
  part(g, cyl, mat(0x5c3d24), [0, y + 0.3, 0], [0.32, 0.6, 0.32]);
  const green = mat(0x1f5a3a);
  const green2 = mat(0x2a6e48);
  const balls = [0xc0392b, 0xd4a72c, 0x3a6ea5, 0xf6f1e7].map((c) => mat(c, shade(c, 0.25)));
  for (let k = 0; k < 4; k++) {
    const s = 2.1 - k * 0.45;
    const ty = y + 0.75 + k * 0.62;
    part(g, cone, k % 2 ? green : green2, [0, ty, 0], [s, 1.1, s]);
    for (let b = 0; b < 5; b++) {
      const a = b * 1.26 + k * 0.6;
      const rr = s * 0.42;
      part(g, sph, balls[(b + k) % balls.length], [Math.cos(a) * rr, ty - 0.38, Math.sin(a) * rr], [0.16, 0.16, 0.16]);
    }
  }
  const gold = mat(0xf2c66b, 0x8a6a10);
  part(g, oct, gold, [0, y + 3.25, 0], [0.42, 0.55, 0.16]);
  // presents
  const cols = [0xc0392b, 0x2a6e48, 0xd4a72c];
  for (let k = 0; k < 3; k++) {
    const s = 0.45 + r() * 0.2;
    const px = (k - 1) * 0.8;
    const pz = 0.95 + (k % 2) * 0.15;
    part(g, box, mat(cols[k]), [px, y + s / 2, pz], [s, s, s], [0, r(), 0]);
    part(g, box, mat(0xf6f1e7), [px, y + s / 2, pz], [s * 1.02, s * 1.02, s * 0.18], [0, 0, 0]);
  }
  return g;
};

/** a wooden sleigh piled with sacks */
const sleigh: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, 0xe9eef2, 0x2a2420, 0.7);
  const red = mat(0xa82a2a);
  const gold = mat(0xd4a72c);
  for (const s of [-1, 1]) {
    part(g, box, gold, [0, y + 0.08, s * 0.55], [2.4, 0.08, 0.1]);
    const curl = new THREE.Mesh(anchorArc, gold);
    curl.position.set(1.2, y + 0.4, s * 0.55);
    curl.rotation.z = -Math.PI / 2;
    curl.scale.set(0.5, 0.5, 0.5);
    g.add(curl);
    part(g, box, gold, [-0.6, y + 0.3, s * 0.55], [0.08, 0.4, 0.08]);
    part(g, box, gold, [0.5, y + 0.3, s * 0.55], [0.08, 0.4, 0.08]);
  }
  part(g, box, red, [-0.1, y + 0.75, 0], [1.9, 0.6, 1.2]);
  part(g, box, red, [-0.95, y + 1.15, 0], [0.25, 0.9, 1.2]);
  part(g, box, gold, [-0.1, y + 1.07, 0], [1.95, 0.08, 1.25]);
  const sack = mat(0x8a6a44);
  part(g, sph, sack, [-0.35, y + 1.35, 0.1], [0.9, 0.9, 0.85]);
  part(g, sph, sack, [0.35, y + 1.25, -0.15], [0.7, 0.7, 0.7]);
  part(g, box, mat(0x2a6e48), [0.45, y + 1.3, 0.35], [0.4, 0.4, 0.4], [0, 0.4, 0]);
  return g;
};

/** gingerbread house with icing and gumdrops */
const gingerHouse: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.4, 0xe9eef2);
  const ginger = mat(0xa8652e);
  const icing = mat(0xfaf6ee);
  part(g, box, ginger, [0, y + 0.6, 0], [1.6, 1.2, 1.3]);
  roof(g, icing, [0, y + 1.2, 0], 1.95, 1.65, 0.85);
  roof(g, ginger, [0, y + 1.15, 0], 1.85, 1.55, 0.8);
  part(g, box, mat(0x6a3a1e), [0, y + 0.35, 0.66], [0.38, 0.7, 0.04]);
  for (const s of [-1, 1]) {
    part(g, box, mat(0xf2c66b, 0x6a4a10), [s * 0.5, y + 0.75, 0.66], [0.3, 0.3, 0.03]);
    part(g, box, icing, [s * 0.5, y + 0.75, 0.68], [0.34, 0.05, 0.02]);
  }
  const drops = [0xc0392b, 0x2a9a5a, 0xd4a72c, 0x9d4edd];
  for (let k = 0; k < 5; k++) part(g, dome, mat(drops[k % 4]), [-0.6 + k * 0.3, y + 1.95, 0], [0.2, 0.24, 0.2]);
  for (let k = 0; k < 4; k++) {
    const cane = new THREE.Mesh(anchorArc, mat(k % 2 ? 0xc0392b : 0xfaf6ee));
    cane.position.set(-0.75 + k * 0.5, y + 0.25, 0.95);
    cane.scale.set(0.22, 0.22, 0.22);
    g.add(cane);
  }
  return g;
};

// ── お正月 ──
/** 門松: three diagonally cut bamboos, pine sprigs, a straw-bound base */
const kadomatsu: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.1, 0xd8c8a8);
  const bamboo = mat(0x7a9a3a);
  const cut = mat(0xd8e0a8);
  const hs = [2.6, 2.1, 1.7];
  [[0, -0.12], [-0.22, 0.14], [0.22, 0.14]].forEach(([x, z], k) => {
    part(g, cyl, bamboo, [x, y + hs[k] / 2, z], [0.26, hs[k], 0.26]);
    part(g, cyl, cut, [x, y + hs[k], z + 0.03], [0.24, 0.02, 0.36], [0.6, 0, 0]);
    part(g, cyl, mat(0x5a7a2a), [x, y + hs[k] * 0.55, z], [0.28, 0.06, 0.28]);
  });
  part(g, cyl, mat(0xc9a95c), [0, y + 0.4, 0], [1.1, 0.8, 1.1]);
  for (let k = 0; k < 3; k++) part(g, cyl, mat(0x6a4a2a), [0, y + 0.15 + k * 0.25, 0], [1.14, 0.05, 1.14]);
  const pine = mat(0x2f5544);
  for (let k = 0; k < 6; k++) part(g, cone, pine, [Math.cos(k) * 0.5, y + 0.95, Math.sin(k) * 0.5], [0.35, 0.45, 0.35], [Math.cos(k) * 0.4, 0, Math.sin(k) * 0.4]);
  part(g, sph, mat(0xd9402a), [0.35, y + 0.95, 0.4], [0.16, 0.16, 0.16]);
  return g;
};

/** 鏡餅 on a sanbō stand with a bitter orange on top */
const kagamiMochi: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.1, 0xd8c8a8);
  const wood = mat(0xd9c08a);
  part(g, box, wood, [0, y + 0.35, 0], [1.2, 0.7, 1.2]);
  part(g, box, wood, [0, y + 0.75, 0], [1.5, 0.1, 1.5]);
  part(g, box, mat(0xfaf6ee), [0, y + 0.82, 0], [1.3, 0.04, 1.3], [0, Math.PI / 4, 0]);
  part(g, box, mat(0xc0392b), [0, y + 0.85, 0], [1.1, 0.03, 1.1]);
  const mochi = mat(0xf6f2e8);
  part(g, sph, mochi, [0, y + 1.1, 0], [1.1, 0.5, 1.1]);
  part(g, sph, mochi, [0, y + 1.42, 0], [0.82, 0.38, 0.82]);
  part(g, sph, mat(0xf08c2a), [0, y + 1.7, 0], [0.38, 0.34, 0.38]);
  part(g, frondGeo, mat(0x3a6a2a), [0, y + 1.82, 0], [0.4, 0.4, 0.4], [0, 0.6, 0.4]);
  return g;
};

/** a vermilion torii with a shimenawa rope */
const torii = (ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, ground, 0x2a2420, 0.55);
  const red = mat(0xc8361e);
  const black = mat(0x1e1a1a);
  for (const s of [-1, 1]) {
    part(g, cyl, red, [s * 0.9, y + 1.2, 0], [0.24, 2.4, 0.24]);
    part(g, cyl, black, [s * 0.9, y + 0.1, 0], [0.3, 0.2, 0.3]);
  }
  part(g, box, red, [0, y + 1.85, 0], [2.2, 0.16, 0.18]);
  part(g, box, black, [0, y + 2.45, 0], [2.9, 0.18, 0.32], [0, 0, 0]);
  part(g, box, red, [0, y + 2.3, 0], [2.6, 0.16, 0.24]);
  part(g, box, red, [0, y + 2.08, 0], [0.18, 0.4, 0.14]);
  const rope = mat(0xd9c08a);
  part(g, cyl, rope, [0, y + 1.72, 0.04], [0.12, 1.6, 0.12], [0, 0, Math.PI / 2]);
  for (let k = 0; k < 4; k++) part(g, box, mat(0xfaf6ee), [-0.5 + k * 0.33, y + 1.5, 0.06], [0.1, 0.3, 0.02]);
  return g;
};

/** だるま with one eye painted in */
const daruma: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 0.95, 0xd8c8a8);
  const red = mat(0xc0392b);
  part(g, sph, red, [0, y + 0.75, 0], [1.4, 1.5, 1.3]);
  part(g, sph, mat(0xf6e8d8), [0, y + 0.95, 0.42], [0.8, 0.6, 0.5]);
  part(g, sph, mat(0xfaf6ee), [-0.18, y + 1.0, 0.64], [0.24, 0.24, 0.06]);
  part(g, sph, mat(0xfaf6ee), [0.18, y + 1.0, 0.64], [0.24, 0.24, 0.06]);
  part(g, sph, mat(0x1e1a1a), [-0.18, y + 1.0, 0.67], [0.12, 0.12, 0.04]);
  const ink = mat(0x1e1a1a);
  for (const sd of [-1, 1]) {
    part(g, box, ink, [sd * 0.2, y + 1.2, 0.6], [0.28, 0.06, 0.04], [0, 0, sd * 0.25]);
    part(g, box, ink, [sd * 0.14, y + 0.82, 0.66], [0.22, 0.05, 0.04], [0, 0, -sd * 0.35]);
  }
  part(g, box, mat(0xd4a72c), [0, y + 0.45, 0.62], [0.5, 0.25, 0.04]);
  return g;
};

// ── お花見 ──
/** a cherry tree in full bloom with petals on the ground */
const sakuraTree = (ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.5, ground);
  const bark = mat(0x4a3430);
  part(g, cyl, bark, [0, y + 0.8, 0], [0.38, 1.6, 0.38], [0, 0, 0.1]);
  part(g, cyl, bark, [0.35, y + 1.6, 0], [0.2, 0.9, 0.2], [0, 0, -0.6]);
  part(g, cyl, bark, [-0.3, y + 1.65, 0.1], [0.2, 0.9, 0.2], [0.2, 0, 0.6]);
  const pink = [0xf2b6c6, 0xf7cfd9, 0xe895ab].map((c) => mat(c));
  const blobs: [number, number, number, number][] = [[0, 2.3, 0, 1.7], [0.8, 2.0, 0.2, 1.2], [-0.8, 2.1, -0.1, 1.2], [0.2, 2.7, -0.4, 1.1], [-0.3, 2.0, 0.6, 1.0]];
  blobs.forEach(([x, by, z, s], k) => part(g, lump, pink[k % 3], [x, y + by, z], [s, s * 0.8, s], [r(), r(), 0]));
  for (let k = 0; k < 10; k++) {
    const a = r() * Math.PI * 2;
    const d = 0.5 + r() * 0.9;
    part(g, cyl, pink[k % 3], [Math.cos(a) * d, y + 0.02, Math.sin(a) * d], [0.14, 0.02, 0.14]);
  }
  return g;
};

/** a picnic mat with a lacquered bento box, a dango plate and a sake bottle */
const picnic = (ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.5, ground, 0x2a2420, 0.75);
  part(g, box, mat(0x4a7ab8), [0, y + 0.02, 0], [2.3, 0.03, 1.6]);
  for (let k = 0; k < 4; k++) part(g, box, mat(0xeef2f8), [-0.85 + k * 0.57, y + 0.035, 0], [0.12, 0.02, 1.6]);
  const lacquer = mat(0x1e1414);
  part(g, box, lacquer, [-0.45, y + 0.2, -0.2], [0.75, 0.3, 0.75]);
  part(g, box, mat(0x9a1e1e), [-0.45, y + 0.5, -0.2], [0.75, 0.3, 0.75]);
  part(g, box, mat(0xd4a72c), [-0.45, y + 0.66, -0.2], [0.78, 0.03, 0.78]);
  part(g, cyl24, mat(0xfaf6ee), [0.45, y + 0.06, 0.3], [0.8, 0.04, 0.8]);
  const dangoCols = [0xf2a6b8, 0xfaf6ee, 0x8ab060];
  for (let s = 0; s < 2; s++) {
    for (let k = 0; k < 3; k++) part(g, sph, mat(dangoCols[k]), [0.3 + s * 0.3, y + 0.17, 0.05 + k * 0.2], [0.18, 0.18, 0.18]);
    part(g, cyl, mat(0xc9a95c), [0.3 + s * 0.3, y + 0.17, 0.25], [0.03, 0.85, 0.03], [Math.PI / 2, 0, 0]);
  }
  part(g, cyl, mat(0xe8e0d0), [0.8, y + 0.35, -0.45], [0.26, 0.6, 0.26]);
  part(g, cyl, mat(0xe8e0d0), [0.8, y + 0.75, -0.45], [0.1, 0.25, 0.1]);
  return g;
};

/** 石灯籠 */
const stoneLantern = (ground: number, light = 0xf2c66b): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.0, ground);
  const stone = mat(0x8a867e);
  part(g, hex, stone, [0, y + 0.12, 0], [1.0, 0.24, 1.0]);
  part(g, cyl, stone, [0, y + 0.75, 0], [0.32, 1.1, 0.32]);
  part(g, hex, stone, [0, y + 1.35, 0], [0.9, 0.16, 0.9]);
  part(g, box, mat(light, shade(light, 0.6)), [0, y + 1.7, 0], [0.5, 0.5, 0.5]);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(g, box, stone, [x * 0.26, y + 1.7, z * 0.26], [0.1, 0.55, 0.1]);
  part(g, cone7, stone, [0, y + 2.18, 0], [1.25, 0.5, 1.25]);
  part(g, sph, stone, [0, y + 2.5, 0], [0.22, 0.26, 0.22]);
  return g;
};

/** a little arched vermilion bridge over a stream */
const archBridge = (ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, ground, 0x2a2420, 0.65);
  part(g, box, mat(0x6aa6c8, 0, { transparent: true, opacity: 0.85 }), [0, y + 0.02, 0], [0.9, 0.04, 2.0]);
  const red = mat(0xc8361e);
  const deck = mat(0x7a5232);
  for (let k = 0; k < 7; k++) {
    const t = (k - 3) / 3;
    part(g, box, deck, [t * 1.2, y + 0.55 - t * t * 0.4, 0], [0.4, 0.08, 0.9], [0, 0, -t * 0.55]);
  }
  const top = (t: number) => y + 1.05 - t * t * 0.4;
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const t = (k - 2) / 2;
      part(g, cyl, red, [t * 1.1, (top(t) + y + 0.55 - t * t * 0.4) / 2, s * 0.42], [0.09, 0.5, 0.09]);
      part(g, sph, mat(0xd4a72c), [t * 1.1, top(t) + 0.05, s * 0.42], [0.13, 0.13, 0.13]);
      if (k === 4) continue;
      const t2 = (k - 1) / 2;
      const ax = t * 1.1, ay = top(t), bx = t2 * 1.1, by = top(t2);
      const len = Math.hypot(bx - ax, by - ay);
      part(g, cyl, red, [(ax + bx) / 2, (ay + by) / 2, s * 0.42], [0.07, len, 0.07], [0, 0, Math.PI / 2 + Math.atan2(by - ay, bx - ax)]);
    }
  }
  return g;
};

// ── 夏祭り ──
/** a food stall (屋台) with a striped awning and paper lanterns */
const yatai: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.6, 0x6a5a4a);
  const wood = mat(0x8a6a44);
  part(g, box, wood, [0, y + 0.5, 0], [2.2, 1.0, 1.1]);
  part(g, box, mat(0xfaf6ee), [0, y + 0.6, 0.56], [1.8, 0.4, 0.02]);
  for (const x of [-1.05, 1.05]) for (const z of [-0.5, 0.5]) part(g, box, wood, [x, y + 1.3, z], [0.1, 1.6, 0.1]);
  for (let k = 0; k < 6; k++) part(g, box, mat(k % 2 ? 0xfaf6ee : 0xc0392b), [-0.95 + k * 0.38, y + 2.1, 0.1], [0.38, 0.08, 1.5], [0.2, 0, 0]);
  const lamp = mat(0xf26a3a, 0x9a3a10);
  for (let k = 0; k < 3; k++) {
    part(g, sph, lamp, [-0.7 + k * 0.7, y + 1.75, 0.75], [0.3, 0.38, 0.3]);
    part(g, cyl, mat(0x1e1a1a), [-0.7 + k * 0.7, y + 1.96, 0.75], [0.16, 0.05, 0.16]);
  }
  // takoyaki pan
  part(g, box, mat(0x2a2a2e), [0, y + 1.03, 0.1], [1.0, 0.06, 0.6]);
  for (let k = 0; k < 6; k++) part(g, sph, mat(0xc98a3a), [-0.35 + (k % 3) * 0.35, y + 1.08, -0.05 + Math.floor(k / 3) * 0.3], [0.2, 0.15, 0.2]);
  return g;
};

/** 金魚すくい: a shallow tub of goldfish with paper scoops */
const goldfishTub: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.4, 0x6a5a4a);
  part(g, cyl24, mat(0x2a6aa8), [0, y + 0.22, 0], [2.2, 0.44, 2.2]);
  const rim = new THREE.Mesh(ring, mat(0x4a8ac8));
  rim.position.set(0, y + 0.46, 0);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(2.15, 2.15, 1.2);
  g.add(rim);
  part(g, cyl24, mat(0x7ab8d8), [0, y + 0.45, 0], [2.0, 0.04, 2.0]);
  const fish = [0xf26a1a, 0xe8401a, 0xfaf6ee, 0xf26a1a];
  for (let k = 0; k < 7; k++) {
    const a = r() * Math.PI * 2;
    const d = 0.2 + r() * 0.6;
    const f = new THREE.Group();
    f.position.set(Math.cos(a) * d, y + 0.48, Math.sin(a) * d);
    f.rotation.y = r() * Math.PI * 2;
    const m = mat(fish[k % 4]);
    part(f, sph, m, [0, 0, 0], [0.16, 0.08, 0.28]);
    part(f, pyr, m, [0, 0, -0.18], [0.16, 0.12, 0.03], [Math.PI / 2, 0, 0]);
    g.add(f);
  }
  for (const s of [-1, 1]) {
    part(g, cyl24, mat(0xfaf6ee), [s * 1.25, y + 0.55, 0.4], [0.4, 0.03, 0.4], [0.3, 0, s * 0.3]);
    part(g, box, mat(0xd9c08a), [s * 1.45, y + 0.5, 0.75], [0.06, 0.04, 0.5], [0, s * 0.4, 0]);
  }
  return g;
};

/** a firework bursting above an acrylic stand */
const fireworkStand = (col: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = flightStand(g, 1.5 + r() * 0.4) + 1.1;
  const m = mat(col, col);
  const hot = mat(shade(col, 1.5), shade(col, 1.2));
  part(g, sph, hot, [0, y, 0], [0.45, 0.45, 0.45]);
  // the rising trail below the burst
  part(g, cyl, mat(0xfff0c8, 0x8a7a50), [0, y - 0.75, 0], [0.06, 1.1, 0.06]);
  for (let k = 0; k < 22; k++) {
    const a = k * 2.399; // golden angle: rays spread evenly over the sphere
    const dy = 1 - ((k + 0.5) / 22) * 2;
    const rr = Math.sqrt(1 - dy * dy);
    const dx = Math.cos(a) * rr, dz = Math.sin(a) * rr;
    const ray = part(g, cyl, k % 2 ? m : hot, [dx * 0.7, y + dy * 0.7, dz * 0.7], [0.09, 1.0, 0.09]);
    ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz));
    part(g, sph, hot, [dx * 1.3, y + dy * 1.3, dz * 1.3], [0.2, 0.2, 0.2]);
  }
  return g;
};

/** a wind chime (風鈴) on a bamboo stand with a paper strip */
const furin: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.1, 0x6a5a4a);
  const bamboo = mat(0x9aaa5a);
  part(g, cyl, bamboo, [-0.7, y + 1.5, 0], [0.18, 3.0, 0.18]);
  for (let k = 1; k < 4; k++) part(g, cyl, mat(0x7a8a3a), [-0.7, y + k * 0.75, 0], [0.21, 0.05, 0.21]);
  part(g, cyl, bamboo, [-0.05, y + 2.95, 0], [0.12, 1.5, 0.12], [0, 0, Math.PI / 2]);
  part(g, cyl, mat(0x2a2a2e), [0.4, y + 2.75, 0], [0.03, 0.4, 0.03]);
  // a glass bell painted with goldfish, the clapper and the paper strip that catches the wind
  const glass = mat(0xd8ecf4, 0, { transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  part(g, dome, glass, [0.4, y + 2.05, 0], [0.95, 0.9, 0.95]);
  part(g, sph, mat(0xe8401a), [0.4, y + 2.25, 0.4], [0.2, 0.12, 0.05]);
  part(g, sph, mat(0x4a8ac8), [0.62, y + 2.15, 0.3], [0.16, 0.1, 0.05]);
  part(g, sph, mat(0x2a2a2e), [0.4, y + 1.95, 0], [0.12, 0.12, 0.12]);
  part(g, cyl, mat(0x2a2a2e), [0.4, y + 1.7, 0], [0.02, 0.5, 0.02]);
  part(g, box, mat(0xfaf6ee), [0.4, y + 1.1, 0], [0.32, 0.8, 0.02], [0, 0, 0.12]);
  return g;
};

// ───────────────────────── stage sets ─────────────────────────

interface StageSet {
  /** terrain miniatures */
  minis: Maker[];
  /** game components (cards, tokens, meeples…) */
  parts: Maker[];
}

/** cards, tokens, meeples and a timer/book in the stage's colours */
function kit(back: number, ink: number, emblem: Emblem, meeple: number, sand: number, extra: Maker[] = []): Maker[] {
  return [deck(back, ink, emblem), meeples(meeple), tokens(shade(back, 1.05), ink, emblem), hourglass(sand), diceTower(0x8a5a36, shade(back, 1.05), ink, emblem), rulebook(back, ink, emblem), scrollMap, ...extra];
}

const GRASS = 0x6e8b4a;
const SAND = 0xd2b07a;
const SNOW = 0xe9eef2;
const ASH = 0x3d3633;
const DIRT = 0x5a5244;
const VOID = 0x2f2638;
const MEADOW = 0x8aa66a;
const SEABED = 0xc8b88a;
const PLATE = 0x6c6a64;
const MUD = 0x4f553a;
const DUSK = 0x2a2a3a;
// ・極 grounds
const NIGHT_SAND = 0x6a5a6a;
const AURORA = 0xc2d2e8;
const OBSIDIAN = 0x221c1c;
const BLOOD = 0x4a3438;
const ABYSS = 0x1f1830;
const SUNSET = 0xb89a7a;
const TRENCH = 0x2a3e44;
const NIGHT_PLATE = 0x2e2e3a;
const TOXIC = 0x3e2e48;
const GILD = 0x1a1814;

/*
 * minis[0] goes on the nearest spot on the left and minis[1] on the nearest one on the right,
 * so each stage's signature piece comes first, where the player sees it best.
 */
const SETS: StageSet[] = [
  // 草原: the goblin camp, farmland with a windmill
  { minis: [goblinCamp(GRASS), windmill(0xefe6d2, GRASS), broadleaf(0x5e8c3a, GRASS), stoneWell(0x9a948a, GRASS), fence(0x8a6a44, GRASS)], parts: kit(0x7b2d26, 0xe9d8a6, 'diamond', 0xc0392b, 0xe0c27a) },
  // 砂漠: sphinx, oasis, pyramids, the sand worm's bones
  { minis: [sphinx(0xd9b97e, SAND), oasisPalm(SAND), pyramid(0xd9b97e, SAND), wormRibs(0xe8dcc0, SAND), obelisk(0xcfb487, SAND, 0x7a5a36)], parts: kit(0x8a5a24, 0xf6e7c1, 'sun', 0xd98c2b, 0xe3b874) },
  // 氷雪: snowman, igloo, a cabin in the pines
  { minis: [snowman, igloo(SNOW), logCabin(SNOW, true), snowPine(), iceRocks(0xb8dcec, SNOW)], parts: kit(0x1d3557, 0xdbe9f4, 'snow', 0x3a6ea5, 0xf4f9fc) },
  // 火山: the fire giants' forge, a smoking volcano, a lava flow
  { minis: [forgeAnvil(ASH, 0xe8590c), ventCone(0x4a3a33, 0xe8590c, ASH), lavaBridge(0x4a3a33, 0xe8590c, ASH), basalt(0x332d2b, 0xe8590c, ASH), charredStump(ASH)], parts: kit(0x6a040f, 0xf0b27a, 'flame', 0x2b2522, 0xe8590c, [candle(0xff8c1a)]) },
  // 墓地: a crypt, graves, an open coffin
  { minis: [mausoleum(0x8d8a96, DIRT, 0xf2c66b), graves(0x8d8a96, DIRT), coffin(0x5a3a2a, DIRT), bareTree(0x3c3236, DIRT), ironFence(0xf2c66b, DIRT)], parts: kit(0x2d1e3e, 0xcfc8d8, 'moon', 0x7d7489, 0xa39bb0, [candle()]) },
  // 魔界: a demonic altar, a shadow knight's sword
  { minis: [demonAltar(0x3a3040, 0xc23a6a, VOID), shadowSword(0x4a4652, 0xc23a6a, VOID), runeCircle(0x5a5060, 0xc23a6a, VOID), hornSpire(0x2a2030, 0xc23a6a, VOID), bones(VOID)], parts: kit(0x10002b, 0xd6a2c4, 'eye', 0x6a1e4a, 0x9a4a7a, [candle(0xd65a8a)]) },
  // 天空: a temple gate on the clouds, the roc's nest, a gargoyle, a thundercloud
  { minis: [skyGate(0xeeeae0, 0xf4f4f0, 0xd9b44a), rocNest(0x9a9488), gargoyle(0x8a8a8e, MEADOW), stormStand, islandStand(0x7fa65a, 0x8d6e53)], parts: kit(0x3a5a8c, 0xf4ecd2, 'feather', 0xe0b84a, 0xbde0fe) },
  // 深海: diving helmet, shipwreck, jellyfish, reef, treasure
  { minis: [divingHelmet(SEABED), shipwreck(SEABED), jellyStand(0xe8a0c8, 0x3a1a30), coralReef(SEABED), sunkChest(SEABED)], parts: kit(0x0b2545, 0x9fd8d0, 'wave', 0x2a6f97, 0x7fc8f8) },
  // 機械: clock tower, steam boiler, a field cannon
  { minis: [clockTower(0x8a5a44, 0x4a5a6a, PLATE), steamBoiler(0x5a5a60, PLATE), cannon(0x3a3a40, PLATE), gearTower(0xb08a3e, PLATE), crates(PLATE)], parts: kit(0x5c4033, 0xe9dcc9, 'gear', 0xb08a3e, 0xc9bba8) },
  // 毒沼: the swamp witch's hut, a frog pond, toadstools, a warning totem
  { minis: [witchHut(0x5a4a3a, 0x4a5a3a, 0xb8e05a, MUD, 0x5a6a2a), lilyPond(0x5a6a2a, MUD, 0x7a9a3a), toadstools(0x8a3a5a, MUD), mangrove(0x4a4e3a, 0x606c38, MUD), swampTotem(0x5a4a3a, MUD, 0x9ef01a)], parts: kit(0x283618, 0xc9d6a0, 'drop', 0x587d44, 0x8fa676, [potions([0x9ef01a, 0x6a8a3a, 0xc9d64a])]) },
  // 混沌: the star-seers' orrery and telescope, a rift arch
  { minis: [orrery(0xb08a3e, DUSK, 0xf2c66b), stoneArch(0x5a5468, 0x8a6ad0, DUSK), telescope(0xb08a3e, 0x5a3a2a, DUSK), shardsStand(0x7a6ad0, 0x2a1a60), crystals(0xc04a8a, 0x3a0a2a, DUSK)], parts: kit(0x05050f, 0xd6c27a, 'star', 0x3a3a6a, 0xc04a8a, [candle(0xb08aff), potions([0x8a6ad0, 0xc04a8a, 0x4cc9f0])]) },
  // ── 危険度11〜20（・極）──
  // 砂漠・極: the pharaoh's tomb by night — sarcophagus, fire bowl, glowing glyphs
  { minis: [sarcophagus(0xc9a227, 0x2a4a8a, NIGHT_SAND), brazier(0x8a7a6a, 0xf08c2a, NIGHT_SAND), obelisk(0x6e6266, NIGHT_SAND, 0x3a2e28, 0xc9a227), pyramid(0x8a7a6a, NIGHT_SAND, 0xc9a227, 0xf2b84a), oasisPalm(NIGHT_SAND, 0x2a3a5a, 0x3e5a3a)], parts: kit(0x1b1736, 0xc9a227, 'sun', 0x3d3a5c, 0xc9a227, [candle()]) },
  // 氷雪・極: the ice witch's spire and the frost dragon's skull under the aurora
  { minis: [iceSpire(0x9ab0e8, 0x80ffdb, AURORA), dragonSkull(0xd8dce8, AURORA, 0x80ffdb, 'ice'), crystals(0xb7a6e8, 0x2a1a50, AURORA), snowPine(AURORA), igloo(AURORA, 0x80ffdb)], parts: kit(0x240046, 0xc2dfe3, 'snow', 0x7b9acc, 0xe0fbfc) },
  // 火山・極: obsidian, with the phoenix overhead
  { minis: [phoenixStand(0xd9402a, 0x8a1a10), ventCone(0x1b1717, 0xc2185b, OBSIDIAN), lavaBridge(0x221c1c, 0xc2185b, OBSIDIAN), basalt(0x161414, 0xc2185b, OBSIDIAN), crystals(0x2a2228, 0x5a0a1a, OBSIDIAN)], parts: kit(0x1b1b1b, 0xd94a5a, 'flame', 0x9d0208, 0xc2185b, [candle(0xff5a3a)]) },
  // 墓地・極: blood moon — the reaper's scythe, a red-lit crypt
  { minis: [reaperScythe(BLOOD, 0xd9483b), mausoleum(0x7a6a6e, BLOOD, 0xd9483b), coffin(0x2a1a1e, BLOOD), graves(0x7a6a6e, BLOOD), bareTree(0x2a1e22, BLOOD)], parts: kit(0x3d0008, 0xd9b8b8, 'moon', 0x8a1a2a, 0x8a5a66, [candle(0xff5a3a)]) },
  // 魔界・極: the void eye watching over a rift gate
  { minis: [voidEyeStand(0xd04a9a), stoneArch(0x3a2e48, 0xd04a9a, ABYSS), demonAltar(0x2a2036, 0xd04a9a, ABYSS), shadowSword(0x2e2a36, 0xd04a9a, ABYSS), hornSpire(0x1a1226, 0xd04a9a, ABYSS)], parts: kit(0x1f1235, 0xe0aaff, 'eye', 0x4a2f7a, 0xe0aaff, [candle(0xd65a8a), potions([0xd04a9a, 0x6a2a8a, 0xe0aaff])]) },
  // 天空・極: sunset sky — an airship, a golden gate
  { minis: [airshipStand(0x6a4a3a, 0xf2d8c0), skyGate(0xe8d0c0, 0xf2c4b4, 0xe0a050), islandStand(0xa69a5a, 0x8d5e53), gargoyle(0x8a7a80, SUNSET), cloudStand(0xf2c4b4)], parts: kit(0x6d597a, 0xffe5d9, 'feather', 0xe56b6f, 0xffb4a2) },
  // 深海・極: the trench — kraken arms, a giant clam, glowing jellyfish
  { minis: [krakenArms(0x7a3a5a, TRENCH), giantClam(0x8a9aa0, 0xe0f8f0, TRENCH), jellyStand(0x7fd8c8, 0x0a5a50), divingHelmet(TRENCH, 0x5a8a7a), shipwreck(TRENCH)], parts: kit(0x062a33, 0x7fd8c8, 'wave', 0x0f4c5c, 0x5ab4b0, [candle(0x7fd8c8)]) },
  // 機械・極: night factory — a fallen golem's head, a tesla coil
  { minis: [robotHead(0x5a6a7a, 0x9ad86a, NIGHT_PLATE), teslaCoil(0x6a7078, 0x7ad8ff, NIGHT_PLATE), cannon(0x2e2e36, NIGHT_PLATE), pipeValve(0x4a5058, NIGHT_PLATE), gearTower(0x6a7078, NIGHT_PLATE)], parts: kit(0x22223b, 0x9ad86a, 'gear', 0x5a6a7a, 0x9ad86a) },
  // 毒沼・極: toxic — the hydra rising from the bog, glowing toadstools
  { minis: [hydraNecks(0x4a5a3a, 0xc77dff, TOXIC, 0x6a3a7a), toadstools(0x7a2a7a, TOXIC, 0xc77dff), witchHut(0x3a2e3a, 0x4a2a4a, 0xc77dff, TOXIC, 0x6a3a7a), bog(0x6a3a7a, TOXIC), mangrove(0x2e2438, 0x5a3d6b, TOXIC)], parts: kit(0x2d1b3a, 0xd6a2e0, 'drop', 0x8a3a8a, 0xc77dff, [candle(0xc77dff), potions([0xc77dff, 0x9ef01a, 0xf72585])]) },
  // 混沌・極: gilded void — armillary sphere, the chaos dragon's skull on its hoard
  { minis: [armillary(0xd9b44a, GILD, 0xfff0b0), dragonSkull(0x3a342c, GILD, 0xd9b44a, 'gold'), monolithStand(0x1a1814, 0xd9b44a), stoneArch(0x2a2620, 0xd9b44a, GILD), shardsStand(0xd9b44a, 0x4a3a00)], parts: kit(0x141414, 0xd9b44a, 'star', 0xb08900, 0xffd700, [candle(), potions([0xffd700, 0xd9b44a, 0xfff0b0])]) },
];

const SPRING = 0x8aa66a;
const GRAVEL = 0xd8c8a8;
/** シーズン: the props every stage gets while a season is on */
const SEASON_SETS: Record<SeasonId, StageSet> = {
  halloween: {
    minis: [scarecrow, pumpkinPatch, cauldron, ghostStand, graves(0x8d8a96, 0x4a3a2a)],
    parts: kit(0x1b1029, 0xff9f40, 'pumpkin', 0xd9772a, 0xff9f40, [candle(), potions([0x9ef01a, 0xff7518, 0x9d4edd])]),
  },
  christmas: {
    minis: [xmasTree, sleigh, snowman, gingerHouse, snowPine()],
    parts: kit(0x7a1f1f, 0xf2d48a, 'holly', 0x2a6e48, 0xf6f1e7, [candle(0xffc85a)]),
  },
  newyear: {
    minis: [kadomatsu, torii(GRAVEL), kagamiMochi, daruma, stoneLantern(GRAVEL)],
    parts: kit(0x8c1c13, 0xf2d48a, 'sun', 0xc0392b, 0xf8f1e2),
  },
  sakura: {
    minis: [sakuraTree(SPRING), picnic(SPRING), stoneLantern(SPRING, 0xf7cfd9), archBridge(SPRING), sakuraTree(SPRING)],
    parts: kit(0x6a3b4a, 0xf7cfd9, 'blossom', 0xe58fa5, 0xf2c9d2),
  },
  summer: {
    minis: [yatai, goldfishTub, fireworkStand(0xff6a3a), furin, fireworkStand(0x4cc9f0)],
    parts: kit(0x1d3557, 0xffd166, 'firework', 0xe63946, 0xa8d8e8, [candle(0xffb703)]),
  },
};

/** positions along both sides of the board, on the tabletop */
const SPOTS: [number, number][] = [
  [-13, -6], [13.5, -12], [-14, -24], [12.5, -30], [-13, -40], [14, -46],
  [-17, 0], [17, -3], [-18, -17], [18, -22], [-17.5, -33], [17.5, -38], [-16, -52], [16, -55],
];

/** roughly where the game camera stands */
const CAM_X = 0;
const CAM_Z = 17;

export function buildStageProps(theme: number, tableY: number, dice: (i: number, r: () => number) => THREE.Object3D, season: SeasonId | null = null): THREE.Group {
  let seed = 42 + theme * 101;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const set = season ? SEASON_SETS[season] : SETS[Math.min(theme, SETS.length - 1)];
  const group = new THREE.Group();
  let mi = 0;
  let pi = 0;
  SPOTS.forEach(([x, z], i) => {
    // the spots next to the board get terrain miniatures; the outer ones get game components,
    // with a few big dice and some coins mixed in so it reads as a game in progress
    let o: THREE.Object3D;
    if (i % 5 === 2) o = dice(i, r);
    else if (i === 10) o = coins(r);
    else if (i < 6) o = set.minis[mi++ % set.minis.length](r);
    else o = set.parts[(pi++ + theme) % set.parts.length](r);
    o.position.x += x;
    o.position.z += z;
    o.position.y += tableY;
    // miniatures show their good side to the player (with a little jitter);
    // components lie at any angle
    const turn = r();
    o.rotation.y += i < 6 && i % 5 !== 2 ? Math.atan2(CAM_X - x, CAM_Z - z) + (turn - 0.5) * 0.8 : turn * Math.PI * 2;
    group.add(o);
  });
  return group;
}
