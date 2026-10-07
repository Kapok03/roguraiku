/**
 * ═════════════════════════════════════════════════════════════════
 *  バランス設定ファイル（コイン・強化の数値はここだけ変えればOK）
 * ═════════════════════════════════════════════════════════════════
 *
 * ■ 永久強化（タイトル画面の「強化」タブ）
 *   必要コインの決め方は2通り（好きな方を使う）：
 *   ① 式：必要コイン = baseCost × growth ^ (今のレベル)
 *     例) baseCost 12・growth 1.1 → Lv0→1: 12, Lv10→11: 31, Lv50→51: 1,409, Lv100→101: 165,654
 *   ② 一つずつ指定：costs: [Lv0→1の値段, Lv1→2の値段, ...] を書くと、その値段がそのまま使われる。
 *      リストが最大レベルより短い場合、足りない分は①の式で計算される。
 *      例) m_stock: { maxLv: 3, baseCost: 100, growth: 2.6, perLv: 1, costs: [100, 500, 3000] }
 *   maxLv  : 最大レベル
 *   perLv  : 1レベルあたりの効果（下のコメントの単位。攻撃力なら「+5%」）
 *   reqWave: そのウェーブをクリアすると購入可能になる（無ければ最初から）
 *   reqClear: その危険度をクリアすると購入可能になる（無ければ条件なし）
 *
 * ■ 研究（カード・ダイスの解放）
 *   cost: 必要コイン / reqWave: 研究できるようになるウェーブ（クリア）
 *   reqClear: その危険度をクリアすると研究できる（無ければ条件なし。reqWave と両方書くと両方必要）
 *      例) d_chaos: { cost: 12000, reqWave: 20, reqClear: 3 }
 *
 * 数字の区切りに _ を使えます（10_000_000 = 1000万）。
 * 変更後は `npm run dev` で確認、`npm run build` で反映。
 */

/** 研究1件分の設定 */
export interface ResearchCfg {
  cost: number;
  reqWave?: number;
  reqClear?: number;
}

export interface UpgradeCfg {
  maxLv: number;
  baseCost: number;
  growth: number;
  /** 一つずつ指定する値段（あればこちらが優先） */
  costs?: number[];
  perLv: number;
  reqWave?: number;
  reqClear?: number;
}

export const UPGRADES: Record<string, UpgradeCfg> = {
  m_atk: { maxLv: 200, baseCost: 30, growth: 1.11, perLv: 5, costs: [50, 58, 62, 68, 74, 80, 98, 107, 116, 125, 134, 143, 154, 162, 176, 185, 191, 200, 235, 254, 283, 300, 321, 357, 387, 404, 425, 456, 500, 557] }, // 投擲訓練：攻撃力 +%
  m_reload: { maxLv: 20, baseCost: 90, growth: 1.5, perLv: 4 }, // 装填機構：装填速度 +%
  m_stock: { maxLv: 3, baseCost: 100, growth: 2.6, perLv: 1, costs: [350, 1200, 7500] }, // ダイス袋：最大ストック +
  m_crit: { maxLv: 15, baseCost: 150, growth: 1.22, perLv: 5, reqWave: 5 ,costs: [150, 300, 450, 750, 1200, 1500, 2700, 4800, 7200, 12500, 23000, 54000, 72900, 148_000, 256_000] }, // 六の目修行：出目6のダメージ +5%
  m_size: { maxLv: 5, baseCost: 160, growth: 1.25, perLv: 4, reqWave: 6, costs: [180, 540, 3200, 8900, 65536]}, // 大型ダイス：ダイスの大きさ +%
  m_multi: { maxLv: 1, baseCost: 3000, growth: 1, perLv: 1, reqWave: 15 }, // 二刀流の極意：1投の個数 +
  m_shield: { maxLv: 20, baseCost: 40_000, growth: 1.18, perLv: 5, reqClear: 2 }, // 盾砕きの技：シールドへのダメージ +%
  m_hp: { maxLv: 200, baseCost: 10, growth: 1.12, perLv: 3 }, // ライフ上限：最大ライフ +%
  m_regen: { maxLv: 15, baseCost: 35, growth: 2, perLv: 0.15 }, // 回復の加護：毎秒回復（最大ライフの%）
  m_armor: { maxLv: 10, baseCost: 300, growth: 2.5, perLv: 3, reqWave: 4 }, // 守りの心得：ライフ減少 -%
  m_revive: { maxLv: 1, baseCost: 10_000_000, growth: 1, perLv: 1 }, // 不屈の魂：（復活回数）
  m_gold: { maxLv: 200, baseCost: 30, growth: 1.11, perLv: 4 ,costs: [50, 58, 62, 68, 74, 80, 98, 107, 116, 125, 134, 143, 154, 162, 176, 185, 191, 200, 235, 254, 283, 300, 321, 357, 387, 404, 425, 456, 500, 557]}, // 徴税官：獲得コイン +%
  m_xp: { maxLv: 15, baseCost: 80, growth: 1.85, perLv: 6 }, // 戦術書庫：獲得経験値 +%
  m_luck: { maxLv: 10, baseCost: 260, growth: 2.28, perLv: 1, reqWave: 5 }, // 幸運のお守り：幸運 +
  m_reroll: { maxLv: 5, baseCost: 200, growth: 1.8, perLv: 1, reqWave: 3 ,costs: [200, 500, 1200, 9500, 65500]}, // 作戦会議：リロール回数 +
  m_banish: { maxLv: 3, baseCost: 300, growth: 2.2, perLv: 1, reqWave: 7 ,costs: [300, 1800, 70000]}, // 禁書指定：除外回数 +
  m_choice: { maxLv: 1, baseCost: 10_000, growth: 1, perLv: 1, reqWave: 8 }, // 参謀：選択肢 +
  m_slot: { maxLv: 2, baseCost: 1500, growth: 2.5, perLv: 1, reqWave: 12 ,costs: [10_000, 500_000]}, // 魔導回路：スキル枠 +
  m_auto: { maxLv: 1, baseCost: 800, growth: 1, perLv: 1, reqWave: 3 }, // 自動装填手：（ON/OFF）
  m_start: { maxLv: 3, baseCost: 1000, growth: 2.2, perLv: 1, reqWave: 6, costs: [1000, 30_000, 200_000] }, // 先行投資：開始時レベルアップ +
  m_pick: { maxLv: 1, baseCost: 5_000_000, growth: 1, perLv: 1, reqClear: 10 }, // 英雄の選択：（ON/OFF）
  m_chest: { maxLv: 3, baseCost: 20_000, growth: 3, perLv: 50, reqWave: 10 }, // 宝箱の目利き：宝箱でスキル・進化素材が出やすい +%（Lv3で進化に必要なスキルがLv4に）
};

/** 研究：カード（レベルアップの選択肢に出るようになる） */
export const RESEARCH: Record<string, ResearchCfg> = {
  armor: { cost: 420, reqWave: 3 }, // お守り
  greed: { cost: 350, reqWave: 4 }, // 強欲
  six: { cost: 800, reqWave: 5 }, // 会心の六
  snake: { cost: 550, reqWave: 8 }, // 1の逆襲
  moat: { cost: 600, reqWave: 7 }, // ぬかるみマス
  luck: { cost: 1400, reqWave: 9 }, // 四つ葉
  slayer: { cost: 2600, reqWave: 10 }, // 巨人殺し
  vampire: { cost: 4900, reqWave: 12 }, // 吸血の刻印
  glass: { cost: 500, reqWave: 6 }, // ガラスの大砲
  farshot: { cost: 400, reqWave: 4 }, // 遠当て
  closeguard: { cost: 300, reqWave: 4 }, // 水際の守り
  amplify: { cost: 550, reqWave: 7 }, // 魔力増幅
  crit: { cost: 1200, reqWave: 6 }, // 会心
  adversity: { cost: 900, reqWave: 5 }, // 逆境
  antiair: { cost: 700, reqWave: 9 }, // 対空
  armorpierce: { cost: 1500, reqWave: 8 }, // 鎧通し
  hyena: { cost: 2500, reqWave: 10 }, // ハイエナ
  explosion: { cost: 180, reqWave: 2 }, // 爆裂ダイス
  fire: { cost: 550, reqWave: 4 }, // 火炎ダイス
  split: { cost: 600, reqWave: 5 }, // 分裂ダイス
  combo: { cost: 1450, reqWave: 6 }, // ゾロ目
  poison: { cost: 800, reqWave: 7 }, // 毒ダイス
  bounce: { cost: 1800, reqWave: 8 }, // 跳弾
  turret: { cost: 1100, reqWave: 9 }, // レーザー砲台
  gravity: { cost: 2300, reqWave: 11 }, // 重力ダイス
  curse: { cost: 2000, reqWave: 10 }, // 呪いダイス
  typhoon: { cost: 2600, reqWave: 11 }, // 台風ダイス
  chain: { cost: 1800, reqWave: 9 }, // 誘爆ダイス
  soldier: { cost: 2800, reqWave: 12 }, // 兵士ダイス
  meteor: { cost: 3200, reqWave: 13 }, // 流星群
  evo_thunder: { cost: 4500, reqWave: 10 }, // 雷神の裁き
  evo_meteor: { cost: 4500, reqWave: 10 }, // メテオダイス
  evo_zero: { cost: 6000, reqWave: 12 }, // 絶対零度
  evo_mitosis: { cost: 18500, reqWave: 30 }, // 無限分裂
  evo_jackpot: { cost: 10000, reqWave: 16 }, // ジャックポット
  evo_blackhole: { cost: 22500, reqWave: 30 }, // ブラックホール
  evo_fortress: { cost: 5800, reqWave: 11 }, // 茨の要塞
  evo_inferno: { cost: 6200, reqWave: 12 }, // 煉獄
  evo_plague: { cost: 4600, reqWave: 13 }, // 疫病
  evo_pinball: { cost: 12800, reqWave: 14 }, // ピンボール
  evo_megalaser: { cost: 6200, reqWave: 15 }, // メガレーザー
  evo_doom: { cost: 6000, reqWave: 15 }, // 死の宣告
  evo_storm: { cost: 6500, reqWave: 30 }, // 大嵐
  evo_chainblast: { cost: 6000, reqWave: 15 }, // 連鎖爆破
  evo_army: { cost: 7000, reqWave: 17 }, // ダイス軍団
  evo_cataclysm: { cost: 7500, reqWave: 18 }, // 天変地異
};

/** 研究：ダイス */
export const DICE_RESEARCH: Record<string, ResearchCfg> = {
  d_twin: { cost: 800, reqWave: 6 }, // 双子のダイス
  d_gold: { cost: 1200, reqWave: 12 }, // 黄金のダイス
  d_chaos: { cost: 12000, reqWave: 20 }, // 混沌のダイス
  d_giant: { cost: 4500, reqWave: 15 }, // 巨大サイコロ
  d_jackpot: { cost: 2000, reqWave: 12 }, // 一発勝負のダイス
};

/** ウェーブ初クリアのボーナスコイン（wave: 何ウェーブ目、reward: もらえるコイン） */
export const WAVE_BONUS: { wave: number; reward: number }[] = [
  { wave: 3, reward: 30 },
  { wave: 5, reward: 50 },
  { wave: 8, reward: 200 },
  { wave: 10, reward: 550 },
  { wave: 12, reward: 800 },
  { wave: 15, reward: 1100 },
  { wave: 18, reward: 1250 },
  { wave: 20, reward: 1300 },
  { wave: 22, reward: 1500 },
  { wave: 24, reward: 1800 },
  { wave: 26, reward: 2200 },
  { wave: 28, reward: 2500 },
  { wave: 30, reward: 3000 },
];

/** 危険度Nを初めてクリアした時の報酬 = clearBase × (1 + N)。2回目以降はその clearRepeat 倍 */
export const CLEAR_REWARD = { clearBase: 600, clearRepeat: 0.2 };
