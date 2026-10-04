export type GameState = 'MENU' | 'PLAYING' | 'LEVEL_UP_PAUSE' | 'UPGRADE_SHOP' | 'GAME_OVER';

export type CardRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface RoguelikeCard {
  id: string;
  name: string;
  jpName: string;
  description: string;
  rarity: CardRarity;
  icon: string;
  requiresUnlock?: string; // id in meta upgrades that unlocks this card
  maxStack?: number;
  apply: (runStats: InGameRunStats) => void;
}

export interface InGameRunStats {
  extraDiceCount: number; // Multi-dice: launches +N dice
  baseDamageMultiplier: number;
  diceSizeMultiplier: number;
  piercingCount: number; // How many enemies each die can hit
  bounceCount: number; // Bounces to another enemy
  throwCooldownReduction: number; // % reload speed
  hasChainLightning: boolean;
  chainLightningLevel: number;
  hasExplosion: boolean;
  explosionLevel: number;
  hasFrost: boolean;
  frostLevel: number;
  hasPoison: boolean;
  poisonLevel: number;
  luckyRollMin: number; // 1 up to 4
  critMultiplier: number; // Default 3.0x on 6
  autoTurretInterval: number; // in seconds, 0 = disabled
  autoTurretTimer: number;
}

export interface MetaUpgrade {
  id: string;
  name: string;
  jpName: string;
  description: string;
  category: 'base' | 'unlock';
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  icon: string;
  effectLabel: (level: number) => string;
}

export interface PlayerSaveData {
  coins: number;
  highScoreWave: number;
  totalKills: number;
  upgrades: Record<string, number>; // upgradeId -> level
}

export interface EnemyArchetype {
  type: 'crawler' | 'sprinter' | 'tank' | 'swarmer' | 'boss';
  name: string;
  color: number;
  size: [number, number, number];
  baseHp: number;
  baseSpeed: number;
  coinDrop: number;
  expDrop: number;
  damageToBase: number;
}
