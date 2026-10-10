import * as THREE from 'three';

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
const openCone9 = new THREE.ConeGeometry(0.5, 1, 9, 1, true);
const taper8 = new THREE.CylinderGeometry(0.4, 0.5, 1, 8);
const halfCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1, false, 0, Math.PI);
const dome = new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
const card = new THREE.BoxGeometry(2.2, 0.06, 3.2);
const bookGeo = new THREE.BoxGeometry(3.4, 0.35, 4.6);
const mapGeo = new THREE.PlaneGeometry(3, 1.5);
const veilGeo = new THREE.CircleGeometry(0.85, 20);
const anchorArc = new THREE.TorusGeometry(0.6, 0.09, 6, 12, Math.PI);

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

type Emblem = 'diamond' | 'sun' | 'snow' | 'flame' | 'moon' | 'eye' | 'feather' | 'wave' | 'gear' | 'drop' | 'star' | 'pumpkin';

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
      mp.rotation.set(-Math.PI / 2, 0, r() * 3);
      mp.position.set(0.6 + r(), 0.25, 1.2);
    } else {
      mp.rotation.y = (r() - 0.5) * 0.8;
      mp.position.set(k * 1.0 - 0.6, 0, (r() - 0.5) * 0.8);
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

/** a lit candle on a brass dish (dark stages) */
const candle = (flameCol = 0xffb703): Maker => (r) => {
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

const saguaro = (ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.2, ground);
  const m = mat(0x5b7f4a);
  const h = 2.2 + r() * 1.2;
  part(g, cyl, m, [0, y + h / 2, 0], [0.62, h, 0.62]);
  part(g, sph, m, [0, y + h, 0], [0.62, 0.5, 0.62]);
  for (const side of [-1, 1]) {
    if (r() < 0.25) continue;
    const ay = y + h * (0.35 + r() * 0.25);
    const up = 0.6 + r() * 0.6;
    part(g, cyl, m, [side * 0.5, ay, 0], [0.38, 0.6, 0.38], [0, 0, Math.PI / 2]);
    part(g, cyl, m, [side * 0.78, ay + up / 2, 0], [0.38, up, 0.38]);
    part(g, sph, m, [side * 0.78, ay + up, 0], [0.38, 0.3, 0.38]);
  }
  part(g, lump, mat(0xa4825c), [0.7, y + 0.15, 0.5], [0.5, 0.35, 0.45]);
  return g;
};

/** stepped pyramid, built from stacked slabs like a terrain kit */
const stepPyramid = (stone: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.7, ground);
  for (let k = 0; k < 4; k++) {
    const s = 2.3 - k * 0.5;
    part(g, box, mat(k % 2 ? stone : shade(stone, 0.9)), [0, y + 0.25 + k * 0.5, 0], [s, 0.5, s]);
  }
  part(g, box, mat(0x2a2420), [0, y + 0.45, 1.16], [0.45, 0.4, 0.02]); // doorway
  return g;
};

const columnRuin = (stone: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.5, ground);
  const m = mat(stone);
  const dm = mat(shade(stone, 0.85));
  part(g, box, dm, [-0.4, y + 0.15, 0], [1.1, 0.3, 1.1]);
  const h = 1.6 + r() * 1.4;
  part(g, cyl, m, [-0.4, y + 0.3 + h / 2, 0], [0.75, h, 0.75]);
  part(g, cone, dm, [-0.4, y + 0.3 + h + 0.12, 0], [0.75, 0.25, 0.75], [0.25, 0, 0.2]); // broken top
  part(g, cyl, m, [0.65, y + 0.3, 0.45], [0.7, 0.9, 0.7], [Math.PI / 2, 0, 0.6]); // fallen drum
  part(g, lump, dm, [0.6, y + 0.15, -0.6], [0.5, 0.3, 0.4]);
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
  const h = 1.8 + r() * 0.8;
  part(g, openCone9, mat(rock), [0, y + h / 2, 0], [2.6, h, 2.6]);
  part(g, cyl, mat(glow, glow), [0, y + h * 0.82, 0], [0.75, 0.05, 0.75]);
  const smoke = mat(0xa09a96, 0x3a3634, { transparent: true, opacity: 0.5, depthWrite: false });
  part(g, lump, smoke, [0.1, y + h + 0.5, 0], [0.7, 0.6, 0.7]);
  part(g, lump, smoke, [0.35, y + h + 1.1, 0.1], [0.55, 0.5, 0.55]);
  // a trickle of lava down the side
  part(g, box, mat(glow, glow), [0, y + h * 0.42, 0.62], [0.12, h * 0.7, 0.04], [0.55, 0, 0]);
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
    part(g, sph, mat(shade(ground, 0.85)), [t.position.x, y, t.position.z + 0.6], [0.7, 0.22, 1.1]); // the mound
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
  const cols = [0xd9776b, 0xe8a87c, 0xb76e8a];
  for (let k = 0; k < 5; k++) {
    const h = 0.7 + r() * 1.4;
    const a = r() * Math.PI * 2;
    const c = mat(cols[k % 3]);
    part(g, cyl, c, [Math.cos(a) * 0.5, y + h / 2, Math.sin(a) * 0.5], [0.22, h, 0.22], [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3]);
    part(g, sph, c, [Math.cos(a) * (0.5 + h * 0.15), y + h, Math.sin(a) * (0.5 + h * 0.15)], [0.34, 0.34, 0.34]);
  }
  part(g, lump, mat(0x8a8f86), [-0.7, y + 0.2, 0.6], [0.8, 0.5, 0.7]);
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

const anchor: Maker = (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.2, 0xc8b88a);
  const iron = mat(0x4a4f55);
  const a = new THREE.Group();
  part(a, cyl, iron, [0, 1.1, 0], [0.18, 2.2, 0.18]);
  part(a, box, iron, [0, 1.9, 0], [1, 0.14, 0.14]);
  const curve = new THREE.Mesh(anchorArc, iron);
  curve.rotation.z = Math.PI;
  curve.position.y = 0.6;
  curve.castShadow = true;
  a.add(curve);
  const eye = new THREE.Mesh(ring, iron);
  eye.position.y = 2.35;
  eye.scale.setScalar(0.5);
  a.add(eye);
  a.position.y = y - 0.1;
  a.rotation.set(0.35, 0, 0.3);
  g.add(a);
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
  const h = 1.8 + r() * 0.8;
  part(g, cyl, m, [-0.4, y + h / 2, 0], [0.5, h, 0.5]);
  part(g, cyl, m, [0.1, y + h, 0], [0.42, 1.1, 0.42], [0, 0, Math.PI / 2]);
  part(g, cyl, m, [0.6, y + h / 2, 0], [0.42, h, 0.42]);
  part(g, cyl, mat(0x8a6a3a), [-0.4, y + 0.5, 0], [0.62, 0.15, 0.62]);
  const wheel = new THREE.Mesh(ring, mat(0x8c2f2f));
  wheel.position.set(0.1, y + h + 0.32, 0);
  wheel.rotation.x = Math.PI / 2;
  wheel.scale.setScalar(0.7);
  g.add(wheel);
  const steam = mat(0xe8e8e8, 0, { transparent: true, opacity: 0.6 });
  part(g, lump, steam, [0.6, y + h + 0.5, 0], [0.55, 0.45, 0.55]);
  return g;
};

const toadstools = (cap: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.2, ground);
  for (let k = 0; k < 3; k++) {
    const h = 0.6 + r() * 1.2;
    const p = new THREE.Group();
    part(p, cyl, mat(0xe6dcc4), [0, h / 2, 0], [0.28, h, 0.28]);
    part(p, dome, mat(k === 1 ? shade(cap, 1.15) : cap), [0, h, 0], [1 + h * 0.3, 0.5, 1 + h * 0.3]);
    for (let d = 0; d < 3; d++) part(p, sph, mat(0xf2ead6), [(r() - 0.5) * 0.6, h + 0.2, (r() - 0.5) * 0.6], [0.12, 0.06, 0.12]);
    p.position.set(r() * 1.2 - 0.6, y, r() * 1.2 - 0.6);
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
  for (let k = 0; k < 6; k++) {
    const h = 0.8 + r() * 0.9;
    part(g, cyl, reed, [-1 + r() * 0.5, y + h / 2, -0.6 + r() * 1.2], [0.06, h, 0.06], [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3]);
    if (k % 2) part(g, cyl, mat(0x5a3a22), [-1 + r() * 0.5, y + h + 0.1, -0.6 + r() * 1.2], [0.12, 0.35, 0.12]);
  }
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
  part(g, lump, mat(leaf), [0, y + h + 0.7, 0], [2, 0.9, 2]);
  const moss = mat(shade(leaf, 0.8));
  for (let k = 0; k < 4; k++) part(g, box, moss, [r() * 1.4 - 0.7, y + h + 0.1, r() * 1.4 - 0.7], [0.08, 1.0, 0.08]);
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

const lampPost = (lamp: number, ground: number): Maker => (r) => {
  const g = new THREE.Group();
  const y = base(g, r, 1.1, ground);
  const iron = mat(0x2b2620);
  const h = 2.4 + r() * 0.6;
  part(g, cyl, iron, [0, y + h / 2, 0], [0.14, h, 0.14]);
  part(g, cyl, iron, [0, y + 0.15, 0], [0.4, 0.3, 0.4]);
  part(g, box, mat(lamp, lamp), [0, y + h + 0.25, 0], [0.38, 0.45, 0.38]);
  part(g, pyr, iron, [0, y + h + 0.6, 0], [0.6, 0.3, 0.6], [0, Math.PI / 4, 0]);
  part(g, lump, mat(0x7a7a72), [0.5, y + 0.15, 0.4], [0.5, 0.3, 0.45]);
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
  const iron = mat(0x26262b);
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

// ───────────────────────── stage sets ─────────────────────────

interface StageSet {
  /** terrain miniatures */
  minis: Maker[];
  /** game components (cards, tokens, meeples…) */
  parts: Maker[];
}

/** cards, tokens, meeples and a timer/book in the stage's colours */
function kit(back: number, ink: number, emblem: Emblem, meeple: number, sand: number, extra: Maker[] = []): Maker[] {
  return [deck(back, ink, emblem), meeples(meeple), tokens(shade(back, 1.05), ink, emblem), hourglass(sand), rulebook(back, ink, emblem), scrollMap, ...extra];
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

const SETS: StageSet[] = [
  // 草原
  { minis: [broadleaf(0x5e8c3a, GRASS), stoneWell(0x9a948a, GRASS), fence(0x8a6a44, GRASS)], parts: kit(0x7b2d26, 0xe9d8a6, 'diamond', 0xc0392b, 0xe0c27a) },
  // 砂漠
  { minis: [saguaro(SAND), stepPyramid(0xd9b97e, SAND), columnRuin(0xcfb487, SAND)], parts: kit(0x8a5a24, 0xf6e7c1, 'sun', 0xd98c2b, 0xe3b874) },
  // 氷雪
  { minis: [snowPine(), logCabin(SNOW, true), iceRocks(0xb8dcec, SNOW)], parts: kit(0x1d3557, 0xdbe9f4, 'snow', 0x3a6ea5, 0xf4f9fc) },
  // 火山
  { minis: [ventCone(0x4a3a33, 0xe8590c, ASH), basalt(0x332d2b, 0xe8590c, ASH), charredStump(ASH)], parts: kit(0x6a040f, 0xf0b27a, 'flame', 0x2b2522, 0xe8590c, [candle(0xff8c1a)]) },
  // 墓地
  { minis: [graves(0x8d8a96, DIRT), bareTree(0x3c3236, DIRT), ironFence(0xf2c66b, DIRT)], parts: kit(0x2d1e3e, 0xcfc8d8, 'moon', 0x7d7489, 0xa39bb0, [candle()]) },
  // 魔界
  { minis: [runeCircle(0x5a5060, 0xc23a6a, VOID), hornSpire(0x2a2030, 0xc23a6a, VOID), bones(VOID)], parts: kit(0x10002b, 0xd6a2c4, 'eye', 0x6a1e4a, 0x9a4a7a, [candle(0xd65a8a)]) },
  // 天空
  { minis: [cloudStand(0xf4f4f0), islandStand(0x7fa65a, 0x8d6e53), windmill(0xefe6d2, MEADOW), columnRuin(0xeeeae0, MEADOW)], parts: kit(0x3a5a8c, 0xf4ecd2, 'feather', 0xe0b84a, 0xbde0fe) },
  // 深海
  { minis: [coralReef(SEABED), sunkChest(SEABED), anchor], parts: kit(0x0b2545, 0x9fd8d0, 'wave', 0x2a6f97, 0x7fc8f8) },
  // 機械
  { minis: [gearTower(0xb08a3e, PLATE), crates(PLATE), pipeValve(0x7d8590, PLATE)], parts: kit(0x5c4033, 0xe9dcc9, 'gear', 0xb08a3e, 0xc9bba8) },
  // 毒沼
  { minis: [toadstools(0x8a3a5a, MUD), bog(0x5a6a2a, MUD), mangrove(0x4a4e3a, 0x606c38, MUD)], parts: kit(0x283618, 0xc9d6a0, 'drop', 0x587d44, 0x8fa676) },
  // 混沌
  { minis: [stoneArch(0x5a5468, 0x8a6ad0, DUSK), shardsStand(0x7a6ad0, 0x2a1a60), crystals(0xc04a8a, 0x3a0a2a, DUSK)], parts: kit(0x05050f, 0xd6c27a, 'star', 0x3a3a6a, 0xc04a8a, [candle(0xb08aff)]) },
  // ── 危険度11〜20（・極）──
  // 砂漠・極: night desert with lamps
  { minis: [columnRuin(0x9a8a7a, 0x6a5a6a), stepPyramid(0x8a7a6a, 0x6a5a6a), lampPost(0xf2c66b, 0x6a5a6a), saguaro(0x6a5a6a)], parts: kit(0x1b1736, 0xc9a227, 'sun', 0x3d3a5c, 0xc9a227, [candle()]) },
  // 氷雪・極: aurora night
  { minis: [iceRocks(0x9ab0e8, 0xc2d2e8), snowPine(0xc2d2e8), logCabin(0xc2d2e8, true), crystals(0xb7a6e8, 0x2a1a50, 0xc2d2e8)], parts: kit(0x240046, 0xc2dfe3, 'snow', 0x7b9acc, 0xe0fbfc) },
  // 火山・極: obsidian
  { minis: [basalt(0x161414, 0xc2185b, 0x221c1c), ventCone(0x1b1717, 0xc2185b, 0x221c1c), crystals(0x2a2228, 0x5a0a1a, 0x221c1c)], parts: kit(0x1b1b1b, 0xd94a5a, 'flame', 0x9d0208, 0xc2185b, [candle(0xff5a3a)]) },
  // 墓地・極: blood moon
  { minis: [graves(0x7a6a6e, 0x4a3438), bareTree(0x2a1e22, 0x4a3438), ironFence(0xd9483b, 0x4a3438)], parts: kit(0x3d0008, 0xd9b8b8, 'moon', 0x8a1a2a, 0x8a5a66, [candle(0xff5a3a)]) },
  // 魔界・極: abyss
  { minis: [hornSpire(0x1a1226, 0xd04a9a, 0x1f1830), runeCircle(0x3a2e48, 0xd04a9a, 0x1f1830), bones(0x1f1830)], parts: kit(0x1f1235, 0xe0aaff, 'eye', 0x4a2f7a, 0xe0aaff, [candle(0xd65a8a)]) },
  // 天空・極: sunset sky
  { minis: [cloudStand(0xf2c4b4), islandStand(0xa69a5a, 0x8d5e53), windmill(0xe8d0c0, 0xb89a7a), lampPost(0xf2c66b, 0xb89a7a)], parts: kit(0x6d597a, 0xffe5d9, 'feather', 0xe56b6f, 0xffb4a2) },
  // 深海・極: trench
  { minis: [crystals(0x5ab4b0, 0x0a3a3a, 0x2a3e44), sunkChest(0x2a3e44), coralReef(0x2a3e44)], parts: kit(0x062a33, 0x7fd8c8, 'wave', 0x0f4c5c, 0x5ab4b0, [candle(0x7fd8c8)]) },
  // 機械・極: night factory
  { minis: [gearTower(0x6a7078, 0x2e2e3a), pipeValve(0x4a5058, 0x2e2e3a), crates(0x2e2e3a), lampPost(0x9ad86a, 0x2e2e3a)], parts: kit(0x22223b, 0x9ad86a, 'gear', 0x5a6a7a, 0x9ad86a) },
  // 毒沼・極: toxic
  { minis: [toadstools(0x7a2a7a, 0x3e2e48), bog(0x6a3a7a, 0x3e2e48), mangrove(0x2e2438, 0x5a3d6b, 0x3e2e48)], parts: kit(0x2d1b3a, 0xd6a2e0, 'drop', 0x8a3a8a, 0xc77dff, [candle(0xc77dff)]) },
  // 混沌・極: gilded void
  { minis: [stoneArch(0x2a2620, 0xd9b44a, 0x1a1814), shardsStand(0xd9b44a, 0x4a3a00), crystals(0xd9b44a, 0x3a2a00, 0x1a1814)], parts: kit(0x141414, 0xd9b44a, 'star', 0xb08900, 0xffd700, [candle()]) },
];

/** ハロウィン: the props every stage gets while the season is on */
const HALLOWEEN_SET: StageSet = {
  minis: [pumpkinPatch, graves(0x8d8a96, 0x4a3a2a), cauldron, ghostStand, bareTree(0x2a2024, 0x4a3a2a)],
  parts: kit(0x1b1029, 0xff9f40, 'pumpkin', 0xd9772a, 0xff9f40, [candle(), candle()]),
};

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
    o.rotation.y += r() * Math.PI * 2;
    group.add(o);
  });
  return group;
}
