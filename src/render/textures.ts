import * as THREE from 'three';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function tex(c: HTMLCanvasElement, repeat?: [number, number]): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function groundTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(512, 512);
  const r = rand(7);
  g.fillStyle = '#5b4a36';
  g.fillRect(0, 0, 512, 512);
  // dirt noise
  for (let i = 0; i < 2600; i++) {
    const v = 70 + r() * 40;
    g.fillStyle = `rgba(${v + 20},${v},${v - 25},${0.25 + r() * 0.3})`;
    const s = 2 + r() * 6;
    g.fillRect(r() * 512, r() * 512, s, s);
  }
  // pebbles
  for (let i = 0; i < 120; i++) {
    const x = r() * 512;
    const y = r() * 512;
    const s = 3 + r() * 7;
    g.fillStyle = `rgba(150,140,120,${0.5 + r() * 0.3})`;
    g.beginPath();
    g.ellipse(x, y, s, s * 0.7, r() * 3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.beginPath();
    g.ellipse(x + 1.5, y + 2, s, s * 0.6, 0, 0, Math.PI * 2);
    g.fill();
  }
  // grass tufts
  for (let i = 0; i < 260; i++) {
    const x = r() * 512;
    const y = r() * 512;
    g.strokeStyle = `rgba(${80 + r() * 40},${120 + r() * 50},${50},0.7)`;
    g.lineWidth = 1.5;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 8, y - 4 - r() * 6);
      g.stroke();
    }
  }
  return tex(c, [3, 12]);
}

export function grassTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  const r = rand(11);
  g.fillStyle = '#2f5d34';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = `rgba(${40 + r() * 50},${90 + r() * 70},${40 + r() * 30},0.5)`;
    g.fillRect(r() * 256, r() * 256, 2, 3 + r() * 4);
  }
  return tex(c, [6, 20]);
}

export function stoneTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(512, 256);
  const r = rand(3);
  g.fillStyle = '#4a4458';
  g.fillRect(0, 0, 512, 256);
  const rows = 4;
  const h = 256 / rows;
  for (let y = 0; y < rows; y++) {
    let x = y % 2 ? -40 : 0;
    while (x < 512) {
      const w = 70 + r() * 50;
      const v = 120 + r() * 40;
      g.fillStyle = `rgb(${v - 10},${v - 14},${v + 6})`;
      g.fillRect(x + 3, y * h + 3, w - 6, h - 6);
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(x + 3, y * h + 3, w - 6, 5);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(x + 3, y * h + h - 9, w - 6, 6);
      for (let k = 0; k < 20; k++) {
        g.fillStyle = `rgba(0,0,0,${r() * 0.12})`;
        g.fillRect(x + 3 + r() * (w - 8), y * h + 3 + r() * (h - 8), 3, 3);
      }
      x += w;
    }
  }
  return tex(c, [4, 1]);
}

export function rockTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  const r = rand(5);
  g.fillStyle = '#4d4558';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    const v = 60 + r() * 60;
    g.fillStyle = `rgba(${v},${v - 5},${v + 15},0.5)`;
    g.beginPath();
    g.moveTo(r() * 256, r() * 256);
    g.lineTo(r() * 256, r() * 256);
    g.lineTo(r() * 256, r() * 256);
    g.fill();
  }
  return tex(c, [2, 2]);
}

export function skyTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(16, 512);
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#0b0a24');
  grd.addColorStop(0.45, '#2b1b4f');
  grd.addColorStop(0.75, '#8a3d63');
  grd.addColorStop(1, '#f08a5d');
  g.fillStyle = grd;
  g.fillRect(0, 0, 16, 512);
  const t = tex(c);
  return t;
}

export function radialTexture(inner: string, outer: string): THREE.CanvasTexture {
  const [c, g] = canvas(128, 128);
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner);
  grd.addColorStop(1, outer);
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return tex(c);
}

export function fireTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(128, 128);
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,240,170,1)');
  grd.addColorStop(0.35, 'rgba(255,150,40,0.85)');
  grd.addColorStop(0.75, 'rgba(220,50,10,0.45)');
  grd.addColorStop(1, 'rgba(120,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return tex(c);
}

export function spiralTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  g.translate(128, 128);
  for (let arm = 0; arm < 4; arm++) {
    g.save();
    g.rotate((arm / 4) * Math.PI * 2);
    for (let i = 0; i < 120; i++) {
      const t = i / 120;
      const a = t * 4;
      const rr = t * 120;
      g.fillStyle = `rgba(${170 + t * 80},${90 + t * 60},255,${(1 - t) * 0.8})`;
      g.beginPath();
      g.arc(Math.cos(a) * rr, Math.sin(a) * rr, 6 * (1 - t) + 2, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }
  return tex(c);
}

export function ringTexture(color = '255,255,255'): THREE.CanvasTexture {
  const [c, g] = canvas(128, 128);
  g.strokeStyle = `rgba(${color},1)`;
  g.lineWidth = 7;
  g.beginPath();
  g.arc(64, 64, 56, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = `rgba(${color},0.35)`;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(64, 64, 44, 0, Math.PI * 2);
  g.stroke();
  return tex(c);
}

const PIPS: Record<number, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [[0.27, 0.27], [0.73, 0.73]],
  3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
  4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]],
  5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
  6: [[0.27, 0.22], [0.73, 0.22], [0.27, 0.5], [0.73, 0.5], [0.27, 0.78], [0.73, 0.78]],
};

const diceCache = new Map<string, THREE.CanvasTexture[]>();

/** 6 face textures (face 1..6). `values` = custom numbers instead of pips. */
export function diceFaceTextures(body: number, pip: string, values: number[] | null): THREE.CanvasTexture[] {
  const key = `${body}|${pip}|${values?.join(',') ?? ''}`;
  const hit = diceCache.get(key);
  if (hit) return hit;
  const col = '#' + body.toString(16).padStart(6, '0');
  const out: THREE.CanvasTexture[] = [];
  for (let f = 1; f <= 6; f++) {
    const [c, g] = canvas(128, 128);
    g.fillStyle = col;
    g.fillRect(0, 0, 128, 128);
    const grd = g.createLinearGradient(0, 0, 128, 128);
    grd.addColorStop(0, 'rgba(255,255,255,0.25)');
    grd.addColorStop(1, 'rgba(0,0,0,0.18)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    if (values) {
      g.fillStyle = pip;
      g.font = 'bold 72px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(values[f - 1]), 64, 68);
    } else {
      const red = f === 1 || f === 6;
      for (const [px, py] of PIPS[f]) {
        g.fillStyle = f === 1 ? '#d62828' : pip;
        g.beginPath();
        g.arc(px * 128, py * 128, f === 1 ? 17 : 12, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.25)';
        g.beginPath();
        g.arc(px * 128 - 3, py * 128 - 3, f === 1 ? 5 : 3.5, 0, Math.PI * 2);
        g.fill();
      }
      if (red && f === 6) {
        g.strokeStyle = 'rgba(214,40,40,0.55)';
        g.lineWidth = 5;
        g.strokeRect(10, 10, 108, 108);
      }
    }
    out.push(tex(c));
  }
  diceCache.set(key, out);
  return out;
}

/** Wooden tabletop planks. */
/**
 * The table top: oiled planks of slightly different widths and tones, long wavy grain,
 * a few knots, staggered end joints and darker seams.
 */
export function woodTexture(): THREE.CanvasTexture {
  const S = 1024;
  const [c, g] = canvas(S, S);
  const r = rand(21);
  let y = 0;
  while (y < S) {
    const ph = Math.min(S - y, 88 + Math.floor(r() * 56));
    // each plank its own tone (warm walnut → honey)
    const hue = 24 + r() * 8;
    const light = 24 + r() * 10;
    g.fillStyle = `hsl(${hue}, ${42 + r() * 12}%, ${light}%)`;
    g.fillRect(0, y, S, ph);
    // slow tonal bands along the plank
    for (let k = 0; k < 5; k++) {
      g.fillStyle = `hsla(${hue}, 45%, ${light + (r() - 0.5) * 10}%, 0.35)`;
      g.fillRect(0, y + r() * ph, S, 4 + r() * 18);
    }
    // long wavy grain lines
    for (let k = 0; k < 46; k++) {
      const yy = y + r() * ph;
      const amp = 1 + r() * 4;
      const freq = 0.004 + r() * 0.01;
      const ph0 = r() * 10;
      g.strokeStyle = `hsla(${hue - 4}, 50%, ${10 + r() * 10}%, ${0.12 + r() * 0.22})`;
      g.lineWidth = 0.6 + r() * 1.6;
      g.beginPath();
      for (let x = 0; x <= S; x += 16) {
        const yv = yy + Math.sin(x * freq + ph0) * amp;
        if (x === 0) g.moveTo(x, yv);
        else g.lineTo(x, yv);
      }
      g.stroke();
    }
    // knots with rings
    const knots = r() < 0.6 ? 1 + Math.floor(r() * 2) : 0;
    for (let k = 0; k < knots; k++) {
      const kx = r() * S;
      const ky = y + ph * (0.3 + r() * 0.4);
      for (let ring = 5; ring >= 1; ring--) {
        g.strokeStyle = `hsla(${hue - 6}, 55%, ${8 + ring * 3}%, 0.45)`;
        g.lineWidth = 1.2;
        g.beginPath();
        g.ellipse(kx, ky, ring * 7, ring * 2.6, 0, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = `hsla(${hue - 8}, 60%, 9%, 0.8)`;
      g.beginPath();
      g.ellipse(kx, ky, 5, 2.2, 0, 0, Math.PI * 2);
      g.fill();
    }
    // staggered end joints
    const joints = 1 + Math.floor(r() * 2);
    for (let k = 0; k < joints; k++) {
      const jx = r() * S;
      g.fillStyle = 'rgba(0,0,0,0.5)';
      g.fillRect(jx, y, 2, ph);
      g.fillStyle = 'rgba(255,220,170,0.08)';
      g.fillRect(jx + 2, y, 1, ph);
    }
    // seam between planks: dark gap + a faint highlight on the next edge
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(0, y, S, 2);
    g.fillStyle = 'rgba(255,220,170,0.07)';
    g.fillRect(0, y + 2, S, 1);
    y += ph;
  }
  return tex(c, [6, 6]);
}

/**
 * Printed game board: checkered squares along the lane, a decorated border,
 * a monster nest at the far end and the home zone near the player.
 * Covers width `w` (x) and length `l` (z) in world units; v=0 is the far end.
 */
export interface BoardPalette {
  tileA: string;
  tileB: string;
  border: string;
  accent: string;
  inner: string;
  nest: string;
  home: string;
  homeAccent: string;
}

/** shift a #rrggbb colour lighter (+) or darker (−) by k (−1..1) */
function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(Math.max(0, Math.min(255, k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/**
 * The play board, drawn like a printed tabletop game: slightly uneven inks per square,
 * hand-inked wobbly grid lines, a numbered track along the rails, paper grain and worn edges.
 */
export function boardTexture(w: number, l: number, fieldHalf: number, homeZFromNear: number, p: BoardPalette): THREE.CanvasTexture {
  const ppm = 28; // pixels per meter
  const [c, g] = canvas(Math.round(w * ppm), Math.round(l * ppm));
  const W = c.width;
  const H = c.height;
  const r = rand(9);
  const ink = 'rgba(25,15,8,0.55)';
  // rails
  g.fillStyle = p.border;
  g.fillRect(0, 0, W, H);
  const bx = (w / 2 - fieldHalf) * ppm;
  g.fillStyle = p.inner;
  g.fillRect(bx - 6, 0, W - 2 * bx + 12, H);
  // squares (2m), each printed with a slightly different ink density
  const tile = 2 * ppm; // rows are 2m deep
  const cols = Math.round((2 * fieldHalf) / 2);
  // columns share the field width exactly (15m / 8), so the right rail isn't covered by an extra half square
  const tileW = (W - 2 * bx) / cols;
  const rows = Math.ceil(H / tile);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = bx + i * tileW;
      const y = H - (j + 1) * tile;
      const even = (i + j) % 2 === 0;
      g.fillStyle = shade(even ? p.tileA : p.tileB, (r() - 0.5) * 0.08);
      g.fillRect(x, y, tileW, tile);
      // a little print wear in a corner now and then
      if (r() < 0.18) {
        g.fillStyle = 'rgba(255,255,255,0.10)';
        g.beginPath();
        g.arc(x + (r() < 0.5 ? 4 : tileW - 4), y + (r() < 0.5 ? 4 : tile - 4), 6 + r() * 8, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  // hand-inked grid: lines that wobble a little, not ruler-straight
  g.strokeStyle = ink;
  g.lineWidth = 2;
  const wobbly = (x1: number, y1: number, x2: number, y2: number) => {
    g.beginPath();
    g.moveTo(x1, y1);
    const n = 8;
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      g.lineTo(x1 + (x2 - x1) * t + (r() - 0.5) * 1.6, y1 + (y2 - y1) * t + (r() - 0.5) * 1.6);
    }
    g.stroke();
  };
  for (let i = 0; i <= cols; i++) wobbly(bx + i * tileW, 0, bx + i * tileW, H);
  for (let j = 0; j <= rows; j++) wobbly(bx, H - j * tile, W - bx, H - j * tile);
  // the rails: a row of little inked diamonds, the same on both sides
  for (let j = 0; j < rows; j++) {
    const y = H - (j + 0.5) * tile;
    for (const x of [bx / 2, W - bx / 2]) {
      g.fillStyle = p.accent;
      g.beginPath();
      g.moveTo(x, y - 7);
      g.lineTo(x + 7, y);
      g.lineTo(x, y + 7);
      g.lineTo(x - 7, y);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.35)';
      g.lineWidth = 1.5;
      g.stroke();
    }
  }
  // ink outline around the field
  g.strokeStyle = 'rgba(20,12,6,0.85)';
  g.lineWidth = 5;
  g.strokeRect(bx - 3, -10, W - 2 * bx + 6, H + 20);
  // monster nest at far end
  const nest = 6 * ppm;
  const grd = g.createLinearGradient(0, 0, 0, nest);
  grd.addColorStop(0, p.nest);
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(bx, 0, W - 2 * bx, nest);
  // home zone near the player: a printed band with diagonal hatching
  const hy = H - homeZFromNear * ppm;
  g.fillStyle = p.home;
  g.fillRect(bx, hy, W - 2 * bx, H - hy);
  g.save();
  g.beginPath();
  g.rect(bx, hy, W - 2 * bx, H - hy);
  g.clip();
  g.strokeStyle = p.homeAccent;
  g.globalAlpha = 0.35;
  g.lineWidth = 6;
  for (let x = bx - (H - hy); x < W; x += 22) {
    g.beginPath();
    g.moveTo(x, H);
    g.lineTo(x + (H - hy), hy);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = 'rgba(20,12,6,0.85)';
  g.lineWidth = 6;
  wobbly(bx, hy, W - bx, hy);
  // paper grain + worn edges over everything
  for (let k = 0; k < (W * H) / 90; k++) {
    g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  for (let k = 0; k < 60; k++) {
    // short paper fibres
    g.strokeStyle = 'rgba(0,0,0,0.05)';
    g.lineWidth = 1;
    const x = r() * W;
    const y = r() * H;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 30);
    g.stroke();
  }
  const edge = g.createLinearGradient(0, 0, W, 0);
  edge.addColorStop(0, 'rgba(0,0,0,0.28)');
  edge.addColorStop(0.08, 'rgba(0,0,0,0)');
  edge.addColorStop(0.92, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(0,0,0,0.28)');
  g.fillStyle = edge;
  g.fillRect(0, 0, W, H);
  const t = tex(c);
  return t;
}
