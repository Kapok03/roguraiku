import { ENEMY_STATS, THREATS, WAVE } from '../config/enemies';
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
  | 'harpy'
  | 'gargoyle'
  | 'stormcloud'
  | 'crab'
  | 'jelly'
  | 'jellylet'
  | 'merman'
  | 'clockwork'
  | 'bomber'
  | 'cannon'
  | 'troll'
  | 'frog'
  | 'witch'
  | 'shadowknight'
  | 'voidbeast'
  | 'starseer'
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
  | 'boss_lich'
  | 'boss_roc'
  | 'boss_storm'
  | 'boss_kraken'
  | 'boss_leviathan'
  | 'boss_golem'
  | 'boss_mecha'
  | 'boss_hydra'
  | 'boss_swamplord'
  | 'boss_eye'
  | 'boss_chaos';

export type MissileKind = 'arrow' | 'fireball' | 'ice' | 'skull' | 'bolt' | 'water' | 'acid';

/** data-driven boss behaviour */
export interface BossAI {
  /** minions summoned each cycle */
  summon: EnemyKind[];
  n: number;
  /** seconds between summons */
  every: number;
  /** if set, the boss alternates: 2 shots then 1 summon */
  shootEvery?: number;
  missile?: MissileKind;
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
  missile?: MissileKind;
  /** fraction of damage ignored (fire, poison and the spike trap go straight through) */
  armor?: number;
  /** completely blocks this many hits (lightning, fire, poison and spikes are not blocked) */
  shield?: number;
  /** regenerates this fraction of max HP per second when it hasn't been hurt for 2 seconds */
  regen?: number;
  /** leaps this many meters forward every few seconds */
  blink?: number;
  /** blows up on reaching the home row: one big hit (dps = burst damage), then it's gone */
  kamikaze?: boolean;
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

  // ── 危険度6〜10 ──
  harpy: {
    kind: 'harpy', name: 'ハーピー', modelH: 1.3, hp: 12, speed: 3.6, dps: 5, radius: 0.5, gold: 1, xp: 1,
    fromWave: 2, weight: 5, themes: [6, 10], flying: true, hoverY: 1.6, color: 0xe9c46a,
    desc: '空を素早く飛ぶ鳥人。転がるダイスは当たらない。',
  },
  gargoyle: {
    kind: 'gargoyle', name: 'ガーゴイル', modelH: 1.8, hp: 30, speed: 1.5, dps: 8, radius: 0.65, gold: 3, xp: 3,
    fromWave: 4, weight: 4, themes: [6, 10], armor: 0.5, color: 0x8d99ae,
    desc: '石の体でダメージを半減する。炎・毒・トゲの罠は軽減されない。',
  },
  stormcloud: {
    kind: 'stormcloud', name: '雷雲の精', modelH: 1.2, hp: 14, speed: 2.0, dps: 7, radius: 0.55, gold: 2, xp: 2,
    fromWave: 5, weight: 2, themes: [6, 10], flying: true, hoverY: 2.0, rangedStopZ: -24, missile: 'bolt', color: 0x6c757d,
    desc: '空の上から雷を落としてくる。',
  },
  crab: {
    kind: 'crab', name: 'カニ兵', modelH: 1.1, hp: 16, speed: 2.0, dps: 6, radius: 0.6, gold: 2, xp: 2,
    fromWave: 2, weight: 6, themes: [7, 10], shield: 2, color: 0xe76f51,
    desc: 'ハサミの盾で最初の2回の攻撃を完全に防ぐ。雷・炎・毒・トゲは防げない。',
  },
  jelly: {
    kind: 'jelly', name: 'オオクラゲ', modelH: 1.3, hp: 22, speed: 1.8, dps: 5, radius: 0.6, gold: 2, xp: 2,
    fromWave: 3, weight: 4, themes: [7, 10], flying: true, hoverY: 0.8, splitInto: { kind: 'jellylet', n: 2, hpFrac: 0.35 },
    color: 0xff99c8, desc: '宙を漂い、倒すと小クラゲ2匹に分かれる。転がるダイスは当たらない。',
  },
  jellylet: {
    kind: 'jellylet', name: '小クラゲ', modelH: 0.7, hp: 8, speed: 2.4, dps: 3, radius: 0.4, gold: 0, xp: 1,
    fromWave: 999, weight: 0, flying: true, hoverY: 0.7, color: 0xffc8dd, desc: '',
  },
  merman: {
    kind: 'merman', name: '半魚人', modelH: 1.8, hp: 15, speed: 2.0, dps: 6, radius: 0.5, gold: 2, xp: 2,
    fromWave: 4, weight: 4, themes: [7, 10], rangedStopZ: -23, missile: 'water', color: 0x2a9d8f,
    desc: '槍の先から水の弾を撃ち出す。',
  },
  clockwork: {
    kind: 'clockwork', name: 'ゼンマイ兵', modelH: 1.6, hp: 18, speed: 2.0, dps: 6, radius: 0.5, gold: 2, xp: 2,
    fromWave: 2, weight: 5, themes: [8, 10], armor: 0.3, color: 0xd4a017,
    desc: '真鍮の装甲でダメージを3割カット。炎・毒・トゲの罠は軽減されない。',
  },
  bomber: {
    kind: 'bomber', name: 'ボム兵', modelH: 1.1, hp: 8, speed: 3.4, dps: 20, radius: 0.45, gold: 1, xp: 1,
    fromWave: 3, weight: 3, themes: [8, 10], kamikaze: true, color: 0x343a40,
    desc: '自陣にたどり着くと自爆して大ダメージ。最優先で倒せ。',
  },
  cannon: {
    kind: 'cannon', name: '砲撃ロボ', modelH: 1.9, hp: 30, speed: 1.2, dps: 7, radius: 0.8, gold: 4, xp: 4,
    fromWave: 7, weight: 2, themes: [8, 10], heavy: true, rangedStopZ: -28, missile: 'fireball', color: 0x6c757d,
    desc: 'はるか遠くから砲弾を撃ち込む重いロボ。転がるダイスを止めてしまう。',
  },
  troll: {
    kind: 'troll', name: '沼トロール', modelH: 2.4, hp: 50, speed: 1.2, dps: 11, radius: 0.85, gold: 4, xp: 4,
    fromWave: 4, weight: 3, themes: [9, 10], heavy: true, regen: 0.06, color: 0x6a994e,
    desc: '2秒間攻撃されないと傷がみるみる再生する。炎や毒で再生を止めろ。',
  },
  frog: {
    kind: 'frog', name: '毒ガエル', modelH: 0.9, hp: 12, speed: 2.3, dps: 5, radius: 0.5, gold: 1, xp: 1,
    fromWave: 2, weight: 6, themes: [9, 10], blink: 4, color: 0x9ef01a,
    desc: 'ときどき大きく跳ねて一気に距離を詰める。',
  },
  witch: {
    kind: 'witch', name: '沼の魔女', modelH: 2.0, hp: 15, speed: 1.8, dps: 6, radius: 0.5, gold: 2, xp: 2,
    fromWave: 4, weight: 3, themes: [9, 10], rangedStopZ: -25, missile: 'acid', color: 0x588157,
    desc: '遠くから酸の雫を投げつける。',
  },
  shadowknight: {
    kind: 'shadowknight', name: '影の騎士', modelH: 1.9, hp: 26, speed: 1.7, dps: 9, radius: 0.6, gold: 3, xp: 3,
    fromWave: 3, weight: 4, themes: [10], shield: 2, armor: 0.3, color: 0x3c096c,
    desc: '盾で2回まで攻撃を防ぎ、鎧でダメージを3割カット。雷・炎・毒が有効。',
  },
  voidbeast: {
    kind: 'voidbeast', name: '虚無の獣', modelH: 1.3, hp: 18, speed: 3.2, dps: 6, radius: 0.55, gold: 2, xp: 2,
    fromWave: 3, weight: 4, themes: [10], blink: 4, color: 0x7209b7,
    desc: '空間を跳んで瞬時に間合いを詰める。',
  },
  starseer: {
    kind: 'starseer', name: '星詠み', modelH: 1.6, hp: 16, speed: 2.0, dps: 7, radius: 0.5, gold: 2, xp: 2,
    fromWave: 4, weight: 3, themes: [10], flying: true, hoverY: 1.6, rangedStopZ: -27, missile: 'bolt', color: 0x4cc9f0,
    desc: '宙に浮かび、星の光を遠くから撃ち込む。',
  },
  boss_roc: {
    kind: 'boss_roc', name: 'ロック鳥', modelH: 2.4, hp: 320, speed: 1.2, dps: 18, radius: 1.8, gold: 60, xp: 30,
    fromWave: 999, weight: 0, flying: true, boss: true, color: 0xbc6c25,
    desc: '天空の巨鳥。ハーピーを呼び、HP60%で地上に降りる。',
    ai: { summon: ['harpy'], n: 3, every: 5, landAt: 0.6 },
  },
  boss_storm: {
    kind: 'boss_storm', name: '嵐の巨人', modelH: 5.0, hp: 340, speed: 0.85, dps: 24, radius: 1.6, gold: 150, xp: 60,
    fromWave: 999, weight: 0, heavy: true, boss: true, armor: 0.15, color: 0x5c677d,
    desc: '雷を投げつけハーピーを呼ぶ巨人。鎧でダメージを軽減し、HPが減ると激昂する。',
    ai: { summon: ['harpy'], n: 2, every: 3.4, shootEvery: 3.4, missile: 'bolt', enrageAt: 0.3 },
  },
  boss_kraken: {
    kind: 'boss_kraken', name: 'クラーケン', modelH: 3.4, hp: 340, speed: 0.95, dps: 20, radius: 1.7, gold: 60, xp: 30,
    fromWave: 999, weight: 0, heavy: true, boss: true, shield: 4, color: 0xb5179e,
    desc: '深海の大ダコ。触手で4回まで攻撃を防ぎ、カニ兵を呼ぶ。',
    ai: { summon: ['crab'], n: 3, every: 6 },
  },
  boss_leviathan: {
    kind: 'boss_leviathan', name: 'リヴァイアサン', modelH: 3.4, hp: 400, speed: 0.95, dps: 24, radius: 1.7, gold: 150, xp: 60,
    fromWave: 999, weight: 0, heavy: true, revive: true, boss: true, color: 0x1d4e89,
    desc: '海の竜王。水の弾とクラゲで攻め、一度だけ蘇る。',
    ai: { summon: ['jelly'], n: 2, every: 3.4, shootEvery: 3.4, missile: 'water' },
  },
  boss_golem: {
    kind: 'boss_golem', name: '機械ゴーレム', modelH: 5.0, hp: 250, speed: 0.85, dps: 22, radius: 1.7, gold: 60, xp: 30,
    fromWave: 999, weight: 0, heavy: true, boss: true, armor: 0.25, color: 0xb08968,
    desc: '装甲でダメージを軽減する歯車仕掛けの巨人。ボム兵を送り出す。',
    ai: { summon: ['bomber'], n: 2, every: 7 },
  },
  boss_mecha: {
    kind: 'boss_mecha', name: '機甲竜', modelH: 2.5, hp: 380, speed: 1.1, dps: 22, radius: 1.8, gold: 150, xp: 60,
    fromWave: 999, weight: 0, flying: true, boss: true, armor: 0.1, color: 0x6c757d,
    desc: '鋼鉄の竜。砲弾を撃ちゼンマイ兵を降下させる。HP60%で着地する。',
    ai: { summon: ['clockwork'], n: 2, every: 3.4, shootEvery: 3.4, missile: 'fireball', landAt: 0.6 },
  },
  boss_hydra: {
    kind: 'boss_hydra', name: 'ヒドラ', modelH: 3.6, hp: 240, speed: 0.95, dps: 20, radius: 1.7, gold: 60, xp: 30,
    fromWave: 999, weight: 0, heavy: true, revive: true, boss: true, regen: 0.012, color: 0x386641,
    desc: '再生する多頭の蛇。毒ガエルを呼び、一度だけ蘇る。',
    ai: { summon: ['frog'], n: 3, every: 6 },
  },
  boss_swamplord: {
    kind: 'boss_swamplord', name: '沼の主', modelH: 4.4, hp: 440, speed: 0.85, dps: 24, radius: 1.7, gold: 150, xp: 60,
    fromWave: 999, weight: 0, heavy: true, boss: true, regen: 0.01, color: 0x4f772d,
    desc: '酸を吐き毒ガエルを生み出す沼の巨人。再生し、HPが減ると激昂する。',
    ai: { summon: ['frog'], n: 3, every: 3.4, shootEvery: 3.4, missile: 'acid', enrageAt: 0.4 },
  },
  boss_eye: {
    kind: 'boss_eye', name: '虚無の眼', modelH: 2.4, hp: 360, speed: 1.0, dps: 20, radius: 1.7, gold: 60, xp: 30,
    fromWave: 999, weight: 0, flying: true, boss: true, color: 0x7209b7,
    desc: '宙に浮かぶ巨大な眼。呪いの弾と虚無の獣で攻め、HP50%で降りてくる。',
    ai: { summon: ['voidbeast'], n: 2, every: 3.4, shootEvery: 3.4, missile: 'skull', landAt: 0.5 },
  },
  boss_chaos: {
    kind: 'boss_chaos', name: '混沌竜', modelH: 2.5, hp: 440, speed: 1.1, dps: 26, radius: 1.8, gold: 150, xp: 60,
    fromWave: 999, weight: 0, flying: true, revive: true, boss: true, color: 0x3a0ca3,
    desc: '星を喰らう竜。雷を吐き影の騎士を呼ぶ。HP60%で着地し、一度だけ蘇る。',
    ai: { summon: ['shadowknight'], n: 2, every: 3.4, shootEvery: 3.4, missile: 'bolt', landAt: 0.6 },
  },
};

// stats, names and descriptions come from config/enemies.ts
for (const [kind, c] of Object.entries(ENEMY_STATS)) {
  const def = ENEMIES[kind as EnemyKind];
  if (!def) continue;
  const { ai, split, ...rest } = c;
  Object.assign(def, rest);
  if (ai && def.ai) {
    if (ai.summon !== undefined) def.ai.n = ai.summon;
    if (ai.every !== undefined) def.ai.every = ai.every;
    if (ai.shootEvery !== undefined) def.ai.shootEvery = ai.shootEvery;
    if (ai.landAt !== undefined) def.ai.landAt = ai.landAt;
    if (ai.enrageAt !== undefined) def.ai.enrageAt = ai.enrageAt;
  }
  if (split && def.splitInto) Object.assign(def.splitInto, split);
}

/** W10 / W20 bosses for each stage (W30 is always the demon lord); null = mixed stage (bosses picked at random) */
export const STAGE_BOSSES: ([EnemyKind, EnemyKind] | null)[] = [
  ['boss_ogre', 'boss_dragon'],
  ['boss_worm', 'boss_pharaoh'],
  ['boss_yetiking', 'boss_frostdragon'],
  ['boss_titan', 'boss_phoenix'],
  ['boss_reaper', 'boss_lich'],
  null, // 魔界: bosses of stages 0-4
  ['boss_roc', 'boss_storm'],
  ['boss_kraken', 'boss_leviathan'],
  ['boss_golem', 'boss_mecha'],
  ['boss_hydra', 'boss_swamplord'],
  null, // 混沌: bosses of stages 6-9
];

/** the boss pairs a mixed stage draws from */
export function mixedBossPool(theme: number): [EnemyKind, EnemyKind][] {
  const lo = theme >= 10 ? 6 : 0;
  return STAGE_BOSSES.slice(lo, theme).filter((p): p is [EnemyKind, EnemyKind] => !!p);
}
export const BOSS_WAVES = [10, 20, 30];

export const FINAL_WAVE = 30;

/** the last stage (危険度20: 11〜20 replay the stages of 1〜10, stronger) */
export const MAX_THREAT = 20;
/** per-threat row of config/enemies.ts (endless and anything past the table use the last row) */
const TR = (threat: number) => THREATS[Math.max(0, Math.min(THREATS.length - 1, Math.round(threat)))];

/** Enemy HP multiplier by wave (before threat level). */
export function hpScale(wave: number): number {
  const w = wave - 1;
  return Math.pow(WAVE.hpGrowth, w) * (1 + WAVE.hpLinear * w) * (1 + WAVE.lateHp * Math.max(0, wave - WAVE.lateFrom));
}

/**
 * Wave HP multiplier including the threat's per-wave growth.
 * Up to WAVE.softFrom it is the usual compound curve; after that the per-wave growth rate
 * fades as (softFrom / wave)^softDecay, so endless keeps getting harder without a sudden wall
 * (softDecay 1 → the curve turns into a power law: ×(wave/30)^k instead of ×1.27 every wave).
 */
export function waveHpMul(threat: number, wave: number): number {
  const raw = (w: number) => hpScale(w) * threatWaveHp(threat, w);
  const w0 = WAVE.softFrom;
  if (!(w0 > 1) || wave <= w0) return raw(wave);
  const base = raw(w0);
  const s0 = Math.log(base / raw(w0 - 1)); // growth per wave right at the soft-cap wave
  const a = WAVE.softDecay;
  const grown = Math.abs(a - 1) < 1e-6 ? s0 * w0 * Math.log(wave / w0) : (s0 * Math.pow(w0, a) * (Math.pow(wave, 1 - a) - Math.pow(w0, 1 - a))) / (1 - a);
  return base * Math.exp(grown);
}

export function dmgScale(wave: number): number {
  return 1 + WAVE.dmgPerWave * (wave - 1);
}

export function speedScale(wave: number): number {
  return 1 + Math.min(0.3, WAVE.speedPerWave * (wave - 1));
}

export function waveEnemyCount(wave: number): number {
  const raw = (w: number) => WAVE.countBase + WAVE.countPerWave * w + WAVE.countQuad * w * w;
  const w0 = WAVE.softFrom;
  // past the soft-cap wave the count keeps its last per-wave increase instead of accelerating
  if (w0 > 1 && wave > w0) return Math.floor(raw(w0) + (raw(w0) - raw(w0 - 1)) * (wave - w0));
  return Math.floor(raw(wave));
}

/** threat (difficulty after first clear) multipliers — see THREATS in config/enemies.ts */
export function threatHp(threat: number): number {
  return TR(threat).hp;
}
export function threatWaveHp(threat: number, wave: number): number {
  return Math.pow(1 + TR(threat).hpPerWave / 100, wave - 1);
}
export function threatWaveDmg(threat: number, wave: number): number {
  return 1 + (TR(threat).dmgPerWave / 100) * (wave - 1);
}
/** shield size as a fraction of max HP (0 = no shields on this threat) */
export function shieldFrac(threat: number): number {
  return TR(threat).shield / 100;
}
export function threatGold(threat: number): number {
  return TR(threat).gold;
}
/** extra HP of the stage played on this threat */
export function stageHpMul(threat: number): number {
  return TR(threat).stageHp;
}

/** coins per kill multiplier by wave */
export function goldScale(wave: number): number {
  return WAVE.goldBase * (1 + WAVE.goldPerWave * (wave - 1));
}

/** visual scale used by the renderer (also defines the hit volume) */
export function visualScale(def: EnemyDef, radius: number): number {
  return def.boss ? 1.5 : (radius / 0.5) * 1.25;
}
