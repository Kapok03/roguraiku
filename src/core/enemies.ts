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
  | 'mage'
  | 'cobra'
  | 'icewitch'
  | 'salamander'
  | 'banshee'
  | 'boss_ogre'
  | 'boss_dragon'
  | 'boss_lord'
  | 'boss_worm'
  | 'boss_pharaoh'
  | 'boss_yetiking'
  | 'boss_frostdragon'
  | 'boss_titan'
  | 'boss_phoenix'
  | 'boss_reaper'
  | 'boss_lich';

/** data-driven boss behaviour */
export interface BossAI {
  /** minions summoned each cycle */
  summon: EnemyKind[];
  n: number;
  /** seconds between summons */
  every: number;
  /** if set, the boss alternates: 2 shots then 1 summon */
  shootEvery?: number;
  missile?: 'fireball' | 'ice' | 'skull';
  /** flying boss lands when HP drops below this fraction (rolling dice can hit it then) */
  landAt?: number;
  /** moves and summons faster below this HP fraction */
  enrageAt?: number;
}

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
  ai?: BossAI;
  /** what a ranged unit shoots (default arrow) */
  missile?: 'arrow' | 'fireball' | 'ice' | 'skull';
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
    kind: 'snowman', name: '雪だるま', modelH: 1.6, hp: 26, speed: 1.6, dps: 5, radius: 0.65, gold: 2, xp: 2,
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
    kind: 'imp', name: '火の精', modelH: 0.9, hp: 9, speed: 3.4, dps: 4, radius: 0.45, gold: 1, xp: 1,
    fromWave: 3, weight: 5, themes: [3, 5], flying: true, hoverY: 1.4, color: 0xff7b00,
    desc: '素早く飛び回る。転がるダイスは当たらない。',
  },
  magma: {
    kind: 'magma', name: 'マグマゴーレム', modelH: 2.5, hp: 80, speed: 0.9, dps: 12, radius: 0.95, gold: 5, xp: 5,
    fromWave: 5, weight: 3, themes: [3, 5], heavy: true, splitInto: { kind: 'imp', n: 2, hpFrac: 0.15 }, color: 0x9d0208,
    desc: '溶岩の巨人。倒すと火の精を2体生み出す。',
  },
  ghost: {
    kind: 'ghost', name: 'ゴースト', modelH: 1.5, hp: 12, speed: 2.2, dps: 4, radius: 0.5, gold: 1, xp: 1,
    fromWave: 2, weight: 4, themes: [4, 5], flying: true, hoverY: 0.7, color: 0xbde0fe,
    desc: '宙に浮く亡霊。転がるダイスはすり抜ける。',
  },
  skeleton: {
    kind: 'skeleton', name: 'スケルトン', modelH: 1.7, hp: 10, speed: 2.3, dps: 5, radius: 0.5, gold: 1, xp: 1,
    fromWave: 3, weight: 6, themes: [4, 5], revive: true, color: 0xe5e5e5, desc: '倒しても一度だけ起き上がる骸骨兵。',
  },
  boss_ogre: {
    kind: 'boss_ogre', name: 'オーガキング', modelH: 5.2, hp: 280, speed: 1.0, dps: 18, radius: 1.6, gold: 60, xp: 30,
    fromWave: 999, weight: 0, heavy: true, boss: true, color: 0xb5452f, desc: '手下を呼び出す巨人。',
    ai: { summon: ['grunt'], n: 3, every: 6.5 },
  },
  boss_dragon: {
    kind: 'boss_dragon', name: '紅蓮のドラゴン', modelH: 2.5, hp: 380, speed: 1.1, dps: 20, radius: 1.8, gold: 150, xp: 60,
    fromWave: 999, weight: 0, flying: true, boss: true, color: 0xd62828,
    ai: { summon: ['bat'], n: 3, every: 3.6, shootEvery: 3.6, missile: 'fireball', landAt: 0.7 },
    desc: '飛行しながら火球を吐き、コウモリを呼ぶ。転がるダイスは届かない。',
  },
  boss_lord: {
    kind: 'boss_lord', name: '魔王ダイスイーター', modelH: 7, hp: 500, speed: 0.7, dps: 60, radius: 2.0, gold: 400, xp: 100,
    fromWave: 999, weight: 0, heavy: true, boss: true, color: 0x3a0ca3, desc: '最終ウェーブの主。HPが減ると激昂する。',
    ai: { summon: ['grunt', 'runner', 'tank', 'shaman'], n: 4, every: 6, enrageAt: 0.5 },
  },  // ── ranged units ──
  mage: {
    kind: 'mage', name: 'ゴブリン魔術師', modelH: 1.8, hp: 14, speed: 1.8, dps: 6, radius: 0.5, gold: 2, xp: 2,
    fromWave: 12, weight: 2, rangedStopZ: -27, missile: 'skull', color: 0x7b2cbf, desc: 'かなり遠くから呪いの弾を撃つ。',
  },
  cobra: {
    kind: 'cobra', name: '砂吐きコブラ', modelH: 1.3, hp: 12, speed: 2.2, dps: 5, radius: 0.5, gold: 2, xp: 2,
    fromWave: 4, weight: 4, themes: [1, 5], rangedStopZ: -22, color: 0xb5835a, desc: '鎌首をもたげて毒の砂を吐きかける。',
  },
  icewitch: {
    kind: 'icewitch', name: '氷の魔女', modelH: 2.0, hp: 14, speed: 1.7, dps: 6, radius: 0.5, gold: 2, xp: 2,
    fromWave: 5, weight: 3, themes: [2, 5], rangedStopZ: -25, missile: 'ice', color: 0x90e0ef, desc: '遠くから氷の礫を放つ魔女。',
  },
  salamander: {
    kind: 'salamander', name: 'サラマンダー', modelH: 1.0, hp: 16, speed: 2.0, dps: 6, radius: 0.55, gold: 2, xp: 2,
    fromWave: 4, weight: 4, themes: [3, 5], rangedStopZ: -21, missile: 'fireball', color: 0xe85d04, desc: '火の玉を吐く火トカゲ。',
  },
  banshee: {
    kind: 'banshee', name: 'バンシー', modelH: 1.4, hp: 12, speed: 2.2, dps: 5, radius: 0.5, gold: 2, xp: 2,
    fromWave: 5, weight: 3, themes: [4, 5], flying: true, hoverY: 1.6, rangedStopZ: -23, missile: 'skull', color: 0xc8b6ff,
    desc: '宙に浮き、叫び声の弾を飛ばす。転がるダイスは当たらない。',
  },
  // ── stage bosses ──
  boss_worm: {
    kind: 'boss_worm', name: 'サンドワーム', modelH: 3.0, hp: 300, speed: 1.0, dps: 18, radius: 1.5, gold: 60, xp: 30,
    fromWave: 999, weight: 0, heavy: true, boss: true, color: 0xc9a46b, desc: '砂の大蛇。砂漠サソリを呼び出す。',
    ai: { summon: ['scorpion'], n: 3, every: 6 },
  },
  boss_pharaoh: {
    kind: 'boss_pharaoh', name: 'ファラオ', modelH: 4.2, hp: 400, speed: 0.9, dps: 22, radius: 1.5, gold: 150, xp: 60,
    fromWave: 999, weight: 0, heavy: true, boss: true, color: 0xffd166, desc: '呪いの弾を放ち、ミイラを蘇らせる王。HPが減ると激昂する。',
    ai: { summon: ['mummy'], n: 3, every: 3.4, shootEvery: 3.4, missile: 'skull', enrageAt: 0.4 },
  },
  boss_yetiking: {
    kind: 'boss_yetiking', name: 'イエティキング', modelH: 4.8, hp: 320, speed: 0.9, dps: 20, radius: 1.6, gold: 60, xp: 30,
    fromWave: 999, weight: 0, heavy: true, boss: true, color: 0xcaf0f8, desc: '雪山の王。雪玉を転がしてくる。',
    ai: { summon: ['snowball'], n: 4, every: 6 },
  },
  boss_frostdragon: {
    kind: 'boss_frostdragon', name: 'フロストドラゴン', modelH: 2.5, hp: 380, speed: 1.1, dps: 20, radius: 1.8, gold: 150, xp: 60,
    fromWave: 999, weight: 0, flying: true, boss: true, color: 0x48cae4, desc: '氷の息を吐く竜。HP70%で地上に降りる。',
    ai: { summon: ['snowball'], n: 3, every: 3.6, shootEvery: 3.6, missile: 'ice', landAt: 0.7 },
  },
  boss_titan: {
    kind: 'boss_titan', name: 'ラーヴァタイタン', modelH: 5.0, hp: 320, speed: 0.85, dps: 22, radius: 1.7, gold: 60, xp: 30,
    fromWave: 999, weight: 0, heavy: true, boss: true, color: 0x9d0208, desc: '溶岩の巨人の王。火の精を生み出し続ける。',
    ai: { summon: ['imp'], n: 3, every: 6 },
  },
  boss_phoenix: {
    kind: 'boss_phoenix', name: 'フェニックス', modelH: 2.2, hp: 220, speed: 1.2, dps: 18, radius: 1.7, gold: 150, xp: 60,
    fromWave: 999, weight: 0, flying: true, revive: true, boss: true, color: 0xff7b00,
    desc: '不死鳥。倒しても一度だけ蘇る。飛行中は転がるダイスが届かない。',
    ai: { summon: ['imp'], n: 2, every: 3.4, shootEvery: 3.4, missile: 'fireball' },
  },
  boss_reaper: {
    kind: 'boss_reaper', name: '死神', modelH: 3.2, hp: 280, speed: 1.1, dps: 20, radius: 1.4, gold: 60, xp: 30,
    fromWave: 999, weight: 0, flying: true, hoverY: 1.0, boss: true, color: 0x2d1e3e, desc: '宙を漂う死神。ゴーストを呼び出す。',
    ai: { summon: ['ghost'], n: 3, every: 6 },
  },
  boss_lich: {
    kind: 'boss_lich', name: 'リッチ', modelH: 4.0, hp: 300, speed: 0.9, dps: 22, radius: 1.5, gold: 150, xp: 60,
    fromWave: 999, weight: 0, heavy: true, revive: true, boss: true, color: 0x9d8df1,
    desc: '不死の魔術師。呪いの弾とスケルトンで攻め、一度だけ蘇る。',
    ai: { summon: ['skeleton'], n: 4, every: 3.5, shootEvery: 3.5, missile: 'skull' },
  },

};

/** W10 / W20 bosses for each stage (W30 is always the demon lord) */
export const STAGE_BOSSES: [EnemyKind, EnemyKind][] = [
  ['boss_ogre', 'boss_dragon'],
  ['boss_worm', 'boss_pharaoh'],
  ['boss_yetiking', 'boss_frostdragon'],
  ['boss_titan', 'boss_phoenix'],
  ['boss_reaper', 'boss_lich'],
];
export const BOSS_WAVES = [10, 20, 30];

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
  return 1 + 1.1 * threat + 0.3 * threat * threat;
}

/** from 危険度1 on, enemies also get tougher faster with every wave */
export function threatWaveHp(threat: number, wave: number): number {
  return Math.pow(1 + 0.008 * Math.min(threat, 10), wave - 1);
}
export function threatWaveDmg(threat: number, wave: number): number {
  return 1 + 0.012 * Math.min(threat, 10) * (wave - 1);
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
