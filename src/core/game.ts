import type { SeasonId } from '../config/seasons';
import { Rng } from './rng';
import {
  ENEMIES, STAGE_BOSSES, mixedBossPool, shieldFrac, stageHpMul, type MissileKind, FINAL_WAVE, goldScale, visualScale, dmgScale, speedScale, waveEnemyCount, waveHpMul, threatHp, threatWaveDmg, threatGold,
  type BossAI, type EnemyDef, type EnemyKind,
} from './enemies';
import { THEMES, themeIndex } from './themes';
import { CARDS, CARD_MAP, RARITY_WEIGHT, RARITY_LUCK, SHIELD_THREAT, SK, evoNeeds, type CardDef } from './cards';
import { EVOS, ITEMS, SKILLS, STATS } from '../config/cards';
import { DICE, UPGRADES } from '../config/balance';
import { ELITE } from '../config/enemies';
import { computeStats } from './meta';
import type { RunStats, SkillId } from './stats';
import type { RunProgress } from './achievements';
import { NO_MODS, gaugeAt, type HeatRanks, type RunMods } from './heat';

// ── World geometry ─────────────────────────────────────────────
export const FIELD_HALF_W = 7.5;
export const SPAWN_Z = -48;
export const WALL_Z = 0;
export const THROW_ORIGIN = { x: 0, y: 1.4, z: 1.6 };
export const MIN_THROW_Z = -46;
/** 落とし穴: seconds a pit takes to open / close (nothing falls meanwhile) */
const PIT_EDGE = 0.3;
export const MAX_THROW_Z = -0.8;
/** damage sources that count as skill effects (魔力増幅) */
const SKILL_SOURCES = new Set<DamageSource>([
  'lightning', 'explosion', 'fire', 'poison', 'thorns', 'shock', 'gravity', 'turret', 'mini', 'hop', 'typhoon', 'chain', 'soldier', 'meteor', 'trinity', 'bell', 'mirror', 'gold',
]);
/** damage dealt by the thrown dice themselves (会心 can trigger, 誘爆 starts from these) */
const DIE_SOURCES = new Set<DamageSource>(['impact', 'roll', 'hop', 'mini']);

/** above this many live dice, 無限分裂's second generation resolves instantly (performance) */
const MAX_DICE = 40;

export interface Enemy {
  id: number;
  kind: EnemyKind;
  def: EnemyDef;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  dps: number;
  slow: number;
  slowT: number;
  freezeT: number;
  poison: number;
  poisonT: number;
  poisonDps: number;
  state: 'walk' | 'wall' | 'shoot';
  atkT: number;
  pullX: number;
  pullZ: number;
  pullT: number;
  alive: boolean;
  hitT: number;
  abilityT: number;
  enraged: boolean;
  phase: number;
  /** spawned by the boss → no gold */
  minion: boolean;
  /** currently airborne (rolling dice pass under) */
  flying: boolean;
  elite: boolean;
  revived: boolean;
  /** piece of a split enemy: no gold / xp (the parent already paid out) */
  fragment: boolean;
  /** hits left that the shield blocks */
  shield: number;
  /** seconds since last hurt (regeneration starts after 2s) */
  calmT: number;
  /** shield points (危険度3+) soaked up before HP */
  barrier: number;
  maxBarrier: number;
  /** killed by the boss-down sweep: no splitting / reviving */
  swept?: boolean;
  /** 呪い: seconds left and the damage multiplier while cursed */
  curseT: number;
  curseMul: number;
  /** 鎖の呪縛: seconds left bound in place / until it can be bound again */
  rootT: number;
  rootCd: number;
  /** 黄金の手: seconds left as gold, damage taken +, coins + on death */
  goldT: number;
  goldVuln: number;
  goldBonus: number;
  /** what dealt the last hit (誘爆 checks it) */
  lastSrc?: DamageSource;
}

export type DiePhase = 'flight' | 'hop' | 'roll' | 'settled' | 'fall';

export interface Die {
  id: number;
  volley: number;
  phase: DiePhase;
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  tx: number;
  tz: number;
  t: number;
  dur: number;
  arc: number;
  dirX: number;
  dirZ: number;
  v: number;
  /** face index 1..6 */
  face: number;
  /** numeric value of the face */
  value: number;
  mul: number;
  combo: 0 | 2 | 3;
  size: number;
  pierce: number;
  hit: Set<number>;
  mini: number;
  hops: number;
  settleT: number;
  turret: boolean;
  /** visual spin seed */
  spin: number;
  rollDist: number;
  traveled: number;
  /** enemy struck mid-air (counts as a direct hit) */
  bodyHit: number;
  /** 影分身: a shadow copy (drawn see-through) */
  shadow?: boolean;
}

export interface Zone {
  id: number;
  kind: 'fire' | 'gravity' | 'typhoon' | 'pit';
  x: number;
  z: number;
  r: number;
  t: number;
  dur: number;
  dps: number;
  burst: number;
  /** 台風: how fast it travels toward the enemy side and pushes enemies back (m/s) */
  speed?: number;
  push?: number;
  /** 落とし穴: enemies up to this size (radius) fall in */
  fall?: number;
}

/** 兵士ダイス: a little soldier standing where a die stopped */
export interface Soldier {
  id: number;
  x: number;
  z: number;
  t: number;
  dur: number;
  atkT: number;
  dmg: number;
  /** 魔女の兵士: poisons and slows everything around instead of casting */
  witch?: boolean;
}

/** 流星群: a meteor on its way down */
export interface Meteor {
  id: number;
  x: number;
  z: number;
  t: number;
  fall: number;
  r: number;
  dmg: number;
}

export interface Projectile {
  id: number;
  /** the enemy that fired it (反射の鏡 sends it back there) */
  from?: number;
  kind: MissileKind;
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  t: number;
  dur: number;
  dmg: number;
}

export type DamageSource =
  | 'impact' | 'roll' | 'hop' | 'mini' | 'lightning' | 'explosion' | 'fire' | 'poison'
  | 'thorns' | 'shock' | 'gravity' | 'turret' | 'typhoon' | 'chain' | 'soldier' | 'meteor' | 'pit' | 'trinity' | 'bell' | 'mirror' | 'gold';

export type GameEvent =
  | { t: 'throw'; n: number; tx: number; tz: number; turret?: number }
  | { t: 'land'; id: number; x: number; z: number; face: number; value: number; combo: number; size: number; mini: number }
  | { t: 'settle'; id: number; x: number; z: number; face: number }
  | { t: 'hit'; id: number; x: number; y: number; z: number; dmg: number; big: boolean; src: DamageSource }
  | { t: 'kill'; id: number; x: number; y: number; z: number; kind: EnemyKind; gold: number; xp: number; color: number; boss: boolean }
  | { t: 'lightning'; pts: [number, number, number][] }
  | { t: 'explosion'; x: number; z: number; r: number; big: boolean }
  | { t: 'shock'; x: number; z: number; r: number; mini?: boolean }
  | { t: 'combo'; x: number; z: number; kind: 2 | 3; face: number }
  | { t: 'direct'; id: number; x: number; y: number; z: number }
  | { t: 'zone'; id: number }
  | { t: 'wallhit'; dmg: number; x: number }
  | { t: 'shoot'; id: number }
  | { t: 'heal'; x: number; z: number }
  | { t: 'summon'; x: number; z: number }
  | { t: 'levelup'; level: number }
  | { t: 'wave'; wave: number; boss: EnemyKind | null }
  | { t: 'waveclear'; wave: number; gold: number }
  | { t: 'bosskill'; kind: EnemyKind }
  | { t: 'enrage' }
  | { t: 'overtime' }
  | { t: 'elite'; id: number }
  | { t: 'revive'; id: number; x: number; z: number }
  | { t: 'block'; id: number; x: number; y: number; z: number }
  | { t: 'shieldbreak'; id: number; x: number; y: number; z: number }
  | { t: 'sweep'; x: number; z: number }
  | { t: 'crit'; x: number; y: number; z: number }
  | { t: 'chainboom'; x: number; z: number; r: number }
  | { t: 'trinity'; x: number; z: number; r: number }
  | { t: 'bell'; r: number }
  | { t: 'soldiermagic'; x: number; z: number; tx: number; tz: number; skill: string }
  | { t: 'pitfall'; x: number; z: number; die: boolean }
  | { t: 'soldierhit'; id: number; x: number; z: number; tx: number; tz: number }
  | { t: 'meteorfall'; id: number }
  | { t: 'meteorhit'; x: number; z: number; r: number }
  | { t: 'blink'; id: number; x: number; z0: number; z1: number }
  | { t: 'selfdestruct'; x: number; z: number; dmg: number }
  | { t: 'laser'; x1: number; z1: number; x2: number; z2: number; w: number }
  | { t: 'gold'; amount: number }
  | { t: 'gameover' }
  | { t: 'lastStand' }
  | { t: 'guard'; time: number; left: number }
  | { t: 'victory' };

export interface RunConfig {
  base: RunStats;
  unlocked: Set<string>;
  startCards?: Record<string, number>;
  startLevelUps?: number;
  threat: number;
  seed?: number;
  /** force a stage theme (balance experiments) */
  themeOverride?: number;
  /** endless mode: waves never stop, bosses every 10 waves */
  endless?: boolean;
  /** continue an interrupted run from the start of a saved wave */
  resume?: RunCheckpoint;
  /** 刻印 / 日替わりの試練: enemy-side modifiers (player-side ones are already in `base`) */
  mods?: RunMods;
  /** 刻印 ranks of the run (kept for continuing it) */
  heat?: HeatRanks;
  /** date of the 日替わりの試練 this run is */
  daily?: string;
  /** 日替わりの試練: its 恩恵 (already in `base`) and the season board it is played on */
  buffs?: string[];
  season?: SeasonId;
  /** dice of the run */
  dice?: string;
}

/** everything needed to pick a run back up at the start of a wave (saved every wave) */
export interface RunCheckpoint {
  wave: number;
  owned: Record<string, number>;
  banished: string[];
  level: number;
  xp: number;
  gold: number;
  kills: number;
  bossKills: number;
  maxHit?: number;
  wallHp: number;
  rerollsLeft: number;
  banishesLeft: number;
  pendingLevelUps: number;
  pendingChests: number;
  combos: { pair: number; triple: number };
  dmgBySource: Partial<Record<DamageSource, number>>;
  time: number;
  revivesUsed?: number;
  guardsUsed?: number;
}

export interface Offer {
  cards: string[];
  chest: boolean;
  /** 英雄の選択: pick any skill before the run starts */
  start?: boolean;
}

export type Phase = 'playing' | 'choice' | 'over' | 'victory';

export class Game {
  rng: Rng;
  cfg: RunConfig;
  stats: RunStats;
  owned: Record<string, number> = {};
  banished = new Set<string>();

  phase: Phase = 'playing';
  time = 0;
  wave = 0;
  waveTime = 0;
  waveBreak = 0;
  waveDur = 0;
  spawnQueue: { t: number; kind: EnemyKind; x: number; elite?: boolean }[] = [];
  bossAlive = false;

  wallHp: number;
  stock: number;
  reloadProg = 0;
  turretT = 0;
  /** 聖域の鐘: seconds since the last ring */
  bellT = 0;
  turretSide = 1;

  level = 1;
  xp = 0;
  pendingLevelUps = 0;
  pendingChests = 0;
  offer: Offer | null = null;
  rerollsLeft: number;
  banishesLeft: number;

  gold = 0;
  kills = 0;
  bossKills = 0;
  /** 実績: the biggest single hit of this run */
  maxHit = 0;
  lastThrowAt = -99;
  combos = { pair: 0, triple: 0 };
  dmgBySource: Partial<Record<DamageSource, number>> = {};

  enemies: Enemy[] = [];
  dice: Die[] = [];
  zones: Zone[] = [];
  projectiles: Projectile[] = [];
  soldiers: Soldier[] = [];
  meteors: Meteor[] = [];
  /** throws so far (流星群 counts them) */
  throws = 0;
  /** 誘爆 chain depth while explosions set each other off */
  private chainDepth = 0;
  events: GameEvent[] = [];

  private nextId = 1;
  private volleyId = 1;
  /** 不屈の魂 revives spent this run */
  revivesUsed = 0;
  /** 無敵の構え: uses spent this run, and seconds of invincibility left */
  guardsUsed = 0;
  /** 落とし穴のダイス: seconds since the last pit opened */
  pitT = 0;
  /** the die whose hit is being dealt right now (誘爆 needs to know if it was a 50) */
  private hittingDie: Die | null = null;
  /** level of the 誘爆 blast going off right now (a 50's bonus blast keeps its level down the chain) */
  private chainLv = 0;
  guardT = 0;
  /** vampirism healing still allowed this second */
  private vampLeft = 0;
  /** last wave fully survived (what "reached" means for unlocks and records) */
  get wavesCleared(): number {
    return this.phase === 'victory' ? this.wave : Math.max(0, this.wave - 1);
  }

  /** 刻印 / 日替わりの試練 modifiers of this run */
  readonly mods: RunMods;

  constructor(cfg: RunConfig) {
    this.cfg = cfg;
    this.mods = cfg.mods ?? NO_MODS;
    this.rng = new Rng(cfg.seed ?? (Date.now() ^ (Math.random() * 1e9)));
    for (const [id, lv] of Object.entries(cfg.startCards ?? {})) this.owned[id] = lv;
    this.stats = computeStats(cfg.base, this.owned);
    this.wallHp = this.stats.wallMaxHp;
    this.stock = this.stats.maxStock;
    this.rerollsLeft = this.stats.rerolls;
    this.banishesLeft = this.stats.banishes;
    this.pendingLevelUps = cfg.startLevelUps ?? 0;
    const r = cfg.resume;
    if (r) {
      this.owned = { ...r.owned };
      this.banished = new Set(r.banished);
      this.stats = computeStats(cfg.base, this.owned);
      this.wallHp = Math.max(1, Math.min(this.stats.wallMaxHp, r.wallHp));
      this.stock = this.stats.maxStock;
      this.level = r.level;
      this.xp = r.xp;
      this.gold = r.gold;
      this.kills = r.kills;
      this.bossKills = r.bossKills;
      this.maxHit = r.maxHit ?? 0;
      this.rerollsLeft = r.rerollsLeft;
      this.banishesLeft = r.banishesLeft;
      this.pendingLevelUps = r.pendingLevelUps;
      this.pendingChests = r.pendingChests;
      this.combos = { ...r.combos };
      this.dmgBySource = { ...r.dmgBySource };
      this.time = r.time;
      this.revivesUsed = r.revivesUsed ?? 0;
      this.guardsUsed = r.guardsUsed ?? 0;
    }
    this.startWave(r ? r.wave : 1);
    const pick = !r && this.stats.startPick ? this.startPickCards() : [];
    if (pick.length) {
      this.offer = { cards: pick, chest: false, start: true };
      this.phase = 'choice';
    } else if (this.pendingLevelUps > 0 || this.pendingChests > 0) this.openOffer();
  }

  /** every skill this save can use (英雄の選択) */
  private startPickCards(): string[] {
    // every skill in the game, researched or not
    return CARDS.filter((c) => c.kind === 'skill' && !this.owned[c.id]).map((c) => c.id);
  }

  /** snapshot for continuing after a reload (taken when a wave starts) */
  checkpoint(): RunCheckpoint {
    return {
      wave: this.wave,
      owned: { ...this.owned },
      banished: [...this.banished],
      level: this.level,
      xp: this.xp,
      gold: this.gold,
      kills: this.kills,
      bossKills: this.bossKills,
      maxHit: this.maxHit,
      wallHp: this.wallHp,
      rerollsLeft: this.rerollsLeft,
      banishesLeft: this.banishesLeft,
      pendingLevelUps: this.pendingLevelUps,
      pendingChests: this.pendingChests,
      combos: { ...this.combos },
      dmgBySource: { ...this.dmgBySource },
      time: this.time,
      revivesUsed: this.revivesUsed,
      guardsUsed: this.guardsUsed,
    };
  }

  // ───────────────────────────── helpers ─────────────────────────────
  get threat() {
    return this.cfg.threat;
  }

  /** stage theme (normally follows the threat level; balance tools can force one) */
  get theme() {
    return this.cfg.themeOverride ?? themeIndex(this.cfg.threat);
  }

  xpToNext(level = this.level): number {
    return Math.floor(5 + 3 * level + 0.35 * level * level);
  }

  skillLv(id: keyof RunStats['skills']): number {
    return this.stats.skills[id] ?? 0;
  }

  /** skill slots in use: skills merged by an owned evolution (三元素の極み) take up one slot together */
  get skillCount(): number {
    const owned = CARDS.filter((c) => c.kind === 'skill' && (this.owned[c.id] ?? 0) > 0).map((c) => c.id);
    let n = owned.length;
    for (const e of CARDS) {
      if (e.kind !== 'evo' || !this.owned[e.id]) continue;
      const merged = evoNeeds(e).filter(([id]) => CARD_MAP[id]?.kind === 'skill' && owned.includes(id)).length;
      if (merged > 1) n -= merged - 1;
    }
    return n;
  }

  private emit(e: GameEvent) {
    this.events.push(e);
  }

  drainEvents(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  // ───────────────────────────── waves ─────────────────────────────
  private startWave(w: number) {
    this.wave = w;
    this.waveTime = 0;
    const boss = this.bossFor(w);
    const count = Math.round(waveEnemyCount(w) * (boss ? 0.4 : 1) * (1 + 0.04 * this.threat));
    const dur = Math.min(6 + w * 0.5, 18);
    this.waveDur = dur;
    // each stage (threat level) mixes its own enemies into the classic roster
    const theme = this.theme;
    const stage = THEMES[this.theme];
    const pool = (Object.values(ENEMIES) as EnemyDef[]).filter(
      (d) => d.weight > 0 && d.fromWave <= w && (!d.themes || d.themes.includes(theme)),
    );
    const q: { t: number; kind: EnemyKind; x: number; elite?: boolean }[] = [];
    let n = 0;
    // Spawn in clusters for more interesting aiming.
    while (n < count) {
      const t = this.rng.range(0, dur) * (n === 0 ? 0 : 1);
      const kind = this.rng.weighted(pool, (d) => {
        // newer enemy types ramp up over a few waves
        const age = w - d.fromWave;
        return d.weight * Math.min(1, 0.4 + age * 0.2) * (d.themes ? 1 : stage.baseWeight);
      })!.kind;
      const size = kind === 'tank' ? 1 : this.rng.int(1, Math.min(5, 2 + Math.floor(w / 6)));
      const cx = this.rng.range(-FIELD_HALF_W + 1, FIELD_HALF_W - 1);
      for (let i = 0; i < size && n < count; i++, n++) {
        q.push({ t: t + i * 0.25, kind, x: Math.max(-6.8, Math.min(6.8, cx + this.rng.range(-1.6, 1.6))) });
      }
    }
    if (boss) q.push({ t: 1.5, kind: boss, x: 0 });
    // elites: tough, glowing, drop a treasure chest
    else if (w >= ELITE.fromWave && this.rng.chance((ELITE.chance + w * ELITE.chancePerWave) * this.stats.eliteChanceMul * this.mods.eliteMul)) {
      const kinds = pool.filter((d) => d.kind !== 'archer').map((d) => d.kind);
      q.push({ t: this.rng.range(dur * 0.3, dur * 0.8), kind: this.rng.pick(kinds), x: this.rng.range(-5, 5), elite: true });
    }
    q.sort((a, b) => a.t - b.t);
    this.spawnQueue = q;
    this.emit({ t: 'wave', wave: w, boss });
  }

  /** W10/W20 bosses depend on the stage; the demon lord always guards W30 */
  private bossFor(w: number): EnemyKind | null {
    if (this.cfg.endless) {
      if (w % 30 === 0) return 'boss_lord';
      if (w % 10 !== 0) return null;
      const all = STAGE_BOSSES.filter((p): p is [EnemyKind, EnemyKind] => !!p);
      return this.rng.pick(all.map((p) => p[w % 20 === 10 ? 0 : 1]));
    }
    if (w === FINAL_WAVE) return 'boss_lord';
    if (w !== 10 && w !== 20) return null;
    const idx = w === 10 ? 0 : 1;
    const t = this.theme;
    const own = STAGE_BOSSES[t];
    if (own) return own[idx];
    return this.rng.pick(mixedBossPool(t).map((p) => p[idx])); // mixed stage: a boss of an earlier stage
  }

  private spawnEnemy(kind: EnemyKind, x: number, z = SPAWN_Z - this.rng.range(0, 3), minion = false): Enemy {
    const def = ENEMIES[kind];
    const w = this.wave;
    const m = this.mods;
    const hp = def.hp * waveHpMul(this.threat, w) * threatHp(this.threat) * stageHpMul(this.theme) * m.enemyHp * (def.boss ? m.bossHp : 1);
    const e: Enemy = {
      id: this.nextId++,
      kind,
      def,
      x,
      y: def.flying ? (def.boss ? 4 : def.hoverY ?? 1.8) : 0,
      z,
      hp,
      maxHp: hp,
      speed: def.speed * speedScale(w) * (1 + 0.03 * Math.min(15, this.threat)) * m.enemySpeed * this.rng.range(0.92, 1.08),
      radius: def.radius,
      dps: def.dps * dmgScale(w) * (1 + 0.1 * this.threat) * threatWaveDmg(this.threat, w) * m.enemyDmg,
      slow: 0,
      slowT: 0,
      freezeT: 0,
      poison: 0,
      poisonT: 0,
      poisonDps: 0,
      state: 'walk',
      atkT: this.rng.range(0, 1),
      pullX: 0,
      pullZ: 0,
      pullT: 0,
      alive: true,
      hitT: 0,
      abilityT: 3,
      enraged: false,
      phase: def.ai ? 0 : this.rng.range(0, Math.PI * 2),
      minion,
      flying: !!def.flying,
      elite: false,
      revived: false,
      fragment: false,
      shield: def.shield ?? 0,
      calmT: 0,
      barrier: 0,
      maxBarrier: 0,
      curseT: 0,
      curseMul: 1,
      goldT: 0,
      goldVuln: 0,
      goldBonus: 0,
      rootT: 0,
      rootCd: 0,
    };
    this.setBarrier(e);
    if (def.boss) this.bossAlive = true;
    this.enemies.push(e);
    return e;
  }

  /** 危険度3+: every enemy carries a shield worth part of its HP */
  private setBarrier(e: Enemy) {
    const t = this.threat;
    if (t < SHIELD_THREAT) return;
    e.maxBarrier = e.barrier = e.maxHp * shieldFrac(t);
  }

  private makeElite(e: Enemy) {
    e.elite = true;
    e.maxHp = e.hp = e.hp * ELITE.hpMul;
    this.setBarrier(e);
    e.radius *= ELITE.sizeMul;
    e.speed *= ELITE.speedMul;
    e.dps *= ELITE.dmgMul;
    this.emit({ t: 'elite', id: e.id });
  }

  // ───────────────────────────── throwing ─────────────────────────────
  canThrow(): boolean {
    return this.phase === 'playing' && this.stock >= 1;
  }

  clampTarget(tx: number, tz: number): [number, number] {
    return [
      Math.max(-FIELD_HALF_W + 0.4, Math.min(FIELD_HALF_W - 0.4, tx)),
      Math.max(MIN_THROW_Z, Math.min(MAX_THROW_Z, tz)),
    ];
  }

  throwVolley(tx: number, tz: number): boolean {
    if (!this.canThrow()) return false;
    if (!this.infiniteStock) this.stock -= 1;
    this.lastThrowAt = this.time;
    [tx, tz] = this.clampTarget(tx, tz);
    this.launch(THROW_ORIGIN.x, THROW_ORIGIN.y, THROW_ORIGIN.z, tx, tz, this.stats.dicePerThrow, false);
    this.emit({ t: 'throw', n: this.stats.dicePerThrow, tx, tz });
    this.shadowDice(tx, tz);
    this.throws++;
    this.meteorShower();
    return true;
  }

  private rollFace(): number {
    const min = Math.min(6, this.stats.minFace);
    return min + Math.floor(this.rng.next() * (7 - min));
  }

  private faceValue(face: number): number {
    return this.stats.faces ? this.stats.faces[face - 1] : face;
  }

  private launch(ox: number, oy: number, oz: number, tx: number, tz: number, n: number, turret: boolean) {
    const s = this.stats;
    const dx = tx - ox;
    const dz = tz - oz;
    const dist = Math.hypot(dx, dz);
    const dirX = dx / dist;
    const dirZ = dz / dist;
    const perpX = -dirZ;
    const perpZ = dirX;
    const spacing = 1.25 * s.size;
    const volley = this.volleyId++;
    const faces: number[] = [];
    for (let i = 0; i < n; i++) faces.push(this.rollFace());

    // combos
    const counts = new Map<number, number>();
    for (const f of faces) counts.set(f, (counts.get(f) ?? 0) + 1);
    const comboLv = s.skills.combo ?? 0;
    const jackpot = !!s.evos.evo_jackpot;

    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * spacing;
      const jx = n > 1 ? this.rng.range(-0.25, 0.25) : 0;
      const jz = n > 1 ? this.rng.range(-0.6, 0.6) : 0;
      let [x, z] = this.clampTarget(tx + perpX * off + jx, tz + perpZ * off + jz);
      const face = faces[i];
      const c = counts.get(face) ?? 1;
      let combo: 0 | 2 | 3 = 0;
      if (n > 1 && c >= 2) combo = c >= 3 || jackpot ? 3 : 2;
      let mul = 1;
      if (comboLv > 0 && combo === 2) mul = SK.comboPairMul(comboLv);
      if (comboLv > 0 && combo === 3) mul = SK.comboTripleMul(comboLv);
      if (combo === 2) this.combos.pair++;
      if (combo === 3) this.combos.triple++;
      const d = Math.hypot(x - ox, z - oz);
      this.dice.push({
        id: this.nextId++,
        volley,
        phase: 'flight',
        x: ox, y: oy, z: oz,
        sx: ox, sy: oy, sz: oz,
        tx: x, tz: z,
        t: 0,
        dur: 0.38 + d * 0.011 + i * 0.03,
        arc: 2.2 + d * 0.11,
        dirX, dirZ,
        v: 0,
        face,
        value: this.faceValue(face),
        mul,
        combo: comboLv > 0 ? combo : 0,
        size: s.size,
        pierce: s.pierce,
        hit: new Set(),
        mini: 0,
        hops: s.skills.bounce ? SK.bounceHops(s.skills.bounce) + (s.evos.evo_pinball ? EVOS.pinball.extraHops : 0) : 0,
        settleT: 0,
        turret,
        spin: this.rng.next() * 1000,
        rollDist: s.rollDist,
        traveled: 0,
        bodyHit: 0,
      });
    }
  }

  /** 落とし穴のダイス: open a pit somewhere on the board now and then */
  private updatePits(dt: number) {
    const cfg = DICE.d_pit?.pit;
    if (!this.stats.pitTrap || !cfg) return;
    this.pitT += dt;
    if (this.pitT < cfg.every) return;
    this.pitT = 0;
    const lv = Math.max(0, this.level - 1);
    const r = Math.min(cfg.maxRadius, cfg.radius + cfg.radiusPerLv * lv);
    const x = this.rng.range(-FIELD_HALF_W + r, FIELD_HALF_W - r);
    const z = this.rng.range(SPAWN_Z + 6 + r, -6 - r);
    this.zones.push({ id: this.nextId++, kind: 'pit', x, z, r, t: 0, dur: cfg.time, dps: 0, burst: 0, fall: cfg.fallSize + cfg.fallSizePerLv * lv });
    this.emit({ t: 'zone', id: this.zones[this.zones.length - 1].id });
  }

  /** is there an open pit under this spot? (it takes a moment to open and to close) */
  private pitAt(x: number, z: number): boolean {
    if (!this.stats.pitTrap) return false;
    for (const p of this.zones) {
      if (p.kind !== 'pit' || p.t < PIT_EDGE || p.t > p.dur - PIT_EDGE) continue;
      if (Math.hypot(x - p.x, z - p.z) <= p.r) return true;
    }
    return false;
  }

  /** a die that lands or rolls into a pit is gone (no landing effects) */
  private dropDie(d: Die) {
    d.phase = 'fall';
    d.t = 0;
    d.v = 0;
    this.emit({ t: 'pitfall', x: d.x, z: d.z, die: true });
  }

  /** an enemy that walks into a pit falls and is gone for good (no revive, no split) */
  private dropEnemy(e: Enemy) {
    this.dmgBySource.pit = (this.dmgBySource.pit ?? 0) + Math.max(0, e.hp);
    e.hp = 0;
    e.swept = true;
    this.emit({ t: 'pitfall', x: e.x, z: e.z, die: false });
    this.kill(e);
  }

  /** 一発勝負のダイス: does this die carry 分裂・誘爆・呪い (it shows 50, the top face)? */
  private isJackpotDie(d: Die | null | undefined): boolean {
    return !!d && this.stats.jackpotBonusLv > 0 && !d.mini && d.value >= 50;
  }

  /** skill level for this die: the owned level, or the 50-face bonus if that is higher */
  private dieSkillLv(skill: 'split' | 'chain' | 'curse', d: Die | null | undefined): number {
    const own = this.stats.skills[skill] ?? 0;
    return this.isJackpotDie(d) ? Math.max(own, this.stats.jackpotBonusLv) : own;
  }

  dieDamage(d: Die): number {
    const s = this.stats;
    let m = d.value * d.mul;
    if (d.face === 6) m *= s.sixMul;
    if (d.face === 1) m *= s.oneMul;
    if (d.mini) m *= SK.splitMul(s.skills.split || s.jackpotBonusLv || 1) * (s.evos.evo_mitosis ? EVOS.mitosis.dmgMul : 1);
    return s.atk * m;
  }

  // ───────────────────────────── damage ─────────────────────────────
  private damage(e: Enemy, amount: number, src: DamageSource, show = true) {
    if (!e.alive || amount <= 0) return;
    e.calmT = 0;
    const dot = src === 'fire' || src === 'poison' || src === 'thorns';
    if (e.shield > 0 && !dot && src !== 'lightning') {
      e.shield--;
      e.hitT = 0.12;
      this.emit({ t: 'block', id: e.id, x: e.x, y: e.y, z: e.z });
      return;
    }
    if (e.def.armor && !dot) amount *= 1 - e.def.armor * (1 - this.stats.armorPierce);
    const s = this.stats;
    if (e.flying) amount *= s.antiAirMul;
    if (s.adversityMul > 1 && this.wallHp <= s.wallMaxHp * (STATS.adversity.lifeBelowPct / 100)) amount *= s.adversityMul;
    if (e.curseT > 0) amount *= e.curseMul;
    if (e.goldT > 0) amount *= 1 + e.goldVuln;
    if (e.rootT > 0 && s.evos.evo_hellchain) amount *= 1 + EVOS.hellchain.vulnPct / 100;
    if (s.critChance > 0 && DIE_SOURCES.has(src) && this.rng.chance(s.critChance)) {
      amount *= s.critMul;
      if (show) this.emit({ t: 'crit', x: e.x, y: e.y, z: e.z });
    }
    if (e.elite && !e.def.boss) amount *= this.stats.bossDmg;
    // range cards: by distance from home; skill-effect card: everything a skill deals
    const dist = WALL_Z - e.z;
    if (dist > STATS.farshot.fromM) amount *= this.stats.farDmg;
    else if (dist <= STATS.closeguard.withinM) amount *= this.stats.nearDmg;
    if (SKILL_SOURCES.has(src)) amount *= this.stats.skillDmg;
    if (e.freezeT > 0 && this.stats.evos.evo_zero) amount *= EVOS.zero.frozenDmgMul;
    if (e.slowT > 0 && this.stats.skills.frost) amount *= 1 + SK.frostVuln(this.stats.skills.frost);
    if (e.def.boss) amount *= this.stats.bossDmg;
    // shields soak damage first (シールド砕き / 盾砕きの技 hit them harder)
    let toHp = amount;
    if (e.barrier > 0) {
      const vsShield = amount * this.stats.shieldDmg;
      const absorbed = Math.min(e.barrier, vsShield);
      e.barrier -= absorbed;
      toHp = (vsShield - absorbed) / this.stats.shieldDmg;
      if (e.barrier <= 0) this.emit({ t: 'shieldbreak', id: e.id, x: e.x, y: e.y, z: e.z });
    }
    const dealt = Math.min(e.hp, toHp) + (amount - toHp);
    if (amount > this.maxHit) this.maxHit = amount;
    e.hp -= toHp;
    e.hitT = 0.12;
    this.dmgBySource[src] = (this.dmgBySource[src] ?? 0) + dealt;
    if (this.stats.vampire > 0 && this.vampLeft > 0) {
      // vampirism is capped per second so it can't outscale late waves
      const heal = Math.min(this.vampLeft, dealt * this.stats.vampire);
      this.vampLeft -= heal;
      this.healWall(heal);
    }
    if (show) this.emit({ t: 'hit', id: e.id, x: e.x, y: e.y, z: e.z, dmg: amount, big: amount > this.stats.atk * 10, src });
    e.lastSrc = src;
    if (e.hp <= 0) this.kill(e);
    else {
      if (s.skills.shackle && e.rootCd <= 0 && src !== 'pit') this.shackle(e, s.skills.shackle);
      // 黄金の手: anything that takes damage turns to gold for a while
      const ml = s.skills.midas ?? 0;
      if (ml && src !== 'pit') {
        e.goldT = SK.midasTime(ml);
        e.goldVuln = SK.midasVuln(ml) * (s.evos.evo_goldrush ? EVOS.goldrush.vulnMul : 1);
        e.goldBonus = SK.midasGold(ml);
      }
    }
  }

  /** 鎖の呪縛: anything that takes damage (dice or skills) is bound; 冥府の鎖 throws the chain on to more enemies */
  private shackle(e: Enemy, lv: number) {
    this.bind(e, lv);
    if (!this.stats.evos.evo_hellchain) return;
    for (const o of this.nearestEnemies(e.x, e.z, EVOS.hellchain.range, EVOS.hellchain.extra, new Set([e.id]), true)) {
      if (o.rootCd > 0) continue;
      this.bind(o, lv);
      this.emit({ t: 'soldiermagic', x: e.x, z: e.z, tx: o.x, tz: o.z, skill: 'shackle' });
    }
  }

  private onDieHit(e: Enemy, d?: Die) {
    const s = this.stats;
    const cl = this.dieSkillLv('curse', d);
    if (cl) {
      // 死の宣告: bosses and elites take the curse twice as hard
      const big = s.evos.evo_doom && (e.def.boss || e.elite);
      e.curseMul = 1 + SK.curseVuln(cl) * (big ? EVOS.doom.bigMul : 1);
      e.curseT = SK.curseTime(cl) + (s.evos.evo_doom ? EVOS.doom.extraTime : 0);
    }
    const fl = s.skills.frost ?? 0;
    if (fl) {
      e.slow = Math.max(e.slow, SK.frostSlow(fl));
      e.slowT = SK.frostDur;
      if (!e.def.boss && (s.evos.evo_zero || this.rng.chance(SK.freezeChance(fl)))) e.freezeT = s.evos.evo_zero ? EVOS.zero.freezeTime : SK.freezeTime;
    }
    const pl = s.skills.poison ?? 0;
    if (pl) {
      const plague = s.evos.evo_plague;
      e.poison = Math.min(SK.poisonMaxStacks(pl) + (plague ? EVOS.plague.extraStacks : 0), e.poison + 1);
      e.poisonT = SK.poisonDur;
      e.poisonDps = s.atk * SK.poisonDpsMul(pl) * (plague ? EVOS.plague.dmgMul : 1);
    }
  }

  private kill(e: Enemy) {
    if (!e.alive) return;
    e.alive = false;
    // revivers get back up once
    if (e.def.revive && !e.revived && !e.swept) {
      e.revived = true;
      e.alive = true;
      e.hp = e.maxHp * 0.5;
      e.poison = 0;
      this.emit({ t: 'revive', id: e.id, x: e.x, z: e.z });
      return;
    }
    this.kills++;
    const s = this.stats;
    const w = this.wave;
    const gold = e.minion ? 0 : e.def.gold * goldScale(w) * s.goldMul * threatGold(this.threat) * (e.elite ? ELITE.rewardMul : 1) * (e.goldT > 0 ? 1 + e.goldBonus : 1);
    const xp = e.fragment ? 0 : e.def.xp * (1 + 0.03 * (w - 1)) * s.xpMul * (e.elite ? ELITE.rewardMul : 1);
    if (e.elite && !this.blockLevelUps) this.pendingChests++;
    this.gold += gold;
    this.gainXp(xp);
    this.emit({ t: 'kill', id: e.id, x: e.x, y: e.y, z: e.z, kind: e.kind, gold, xp, color: e.def.color, boss: !!e.def.boss });
    this.chainExplode(e);
    // ミダス王の宝庫: a gold enemy bursts into coins that hurt everything around
    if (e.goldT > 0 && s.evos.evo_goldrush && !e.swept) {
      const r = EVOS.goldrush.radius;
      this.emit({ t: 'chainboom', x: e.x, z: e.z, r });
      this.aoe(e.x, e.z, r, e.maxHp * (EVOS.goldrush.burstPct / 100), 'gold');
    }
    const split = e.def.splitInto;
    if (split && !e.swept) {
      for (let i = 0; i < split.n; i++) {
        const off = (i - (split.n - 1) / 2) * 1.4;
        const c = this.spawnEnemy(split.kind, e.x + off, e.z + this.rng.range(-0.3, 0.3), true);
        c.maxHp = c.hp = e.maxHp * split.hpFrac;
        this.setBarrier(c);
        c.fragment = true;
      }
    }
    if (e.poison > 0 && (s.skills.poison ?? 0) >= SKILLS.poison.spreadFromLv) {
      const plague = s.evos.evo_plague;
      const cap = SK.poisonMaxStacks(s.skills.poison!) + (plague ? EVOS.plague.extraStacks : 0);
      // spread to enemies that can still take more poison
      const skip = new Set([e.id, ...this.enemies.filter((o) => o.poison >= cap).map((o) => o.id)]);
      const near = this.nearestEnemies(
        e.x, e.z,
        plague ? EVOS.plague.spreadRange : SKILLS.poison.spreadRange,
        plague ? EVOS.plague.spreadCount : SKILLS.poison.spreadCount,
        skip,
      );
      for (const n of near) {
        n.poison = Math.min(cap, n.poison + Math.ceil(e.poison / 2));
        n.poisonT = SK.poisonDur;
        n.poisonDps = Math.max(n.poisonDps, e.poisonDps);
      }
    }
    if (e.def.boss) {
      this.bossKills++;
      if (!this.blockLevelUps) this.pendingChests++;
      this.bossAlive = this.enemies.some((o) => o.alive && o.def.boss);
      this.emit({ t: 'bosskill', kind: e.kind });
      // the wave's boss is down → everything left on the board falls with it
      if (!this.bossAlive) {
        this.emit({ t: 'sweep', x: e.x, z: e.z });
        for (const o of this.enemies) {
          if (!o.alive) continue;
          o.swept = true;
          this.kill(o);
        }
        this.projectiles = [];
        this.spawnQueue = this.spawnQueue.filter((q) => q.t < 0);
      }
    }
  }

  private gainXp(x: number, force = false) {
    if (this.blockLevelUps && !force) return; // debug: experience is not collected, no level-ups
    this.xp += x;
    while (this.xp >= this.xpToNext()) {
      this.xp -= this.xpToNext();
      this.level++;
      this.pendingLevelUps++;
      this.emit({ t: 'levelup', level: this.level });
    }
  }

  healWall(v: number) {
    if (this.mods.noHeal) return; // 刻印「枯れた泉」
    this.wallHp = Math.min(this.stats.wallMaxHp, this.wallHp + v);
  }

  private nearestEnemies(x: number, z: number, range: number, n: number, exclude: Set<number>, ground = false): Enemy[] {
    const list: [number, Enemy][] = [];
    for (const e of this.enemies) {
      if (!e.alive || exclude.has(e.id)) continue;
      if (ground && e.flying) continue;
      const d = Math.hypot(e.x - x, e.z - z);
      if (d <= range + e.radius) list.push([d, e]);
    }
    list.sort((a, b) => a[0] - b[0]);
    return list.slice(0, n).map((p) => p[1]);
  }

  private aoe(x: number, z: number, r: number, amount: number, src: DamageSource, onHit?: (e: Enemy) => void): number {
    let n = 0;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - x, e.z - z) <= r + e.radius) {
        this.damage(e, amount, src);
        onHit?.(e);
        n++;
      }
    }
    return n;
  }

  /** 誘爆: an enemy killed by a die blows up (連鎖爆破: and the blasts set off more blasts) */
  private chainExplode(e: Enemy) {
    // 一発勝負のダイス: a kill by a 50 explodes even without the skill
    const lv = e.lastSrc === 'chain' ? this.chainLv || (this.stats.skills.chain ?? 0) : this.dieSkillLv('chain', this.hittingDie);
    if (!lv || e.swept || !e.lastSrc) return;
    const chained = e.lastSrc === 'chain';
    if (!DIE_SOURCES.has(e.lastSrc) && !(chained && this.stats.evos.evo_chainblast)) return;
    if (chained && this.chainDepth >= EVOS.chainblast.maxDepth) return;
    const r = SK.chainRadius(lv) + (this.stats.evos.evo_chainblast ? EVOS.chainblast.extraRadius : 0);
    this.chainDepth++;
    const prevLv = this.chainLv;
    this.chainLv = lv;
    this.emit({ t: 'chainboom', x: e.x, z: e.z, r });
    this.aoe(e.x, e.z, r, e.maxHp * SK.chainPct(lv), 'chain');
    this.chainLv = prevLv;
    this.chainDepth--;
  }

  private chainLightning(x: number, z: number, base: number) {
    const s = this.stats;
    const lv = s.skills.lightning ?? 0;
    if (!lv) return;
    const thunder = !!s.evos.evo_thunder;
    let targets = SK.lightningTargets(lv) + (thunder ? EVOS.thunder.extraTargets : 0);
    const range = SK.lightningRange + (thunder ? EVOS.thunder.extraRange : 0);
    const dmg = base * SK.lightningMul(lv) * (s.evos.evo_trinity ? EVOS.trinity.dmgMul : 1);
    const pts: [number, number, number][] = [[x, 0.4, z]];
    const done = new Set<number>();
    let cx = x;
    let cz = z;
    while (targets-- > 0) {
      const [e] = this.nearestEnemies(cx, cz, range, 1, done);
      if (!e) break;
      done.add(e.id);
      pts.push([e.x, e.y + 0.8, e.z]);
      this.damage(e, dmg, 'lightning');
      cx = e.x;
      cz = e.z;
    }
    if (pts.length > 1) this.emit({ t: 'lightning', pts });
  }

  // ───────────────────────────── dice update ─────────────────────────────
  private impact(d: Die, mulScale: number, src: DamageSource) {
    const s = this.stats;
    const dmg = this.dieDamage(d) * mulScale;
    const r = 0.75 * d.size * (d.mini ? 0.6 : 1);
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dist = Math.hypot(e.x - d.x, e.z - d.z);
      if (dist <= r + e.radius) {
        d.hit.add(e.id);
        // direct hit: landing right on top of an enemy rewards precise aim
        const direct = !d.mini && (src === 'impact' || src === 'hop') && (e.id === d.bodyHit || dist <= 0.4 * d.size + e.radius * 0.6);
        if (direct) this.emit({ t: 'direct', id: e.id, x: e.x, y: e.y, z: e.z });
        this.hittingDie = d;
        this.damage(e, dmg * (direct ? 2 : 1), d.turret ? 'turret' : src);
        this.hittingDie = null;
        this.onDieHit(e, d);
      }
    }
    if (d.mini) return;
    const el = s.skills.explosion ?? 0;
    if (el) {
      const meteor = !!s.evos.evo_meteor;
      const er = SK.explosionRadius(el) + (meteor ? EVOS.meteor.extraRadius : 0);
      this.aoe(d.x, d.z, er, dmg * SK.explosionMul(el) * (meteor ? EVOS.meteor.dmgMul : 1), 'explosion');
      this.emit({ t: 'explosion', x: d.x, z: d.z, r: er, big: meteor });
      if (meteor) this.addFire(d.x, d.z, Math.max(EVOS.meteor.fireLv, s.skills.fire ?? EVOS.meteor.fireLv));
    }
    if (s.evos.evo_thunder) this.chainLightning(d.x, d.z, dmg * EVOS.thunder.landingBoltMul);
  }

  private addFire(x: number, z: number, lv: number) {
    const inf = this.stats.evos.evo_inferno;
    const r = SK.fireRadius(lv) * (inf ? EVOS.inferno.radiusMul : 1);
    const zone = (zx: number, zr: number, delay: number) =>
      this.zones.push({
        id: this.nextId++, kind: 'fire', x: zx, z, r: zr, t: -delay, dur: SK.fireDur * (inf ? EVOS.inferno.durationMul : 1),
        dps: this.stats.atk * SK.fireDpsMul(lv) * (inf ? EVOS.inferno.dmgMul : 1) * (this.stats.evos.evo_trinity ? EVOS.trinity.dmgMul : 1), burst: 0,
      });
    zone(x, r, 0);
    // 煉獄: the flames spread out to both sides
    if (inf && EVOS.inferno.sideFlames) {
      for (const side of [-1, 1]) {
        const zx = x + side * r * 1.3;
        if (Math.abs(zx) < FIELD_HALF_W) zone(zx, r * 0.75, 0.35);
      }
    }
  }

  /** レーザー砲台: a beam from the turret through the target to the far end, hitting everything on the line */
  private fireLaser(ox: number, oz: number, tx: number, tz: number, lv: number) {
    const s = this.stats;
    const mega = !!s.evos.evo_megalaser;
    let dx = tx - ox;
    let dz = tz - oz;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const reach = 70;
    const ex = ox + dx * reach;
    const ez = oz + dz * reach;
    const width = SK.laserWidth * (mega ? EVOS.megalaser.widthMul : 1);
    const dmg = s.atk * SK.laserMul(lv) * (mega ? EVOS.megalaser.dmgMul : 1) * (1 + SK.laserWaveGrowth * (this.wave - 1));
    for (const e of [...this.enemies]) {
      if (!e.alive) continue;
      const px = e.x - ox;
      const pz = e.z - oz;
      const along = px * dx + pz * dz;
      if (along < 0) continue;
      const off = Math.abs(px * dz - pz * dx);
      if (off <= width + e.radius) {
        this.damage(e, dmg, 'turret');
        e.slow = Math.max(e.slow, SK.laserSlow);
        e.slowT = Math.max(e.slowT, SK.laserSlowDur);
      }
    }
    this.emit({ t: 'laser', x1: ox, z1: oz, x2: ex, z2: ez, w: width });
  }

  private land(d: Die) {
    d.x = d.tx;
    d.z = d.tz;
    d.y = 0;
    if (this.pitAt(d.x, d.z)) return this.dropDie(d);
    this.emit({ t: 'land', id: d.id, x: d.x, z: d.z, face: d.face, value: d.value, combo: d.combo, size: d.size, mini: d.mini });
    this.impact(d, 1, d.mini ? 'mini' : 'impact');
    // combo shockwave: once per triple group
    if (d.combo === 3 && !d.mini) {
      const first = this.dice.find((o) => o.volley === d.volley && o.face === d.face && o.combo === 3);
      if (first === d) {
        const hits = this.aoe(d.x, d.z, SKILLS.combo.shockRadius, this.dieDamage(d), 'shock');
        this.emit({ t: 'shock', x: d.x, z: d.z, r: SKILLS.combo.shockRadius });
        if (this.stats.evos.evo_jackpot && hits > 0) {
          const g = (EVOS.jackpot.goldBase + this.wave) * EVOS.jackpot.goldMul * this.stats.goldMul;
          this.gold += g;
          this.emit({ t: 'gold', amount: g });
        }
      }
    }
    if (d.combo >= 2 && !d.mini) {
      const first = this.dice.find((o) => o.volley === d.volley && o.face === d.face);
      if (first === d) this.emit({ t: 'combo', x: d.x, z: d.z, kind: d.combo as 2 | 3, face: d.face });
    }
    this.afterLanding(d);
  }

  private afterLanding(d: Die) {
    if (d.hops > 0) {
      const [e] = this.nearestEnemies(d.x, d.z, SK.bounceRange + (this.stats.evos.evo_pinball ? EVOS.pinball.extraRange : 0), 1, d.hit);
      if (e) {
        d.hops--;
        d.phase = 'hop';
        d.sx = d.x; d.sy = 0; d.sz = d.z;
        d.tx = e.x + this.rng.range(-0.3, 0.3);
        d.tz = Math.min(MAX_THROW_Z, e.z + 0.2);
        d.t = 0;
        d.dur = 0.28;
        d.arc = 1.6;
        return;
      }
      d.hops = 0;
    }
    d.phase = 'roll';
    d.v = Math.sqrt(2 * 10 * d.rollDist);
  }

  private settle(d: Die) {
    d.phase = 'settled';
    d.settleT = 0;
    d.v = 0;
    this.emit({ t: 'settle', id: d.id, x: d.x, z: d.z, face: d.face });
    const s = this.stats;
    const base = this.dieDamage(d);
    if (d.mini) {
      // 無限分裂: every small die pops with a small shockwave and the first generation splits once more
      if (s.evos.evo_mitosis) {
        this.aoe(d.x, d.z, EVOS.mitosis.shockRadius, base * EVOS.mitosis.shockMul, 'shock');
        this.emit({ t: 'shock', x: d.x, z: d.z, r: EVOS.mitosis.shockRadius, mini: true });
        if (d.mini === 1) this.splitDie(d);
      }
      return;
    }
    this.chainLightning(d.x, d.z, base);
    if (s.skills.fire) this.addFire(d.x, d.z, s.skills.fire);
    if (s.evos.evo_trinity) {
      // 三元素の極み: one big burst that freezes, and the fire / lightning above already burn and strike there
      const T = EVOS.trinity;
      this.emit({ t: 'trinity', x: d.x, z: d.z, r: T.radius });
      this.aoe(d.x, d.z, T.radius, base * T.burstMul, 'trinity', (e) => {
        if (!e.alive || e.def.boss) return;
        e.freezeT = Math.max(e.freezeT, T.freezeTime);
      });
    }
    const tl = s.skills.typhoon ?? 0;
    if (tl) {
      const st = s.evos.evo_storm;
      this.zones.push({
        id: this.nextId++, kind: 'typhoon', x: d.x, z: d.z, t: 0,
        r: SK.typhoonRadius(tl) * (st ? EVOS.storm.radiusMul : 1),
        dur: SK.typhoonTime(tl) * (st ? EVOS.storm.timeMul : 1),
        dps: base * SK.typhoonDps(tl) * (st ? EVOS.storm.dmgMul : 1), burst: 0,
        speed: SKILLS.typhoon.speed, push: SKILLS.typhoon.push * (st ? EVOS.storm.pushMul : 1),
      });
    }
    const sol = s.skills.soldier ?? 0;
    if (sol) {
      const army = s.evos.evo_army;
      const cap = army ? EVOS.army.maxSoldiers : SKILLS.soldier.maxSoldiers;
      for (let i = 0; i < (army ? EVOS.army.perDie : 1); i++) {
        if (this.soldiers.length >= cap) this.soldiers.shift(); // the oldest one leaves
        this.soldiers.push({
          id: this.nextId++, x: Math.max(-FIELD_HALF_W + 0.5, Math.min(FIELD_HALF_W - 0.5, d.x + (i ? 0.9 : 0))), z: d.z, t: 0,
          dur: SK.soldierTime(sol) * (army ? EVOS.army.timeMul : 1), atkT: 0.2 + i * 0.3,
          dmg: s.atk * SK.soldierMul(sol) * (army ? EVOS.army.dmgMul : 1),
          witch: this.rng.chance(SKILLS.soldier.witchChance),
        });
      }
    }
    const gl = s.skills.gravity ?? 0;
    if (gl) {
      const bh = !!s.evos.evo_blackhole;
      this.zones.push({
        id: this.nextId++, kind: 'gravity', x: d.x, z: d.z, r: SK.gravityRadius(gl) * (bh ? EVOS.blackhole.radiusMul : 1), t: 0,
        dur: bh ? EVOS.blackhole.duration : 0.7,
        dps: bh ? base * EVOS.blackhole.dpsMul * EVOS.blackhole.dmgMul : 0,
        burst: base * SK.gravityMul(gl) * (bh ? EVOS.blackhole.dmgMul : 1),
      });
      this.emit({ t: 'zone', id: this.zones[this.zones.length - 1].id });
    }
    this.splitDie(d);
  }

  /** spawn the small dice of 分裂ダイス (and 無限分裂's second generation) */
  private splitDie(d: Die) {
    const s = this.stats;
    const sl = d.mini === 0 ? this.dieSkillLv('split', d) : (s.skills.split ?? 0);
    if (sl && (d.mini === 0 || (d.mini === 1 && s.evos.evo_mitosis))) {
      const n = d.mini === 1 ? EVOS.mitosis.secondSplit : SK.splitCount(sl) + (s.evos.evo_mitosis ? EVOS.mitosis.extraDice : 0);
      // keep splitting light: past the cap the small dice hit on the spot instead of flying out as new dice
      if (this.dice.length >= MAX_DICE) {
        const dmg = this.dieDamage({ ...d, mini: d.mini + 1 }) * n;
        this.aoe(d.x, d.z, 1.6, dmg, 'mini');
        return;
      }
      for (let i = 0; i < n; i++) {
        const ang = (n === 1 ? 0 : (i / (n - 1) - 0.5) * 2.4) + this.rng.range(-0.15, 0.15);
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const dirX = d.dirX * ca - d.dirZ * sa;
        const dirZ = d.dirX * sa + d.dirZ * ca;
        const tx = d.x + dirX * 1.5;
        const tz = d.z + dirZ * 1.5;
        const [cx, cz] = this.clampTarget(tx, tz);
        // 一発勝負のダイス: small dice always come out as the top face (50)
        const face = s.jackpotBonusLv > 0 ? 6 : this.rollFace();
        this.dice.push({
          id: this.nextId++, volley: d.volley, phase: 'flight', x: d.x, y: 0.3, z: d.z, sx: d.x, sy: 0.3, sz: d.z, tx: cx, tz: cz,
          t: 0, dur: 0.3, arc: 1.2, dirX, dirZ, v: 0, face, value: this.faceValue(face), mul: 1, combo: 0,
          size: d.size * 0.6, pierce: 1, hit: new Set(d.hit), mini: d.mini + 1, hops: 0, settleT: 0, turret: d.turret,
          spin: this.rng.next() * 1000, rollDist: 2.5, traveled: 0, bodyHit: 0,
        });
      }
    }
  }

  /** enemy whose body volume the airborne die is touching */
  private bodyContact(d: Die): Enemy | null {
    const dr = 0.4 * d.size * (d.mini ? 0.6 : 1);
    for (const e of this.enemies) {
      if (!e.alive || d.hit.has(e.id)) continue;
      const top = e.y + e.def.modelH * visualScale(e.def, e.radius) * 0.9;
      const bottom = e.flying ? e.y - 0.5 : 0;
      if (d.y - dr > top || d.y + dr < bottom) continue;
      if (Math.hypot(e.x - d.x, e.z - d.z) <= e.radius + dr) return e;
    }
    return null;
  }

  private updateDice(dt: number) {
    for (const d of this.dice) {
      if (d.phase === 'flight' || d.phase === 'hop') {
        d.t += dt;
        const k = Math.min(1, d.t / d.dur);
        d.x = d.sx + (d.tx - d.sx) * k;
        d.z = d.sz + (d.tz - d.sz) * k;
        d.y = d.sy * (1 - k) + 4 * d.arc * k * (1 - k);
        // the die can strike an enemy's body mid-air (not only at its feet) → it drops right there
        const body = k < 1 ? this.bodyContact(d) : null;
        if (body) {
          d.bodyHit = body.id;
          d.tx = d.x;
          d.tz = d.z;
        }
        if (body || k >= 1) {
          if (d.phase === 'flight') this.land(d);
          else {
            // a bounce keeps its bounce damage even when it strikes a body on the way down
            d.x = d.tx; d.z = d.tz; d.y = 0;
            if (this.pitAt(d.x, d.z)) {
              this.dropDie(d);
              continue;
            }
            this.emit({ t: 'land', id: d.id, x: d.x, z: d.z, face: d.face, value: d.value, combo: 0, size: d.size, mini: d.mini });
            this.impact(d, this.stats.evos.evo_pinball ? 1 : SK.bounceMul, 'hop');
            this.afterLanding(d);
          }
        }
      } else if (d.phase === 'roll') {
        const step = d.v * dt;
        d.x += d.dirX * step;
        d.z += d.dirZ * step;
        d.traveled += step;
        d.v -= 10 * dt;
        if (Math.abs(d.x) > FIELD_HALF_W - 0.3) {
          d.x = Math.sign(d.x) * (FIELD_HALF_W - 0.3);
          d.dirX = -d.dirX;
        }
        if (this.pitAt(d.x, d.z)) {
          this.dropDie(d);
          continue;
        }
        const r = 0.5 * d.size;
        for (const e of this.enemies) {
          if (!e.alive || e.flying || d.hit.has(e.id)) continue;
          if (Math.hypot(e.x - d.x, e.z - d.z) <= r + e.radius) {
            d.hit.add(e.id);
            // heavy targets get crushed: leftover pierce turns into damage
            const crush = (e.def.heavy ? 1 + 0.4 * Math.min(6, Math.max(0, d.pierce)) : 1) * this.stats.rollMul;
            this.hittingDie = d;
            this.damage(e, this.dieDamage(d) * crush, d.turret ? 'turret' : d.mini ? 'mini' : 'roll');
            this.hittingDie = null;
            this.onDieHit(e, d);
            d.pierce -= e.def.heavy ? 2 : 1;
            d.v *= 0.85;
            if (d.pierce < 0) break;
          }
        }
        if (d.v <= 0 || d.pierce < 0 || d.z < SPAWN_Z) this.settle(d);
      } else if (d.phase === 'fall') {
        // dropping out of sight down the pit
        d.t += dt;
        d.y = -8 * d.t * d.t;
      } else {
        d.settleT += dt;
      }
    }
    this.dice = this.dice.filter((d) => !(d.phase === 'settled' && d.settleT > 0.7) && !(d.phase === 'fall' && d.t > 0.6));
  }

  // ───────────────────────────── enemies ─────────────────────────────
  private updateEnemies(dt: number) {
    const s = this.stats;
    const thornLv = s.skills.thorns ?? 0;
    let wallDmg = 0;
    let wallX = 0;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.hitT = Math.max(0, e.hitT - dt);
      if (e.slowT > 0) {
        e.slowT -= dt;
        if (e.slowT <= 0) e.slow = 0;
      }
      if (e.freezeT > 0) e.freezeT -= dt;
      if (e.curseT > 0) e.curseT -= dt;
      if (e.goldT > 0) e.goldT -= dt;
      if (e.rootT > 0) e.rootT -= dt;
      if (e.rootCd > 0) e.rootCd -= dt;
      e.calmT += dt;
      if (e.def.regen && e.calmT > 2 && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * e.def.regen * dt);
      if (e.poison > 0) {
        e.poisonT -= dt;
        this.damage(e, e.poison * e.poisonDps * dt, 'poison', false);
        if (e.poisonT <= 0) e.poison = 0;
        if (!e.alive) continue;
      }

      if (this.freezeEnemies) continue; // debug: everyone stands still
      // movement
      let sp = e.speed * (1 - e.slow);
      if (e.enraged) sp *= 1.8;
      if (e.z > -STATS.moat.range && s.moatSlow > 0 && !e.flying) sp *= 1 - s.moatSlow;
      if (s.evos.evo_fortress && thornLv && !e.flying && e.z > WALL_Z - SK.thornsRange(thornLv) - EVOS.fortress.extraRange) sp *= 1 - EVOS.fortress.slow;
      if (e.freezeT > 0 || e.rootT > 0) sp = 0;
      if (e.pullT > 0) {
        const k = Math.min(1, dt / e.pullT);
        e.x += (e.pullX - e.x) * k;
        e.z += (e.pullZ - e.z) * k;
        e.pullT -= dt;
      } else if (e.state === 'walk') {
        e.z += sp * dt;
        if (e.flying && !e.def.boss) e.x += Math.sin(this.time * 2 + e.phase) * dt * 1.2;
        const stopZ = e.def.rangedStopZ;
        if (stopZ !== undefined && e.z >= stopZ + (e.phase % 3)) e.state = 'shoot';
        if (e.z >= WALL_Z - e.radius - 0.2) {
          e.z = WALL_Z - e.radius - 0.2;
          e.state = 'wall';
          if (e.def.kamikaze) {
            // one big blast, then it's gone (no reward)
            const dmg = this.hurtWall(e.dps * (1 - s.armor));
            e.alive = false;
            this.emit({ t: 'selfdestruct', x: e.x, z: e.z, dmg });
            this.emit({ t: 'wallhit', dmg, x: e.x });
            continue;
          }
        }
      }
      e.x = Math.max(-FIELD_HALF_W + e.radius * 0.5, Math.min(FIELD_HALF_W - e.radius * 0.5, e.x));

      // attacks
      if (thornLv && !e.flying && e.z > WALL_Z - SK.thornsRange(thornLv) - (s.evos.evo_fortress ? EVOS.fortress.extraRange : 0)) {
        this.damage(e, s.atk * SK.thornsMul(thornLv) * (s.evos.evo_fortress ? EVOS.fortress.dmgMul : 1) * dt, 'thorns', false);
        if (!e.alive) continue;
      }
      if (e.state === 'wall' && e.freezeT <= 0 && e.rootT <= 0) {
        wallDmg += e.dps * dt;
        wallX = e.x;
        // 反射の鏡: whoever hits home gets hurt back
        const ml = s.skills.mirror ?? 0;
        if (ml) {
          this.damage(e, s.atk * SK.mirrorMelee(ml) * this.waveGrowth(SKILLS.mirror.growth) * (s.evos.evo_mirrorcastle ? EVOS.mirrorcastle.dmgMul : 1) * dt, 'mirror', false);
          if (!e.alive) continue;
        }
      } else if (e.state === 'shoot' && e.freezeT <= 0 && e.rootT <= 0) {
        e.atkT -= dt;
        if (e.atkT <= 0) {
          e.atkT = 2.4;
          const kind = e.def.missile ?? 'arrow';
          this.projectiles.push({
            id: this.nextId++, from: e.id, kind, x: e.x, y: e.y + 1, z: e.z, sx: e.x, sy: e.y + 1, sz: e.z,
            t: 0, dur: kind === 'arrow' ? 1.1 : 1.3, dmg: e.dps * 2.4,
          });
          this.emit({ t: 'shoot', id: e.id });
        }
      }

      // special abilities
      e.abilityT -= dt;
      if (e.abilityT <= 0) this.ability(e);
    }

    if (wallDmg > 0) {
      const dmg = this.hurtWall(wallDmg * (1 - s.armor));
      if (dmg > 0) this.emit({ t: 'wallhit', dmg, x: wallX });
    }

    // separation
    const list = this.enemies.filter((e) => e.alive && !e.flying);
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const min = (a.radius + b.radius) * 0.9;
        if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) * 0.5;
        const nx = dx / d;
        const nz = dz / d;
        const wa = a.def.heavy ? 0.2 : 1;
        const wb = b.def.heavy ? 0.2 : 1;
        a.x -= nx * push * wb;
        b.x += nx * push * wa;
        if (a.state === 'walk' && b.state === 'walk') {
          a.z -= nz * push * 0.5 * wb;
          b.z += nz * push * 0.5 * wa;
        }
      }
    }

    this.enemies = this.enemies.filter((e) => e.alive);
  }

  private ability(e: Enemy) {
    const ai = e.def.ai;
    if (ai) {
      this.bossAbility(e, ai);
      return;
    }
    if (e.def.blink) {
      e.abilityT = this.rng.range(3.5, 5.5);
      if (e.state === 'walk' && e.freezeT <= 0 && e.pullT <= 0 && e.z < -8) {
        const z0 = e.z;
        e.z = Math.min(e.z + e.def.blink, -6);
        this.emit({ t: 'blink', id: e.id, x: e.x, z0, z1: e.z });
      }
      return;
    }
    switch (e.kind) {
      case 'shaman': {
        e.abilityT = 3;
        let healed = false;
        for (const o of this.enemies) {
          if (!o.alive || o === e) continue;
          if (Math.hypot(o.x - e.x, o.z - e.z) < 4.5 && o.hp < o.maxHp) {
            o.hp = Math.min(o.maxHp, o.hp + o.maxHp * (o.def.boss ? 0.02 : 0.12));
            healed = true;
          }
        }
        if (healed) this.emit({ t: 'heal', x: e.x, z: e.z });
        break;
      }
      default:
        e.abilityT = 999;
    }
  }

  private bossAbility(e: Enemy, ai: BossAI) {
    e.phase++;
    if (ai.landAt && e.flying && e.hp < e.maxHp * ai.landAt) {
      e.flying = false;
      e.y = 0;
      e.speed *= 0.8;
      this.emit({ t: 'enrage' });
    }
    if (ai.enrageAt && !e.enraged && e.hp < e.maxHp * ai.enrageAt) {
      e.enraged = true;
      this.emit({ t: 'enrage' });
    }
    const pace = e.enraged ? 0.66 : 1;
    if (ai.shootEvery && e.phase % 3 !== 0) {
      e.abilityT = ai.shootEvery * pace;
      if (e.state !== 'walk') return;
      this.projectiles.push({
        id: this.nextId++, from: e.id, kind: ai.missile ?? 'fireball', x: e.x, y: e.y + 1, z: e.z, sx: e.x, sy: e.y + 1, sz: e.z,
        t: 0, dur: 1.3, dmg: e.dps * 0.55,
      });
      this.emit({ t: 'shoot', id: e.id });
      return;
    }
    e.abilityT = ai.every * pace;
    for (let i = 0; i < ai.n; i++) {
      this.spawnEnemy(this.rng.pick(ai.summon), e.x + this.rng.range(-2.8, 2.8), e.z + this.rng.range(0.5, 2), true);
    }
    this.emit({ t: 'summon', x: e.x, z: e.z });
  }

  private updateZones(dt: number) {
    // fire does not stack: each enemy burns at the strongest zone it stands in
    const burn = new Map<Enemy, number>();
    for (const z of this.zones) {
      z.t += dt;
      if (z.kind === 'fire') {
        if (z.t < 0) continue;
        for (const e of this.enemies) {
          if (!e.alive || e.flying) continue;
          if (Math.hypot(e.x - z.x, e.z - z.z) <= z.r + e.radius * 0.5) burn.set(e, Math.max(burn.get(e) ?? 0, z.dps));
        }
      } else if (z.kind === 'typhoon') {
        // 台風: rolls toward the enemy side, shoving everything it touches back and grinding it down
        z.z = Math.max(SPAWN_Z + 2, z.z - (z.speed ?? 0) * dt);
        for (const e of this.enemies) {
          if (!e.alive) continue;
          if (Math.hypot(e.x - z.x, e.z - z.z) > z.r + e.radius) continue;
          this.damage(e, z.dps * dt, 'typhoon', false);
          if (!e.alive) continue;
          const give = e.def.boss ? SKILLS.typhoon.bossPush : e.def.heavy || e.elite ? SKILLS.typhoon.bigPush : 1;
          e.z = Math.max(SPAWN_Z + 2, e.z - (z.push ?? 0) * give * dt);
          if (e.state === 'wall') e.state = 'walk';
        }
      } else if (z.kind === 'pit') {
        if (z.t < PIT_EDGE || z.t > z.dur - PIT_EDGE) continue;
        for (const e of this.enemies) {
          // bosses and flyers never fall; the size that falls grows with the level
          if (!e.alive || e.flying || e.def.boss || e.radius > (z.fall ?? 0) + 1e-6) continue;
          if (Math.hypot(e.x - z.x, e.z - z.z) <= z.r) this.dropEnemy(e);
        }
      } else if (z.kind === 'gravity') {
        for (const e of this.enemies) {
          if (!e.alive) continue;
          const d = Math.hypot(e.x - z.x, e.z - z.z);
          if (d <= z.r + e.radius) {
            if (z.dps > 0) this.damage(e, z.dps * dt, 'gravity', false);
            // big enemies resist the pull: bosses barely move, heavy / elite ones half as much
            const give = e.def.boss ? SKILLS.gravity.bossPull : e.def.heavy || e.elite ? SKILLS.gravity.bigPull : 1;
            e.pullX = e.x + (z.x + (e.x - z.x) * 0.15 - e.x) * give;
            e.pullZ = e.z + (z.z + (e.z - z.z) * 0.15 - e.z) * give;
            e.pullT = 0.25;
          }
        }
        if (z.t >= z.dur && z.burst > 0) {
          this.aoe(z.x, z.z, Math.max(1.6, z.r * 0.45), z.burst, 'gravity');
          this.emit({ t: 'explosion', x: z.x, z: z.z, r: Math.max(1.6, z.r * 0.45), big: false });
        }
      }
    }
    for (const [e, dps] of burn) this.damage(e, dps * dt, 'fire', false);
    this.zones = this.zones.filter((z) => z.t < z.dur);
    this.enemies = this.enemies.filter((e) => e.alive);
  }

  /** 兵士ダイス: soldiers strike the nearest ground enemy in reach */
  private updateSoldiers(dt: number) {
    const SO = SKILLS.soldier;
    for (const so of this.soldiers) {
      so.t += dt;
      if (so.witch) {
        // 魔女の兵士: a poison cloud that also slows
        for (const e of this.enemies) {
          if (!e.alive || Math.hypot(e.x - so.x, e.z - so.z) > SO.witchRange + e.radius) continue;
          this.damage(e, so.dmg * SO.witchDpsMul * dt, 'soldier', false);
          e.slow = Math.max(e.slow, SO.witchSlow);
          e.slowT = Math.max(e.slowT, 0.3);
        }
        continue;
      }
      so.atkT -= dt;
      if (so.atkT > 0) continue;
      const [e] = this.nearestEnemies(so.x, so.z, SO.range, 1, new Set(), false);
      if (!e) continue;
      so.atkT = SO.interval;
      this.soldierMagic(so, e);
    }
    this.soldiers = this.soldiers.filter((so) => so.t < so.dur);
  }

  /** 兵士ダイス: a magic bolt carrying the effect of one of your skills, picked at random */
  private soldierMagic(so: Soldier, e: Enemy) {
    const s = this.stats;
    const k = SKILLS.soldier.effectMul;
    const pool = Object.keys(s.skills).filter((id) => id !== 'soldier' && (s.skills[id as SkillId] ?? 0) > 0) as SkillId[];
    const skill = pool.length ? pool[this.rng.int(0, pool.length - 1)] : 'soldier';
    const lv = s.skills[skill as SkillId] ?? 0;
    this.emit({ t: 'soldiermagic', x: so.x, z: so.z, tx: e.x, tz: e.z, skill });
    this.emit({ t: 'soldierhit', id: so.id, x: so.x, z: so.z, tx: e.x, tz: e.z });
    const x = e.x;
    const z = e.z;
    this.damage(e, so.dmg, 'soldier');
    switch (skill) {
      case 'lightning':
        this.chainLightning(x, z, so.dmg * k * 2);
        break;
      case 'explosion': {
        const r = SK.explosionRadius(lv) * 0.6;
        this.aoe(x, z, r, so.dmg * SK.explosionMul(lv) * k * 2, 'explosion');
        this.emit({ t: 'explosion', x, z, r, big: false });
        break;
      }
      case 'frost':
        if (e.alive) {
          e.slow = Math.max(e.slow, SK.frostSlow(lv));
          e.slowT = SK.frostDur;
        }
        break;
      case 'fire':
        this.zones.push({ id: this.nextId++, kind: 'fire', x, z, r: SK.fireRadius(lv) * 0.5, t: 0, dur: SK.fireDur * 0.5, dps: so.dmg * SK.fireDpsMul(lv) * k, burst: 0 });
        this.emit({ t: 'zone', id: this.zones[this.zones.length - 1].id });
        break;
      case 'poison':
        if (e.alive) {
          e.poison = Math.min(SK.poisonMaxStacks(lv), e.poison + 1);
          e.poisonT = SK.poisonDur;
        }
        break;
      case 'curse':
        if (e.alive) {
          e.curseMul = Math.max(e.curseMul, 1 + SK.curseVuln(lv) * k * 2);
          e.curseT = Math.max(e.curseT, SK.curseTime(lv) * k);
        }
        break;
      case 'gravity':
      case 'meteor': {
        const r = skill === 'gravity' ? SK.gravityRadius(lv) * 0.5 : SKILLS.meteor.radius * 0.6;
        const dmg = so.dmg * (skill === 'gravity' ? SK.gravityMul(lv) : SK.meteorMul(lv)) * k;
        this.aoe(x, z, r, dmg, skill);
        this.emit({ t: 'explosion', x, z, r, big: false });
        break;
      }
      case 'typhoon':
        // blown back a little (bosses barely budge)
        if (e.alive) e.z = Math.max(SPAWN_Z + 2, e.z - 1.5 * (e.def.boss ? SKILLS.typhoon.bossPush : 1));
        break;
      case 'chain':
        if (!e.alive && !e.swept) {
          const r = SK.chainRadius(lv);
          this.emit({ t: 'chainboom', x, z, r });
          this.aoe(x, z, r, e.maxHp * SK.chainPct(lv) * k, 'chain');
        }
        break;
      case 'bounce':
      case 'split': {
        // the bolt jumps on to (or splits into) more enemies nearby
        const n = skill === 'bounce' ? 1 : 2;
        const more = this.nearestEnemies(x, z, SK.bounceRange, n, new Set([e.id]), false);
        for (const o of more) {
          this.emit({ t: 'soldiermagic', x, z, tx: o.x, tz: o.z, skill });
          this.damage(o, so.dmg * (skill === 'bounce' ? SK.bounceMul : SK.splitMul(lv)), skill === 'bounce' ? 'hop' : 'mini');
        }
        break;
      }
      default:
        break;
    }
  }

  /** skills that keep up with the waves: +pct% per wave past the first */
  private waveGrowth(pct: number): number {
    return 1 + (pct / 100) * Math.max(0, this.wave - 1);
  }

  /** 鎖の呪縛: bind an enemy in place (bosses only briefly) */
  private bind(e: Enemy, lv: number) {
    e.rootT = SK.shackleTime(lv) * (e.def.boss ? SKILLS.shackle.bossMul : 1);
    e.rootCd = e.rootT + SKILLS.shackle.cooldown; // free for a moment after the chains come off
  }

  /** 影分身: a shadow die now and then (千の影: always, at full power) */
  private shadowDice(tx: number, tz: number) {
    const s = this.stats;
    const lv = s.skills.shadow ?? 0;
    if (!lv) return;
    const phantom = !!s.evos.evo_phantom;
    const n = (phantom ? EVOS.phantom.always : 0) + (this.rng.chance(SK.shadowChance(lv)) ? 1 : 0);
    const mul = phantom ? Math.max(EVOS.phantom.dmgMul, SK.shadowMul(lv)) : SK.shadowMul(lv);
    for (let i = 0; i < n; i++) {
      const before = this.dice.length;
      this.launch(THROW_ORIGIN.x, THROW_ORIGIN.y, THROW_ORIGIN.z, tx + this.rng.range(-2.2, 2.2), tz + this.rng.range(-2.5, 1.5), 1, false);
      for (let k = before; k < this.dice.length; k++) {
        this.dice[k].mul *= mul;
        this.dice[k].shadow = true;
      }
    }
  }

  /** 反射の鏡: a shot about to hit home may fly back to whoever fired it (鏡の城: always, and it explodes) */
  private reflect(p: Projectile): boolean {
    const s = this.stats;
    const lv = s.skills.mirror ?? 0;
    if (!lv) return false;
    const castle = !!s.evos.evo_mirrorcastle;
    if (!castle && !this.rng.chance(SK.mirrorChance(lv))) return false;
    const src = this.enemies.find((e) => e.id === p.from && e.alive);
    const dmg = s.atk * SK.mirrorMul(lv) * this.waveGrowth(SKILLS.mirror.growth) * (castle ? EVOS.mirrorcastle.dmgMul : 1);
    if (src) {
      this.emit({ t: 'soldiermagic', x: p.x, z: p.z, tx: src.x, tz: src.z, skill: 'mirror' });
      if (castle) {
        this.emit({ t: 'explosion', x: src.x, z: src.z, r: EVOS.mirrorcastle.radius, big: false });
        this.aoe(src.x, src.z, EVOS.mirrorcastle.radius, dmg, 'mirror');
      } else this.damage(src, dmg, 'mirror');
    }
    return true;
  }

  /** 聖域の鐘 rings: life back, and the enemies near home are thrown back and hurt */
  private ringBell(lv: number) {
    const s = this.stats;
    const cat = !!s.evos.evo_cathedral;
    const range = SK.bellRange(lv) + (cat ? EVOS.cathedral.extraRange : 0);
    this.healWall(s.wallMaxHp * (SK.bellHeal(lv) / 100));
    this.emit({ t: 'bell', r: range });
    for (const e of this.enemies) {
      if (!e.alive || WALL_Z - e.z > range + e.radius) continue;
      // 大聖堂の鐘: the toll stuns (bosses only briefly)
      if (cat) e.freezeT = Math.max(e.freezeT, EVOS.cathedral.stun * (e.def.boss ? SKILLS.shackle.bossMul : 1));
      if (!e.flying) e.z = Math.max(SPAWN_Z + 2, e.z - SKILLS.sanctuary.push * (e.def.boss ? 0.5 : 1));
      if (e.state === 'wall') e.state = 'walk';
      this.damage(e, s.atk * SK.bellMul(lv) * this.waveGrowth(SKILLS.sanctuary.growth), 'bell');
    }
  }

  /** 流星群: every few throws, meteors are called down onto enemies */
  private meteorShower() {
    const lv = this.stats.skills.meteor ?? 0;
    if (!lv || this.throws % SK.meteorEvery(lv) !== 0) return;
    const cat = this.stats.evos.evo_cataclysm;
    const count = SK.meteorCount(lv) * (cat ? EVOS.cataclysm.countMul : 1);
    const r = SKILLS.meteor.radius + (cat ? EVOS.cataclysm.extraRadius : 0);
    const targets = this.enemies.filter((e) => e.alive);
    for (let i = 0; i < count; i++) {
      const e = targets.length ? targets[this.rng.int(0, targets.length - 1)] : null;
      const x = e ? e.x + this.rng.range(-0.6, 0.6) : this.rng.range(-FIELD_HALF_W + 1, FIELD_HALF_W - 1);
      const z = e ? Math.min(MAX_THROW_Z, e.z + e.speed * SKILLS.meteor.fallTime * 0.8) : this.rng.range(-35, -10);
      const m: Meteor = {
        id: this.nextId++, x, z, t: -i * 0.12, fall: SKILLS.meteor.fallTime, r,
        dmg: this.stats.atk * SK.meteorMul(lv),
      };
      this.meteors.push(m);
      this.emit({ t: 'meteorfall', id: m.id });
    }
  }

  private updateMeteors(dt: number) {
    for (const m of this.meteors) {
      m.t += dt;
      if (m.t >= m.fall) {
        this.emit({ t: 'meteorhit', x: m.x, z: m.z, r: m.r });
        this.aoe(m.x, m.z, m.r, m.dmg, 'meteor');
      }
    }
    this.meteors = this.meteors.filter((m) => m.t < m.fall);
  }

  private updateProjectiles(dt: number) {
    if (this.freezeEnemies) return;
    for (const p of this.projectiles) {
      p.t += dt;
      const k = Math.min(1, p.t / p.dur);
      p.x = p.sx * (1 - k);
      p.z = p.sz * (1 - k) + (WALL_Z - 0.3) * k;
      p.y = p.sy + (1.0 - p.sy) * k + 6 * k * (1 - k);
      if (k >= 1) {
        if (this.reflect(p)) continue;
        const dmg = this.hurtWall(p.dmg * (1 - this.stats.armor));
        if (dmg > 0) this.emit({ t: 'wallhit', dmg, x: p.x });
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.t < p.dur);
  }

  /** Find a good target point (used by turret / auto throw / bot). */
  bestTarget(lead = 0.6): [number, number] | null {
    let best: Enemy | null = null;
    let bestScore = -Infinity;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      let score = e.z * 0.35; // closer to wall → more urgent
      for (const o of this.enemies) {
        if (o !== e && o.alive && Math.abs(o.x - e.x) < 2 && Math.abs(o.z - e.z) < 3) score += 1;
      }
      if (e.def.boss) score += 3;
      if (e.elite) score += 2;
      if (e.kind === 'shaman' || e.def.rangedStopZ !== undefined) score += 2;
      if (e.def.kamikaze) score += 3;
      if (score > bestScore) {
        bestScore = score;
        best = e;
      }
    }
    if (!best) return null;
    const sp = best.state === 'walk' ? best.speed * (1 - best.slow) : 0;
    return this.clampTarget(best.x, best.z + sp * lead + 0.8);
  }

  // ───────────────────────────── main step ─────────────────────────────
  step(dt: number) {
    if (this.phase !== 'playing') return;
    this.time += dt;
    const s = this.stats;
    if (s.vampCap > 0) this.vampLeft = Math.min(s.vampCap * s.wallMaxHp, this.vampLeft + s.vampCap * s.wallMaxHp * dt);

    // waves
    if (this.waveBreak > 0) {
      this.waveBreak -= dt;
      if (this.waveBreak <= 0) this.startWave(this.wave + 1);
    } else {
      this.waveTime += dt;
      while (this.spawnQueue.length && this.spawnQueue[0].t <= this.waveTime) {
        const sp = this.spawnQueue.shift()!;
        const e = this.spawnEnemy(sp.kind, sp.x);
        if (sp.elite) this.makeElite(e);
      }
      // anti-stall: a wave that drags on far past its spawn window lets the next one in
      if (this.spawnQueue.length === 0 && this.enemies.length > 0 && this.waveTime > this.waveDur + 35 && (this.wave < FINAL_WAVE || this.cfg.endless)) {
        this.emit({ t: 'overtime' });
        this.startWave(this.wave + 1);
      } else if (this.spawnQueue.length === 0 && this.enemies.length === 0) {
        const bonus = (2 + 1 * this.wave) * s.goldMul * threatGold(this.threat);
        this.gold += bonus;
        this.healWall(s.wallMaxHp * 0.08);
        this.emit({ t: 'waveclear', wave: this.wave, gold: bonus });
        if (this.wave >= FINAL_WAVE && !this.cfg.endless) {
          this.phase = 'victory';
          this.emit({ t: 'victory' });
          return;
        }
        this.waveBreak = 2.5;
      }
    }

    // reload
    if (this.stock < s.maxStock) {
      this.reloadProg += dt / s.reloadTime;
      if (this.reloadProg >= 1) {
        this.reloadProg -= 1;
        this.stock++;
      }
    } else this.reloadProg = 0;

    // auto loader: a safety net that lobs at the closest enemy, never as well as a player aims
    if (s.autoThrow && this.stock >= s.maxStock) {
      let near: Enemy | null = null;
      for (const e of this.enemies) if (e.z > MIN_THROW_Z && (!near || e.z > near.z)) near = e;
      if (near) this.throwVolley(near.x + this.rng.gauss() * 1.2, near.z + 1 + this.rng.gauss() * 1.5);
    }

    const tl = s.skills.turret ?? 0;
    if (tl) {
      this.turretT += dt;
      if (this.turretT >= SK.turretInterval(tl)) {
        const t = this.bestTarget();
        if (t) {
          this.turretT = s.evos.evo_megalaser ? SK.turretInterval(tl) * (1 - EVOS.megalaser.intervalMul) : 0;
          this.turretSide = -this.turretSide;
          this.fireLaser(this.turretSide * 6.2, 0.6, t[0], t[1], tl);
        }
      }
    }

    // 聖域の鐘: heal + push back and hurt everything close to home
    const bl = s.skills.sanctuary ?? 0;
    if (bl) {
      this.bellT += dt;
      if (this.bellT >= SK.bellEvery(bl) * (s.evos.evo_cathedral ? EVOS.cathedral.everyMul : 1)) {
        this.bellT = 0;
        this.ringBell(bl);
      }
    }

    if (this.infiniteStock) this.stock = s.maxStock;
    if (s.regen > 0) this.healWall(s.wallMaxHp * s.regen * dt);

    this.updateDice(dt);
    this.updateEnemies(dt);
    this.updatePits(dt);
    this.updateZones(dt);
    this.updateSoldiers(dt);
    this.updateMeteors(dt);
    this.updateProjectiles(dt);

    if (this.guardT > 0) this.guardT = Math.max(0, this.guardT - dt);
    if (this.invincible) this.wallHp = this.stats.wallMaxHp;
    if (this.wallHp <= 0 && this.revivesUsed < this.stats.revives) {
      // 不屈の魂: back to full life, the nearest attackers are thrown back
      this.revivesUsed++;
      this.wallHp = this.stats.wallMaxHp;
      this.projectiles = [];
      for (const e of this.enemies) {
        if (!e.alive || e.def.boss) continue;
        if (e.z > -10) {
          e.z = Math.max(SPAWN_Z + 4, e.z - 14);
          e.state = 'walk';
        }
      }
      this.emit({ t: 'lastStand' });
    }
    if (this.wallHp <= 0) {
      this.wallHp = 0;
      this.phase = 'over';
      this.emit({ t: 'gameover' });
      return;
    }

    if (this.pendingChests > 0 || this.pendingLevelUps > 0) this.openOffer();
  }

  /** change a card's level and rebuild stats (keeps life consistent with the new maximum) */
  private setCardLevel(id: string, lv: number) {
    const prevMax = this.stats.wallMaxHp;
    if (lv > 0) this.owned[id] = lv;
    else delete this.owned[id];
    this.stats = computeStats(this.cfg.base, this.owned);
    const newMax = this.stats.wallMaxHp;
    if (newMax > prevMax) this.wallHp += newMax - prevMax;
    if (id === 'wall' && lv > 0) this.healWall(newMax * (STATS.wall.healPct / 100));
    this.wallHp = Math.min(this.wallHp, newMax);
    if (this.stock > this.stats.maxStock) this.stock = this.stats.maxStock;
  }

  // ───────────────────────────── debug tools ─────────────────────────────
  invincible = false;
  /** debug: killing enemies no longer gives experience or treasure chests, so no level-up / chest cards pop up (the manual buttons still work) */
  blockLevelUps = false;
  /** enemies (and their missiles) stop moving and attacking */
  freezeEnemies = false;

  /** debug: drop any enemy onto the board */
  debugSpawn(kind: EnemyKind, n: number) {
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : -6 + (12 * i) / Math.max(1, n - 1) + this.rng.range(-0.3, 0.3);
      this.spawnEnemy(kind, Math.max(-6.8, Math.min(6.8, x)), SPAWN_Z + 6 - (i % 3) * 1.5 - this.rng.range(0, 1));
    }
  }

  /** debug: title-screen upgrades / research changed mid-run → rebuild this run's stats */
  debugRebase(base: RunStats, unlocked: Set<string>) {
    this.cfg.base = base;
    this.cfg.unlocked = unlocked;
    const prevMax = this.stats.wallMaxHp;
    this.stats = computeStats(base, this.owned);
    const ratio = Math.max(0, this.wallHp) / prevMax;
    this.wallHp = this.stats.wallMaxHp * ratio;
    if (this.stock > this.stats.maxStock) this.stock = this.stats.maxStock;
  }
  /** dice never need reloading */
  infiniteStock = false;

  /** debug: add (+1) or remove (-1) a level of any card, ignoring slots and research */
  debugCard(id: string, delta: number) {
    const c = CARD_MAP[id];
    if (!c || c.kind === 'util') return;
    const lv = Math.max(0, Math.min(this.maxLvOf(c), (this.owned[id] ?? 0) + delta));
    this.setCardLevel(id, lv);
  }

  debugNextWave() {
    if (this.phase !== 'playing' || (this.wave >= FINAL_WAVE && !this.cfg.endless)) return;
    this.spawnQueue = [];
    this.enemies = [];
    this.projectiles = [];
    this.waveBreak = 0;
    this.startWave(this.wave + 1);
  }

  /** debug: open a treasure chest right now */
  debugChest() {
    if (this.phase !== 'playing') return;
    this.pendingChests++;
  }

  debugLevelUp() {
    if (this.phase !== 'playing') return;
    this.gainXp(this.xpToNext() - this.xp + 0.01, true);
  }

  debugKillAll() {
    if (this.phase !== 'playing') return;
    for (const e of [...this.enemies]) if (e.alive) this.kill(e);
    for (const e of this.enemies) e.alive = false;
    this.enemies = [];
    this.spawnQueue = [];
  }

  // ───────────────────────────── cards ─────────────────────────────
  /** life loss from enemies: nothing while 無敵の構え is active; the first hit after that may start it. returns the damage dealt */
  private hurtWall(dmg: number): number {
    if (dmg <= 0 || this.guardT > 0) return 0;
    this.wallHp -= dmg;
    if (this.guardsUsed < this.stats.guards && this.wallHp > 0) {
      this.guardsUsed++;
      this.guardT = this.stats.guardTime;
      this.emit({ t: 'guard', time: this.stats.guardTime, left: this.stats.guards - this.guardsUsed });
    }
    return dmg;
  }

  /** 実績: what this run has done so far */
  runProgress(): RunProgress {
    return {
      damage: Object.values(this.dmgBySource).reduce((a, b) => a + (b ?? 0), 0),
      maxHit: this.maxHit,
      kills: this.kills,
      bosses: this.bossKills,
      evos: Object.keys(this.owned).filter((id) => id.startsWith('evo_')).length,
      level: this.level,
      wave: this.wavesCleared,
      endless: !!this.cfg.endless,
    };
  }

  /** a card's max level in this run (一発勝負のダイス lets イカサマ go one higher) */
  maxLvOf(c: CardDef): number {
    return c.maxLv + (c.id === 'loaded' ? this.stats.loadedExtraLv : 0);
  }

  /** a card some owned skill needs to evolve */
  private isEvoPartner(id: string): boolean {
    return CARDS.some((c) => c.kind === 'evo' && c.evo!.skill !== id && evoNeeds(c).some(([n]) => n === id) && (this.owned[c.evo!.skill] ?? 0) > 0 && !this.owned[c.id]);
  }

  private eligible(c: CardDef): boolean {
    const lv = this.owned[c.id] ?? 0;
    if (c.kind === 'util') return false;
    if (lv >= this.maxLvOf(c)) return false;
    if (this.banished.has(c.id)) return false;
    // researched cards and 刻印ゲージ rewards only once they are unlocked
    if ((c.unlock || gaugeAt(c.id) !== undefined) && !this.cfg.unlocked.has(c.id)) return false;
    if (c.requires && !c.requires(this.owned, this.stats, this.threat)) return false;
    if (c.kind === 'skill' && lv === 0 && this.skillCount >= this.stats.skillSlots) return false;
    if (c.kind === 'evo') {
      if (evoNeeds(c).some(([id, lv]) => (this.owned[id] ?? 0) < lv)) return false;
    }
    return true;
  }

  private rollOffer(chest: boolean, exclude: Set<string> = new Set()): string[] {
    const n = this.stats.choices + (chest ? this.stats.chestExtra : 0);
    const pool = CARDS.filter((c) => this.eligible(c) && !exclude.has(c.id));
    const picks: string[] = [];
    if (chest) {
      const evos = pool.filter((c) => c.kind === 'evo');
      if (evos.length) picks.push(this.rng.pick(evos).id);
    }
    const luck = this.stats.luck;
    while (picks.length < n) {
      const c = this.rng.weighted(
        pool.filter((p) => !picks.includes(p.id)),
        (p) => {
          let w = RARITY_WEIGHT[p.rarity] * (1 + RARITY_LUCK[p.rarity] * luck);
          if (chest) w *= ({ common: 0.1, rare: 1.5, epic: 3, legendary: 4 } as const)[p.rarity];
          // 宝箱の目利き: chests lean toward your own skills and the partners their evolutions need
          if (chest && this.stats.chestEye > 0 && (((this.owned[p.id] ?? 0) > 0 && p.kind === 'skill') || this.isEvoPartner(p.id)))
            w *= 1 + (UPGRADES.m_chest.perLv / 100) * this.stats.chestEye;
          if (p.kind === 'skill' && (this.owned[p.id] ?? 0) > 0) w *= 1.7;
          if (p.id === 'loaded') w *= this.stats.loadedOfferMul;
          return w;
        },
      );
      if (!c) break;
      picks.push(c.id);
    }
    for (const f of this.mods.noHeal ? ['u_gold'] : ['u_heal', 'u_gold']) {
      if (picks.length < n) picks.push(f);
    }
    return picks;
  }

  private openOffer() {
    if (this.pendingChests > 0) {
      this.offer = { cards: this.rollOffer(true), chest: true };
    } else {
      this.offer = { cards: this.rollOffer(false), chest: false };
    }
    this.phase = 'choice';
  }

  reroll(): boolean {
    if (!this.offer || this.offer.start || this.rerollsLeft <= 0) return false;
    this.rerollsLeft--;
    this.offer.cards = this.rollOffer(this.offer.chest, new Set(this.offer.cards.filter((c) => !c.startsWith('u_'))));
    return true;
  }

  banish(id: string): boolean {
    if (!this.offer || this.offer.start || this.banishesLeft <= 0 || id.startsWith('u_')) return false;
    this.banishesLeft--;
    this.banished.add(id);
    const others = new Set(this.offer.cards);
    const rep = this.rollOffer(this.offer.chest, others);
    const idx = this.offer.cards.indexOf(id);
    const replacement = rep.find((r) => !others.has(r));
    if (replacement) this.offer.cards[idx] = replacement;
    else this.offer.cards.splice(idx, 1);
    return true;
  }

  choose(id: string) {
    if (this.phase !== 'choice' || !this.offer) return;
    const card = CARD_MAP[id];
    if (!card) return;
    if (id === 'u_heal') this.healWall(this.stats.wallMaxHp * (ITEMS.u_heal.healPct / 100));
    else if (id === 'u_gold') {
      const g = (15 + this.wave * 6) * this.stats.goldMul;
      this.gold += g;
      this.emit({ t: 'gold', amount: g });
    } else this.setCardLevel(id, (this.owned[id] ?? 0) + 1);
    if (this.offer.start) {
      // the free starting skill doesn't use up a level-up
    } else if (this.offer.chest) this.pendingChests--;
    else this.pendingLevelUps--;
    this.offer = null;
    this.phase = 'playing';
    if (this.pendingChests > 0 || this.pendingLevelUps > 0) this.openOffer();
  }
}
