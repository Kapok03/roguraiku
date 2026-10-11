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
 *   mods        : 付く刻印の数（ランダム、各1段階）
 *   modPool     : 付く刻印の候補（空 [] なら全部）
 *   themes      : 出てくるステージ（盤面の見た目と敵）の番号 0〜10（0 草原・1 砂漠 … 10 混沌）。毎日この中からランダム
 *   threatBelow : 危険度 = クリア済みの最高危険度 から 0〜threatBelow だけ下（ランダム。開発者モードは危険度20が最高扱い）
 *   dice        : 出てくるダイス（空 [] なら全部。持っていないダイスも使える）
 *   noRepeatDice: true なら前の日と同じダイスにならない（候補を1周するまで同じダイスが出ない順番で回る）
 *   rewardMul   : その日初めてクリアした時の報酬 = 危険度クリア報酬 × rewardMul
 *   streakBonus : 連続日数1日ごとの報酬 +%（最大 streakMax 日分）
 *   fixed       : 特定の日だけ内容を決める（書いた項目だけ上書き）
 *     例) '2026-12-25': { theme: 0, dice: 'd_gold', threat: 3, heat: { hp: 2, elite: 1 } }
 */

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

export interface DailyFixed {
  theme?: number;
  threat?: number;
  dice?: string;
  heat?: Partial<Record<HeatId, number>>;
}

export const DAILY: {
  unlockClear: number; mods: number; modPool: HeatId[]; themes: number[]; threatBelow: number; dice: string[]; noRepeatDice: boolean;
  rewardMul: number; streakBonus: number; streakMax: number; fixed: Record<string, DailyFixed>;
} = {
  unlockClear: 0,
  mods: 2,
  modPool: [],
  themes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  threatBelow: 2,
  dice: [],
  noRepeatDice: true,
  fixed: {
    // '2026-12-25': { theme: 2, dice: 'd_gold', heat: { elite: 2 } }, // 例：クリスマスは氷雪の盤・黄金のダイス・精鋭たっぷり
  },
  rewardMul: 1.5,
  streakBonus: 10,
  streakMax: 7,
};
