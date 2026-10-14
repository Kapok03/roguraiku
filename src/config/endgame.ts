/**
 * ═════════════════════════════════════════════════════════════════
 *  やり込み要素の設定ファイル（刻印・日替わりの試練）
 * ═════════════════════════════════════════════════════════════════
 *
 * ■ 刻印（HEAT_MODS）… 自分で難しくするルール。付けた刻印の合計ポイントが多いほど報酬が増える。
 *   name : 名前 / desc : 説明（{v} = そのランクの値）
 *   maxRank : 何段階まで付けられるか / pt : 1段階あたりのポイント
 *   per : 1段階あたりの効果の大きさ（刻印ごとに意味が違う。下のコメント参照）
 *
 * ■ HEAT … 刻印の解放条件と報酬
 *   unlockClear : この危険度をクリアすると刻印が使える
 *   coinPerPt   : 1ポイントごとの獲得コイン +%（刻印10なら +100% = 2倍）
 *
 * ■ 刻印ゲージ（GAUGE / GAUGE_UNLOCKS）
 *   ゲージ = 各危険度で「刻印をつけてクリアした最高ポイント」の合計（1つの危険度につき最大は刻印の合計最大ポイントまで）
 *          + 日替わりの試練をクリアした回数 × perDaily
 *   同じ危険度を何度クリアしても、その危険度の最高ポイントしか数えない（低い危険度での荒稼ぎ防止）。
 *   GAUGE_UNLOCKS の at にゲージが届くと、その id のダイス・スキル・強化カード・永久強化が解放されて手に入る（研究は不要）。
 *     kind: 'card' = スキル・進化・強化カード（config/cards.ts）／ 'dice' = ダイス（config/balance.ts の DICE）
 *           'upgrade' = 永久強化（買えるようになる。config/balance.ts の UPGRADES）
 *
 * ■ DAILY … 日替わりの試練（毎日、ステージ・危険度・ダイス・刻印が自動で決まる特別ルール。同じ日は全員同じ内容）
 *   unlockClear : この危険度をクリアすると遊べる
 *   mods        : 付く刻印（デバフ）の数（ランダム、各1段階）
 *   modPool     : 付く刻印の候補（空 [] なら全部）
 *   buffs       : 付く恩恵（バフ）の数（ランダム。DAILY_BUFFS から選ばれる）
 *   buffPool    : 付く恩恵の候補（空 [] なら special 以外の全部）
 *   themes      : 出てくるステージ（盤面の見た目と敵）の番号 0〜10（0 草原・1 砂漠 … 10 混沌）。毎日この中からランダム
 *   threatBelow : 危険度 = クリア済みの最高危険度 から 0〜threatBelow だけ下（ランダム。開発者モードは危険度20が最高扱い）
 *   dice        : 出てくるダイス（空 [] なら全部。持っていないダイスも使える）
 *   noRepeatDice: true なら前の日と同じダイスにならない（候補を1周するまで同じダイスが出ない順番で回る）
 *   xpBonus     : 日替わりの試練ではいつも獲得経験値 +xpBonus%（恩恵とは別。日替わりの画面の説明文に表示）
 *   rewardMul   : その日初めてクリアした時の報酬 = 危険度クリア報酬 × rewardMul
 *   streakBonus : 連続日数1日ごとの報酬 +%（最大 streakMax 日分）
 *   fixed       : 特定の日だけ内容を決める（書いた項目だけ上書き）
 *     キーは 'YYYY-MM-DD'（その年のその日だけ）か 'MM-DD'（毎年その日）。両方あれば 'YYYY-MM-DD' が優先
 *     name   : 試練の名前（例：'聖夜の試練'）
 *     theme  : ステージ番号 0〜10
 *     season : シーズンの盤で遊ぶ（'halloween' / 'christmas' / 'newyear' / 'sakura' / 'summer'。config/seasons.ts）
 *              盤面の色・敵の飾り・小物がそのシーズン仕様になる（設定のシーズンがOFFでもその日は特別仕様）
 *     threat : 危険度（書かなければいつも通りプレイヤーの進み具合で決まる）
 *     dice   : ダイス
 *     heat   : 刻印（デバフ）{ 刻印の名前: ランク }
 *     buffs  : 恩恵（バフ）[ 'might', ... ]
 *     title  : この試練をクリアするともらえる称号（実績の画面の「称号」で付けられる。同じ称号は1度だけ）
 *     例) '12-25': { name: '聖夜の試練', season: 'christmas', theme: 2, dice: 'd_gold', heat: { hp: 2, elite: 1 }, buffs: ['fortune'] }
 *
 * ■ DAILY_BUFFS … 日替わりの試練に付く恩恵（バフ）
 *   name / desc / icon : 名前・説明（{v} に v が入る）・アイコン
 *   stat : 変える能力（攻撃力 atk / 装填時間 reloadTime / 最大ライフ wallMaxHp / 経験値 xpMul / コイン goldMul /
 *          スキルダメージ skillDmg / ボスへのダメージ bossDmg / ダイスの大きさ size / スキル枠 skillSlots /
 *          カードの選択肢 choices / リロール rerolls / 会心率 critChance / 1投のダイス数 dicePerThrow）
 *   op   : 'mul' = ×(1 + v/100)、'div' = ÷(1 + v/100)（装填時間を短くする時など）、'add' = +v、'pct' = +v/100（会心率など 1 = 100% の能力）
 *   v    : 数値
 *   special : true なら普段の日替わりには出ない（記念日の試練で fixed の buffs に書いた時だけ付く）
 */

import type { SeasonId } from './seasons';

export type HeatId = 'hp' | 'dmg' | 'speed' | 'elite' | 'boss' | 'slot' | 'heal' | 'reload' | 'choice' | 'life';

export interface HeatModCfg {
  name: string;
  desc: string;
  icon: string;
  maxRank: number;
  pt: number;
  per: number;
}

export const HEAT_MODS: Record<HeatId, HeatModCfg> = {
  hp: { name: '鋼の群れ', desc: '敵のHP +{v}%', icon: 'shield', maxRank: 4, pt: 1, per: 25 }, // per: HP +%
  dmg: { name: '猛攻', desc: '敵の攻撃力 +{v}%', icon: 'sword', maxRank: 3, pt: 1, per: 30 }, // per: 攻撃力 +%
  speed: { name: '疾風', desc: '敵の移動速度 +{v}%', icon: 'tornado', maxRank: 3, pt: 1, per: 10 }, // per: 速度 +%
  elite: { name: '精鋭の行進', desc: '精鋭の出現率 +{v}%', icon: 'crown', maxRank: 3, pt: 1, per: 60 }, // per: 出現率 +%
  boss: { name: '覇王の威圧', desc: 'ボスのHP +{v}%', icon: 'skullx', maxRank: 3, pt: 1, per: 40 }, // per: ボスHP +%
  reload: { name: '重い手', desc: '装填速度 -{v}%', icon: 'timer', maxRank: 2, pt: 1, per: 12 }, // per: 装填速度 -%
  life: { name: '薄氷', desc: '最大ライフ -{v}%', icon: 'heart', maxRank: 2, pt: 1, per: 20 }, // per: 最大ライフ -%
  slot: { name: '狭き道', desc: 'スキル枠 -{v}', icon: 'lock', maxRank: 1, pt: 2, per: 1 }, // per: スキル枠 -
  heal: { name: '枯れた泉', desc: '回復できない（毎秒回復・吸血・回復薬が無効）', icon: 'drop', maxRank: 1, pt: 2, per: 1 },
  choice: { name: '一本道', desc: 'カードの選択肢 -1、リロールと除外が使えない', icon: 'ban', maxRank: 1, pt: 2, per: 1 },
};

export const HEAT = {
  unlockClear: 5,
  coinPerPt: 10,
};

export const GAUGE = {
  perDaily: 1, // 日替わりの試練を1回クリアするごとにゲージ +
};

export type GaugeKind = 'card' | 'dice' | 'upgrade';
export const GAUGE_UNLOCKS: { at: number; id: string; kind: GaugeKind }[] = [
  { at: 3, id: 'shackle', kind: 'card' }, // 鎖の呪縛
  { at: 6, id: 'brand', kind: 'card' }, // 刻印の力
  { at: 10, id: 'd_gambler', kind: 'dice' }, // 賭博師のダイス
  { at: 14, id: 'evo_hellchain', kind: 'card' }, // 冥府の鎖（鎖の呪縛の進化）
  { at: 18, id: 'm_heatgold', kind: 'upgrade' }, // 刻印の報酬（永久強化）
  { at: 22, id: 'shadow', kind: 'card' }, // 影分身
  { at: 27, id: 'dexterity', kind: 'card' }, // 熟練の手
  { at: 33, id: 'evo_goldrush', kind: 'card' }, // ミダス王の宝庫（黄金の手の進化）
  { at: 40, id: 'd_shadow', kind: 'dice' }, // 影のダイス
  { at: 48, id: 'mirror', kind: 'card' }, // 反射の鏡
  { at: 56, id: 'evo_phantom', kind: 'card' }, // 千の影（影分身の進化）
  { at: 65, id: 'fortune', kind: 'card' }, // 金運
  { at: 75, id: 'evo_cathedral', kind: 'card' }, // 大聖堂の鐘（聖域の鐘の進化）
  { at: 86, id: 'd_chain', kind: 'dice' }, // 鎖のダイス
  { at: 100, id: 'evo_mirrorcastle', kind: 'card' }, // 鏡の城（反射の鏡の進化）
  { at: 120, id: 'd_star', kind: 'dice' }, // 星詠みのダイス
];

export type BuffStat = 'atk' | 'reloadTime' | 'wallMaxHp' | 'xpMul' | 'goldMul' | 'skillDmg' | 'bossDmg' | 'size' | 'skillSlots' | 'choices' | 'rerolls' | 'critChance' | 'dicePerThrow';
export interface DailyBuffCfg {
  name: string;
  desc: string;
  icon: string;
  stat: BuffStat;
  op: 'mul' | 'div' | 'add' | 'pct';
  v: number;
  special?: boolean;
}

export const DAILY_BUFFS: Record<string, DailyBuffCfg> = {
  might: { name: '剛力', desc: '攻撃力 +{v}%', icon: 'fistplus', stat: 'atk', op: 'mul', v: 30 },
  haste: { name: '早業', desc: '装填速度 +{v}%', icon: 'timer', stat: 'reloadTime', op: 'div', v: 25 },
  bulwark: { name: '城壁', desc: '最大ライフ +{v}%', icon: 'heartplus', stat: 'wallMaxHp', op: 'mul', v: 50 },
  wisdom: { name: '叡智', desc: '獲得経験値 +{v}%', icon: 'book', stat: 'xpMul', op: 'mul', v: 35 },
  fortune: { name: '福運', desc: 'ゲーム中のコイン +{v}%', icon: 'coin', stat: 'goldMul', op: 'mul', v: 50 },
  arcane: { name: '秘術', desc: 'スキルのダメージ +{v}%', icon: 'star', stat: 'skillDmg', op: 'mul', v: 30 },
  slayer: { name: '王殺し', desc: 'ボスへのダメージ +{v}%', icon: 'skullx', stat: 'bossDmg', op: 'mul', v: 40 },
  giant: { name: '巨大化', desc: 'ダイスの大きさ +{v}%', icon: 'expand', stat: 'size', op: 'mul', v: 20 },
  wide: { name: '広き道', desc: 'スキル枠 +{v}', icon: 'plus', stat: 'skillSlots', op: 'add', v: 1 },
  insight: { name: '洞察', desc: 'カードの選択肢 +{v}', icon: 'cards', stat: 'choices', op: 'add', v: 1 },
  fate: { name: '運命の糸', desc: 'リロール +{v}回', icon: 'reroll', stat: 'rerolls', op: 'add', v: 3 },
  keen: { name: '鷹の目', desc: '会心率 +{v}%', icon: 'crit', stat: 'critChance', op: 'pct', v: 15 },
  // ── 記念日だけの恩恵（special）──
  boundless: { name: '底なしの鞄', desc: 'スキル枠が無制限（スキルをいくらでも持てる）', icon: 'bag', stat: 'skillSlots', op: 'add', v: 99, special: true },
  genius: { name: '大天才', desc: '獲得経験値 +{v}%', icon: 'book', stat: 'xpMul', op: 'mul', v: 200, special: true },
  sweet: { name: 'お返しの気持ち', desc: 'ゲーム中のコイン +{v}%', icon: 'coin', stat: 'goldMul', op: 'mul', v: 100, special: true },
};

export interface DailyFixed {
  /** 試練の名前（日替わりの画面に出る） */
  name?: string;
  theme?: number;
  /** シーズンの盤で遊ぶ */
  season?: SeasonId;
  threat?: number;
  dice?: string;
  heat?: Partial<Record<HeatId, number>>;
  buffs?: string[];
  /** クリアでもらえる称号 */
  title?: string;
}

export const DAILY: {
  unlockClear: number; mods: number; modPool: HeatId[]; buffs: number; buffPool: string[]; themes: number[]; threatBelow: number; dice: string[]; noRepeatDice: boolean;
  xpBonus: number; rewardMul: number; streakBonus: number; streakMax: number; fixed: Record<string, DailyFixed>;
} = {
  unlockClear: 0,
  mods: 2,
  modPool: [],
  buffs: 1,
  buffPool: [],
  themes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  threatBelow: 2,
  dice: [],
  noRepeatDice: true,
  fixed: {
    // ── シーズンの特別な試練（毎年） ──
    '01-01': { name: '初日の出の試練', season: 'newyear', theme: 6, dice: 'd_gold', heat: { boss: 2, hp: 1 }, buffs: ['fortune', 'wisdom'], title: '初日の出の覇者' }, // 元日：天空の盤・黄金のダイス・ボスが硬いぶんコインと経験値たっぷり
    '01-02': { name: '書き初めの試練', season: 'newyear', theme: 0, heat: { choice: 1 }, buffs: ['might'], title: '書き初めの達人' },
    '04-01': { name: 'エイプリルフールの試練', heat: { hp: 2 }, buffs: ['boundless', 'genius'], title: '大うそつき' }, // エイプリルフール：スキルをいくらでも持てて、経験値が3倍。そのかわり敵が硬い
    '03-14': { name: 'ホワイトデーの試練', theme: 6, dice: 'd_mirror', heat: { dmg: 1, speed: 1 }, buffs: ['sweet', 'bulwark'], title: 'お返しの達人' }, // ホワイトデー：真っ白な天空の盤・鏡のダイスで「お返し」、コイン2倍
    '02-14': { name: '甘い罠の試練', theme: 9, heat: { speed: 2, heal: 1 }, buffs: ['bulwark'], title: '甘い罠の生還者' }, // バレンタイン：毒沼・回復なし
    '04-05': { name: '花吹雪の試練', season: 'sakura', theme: 0, heat: { speed: 1, elite: 2 }, buffs: ['giant'], title: '花吹雪の剣士' }, // お花見：精鋭が舞う草原
    '08-15': { name: '大花火の試練', season: 'summer', theme: 3, heat: { dmg: 1, reload: 1 }, buffs: ['arcane', 'wide'], title: '大花火の主' }, // 夏祭り：火山の盤・スキルが主役
    '10-31': { name: '百鬼夜行の試練', season: 'halloween', theme: 4, dice: 'd_chaos', heat: { elite: 3, hp: 1 }, buffs: ['slayer'], title: '百鬼夜行を払う者' }, // ハロウィン：墓地の盤・精鋭の大行進
    '12-24': { name: '聖夜前夜の試練', season: 'christmas', theme: 2, heat: { speed: 1, life: 1 }, buffs: ['insight'], title: '聖夜の前触れ' }, // クリスマスイブ：氷雪の盤
    '12-25': { name: '聖夜の試練', season: 'christmas', theme: 2, dice: 'd_gold', heat: { hp: 2, elite: 1 }, buffs: ['fortune', 'fate'], title: '聖夜の守り手' }, // クリスマス：氷雪の盤・黄金のダイス・精鋭たっぷり
    '12-31': { name: '大晦日の試練', season: 'newyear', theme: 10, heat: { hp: 1, dmg: 1, boss: 1 }, buffs: ['might', 'haste'], title: '大晦日の勝者' }, // 大晦日：混沌の盤で1年の締めくくり
    // '2026-12-25': { theme: 0 }, // 年まで書くとその年だけ
  },
  xpBonus: 50,
  rewardMul: 1.5,
  streakBonus: 10,
  streakMax: 7,
};
