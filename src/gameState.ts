import { InGameRunStats, MetaUpgrade, PlayerSaveData, RoguelikeCard } from './types';

const STORAGE_KEY = 'dice_defense_save_v1';

export const META_UPGRADES: MetaUpgrade[] = [
  // --- Base Stats ---
  {
    id: 'base_hp',
    name: 'Fortress Durability',
    jpName: '拠点最大HP強化',
    description: '拠点の初期最大耐久値を増加させます',
    category: 'base',
    maxLevel: 20,
    baseCost: 50,
    costMultiplier: 1.45,
    icon: 'Shield',
    effectLabel: (lvl) => `HP +${lvl * 35}`,
  },
  {
    id: 'base_atk',
    name: 'Impact Power',
    jpName: 'ダイス基礎威力',
    description: 'すべてのダイス攻撃の基本ダメージを底上げします',
    category: 'base',
    maxLevel: 25,
    baseCost: 75,
    costMultiplier: 1.45,
    icon: 'Swords',
    effectLabel: (lvl) => `攻撃力 +${Math.round(lvl * 18)}%`,
  },
  {
    id: 'coin_multi',
    name: 'Gold Prospecting',
    jpName: 'コイン獲得倍率',
    description: '敵撃破時にドロップするコイン量を増やします',
    category: 'base',
    maxLevel: 15,
    baseCost: 100,
    costMultiplier: 1.5,
    icon: 'Coins',
    effectLabel: (lvl) => `コイン獲得 +${Math.round(lvl * 25)}%`,
  },
  {
    id: 'auto_turret',
    name: 'Auto-Throw Turret',
    jpName: '自動投擲タレット',
    description: '一定周期ごとに自動で最も近い敵へダイスを連射します',
    category: 'base',
    maxLevel: 5,
    baseCost: 250,
    costMultiplier: 2.0,
    icon: 'Crosshair',
    effectLabel: (lvl) => (lvl === 0 ? '未解放' : `${(5.5 - lvl * 0.7).toFixed(1)}秒毎に自動投擲`),
  },
  {
    id: 'crit_boost',
    name: 'Critical Overdrive',
    jpName: 'クリティカル倍率',
    description: '出目「6」が出た時のクリティカルダメージ倍率を強化',
    category: 'base',
    maxLevel: 10,
    baseCost: 120,
    costMultiplier: 1.55,
    icon: 'Zap',
    effectLabel: (lvl) => `出目6倍率 ${(3.0 + lvl * 0.5).toFixed(1)}倍`,
  },

  // --- Pool Unlocks (Expanding Roguelike Card Pool!) ---
  {
    id: 'unlock_chain',
    name: 'Unlock: Chain Lightning',
    jpName: '【解放】チェイン雷撃',
    description: 'インゲームで「チェインライトニング」強化カードが出現可能になります',
    category: 'unlock',
    maxLevel: 1,
    baseCost: 180,
    costMultiplier: 1.0,
    icon: 'Sparkles',
    effectLabel: (lvl) => (lvl > 0 ? 'プール解放済み' : 'カード解放'),
  },
  {
    id: 'unlock_explosion',
    name: 'Unlock: Explosive Die',
    jpName: '【解放】爆弾ダイス',
    description: 'インゲームで「爆発ダイス」強化カードが出現可能になります',
    category: 'unlock',
    maxLevel: 1,
    baseCost: 260,
    costMultiplier: 1.0,
    icon: 'Bomb',
    effectLabel: (lvl) => (lvl > 0 ? 'プール解放済み' : 'カード解放'),
  },
  {
    id: 'unlock_frost',
    name: 'Unlock: Frost Blizzard',
    jpName: '【解放】凍結ダイス',
    description: 'インゲームで敵を減速・凍結させる「フロストダイス」カードが出現可能になります',
    category: 'unlock',
    maxLevel: 1,
    baseCost: 320,
    costMultiplier: 1.0,
    icon: 'Snowflake',
    effectLabel: (lvl) => (lvl > 0 ? 'プール解放済み' : 'カード解放'),
  },
  {
    id: 'unlock_poison',
    name: 'Unlock: Poison Mist',
    jpName: '【解放】毒煙ダイス',
    description: 'インゲームで継続ダメージを与える「毒煙ダイス」カードが出現可能になります',
    category: 'unlock',
    maxLevel: 1,
    baseCost: 380,
    costMultiplier: 1.0,
    icon: 'Skull',
    effectLabel: (lvl) => (lvl > 0 ? 'プール解放済み' : 'カード解放'),
  },
  {
    id: 'unlock_bounce',
    name: 'Unlock: Rebound Bounce',
    jpName: '【解放】跳弾ダイス',
    description: 'インゲームで敵に当たると次の敵へ跳躍する「跳弾」カードが出現可能になります',
    category: 'unlock',
    maxLevel: 1,
    baseCost: 450,
    costMultiplier: 1.0,
    icon: 'Activity',
    effectLabel: (lvl) => (lvl > 0 ? 'プール解放済み' : 'カード解放'),
  },
  {
    id: 'feature_reroll',
    name: 'Level-Up Rerolls',
    jpName: '【機能】選択肢リロール権',
    description: 'レベルアップ時の3択カードを別の候補に引き直す権利を獲得します',
    category: 'unlock',
    maxLevel: 3,
    baseCost: 300,
    costMultiplier: 2.2,
    icon: 'RefreshCw',
    effectLabel: (lvl) => (lvl === 0 ? '未解放' : `毎周回 ${lvl}回リロール可`),
  },
  {
    id: 'feature_fourth_slot',
    name: '4th Card Slot',
    jpName: '【機能】4枠目カード追加',
    description: 'レベルアップ時の強化カード選択肢が3枠から4枠に拡張されます',
    category: 'unlock',
    maxLevel: 1,
    baseCost: 750,
    costMultiplier: 1.0,
    icon: 'Layers',
    effectLabel: (lvl) => (lvl > 0 ? '4枠表示中' : '選択肢拡張'),
  },
];

export const ALL_ROGUELIKE_CARDS: RoguelikeCard[] = [
  {
    id: 'multi_dice',
    name: 'Multi-Dice',
    jpName: 'マルチダイス',
    description: '1回の投擲で発射するダイス数が+1個増加します（拡散投擲）',
    rarity: 'epic',
    icon: 'Dices',
    maxStack: 4,
    apply: (s) => {
      s.extraDiceCount += 1;
    },
  },
  {
    id: 'giant_dice',
    name: 'Giant Boulder',
    jpName: '巨大ダイス',
    description: 'ダイスが1.4倍に巨大化し、敵を貫通して複数体に大ダメージ！',
    rarity: 'rare',
    icon: 'Maximize2',
    maxStack: 3,
    apply: (s) => {
      s.diceSizeMultiplier *= 1.35;
      s.piercingCount += 2;
      s.baseDamageMultiplier += 0.25;
    },
  },
  {
    id: 'rapid_throw',
    name: 'Quick Reflexes',
    jpName: 'クイックリロード',
    description: '投擲の再装填クールタイムが25%短縮され、連射速度が向上します',
    rarity: 'common',
    icon: 'ZapFast',
    maxStack: 5,
    apply: (s) => {
      s.throwCooldownReduction = Math.min(0.7, s.throwCooldownReduction + 0.2);
    },
  },
  {
    id: 'heavy_pip',
    name: 'Dice Weight',
    jpName: 'ダイス重量化',
    description: 'ダイスの衝撃力が増加し、ダメージが+30%上昇します',
    rarity: 'common',
    icon: 'ChevronsUp',
    apply: (s) => {
      s.baseDamageMultiplier += 0.3;
    },
  },
  {
    id: 'lucky_roll',
    name: 'Loaded Dice',
    jpName: 'イカサマの出目',
    description: '最低出目が切り上げられ（下限+1）、高出目・クリティカルが出現しやすくなります',
    rarity: 'rare',
    icon: 'Award',
    maxStack: 3,
    apply: (s) => {
      s.luckyRollMin = Math.min(4, s.luckyRollMin + 1);
    },
  },
  // --- Cards that require Meta Unlocks ---
  {
    id: 'chain_lightning',
    name: 'Chain Lightning',
    jpName: '連鎖電撃ダイス',
    description: 'ダイスが命中した敵から、周囲の敵最大4体へ強力な電撃が連鎖します',
    rarity: 'rare',
    icon: 'Sparkles',
    requiresUnlock: 'unlock_chain',
    apply: (s) => {
      s.hasChainLightning = true;
      s.chainLightningLevel += 1;
    },
  },
  {
    id: 'explosive_dice',
    name: 'Blast Detonation',
    jpName: '爆弾ダイス',
    description: 'ダイス着弾時に大爆発が発生し、周囲の敵をまとめて粉砕します',
    rarity: 'epic',
    icon: 'Bomb',
    requiresUnlock: 'unlock_explosion',
    apply: (s) => {
      s.hasExplosion = true;
      s.explosionLevel += 1;
    },
  },
  {
    id: 'frost_blizzard',
    name: 'Frostbite',
    jpName: 'フロスト凍結',
    description: '着弾地点に吹雪を発生させ、敵の移動速度を60%低下させ継続ダメージを与えます',
    rarity: 'rare',
    icon: 'Snowflake',
    requiresUnlock: 'unlock_frost',
    apply: (s) => {
      s.hasFrost = true;
      s.frostLevel += 1;
    },
  },
  {
    id: 'poison_cloud',
    name: 'Toxic Cloud',
    jpName: '毒煙散布',
    description: 'ダイス転がり経路に毒の霧を残し、通過する敵に毎秒スリップダメージを与えます',
    rarity: 'rare',
    icon: 'Skull',
    requiresUnlock: 'unlock_poison',
    apply: (s) => {
      s.hasPoison = true;
      s.poisonLevel += 1;
    },
  },
  {
    id: 'bouncy_ricochet',
    name: 'Ricochet Rebound',
    jpName: '跳弾バウンド',
    description: 'ダイスが敵に当たった後、別の敵に向かって勢いよく跳ね返ります（+1バウンド）',
    rarity: 'epic',
    icon: 'Activity',
    requiresUnlock: 'unlock_bounce',
    apply: (s) => {
      s.bounceCount += 1;
      s.baseDamageMultiplier += 0.15;
    },
  },
];

export function getUpgradeCost(upgrade: MetaUpgrade, currentLevel: number): number {
  return Math.round(upgrade.baseCost * Math.pow(upgrade.costMultiplier, currentLevel));
}

export function loadSaveData(): PlayerSaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      return {
        coins: typeof data.coins === 'number' ? data.coins : 0,
        highScoreWave: typeof data.highScoreWave === 'number' ? data.highScoreWave : 1,
        totalKills: typeof data.totalKills === 'number' ? data.totalKills : 0,
        upgrades: data.upgrades || {},
      };
    }
  } catch {}
  return {
    coins: 50, // Starting gift!
    highScoreWave: 1,
    totalKills: 0,
    upgrades: {},
  };
}

export function saveSaveData(data: PlayerSaveData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

export function createInitialRunStats(saveData: PlayerSaveData): InGameRunStats {
  const turretLvl = saveData.upgrades['auto_turret'] || 0;
  const critLvl = saveData.upgrades['crit_boost'] || 0;
  const atkLvl = saveData.upgrades['base_atk'] || 0;

  return {
    extraDiceCount: 0,
    baseDamageMultiplier: 1.0 + atkLvl * 0.18,
    diceSizeMultiplier: 1.0,
    piercingCount: 1,
    bounceCount: 0,
    throwCooldownReduction: 0,
    hasChainLightning: false,
    chainLightningLevel: 0,
    hasExplosion: false,
    explosionLevel: 0,
    hasFrost: false,
    frostLevel: 0,
    hasPoison: false,
    poisonLevel: 0,
    luckyRollMin: 1,
    critMultiplier: 3.0 + critLvl * 0.5,
    autoTurretInterval: turretLvl > 0 ? 5.5 - turretLvl * 0.7 : 0,
    autoTurretTimer: 0,
  };
}

export function getAvailableCards(saveData: PlayerSaveData): RoguelikeCard[] {
  return ALL_ROGUELIKE_CARDS.filter((card) => {
    if (!card.requiresUnlock) return true;
    return (saveData.upgrades[card.requiresUnlock] || 0) > 0;
  });
}
