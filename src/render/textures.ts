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
export function woodTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(512, 512);
  const r = rand(21);
  const plank = 64;
  for (let y = 0; y < 512; y += plank) {
    const base = 70 + r() * 25;
    g.fillStyle = `rgb(${base + 40},${base + 12},${base - 18})`;
    g.fillRect(0, y, 512, plank);
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = `rgba(${40 + r() * 30},${20 + r() * 15},${5},${0.15 + r() * 0.2})`;
      g.lineWidth = 1 + r() * 2;
      const yy = y + r() * plank;
      g.beginPath();
      g.moveTo(0, yy);
      g.bezierCurveTo(170, yy + (r() - 0.5) * 10, 340, yy + (r() - 0.5) * 10, 512, yy + (r() - 0.5) * 6);
      g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillRect(0, y, 512, 3);
  }
  return tex(c, [8, 8]);
}

/**
 * Printed game board: checkered squares along the lane, a decorated border,
 * a monster nest at the far end and the home zone near the player.
 * Covers width `w` (x) and length `l` (z) in world units; v=0 is the far end.
 */
export function boardTexture(w: number, l: number, fieldHalf: number, homeZFromNear: number): THREE.CanvasTexture {
  const ppm = 28; // pixels per meter
  const [c, g] = canvas(Math.round(w * ppm), Math.round(l * ppm));
  const W = c.width;
  const H = c.height;
  // border
  g.fillStyle = '#7b2d26';
  g.fillRect(0, 0, W, H);
  const bx = (w / 2 - fieldHalf) * ppm;
  g.fillStyle = '#e9d8a6';
  g.fillRect(bx - 6, 0, W - 2 * bx + 12, H);
  // border pattern (little diamonds)
  g.fillStyle = '#f4a261';
  for (let y = 10; y < H; y += 28) {
    for (const x of [bx / 2, W - bx / 2]) {
      g.beginPath();
      g.moveTo(x, y - 8);
      g.lineTo(x + 8, y);
      g.lineTo(x, y + 8);
      g.lineTo(x - 8, y);
      g.fill();
    }
  }
  // squares (2m)
  const tile = 2 * ppm;
  const cols = Math.round((2 * fieldHalf) / 2);
  const rows = Math.ceil(H / tile);
  const r = rand(9);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = bx + i * tile;
      const y = H - (j + 1) * tile;
      const even = (i + j) % 2 === 0;
      g.fillStyle = even ? '#f2e8cf' : '#a7c4a0';
      const pad = 3;
      g.beginPath();
      g.roundRect(x + pad, y + pad, tile - pad * 2, tile - pad * 2, 7);
      g.fill();
      g.fillStyle = 'rgba(0,0,0,0.05)';
      for (let k = 0; k < 6; k++) g.fillRect(x + r() * tile, y + r() * tile, 3, 3);
    }
  }
  // distance numbers every 10 m
  g.fillStyle = 'rgba(80,50,30,0.35)';
  g.font = `bold ${ppm * 1.1}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let m = 10; m <= 40; m += 10) {
    const y = H - (homeZFromNear + m) * ppm;
    g.fillText(String(m), bx / 2, y);
    g.fillText(String(m), W - bx / 2, y);
  }
  // monster nest at far end
  const nest = 6 * ppm;
  const grd = g.createLinearGradient(0, 0, 0, nest);
  grd.addColorStop(0, '#3c096c');
  grd.addColorStop(1, 'rgba(60,9,108,0)');
  g.fillStyle = grd;
  g.fillRect(bx, 0, W - 2 * bx, nest);
  // home zone near the player
  const hy = H - homeZFromNear * ppm;
  g.fillStyle = '#e9c46a';
  g.fillRect(bx, hy, W - 2 * bx, H - hy);
  g.fillStyle = '#d4a017';
  for (let x = bx; x < W - bx; x += 24) g.fillRect(x, hy, 12, 10);
  g.strokeStyle = '#7b2d26';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(bx, hy);
  g.lineTo(W - bx, hy);
  g.stroke();
  // label the home zone so players know what they are protecting
  g.fillStyle = 'rgba(123,45,38,0.55)';
  g.font = `900 ${ppm * 0.9}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const x of [bx + (W - 2 * bx) * 0.2, bx + (W - 2 * bx) * 0.8]) g.fillText('自陣', x, hy + ppm * 1.1);
  // and the monster nest
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.fillText('魔物の巣', W / 2, ppm * 1.2);
  const t = tex(c);
  return t;
}
