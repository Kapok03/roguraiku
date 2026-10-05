export type EnemyKind =
  | 'grunt'
  | 'runner'
  | 'tank'
  | 'archer'
  | 'bat'
  | 'shaman'
  | 'slime'
  | 'slimelet'
  | 'scorpion'
  | 'mummy'
  | 'snowman'
  | 'snowball'
  | 'yeti'
  | 'imp'
  | 'magma'
  | 'ghost'
  | 'skeleton'
  | 'boss_ogre'
  | 'boss_dragon'
  | 'boss_lord';

export interface EnemyDef {
  kind: EnemyKind;
  name: string;
  hp: number;
  speed: number;
  /** damage per second while touching the wall (or per shot for ranged) */
  dps: number;
  radius: number;
  gold: number;
  xp: number;
  /** first wave this enemy can appear in random wave mixes */
  fromWave: number;
  weight: number;
  heavy?: boolean;
  flying?: boolean;
  /** ranged units stop at this z and shoot the wall */
  rangedStopZ?: number;
  boss?: boolean;
  color: number;
  desc: string;
  /** height of the 3D model before scaling (matches render/models.ts) */
  modelH: number;
  /** stage themes this enemy belongs to (undefined = every stage) */
  themes?: number[];
  /** hover height for flying units (default 1.8) */
  hoverY?: number;
  /** comes back once at half HP after being defeated */
  revive?: boolean;
  /** on death, breaks into smaller enemies */
  splitInto?: { kind: EnemyKind; n: number; hpFrac: number };
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  grunt: {
    kind: 'grunt', name: 'ゴブリン', modelH: 1.5, hp: 10, speed: 2.2, dps: 5, radius: 0.5, gold: 1, xp: 1,
    fromWave: 1, weight: 10, color: 0x6bbf59, desc: '基本の雑兵。数で押してくる。',
  },
  runner: {
    kind: 'runner', name: 'ウルフ', modelH: 1.2, hp: 6, speed: 4.2, dps: 4, radius: 0.45, gold: 1, xp: 1,
    fromWave: 3, weight: 6, color: 0x9aa4b5, desc: '足が速い。早めに処理しよう。',
  },
  tank: {
    kind: 'tank', name: '重装オーク', modelH: 2.4, hp: 55, speed: 1.2, dps: 12, radius: 0.85, gold: 4, xp: 4,
    fromWave: 5, weight: 3, heavy: true, color: 0x7a5a3a, desc: '硬く重い。転がるダイスを止めてしまう。',
  },
  archer: {
    kind: 'archer', name: 'ゴブリン弓兵', modelH: 1.7, hp: 12, speed: 2.0, dps: 6, radius: 0.5, gold: 2, xp: 2,
    fromWave: 7, weight: 3, rangedStopZ: -24, color: 0xc9a227, desc: '遠くから自陣を狙い撃つ。遠投で仕留めよう。',
  },
  bat: {
    kind: 'bat', name: '吸血コウモリ', modelH: 0.8, hp: 8, speed: 3.0, dps: 4, radius: 0.5, gold: 1, xp: 1,
    fromWave: 9, weight: 4, flying: true, color: 0x8e44ad, desc: '飛行。転がるダイスは当たらない。着弾や雷で撃ち落とせ。',
  },
  shaman: {
    kind: 'shaman', name: 'シャーマン', modelH: 2.2, hp: 20, speed: 1.6, dps: 3, radius: 0.55, gold: 3, xp: 3,
    fromWave: 12, weight: 2, color: 0x2ec4b6, desc: '周囲の仲間を回復する。優先して狙え。',
  },
  slime: {
    kind: 'slime', name: 'ビッグスライム', modelH: 1.17, hp: 24, speed: 1.7, dps: 6, radius: 0.7, gold: 2, xp: 2,
    fromWave: 15, weight: 3, splitInto: { kind: 'slimelet', n: 2, hpFrac: 0.35 }, color: 0x4dd0e1, desc: '倒すと2匹に分裂する。',
  },
  slimelet: {
    kind: 'slimelet', name: 'スライム', modelH: 0.68, hp: 8, speed: 2.4, dps: 3, radius: 0.4, gold: 0, xp: 1,
    fromWave: 999, weight: 0, color: 0x80deea, desc: '',
  },
  // ── stage enemies (appear from 危険度 1 on, see themes.ts) ──
  scorpion: {
    kind: 'scorpion', name: '砂漠サソリ', modelH: 1.0, hp: 14, speed: 3.2, dps: 5, radius: 0.55, gold: 1, xp: 1,
    fromWave: 2, weight: 6, themes: [1, 5], color: 0xd4a373, desc: '素早く硬い砂漠のサソリ。',
  },
  mummy: {
    kind: 'mummy', name: 'ミイラ', modelH: 1.7, hp: 16, speed: 1.8, dps: 5, radius: 0.5, gold: 2, xp: 2,
    fromWave: 4, weight: 4, themes: [1, 5], revive: true, color: 0xe9dcc9, desc: '一度倒しても半分の体力で起き上がる。',
  },
  snowman: {
    kind: 'snowman', name: '雪だるま', modelH: 1.6, hp: 22, speed: 1.6, dps: 5, radius: 0.65, gold: 2, xp: 2,
    fromWave: 3, weight: 4, themes: [2, 5], splitInto: { kind: 'snowball', n: 2, hpFrac: 0.35 }, color: 0xf1faee,
    desc: '倒すと転がる雪玉2つに分かれる。',
  },
  snowball: {
    kind: 'snowball', name: '雪玉', modelH: 0.7, hp: 8, speed: 2.8, dps: 3, radius: 0.4, gold: 0, xp: 1,
    fromWave: 999, weight: 0, color: 0xe0fbfc, desc: '',
  },
  yeti: {
    kind: 'yeti', name: 'イエティ', modelH: 2.4, hp: 60, speed: 1.1, dps: 10, radius: 0.9, gold: 4, xp: 4,
    fromWave: 6, weight: 3, themes: [2, 5], heavy: true, color: 0xcaf0f8, desc: '巨体の雪男。転がるダイスを止めてしまう。',
  },
  imp: {
    kind: 'imp', name: '火の精', modelH: 0.9, hp: 7, speed: 3.4, dps: 3, radius: 0.45, gold: 1, xp: 1,
    fromWave: 3, weight: 5, themes: [3, 5], flying: true, hoverY: 1.4, color: 0xff7b00,
    desc: '素早く飛び回る。転がるダイスは当たらない。',
  },
  magma: {
    kind: 'magma', name: 'マグマゴーレム', modelH: 2.5, hp: 70, speed: 0.9, dps: 12, radius: 0.95, gold: 5, xp: 5,
    fromWave: 5, weight: 3, themes: [3, 5], heavy: true, splitInto: { kind: 'imp', n: 2, hpFrac: 0.15 }, color: 0x9d0208,
    desc: '溶岩の巨人。倒すと火の精を2体生み出す。',
  },
  ghost: {
    kind: 'ghost', name: 'ゴースト', modelH: 1.5, hp: 12, speed: 2.2, dps: 4, radius: 0.5, gold: 1, xp: 1,
    fromWave: 2, weight: 5, themes: [4, 5], flying: true, hoverY: 0.7, color: 0xbde0fe,
    desc: '宙に浮く亡霊。転がるダイスはすり抜ける。',
  },
  skeleton: {
    kind: 'skeleton', name: 'スケルトン', modelH: 1.7, hp: 12, speed: 2.3, dps: 5, radius: 0.5, gold: 1, xp: 1,
    fromWave: 3, weight: 6, themes: [4, 5], revive: true, color: 0xe5e5e5, desc: '倒しても一度だけ起き上がる骸骨兵。',
  },
  boss_ogre: {
    kind: 'boss_ogre', name: 'オーガキング', modelH: 5.2, hp: 280, speed: 1.0, dps: 18, radius: 1.6, gold: 60, xp: 30,
    fromWave: 999, weight: 0, heavy: true, boss: true, color: 0xb5452f, desc: '手下を呼び出す巨人。',
  },
  boss_dragon: {
    kind: 'boss_dragon', name: '紅蓮のドラゴン', modelH: 2.5, hp: 380, speed: 1.1, dps: 20, radius: 1.8, gold: 150, xp: 60,
    fromWave: 999, weight: 0, flying: true, boss: true, color: 0xd62828,
    desc: '飛行しながら火球を吐き、コウモリを呼ぶ。転がるダイスは届かない。',
  },
  boss_lord: {
    kind: 'boss_lord', name: '魔王ダイスイーター', modelH: 7, hp: 500, speed: 0.7, dps: 60, radius: 2.0, gold: 400, xp: 100,
    fromWave: 999, weight: 0, heavy: true, boss: true, color: 0x3a0ca3, desc: '最終ウェーブの主。HPが減ると激昂する。',
  },
};

export const BOSS_BY_WAVE: Record<number, EnemyKind> = {
  10: 'boss_ogre',
  20: 'boss_dragon',
  30: 'boss_lord',
};

export const FINAL_WAVE = 30;

/** Enemy HP multiplier by wave (before threat level). */
export function hpScale(wave: number): number {
  const w = wave - 1;
  return Math.pow(1.165, w) * (1 + 0.03 * w) * (1 + 0.08 * Math.max(0, wave - 12));
}

export function dmgScale(wave: number): number {
  return 1 + 0.07 * (wave - 1);
}

export function speedScale(wave: number): number {
  return 1 + Math.min(0.3, 0.01 * (wave - 1));
}

export function waveEnemyCount(wave: number): number {
  return Math.floor(8 + 2.0 * wave + 0.03 * wave * wave);
}

/** threat (difficulty after first clear) multipliers */
export function threatHp(threat: number): number {
  return 1 + 1.5 * threat + 0.5 * threat * threat;
}
export function threatGold(threat: number): number {
  return 1 + 0.35 * threat;
}

/** coins per kill multiplier by wave */
export function goldScale(wave: number): number {
  return 0.34 * (1 + 0.06 * (wave - 1));
}

/** visual scale used by the renderer (also defines the hit volume) */
export function visualScale(def: EnemyDef, radius: number): number {
  return def.boss ? 1.5 : (radius / 0.5) * 1.25;
}
