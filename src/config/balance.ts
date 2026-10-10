/**
 * ═════════════════════════════════════════════════════════════════
 *  バランス設定ファイル（コイン・強化の数値はここだけ変えればOK）
 * ═════════════════════════════════════════════════════════════════
 *
 * ■ 永久強化（タイトル画面の「強化」タブ）
 *   name   : 名前
 *   effect : 効果の文。{v} = 今のレベル × perLv、{total} = 基本値 + {v}（参謀・魔導回路）、{sec} = sec の値
 *   before : まだ1つも買っていない時に表示する文（無ければ effect を使う）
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
 *   sec    : 秒数（無敵の構えの無敵時間）
 *
 * ■ 研究（カード・ダイスの解放）
 *   cost: 必要コイン / reqWave: 研究できるようになるウェーブ（クリア）
 *   reqClear: その危険度をクリアすると研究できる（無ければ条件なし。reqWave と両方書くと両方必要）
 *   reqHeat: 刻印をそのポイント以上付けてどこかの危険度をクリアすると研究・購入できる（強化にも書ける）
 *      例) d_chaos: { ..., cost: 12000, reqWave: 20, reqClear: 3 }
 *
 * ■ ダイス（DICE）
 *   ダイスの名前・説明文と研究コスト。説明文の {bonus} には bonusLv、{every} {time} には落とし穴の秒数が入る。
 *
 * カードの名前・説明文・レア度・最大レベルは config/cards.ts にある。
 *
 * 数字の区切りに _ を使えます（10_000_000 = 1000万）。
 * 変更後は `npm run dev` で確認、`npm run build` で反映。
 */

/** 研究1件分の設定 */
export interface ResearchCfg {
  cost: number;
  reqWave?: number;
  reqClear?: number;
  /** 刻印をこのポイント以上付けて、どこかの危険度をクリアすると研究できる */
  reqHeat?: number;
}

export interface UpgradeCfg {
  name: string;
  /** 効果の文（{v} {total} {sec} が数値に置き換わる） */
  effect: string;
  /** 未購入の時の文 */
  before?: string;
  maxLv: number;
  baseCost: number;
  growth: number;
  /** 一つずつ指定する値段（あればこちらが優先） */
  costs?: number[];
  perLv: number;
  reqWave?: number;
  reqClear?: number;
  /** 秒数（無敵の構え） */
  sec?: number;
  /** 刻印をこのポイント以上付けてクリアすると購入できる */
  reqHeat?: number;
  /** この強化だけ COST_SOFT の from / decay を変える時に書く */
  softFrom?: number;
  softDecay?: number;
}

/**
 * ■ 最大レベルが大きい強化（maxLv が COST_SOFT.minMaxLv 以上）の値段の伸び方
 *   from レベルまでは ①の式（baseCost × growth ^ レベル）のまま。
 *   それより先は、1レベルごとの値上がり率を (from ÷ レベル)^decay の割合で弱めていく（敵の強さの伸びと同じ考え方）。
 *   decay 1 → 「レベルの○乗」で値上がりする形になる（○ = growth の伸び率 × from）。
 *     例) 投擲訓練（baseCost 42・growth 1.09・from 30）: Lv30: 557 → Lv100: 約1.3万 → Lv200: 約7.4万
 *        （値上がり率は Lv30 で +9% → Lv100 で +2.6% → Lv200 で +1.3% と、だんだん緩やかに）
 *   decay を大きくするほど後半が安く、0 にすると ①の式のまま（投擲訓練なら Lv200 で約12億）。
 *   強化ごとに変えたい時は、その強化に softFrom / softDecay を書く。
 */
export const COST_SOFT = { minMaxLv: 101, from: 30, decay: 1 };

/** ダイス1種類分の設定（cost を書くと研究が必要になる） */
export interface DiceCfg {
  name: string;
  desc: string;
  /** 豆粒ダイス：大きさ・攻撃力の倍率 */
  sizeMul?: number;
  atkMul?: number;
  /** 落とし穴のダイス：穴の設定 */
  pit?: { every: number; time: number; radius: number; radiusPerLv: number; maxRadius: number; fallSize: number; fallSizePerLv: number };
  /** 一発勝負のダイス：50が出た時に付く 分裂・誘爆・呪い のレベル（持っているスキルの方が高ければそちら） */
  bonusLv?: number;
  cost?: number;
  reqWave?: number;
  reqClear?: number;
  reqHeat?: number;
}

export const UPGRADES: Record<string, UpgradeCfg> = {
  m_atk: {
    name: '投擲訓練', effect: '攻撃力 +{v}%',
    maxLv: 200, baseCost: 42, growth: 1.09, perLv: 5, costs: [50, 58, 62, 68, 74, 80, 98, 107, 116, 125, 134, 143, 154, 162, 176, 185, 191, 200, 235, 254, 283, 300, 321, 357, 387, 404, 425, 456, 500, 557], // 攻撃力 +%
  },
  m_reload: {
    name: '装填機構', effect: '装填速度 +{v}%',
    maxLv: 20, baseCost: 90, growth: 1.43, perLv: 4, // 装填速度 +%
  },
  m_stock: {
    name: 'ダイス袋', effect: '最大ストック +{v}',
    maxLv: 3, baseCost: 100, growth: 2.6, perLv: 1, costs: [350, 1200, 7500], // 最大ストック +
  },
  m_crit: {
    name: '六の目修行', effect: '出目6のダメージ +{v}%',
    maxLv: 15, baseCost: 150, growth: 1.22, perLv: 5, reqWave: 5 ,costs: [150, 300, 450, 750, 1200, 1500, 2700, 4800, 7200, 12500, 23000, 54000, 72900, 148_000, 256_000], // 出目6のダメージ +5%
  },
  m_size: {
    name: '大型ダイス', effect: 'ダイスの大きさ +{v}%',
    maxLv: 5, baseCost: 160, growth: 1.25, perLv: 3, reqWave: 6, costs: [180, 540, 3200, 8900, 65536], // ダイスの大きさ +%
  },
  m_critc: {
    name: '会心の極意', effect: 'ダイスの会心率 +{v}%（会心：ダメージ×2）', before: 'ダイスの攻撃がたまに会心（ダメージ×2）になる',
    maxLv: 10, baseCost: 1500, growth: 1.6, perLv: 1, reqWave: 8, // 会心率 +%（会心カードと加算）
  },
  m_multi: {
    name: '二刀流の極意', effect: '最初から1投で2個', before: '最初から1投で2個投げる（巨大サイコロには無効）',
    maxLv: 1, baseCost: 3000, growth: 1, perLv: 1, reqWave: 15, // 1投の個数 +
  },
  m_shield: {
    name: '盾砕きの技', effect: '敵のシールドへのダメージ +{v}%',
    maxLv: 20, baseCost: 8000, growth: 1.21, perLv: 5, reqClear: 2, // シールドへのダメージ +%
  },
  m_hp: {
    name: 'ライフ上限', effect: '最大ライフ +{v}%',
    maxLv: 200, baseCost: 10, growth: 1.12, perLv: 3, softFrom: 24, // 最大ライフ +%
  },
  m_regen: {
    name: '回復の加護', effect: '毎秒 最大ライフの{v}%回復',
    maxLv: 15, baseCost: 35, growth: 1.7, perLv: 0.15, // 毎秒回復（最大ライフの%）
  },
  m_armor: {
    name: '守りの心得', effect: 'ライフ減少 -{v}%',
    maxLv: 10, baseCost: 300, growth: 1.91, perLv: 3, reqWave: 4, // ライフ減少 -%
  },
  m_guard: {
    name: '無敵の構え', effect: 'ダメージを受けると{sec}秒間無敵（1ランに{v}回）', before: 'ダメージを受けると数秒間無敵になる（1ランに数回）',
    maxLv: 3, baseCost: 5000, growth: 10, perLv: 1, sec: 3, reqWave: 10, costs: [5000, 50_000, 500_000], // 無敵になれる回数 + / sec: 無敵の秒数
  },
  m_revive: {
    name: '不屈の魂', effect: 'ライフが["#d65647"]0になっても1ランに{v}回 [#ffd166]全回復して復活[/]', before: 'ライフが0になっても1回だけ全回復して復活する',
    maxLv: 1, baseCost: 1_000_000, growth: 1, perLv: 1, // （復活回数）
  },
  m_gold: {
    name: '徴税官', effect: '獲得コイン +{v}%',
    maxLv: 200, baseCost: 42, growth: 1.09, perLv: 4, costs: [50, 58, 62, 68, 74, 80, 98, 107, 116, 125, 134, 143, 154, 162, 176, 185, 191, 200, 235, 254, 283, 300, 321, 357, 387, 404, 425, 456, 500, 557], // 獲得コイン +%
  },
  m_xp: {
    name: '戦術書庫', effect: '獲得経験値 +{v}%',
    maxLv: 20, baseCost: 80, growth: 1.44, perLv: 6, // 獲得経験値 +%
  },
  m_luck: {
    name: '幸運のお守り', effect: '幸運 +{v}[#ffd166]（レアカード出現率UP）[/]',
    maxLv: 10, baseCost: 260, growth: 1.89, perLv: 1, reqWave: 5, // 幸運 +
  },
  m_reroll: {
    name: '作戦会議', effect: 'リロール {v}回/ラン',
    maxLv: 5, baseCost: 200, growth: 1.8, perLv: 1, reqWave: 3 ,costs: [200, 500, 1200, 9500, 65500], // リロール回数 +
  },
  m_banish: {
    name: '禁書指定', effect: '除外 {v}回/ラン[#ff7a6b]（そのカードはそのラン中出なくなる）[/]',
    maxLv: 5, baseCost: 300, growth: 2.2, perLv: 1, reqWave: 7 ,costs: [300, 1800, 70000, 240_000, 500_000], // 除外回数 +
  },
  m_choice: {
    name: '参謀', effect: 'カード選択肢 {total}枚', before: 'カード選択肢を増やす',
    maxLv: 1, baseCost: 10_000, growth: 1, perLv: 1, reqWave: 8, // 選択肢 +
  },
  m_slot: {
    name: '魔導回路', effect: 'スキル枠 {total}',
    maxLv: 2, baseCost: 1500, growth: 2.5, perLv: 1, reqWave: 12 ,costs: [10_000, 500_000], // スキル枠 +
  },
  m_auto: {
    name: '自動装填手', effect: 'ストック満タン時に[#ffd166]自動投擲[/]', before: 'ストック満タン時に自動で投擲',
    maxLv: 1, baseCost: 800, growth: 1, perLv: 1, reqWave: 3, // （ON/OFF）
  },
  m_start: {
    name: '先行投資', effect: '開始時に {v}回 レベルアップ',
    maxLv: 3, baseCost: 1000, growth: 2.2, perLv: 1, reqWave: 6, costs: [1000, 30_000, 200_000], // 開始時レベルアップ +
  },
  m_pick: {
    name: '英雄の選択', effect: 'ゲーム開始時に全スキルから1つ選べる', before: 'ゲーム開始時にスキルを1つ選んで始められる',
    maxLv: 1, baseCost: 1_000_000, growth: 1, perLv: 1, reqClear: 10, // （ON/OFF）
  },
  // ── やり込み用の強化（後半の危険度・刻印で解放。maxLv が大きいものは COST_SOFT で値上がりが緩やか）──
  m_atk2: {
    name: '極・投擲訓練', effect: '攻撃力 さらに +{v}%', before: '投擲訓練の先へ。攻撃力をさらに上げる',
    maxLv: 300, baseCost: 50_000, growth: 1.04, perLv: 2, reqClear: 7, // 攻撃力 +%（投擲訓練と掛け算）
  },
  m_hp2: {
    name: '極・ライフ上限', effect: '最大ライフ さらに +{v}%', before: 'ライフ上限の先へ。最大ライフをさらに上げる',
    maxLv: 300, baseCost: 35_000, growth: 1.04, perLv: 2, reqClear: 7, // 最大ライフ +%（ライフ上限と掛け算）
  },
  m_boss: {
    name: '竜殺しの技', effect: 'ボスへのダメージ +{v}%',
    maxLv: 100, baseCost: 2500, growth: 1.06, perLv: 2, reqClear: 5, softFrom: 40, // ボスへのダメージ +%
  },
  m_heatgold: {
    name: '刻印の報酬', effect: '刻印ボーナスのコイン +{v}%', before: '刻印をつけた時のボーナスコインを増やす',
    maxLv: 20, baseCost: 15_000, growth: 1.25, perLv: 5, // 刻印ボーナス +%（刻印ゲージで買えるようになる）
  },
  m_chest: {
    name: '宝箱の目利き', effect: '宝箱でスキル・進化素材が出やすい（+{v}%）', before: '宝箱でスキルのレベルアップと進化素材が出やすくなる',
    maxLv: 3, baseCost: 20_000, growth: 3, perLv: 50, reqWave: 10, // 宝箱でスキル・進化素材が出やすい +%
  },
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
  gravity: { cost: 12000, reqWave: 30 }, // 重力ダイス
  curse: { cost: 2000, reqWave: 10 }, // 呪いダイス
  typhoon: { cost: 8600, reqWave: 30 }, // 台風ダイス
  chain: { cost: 1800, reqWave: 9 }, // 誘爆ダイス
  soldier: { cost: 2800, reqWave: 12 }, // 兵士ダイス
  meteor: { cost: 3200, reqWave: 13 }, // 流星群
  midas: { cost: 9000, reqClear: 4 }, // 黄金の手
  sanctuary: { cost: 16000, reqClear: 6 }, // 聖域の鐘
  evo_thunder: { cost: 4500, reqWave: 10 }, // 雷神の裁き
  evo_meteor: { cost: 4500, reqWave: 10 }, // メテオダイス
  evo_zero: { cost: 6000, reqWave: 12 }, // 絶対零度
  evo_mitosis: { cost: 11000, reqWave: 30 }, // 無限分裂
  evo_jackpot: { cost: 10000, reqWave: 16 }, // ジャックポット
  evo_blackhole: { cost: 12500, reqClear: 2 }, // ブラックホール
  evo_fortress: { cost: 5800, reqWave: 11 }, // 茨の要塞
  evo_inferno: { cost: 6200, reqWave: 12 }, // 煉獄
  evo_plague: { cost: 4600, reqWave: 13 }, // 疫病
  evo_pinball: { cost: 12800, reqWave: 14 }, // ピンボール
  evo_megalaser: { cost: 6200, reqWave: 15 }, // メガレーザー
  evo_doom: { cost: 6000, reqWave: 15 }, // 死の宣告
  evo_storm: { cost: 6500, reqClear: 2 }, // 大嵐
  evo_chainblast: { cost: 6000, reqWave: 15 }, // 連鎖爆破
  evo_army: { cost: 7000, reqWave: 17 }, // ダイス軍団
  evo_cataclysm: { cost: 7500, reqWave: 18 }, // 天変地異
  evo_trinity: { cost: 30_000, reqWave: 20 }, // 三元素の極み（火炎・雷撃・氷結 すべてLv5）
};

/**
 * ダイス（キャラクター）の名前・説明と研究
 *   cost / reqWave / reqClear を書いたダイスは研究が必要（書き方は研究と同じ）。無ければ最初から使える。
 *   ダイスの性能（出目や倍率）は src/core/meta.ts の DICE_TYPES にある。説明文を変えたら性能も合わせて変える。
 */
export const DICE: Record<string, DiceCfg> = {
  d_basic: {
    name: '職人のダイス',
    desc: '癖のない標準的なダイス。',
  },
  d_pit: {
    name: '落とし穴のダイス',
    desc: '{every}秒ごとに盤面のどこかに落とし穴が{time}秒間開く。レベルアップするほど穴が大きくなる。',
    cost: 800, reqWave: 6,
    pit: {
      every: 5, // 何秒ごとに穴が開くか
      time: 4, // 穴が開いている秒数
      radius: 1.3, // Lv1 の穴の半径(m)
      radiusPerLv: 0.05, // レベル1つごとに半径 +m
      maxRadius: 3.2, // 半径の上限(m)
      fallSize: 0.5, // Lv1 で落ちる敵の大きさ（当たり判定の半径。ゴブリン0.5・オーク0.85・ゴーレム0.95）
      fallSizePerLv: 0.025, // レベル1つごとに落ちる敵の大きさ +
    },
  },
  d_gold: {
    name: '黄金のダイス',
    desc: 'コイン+60%・経験値+15%。攻撃力 -20%。稼ぎ用。',
    cost: 1200, reqWave: 12,
  },
  d_chaos: {
    name: '混沌のダイス',
    desc: '出目が 0,0,1,4,8,12。選択肢+1、最大ライフ -30%。',
    cost: 12000, reqWave: 20,
  },
  d_jackpot: {
    name: '一発勝負のダイス',
    desc: '出目が 0,0,0,0,0,50。50が出ると分裂・誘爆・呪い（すべてLv{bonus}）の効果が付き、分裂した小ダイスは必ず50。大きさ+50%・攻撃力+100%。イカサマが出やすい（出現率×6）。',
    bonusLv: 3, // 50が出た時の 分裂・誘爆・呪い のLv
    cost: 8000, reqWave: 12,
  },
  d_giant: {
    name: '巨大サイコロ',
    desc: '1回に1個しか投げられない（二刀流・マルチスロー無効）。代わりに大きさ+200%・貫通無限・攻撃力+50%。装填は30%遅い。',
    cost: 9000, reqWave: 18,
  },
  d_tiny: {
    name: '豆粒ダイス',
    desc: 'とても小さい（大きさ -{size}%）。そのかわり攻撃力 +{atk}%。狙った敵にしっかり当てよう。',
    sizeMul: 0.35, // 大きさの倍率（0.35 = 35%の大きさ）
    atkMul: 3, // 攻撃力の倍率（3 = 3倍）
    cost: 12000, reqWave: 25,
  },
  // ── やり込み用のダイス（後半の危険度・刻印で解放）──
  d_mirror: {
    name: '鏡のダイス',
    desc: '1投で投げる数 +1。そのかわり攻撃力 {atk}%・大きさ -{size}%。たくさん投げて群れを削る。',
    sizeMul: 0.85, atkMul: 0.6,
    cost: 15000, reqClear: 6,
  },
  d_hourglass: {
    name: '砂時計のダイス',
    desc: '装填速度 2倍・最大ストック +2・満タンで自動投擲。そのかわり攻撃力 {atk}%。手数で押し切る。',
    atkMul: 0.5,
    cost: 20000, reqClear: 8,
  },
  // ── 刻印ゲージで手に入るダイス（config/endgame.ts の GAUGE_UNLOCKS。研究は不要）──
  d_gambler: {
    name: '賭博師のダイス',
    desc: '会心率 +30%・会心のダメージ ×3・幸運 +2。そのかわり攻撃力 {atk}%。',
    atkMul: 0.75,
  },
  d_shadow: {
    name: '影のダイス',
    desc: '影分身 Lv2 を持って始まる。攻撃力 {atk}%。',
    atkMul: 0.9,
  },
  d_chain: {
    name: '鎖のダイス',
    desc: '鎖の呪縛 Lv2 を持って始まる。貫通 +2・大きさ +10%。',
    sizeMul: 1.1,
  },
  d_star: {
    name: '星詠みのダイス',
    desc: '出目が 2〜7。カードの選択肢 +1・幸運 +3。そのかわり最大ライフ -15%。',
  },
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
