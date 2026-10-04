import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

export function createDiceFaceTexture(pip: number, baseColor = '#ffffff', dotColor = '#1e293b'): THREE.CanvasTexture {
  const cacheKey = `${pip}_${baseColor}_${dotColor}`;
  if (textureCache.has(cacheKey)) {
    return textureCache.get(cacheKey)!;
  }

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Background with subtle rounded inset
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle border / inner bevel
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, size - 12, size - 12);

  // Dot drawing helper
  const drawDot = (x: number, y: number, radius = 22, color = dotColor) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    // Subtle 3D pip highlight
    ctx.beginPath();
    ctx.arc(x - 4, y - 4, radius * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.fill();
  };

  const center = size / 2;
  const q1 = size * 0.28;
  const q3 = size * 0.72;

  // Face 1 has a larger, distinctive crimson/gold dot
  const specialDot1 = pip === 1 ? '#e11d48' : dotColor;

  switch (pip) {
    case 1:
      drawDot(center, center, 36, specialDot1);
      break;
    case 2:
      drawDot(q1, q1);
      drawDot(q3, q3);
      break;
    case 3:
      drawDot(q1, q1);
      drawDot(center, center);
      drawDot(q3, q3);
      break;
    case 4:
      drawDot(q1, q1);
      drawDot(q3, q1);
      drawDot(q1, q3);
      drawDot(q3, q3);
      break;
    case 5:
      drawDot(q1, q1);
      drawDot(q3, q1);
      drawDot(center, center);
      drawDot(q1, q3);
      drawDot(q3, q3);
      break;
    case 6:
      drawDot(q1, q1);
      drawDot(q3, q1);
      drawDot(q1, center);
      drawDot(q3, center);
      drawDot(q1, q3);
      drawDot(q3, q3);
      break;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  textureCache.set(cacheKey, texture);
  return texture;
}

// Map face indices to pip values [right, left, top, bottom, front, back]
export const FACE_PIPS = [1, 6, 2, 5, 3, 4];

export function createDiceMaterials(baseColor = '#f8fafc', dotColor = '#0f172a'): THREE.MeshStandardMaterial[] {
  return FACE_PIPS.map((pip) => {
    return new THREE.MeshStandardMaterial({
      map: createDiceFaceTexture(pip, baseColor, dotColor),
      roughness: 0.25,
      metalness: 0.1,
    });
  });
}
