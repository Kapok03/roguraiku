export type SkillId =
  | 'lightning'
  | 'explosion'
  | 'frost'
  | 'fire'
  | 'poison'
  | 'split'
  | 'combo'
  | 'gravity'
  | 'bounce'
  | 'turret'
  | 'thorns'
  | 'curse'
  | 'typhoon'
  | 'chain'
  | 'soldier'
  | 'meteor'
  | 'midas'
  | 'sanctuary'
  | 'shackle'
  | 'shadow'
  | 'mirror';

export type EvoId =
  | 'evo_thunder' | 'evo_meteor' | 'evo_zero' | 'evo_mitosis' | 'evo_jackpot' | 'evo_blackhole'
  | 'evo_fortress' | 'evo_inferno' | 'evo_plague' | 'evo_pinball' | 'evo_megalaser'
  | 'evo_doom' | 'evo_storm' | 'evo_chainblast' | 'evo_army' | 'evo_cataclysm' | 'evo_trinity'
  | 'evo_goldrush' | 'evo_cathedral' | 'evo_hellchain' | 'evo_phantom' | 'evo_mirrorcastle';

/** All numbers the simulation needs during a run. Built from meta + dice type + cards. */
export interface RunStats {
  atk: number;
  reloadTime: number;
  maxStock: number;
  dicePerThrow: number;
  size: number;
  pierce: number;
  rollDist: number;
  wallMaxHp: number;
  regen: number;
  armor: number;
  minFace: number;
  /** extra multiplier applied when face is 6 (1 = none) */
  sixMul: number;
  /** multiplier applied when face is 1 (1 = none) */
  oneMul: number;
  xpMul: number;
  goldMul: number;
  luck: number;
  choices: number;
  skillSlots: number;
  rerolls: number;
  banishes: number;
  moatSlow: number;
  autoThrow: boolean;
  /** custom faces table (chaos dice) */
  faces: number[] | null;
  skills: Partial<Record<SkillId, number>>;
  evos: Partial<Record<EvoId, boolean>>;
  /** Bonus to all damage vs bosses */
  bossDmg: number;
  /** % of damage dealt that heals wall */
  vampire: number;
  /** multiplier for rolling hits */
  rollMul: number;
  /** damage multiplier against enemy shields (危険度3+) */
  shieldDmg: number;
  /** damage multiplier against enemies far from home / close to home */
  farDmg: number;
  nearDmg: number;
  /** damage multiplier for skill effects (lightning, explosions, fire, poison, …) */
  skillDmg: number;
  /** 会心: chance for a die hit to deal critMul× damage */
  critChance: number;
  critMul: number;
  /** 逆境: damage multiplier while life is low */
  adversityMul: number;
  /** 対空: damage multiplier against flying enemies */
  antiAirMul: number;
  /** 鎧通し: share of enemy armor ignored (0..1) */
  armorPierce: number;
  /** ハイエナ: elite appearance multiplier and extra chest choices */
  eliteChanceMul: number;
  chestExtra: number;
  /** 宝箱の目利き level (title upgrade) */
  chestEye: number;
  /** extra max level for イカサマ (一発勝負のダイス) */
  loadedExtraLv: number;
  /** how much more often イカサマ shows up in level-up / chest offers (一発勝負のダイス) */
  loadedOfferMul: number;
  /** 一発勝負のダイス: a die showing 50 gets 分裂・誘爆・呪い at this level (0 = off) */
  jackpotBonusLv: number;
  /** 落とし穴のダイス: pits open on the board */
  pitTrap: boolean;
  /** 無敵の構え: times per run that taking damage grants guardTime seconds of invincibility */
  guards: number;
  guardTime: number;
  /** max healing per second from vampirism (fraction of max life) */
  vampCap: number;
  /** giant dice: exactly one die per throw, multi-throw never offered */
  singleDie: boolean;
  /** pick any skill when the run starts (meta, unlocked after 危険度10) */
  startPick: boolean;
  /** times life refills instead of the run ending (不屈の魂) */
  revives: number;
  /** 刻印 points of this run (刻印の力) */
  heat: number;
}

export function baseStats(): RunStats {
  return {
    atk: 3,
    reloadTime: 0.85,
    maxStock: 3,
    dicePerThrow: 1,
    size: 1,
    pierce: 2,
    rollDist: 4,
    wallMaxHp: 100,
    regen: 0,
    armor: 0,
    minFace: 1,
    sixMul: 1,
    oneMul: 1,
    xpMul: 1,
    goldMul: 1,
    luck: 0,
    choices: 3,
    skillSlots: 4,
    rerolls: 0,
    banishes: 0,
    moatSlow: 0,
    autoThrow: false,
    faces: null,
    skills: {},
    evos: {},
    bossDmg: 1,
    vampire: 0,
    rollMul: 1,
    shieldDmg: 1,
    farDmg: 1,
    nearDmg: 1,
    skillDmg: 1,
    critChance: 0,
    critMul: 2,
    adversityMul: 1,
    antiAirMul: 1,
    armorPierce: 0,
    eliteChanceMul: 1,
    chestExtra: 0,
    chestEye: 0,
    loadedExtraLv: 0,
    loadedOfferMul: 1,
    jackpotBonusLv: 0,
    pitTrap: false,
    guards: 0,
    guardTime: 0,
    vampCap: 0,
    singleDie: false,
    startPick: false,
    revives: 0,
    heat: 0,
  };
}
