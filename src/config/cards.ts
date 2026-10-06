/**
 * ═════════════════════════════════════════════════════════════════
 *  カード設定ファイル（スキル・進化・強化カードの数値はここで調整）
 * ═════════════════════════════════════════════════════════════════
 *
 * ■ スキル（SKILLS）
 *   [Lv1, Lv2, Lv3, Lv4, Lv5] の順に、そのレベルでの値を書く。
 *   例) lightning.targets: [2, 3, 4, 5, 5] → Lv3 なら 4体に連鎖
 *   倍率（mul）は「攻撃力×出目」に掛かる倍率。0.5 = 50%ダメージ。
 *   最大レベルを増やしたら配列も同じ数まで増やす（足りないと最後の値が使われる）。
 *
 * ■ 進化（EVOS）
 *   進化カードを取った時に元のスキルへ上乗せされる値。
 *
 * ■ 強化カード（STATS）
 *   per… は「1枚取るごとの効果」。2枚目以降も同じだけ加算される。
 *
 * ■ カードのレア度・最大レベル（CARD_SETTINGS）
 *   rarity: 'common' | 'rare' | 'epic' | 'legendary'（出やすさ：common > rare > epic > legendary）
 *
 * 変更後は `npm run dev` で確認、`npm test` で全スキルが説明文どおり動くか自動チェックできる。
 */

export const SKILLS = {
  /** 雷撃ダイス：止まったダイスから近くの敵へ連鎖 */
  lightning: {
    targets: [2, 3, 4, 5, 5], // 連鎖する数
    mul: [0.37, 0.44, 0.51, 0.58, 0.65], // ダメージ倍率
    range: 6, // 次の敵へ飛べる距離(m)
  },
  /** 爆裂ダイス：着弾時に爆発 */
  explosion: {
    radius: [2, 2.2, 2.4, 2.6, 2.8], // 爆発の半径(m)
    mul: [0.57, 0.69, 0.81, 0.93, 1.05], // ダメージ倍率
  },
  /** 氷結ダイス：当たった敵を減速、減速中は被ダメUP */
  frost: {
    slow: [0.32, 0.39, 0.46, 0.53, 0.6], // 減速率（0.3 = 30%遅く）
    vulnPerLv: 0.06, // 減速中の被ダメージ +6% × Lv
    duration: 2.5, // 減速の秒数
    freezeChance: [0, 0, 0, 0, 0.2], // 凍結する確率
    freezeTime: 1.0, // 凍結の秒数
  },
  /** 火炎ダイス：止まった場所が燃える */
  fire: {
    radius: [1.7, 1.9, 2.1, 2.3, 2.5], // 炎の半径(m)
    dpsMul: [1.45, 1.9, 2.35, 2.8, 3.25], // 毎秒ダメージ = 攻撃力 × これ
    duration: 3.2, // 燃える秒数
  },
  /** 毒ダイス：当たった敵に毒（スタックするほど強い） */
  poison: {
    dpsMul: [0.52, 0.64, 0.76, 0.88, 1], // 1スタックの毎秒ダメージ = 攻撃力 × これ
    maxStacks: [3, 4, 5, 6, 7], // 最大スタック
    duration: 4, // 毒の秒数
    spreadFromLv: 3, // このLvから倒した時に周囲へ感染
    spreadCount: 2, // 感染する数
    spreadRange: 3.5, // 感染する距離(m)
  },
  /** 分裂ダイス：止まると小ダイスに分裂 */
  split: {
    count: [2, 2, 3, 3, 4], // 小ダイスの数
    mul: [0.55, 0.65, 0.75, 0.85, 0.95], // 小ダイスのダメージ倍率
  },
  /** ゾロ目：同時に投げたダイスの出目が揃うとダメージ倍率 */
  combo: {
    pairMul: [1.95, 2.3, 2.65, 3, 3.35], // ペアの倍率
    tripleMul: [3, 3.6, 4.2, 4.8, 5.4], // 3つ揃いの倍率
    shockRadius: 3.2, // 3つ揃いの衝撃波の半径(m)
  },
  /** 重力ダイス：止まった地点に敵を引き寄せる */
  gravity: {
    radius: [3.55, 3.9, 4.25, 4.6, 4.95], // 引き寄せる半径(m)
    mul: [0.55, 0.7, 0.85, 1, 1.15], // 最後の圧縮ダメージ倍率
    bossPull: 0.15, // ボスが引き寄せられる強さ（1 = 普通の敵と同じ）
    bigPull: 0.5, // 重い敵・精鋭が引き寄せられる強さ
  },
  /** 跳弾：着弾後に別の敵へ跳ねる */
  bounce: {
    hops: [2, 3, 4, 5, 6], // 跳ねる回数
    mul: 0.85, // 跳ねた時のダメージ倍率
    range: 7, // 跳ねられる距離(m)
  },
  /** レーザー砲台：一直線上の敵を全て貫通 */
  turret: {
    interval: [3.7, 3.2, 2.7, 2.2, 1.7], // 発射間隔(秒)
    mul: [3.3, 4.1, 4.9, 5.7, 6.5], // ダメージ = 攻撃力 × これ
    width: 0.55, // レーザーの太さ(m)
    waveGrowth: 0.05, // ウェーブごとの威力アップ（0.05 = +5%）
    slow: 0.3, // 当たった敵の減速率
    slowTime: 2, // 減速の秒数
  },
  /** トゲの罠マス：自陣前の敵に毎秒ダメージ */
  thorns: {
    dpsMul: [1.4, 2.3, 3, 3.8, 4.5], // 毎秒ダメージ = 攻撃力 × これ
    range: [4, 5, 6, 7, 8], // 自陣から何mまで
  },
  /** 呪いダイス：当たった敵は一定時間、全ての被ダメージUP */
  curse: {
    vuln: [0.12, 0.16, 0.2, 0.25, 0.3], // 被ダメージ増加（0.2 = +20%）
    time: [3, 3.5, 4, 4.5, 5], // 呪いの秒数
  },
  /** 台風ダイス：止まった場所から敵の方へ台風が進み、押し戻しながら削る */
  typhoon: {
    radius: [1.6, 1.8, 2, 2.2, 2.5], // 台風の半径(m)
    dpsMul: [0.8, 1.1, 1.4, 1.7, 2.1], // 毎秒ダメージ = 出目ダメージ × これ
    time: [1.2, 1.4, 1.6, 1.8, 2.1], // 続く秒数
    speed: 7, // 台風が進む速さ(m/秒)
    push: 5, // 敵を押し戻す速さ(m/秒)
    bossPush: 0.2, // ボスの押し戻されやすさ（1 = 普通の敵と同じ）
    bigPush: 0.5, // 重い敵・精鋭の押し戻されやすさ
  },
  /** 誘爆ダイス：ダイスで倒した敵が爆発 */
  chain: {
    hpPct: [0.15, 0.2, 0.25, 0.3, 0.4], // 爆発ダメージ = 倒した敵の最大HP × これ
    radius: [2, 2.2, 2.4, 2.6, 3], // 爆発の半径(m)
  },
  /** 兵士ダイス：止まったダイスが兵士になって近くの敵を攻撃 */
  soldier: {
    mul: [0.6, 0.8, 1, 1.2, 1.5], // 1撃のダメージ = 攻撃力 × これ
    time: [4, 5, 6, 7, 8], // 兵士がいる秒数
    interval: 0.7, // 攻撃の間隔(秒)
    range: 3.5, // 攻撃が届く距離(m)
    maxSoldiers: 12, // 同時にいられる最大数
  },
  /** 流星群：何回か投げるごとに隕石が降る */
  meteor: {
    every: [6, 5, 5, 4, 3], // 何投ごとに降るか
    count: [3, 3, 4, 4, 5], // 隕石の数
    mul: [2, 2.5, 3, 3.5, 4], // 1個のダメージ = 攻撃力 × これ
    radius: 1.8, // 爆発の半径(m)
    fallTime: 0.7, // 落ちてくるまでの秒数
  },
};

export const EVOS = {
  /** 雷神の裁き（雷撃 + 早撃ち） */
  thunder: { extraTargets: 5, extraRange: 3, landingBoltMul: 0.6 },
  /** メテオダイス（爆裂 + 巨大化） */
  meteor: { extraRadius: 1.5, dmgMul: 2, fireLv: 3 },
  /** 絶対零度（氷結 + ライフアップ）：必ず凍結 */
  zero: { frozenDmgMul: 1.5, freezeTime: 1.2 },
  /** 無限分裂（分裂 + マルチスロー） */
  mitosis: { extraDice: 1, dmgMul: 1.5, secondSplit: 2, shockRadius: 1.5, shockMul: 0.6 },
  /** ジャックポット（ゾロ目 + イカサマ）：コイン = (base + ウェーブ) × コイン倍率 */
  jackpot: { goldBase: 3 },
  /** ブラックホール（重力 + ガラスの大砲） */
  blackhole: { radiusMul: 1.6, duration: 1.6, dpsMul: 0.9, dmgMul: 2 }, // dmgMul: 重力ダイスの圧縮ダメージと継続ダメージの倍率
  /** 茨の要塞（トゲ + お守り） */
  fortress: { extraRange: 4, dmgMul: 2, slow: 0.3 },
  /** 煉獄（火炎 + ぬかるみマス） */
  inferno: { radiusMul: 1.5, durationMul: 2, dmgMul: 1.5, sideFlames: true },
  /** 疫病（毒 + リジェネ） */
  plague: { extraStacks: 5, dmgMul: 1.5, spreadCount: 4, spreadRange: 4.5 },
  /** ピンボール（跳弾 + 重量級）：跳ねても威力が落ちない */
  pinball: { extraHops: 4, extraRange: 3 },
  /** メガレーザー（レーザー + 大きなポーチ） */
  megalaser: { intervalMul: 0.5, widthMul: 2, dmgMul: 1.5 },
  /** 死の宣告（呪い + 巨人殺し）：ボス・精鋭への呪いの効果が倍 */
  doom: { bigMul: 2, extraTime: 2 },
  /** 大嵐（台風 + 遠当て） */
  storm: { radiusMul: 1.5, timeMul: 1.5, pushMul: 1.5, dmgMul: 1.5 },
  /** 連鎖爆破（誘爆 + 魔力増幅）：誘爆がさらに誘爆を呼ぶ */
  chainblast: { maxDepth: 4, extraRadius: 1 },
  /** ダイス軍団（兵士 + 水際の守り） */
  army: { perDie: 2, timeMul: 1.5, dmgMul: 1.3, maxSoldiers: 12 },
  /** 天変地異（流星群 + 会心の六） */
  cataclysm: { countMul: 2, extraRadius: 1 },
};

export const STATS = {
  power: { atkPct: 25 }, // 研がれた角：攻撃力 +%
  reload: { reloadPct: 15 }, // 早撃ち：装填速度 +%
  stock: { stock: 1, reloadPct: 5 }, // 大きなポーチ：最大ストック + / 装填速度 +%
  size: { sizePct: 20, atkPct: 10 }, // 巨大化：大きさ +% / ダメージ +%
  pierce: { pierce: 1, rollDistPct: 25, rollDmgPct: 15 }, // 重量級：貫通 + / 転がる距離 +% / 転がりダメージ +%
  wall: { lifePct: 40, healPct: 30 }, // ライフアップ：最大ライフ +% / 取得時に最大ライフの%回復
  regen: { regenPct: 0.8 }, // リジェネ：毎秒 最大ライフの%回復
  armor: { reducePct: 10 }, // お守り：ライフ減少 -%（重ねると掛け算）
  xp: { xpPct: 20 }, // 学習：経験値 +%
  greed: { goldPct: 30 }, // 強欲：コイン +%
  loaded: { minFace: 1 }, // イカサマ：最低出目 +
  multi: { dice: 1 }, // マルチスロー：1投の個数 +
  six: { sixMulPct: 60 }, // 会心の六：出目6のダメージ +%（×(1+0.6×Lv)）
  snake: { base: 5, perLv: 3 }, // 1の逆襲：出目1のダメージ ×(base + perLv×Lv)
  moat: { slowPct: 25, maxSlowPct: 75, range: 8 }, // ぬかるみマス：減速 +%（最大）/ 自陣から何mまで
  luck: { luck: 2, goldPct: 10 }, // 四つ葉：幸運 + / コイン +%
  slayer: { dmgPct: 25 }, // 巨人殺し：ボス・精鋭へのダメージ +%
  vampire: { healPct: 1.5, capBasePct: 1, capPerLvPct: 1 }, // 吸血の刻印：与ダメの%回復 / 毎秒の回復上限（最大ライフの base+perLv×Lv %）
  shieldbreak: { dmgPct: 15 }, // シールド砕き：シールドへのダメージ +%
  farshot: { dmgPct: 15, fromM: 20 }, // 遠当て：自陣から fromM m より遠い敵へのダメージ +%
  closeguard: { dmgPct: 15, withinM: 12 }, // 水際の守り：自陣から withinM m 以内の敵へのダメージ +%
  amplify: { dmgPct: 5 }, // 魔力増幅：スキルの効果ダメージ +%（雷撃・爆発・炎・毒・衝撃波・重力・レーザー・トゲ・分裂・跳弾）
  glass: { atkPct: 70, lifeLossPct: 40 }, // ガラスの大砲：攻撃力 +% / 最大ライフ -%
  crit: { chancePct: 10, mul: 2 }, // 会心：ダイスの攻撃が chancePct% の確率で mul 倍
  adversity: { lifeBelowPct: 30, dmgPct: 30 }, // 逆境：ライフが lifeBelowPct% 以下の時 与ダメージ +%
  antiair: { dmgPct: 20 }, // 対空：飛行の敵へのダメージ +%
  armorpierce: { ignorePct: 25 }, // 鎧通し：敵の装甲（ダメージ軽減）を % 無視
  hyena: { eliteChancePct: 50, chestChoices: 1 }, // ハイエナ：精鋭の出現率 +% / 宝箱の選択肢 +
};

/** カードのレア度と最大レベル（maxLv を上げる時はスキルの配列も増やす） */
export const CARD_SETTINGS: Record<string, { rarity: 'common' | 'rare' | 'epic' | 'legendary'; maxLv: number }> = {
  power: { rarity: 'common', maxLv: 8 }, // 研がれた角
  reload: { rarity: 'common', maxLv: 6 }, // 早撃ち
  stock: { rarity: 'common', maxLv: 4 }, // 大きなポーチ
  size: { rarity: 'common', maxLv: 5 }, // 巨大化
  pierce: { rarity: 'common', maxLv: 5 }, // 重量級
  wall: { rarity: 'common', maxLv: 5 }, // ライフアップ
  regen: { rarity: 'common', maxLv: 5 }, // リジェネ
  armor: { rarity: 'common', maxLv: 4 }, // お守り
  xp: { rarity: 'common', maxLv: 3 }, // 学習
  greed: { rarity: 'common', maxLv: 3 }, // 強欲
  loaded: { rarity: 'rare', maxLv: 3 }, // イカサマ
  multi: { rarity: 'epic', maxLv: 2 }, // マルチスロー
  six: { rarity: 'rare', maxLv: 4 }, // 会心の六
  snake: { rarity: 'rare', maxLv: 3 }, // 1の逆襲
  moat: { rarity: 'rare', maxLv: 3 }, // ぬかるみマス
  luck: { rarity: 'rare', maxLv: 3 }, // 四つ葉
  slayer: { rarity: 'rare', maxLv: 4 }, // 巨人殺し
  vampire: { rarity: 'epic', maxLv: 2 }, // 吸血の刻印
  shieldbreak: { rarity: 'common', maxLv: 5 }, // シールド砕き
  farshot: { rarity: 'common', maxLv: 5 }, // 遠当て
  closeguard: { rarity: 'common', maxLv: 5 }, // 水際の守り
  amplify: { rarity: 'rare', maxLv: 5 }, // 魔力増幅
  crit: { rarity: 'rare', maxLv: 5 }, // 会心
  adversity: { rarity: 'rare', maxLv: 3 }, // 逆境
  antiair: { rarity: 'common', maxLv: 5 }, // 対空
  armorpierce: { rarity: 'rare', maxLv: 4 }, // 鎧通し
  hyena: { rarity: 'epic', maxLv: 2 }, // ハイエナ
  glass: { rarity: 'epic', maxLv: 1 }, // ガラスの大砲
  lightning: { rarity: 'rare', maxLv: 5 }, // 雷撃ダイス
  frost: { rarity: 'rare', maxLv: 5 }, // 氷結ダイス
  thorns: { rarity: 'rare', maxLv: 5 }, // トゲの罠マス
  explosion: { rarity: 'rare', maxLv: 5 }, // 爆裂ダイス
  fire: { rarity: 'rare', maxLv: 5 }, // 火炎ダイス
  split: { rarity: 'rare', maxLv: 5 }, // 分裂ダイス
  combo: { rarity: 'epic', maxLv: 5 }, // ゾロ目
  poison: { rarity: 'rare', maxLv: 5 }, // 毒ダイス
  bounce: { rarity: 'epic', maxLv: 5 }, // 跳弾
  turret: { rarity: 'epic', maxLv: 5 }, // レーザー砲台
  gravity: { rarity: 'epic', maxLv: 5 }, // 重力ダイス
  curse: { rarity: 'rare', maxLv: 5 }, // 呪いダイス
  typhoon: { rarity: 'epic', maxLv: 5 }, // 台風ダイス
  chain: { rarity: 'rare', maxLv: 5 }, // 誘爆ダイス
  soldier: { rarity: 'epic', maxLv: 5 }, // 兵士ダイス
  meteor: { rarity: 'epic', maxLv: 5 }, // 流星群
};
