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
 * ■ DAILY … 日替わりの試練（毎日、危険度・ダイス・刻印が自動で決まる特別ルール）
 *   unlockClear : この危険度をクリアすると遊べる
 *   mods        : 付く刻印の数（ランダム、各1段階）
 *   rewardMul   : その日初めてクリアした時の報酬 = 危険度クリア報酬 × rewardMul
 *   streakBonus : 連続日数1日ごとの報酬 +%（最大 streakMax 日分）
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

export const DAILY = {
  unlockClear: 0,
  mods: 2,
  rewardMul: 1.5,
  streakBonus: 10,
  streakMax: 7,
};
