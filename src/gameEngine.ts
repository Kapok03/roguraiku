import * as THREE from 'three';
import { sound } from './audio';
import { createDiceMaterials, FACE_PIPS } from './diceTextures';
import { EnemyArchetype, InGameRunStats, PlayerSaveData } from './types';

export interface FloatingText {
  id: number;
  text: string;
  x: number;
  y: number;
  z: number;
  color: string;
  isCrit: boolean;
  life: number;
}

export interface GameEngineCallbacks {
  onHpChange: (current: number, max: number) => void;
  onExpChange: (current: number, max: number, level: number) => void;
  onCoinGain: (amount: number) => void;
  onWaveChange: (wave: number, waveProgress: number) => void;
  onLevelUp: (level: number) => void;
  onGameOver: (wave: number, kills: number, coinsEarned: number) => void;
  onBossSpawn?: (name: string, hp: number, maxHp: number) => void;
  onBossUpdate?: (hp: number, maxHp: number) => void;
  onBossDefeated?: () => void;
}

interface ActiveDice {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rotVx: number;
  rotVy: number;
  rotVz: number;
  life: number;
  maxLife: number;
  pierceRemaining: number;
  bouncesRemaining: number;
  hitEnemies: Set<number>;
  pipDetermined: number;
  isStopped: boolean;
  scale: number;
}

interface ActiveEnemy {
  id: number;
  mesh: THREE.Group;
  hp: number;
  maxHp: number;
  speed: number;
  baseSpeed: number;
  color: number;
  archetype: EnemyArchetype;
  damageToBase: number;
  frostSlowTimer: number;
  poisonTimer: number;
  hpBarMesh: THREE.Mesh;
  hpBarFill: THREE.Mesh;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

interface AoEZone {
  mesh: THREE.Mesh;
  type: 'frost' | 'poison' | 'shockwave';
  radius: number;
  life: number;
  maxLife: number;
  x: number;
  z: number;
  damageTimer: number;
}

export class GameEngine {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private callbacks: GameEngineCallbacks;

  public isPaused: boolean = false;
  private isDestroyed: boolean = false;
  private animationFrameId: number | null = null;

  // Game Play State
  public baseHp: number = 100;
  public maxBaseHp: number = 100;
  public wave: number = 1;
  public level: number = 1;
  public exp: number = 0;
  public expToNext: number = 60;
  public runCoins: number = 0;
  public totalKills: number = 0;
  public runStats: InGameRunStats;
  public saveData: PlayerSaveData;

  // Wave Spawning
  private waveEnemiesToSpawn: EnemyArchetype[] = [];
  private spawnInterval: number = 1.2;
  private spawnTimer: number = 0;
  private totalWaveEnemies: number = 0;
  private defeatedWaveEnemies: number = 0;
  private waveIntermissionTimer: number = 0;

  // Entities
  private diceList: ActiveDice[] = [];
  private enemyList: ActiveEnemy[] = [];
  private particles: Particle[] = [];
  private aoeZones: AoEZone[] = [];
  private lightningLines: THREE.LineSegments[] = [];
  public floatingTexts: FloatingText[] = [];

  // Trajectory Guide
  private trajectoryPoints: THREE.Vector3[] = [];
  private trajectoryLine: THREE.Line;

  // Input Drag Tracking
  private isDragging: boolean = false;
  private dragStartScreen: { x: number; y: number } = { x: 0, y: 0 };
  private dragCurrentScreen: { x: number; y: number } = { x: 0, y: 0 };
  private throwCooldown: number = 0;

  // Boss tracking
  private currentBoss: ActiveEnemy | null = null;
  private enemyIdCounter = 1;

  constructor(container: HTMLElement, saveData: PlayerSaveData, runStats: InGameRunStats, callbacks: GameEngineCallbacks) {
    this.container = container;
    this.saveData = saveData;
    this.runStats = runStats;
    this.callbacks = callbacks;

    // Calculate initial base HP from meta upgrades
    const hpLevel = saveData.upgrades['base_hp'] || 0;
    this.maxBaseHp = 100 + hpLevel * 35;
    this.baseHp = this.maxBaseHp;

    // 1. Three.js Scene Setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060913);
    this.scene.fog = new THREE.FogExp2(0x060913, 0.018);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(52, width / height, 0.5, 120);
    this.camera.position.set(0, 14, 18);
    this.camera.lookAt(0, 1, -12);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'game-canvas w-full h-full block cursor-crosshair';
    this.container.appendChild(this.renderer.domElement);

    // 2. Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffeedd, 1.2);
    dirLight.position.set(10, 25, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 70;
    dirLight.shadow.camera.left = -22;
    dirLight.shadow.camera.right = 22;
    dirLight.shadow.camera.top = 22;
    dirLight.shadow.camera.bottom = -45;
    this.scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.5);
    rimLight.position.set(-15, 10, -25);
    this.scene.add(rimLight);

    // 3. Environment (Battlefield Ground, Grid, Laser Defense Barrier)
    this.buildEnvironment();

    // 4. Trajectory Line
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const lineMat = new THREE.LineDashedMaterial({
      color: 0x38bdf8,
      dashSize: 0.6,
      gapSize: 0.3,
      linewidth: 3,
    });
    this.trajectoryLine = new THREE.Line(lineGeo, lineMat);
    this.trajectoryLine.computeLineDistances();
    this.trajectoryLine.visible = false;
    this.scene.add(this.trajectoryLine);

    // 5. Setup Input Listeners
    this.setupInputs();

    // 6. Start First Wave
    this.prepareWave(1);

    // Update initial callbacks
    this.callbacks.onHpChange(this.baseHp, this.maxBaseHp);
    this.callbacks.onExpChange(this.exp, this.expToNext, this.level);
    this.callbacks.onWaveChange(this.wave, 0);

    // 7. Start Loop
    this.lastTime = performance.now();
    this.tick();
  }

  private buildEnvironment() {
    // Defense Ground Plane
    const groundGeo = new THREE.PlaneGeometry(36, 90);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0a1120,
      roughness: 0.85,
      metalness: 0.1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -20);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Grid Floor Overlay
    const grid = new THREE.GridHelper(90, 45, 0x1e293b, 0x0f172a);
    grid.position.set(0, 0.02, -20);
    this.scene.add(grid);

    // Glowing Defense Border Barrier at z = 9.5
    const barrierGeo = new THREE.BoxGeometry(32, 0.6, 0.4);
    const barrierMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.85,
    });
    const barrier = new THREE.Mesh(barrierGeo, barrierMat);
    barrier.position.set(0, 0.3, 9.5);
    this.scene.add(barrier);

    // Defense Line Pulse Light
    const wallLight = new THREE.PointLight(0x06b6d4, 1.5, 14);
    wallLight.position.set(0, 1.5, 9.5);
    this.scene.add(wallLight);

    // Side Guard Rails
    const railMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 80), railMat);
    leftRail.position.set(-16, 0.6, -20);
    this.scene.add(leftRail);

    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 80), railMat);
    rightRail.position.set(16, 0.6, -20);
    this.scene.add(rightRail);
  }

  private setupInputs() {
    const canvas = this.renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (this.isPaused) return;
      this.isDragging = true;
      this.dragStartScreen = { x: e.clientX, y: e.clientY };
      this.dragCurrentScreen = { x: e.clientX, y: e.clientY };
      this.updateTrajectoryPreview();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!this.isDragging || this.isPaused) return;
      this.dragCurrentScreen = { x: e.clientX, y: e.clientY };
      this.updateTrajectoryPreview();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!this.isDragging || this.isPaused) return;
      this.isDragging = false;
      this.trajectoryLine.visible = false;

      // Determine swipe vector
      const dx = e.clientX - this.dragStartScreen.x;
      const dy = e.clientY - this.dragStartScreen.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 10) {
        // Quick tap: raycast to ground and throw towards point!
        this.throwTowardsScreenPoint(e.clientX, e.clientY);
      } else {
        // Swipe drag throw
        this.throwFromDragVector(dx, dy, dist);
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // Resize handling
    window.addEventListener('resize', this.onResize);
  }

  private onResize = () => {
    if (!this.container || this.isDestroyed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private updateTrajectoryPreview() {
    if (this.throwCooldown > 0) {
      this.trajectoryLine.visible = false;
      return;
    }
    const dx = this.dragCurrentScreen.x - this.dragStartScreen.x;
    const dy = this.dragCurrentScreen.y - this.dragStartScreen.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 12) {
      this.trajectoryLine.visible = false;
      return;
    }

    // Origin is at bottom center defense launcher
    const origin = new THREE.Vector3(0, 1.2, 9);
    // Inverse drag direction: pulling downward flings upward into scene!
    const power = Math.min(dist * 0.16, 28);
    const angleX = (-dx / (window.innerWidth * 0.35)) * 14;
    const vx = THREE.MathUtils.clamp(angleX, -16, 16);
    const vy = Math.min(14, 5 + power * 0.45);
    const vz = -Math.max(12, power * 1.35);

    // Simulate 18 steps along parabola
    this.trajectoryPoints = [];
    const simPos = origin.clone();
    const simVel = new THREE.Vector3(vx, vy, vz);
    const dt = 0.05;
    for (let i = 0; i < 22; i++) {
      this.trajectoryPoints.push(simPos.clone());
      simPos.addScaledVector(simVel, dt);
      simVel.y -= 24 * dt;
      if (simPos.y <= 0.6) break;
    }

    this.trajectoryLine.geometry.dispose();
    this.trajectoryLine.geometry = new THREE.BufferGeometry().setFromPoints(this.trajectoryPoints);
    this.trajectoryLine.computeLineDistances();
    this.trajectoryLine.visible = true;
  }

  private throwFromDragVector(dx: number, dy: number, dist: number) {
    if (this.throwCooldown > 0) return;

    // Flinging: pulling down/backwards throws forward
    const power = Math.min(dist * 0.16, 32);
    // If user dragged forward, reverse sign so it launches forward
    let forwardPull = -dy;
    if (forwardPull < 5) forwardPull = dist; // If swiped sideways, still give forward impulse

    const angleX = (-dx / (window.innerWidth * 0.35)) * 15;
    const vx = THREE.MathUtils.clamp(angleX, -18, 18);
    const vy = Math.min(15, 6 + power * 0.4);
    const vz = -Math.max(14, power * 1.4);

    this.launchDiceBatch(vx, vy, vz);
  }

  private throwTowardsScreenPoint(screenX: number, screenY: number) {
    if (this.throwCooldown > 0) return;

    // Raycast to ground plane at y = 0
    const rect = this.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((screenX - rect.left) / rect.width) * 2 - 1,
      -((screenY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const targetPoint = new THREE.Vector3();
    raycaster.ray.intersectPlane(groundPlane, targetPoint);

    if (targetPoint && targetPoint.z < 8) {
      // Calculate velocity vector to land near target
      const origin = new THREE.Vector3(0, 1.2, 9);
      const diffZ = targetPoint.z - origin.z;
      const diffX = targetPoint.x - origin.x;
      const flightTime = Math.max(0.65, Math.abs(diffZ) * 0.035);

      const vx = diffX / flightTime;
      const vz = diffZ / flightTime;
      const vy = 0.5 * 24 * flightTime; // compensate for gravity g = 24

      this.launchDiceBatch(vx, Math.min(vy, 16), vz);
    }
  }

  public launchDiceBatch(baseVx: number, baseVy: number, baseVz: number) {
    sound.soundThrow();
    // Cooldown with reduction from cards
    const baseCd = 0.55 * (1 - this.runStats.throwCooldownReduction);
    this.throwCooldown = Math.max(0.15, baseCd);

    const count = 1 + this.runStats.extraDiceCount;
    for (let i = 0; i < count; i++) {
      // Fan out spread angle for extra dice
      const spreadOffset = count > 1 ? (i - (count - 1) / 2) * 2.8 : 0;
      const vx = baseVx + spreadOffset;
      const vy = baseVy + (Math.random() - 0.5) * 1.5;
      const vz = baseVz + (Math.random() - 0.5) * 2;
      this.spawnSingleDice(vx, vy, vz);
    }
  }

  private spawnSingleDice(vx: number, vy: number, vz: number) {
    const size = 1.2 * this.runStats.diceSizeMultiplier;
    const geo = new THREE.BoxGeometry(size, size, size);

    // Color theme based on unlocks
    let baseColor = '#f8fafc';
    let dotColor = '#0f172a';
    if (this.runStats.hasExplosion) {
      baseColor = '#fee2e2';
      dotColor = '#dc2626';
    } else if (this.runStats.hasFrost) {
      baseColor = '#e0f2fe';
      dotColor = '#0284c7';
    } else if (this.runStats.hasChainLightning) {
      baseColor = '#f3e8ff';
      dotColor = '#7c3aed';
    }

    const mats = createDiceMaterials(baseColor, dotColor);
    const mesh = new THREE.Mesh(geo, mats);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.set(0, 1.2, 9);

    // Initial random rotation
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    this.scene.add(mesh);

    const activeDice: ActiveDice = {
      mesh,
      vx,
      vy,
      vz,
      rotVx: (Math.random() - 0.5) * 18,
      rotVy: (Math.random() - 0.5) * 18,
      rotVz: (Math.random() - 0.5) * 18,
      life: 0,
      maxLife: 4.5,
      pierceRemaining: this.runStats.piercingCount,
      bouncesRemaining: this.runStats.bounceCount,
      hitEnemies: new Set<number>(),
      pipDetermined: 1,
      isStopped: false,
      scale: size,
    };

    this.diceList.push(activeDice);
  }

  // --- Wave Generation ---
  public prepareWave(waveNumber: number) {
    this.wave = waveNumber;
    this.waveEnemiesToSpawn = [];
    this.defeatedWaveEnemies = 0;

    const isBossWave = waveNumber % 5 === 0;
    const enemyCount = Math.floor(12 + waveNumber * 4.5);

    // Enemy archetypes scaling with wave
    const hpScale = Math.pow(1.15, waveNumber - 1);
    const coinMult = 1.0 + (this.saveData.upgrades['coin_multi'] || 0) * 0.25;

    for (let i = 0; i < enemyCount; i++) {
      const rand = Math.random();
      if (rand < 0.5) {
        // Crawler
        this.waveEnemiesToSpawn.push({
          type: 'crawler',
          name: 'スライムキューブ',
          color: 0x10b981,
          size: [1.2, 1.2, 1.2],
          baseHp: Math.round(25 * hpScale),
          baseSpeed: 2.2,
          coinDrop: Math.round(4 * coinMult),
          expDrop: 15,
          damageToBase: 10,
        });
      } else if (rand < 0.78) {
        // Sprinter
        this.waveEnemiesToSpawn.push({
          type: 'sprinter',
          name: 'スプリンター',
          color: 0xf59e0b,
          size: [1.0, 1.0, 1.0],
          baseHp: Math.round(18 * hpScale),
          baseSpeed: 3.8,
          coinDrop: Math.round(5 * coinMult),
          expDrop: 18,
          damageToBase: 8,
        });
      } else if (rand < 0.95) {
        // Tank
        this.waveEnemiesToSpawn.push({
          type: 'tank',
          name: 'ヘビーゴーレム',
          color: 0x8b5cf6,
          size: [2.0, 2.0, 2.0],
          baseHp: Math.round(90 * hpScale),
          baseSpeed: 1.4,
          coinDrop: Math.round(12 * coinMult),
          expDrop: 40,
          damageToBase: 22,
        });
      } else {
        // Swarmer
        this.waveEnemiesToSpawn.push({
          type: 'swarmer',
          name: 'レッドスウォーム',
          color: 0xef4444,
          size: [0.8, 0.8, 0.8],
          baseHp: Math.round(12 * hpScale),
          baseSpeed: 3.2,
          coinDrop: Math.round(3 * coinMult),
          expDrop: 10,
          damageToBase: 5,
        });
      }
    }

    if (isBossWave) {
      // Add a menacing Titan Boss at the end of the wave!
      const bossHp = Math.round(450 * hpScale);
      this.waveEnemiesToSpawn.push({
        type: 'boss',
        name: `ウェーブ${waveNumber} 破滅のタイタン`,
        color: 0xeab308,
        size: [3.4, 3.4, 3.4],
        baseHp: bossHp,
        baseSpeed: 1.1,
        coinDrop: Math.round(60 * coinMult),
        expDrop: 160,
        damageToBase: 40,
      });
    }

    this.totalWaveEnemies = this.waveEnemiesToSpawn.length;
    this.spawnInterval = Math.max(0.4, 1.4 - waveNumber * 0.05);
    this.spawnTimer = 0.5;

    this.callbacks.onWaveChange(this.wave, 0);
  }

  private spawnEnemy(archetype: EnemyArchetype) {
    const group = new THREE.Group();

    // Body Geometry
    let geo: THREE.BufferGeometry;
    if (archetype.type === 'sprinter') {
      geo = new THREE.ConeGeometry(archetype.size[0] * 0.6, archetype.size[1] * 1.2, 5);
      geo.rotateX(Math.PI / 2);
    } else if (archetype.type === 'boss') {
      geo = new THREE.DodecahedronGeometry(archetype.size[0] * 0.7);
    } else {
      geo = new THREE.BoxGeometry(...archetype.size);
    }

    const mat = new THREE.MeshStandardMaterial({
      color: archetype.color,
      roughness: 0.35,
      metalness: archetype.type === 'boss' ? 0.4 : 0.1,
    });
    const bodyMesh = new THREE.Mesh(geo, mat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    // Glowing eyes / core
    const eyeGeo = new THREE.SphereGeometry(archetype.size[0] * 0.15, 8, 8);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eye1 = new THREE.Mesh(eyeGeo, eyeMat);
    eye1.position.set(-archetype.size[0] * 0.25, archetype.size[1] * 0.2, archetype.size[2] * 0.45);
    const eye2 = new THREE.Mesh(eyeGeo, eyeMat);
    eye2.position.set(archetype.size[0] * 0.25, archetype.size[1] * 0.2, archetype.size[2] * 0.45);
    group.add(eye1);
    group.add(eye2);

    // Health Bar 3D Sprite/Mesh above head
    const barWidth = archetype.size[0] * 1.4;
    const barGeo = new THREE.PlaneGeometry(barWidth, 0.22);
    const barBgMat = new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide });
    const hpBarMesh = new THREE.Mesh(barGeo, barBgMat);
    hpBarMesh.position.set(0, archetype.size[1] + 0.6, 0);

    const fillGeo = new THREE.PlaneGeometry(barWidth, 0.2);
    const fillMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide });
    const hpBarFill = new THREE.Mesh(fillGeo, fillMat);
    hpBarFill.position.set(0, 0, 0.01);
    hpBarMesh.add(hpBarFill);

    group.add(hpBarMesh);

    // Spawn X position spread across lane width (-13 to 13)
    const spawnX = (Math.random() - 0.5) * 26;
    const spawnZ = -45 - Math.random() * 8;
    group.position.set(spawnX, archetype.size[1] / 2, spawnZ);

    this.scene.add(group);

    const enemy: ActiveEnemy = {
      id: this.enemyIdCounter++,
      mesh: group,
      hp: archetype.baseHp,
      maxHp: archetype.baseHp,
      speed: archetype.baseSpeed,
      baseSpeed: archetype.baseSpeed,
      color: archetype.color,
      archetype,
      damageToBase: archetype.damageToBase,
      frostSlowTimer: 0,
      poisonTimer: 0,
      hpBarMesh,
      hpBarFill,
    };

    this.enemyList.push(enemy);

    if (archetype.type === 'boss') {
      this.currentBoss = enemy;
      if (this.callbacks.onBossSpawn) {
        this.callbacks.onBossSpawn(archetype.name, enemy.hp, enemy.maxHp);
      }
    }
  }

  // --- Main Tick Game Loop ---
  private lastTime = 0;
  private tick = () => {
    if (this.isDestroyed) return;
    this.animationFrameId = requestAnimationFrame(this.tick);

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    if (!this.isPaused) {
      this.updatePhysics(dt);
      this.updateEnemies(dt);
      this.updateAoEZones(dt);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      this.checkWaveProgress(dt);
      this.updateAutoTurret(dt);
    }

    this.renderer.render(this.scene, this.camera);
  };

  private updateAutoTurret(dt: number) {
    if (this.runStats.autoTurretInterval <= 0) return;
    this.runStats.autoTurretTimer += dt;
    if (this.runStats.autoTurretTimer >= this.runStats.autoTurretInterval) {
      this.runStats.autoTurretTimer = 0;
      // Find closest enemy to defense line
      let closestEnemy: ActiveEnemy | null = null;
      let closestZ = -999;
      for (const e of this.enemyList) {
        if (e.mesh.position.z > closestZ) {
          closestZ = e.mesh.position.z;
          closestEnemy = e;
        }
      }
      if (closestEnemy) {
        const origin = new THREE.Vector3(0, 1.2, 9);
        const target = closestEnemy.mesh.position.clone();
        const diffZ = target.z - origin.z;
        const diffX = target.x - origin.x;
        const flightTime = Math.max(0.65, Math.abs(diffZ) * 0.038);
        const vx = diffX / flightTime;
        const vz = diffZ / flightTime;
        const vy = 0.5 * 24 * flightTime;
        this.spawnSingleDice(vx, Math.min(vy, 14), vz);
      }
    }
  }

  // --- Physics & Dice Rolling ---
  private updatePhysics(dt: number) {
    if (this.throwCooldown > 0) {
      this.throwCooldown -= dt;
    }

    const gravity = 24;
    const groundY = 0.6 * this.runStats.diceSizeMultiplier;

    for (let i = this.diceList.length - 1; i >= 0; i--) {
      const dice = this.diceList[i];
      dice.life += dt;

      if (!dice.isStopped) {
        // Gravity
        dice.vy -= gravity * dt;

        // Position update
        dice.mesh.position.x += dice.vx * dt;
        dice.mesh.position.y += dice.vy * dt;
        dice.mesh.position.z += dice.vz * dt;

        // Angular rotation update
        dice.mesh.rotation.x += dice.rotVx * dt;
        dice.mesh.rotation.y += dice.rotVy * dt;
        dice.mesh.rotation.z += dice.rotVz * dt;

        // Ground bounce collision
        if (dice.mesh.position.y <= groundY) {
          dice.mesh.position.y = groundY;
          dice.vy = -dice.vy * 0.52; // bounce damping
          dice.vx *= 0.88;
          dice.vz *= 0.88;
          dice.rotVx *= 0.8;
          dice.rotVy *= 0.8;
          dice.rotVz *= 0.8;

          // If dice slows to crawl on ground
          if (Math.abs(dice.vy) < 0.8 && Math.hypot(dice.vx, dice.vz) < 0.8) {
            dice.isStopped = true;
            dice.vy = 0;
            dice.vx = 0;
            dice.vz = 0;
            dice.rotVx = 0;
            dice.rotVy = 0;
            dice.rotVz = 0;
            dice.pipDetermined = this.determineDiceTopPip(dice.mesh);
          }
        }
      }

      // Check collisions with active enemies
      this.checkDiceEnemyCollisions(dice);

      // Despawn expired or out-of-bounds dice
      if (dice.life >= dice.maxLife || dice.mesh.position.z < -60 || dice.pierceRemaining <= 0) {
        this.scene.remove(dice.mesh);
        dice.mesh.geometry.dispose();
        this.diceList.splice(i, 1);
      }
    }
  }

  // Determine top face of 3D die using face normals rotated by quaternion
  private determineDiceTopPip(mesh: THREE.Mesh): number {
    const faceNormals = [
      new THREE.Vector3(1, 0, 0), // pip 1
      new THREE.Vector3(-1, 0, 0), // pip 6
      new THREE.Vector3(0, 1, 0), // pip 2
      new THREE.Vector3(0, -1, 0), // pip 5
      new THREE.Vector3(0, 0, 1), // pip 3
      new THREE.Vector3(0, 0, -1), // pip 4
    ];

    let bestY = -Infinity;
    let bestPip = 1;

    for (let f = 0; f < faceNormals.length; f++) {
      const worldNormal = faceNormals[f].clone().applyQuaternion(mesh.quaternion);
      if (worldNormal.y > bestY) {
        bestY = worldNormal.y;
        bestPip = FACE_PIPS[f];
      }
    }

    // Apply lucky roll booster
    if (this.runStats.luckyRollMin > 1 && bestPip < this.runStats.luckyRollMin) {
      bestPip = this.runStats.luckyRollMin;
    }

    return bestPip;
  }

  private checkDiceEnemyCollisions(dice: ActiveDice) {
    const dicePos = dice.mesh.position;
    const hitRadius = (dice.scale * 0.8) + 0.6;

    for (const enemy of this.enemyList) {
      if (dice.hitEnemies.has(enemy.id)) continue;

      const enemyPos = enemy.mesh.position;
      const dist = dicePos.distanceTo(enemyPos);

      if (dist < hitRadius + enemy.archetype.size[0] * 0.5) {
        // HIT!
        dice.hitEnemies.add(enemy.id);
        dice.pierceRemaining -= 1;

        // Determine current pip (or in-flight roll)
        let pip = this.determineDiceTopPip(dice.mesh);
        if (this.runStats.luckyRollMin > 1 && pip < this.runStats.luckyRollMin) {
          pip = this.runStats.luckyRollMin;
        }

        // Damage calculation based on pip
        // Pip 1: 1.0x, 2: 1.2x, 3: 1.5x, 4: 1.8x, 5: 2.2x, 6: critMultiplier
        let pipMultiplier = 1.0 + (pip - 1) * 0.25;
        const isCrit = pip === 6;
        if (isCrit) {
          pipMultiplier = this.runStats.critMultiplier;
        }

        const baseDmg = 25 * this.runStats.baseDamageMultiplier;
        const totalDamage = Math.round(baseDmg * pipMultiplier);

        // Sound feedback
        sound.soundHit(isCrit);

        // Damage the enemy
        this.applyDamageToEnemy(enemy, totalDamage, isCrit, pip);

        // Visual Spark Particles
        this.spawnImpactParticles(enemyPos.x, enemyPos.y, enemyPos.z, isCrit ? 0xfacc15 : 0x38bdf8);

        // Trigger Synergies:
        // 1. Explosive Dice
        if (this.runStats.hasExplosion) {
          this.triggerExplosion(dicePos.x, dicePos.z, 5.0 + this.runStats.explosionLevel * 0.8, Math.round(totalDamage * 0.75));
        }

        // 2. Chain Lightning
        if (this.runStats.hasChainLightning) {
          this.triggerChainLightning(enemy, Math.round(totalDamage * 0.65), 3 + this.runStats.chainLightningLevel);
        }

        // 3. Frost Blizzard
        if (this.runStats.hasFrost) {
          this.triggerFrostZone(dicePos.x, dicePos.z, 4.5, 3.5);
        }

        // 4. Poison Cloud
        if (this.runStats.hasPoison) {
          this.triggerPoisonZone(dicePos.x, dicePos.z, 3.8, 4.0);
        }

        // 5. Bouncy Ricochet
        if (dice.bouncesRemaining > 0 && dice.pierceRemaining > 0) {
          dice.bouncesRemaining -= 1;
          this.ricochetDiceTowardsNextEnemy(dice, enemy.id);
        }

        if (dice.pierceRemaining <= 0) break;
      }
    }
  }

  private ricochetDiceTowardsNextEnemy(dice: ActiveDice, currentEnemyId: number) {
    let nextEnemy: ActiveEnemy | null = null;
    let minDist = Infinity;
    for (const e of this.enemyList) {
      if (e.id === currentEnemyId || dice.hitEnemies.has(e.id)) continue;
      const d = dice.mesh.position.distanceTo(e.mesh.position);
      if (d < minDist) {
        minDist = d;
        nextEnemy = e;
      }
    }

    if (nextEnemy) {
      const dir = nextEnemy.mesh.position.clone().sub(dice.mesh.position).normalize();
      const speed = 18;
      dice.vx = dir.x * speed;
      dice.vy = 6;
      dice.vz = dir.z * speed;
      dice.isStopped = false;
    }
  }

  // --- Combat & Skills ---
  public applyDamageToEnemy(enemy: ActiveEnemy, amount: number, isCrit: boolean = false, pipRoll?: number) {
    enemy.hp -= amount;

    // Floating damage text
    const textLabel = isCrit ? `CRIT! ${amount} (出目6)` : `${amount}${pipRoll ? ` (出目${pipRoll})` : ''}`;
    this.addFloatingText(textLabel, enemy.mesh.position.x, enemy.mesh.position.y + 1.2, enemy.mesh.position.z, isCrit ? '#facc15' : '#ffffff', isCrit);

    // Update HP bar
    const ratio = Math.max(0, enemy.hp / enemy.maxHp);
    enemy.hpBarFill.scale.x = ratio;
    enemy.hpBarFill.position.x = -((1 - ratio) * (enemy.archetype.size[0] * 1.4)) / 2;

    if (enemy.archetype.type === 'boss' && this.callbacks.onBossUpdate) {
      this.callbacks.onBossUpdate(Math.max(0, enemy.hp), enemy.maxHp);
    }

    if (enemy.hp <= 0) {
      this.killEnemy(enemy);
    }
  }

  private killEnemy(enemy: ActiveEnemy) {
    const idx = this.enemyList.indexOf(enemy);
    if (idx !== -1) {
      this.enemyList.splice(idx, 1);
    }

    this.totalKills += 1;
    this.defeatedWaveEnemies += 1;

    // Gain Coins & Exp
    this.runCoins += enemy.archetype.coinDrop;
    this.saveData.coins += enemy.archetype.coinDrop;
    this.saveData.totalKills += 1;
    this.callbacks.onCoinGain(enemy.archetype.coinDrop);
    sound.soundCoin();

    this.gainExp(enemy.archetype.expDrop);

    // Death explosion particles
    this.spawnDeathParticles(enemy.mesh.position.x, enemy.mesh.position.y, enemy.mesh.position.z, enemy.color);

    // If boss defeated
    if (enemy.archetype.type === 'boss') {
      this.currentBoss = null;
      if (this.callbacks.onBossDefeated) {
        this.callbacks.onBossDefeated();
      }
    }

    // Clean up scene mesh
    this.scene.remove(enemy.mesh);
    enemy.mesh.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }

  public gainExp(amount: number) {
    this.exp += amount;
    while (this.exp >= this.expToNext) {
      this.exp -= this.expToNext;
      this.level += 1;
      this.expToNext = Math.round(this.expToNext * 1.45 + 30);
      sound.soundLevelUp();
      this.callbacks.onLevelUp(this.level);
    }
    this.callbacks.onExpChange(this.exp, this.expToNext, this.level);
  }

  // --- Skills FX ---
  private triggerExplosion(x: number, z: number, radius: number, damage: number) {
    sound.soundExplosion();

    // Shockwave ring mesh
    const ringGeo = new THREE.RingGeometry(0.1, radius, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.1, z);
    this.scene.add(ring);

    this.aoeZones.push({
      mesh: ring,
      type: 'shockwave',
      radius,
      life: 0,
      maxLife: 0.45,
      x,
      z,
      damageTimer: 0,
    });

    // Damage all enemies in blast radius
    for (const enemy of this.enemyList) {
      const d = Math.hypot(enemy.mesh.position.x - x, enemy.mesh.position.z - z);
      if (d <= radius) {
        this.applyDamageToEnemy(enemy, damage, false);
      }
    }
  }

  private triggerChainLightning(startEnemy: ActiveEnemy, damage: number, maxTargets: number) {
    sound.soundLightning();

    const targets: ActiveEnemy[] = [startEnemy];
    const visited = new Set<number>([startEnemy.id]);
    let current = startEnemy;

    for (let i = 0; i < maxTargets - 1; i++) {
      let closest: ActiveEnemy | null = null;
      let closestDist = 12; // Chain range limit

      for (const e of this.enemyList) {
        if (visited.has(e.id)) continue;
        const d = current.mesh.position.distanceTo(e.mesh.position);
        if (d < closestDist) {
          closestDist = d;
          closest = e;
        }
      }

      if (!closest) break;
      visited.add(closest.id);
      targets.push(closest);
      current = closest;
    }

    // Render jagged lightning lines connecting targets
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < targets.length - 1; i++) {
      const p1 = targets[i].mesh.position;
      const p2 = targets[i + 1].mesh.position;
      // Midpoint with jitter
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      mid.y += (Math.random() - 0.5) * 1.5 + 1.2;
      mid.x += (Math.random() - 0.5) * 1.2;

      points.push(p1.clone().setY(p1.y + 0.8), mid);
      points.push(mid, p2.clone().setY(p2.y + 0.8));

      // Apply damage
      this.applyDamageToEnemy(targets[i + 1], damage, false);
      this.spawnImpactParticles(p2.x, p2.y, p2.z, 0xa855f7);
    }

    if (points.length > 0) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
      const lineMat = new THREE.LineBasicMaterial({ color: 0xc084fc, linewidth: 2 });
      const line = new THREE.LineSegments(lineGeo, lineMat);
      this.scene.add(line);
      this.lightningLines.push(line);

      setTimeout(() => {
        this.scene.remove(line);
        lineGeo.dispose();
        lineMat.dispose();
        const idx = this.lightningLines.indexOf(line);
        if (idx !== -1) this.lightningLines.splice(idx, 1);
      }, 180);
    }
  }

  private triggerFrostZone(x: number, z: number, radius: number, duration: number) {
    const geo = new THREE.RingGeometry(0.1, radius, 32);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.05, z);
    this.scene.add(mesh);

    this.aoeZones.push({
      mesh,
      type: 'frost',
      radius,
      life: 0,
      maxLife: duration,
      x,
      z,
      damageTimer: 0,
    });
  }

  private triggerPoisonZone(x: number, z: number, radius: number, duration: number) {
    const geo = new THREE.CircleGeometry(radius, 24);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.04, z);
    this.scene.add(mesh);

    this.aoeZones.push({
      mesh,
      type: 'poison',
      radius,
      life: 0,
      maxLife: duration,
      x,
      z,
      damageTimer: 0,
    });
  }

  private updateAoEZones(dt: number) {
    for (let i = this.aoeZones.length - 1; i >= 0; i--) {
      const zone = this.aoeZones[i];
      zone.life += dt;
      zone.damageTimer += dt;

      if (zone.type === 'shockwave') {
        const progress = zone.life / zone.maxLife;
        const scale = 1 + progress * 0.4;
        zone.mesh.scale.set(scale, scale, scale);
        (zone.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.8;
      } else if (zone.type === 'frost') {
        // Slow enemies inside
        for (const enemy of this.enemyList) {
          const d = Math.hypot(enemy.mesh.position.x - zone.x, enemy.mesh.position.z - zone.z);
          if (d <= zone.radius) {
            enemy.frostSlowTimer = 0.5;
            enemy.speed = enemy.baseSpeed * 0.4; // 60% slow!
          }
        }
      } else if (zone.type === 'poison') {
        // DoT tick every 0.6s
        if (zone.damageTimer >= 0.6) {
          zone.damageTimer = 0;
          for (const enemy of this.enemyList) {
            const d = Math.hypot(enemy.mesh.position.x - zone.x, enemy.mesh.position.z - zone.z);
            if (d <= zone.radius) {
              this.applyDamageToEnemy(enemy, Math.round(15 * (1 + this.runStats.poisonLevel * 0.5)));
            }
          }
        }
      }

      if (zone.life >= zone.maxLife) {
        this.scene.remove(zone.mesh);
        zone.mesh.geometry.dispose();
        (zone.mesh.material as THREE.Material).dispose();
        this.aoeZones.splice(i, 1);
      }
    }
  }

  // --- Enemy Movement & Base Defense ---
  private updateEnemies(dt: number) {
    // Spawning from queue
    if (this.waveEnemiesToSpawn.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = this.spawnInterval;
        const next = this.waveEnemiesToSpawn.shift()!;
        this.spawnEnemy(next);
      }
    }

    const defenseLineZ = 9.2;

    for (let i = this.enemyList.length - 1; i >= 0; i--) {
      const enemy = this.enemyList[i];

      // Handle frost slow expiration
      if (enemy.frostSlowTimer > 0) {
        enemy.frostSlowTimer -= dt;
        if (enemy.frostSlowTimer <= 0) {
          enemy.speed = enemy.baseSpeed;
        }
      }

      // Move forward towards player base
      enemy.mesh.position.z += enemy.speed * dt;

      // Subtle bobbing animation
      enemy.mesh.position.y = (enemy.archetype.size[1] / 2) + Math.sin(performance.now() * 0.005 + enemy.id) * 0.15;

      // Enemy Health Bar faces camera
      enemy.hpBarMesh.lookAt(this.camera.position);

      // Check if breached defense barrier!
      if (enemy.mesh.position.z >= defenseLineZ) {
        this.damageBase(enemy.damageToBase);
        this.killEnemy(enemy);
      }
    }
  }

  private damageBase(amount: number) {
    this.baseHp = Math.max(0, this.baseHp - amount);
    sound.soundBaseHit();
    this.callbacks.onHpChange(this.baseHp, this.maxBaseHp);

    // Screen shake visual on camera
    const origY = this.camera.position.y;
    this.camera.position.y += 0.5;
    setTimeout(() => {
      this.camera.position.y = origY;
    }, 120);

    if (this.baseHp <= 0) {
      this.gameOver();
    }
  }

  private checkWaveProgress(dt: number) {
    if (this.baseHp <= 0) return;

    const progress = this.totalWaveEnemies > 0 ? (this.defeatedWaveEnemies / this.totalWaveEnemies) * 100 : 0;
    this.callbacks.onWaveChange(this.wave, Math.min(100, Math.round(progress)));

    // If all enemies in wave defeated
    if (this.waveEnemiesToSpawn.length === 0 && this.enemyList.length === 0) {
      this.waveIntermissionTimer += dt;
      if (this.waveIntermissionTimer >= 2.0) {
        this.waveIntermissionTimer = 0;
        this.prepareWave(this.wave + 1);
      }
    }
  }

  private gameOver() {
    this.isPaused = true;
    sound.soundGameOver();
    if (this.wave > this.saveData.highScoreWave) {
      this.saveData.highScoreWave = this.wave;
    }
    this.callbacks.onGameOver(this.wave, this.totalKills, this.runCoins);
  }

  // --- Particle Systems & Floating Text ---
  private spawnImpactParticles(x: number, y: number, z: number, colorHex: number) {
    const count = 7;
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const col = new THREE.Color(colorHex);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: col });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);

      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 8,
        vy: Math.random() * 6 + 2,
        vz: (Math.random() - 0.5) * 8,
        life: 0,
        maxLife: 0.35,
        color: col,
      });
    }
  }

  private spawnDeathParticles(x: number, y: number, z: number, colorHex: number) {
    const count = 14;
    const geo = new THREE.BoxGeometry(0.25, 0.25, 0.25);
    const col = new THREE.Color(colorHex);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: col });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);

      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 12,
        vy: Math.random() * 8 + 3,
        vz: (Math.random() - 0.5) * 12,
        life: 0,
        maxLife: 0.55,
        color: col,
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.vy -= 18 * dt; // gravity
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;

      const progress = p.life / p.maxLife;
      const s = Math.max(0.01, 1 - progress);
      p.mesh.scale.set(s, s, s);

      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  private addFloatingText(text: string, x: number, y: number, z: number, color: string, isCrit: boolean) {
    this.floatingTexts.push({
      id: Math.random(),
      text,
      x,
      y,
      z,
      color,
      isCrit,
      life: 0,
    });
  }

  private updateFloatingTexts(dt: number) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      ft.y += dt * 1.5; // float upward
      if (ft.life >= 0.85) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  public getScreenCoordinates(x: number, y: number, z: number): { x: number; y: number; visible: boolean } {
    const vector = new THREE.Vector3(x, y, z);
    vector.project(this.camera);

    const widthHalf = this.container.clientWidth / 2;
    const heightHalf = this.container.clientHeight / 2;

    return {
      x: vector.x * widthHalf + widthHalf,
      y: -(vector.y * heightHalf) + heightHalf,
      visible: vector.z < 1,
    };
  }

  public destroy() {
    this.isDestroyed = true;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    window.removeEventListener('resize', this.onResize);

    // Dispose all scene meshes
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
