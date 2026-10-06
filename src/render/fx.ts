import * as THREE from 'three';

/** Pooled cube particles in a single InstancedMesh. */
export class Particles {
  mesh: THREE.InstancedMesh;
  private pos: Float32Array;
  private vel: Float32Array;
  private life: Float32Array;
  private maxLife: Float32Array;
  private size: Float32Array;
  private grav: Float32Array;
  private n = 0;
  private dummy = new THREE.Object3D();
  private color = new THREE.Color();

  constructor(public max: number) {
    const g = new THREE.BoxGeometry(1, 1, 1);
    const m = new THREE.MeshBasicMaterial({ vertexColors: false, transparent: true, depthWrite: false });
    this.mesh = new THREE.InstancedMesh(g, m, max);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.pos = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.size = new Float32Array(max);
    this.grav = new Float32Array(max);
  }

  spawn(x: number, y: number, z: number, color: number, count: number, speed = 4, size = 0.18, life = 0.6, gravity = 12, up = 3) {
    for (let k = 0; k < count; k++) {
      if (this.n >= this.max) return;
      const i = this.n++;
      this.pos[i * 3] = x;
      this.pos[i * 3 + 1] = y;
      this.pos[i * 3 + 2] = z;
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.vel[i * 3] = Math.cos(a) * s;
      this.vel[i * 3 + 1] = up * (0.5 + Math.random());
      this.vel[i * 3 + 2] = Math.sin(a) * s;
      this.life[i] = this.maxLife[i] = life * (0.6 + Math.random() * 0.6);
      this.size[i] = size * (0.6 + Math.random() * 0.8);
      this.grav[i] = gravity;
      this.color.setHex(color);
      this.mesh.setColorAt(i, this.color);
    }
  }

  update(dt: number) {
    let i = 0;
    while (i < this.n) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        // swap with last
        const last = --this.n;
        if (i !== last) {
          for (let k = 0; k < 3; k++) {
            this.pos[i * 3 + k] = this.pos[last * 3 + k];
            this.vel[i * 3 + k] = this.vel[last * 3 + k];
          }
          this.life[i] = this.life[last];
          this.maxLife[i] = this.maxLife[last];
          this.size[i] = this.size[last];
          this.grav[i] = this.grav[last];
          this.mesh.getColorAt(last, this.color);
          this.mesh.setColorAt(i, this.color);
        }
        continue;
      }
      this.vel[i * 3 + 1] -= this.grav[i] * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      if (this.pos[i * 3 + 1] < 0.05) {
        this.pos[i * 3 + 1] = 0.05;
        this.vel[i * 3 + 1] *= -0.3;
        this.vel[i * 3] *= 0.7;
        this.vel[i * 3 + 2] *= 0.7;
      }
      const k = this.life[i] / this.maxLife[i];
      const s = this.size[i] * Math.min(1, k * 2);
      this.dummy.position.set(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]);
      this.dummy.rotation.set(k * 6, k * 4, 0);
      this.dummy.scale.set(s, s, s);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      i++;
    }
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  clear() {
    this.n = 0;
    this.mesh.count = 0;
  }
}

interface Transient {
  obj: THREE.Object3D;
  t: number;
  dur: number;
  update: (k: number, obj: THREE.Object3D) => void;
}

/** Short-lived effect meshes (explosions, rings, bolts). */
export class Transients {
  list: Transient[] = [];
  constructor(private scene: THREE.Scene) {}

  add(obj: THREE.Object3D, dur: number, update: (k: number, obj: THREE.Object3D) => void) {
    this.scene.add(obj);
    this.list.push({ obj, t: 0, dur, update });
    update(0, obj);
  }

  update(dt: number) {
    for (const tr of this.list) {
      tr.t += dt;
      tr.update(Math.min(1, tr.t / tr.dur), tr.obj);
    }
    const dead = this.list.filter((t) => t.t >= t.dur);
    for (const d of dead) {
      this.scene.remove(d.obj);
      d.obj.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.userData.ownMat) (m.material as THREE.Material).dispose();
      });
    }
    this.list = this.list.filter((t) => t.t < t.dur);
  }

  clear() {
    for (const t of this.list) this.scene.remove(t.obj);
    this.list = [];
  }
}

export interface FloatEntry { el: HTMLDivElement; x: number; y: number; z: number; vy: number; t: number; dur: number; scale: number }

/** DOM floating labels projected from world space. */
export class FloatingText {
  private pool: HTMLDivElement[] = [];
  private active: FloatEntry[] = [];
  private v = new THREE.Vector3();

  constructor(private root: HTMLElement, private camera: THREE.Camera, private max = 70) {}

  add(text: string, x: number, y: number, z: number, cls: string, dur = 0.8, vy = 2.2, scale = 1): FloatEntry {
    if (this.active.length >= this.max) {
      const old = this.active.shift()!;
      old.el.style.display = 'none';
      this.pool.push(old.el);
    }
    const el = this.pool.pop() ?? this.make();
    el.className = 'ftxt ' + cls;
    el.textContent = text;
    el.style.display = 'block';
    const entry: FloatEntry = { el, x, y, z, vy, t: 0, dur, scale };
    this.active.push(entry);
    return entry;
  }

  /** still on screen? (entries are recycled) */
  alive(e: FloatEntry) {
    return this.active.includes(e);
  }

  /** replace the text of a live entry and give it a little pop */
  bump(e: FloatEntry, text: string, cls?: string) {
    e.el.textContent = text;
    if (cls) e.el.className = 'ftxt ' + cls;
    e.t = Math.min(e.t, 0.1);
  }

  private make() {
    const el = document.createElement('div');
    this.root.appendChild(el);
    return el;
  }

  update(dt: number, w: number, h: number) {
    for (const a of this.active) {
      a.t += dt;
      a.y += a.vy * dt;
      a.vy *= 0.94;
      this.v.set(a.x, a.y, a.z).project(this.camera);
      const k = a.t / a.dur;
      const sx = (this.v.x * 0.5 + 0.5) * w;
      const sy = (-this.v.y * 0.5 + 0.5) * h;
      const pop = k < 0.15 ? 0.6 + (k / 0.15) * 0.6 : 1.2 - Math.min(0.2, (k - 0.15) * 0.6);
      a.el.style.transform = `translate(-50%,-50%) translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) scale(${(pop * a.scale).toFixed(2)})`;
      a.el.style.opacity = String(k > 0.7 ? (1 - k) / 0.3 : 1);
    }
    const keep: typeof this.active = [];
    for (const a of this.active) {
      if (a.t >= a.dur) {
        a.el.style.display = 'none';
        this.pool.push(a.el);
      } else keep.push(a);
    }
    this.active = keep;
  }

  clear() {
    for (const a of this.active) {
      a.el.style.display = 'none';
      this.pool.push(a.el);
    }
    this.active = [];
  }
}

/** Screen-space enemy HP bars (always on top, readable at any distance). */
export class HpBars {
  private pool: HTMLDivElement[] = [];
  private used = 0;
  private v = new THREE.Vector3();
  private root: HTMLDivElement;

  constructor(parent: HTMLElement, private camera: THREE.PerspectiveCamera) {
    this.root = document.createElement('div');
    this.root.className = 'hpbars';
    parent.prepend(this.root);
  }

  begin() {
    this.used = 0;
  }

  /** world position of the bar's center, enemy width in meters, hp ratio */
  bar(x: number, y: number, z: number, widthM: number, ratio: number, elite: boolean, w: number, h: number, shield = -1) {
    this.v.set(x, y, z).project(this.camera);
    if (this.v.z > 1) return;
    const dist = this.camera.position.distanceTo(new THREE.Vector3(x, y, z));
    const ppm = h / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * dist);
    const px = Math.max(30, Math.min(84, widthM * ppm));
    let el = this.pool[this.used];
    if (!el) {
      el = document.createElement('div');
      el.className = 'hpb';
      el.innerHTML = '<i></i><b></b>';
      this.root.appendChild(el);
      this.pool.push(el);
    }
    this.used++;
    const sx = (this.v.x * 0.5 + 0.5) * w;
    const sy = (-this.v.y * 0.5 + 0.5) * h;
    el.style.display = 'block';
    el.style.width = `${px.toFixed(0)}px`;
    el.style.transform = `translate(${(sx - px / 2).toFixed(1)}px,${(sy - 4).toFixed(1)}px)`;
    el.className = elite ? 'hpb elite' : 'hpb';
    const fill = el.firstChild as HTMLElement;
    fill.style.width = `${(Math.max(0, ratio) * 100).toFixed(1)}%`;
    fill.style.background = ratio > 0.6 ? '#4ade80' : ratio > 0.3 ? '#facc15' : '#ef4444';
    // shield (危険度3+): a blue strip over the HP
    const sh = el.lastChild as HTMLElement;
    sh.style.width = shield > 0 ? `${(shield * 100).toFixed(1)}%` : '0';
  }

  end() {
    for (let i = this.used; i < this.pool.length; i++) this.pool[i].style.display = 'none';
  }
}
