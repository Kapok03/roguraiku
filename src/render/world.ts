import * as THREE from 'three';
import { TEXT as X } from '../config/text';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  FIELD_HALF_W, SPAWN_Z, THROW_ORIGIN, WALL_Z, type Die, type Enemy, type Game, type GameEvent, type Projectile, type Zone,
} from '../core/game';
import { buildCommander, buildEnemy, sharedGeo, type EnemyModel } from './models';
import { buildStageProps } from './props';
import { SK } from '../core/cards';
import { EVOS, SKILLS, STATS } from '../config/cards';
import { fmt } from '../core/format';

/** 兵士ダイス: colour of the magic bolt per skill */
const MAGIC_COLOR: Record<string, number> = {
  lightning: 0xbde0fe, explosion: 0xff7b00, frost: 0x90e0ef, fire: 0xff4800, poison: 0x9ef01a, curse: 0x9d4edd,
  gravity: 0x5a189a, meteor: 0xffb703, typhoon: 0xcaf0f8, chain: 0xff5400, bounce: 0xffd166, split: 0xff70a6, soldier: 0x7dd3fc,
  midas: 0xffc300, sanctuary: 0xffe8a3, shackle: 0xadb5bd, shadow: 0x7b2cbf, mirror: 0xe0fbfc,
};
import { LOOKS, THEMES } from '../core/themes';
import { SEASONS, isSeasonId, seasonLook, type SeasonId } from '../core/season';
import type { HatStyle } from '../config/seasons';
import { visualScale } from '../core/enemies';
import { FloatingText, HpBars, Particles, Transients } from './fx';
import {
  boardTexture, diceFaceTextures, fireTexture, radialTexture, ringTexture, spiralTexture, woodTexture,
} from './textures';

// material index order for BoxGeometry: +x, -x, +y, -y, +z, -z
const FACE_LAYOUT = [2, 5, 1, 6, 3, 4];
const FACE_UP: Record<number, THREE.Quaternion> = (() => {
  const q = (axis: THREE.Vector3, a: number) => new THREE.Quaternion().setFromAxisAngle(axis, a);
  const X = new THREE.Vector3(1, 0, 0);
  const Z = new THREE.Vector3(0, 0, 1);
  return {
    1: new THREE.Quaternion(),
    6: q(X, Math.PI),
    2: q(Z, Math.PI / 2),
    5: q(Z, -Math.PI / 2),
    3: q(X, -Math.PI / 2),
    4: q(X, Math.PI / 2),
  };
})();

/** core / glow colours of enemy missiles */
const MISSILE_COLORS: Partial<Record<Projectile['kind'], [number, number]>> = {
  ice: [0xcaf0f8, 0x4cc9f0],
  skull: [0xe0aaff, 0x7b2cbf],
  bolt: [0xfffbd6, 0xffd60a],
  water: [0xcaf0f8, 0x0096c7],
  acid: [0xd9ed92, 0x70e000],
};

interface EnemyView {
  model: EnemyModel;
  flash: number;
  dying: number;
  lastHp: number;
  /** bubble shown while the enemy's shield still blocks hits */
  shield?: THREE.Mesh;
}

interface DieView {
  mesh: THREE.Mesh;
  q: THREE.Quaternion;
  settleFrom: THREE.Quaternion | null;
  settleT: number;
  yaw: number;
  trail: number;
}

export interface DiceLook {
  color: number;
  pip: string;
  values: number[] | null;
}

export class World {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  particles: Particles;
  transients: Transients;
  texts: FloatingText;

  private enemyViews = new Map<number, EnemyView>();
  private dieViews = new Map<number, DieView>();
  private zoneViews = new Map<number, THREE.Object3D>();
  private soldierViews = new Map<number, THREE.Object3D>();
  private meteorViews = new Map<number, THREE.Object3D>();
  private projViews = new Map<number, THREE.Object3D>();
  private dieGeo = new RoundedBoxGeometry(1, 1, 1, 3, 0.14);
  private dieMats: THREE.MeshStandardMaterial[] = [];
  private turretMeshes: THREE.Object3D[] = [];
  private commander: THREE.Group;
  private wallMesh!: THREE.Mesh;
  private wallMat!: THREE.MeshLambertMaterial;
  private torches: THREE.Mesh[] = [];
  private portal!: THREE.Mesh;
  private thorns!: THREE.Group;
  private boardTop!: THREE.MeshLambertMaterial;
  private boardDims: [number, number, number] = [0, 0, 0];
  private tableMat!: THREE.MeshLambertMaterial;
  private themeIdx = 0;
  private boardSideMat!: THREE.MeshLambertMaterial;
  private thornZone!: THREE.Mesh;
  private thornEdge!: THREE.Mesh;
  private moat!: THREE.Group;
  private moatEdge!: THREE.Mesh;
  private moatMat!: THREE.MeshBasicMaterial;

  private aimGroup = new THREE.Group();
  private aimRings: THREE.Mesh[] = [];
  private aimDots: THREE.Mesh[] = [];

  private shake = 0;
  private camBase = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private time = 0;
  private throwAnim = 0;
  width = 1;
  height = 1;
  quality: 'high' | 'low' = 'high';
  shakeEnabled = true;
  numbersEnabled = true;
  /** settings: the number shown where a die lands */
  facesEnabled = true;
  /** settings: 直撃!・会心!・ゾロ目! and the other little words */
  popupsEnabled = true;
  menuMode = true;

  hpBars: HpBars;
  private fireTex = fireTexture();
  private spiralTex = spiralTexture();
  private ringTex = ringTexture();
  private glowTex = radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  private freezeColor = new THREE.Color(0x4cc9f0);
  private poisonColor = new THREE.Color(0x70e000);
  private curseColor = new THREE.Color(0x9d4edd);
  private goldColor = new THREE.Color(0xffc300);
  private rootColor = new THREE.Color(0x8a96a6);
  private flashColor = new THREE.Color(0xffffff);
  private eliteColor = new THREE.Color(0xffb703);

  constructor(private container: HTMLElement, textRoot: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
    this.scene.background = new THREE.Color(0x1c120c);
    this.scene.fog = new THREE.Fog(0x1c120c, 45, 110);

    this.buildEnvironment();
    this.commander = buildCommander();
    this.commander.position.set(THROW_ORIGIN.x - 0.6, 0, THROW_ORIGIN.z + 0.2);
    this.commander.scale.setScalar(0.85);
    this.scene.add(this.commander);

    this.particles = new Particles(900);
    this.scene.add(this.particles.mesh);
    this.transients = new Transients(this.scene);
    this.texts = new FloatingText(textRoot, this.camera);
    this.hpBars = new HpBars(textRoot, this.camera);

    this.buildAim();
    this.resize();
  }

  private props!: THREE.Group;

  private makeProps(theme: number): THREE.Group {
    const sc = this.seasonCfg;
    return buildStageProps(theme, -0.45, (i, r) => {
      const texs = sc
        ? diceFaceTextures(i % 2 ? sc.dice.body : 0x2b1b12, i % 2 ? sc.dice.pip : '#' + sc.hatColor.toString(16).padStart(6, '0'), null)
        : diceFaceTextures(i % 2 ? 0xd62828 : 0xf8f4e3, i % 2 ? '#ffffff' : '#1b1b2f', null);
      const big = new THREE.Mesh(
        this.dieGeo,
        FACE_LAYOUT.map((f) => new THREE.MeshStandardMaterial({ map: texs[f - 1], roughness: 0.35 })),
      );
      big.scale.setScalar(1.8);
      big.position.y = 0.9;
      big.quaternion.copy(FACE_UP[1 + (i % 6)]).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 3));
      big.castShadow = true;
      return big;
    }, this.season === 'none' ? null : this.season);
  }

  private celebrateT = 0;
  private fireworkT = 0;
  /** 最終難易度クリア: denser, mostly golden fireworks */
  private grandCelebration = false;

  /** fireworks over the board for `seconds` (final boss defeated) */
  celebrate(seconds: number, grand = false) {
    this.celebrateT = seconds;
    this.grandCelebration = grand;
    this.fireworkT = 0;
    this.addShake(1.2);
  }

  private updateCelebration(dt: number) {
    if (this.celebrateT <= 0 || dt <= 0) return;
    this.celebrateT -= dt;
    this.fireworkT -= dt;
    if (this.fireworkT > 0) return;
    this.fireworkT = this.grandCelebration ? 0.07 + Math.random() * 0.08 : 0.18 + Math.random() * 0.15;
    const colors = this.grandCelebration
      ? [0xffd60a, 0xffd60a, 0xffe8a3, 0xffb703, 0xff006e, 0x4cc9f0, 0xffffff]
      : [0xffd60a, 0xff006e, 0x4cc9f0, 0x80ffdb, 0xc77dff, 0xff7b00];
    const x = (Math.random() - 0.5) * 16;
    const z = -6 - Math.random() * 30;
    const y = 5 + Math.random() * 5;
    const c = colors[Math.floor(Math.random() * colors.length)];
    this.particles.spawn(x, y, z, c, 40, 9, 0.22, 1.3, 5, 3);
    this.particles.spawn(x, y, z, 0xffffff, 10, 4, 0.15, 0.6, 3, 2);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1, 32),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    );
    ring.userData.ownMat = true;
    ring.position.set(x, y, z);
    ring.lookAt(this.camera.position);
    this.transients.add(ring, 0.6, (k, o) => {
      o.scale.setScalar(1 + k * 6);
      ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 1 - k;
    });
  }

  /** ハロウィン・クリスマス etc. — changes props, sky, board, dice, soldiers and enemies (config/seasons.ts) */
  season: 'none' | SeasonId = 'none';
  setSeason(season: 'none' | SeasonId) {
    if (!isSeasonId(season)) season = 'none';
    if (season === this.season) return;
    this.season = season;
    this.dressCommander();
    const idx = this.themeIdx;
    this.themeIdx = -1; // force a rebuild of the board look
    this.setTheme(idx);
  }
  get seasonCfg() {
    return this.season === 'none' ? null : SEASONS[this.season];
  }

  /** シーズン: the player's piece wears the season's hat too (instead of its crown), in the season's colour */
  private commanderHat?: THREE.Group;
  private dressCommander() {
    const c = this.commander;
    if (this.commanderHat) c.remove(this.commanderHat);
    this.commanderHat = undefined;
    const sc = this.seasonCfg;
    for (const m of c.userData.crown as THREE.Mesh[]) m.visible = !sc;
    (c.userData.body as THREE.MeshStandardMaterial).color.setHex(sc?.heroColor ?? 0xc1121f);
    if (!sc) return;
    const hat = this.seasonHat(sc.hat, sc.hatColor, sc.hatAccent);
    hat.scale.setScalar(0.85);
    hat.position.y = 1.98;
    hat.traverse((o) => (o.castShadow = true));
    c.add(hat);
    this.commanderHat = hat;
  }

  private hatMats = new Map<number, THREE.MeshLambertMaterial>();
  private hatMat(c: number) {
    let m = this.hatMats.get(c);
    if (!m) this.hatMats.set(c, (m = new THREE.MeshLambertMaterial({ color: c, flatShading: true })));
    return m;
  }

  /** シーズンの頭の飾り (unit size, sits on top of the head) */
  private seasonHat(style: HatStyle, color: number, accent: number): THREE.Group {
    const g = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], sc: [number, number, number], rz = 0) => {
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.set(...p);
      mesh.scale.set(...sc);
      mesh.rotation.z = rz;
      g.add(mesh);
      return mesh;
    };
    const c = this.hatMat(color);
    const a = this.hatMat(accent);
    switch (style) {
      case 'witch':
        add(sharedGeo.cyl, c, [0, 0, 0], [0.9, 0.06, 0.9]);
        add(sharedGeo.cone, c, [0, 0.4, 0], [0.5, 0.8, 0.5], 0.25);
        add(sharedGeo.cyl, a, [0, 0.1, 0], [0.52, 0.1, 0.52]);
        break;
      case 'santa':
        add(sharedGeo.cyl, a, [0, 0.03, 0], [0.62, 0.14, 0.62]);
        add(sharedGeo.cone, c, [0.05, 0.38, 0], [0.5, 0.65, 0.5], -0.45);
        add(sharedGeo.sphereSmooth, a, [0.3, 0.62, 0], [0.18, 0.18, 0.18]);
        break;
      case 'band':
        add(sharedGeo.cyl, c, [0, -0.1, 0], [0.62, 0.14, 0.62]);
        add(sharedGeo.cyl, a, [0, -0.1, 0], [0.63, 0.05, 0.63]);
        add(sharedGeo.box, c, [-0.12, -0.05, -0.3], [0.08, 0.22, 0.04], 0.6);
        add(sharedGeo.box, c, [0.12, -0.05, -0.3], [0.08, 0.22, 0.04], -0.6);
        break;
      case 'flower':
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2;
          add(sharedGeo.sphereSmooth, c, [0.22 + Math.cos(ang) * 0.12, 0.02, Math.sin(ang) * 0.12], [0.14, 0.06, 0.14]);
        }
        add(sharedGeo.sphereSmooth, a, [0.22, 0.04, 0], [0.09, 0.07, 0.09]);
        break;
      case 'straw':
        add(sharedGeo.cyl, c, [0, 0, 0], [1.1, 0.05, 1.1]);
        add(sharedGeo.cyl, c, [0, 0.14, 0], [0.55, 0.28, 0.55]);
        add(sharedGeo.cyl, a, [0, 0.07, 0], [0.57, 0.08, 0.57]);
        break;
    }
    return g;
  }

  /** switch the board look (LOOKS index: 0〜10 = stages, 11〜20 = ・極) */
  setTheme(index: number) {
    this.lastDraw = 0;
    if (index === this.themeIdx) return;
    this.themeIdx = index;
    const t = this.season !== 'none' ? seasonLook(this.season) : LOOKS[index] ?? THEMES[0];
    const [bw, bl, home] = this.boardDims;
    this.boardTop.map?.dispose();
    this.boardTop.map = boardTexture(bw, bl, FIELD_HALF_W, home, t);
    this.boardTop.needsUpdate = true;
    this.boardSideMat.color.set(t.border);
    this.tableMat.color.setHex(t.table);
    (this.scene.background as THREE.Color).setHex(t.bg);
    this.scene.fog!.color.setHex(t.bg);
    (this.portal.material as THREE.MeshBasicMaterial).color.setHex(t.portal);
    this.scene.remove(this.props);
    this.props.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
    });
    this.props = this.makeProps(index);
    this.scene.add(this.props);
  }

  setQuality(q: 'high' | 'low') {
    this.quality = q;
    this.renderer.shadowMap.enabled = q === 'high';
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.material) (m.material as THREE.Material).needsUpdate = true;
    });
    this.resize();
  }

  // ───────────────────────────── environment ─────────────────────────────
  private buildEnvironment() {
    // warm "lamp over the table" lighting
    const hemi = new THREE.HemisphereLight(0xfff1d6, 0x5a3d28, 1.5);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe0b3, 2.6);
    sun.position.set(-10, 26, 10);
    sun.target.position.set(0, 0, -18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera;
    sc.left = -16;
    sc.right = 16;
    sc.top = 34;
    sc.bottom = -34;
    sc.near = 1;
    sc.far = 90;
    sun.shadow.bias = -0.0015;
    this.scene.add(sun, sun.target);

    // tabletop
    this.tableMat = new THREE.MeshLambertMaterial({ map: woodTexture() });
    const table = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), this.tableMat);
    table.rotation.x = -Math.PI / 2;
    table.position.set(0, -0.45, -25);
    table.receiveShadow = true;
    this.scene.add(table);

    // the game board
    const near = 6;
    const far = SPAWN_Z - 8;
    const bw = FIELD_HALF_W * 2 + 3;
    const bl = near - far;
    const boardTop = new THREE.MeshLambertMaterial({ map: boardTexture(bw, bl, FIELD_HALF_W, near - (WALL_Z - 0.2), THEMES[0]) });
    this.boardTop = boardTop;
    this.boardDims = [bw, bl, near - (WALL_Z - 0.2)];
    const boardSide = new THREE.MeshLambertMaterial({ color: 0x5c1f1a });
    this.boardSideMat = boardSide;
    const board = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.45, bl), [boardSide, boardSide, boardTop, boardSide, boardSide, boardSide]);
    board.position.set(0, -0.225, (near + far) / 2);
    board.receiveShadow = true;
    board.castShadow = true;
    this.scene.add(board);

    // tabletop props (change with the stage theme)
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5e3b26, flatShading: true });
    this.props = this.makeProps(0);
    this.scene.add(this.props);

    // monster nest: swirling spawn tile at the far end of the board
    this.portal = new THREE.Mesh(
      new THREE.CircleGeometry(4.5, 40),
      new THREE.MeshBasicMaterial({ map: this.spiralTex, color: 0xc77dff, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.portal.rotation.x = -Math.PI / 2;
    this.portal.position.set(0, 0.03, SPAWN_Z - 2);
    this.scene.add(this.portal);

    // home zone: printed on the board; this transparent overlay tints red as HP drops
    this.wallMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
    this.wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(FIELD_HALF_W * 2, 6), this.wallMat);
    this.wallMesh.rotation.x = -Math.PI / 2;
    this.wallMesh.position.set(0, 0.02, 2.8);
    this.scene.add(this.wallMesh);
    const crenMat = new THREE.MeshLambertMaterial({ color: 0x6d6580, flatShading: true });
    // candle pieces at the corners of the home line
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb703 });
    const waxMat = new THREE.MeshLambertMaterial({ color: 0xf1e9d2 });
    for (const x of [-FIELD_HALF_W - 0.75, FIELD_HALF_W + 0.75]) {
      const wax = new THREE.Mesh(sharedGeo.cyl, waxMat);
      wax.scale.set(0.45, 1.2, 0.45);
      wax.position.set(x, 0.6, -0.2);
      wax.castShadow = true;
      this.scene.add(wax);
      const fl = new THREE.Mesh(sharedGeo.sphere, flameMat);
      fl.scale.set(0.3, 0.45, 0.3);
      fl.position.set(x, 1.45, -0.2);
      this.scene.add(fl);
      this.torches.push(fl);
    }
    void trunkMat;
    // thorn field (visible with the thorns skill)
    this.thorns = new THREE.Group();
    const spikeMat = new THREE.MeshLambertMaterial({ color: 0x8d99ae, flatShading: true });
    for (let i = 0; i < 70; i++) {
      const sp = new THREE.Mesh(sharedGeo.cone, spikeMat);
      sp.scale.set(0.25, 0.6 + Math.random() * 0.5, 0.25);
      // spread over the whole trap; z is placed every frame from the current range
      sp.userData.t = Math.random();
      sp.position.set(-FIELD_HALF_W + 0.3 + Math.random() * (FIELD_HALF_W * 2 - 0.6), 0.3, -1);
      sp.rotation.set((Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6);
      this.thorns.add(sp);
    }
    // a bright line marks where the trap ends
    this.thornEdge = new THREE.Mesh(
      new THREE.PlaneGeometry(FIELD_HALF_W * 2, 0.18),
      new THREE.MeshBasicMaterial({ color: 0xff4d6d, transparent: true, opacity: 0.85, depthWrite: false }),
    );
    this.thornEdge.rotation.x = -Math.PI / 2;
    this.thornEdge.position.y = 0.04;
    this.thorns.add(this.thornEdge);
    // ぬかるみマス: a muddy band in front of home, as deep as the slow reaches
    this.moat = new THREE.Group();
    this.moatMat = new THREE.MeshBasicMaterial({ color: 0x7f5539, transparent: true, opacity: 0.3, depthWrite: false });
    const mud = new THREE.Mesh(new THREE.PlaneGeometry(FIELD_HALF_W * 2, 1), this.moatMat);
    mud.rotation.x = -Math.PI / 2;
    mud.position.set(0, 0.025, -0.5);
    mud.scale.y = 1;
    mud.userData.mud = true;
    this.moat.add(mud);
    // one flat colour (no puddles); the edge is the same mud colour, just a little stronger
    this.moatEdge = new THREE.Mesh(
      new THREE.PlaneGeometry(FIELD_HALF_W * 2, 0.16),
      new THREE.MeshBasicMaterial({ color: 0x7f5539, transparent: true, opacity: 0.6, depthWrite: false }),
    );
    this.moatEdge.rotation.x = -Math.PI / 2;
    this.moatEdge.position.set(0, 0.035, -8);
    this.moat.add(this.moatEdge);
    this.moat.visible = false;
    this.scene.add(this.moat);
    this.thornZone = new THREE.Mesh(
      new THREE.PlaneGeometry(FIELD_HALF_W * 2, 1),
      new THREE.MeshBasicMaterial({ color: 0xff4d6d, transparent: true, opacity: 0.12, depthWrite: false }),
    );
    this.thornZone.rotation.x = -Math.PI / 2;
    this.thornZone.position.y = 0.03;
    this.thorns.add(this.thornZone);
    this.thorns.visible = false;
    this.scene.add(this.thorns);

    // turrets (hidden until skill)
    for (const side of [-1, 1]) {
      const t = new THREE.Group();
      const base = new THREE.Mesh(sharedGeo.cyl, crenMat);
      base.scale.set(1.1, 0.8, 1.1);
      base.position.y = 0.4;
      t.add(base);
      const barrel = new THREE.Mesh(sharedGeo.box, new THREE.MeshLambertMaterial({ color: 0xffd166, flatShading: true }));
      barrel.scale.set(0.45, 0.45, 1.1);
      barrel.position.set(0, 0.95, -0.4);
      barrel.rotation.x = 0.35;
      t.add(barrel);
      t.position.set(side * 6.2, 0, 1.0);
      t.visible = false;
      this.scene.add(t);
      this.turretMeshes.push(t);
    }
  }

  private buildAim() {
    const ringMat = new THREE.MeshBasicMaterial({ map: this.ringTex, color: 0x9bf6ff, transparent: true, depthWrite: false, opacity: 0.9 });
    for (let i = 0; i < 6; i++) {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ringMat);
      r.rotation.x = -Math.PI / 2;
      r.position.y = 0.06;
      r.visible = false;
      this.aimRings.push(r);
      this.aimGroup.add(r);
    }
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xcaf0f8, transparent: true, opacity: 0.75, depthWrite: false });
    for (let i = 0; i < 18; i++) {
      const d = new THREE.Mesh(sharedGeo.sphere, dotMat);
      d.scale.setScalar(0.16);
      this.aimDots.push(d);
      this.aimGroup.add(d);
    }
    this.aimGroup.visible = false;
    this.scene.add(this.aimGroup);
  }

  showAim(tx: number, tz: number, n: number, size: number, ok: boolean) {
    this.aimGroup.visible = true;
    const ox = THROW_ORIGIN.x;
    const oz = THROW_ORIGIN.z;
    const dx = tx - ox;
    const dz = tz - oz;
    const dist = Math.hypot(dx, dz);
    const px = -dz / dist;
    const pz = dx / dist;
    const spacing = 1.25 * size;
    for (let i = 0; i < this.aimRings.length; i++) {
      const r = this.aimRings[i];
      r.visible = i < n;
      if (!r.visible) continue;
      const off = (i - (n - 1) / 2) * spacing;
      r.position.set(tx + px * off, 0.06, tz + pz * off);
      const s = (0.75 * size + 0.5) * 2 * (1 + Math.sin(this.time * 10) * 0.05);
      r.scale.set(s, s, s);
    }
    (this.aimRings[0].material as THREE.MeshBasicMaterial).color.setHex(ok ? 0x9bf6ff : 0xff6b6b);
    const arc = 2.2 + dist * 0.11;
    for (let i = 0; i < this.aimDots.length; i++) {
      const k = (i + 1) / (this.aimDots.length + 1);
      const d = this.aimDots[i];
      d.position.set(ox + dx * k, THROW_ORIGIN.y * (1 - k) + 4 * arc * k * (1 - k), oz + dz * k);
    }
  }

  hideAim() {
    this.aimGroup.visible = false;
  }

  /** screen → ground point */
  private ray = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  screenToGround(sx: number, sy: number): [number, number] | null {
    const ndc = new THREE.Vector2((sx / this.width) * 2 - 1, -(sy / this.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const p = new THREE.Vector3();
    if (!this.ray.ray.intersectPlane(this.plane, p)) return null;
    return [p.x, p.z];
  }

  groundToScreen(x: number, z: number): [number, number] {
    const v = new THREE.Vector3(x, 0, z).project(this.camera);
    return [(v.x * 0.5 + 0.5) * this.width, (-v.y * 0.5 + 0.5) * this.height];
  }

  /**
   * Pixel budget for the 3D canvas. A big PC window at devicePixelRatio 2 is ~6M pixels a frame (4-5× a phone),
   * which made scrolling the menus stutter on PC; past the budget the canvas renders a bit softer instead.
   */
  private pixelRatio(w: number, h: number): number {
    const budget = this.quality === 'high' ? 2_000_000 : 1_000_000;
    const cap = this.quality === 'high' ? 2 : 1.25;
    return Math.max(0.6, Math.min(window.devicePixelRatio || 1, cap, Math.sqrt(budget / Math.max(1, w * h))));
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.width = w;
    this.height = h;
    this.renderer.setPixelRatio(this.pixelRatio(w, h));
    this.renderer.setSize(w, h, false);
    this.lastDraw = 0; // draw the new size right away
    const aspect = w / h;
    this.camera.aspect = aspect;
    // keep the whole lane visible on tall phones and wide desktops
    const hfov = 62;
    let vfov = (2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(hfov / 2)) / aspect) * 180) / Math.PI;
    const portrait = aspect < 0.8;
    vfov = portrait ? THREE.MathUtils.clamp(vfov, 46, 82) : 52;
    this.camera.fov = vfov;
    this.camBase.set(0, portrait ? 16 : 21, portrait ? 8.5 : 17);
    this.camLook.set(0, 0, portrait ? -18 : -16);
    this.camera.updateProjectionMatrix();
  }

  addShake(v: number) {
    if (this.shakeEnabled) this.shake = Math.min(1.2, this.shake + v);
  }

  // ───────────────────────────── per-frame sync ─────────────────────────────
  reset() {
    this.lastDraw = 0;
    for (const v of this.enemyViews.values()) this.scene.remove(v.model.root);
    for (const v of this.dieViews.values()) this.scene.remove(v.mesh);
    for (const v of this.zoneViews.values()) this.scene.remove(v);
    for (const v of this.projViews.values()) this.scene.remove(v);
    for (const v of this.soldierViews.values()) this.scene.remove(v);
    for (const v of this.meteorViews.values()) this.scene.remove(v);
    this.soldierViews.clear();
    this.meteorViews.clear();
    this.enemyViews.clear();
    this.dieViews.clear();
    this.zoneViews.clear();
    this.projViews.clear();
    this.particles.clear();
    this.transients.clear();
    this.texts.clear();
    this.hideAim();
    this.wallMat.opacity = 0;
  }

  setDiceLook(look: DiceLook) {
    this.lastDraw = 0;
    // シーズン: every dice wears the season's colours (ハロウィン = pumpkin orange, クリスマス = red and white …)
    const sc = this.seasonCfg;
    const texs = sc ? diceFaceTextures(sc.dice.body, sc.dice.pip, look.values) : diceFaceTextures(look.color, look.pip, look.values);
    this.dieMats = FACE_LAYOUT.map(
      (f) => new THREE.MeshStandardMaterial({ map: texs[f - 1], roughness: 0.35, metalness: 0.05 }),
    );
  }

  /** time of the last WebGL draw (ms) */
  private lastDraw = 0;

  render(dt: number, game: Game | null) {
    // while the game is frozen behind a menu (pause, cards, level-up…) the picture hardly changes:
    // redraw only a few times a second instead of every frame, so the menus scroll smoothly
    const now = performance.now();
    if (dt === 0 && now - this.lastDraw < 250) return;
    this.lastDraw = now;
    this.time += dt;
    if (game) this.sync(game, dt);
    this.updateCelebration(dt);
    this.particles.update(dt);
    this.transients.update(dt);

    // ambient animation
    for (const [i, t] of this.torches.entries()) {
      const f = 1 + Math.sin(this.time * 13 + i * 2) * 0.12 + Math.sin(this.time * 7.3 + i) * 0.08;
      t.scale.set(0.3 * f, 0.45 * f, 0.3 * f);
    }
    this.portal.rotation.z = this.time * 0.4;

    // commander throw animation
    this.throwAnim = Math.max(0, this.throwAnim - dt * 4);
    // the pawn hops and leans forward when it throws
    this.commander.position.y = Math.sin(this.throwAnim * Math.PI) * 0.35;
    this.commander.rotation.x = -Math.sin(this.throwAnim * Math.PI) * 0.25;

    // camera
    this.shake = Math.max(0, this.shake - dt * 2.5);
    const cam = this.camera;
    if (this.menuMode) {
      const a = Math.sin(this.time * 0.15) * 0.35;
      cam.position.set(Math.sin(a) * 16, 9 + Math.sin(this.time * 0.2) * 0.6, 13 + Math.cos(a) * 2);
      cam.lookAt(0, 1, -16);
    } else {
      // no jitter while the game is frozen (level-up / pause screens)
      const s = dt > 0 ? this.shake * this.shake * 0.6 : 0;
      cam.position.set(
        this.camBase.x + (Math.random() - 0.5) * s,
        this.camBase.y + (Math.random() - 0.5) * s,
        this.camBase.z + (Math.random() - 0.5) * s,
      );
      cam.lookAt(this.camLook);
    }
    cam.updateMatrixWorld();
    this.hpBars.begin();
    if (game) for (const b of this.barQueue) this.hpBars.bar(b[0], b[1], b[2], b[3], b[4], b[5], this.width, this.height, b[6]);
    this.hpBars.end();
    this.barQueue.length = 0;
    this.texts.update(dt, this.width, this.height);
    this.renderer.render(this.scene, cam);
  }

  private sync(g: Game, dt: number) {
    this.barQueue.length = 0;
    for (const t of this.turretMeshes) t.visible = !!g.stats.skills.turret;
    const tl = g.stats.skills.thorns ?? 0;
    this.thorns.visible = tl > 0;
    if (tl) {
      const r = SK.thornsRange(tl) + (g.stats.evos.evo_fortress ? EVOS.fortress.extraRange : 0);
      this.thornZone.scale.set(1, r, 1);
      this.thornZone.position.z = -r / 2;
      this.thornEdge.position.z = -r;
      for (const c of this.thorns.children) if (c.userData.t !== undefined) c.position.z = -0.4 - (c.userData.t as number) * (r - 0.6);
    }
    // ぬかるみマス covers the last 8m; deeper colour with more levels
    const moat = g.stats.moatSlow;
    this.moat.visible = moat > 0;
    if (moat > 0) {
      const mud = this.moat.children[0];
      mud.scale.y = STATS.moat.range;
      mud.position.z = -STATS.moat.range / 2;
      this.moatEdge.position.z = -STATS.moat.range;
      this.moatMat.opacity = 0.18 + moat * 0.35;
    }

    // enemies
    const seen = new Set<number>();
    for (const e of g.enemies) {
      seen.add(e.id);
      let v = this.enemyViews.get(e.id);
      if (!v) v = this.createEnemyView(e);
      this.updateEnemyView(v, e, dt);
    }
    for (const [id, v] of this.enemyViews) {
      if (seen.has(id)) continue;
      // death animation
      v.dying += dt;
      const k = v.dying / 0.25;
      v.model.root.scale.setScalar(Math.max(0.01, (1 - k) * v.model.root.userData.baseScale));
      v.model.root.position.y += dt * 2;
      if (k >= 1) {
        this.scene.remove(v.model.root);
        for (const m of v.model.mats) m.dispose();
        v.model.root.traverse((o) => {
          if (o.userData.ownMat) ((o as THREE.Mesh).material as THREE.Material).dispose();
        });
        this.enemyViews.delete(id);
      }
    }

    // dice
    const dseen = new Set<number>();
    for (const d of g.dice) {
      dseen.add(d.id);
      let v = this.dieViews.get(d.id);
      if (!v) v = this.createDieView(d);
      this.updateDieView(v, d, dt);
    }
    for (const [id, v] of this.dieViews) {
      if (!dseen.has(id)) {
        this.scene.remove(v.mesh);
        this.dieViews.delete(id);
      }
    }

    // zones
    const zseen = new Set<number>();
    for (const z of g.zones) {
      zseen.add(z.id);
      let o = this.zoneViews.get(z.id);
      if (!o) {
        o = this.createZone(z);
        this.zoneViews.set(z.id, o);
      }
      this.updateZone(o, z);
    }
    for (const [id, o] of this.zoneViews) {
      if (!zseen.has(id)) {
        this.scene.remove(o);
        this.zoneViews.delete(id);
      }
    }

    // 兵士ダイス
    const sseen = new Set<number>();
    for (const so of g.soldiers) {
      sseen.add(so.id);
      let o = this.soldierViews.get(so.id);
      if (!o) {
        o = this.createSoldier(!!so.witch);
        o.position.set(so.x, 0, so.z);
        this.soldierViews.set(so.id, o);
        this.particles.spawn(so.x, 0.6, so.z, so.witch ? 0xc77dff : 0x7dd3fc, 8, 2, 0.15, 0.4, 3, 2);
      }
      const left = so.dur - so.t;
      const s = Math.min(1, so.t * 6) * (left < 0.4 ? left / 0.4 : 1);
      o.scale.setScalar(0.9 * s);
      const arm = o.userData.arm as THREE.Object3D;
      arm.rotation.x = Math.max(0, so.atkT) > 0.5 ? -1.2 : Math.sin(this.time * 4 + so.id) * 0.15;
      // 魔女: a green poison mist drifting around her
      if (so.witch && Math.random() < (this.quality === 'high' ? 0.6 : 0.25)) {
        const a = Math.random() * Math.PI * 2;
        const rr = Math.random() * SKILLS.soldier.witchRange;
        this.particles.spawn(so.x + Math.cos(a) * rr, 0.25, so.z + Math.sin(a) * rr, Math.random() < 0.5 ? 0x9ef01a : 0x7b2cbf, 1, 0.5, 0.2, 0.7, -1, 1);
      }
    }
    for (const [id, o] of this.soldierViews) {
      if (!sseen.has(id)) {
        this.scene.remove(o);
        this.soldierViews.delete(id);
      }
    }

    // 流星群
    const mseen = new Set<number>();
    for (const m of g.meteors) {
      mseen.add(m.id);
      let o = this.meteorViews.get(m.id);
      if (!o) {
        o = this.createMeteor();
        this.meteorViews.set(m.id, o);
      }
      const k = Math.max(0, m.t / m.fall);
      o.visible = m.t >= 0;
      o.position.set(m.x + (1 - k) * 6, 22 * (1 - k) + 0.5, m.z - (1 - k) * 10);
      if (m.t >= 0 && Math.random() < 0.8) this.particles.spawn(o.position.x, o.position.y, o.position.z, Math.random() < 0.5 ? 0xff9e00 : 0xffd166, 1, 1, 0.3, 0.35, 0, 1);
    }
    for (const [id, o] of this.meteorViews) {
      if (!mseen.has(id)) {
        this.scene.remove(o);
        this.meteorViews.delete(id);
      }
    }

    // projectiles
    const pseen = new Set<number>();
    for (const p of g.projectiles) {
      pseen.add(p.id);
      let o = this.projViews.get(p.id);
      if (!o) {
        o = this.createProjectile(p);
        o.position.set(p.x, p.y, p.z);
        this.projViews.set(p.id, o);
      }
      const prev = o.position.clone();
      o.position.set(p.x, p.y, p.z);
      if (p.kind === 'arrow') {
        if (prev.distanceToSquared(o.position) > 1e-6) o.lookAt(o.position.clone().multiplyScalar(2).sub(prev));
      } else if (Math.random() < 0.6) {
        this.particles.spawn(p.x, p.y, p.z, MISSILE_COLORS[p.kind]?.[1] ?? (Math.random() < 0.5 ? 0xff6d00 : 0xffd166), 1, 1, 0.3, 0.4, -2, 0.5);
      }
    }
    for (const [id, o] of this.projViews) {
      if (!pseen.has(id)) {
        this.scene.remove(o);
        this.projViews.delete(id);
      }
    }

    // home zone flashes red as HP drops
    const ratio = g.wallHp / g.stats.wallMaxHp;
    this.wallMat.color.setHex(0xff2d2d);
    this.wallMat.opacity += ((1 - ratio) * 0.45 - this.wallMat.opacity) * 0.1;
  }

  private createEnemyView(e: Enemy): EnemyView {
    const model = buildEnemy(e.kind, e.def.color);
    const s = visualScale(e.def, e.radius);
    if (e.elite) {
      const crown = new THREE.Mesh(sharedGeo.cone, new THREE.MeshBasicMaterial({ color: 0xffd60a }));
      crown.userData.ownMat = true;
      crown.scale.set(0.35, 0.4, 0.35);
      crown.rotation.x = Math.PI;
      crown.position.y = model.height + 0.5;
      model.root.add(crown);
      const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffb703, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
      aura.userData.ownMat = true;
      aura.scale.setScalar(model.height * 1.8);
      aura.position.y = model.height * 0.5;
      model.root.add(aura);
    }
    const sc = this.seasonCfg;
    if (sc) {
      // シーズン: every enemy wears the season's headwear (魔女帽子・サンタ帽・はちまき・花かんざし・麦わら帽子)
      // worn on the body (not the root), so it sways, hops and lunges with the enemy, sitting on the top of its head
      const hat = this.seasonHat(sc.hat, sc.hatColor, sc.hatAccent);
      const top = headTop(e.kind, model);
      const k = Math.max(0.5, Math.min(1.6, top.w * 1.25, model.height * 0.45));
      hat.scale.setScalar(k);
      hat.position.set(top.x, top.y - 0.04 * k, top.z);
      model.body.add(hat);
    }
    let shield: THREE.Mesh | undefined;
    if (e.def.shield) {
      shield = new THREE.Mesh(
        sharedGeo.sphereSmooth,
        new THREE.MeshBasicMaterial({ color: 0x8ecae6, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      shield.userData.ownMat = true;
      shield.scale.set(model.height * 1.1, model.height * 1.15, model.height * 1.1);
      shield.position.y = model.height * 0.5;
      model.root.add(shield);
    }
    model.root.userData.baseScale = s;
    model.root.scale.setScalar(s);
    model.root.position.set(e.x, e.y, e.z);
    this.scene.add(model.root);
    const v: EnemyView = { model, flash: 0, dying: 0, lastHp: e.hp, shield };
    this.enemyViews.set(e.id, v);
    // spawn puff
    this.particles.spawn(e.x, 0.5, e.z, 0x9d4edd, 6, 2, 0.25, 0.5, 4, 2);
    return v;
  }

  private updateEnemyView(v: EnemyView, e: Enemy, _dt: number) {
    const m = v.model;
    const root = m.root;
    root.position.x += (e.x - root.position.x) * 0.5;
    root.position.z += (e.z - root.position.z) * 0.5;
    const t = this.time;
    const moving = e.state === 'walk' && e.freezeT <= 0 && e.pullT <= 0;
    const speed = e.speed * (1 - e.slow);
    const ph = t * (4 + speed * 2.5) + e.phase;
    let y = e.y;
    if (e.flying) y += Math.sin(t * 3 + e.phase) * 0.25;
    else if (e.def.flying) y = Math.max(0, root.position.y - _dt * 3);
    else if (moving) y += Math.abs(Math.sin(ph)) * 0.12;
    root.position.y = y;
    m.body.rotation.z = moving && !e.flying ? Math.sin(ph) * 0.08 : 0;
    // attacking lunge
    if (e.state === 'wall' || e.state === 'shoot') m.body.position.z = Math.max(0, Math.sin(t * 6 + e.phase)) * 0.25;
    else m.body.position.z = 0;
    for (const [i, l] of m.legs.entries()) l.rotation.x = moving ? Math.sin(ph + i * Math.PI) * 0.7 : 0;
    for (const [i, w] of m.wings.entries()) {
      if (e.kind === 'boss_lord') w.rotation.y = t * 0.8;
      else w.rotation.z = (i === 0 ? 1 : -1) * Math.sin(t * (e.def.boss ? 5 : 16) + e.phase) * 0.7;
    }
    root.rotation.y = e.def.boss && e.def.flying ? Math.sin(t * 0.6) * 0.2 : 0;
    if (v.shield) {
      v.shield.visible = e.shield > 0;
      (v.shield.material as THREE.MeshBasicMaterial).opacity = 0.16 + 0.07 * e.shield + Math.sin(t * 4 + e.phase) * 0.04;
    }
    if (e.def.regen && e.calmT > 2 && e.hp < e.maxHp && Math.random() < 0.08) this.particles.spawn(e.x, 1.2, e.z, 0x9ef01a, 1, 0.8, 0.15, 0.6, -2, 1);

    // tint
    if (e.hp < v.lastHp - 0.01) v.flash = 0.12;
    v.lastHp = e.hp;
    v.flash = Math.max(0, v.flash - _dt);
    let em: THREE.Color | null = null;
    let amt = 0;
    if (v.flash > 0) {
      em = this.flashColor;
      amt = 0.85 * (v.flash / 0.12);
    } else if (e.freezeT > 0) {
      em = this.freezeColor;
      amt = 0.7;
    } else if (e.slow > 0) {
      em = this.freezeColor;
      amt = 0.3;
    } else if (e.rootT > 0) {
      em = this.rootColor;
      amt = 0.5;
    } else if (e.goldT > 0) {
      em = this.goldColor;
      amt = 0.45 + Math.sin(t * 7) * 0.12;
    } else if (e.curseT > 0) {
      em = this.curseColor;
      amt = 0.35 + Math.sin(t * 6) * 0.12;
    } else if (e.poison > 0) {
      em = this.poisonColor;
      amt = 0.25 + Math.sin(t * 8) * 0.12;
    } else if (e.elite) {
      em = this.eliteColor;
      amt = 0.3 + Math.sin(t * 5) * 0.1;
    }
    for (const mat of m.mats) {
      if (em) mat.emissive.copy(em).multiplyScalar(amt);
      else mat.emissive.setRGB(0, 0, 0);
    }
    if (e.poison > 0 && Math.random() < 0.05) this.particles.spawn(e.x, 1, e.z, 0x70e000, 1, 0.5, 0.15, 0.6, -1, 1);

    // hp bar (queued; drawn in screen space after the camera is placed for this frame)
    if (!e.def.boss && (e.hp < e.maxHp || e.elite || (e.maxBarrier > 0 && e.barrier < e.maxBarrier))) {
      this.barQueue.push([root.position.x, m.height * root.userData.baseScale + 0.3 + root.position.y, root.position.z, Math.max(0.9, e.radius * 2.2), e.hp / e.maxHp, e.elite, e.maxBarrier > 0 ? e.barrier / e.maxBarrier : -1]);
    }
  }

  private barQueue: [number, number, number, number, number, boolean, number][] = [];

  /** 影分身: see-through, darkened copies of the current dice materials */
  private shadowMats: { src: THREE.Material[]; mats: THREE.Material[] } | null = null;
  private shadowDieMats(): THREE.Material[] {
    const src = this.dieMats as THREE.Material[];
    if (this.shadowMats?.src !== src) {
      const mats = src.map((m) => {
        const c = m.clone() as THREE.MeshStandardMaterial;
        c.transparent = true;
        c.opacity = 0.5;
        if (c.color) c.color.multiplyScalar(0.45);
        c.emissive?.setHex(0x3a1a6a);
        return c;
      });
      this.shadowMats = { src, mats };
    }
    return this.shadowMats.mats;
  }

  private createDieView(d: Die): DieView {
    const mesh = new THREE.Mesh(this.dieGeo, d.shadow ? this.shadowDieMats() : this.dieMats);
    mesh.castShadow = true;
    const s = 0.72 * d.size;
    mesh.scale.setScalar(s);
    this.scene.add(mesh);
    const yaw = Math.random() * Math.PI * 2;
    const v: DieView = { mesh, q: new THREE.Quaternion(), settleFrom: null, settleT: 0, yaw, trail: 0 };
    mesh.quaternion.setFromEuler(new THREE.Euler(d.spin, d.spin * 1.3, d.spin * 0.7));
    this.dieViews.set(d.id, v);
    return v;
  }

  private axis = new THREE.Vector3();
  private qtmp = new THREE.Quaternion();
  private updateDieView(v: DieView, d: Die, dt: number) {
    const s = 0.72 * d.size;
    const mesh = v.mesh;
    mesh.position.set(d.x, d.y + s / 2, d.z);
    if (d.phase === 'flight' || d.phase === 'hop') {
      this.axis.set(1, 0.4 + (d.spin % 1), 0.2).normalize();
      this.qtmp.setFromAxisAngle(this.axis, dt * 14);
      mesh.quaternion.premultiply(this.qtmp);
      v.trail += dt;
      if (v.trail > 0.03 && this.quality === 'high') {
        v.trail = 0;
        this.particles.spawn(d.x, d.y + s / 2, d.z, d.turret ? 0xffd166 : 0xcaf0f8, 1, 0.2, 0.12 * d.size, 0.25, 0, 0);
      }
    } else if (d.phase === 'fall') {
      // tumbling down a pit, shrinking out of sight
      this.axis.set(1, 0, 0.5).normalize();
      this.qtmp.setFromAxisAngle(this.axis, dt * 10);
      mesh.quaternion.premultiply(this.qtmp);
      mesh.scale.setScalar(s * Math.max(0.05, 1 - d.t / 0.6));
      return;
    } else if (d.phase === 'roll') {
      this.axis.set(d.dirZ, 0, -d.dirX).normalize();
      this.qtmp.setFromAxisAngle(this.axis, (d.v * dt) / (s * 0.5));
      mesh.quaternion.premultiply(this.qtmp);
      if (Math.random() < 0.3) this.particles.spawn(d.x, 0.1, d.z, 0x8d7b68, 1, 1, 0.12, 0.4, 6, 1);
    } else {
      if (!v.settleFrom) {
        v.settleFrom = mesh.quaternion.clone();
        const yawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), v.yaw);
        v.q.copy(yawQ).multiply(FACE_UP[d.face]);
        v.settleT = 0;
      }
      v.settleT = Math.min(1, v.settleT + dt / 0.12);
      mesh.quaternion.slerpQuaternions(v.settleFrom, v.q, v.settleT);
      const fade = Math.max(0, (d.settleT - 0.45) / 0.25);
      mesh.scale.setScalar(s * (1 - fade * 0.9));
      return;
    }
    mesh.scale.setScalar(s);
  }

  private createZone(z: Zone): THREE.Object3D {
    const g = new THREE.Group();
    if (z.kind === 'fire') {
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(1, 24),
        new THREE.MeshBasicMaterial({ map: this.fireTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      disc.userData.ownMat = true;
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.05;
      g.add(disc);
    } else if (z.kind === 'pit') {
      // 落とし穴: a black hole in the board with an earthen rim
      const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x0b0705, transparent: true, depthWrite: false }));
      hole.userData.ownMat = true;
      hole.rotation.x = -Math.PI / 2;
      hole.position.y = 0.04;
      g.add(hole);
      const rim = new THREE.Mesh(new THREE.RingGeometry(1, 1.14, 32), new THREE.MeshBasicMaterial({ color: 0x7f5539, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      rim.userData.ownMat = true;
      rim.rotation.x = -Math.PI / 2;
      rim.position.y = 0.05;
      g.add(rim);
    } else if (z.kind === 'typhoon') {
      // a spinning funnel of wind
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(1, 32),
        new THREE.MeshBasicMaterial({ map: this.spiralTex, color: 0xbde0fe, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      disc.userData.ownMat = true;
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.08;
      g.add(disc);
      const funnel = new THREE.Mesh(
        new THREE.ConeGeometry(1, 1, 18, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xcaf0f8, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }),
      );
      funnel.userData.ownMat = true;
      funnel.rotation.x = Math.PI; // wide at the top
      g.add(funnel);
    } else {
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(1, 32),
        new THREE.MeshBasicMaterial({ map: this.spiralTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.07;
      g.add(disc);
      const core = new THREE.Mesh(sharedGeo.sphereSmooth, new THREE.MeshBasicMaterial({ color: 0x10002b }));
      core.scale.setScalar(0.8);
      core.position.y = 0.6;
      g.add(core);
    }
    g.position.set(z.x, 0, z.z);
    this.scene.add(g);
    return g;
  }

  private updateZone(o: THREE.Object3D, z: Zone) {
    const k = z.t / z.dur;
    const disc = o.children[0] as THREE.Mesh;
    const mat = disc.material as THREE.MeshBasicMaterial;
    if (z.kind === 'fire') {
      o.visible = z.t >= 0; // spreading flames (煉獄) appear a moment later
      if (z.t < 0) return;
      const grow = Math.min(1, z.t * 6);
      disc.scale.setScalar(z.r * grow * (1 + Math.sin(this.time * 20 + z.id) * 0.04));
      mat.opacity = k > 0.75 ? (1 - k) / 0.25 : 1;
      if (Math.random() < (this.quality === 'high' ? 0.5 : 0.2)) {
        const a = Math.random() * Math.PI * 2;
        const rr = Math.random() * z.r * 0.8;
        this.particles.spawn(z.x + Math.cos(a) * rr, 0.2, z.z + Math.sin(a) * rr, Math.random() < 0.5 ? 0xff9e00 : 0xff4800, 1, 0.3, 0.22, 0.6, -3, 1);
      }
    } else if (z.kind === 'pit') {
      // opens and closes over 0.3s
      const open = Math.min(1, z.t / 0.3, Math.max(0, (z.dur - z.t) / 0.3));
      o.scale.setScalar(z.r * open);
      mat.opacity = 0.95;
      if (open < 1 && Math.random() < 0.4) {
        const a = Math.random() * Math.PI * 2;
        this.particles.spawn(z.x + Math.cos(a) * z.r, 0.15, z.z + Math.sin(a) * z.r, 0x9c6644, 1, 1.5, 0.14, 0.4, 4, 1);
      }
    } else if (z.kind === 'typhoon') {
      o.position.set(z.x, 0, z.z);
      const fade = k > 0.8 ? (1 - k) / 0.2 : Math.min(1, z.t * 5);
      disc.scale.setScalar(z.r);
      disc.rotation.z = -this.time * 10;
      mat.opacity = 0.9 * fade;
      const funnel = o.children[1] as THREE.Mesh;
      const h = z.r * 2.2;
      funnel.scale.set(z.r * 0.9, h, z.r * 0.9);
      funnel.position.y = h / 2;
      funnel.rotation.y = this.time * 12;
      (funnel.material as THREE.MeshBasicMaterial).opacity = 0.35 * fade;
      if (Math.random() < (this.quality === 'high' ? 0.7 : 0.3)) {
        const a = Math.random() * Math.PI * 2;
        this.particles.spawn(z.x + Math.cos(a) * z.r * 0.7, Math.random() * h, z.z + Math.sin(a) * z.r * 0.7, 0xe0fbfc, 1, 2, 0.16, 0.4, 3, 1);
      }
    } else {
      disc.scale.setScalar(z.r * (1 - k * 0.5));
      disc.rotation.z = this.time * 6;
      mat.opacity = 0.9;
      const core = o.children[1];
      core.scale.setScalar(0.5 + k * 0.8);
    }
  }

/** 兵士ダイス: a little blue pawn with a magic staff (魔女: purple robe and a pointed hat) */
  private createSoldier(witch = false): THREE.Object3D {
    const g = new THREE.Group();
    const gold = new THREE.MeshLambertMaterial({ color: witch ? 0x3c096c : 0x1d4ed8, flatShading: true });
    const white = new THREE.MeshLambertMaterial({ color: witch ? 0x7b2cbf : 0x60a5fa, flatShading: true });
    const part = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], sc: [number, number, number], parent: THREE.Object3D = g) => {
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.set(...p);
      mesh.scale.set(...sc);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };
    part(sharedGeo.cyl, gold, [0, 0.1, 0], [0.7, 0.2, 0.7]);
    part(sharedGeo.cone, white, [0, 0.6, 0], [0.55, 0.9, 0.55]);
    const head = witch ? 'none' : this.seasonCfg?.soldierHead ?? 'none';
    if (head === 'pumpkin') {
      // ハロウィン: a jack-o'-lantern head
      part(sharedGeo.sphereSmooth, new THREE.MeshLambertMaterial({ color: 0xff7518, emissive: 0x3a1500, flatShading: true }), [0, 1.15, 0], [0.5, 0.42, 0.5]);
      part(sharedGeo.cyl, new THREE.MeshLambertMaterial({ color: 0x386641 }), [0, 1.42, 0], [0.06, 0.14, 0.06]);
      part(sharedGeo.box, new THREE.MeshBasicMaterial({ color: 0xffd60a }), [0, 1.17, 0.24], [0.26, 0.06, 0.04]);
    } else if (head === 'snowman') {
      // クリスマス: a snowman head with a carrot nose and a red cap
      part(sharedGeo.sphereSmooth, new THREE.MeshLambertMaterial({ color: 0xf6f7f9, flatShading: true }), [0, 1.15, 0], [0.46, 0.44, 0.46]);
      part(sharedGeo.cone, new THREE.MeshLambertMaterial({ color: 0xff7b00, flatShading: true }), [0, 1.15, 0.27], [0.07, 0.18, 0.07]).rotation.x = Math.PI / 2;
      part(sharedGeo.cone, new THREE.MeshLambertMaterial({ color: 0xc0392b, flatShading: true }), [0, 1.48, 0], [0.36, 0.34, 0.36]);
    } else part(sharedGeo.sphereSmooth, white, [0, 1.15, 0], [0.4, 0.4, 0.4]);
    if (head === 'none') part(sharedGeo.cone, gold, [0, 1.42, 0], [0.32, 0.25, 0.32]);
    const arm = new THREE.Group();
    arm.position.set(0.28, 0.75, 0);
    g.add(arm);
    part(sharedGeo.box, new THREE.MeshLambertMaterial({ color: 0x8d6e63 }), [0, 0.35, 0.1], [0.07, 0.7, 0.07], arm);
    // staff tip: a glowing orb
    part(sharedGeo.sphereSmooth, new THREE.MeshBasicMaterial({ color: witch ? 0x9ef01a : 0x7dd3fc }), [0, 0.75, 0.1], [0.16, 0.16, 0.16], arm);
    if (witch) part(sharedGeo.cone, gold, [0, 1.75, 0], [0.5, 0.7, 0.5]);
    g.userData.arm = arm;
    this.scene.add(g);
    return g;
  }

  /** 流星群: a glowing rock */
  private createMeteor(): THREE.Object3D {
    const m = new THREE.Mesh(sharedGeo.sphere, new THREE.MeshBasicMaterial({ color: 0xffb703 }));
    m.scale.setScalar(0.9);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xff6d00, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.setScalar(4);
    m.add(glow);
    this.scene.add(m);
    return m;
  }

  private createProjectile(p: Projectile): THREE.Object3D {
    if (p.kind === 'arrow') {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(sharedGeo.box, new THREE.MeshBasicMaterial({ color: 0x8b5a2b }));
      shaft.scale.set(0.06, 0.06, 0.9);
      g.add(shaft);
      const tip = new THREE.Mesh(sharedGeo.cone, new THREE.MeshBasicMaterial({ color: 0xdee2e6 }));
      tip.scale.set(0.12, 0.25, 0.12);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.5;
      g.add(tip);
      this.scene.add(g);
      return g;
    }
    const [core, halo] = MISSILE_COLORS[p.kind] ?? [0xffb703, 0xff6d00];
    const m = new THREE.Mesh(sharedGeo.sphereSmooth, new THREE.MeshBasicMaterial({ color: core }));
    m.scale.setScalar(0.9);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: halo, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.setScalar(4);
    m.add(glow);
    this.scene.add(m);
    return m;
  }

  // ───────────────────────────── events → effects ─────────────────────────────
  handle(e: GameEvent, g: Game) {
    switch (e.t) {
      case 'throw':
        if (!e.turret) this.throwAnim = 1;
        else {
          const t = this.turretMeshes[e.turret > 0 ? 1 : 0];
          this.particles.spawn(t.position.x, 1.2, 0.6, 0xffd166, 6, 2, 0.15, 0.3, 2, 2);
        }
        break;
      case 'land': {
        const s = e.size;
        this.particles.spawn(e.x, 0.1, e.z, 0xb08968, e.mini ? 3 : 8, 3, 0.16 * s, 0.45, 12, 2);
        this.ring(e.x, e.z, 0.75 * s + 0.6, 0xffffff, 0.3);
        if (!e.mini && this.facesEnabled) {
          const cls = e.combo === 3 ? 'face face-triple' : e.combo === 2 ? 'face face-pair' : e.face === 6 ? 'face face-six' : e.face === 1 ? 'face face-one' : 'face';
          this.texts.add(String(e.value), e.x, 0.9, e.z + 0.6, cls, 0.6, 1.2, 0.75);
        }
        break;
      }
      case 'hit': {
        if (this.numbersEnabled) {
          const cls = e.big ? 'dmg dmg-big' : e.src === 'lightning' ? 'dmg dmg-bolt' : e.src === 'explosion' || e.src === 'shock' ? 'dmg dmg-boom' : 'dmg';
          this.texts.add(fmt(e.dmg), e.x + (Math.random() - 0.5) * 0.8, e.y + 2.2, e.z, cls, 0.6, 2.6, e.big ? 1.15 : 0.85);
        }
        this.particles.spawn(e.x, e.y + 0.8, e.z, 0xffffff, 2, 3, 0.1, 0.25, 8, 2);
        break;
      }
      case 'kill': {
        const n = e.boss ? 60 : 10;
        this.particles.spawn(e.x, e.y + 0.7, e.z, e.color, n, e.boss ? 9 : 4.5, e.boss ? 0.45 : 0.22, 0.8, 14, e.boss ? 9 : 5);
        if (e.gold >= 1) this.particles.spawn(e.x, e.y + 0.9, e.z, 0xffd60a, Math.min(6, Math.ceil(e.gold)), 2, 0.14, 0.7, 10, 6);
        if (e.boss) {
          this.addShake(1.2);
          this.explosionFx(e.x, e.z, 6, true);
        }
        break;
      }
      case 'lightning':
        this.boltFx(e.pts);
        break;
      case 'explosion':
        this.explosionFx(e.x, e.z, e.r, e.big);
        this.addShake(e.big ? 0.35 : 0.15);
        break;
      case 'pitfall':
        // 落とし穴: a puff of dust as something drops in
        this.particles.spawn(e.x, 0.3, e.z, 0x9c6644, e.die ? 6 : 12, 2.5, 0.2, 0.5, 6, 2);
        if (!e.die) this.popupsEnabled && this.texts.add(X.popup.fall, e.x, 2.2, e.z, 'direct', 0.6, 1.4, 0.8);
        break;
      case 'bell':
        // 聖域の鐘: golden rings rolling out from home
        // (kept faint: it rings often and covers the whole home side of the board)
        this.ring(0, WALL_Z - e.r * 0.5, e.r, 0xffe8a3, 0.45, 0.22);
        this.ring(0, WALL_Z - e.r * 0.5, e.r * 0.7, 0xfff3d6, 0.35, 0.15);
        this.particles.spawn(0, 1.2, WALL_Z - 1, 0xffe8a3, 5, 3, 0.14, 0.5, 4, 2);
        break;
      case 'trinity':
        // 三元素の極み: fire, ice and lightning rings bursting together
        this.ring(e.x, e.z, e.r, 0xff5400, 0.35, 0.5);
        this.ring(e.x, e.z, e.r * 0.8, 0x90e0ef, 0.35, 0.45);
        this.ring(e.x, e.z, e.r * 0.6, 0xffe066, 0.3, 0.4);
        this.particles.spawn(e.x, 0.6, e.z, 0xff7b00, 10, 6, 0.2, 0.5, 5, 2);
        this.particles.spawn(e.x, 0.6, e.z, 0xcaf0f8, 10, 6, 0.2, 0.5, 5, 2);
        this.particles.spawn(e.x, 1, e.z, 0xfff3b0, 8, 7, 0.14, 0.35, 3, 2);
        this.addShake(0.15);
        break;
      case 'chainboom':
        // 誘爆: a quick red-orange pop
        this.ring(e.x, e.z, e.r, 0xff5400, 0.3, 0.45);
        this.particles.spawn(e.x, 0.6, e.z, 0xff7b00, 10, 6, 0.18, 0.45, 5, 2);
        this.addShake(0.08);
        break;
      case 'meteorhit':
        this.explosionFx(e.x, e.z, e.r, false);
        this.addShake(0.2);
        break;
      case 'crit':
        this.popupsEnabled && this.texts.add(X.popup.crit, e.x, e.y + 2.8, e.z, 'direct', 0.6, 1.6, 0.8);
        break;
      case 'soldierhit':
        this.particles.spawn(e.tx, 0.9, e.tz, 0x7dd3fc, 5, 3, 0.12, 0.25, 4, 2);
        break;
      case 'soldiermagic': {
        // a trail of sparks from the staff to the target, coloured by the skill it carries
        const col = MAGIC_COLOR[e.skill] ?? 0x7dd3fc;
        const n = 8;
        for (let i = 0; i <= n; i++) {
          const k = i / n;
          this.particles.spawn(e.x + (e.tx - e.x) * k, 1.2 + Math.sin(k * Math.PI) * 0.8, e.z + (e.tz - e.z) * k, col, 1, 0.3, 0.14, 0.25, 0, 0);
        }
        this.particles.spawn(e.tx, 0.9, e.tz, col, 6, 3, 0.16, 0.3, 4, 2);
        break;
      }
      case 'shock':
        if (e.mini) {
          // 無限分裂 pops: kept cheap (many per throw)
          if (Math.random() < 0.5) this.ring(e.x, e.z, e.r, 0xff70a6, 0.25, 0.35);
          this.particles.spawn(e.x, 0.3, e.z, 0xff70a6, 3, 4, 0.14, 0.3, 6, 1);
          break;
        }
        this.ring(e.x, e.z, e.r, 0xff70a6, 0.4, 0.5);
        this.particles.spawn(e.x, 0.3, e.z, 0xff70a6, 14, 7, 0.18, 0.5, 6, 2);
        this.addShake(0.2);
        break;
      case 'shieldbreak':
        this.particles.spawn(e.x, e.y + 1, e.z, 0x8ecae6, 10, 4, 0.16, 0.45, 5, 2);
        this.popupsEnabled && this.texts.add(X.popup.shieldBreak, e.x, e.y + 2.4, e.z, 'combo', 0.7, 1.1, 0.7);
        break;
      case 'sweep':
        // the boss falls and takes the whole board with it
        this.ring(e.x, e.z, 22, 0xffd166, 0.9, 0.9);
        this.ring(e.x, e.z, 12, 0xffffff, 0.6, 0.7);
        this.addShake(0.6);
        break;
      case 'laser': {
        // glowing beam from the turret to the far end
        const len = Math.hypot(e.x2 - e.x1, e.z2 - e.z1);
        const beam = new THREE.Group();
        const outer = new THREE.Mesh(sharedGeo.box, new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        const inner = new THREE.Mesh(sharedGeo.box, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
        outer.userData.ownMat = inner.userData.ownMat = true;
        outer.scale.set(e.w * 1.6, e.w * 1.2, len);
        inner.scale.set(e.w * 0.45, e.w * 0.35, len);
        beam.add(outer, inner);
        beam.position.set((e.x1 + e.x2) / 2, 1.0, (e.z1 + e.z2) / 2);
        beam.lookAt(e.x2, 1.0, e.z2);
        this.transients.add(beam, 0.3, (k) => {
          (outer.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.85;
          (inner.material as THREE.MeshBasicMaterial).opacity = 1 - k;
          outer.scale.x = e.w * 1.6 * (1 - k * 0.6);
        });
        this.particles.spawn(e.x1, 1.2, e.z1, 0xff2d55, 10, 3, 0.15, 0.35, 2, 2);
        this.addShake(0.08);
        break;
      }
      case 'block':
        this.particles.spawn(e.x, e.y + 1, e.z, 0x8ecae6, 8, 3, 0.14, 0.35, 4, 2);
        this.popupsEnabled && this.texts.add(X.popup.guard, e.x, e.y + 2.4, e.z, 'combo', 0.8, 1.2, 0.7);
        break;
      case 'blink':
        this.particles.spawn(e.x, 0.6, e.z0, 0xc77dff, 10, 2.5, 0.16, 0.45, 2, 2);
        this.particles.spawn(e.x, 0.6, e.z1, 0xc77dff, 10, 2.5, 0.16, 0.45, 2, 2);
        break;
      case 'selfdestruct':
        this.explosionFx(e.x, e.z, 2.2, false);
        this.addShake(0.4);
        break;
      case 'revive':
        this.particles.spawn(e.x, 0.8, e.z, 0x80ffdb, 18, 3, 0.16, 0.7, -2, 3);
        this.popupsEnabled && this.texts.add(X.popup.revive, e.x, 2.6, e.z, 'combo', 0.9, 1.4, 0.8);
        break;
      case 'direct':
        this.popupsEnabled && this.texts.add(X.popup.direct, e.x, e.y + 2.6, e.z, 'direct', 0.6, 1.8, 0.9);
        break;
      case 'combo':
        this.popupsEnabled && this.texts.add(e.kind === 3 ? X.popup.triple : X.popup.pair, e.x, 3.2, e.z, e.kind === 3 ? 'combo combo-3' : 'combo', 1.1, 1.6, 1);
        break;
      case 'wallhit':
        if (Math.random() < 0.3) this.particles.spawn(e.x, 0.6, -0.3, 0xff6b6b, 3, 2, 0.15, 0.4, 10, 2);
        this.addShake(Math.min(0.25, e.dmg * 0.02));
        break;
      case 'heal':
        this.particles.spawn(e.x, 1, e.z, 0x80ffdb, 10, 2, 0.15, 0.7, -2, 2);
        break;
      case 'summon':
        this.ring(e.x, e.z, 4, 0x9d4edd, 0.5, 0.6);
        break;
      case 'enrage':
        this.addShake(0.8);
        break;
      case 'levelup':
        this.particles.spawn(this.commander.position.x, 1.6, this.commander.position.z, 0xffd60a, 24, 4, 0.16, 0.9, 4, 6);
        break;
      case 'waveclear':
        this.texts.add(`+${fmt(e.gold)}`, 0, 4, -6, 'gold-pop', 1.2, 1, 1.2);
        break;
      default:
        break;
    }
    void g;
  }

  private ring(x: number, z: number, r: number, color: number, dur: number, opacity = 0.8) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    );
    m.userData.ownMat = true;
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.08, z);
    this.transients.add(m, dur, (k, o) => {
      const s = r * (0.3 + k * 0.7);
      o.scale.set(s, s, s);
      ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - k) * opacity;
    });
  }

  private explosionFx(x: number, z: number, r: number, big: boolean) {
    const m = new THREE.Mesh(
      sharedGeo.sphere,
      new THREE.MeshBasicMaterial({ color: big ? 0xff4800 : 0xff9e00, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    m.userData.ownMat = true;
    m.position.set(x, 0.3, z);
    this.transients.add(m, 0.35, (k, o) => {
      const s = r * 2 * (0.3 + Math.sqrt(k) * 0.8);
      o.scale.set(s, s * 0.6, s);
      ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.8;
    });
    this.ring(x, z, r * 1.1, 0xffd166, 0.35);
    this.particles.spawn(x, 0.4, z, 0xff7b00, big ? 26 : 14, r * 2.5, 0.25, 0.6, 10, 4);
    this.particles.spawn(x, 0.4, z, 0x3d3d3d, big ? 10 : 5, r * 1.2, 0.35, 0.9, -1, 2);
  }

  private boltFx(pts: [number, number, number][]) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xbde0fe, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const core = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false });
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1, z1] = pts[i];
      const [x2, y2, z2] = pts[i + 1];
      // jagged subdivisions
      const segs = 5;
      let px = x1;
      let py = y1 + 0.5;
      let pz = z1;
      for (let s = 1; s <= segs; s++) {
        const k = s / segs;
        const j = s === segs ? 0 : 0.6;
        const nx = x1 + (x2 - x1) * k + (Math.random() - 0.5) * j;
        const ny = y1 + 0.5 + (y2 - y1) * k + (Math.random() - 0.5) * j + Math.sin(k * Math.PI) * 1.2;
        const nz = z1 + (z2 - z1) * k + (Math.random() - 0.5) * j;
        a.set(px, py, pz);
        b.set(nx, ny, nz);
        for (const [m, w] of [[mat, 0.16], [core, 0.05]] as const) {
          const seg = new THREE.Mesh(sharedGeo.box, m);
          seg.position.copy(a).add(b).multiplyScalar(0.5);
          seg.lookAt(b);
          seg.scale.set(w, w, a.distanceTo(b));
          g.add(seg);
        }
        px = nx;
        py = ny;
        pz = nz;
      }
      this.particles.spawn(x2, y2 + 0.5, z2, 0xbde0fe, 4, 3, 0.1, 0.3, 4, 2);
    }
    g.userData.mats = [mat, core];
    this.transients.add(g, 0.22, (k) => {
      mat.opacity = (1 - k) * 0.9;
      core.opacity = 1 - k;
      if (k >= 1) {
        mat.dispose();
        core.dispose();
      }
    });
  }
}

/**
 * Where a hat sits on an enemy model (in its body's space): the centre of the highest part of the
 * model and how wide it is there. Measured once per kind from the model's own geometry.
 */
const headTops = new Map<string, { x: number; y: number; z: number; w: number }>();
function headTop(kind: string, model: { body: THREE.Group; height: number }) {
  const hit = headTops.get(kind);
  if (hit) return hit;
  const body = model.body;
  body.updateMatrixWorld(true);
  const inv = body.matrixWorld.clone().invert();
  const pts: THREE.Vector3[] = [];
  const v = new THREE.Vector3();
  const mtx = new THREE.Matrix4();
  body.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || o.userData.role === 'glow' || o.userData.role === 'trans' || o.userData.wing || o.parent?.userData.wing) return;
    const pos = mesh.geometry.getAttribute('position');
    if (!pos) return;
    mtx.multiplyMatrices(inv, mesh.matrixWorld);
    const step = Math.max(1, Math.floor(pos.count / 1500));
    for (let i = 0; i < pos.count; i += step) pts.push(v.fromBufferAttribute(pos, i).applyMatrix4(mtx).clone());
  });
  let res = { x: 0, y: model.height * 0.98, z: 0, w: 0.6 };
  if (pts.length) {
    const maxY = pts.reduce((a, p) => Math.max(a, p.y), -Infinity);
    // the top slice of the model (its head)
    const band = pts.filter((p) => p.y > maxY - Math.max(0.12, model.height * 0.12));
    const span = (arr: THREE.Vector3[], k: 'x' | 'z') => [arr.reduce((a, p) => Math.min(a, p[k]), Infinity), arr.reduce((a, p) => Math.max(a, p[k]), -Infinity)];
    const [x0, x1] = span(band, 'x');
    const [z0, z1] = span(band, 'z');
    // how wide the head is just under the top (for the hat size)
    const lower = pts.filter((p) => p.y > maxY - Math.max(0.3, model.height * 0.25));
    const [lx0, lx1] = span(lower, 'x');
    const [lz0, lz1] = span(lower, 'z');
    res = { x: (x0 + x1) / 2, y: maxY, z: (z0 + z1) / 2, w: Math.max(0.3, Math.min(lx1 - lx0, lz1 - lz0)) };
  }
  headTops.set(kind, res);
  return res;
}

export { fmt };
