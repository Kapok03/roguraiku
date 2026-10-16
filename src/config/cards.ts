/**
 * ═════════════════════════════════════════════════════════════════
 *  カード設定ファイル（スキル・進化・強化カードの名前・説明文・数値はここで調整）
 * ═════════════════════════════════════════════════════════════════
 *
 * ■ 全カード共通
 *   name  : カードの名前
 *   desc  : 説明文。{○○} の部分にはレベルに合わせた数値が自動で入る（{○○} を消せばその数字は表示されない）
 *   一部のカードには「条件付きの文」（例：氷結の freeze）があり、条件を満たした時だけ desc の {freeze} の位置に入る。
 *   rarity: 'common' | 'rare' | 'epic' | 'legendary'（出やすさ：common > rare > epic > legendary）
 *   maxLv : 最大レベル（スキルの maxLv を上げる時は [ ] の配列も同じ数まで増やす）
 *
 * ■ スキル（SKILLS）
 *   [Lv1, Lv2, Lv3, Lv4, Lv5] の順に、そのレベルでの値を書く。
 *   例) lightning.targets: [2, 3, 4, 5, 5] → Lv3 なら 4体に連鎖
 *   倍率（mul）は「攻撃力×出目」に掛かる倍率。0.5 = 50%ダメージ。
 *   最大レベルを増やしたら配列も同じ数まで増やす（足りないと最後の値が使われる）。
 *
 * ■ 進化（EVOS）
 *   進化カードを取った時に元のスキルへ上乗せされる値。進化カードは最大Lv1・レジェンド固定。
 *
 * ■ 強化カード（STATS）
 *   per… / …Pct は「1枚取るごとの効果」。2枚目以降も同じだけ加算される。
 *
 * ■ 道具（ITEMS）
 *   レベルアップでカードが無くなった時などに出るポーション・金貨袋。
 *
 * 永久強化・ダイスの名前と説明文は config/balance.ts、敵は config/enemies.ts にある。
 * 変更後は `npm run dev` で確認、`npm test` で全スキルが説明文どおり動くか自動チェックできる。
 */

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

/** {key} を値に置き換える */
export function fillText(tpl: string, vars: Record<string, string | number>): string {
  return tpl.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/**
 * ■ 説明文の文字色（TEXT_COLORS）
 *   レベルアップ・図鑑・強化・研究・ダイス選択の説明文の色を指定する。
 *   色は '#ff8800' のように書く。['#ffd166', '#a35c00'] と2つ書くと
 *   [暗い画面（図鑑・強化など）での色, 明るいレベルアップのカードでの色] になる（1つだけなら両方同じ色）。
 *
 *   numbers : 数字の色（自動で見分ける）
 *     up   … +20% など増えるもの
 *     down … -30% など減るもの
 *     mul  … ×2 などの倍率
 *     val  … 3秒・4体・37% など、符号のない値
 *   words   : 色を付けたい文字と色。説明文の中にその文字があれば全部その色になる。
 *     例) '会心': '#ffb703'   /   '凍結': ['#8ecae6', '#1d6fa3']
 *     長い文字が優先される（'猛毒' と '毒' を両方書くと、「猛毒」は '猛毒' の色になる）。
 *   wordsBold : true なら words の文字を太字にする
 *
 *   ★ 1か所の数字だけ色を変えたい時は、説明文の数字（または {○○}）の直前に [#カラーコード] を書く。
 *     例) effect: '最初から1投で[#ff4444]2個'        → 「2個」だけ赤
 *         desc: '攻撃力 [#ff4444]+{atk}%'            → 「+20%」などがその色
 *         [#ff8888,#b3261e] と2つ書くと [暗い画面での色, レベルアップのカードでの色]
 *         カード・永久強化・研究・ダイス・敵、どの説明文でも使える。
 *     カラーコードは ' や " で囲んでもよい： ['#ff4444']  /  ['#ff8888', '#b3261e']
 *       （' で囲む時は説明文全体を " で囲む → effect: "最初から1投で['#ff4444']2個"）
 *
 *   ★ 文字に色を付けたい時は、[#カラーコード] と [/] で囲む（[/] までの全部がその色・太字になる）。
 *     例) desc: '当たった敵を[#8ecae6]必ず凍結[/]させる'      → 「必ず凍結」が水色
 *         desc: '[#ff8888,#b3261e]ボスには効かない[/]'       → 2色指定（暗い画面用, カード用）
 *         desc: "['#ffd166']攻撃力 +{atk}%[/]"               → 中の数字も同じ色になる
 * 
 *          down: ['#ff7a6b', '#c0392b'],
 *          凍結: ['#8ecae6', '#1d6fa3'],
 *          ボス: ['#ff8fa3', '#b3263e'],
 * 
 */
export type TextColor = string | [string, string];
export const TEXT_COLORS: { numbers: Record<'up' | 'down' | 'mul' | 'val', TextColor>; words: Record<string, TextColor>; wordsBold: boolean } = {
  numbers: {
    up: ['#6fdc8c', '#12804a'],
    down: ['#6f92dc', '#122680'],
    mul: ['#d9a8ff', '#7b3fb5'],
    val: ['#ffd166', '#a35c00'],
  },
  words: {
    会心: ['#ffb703', '#b86e00'],
    無敵: ['#eeaf3b', '#bb9327'],
  },
  wordsBold: true,
};

export const SKILLS = {
  /** 雷撃ダイス：止まったダイスから近くの敵へ連鎖 */
  lightning: {
    name: '雷撃ダイス', rarity: 'rare', maxLv: 5,
    desc: '止まったダイスから雷が {targets}体 に連鎖（{mul}ダメージ）',
    targets: [2, 3, 4, 5, 5], // 連鎖する数
    mul: [0.37, 0.44, 0.51, 0.58, 0.65], // ダメージ倍率
    range: 6, // 次の敵へ飛べる距離(m)
  },
  /** 爆裂ダイス：着弾時に爆発 */
  explosion: {
    name: '爆裂ダイス', rarity: 'rare', maxLv: 5,
    desc: '着弾時に爆発（半径{radius}m / {mul}ダメージ）',
    radius: [2, 2.2, 2.4, 2.6, 2.8], // 爆発の半径(m)
    mul: [0.57, 0.69, 0.81, 0.93, 1.05], // ダメージ倍率
  },
  /** 氷結ダイス：当たった敵を減速、減速中は被ダメUP */
  frost: {
    name: '氷結ダイス', rarity: 'rare', maxLv: 5,
    desc: '当たった敵を {slow} 減速、減速中は被ダメージ +{vuln}{freeze}',
    freeze: '、{chance}で凍結', // 条件付きの文（desc の {freeze} に入る）
    slow: [0.32, 0.39, 0.46, 0.53, 0.6], // 減速率（0.3 = 30%遅く）
    vulnPerLv: 0.06, // 減速中の被ダメージ +6% × Lv
    duration: 2.5, // 減速の秒数
    freezeChance: [0, 0, 0, 0, 0.2], // 凍結する確率
    freezeTime: 2.0, // 凍結の秒数
  },
  /** 火炎ダイス：止まった場所が燃える */
  fire: {
    name: '火炎ダイス', rarity: 'rare', maxLv: 5,
    desc: '止まった場所が燃え上がる（毎秒 攻撃力×{dps}）',
    radius: [1.7, 1.9, 2.1, 2.3, 2.5], // 炎の半径(m)
    dpsMul: [1.45, 1.9, 2.35, 2.8, 3.25], // 毎秒ダメージ = 攻撃力 × これ
    duration: 4.2, // 燃える秒数
  },
  /** 毒ダイス：当たった敵に毒（スタックするほど強い） */
  poison: {
    name: '毒ダイス', rarity: 'rare', maxLv: 5,
    desc: '当たった敵に毒（最大{stacks}スタック）{spread}',
    spread: '、倒すと周囲{count}体に感染', // 条件付きの文（desc の {spread} に入る）
    dpsMul: [0.52, 0.64, 0.76, 0.88, 1], // 1スタックの毎秒ダメージ = 攻撃力 × これ
    maxStacks: [3, 4, 5, 6, 7], // 最大スタック
    duration: 4, // 毒の秒数
    spreadFromLv: 3, // このLvから倒した時に周囲へ感染
    spreadCount: 4, // 感染する数
    spreadRange: 3.5, // 感染する距離(m)
  },
  /** 分裂ダイス：止まると小ダイスに分裂 */
  split: {
    name: '分裂ダイス', rarity: 'rare', maxLv: 5,
    desc: '止まると小ダイス{count}個に分裂（{mul}ダメージ）',
    count: [2, 2, 3, 3, 4], // 小ダイスの数
    mul: [0.55, 0.65, 0.75, 0.85, 0.95], // 小ダイスのダメージ倍率
  },
  /** ゾロ目：同時に投げたダイスの出目が揃うとダメージ倍率 */
  combo: {
    name: 'ゾロ目', rarity: 'epic', maxLv: 5,
    desc: '同時に投げたダイスの出目が揃うと ペア×{pair} / 3つ揃い×{triple}+衝撃波',
    pairMul: [1.95, 2.3, 2.65, 3, 3.35], // ペアの倍率
    tripleMul: [3, 3.6, 4.2, 4.8, 5.4], // 3つ揃いの倍率
    shockRadius: 3.2, // 3つ揃いの衝撃波の半径(m)
  },
  /** 重力ダイス：止まった地点に敵を引き寄せる */
  gravity: {
    name: '重力ダイス', rarity: 'epic', maxLv: 5,
    desc: '止まった地点に半径{radius}mの敵を引き寄せ圧縮（ボス・大型の敵は吸い込みにくい）',
    radius: [3.55, 3.9, 4.25, 4.6, 4.95], // 引き寄せる半径(m)
    mul: [0.55, 0.7, 0.85, 1, 1.15], // 最後の圧縮ダメージ倍率
    bossPull: 0.05, // ボスが引き寄せられる強さ（1 = 普通の敵と同じ）
    bigPull: 0.25, // 重い敵・精鋭が引き寄せられる強さ
  },
  /** 跳弾：着弾後に別の敵へ跳ねる */
  bounce: {
    name: '跳弾', rarity: 'epic', maxLv: 5,
    desc: '着弾後、{range}m以内の別の敵へ {hops}回 跳ねて追撃（{mul}ダメージ）',
    hops: [2, 3, 4, 5, 6], // 跳ねる回数
    mul: 0.85, // 跳ねた時のダメージ倍率
    range: 7, // 跳ねられる距離(m)
  },
  /** レーザー砲台：一直線上の敵を全て貫通 */
  turret: {
    name: 'レーザー砲台', rarity: 'epic', maxLv: 5,
    desc: '{interval}秒ごとに砲台がレーザーを発射。直線上の敵を全て貫通（攻撃力×{mul}、ウェーブごとに威力+{growth}%）、当たった敵は{slowTime}秒間 {slow}%減速',
    interval: [3.7, 3.2, 2.7, 2.2, 1.7], // 発射間隔(秒)
    mul: [3.3, 4.1, 4.9, 5.7, 6.5], // ダメージ = 攻撃力 × これ
    width: 0.55, // レーザーの太さ(m)
    waveGrowth: 0.07, // ウェーブごとの威力アップ（0.05 = +5%）
    slow: 0.3, // 当たった敵の減速率
    slowTime: 5, // 減速の秒数
  },
  /** トゲの罠マス：自陣前の敵に毎秒ダメージ */
  thorns: {
    name: 'トゲの罠マス', rarity: 'rare', maxLv: 5,
    desc: '自陣から{range}m以内の敵に毎秒 攻撃力×{mul} のダメージ（ぬかるみマスと好相性）',
    dpsMul: [1.4, 2.3, 3, 3.8, 4.5], // 毎秒ダメージ = 攻撃力 × これ
    range: [4, 5, 6, 7, 8], // 自陣から何mまで
  },
  /** 呪いダイス：当たった敵は一定時間、全ての被ダメージUP */
  curse: {
    name: '呪いダイス', rarity: 'rare', maxLv: 5,
    desc: '当たった敵を{time}秒間呪い、全ての被ダメージ +{vuln}（雷撃・毒・レーザーと好相性）',
    vuln: [0.12, 0.16, 0.2, 0.25, 0.3], // 被ダメージ増加（0.2 = +20%）
    time: [3, 3.5, 4, 4.5, 5], // 呪いの秒数
  },
  /** 台風ダイス：止まった場所から敵の方へ台風が進み、押し戻しながら削る */
  typhoon: {
    name: '台風ダイス', rarity: 'epic', maxLv: 5,
    desc: '止まった場所から敵の方へ台風が進む（半径{radius}m・{time}秒）。敵を押し戻しながら毎秒{dps}ダメージ',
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
    name: '誘爆ダイス', rarity: 'rare', maxLv: 5,
    desc: 'ダイスで倒した敵が爆発し、周り（半径{radius}m）に最大HPの{pct}のダメージ',
    hpPct: [0.15, 0.2, 0.25, 0.3, 0.4], // 爆発ダメージ = 倒した敵の最大HP × これ
    radius: [2, 2.2, 2.4, 2.6, 3], // 爆発の半径(m)
  },
  /** 兵士ダイス：止まったダイスが兵士になって近くの敵を攻撃 */
  soldier: {
    name: '兵士ダイス', rarity: 'rare', maxLv: 5,
    desc: '止まったダイスが{time}秒間 青い兵士になり、近くの敵に魔法を撃つ（攻撃力×{mul}・持っているスキルの効果がランダムで付く・最大{max}体）。{witch}%で魔女の兵士になり、周りの敵に毎秒 毒ダメージと減速を与える',
    mul: [1, 1.25, 1.75, 2, 2.5], // 魔法1発のダメージ = 攻撃力 × これ
    time: [4, 5, 6, 7, 8], // 兵士がいる秒数
    interval: 0.7, // 魔法を撃つ間隔(秒)
    range: 6, // 魔法が届く距離(m)
    maxSoldiers: 12, // 同時にいられる最大数
    effectMul: 0.5, // 魔法に付くスキル効果の強さ（そのスキル本来の威力 × これ）
    witchChance: 0.06, // 魔女の兵士になる確率
    witchRange: 3, // 魔女の毒と減速が届く距離(m)
    witchDpsMul: 0.8, // 魔女の毒の毎秒ダメージ = 兵士1撃のダメージ × これ
    witchSlow: 0.35, // 魔女の減速（0.35 = 35%遅く）
  },
  /** 流星群：何回か投げるごとに隕石が降る */
  meteor: {
    name: '流星群', rarity: 'epic', maxLv: 5,
    desc: '{every}回投げるごとに隕石が{count}個、敵に降り注ぐ（攻撃力×{mul}）',
    every: [6, 5, 5, 4, 3], // 何投ごとに降るか
    count: [3, 3, 4, 4, 5], // 隕石の数
    mul: [2, 2.5, 3, 3.5, 4], // 1個のダメージ = 攻撃力 × これ
    radius: 1.8, // 爆発の半径(m)
    fallTime: 0.7, // 落ちてくるまでの秒数
  },
  /** 黄金の手：当たった敵を金に変え、被ダメージUP。その間に倒すとコインが増える */
  midas: {
    name: '黄金の手', rarity: 'rare', maxLv: 5,
    desc: 'ダメージを受けた敵（ダイス・スキルどちらでも）を{time}秒間 金に変える：受けるダメージ +{vuln}、その間に倒すとコイン +{gold}',
    vuln: [0.36, 0.45, 0.55, 0.65, 0.78], // 被ダメージ増加（0.1 = +10%）
    gold: [0.5, 0.75, 1, 1.25, 1.5], // 倒した時のコイン増加（1 = +100%）
    time: [5, 5.5, 6, 6.5, 7], // 金になっている秒数
  },
  /** 聖域の鐘：一定時間ごとに鐘が鳴り、ライフ回復＋自陣の近くの敵を押し戻してダメージ */
  sanctuary: {
    name: '聖域の鐘', rarity: 'epic', maxLv: 5,
    desc: '{every}秒ごとに鐘が鳴り、ライフを{heal}%回復。自陣から{range}m以内の敵を押し戻し、攻撃力×{mul}のダメージ（ウェーブごとに威力+{growth}%）',
    every: [5.5, 5, 4.5, 4, 3.5], // 鐘が鳴る間隔(秒)
    heal: [4, 5, 6, 7, 8], // 回復量（最大ライフの%）
    range: [10, 11, 12, 13, 14], // 自陣から何mまで届くか
    mul: [10, 14, 18, 23, 28], // ダメージ = 攻撃力 × これ
    push: 6, // 押し戻す距離(m)（ボスは半分）
    growth: 10, // ウェーブごとの威力 +%
  },
  // ── 刻印ゲージで解放されるスキル（config/endgame.ts の GAUGE_UNLOCKS）──
  /** 鎖の呪縛：当たった敵を短い時間その場に縛りつける */
  shackle: {
    name: '鎖の呪縛', rarity: 'rare', maxLv: 5,
    desc: 'ダメージを受けた敵（ダイス・スキルどちらでも）を{time}秒間 鎖で縛り、移動も攻撃もできなくする（ボスは{boss}秒）。鎖が解けてから{cd}秒間は縛られない',
    time: [1.8, 2.2, 2.6, 3, 3.5], // 縛る秒数
    bossMul: 0.5, // ボスを縛る時間の倍率
    cooldown: 1.5, // 同じ敵をもう一度縛れるまでの秒数
  },
  /** 影分身：投げるたびに確率で影のダイスがもう1個飛ぶ */
  shadow: {
    name: '影分身', rarity: 'epic', maxLv: 5,
    desc: '投げるたびに{chance}の確率で影のダイスがもう1個飛ぶ（威力 {mul}）',
    chance: [0.55, 0.65, 0.75, 0.85, 1], // 影が出る確率
    mul: [1.1, 1.25, 1.4, 1.55, 1.75], // 影のダイスの威力
  },
  /** 反射の鏡：敵の弾を確率で跳ね返す */
  mirror: {
    name: '反射の鏡', rarity: 'rare', maxLv: 5,
    desc: '敵の弾を{chance}の確率で跳ね返し、撃った敵に 攻撃力×{mul} のダメージ（跳ね返した弾は自陣に当たらない）。自陣を叩いている敵にも毎秒 攻撃力×{melee} の反撃（ウェーブごとに威力+{growth}%）',
    chance: [0.45, 0.55, 0.65, 0.75, 0.85], // 跳ね返す確率
    mul: [10, 14, 18, 22, 27], // 跳ね返したダメージ = 攻撃力 × これ
    melee: [8, 12, 16, 20, 25], // 自陣を叩いている敵への毎秒ダメージ = 攻撃力 × これ
    growth: 10, // ウェーブごとの威力 +%
  },
};

export const EVOS = {
  /** ミダス王の宝庫（黄金の手 + 強欲） */
  goldrush: {
    name: 'ミダス王の宝庫',
    desc: '【進化】金の敵の被ダメージ増加×{vuln}。金の敵を倒すと金貨が弾け、半径{radius}mに最大HPの{pct}%のダメージ',
    vulnMul: 1.25, radius: 4, burstPct: 25,
  },
  /** 大聖堂の鐘（聖域の鐘 + お守り） */
  cathedral: {
    name: '大聖堂の鐘',
    desc: '【進化】鐘の間隔×{every}・届く距離+{range}m。鐘の音で敵を{stun}秒 動けなくする',
    everyMul: 0.5, extraRange: 5, stun: 2,
  },
  /** 冥府の鎖（鎖の呪縛 + ぬかるみマス） */
  hellchain: {
    name: '冥府の鎖',
    desc: '【進化】縛られた敵の被ダメージ +{vuln}%。縛った時、{range}m以内の敵{n}体にも鎖が飛ぶ',
    vulnPct: 100, extra: 4, range: 7,
  },
  /** 千の影（影分身 + マルチスロー） */
  phantom: {
    name: '千の影',
    desc: '【進化】影のダイスが必ず{n}個飛び、威力{mul}%。さらに影分身の確率でもう1個',
    always: 2, dmgMul: 1.3,
  },
  /** 鏡の城（反射の鏡 + 水際の守り） */
  mirrorcastle: {
    name: '鏡の城',
    desc: '【進化】敵の弾を必ず跳ね返す。跳ね返した弾は爆発し、半径{radius}mに{mul}倍のダメージ',
    radius: 3, dmgMul: 2,
  },
  /** 雷神の裁き（雷撃 + 早撃ち） */
  thunder: {
    name: '雷神の裁き',
    desc: '【進化】雷撃の連鎖数+{targets}・射程+{range}m、着弾時にも落雷',
    extraTargets: 5, extraRange: 3, landingBoltMul: 0.6,
  },
  /** メテオダイス（爆裂 + 巨大化） */
  meteor: {
    name: 'メテオダイス',
    desc: '【進化】爆発の範囲+{radius}m・威力×{mul}、跡地が燃える',
    extraRadius: 1.5, dmgMul: 2, fireLv: 3,
  },
  /** 絶対零度（氷結 + ライフアップ）：必ず凍結 */
  zero: {
    name: '絶対零度',
    desc: '【進化】当たった敵を必ず凍結、凍結中の敵は被ダメージ×{mul}',
    frozenDmgMul: 1.5, freezeTime: 1.2,
  },
  /** 無限分裂（分裂 + マルチスロー） */
  mitosis: {
    name: '無限分裂',
    desc: '【進化】小ダイスが+{extra}個、さらにもう一度{split}個に分裂し威力×{mul}。小ダイスが止まると小さな衝撃波',
    extraDice: 1, dmgMul: 1.5, secondSplit: 2, shockRadius: 1.5, shockMul: 0.6,
  },
  /** ジャックポット（ゾロ目 + イカサマ）：コイン = (goldBase + ウェーブ) × goldMul × コイン倍率 */
  jackpot: {
    name: 'ジャックポット',
    desc: '【進化】ペアが3つ揃い扱いに。揃った衝撃波が敵に当たるとコイン獲得',
    goldBase: 3,
    goldMul: 0.75, // コインの量の倍率（1 = 以前と同じ、0.75 = 25%少なめ）
  },
  /** ブラックホール（重力 + ガラスの大砲） */
  blackhole: {
    name: 'ブラックホール',
    desc: '【進化】重力の範囲×{mul}・ダメージ×{dmg}、吸い込んだ敵に継続ダメージ（ボス・大型の敵は吸い込みにくい）',
    radiusMul: 1.4, duration: 1.4, dpsMul: 0.9, dmgMul: 1.6, // dmgMul: 重力ダイスの圧縮ダメージと継続ダメージの倍率
  },
  /** 茨の要塞（トゲ + お守り） */
  fortress: {
    name: '茨の要塞',
    desc: '【進化】トゲの罠の範囲+{range}m・威力×{mul}、罠の中の敵は{slow}減速',
    extraRange: 4, dmgMul: 2, slow: 0.3,
  },
  /** 煉獄（火炎 + ぬかるみマス） */
  inferno: {
    name: '煉獄',
    desc: '【進化】炎の範囲×{radius}・持続×{dur}・威力×{mul}{side}',
    side: '、さらに炎が左右に燃え広がる', // 条件付きの文（desc の {side} に入る）
    radiusMul: 1.5, durationMul: 2, dmgMul: 1.5, sideFlames: true,
  },
  /** 疫病（毒 + リジェネ） */
  plague: {
    name: '疫病',
    desc: '【進化】毒の最大スタック+{stacks}・威力×{mul}、倒すと周囲{count}体に必ず感染',
    extraStacks: 5, dmgMul: 1.5, spreadCount: 4, spreadRange: 4.5,
  },
  /** ピンボール（跳弾 + 重量級）：跳ねても威力が落ちない */
  pinball: {
    name: 'ピンボール',
    desc: '【進化】跳ねる回数+{hops}・跳ねる距離+{range}m、跳ねても威力が落ちない',
    extraHops: 4, extraRange: 3,
  },
  /** メガレーザー（レーザー + 大きなポーチ） */
  megalaser: {
    name: 'メガレーザー',
    desc: '【進化】レーザーの発射間隔×{interval}・太さ×{width}・威力×{mul}',
    intervalMul: 0.5, widthMul: 2, dmgMul: 1.5,
  },
  /** 死の宣告（呪い + 巨人殺し）：ボス・精鋭への呪いの効果が倍 */
  doom: {
    name: '死の宣告',
    desc: '【進化】ボス・精鋭への呪いの効果×{mul}、呪いの時間+{time}秒',
    bigMul: 2, extraTime: 2,
  },
  /** 大嵐（台風 + 遠当て） */
  storm: {
    name: '大嵐',
    desc: '【進化】台風の大きさ×{radius}・時間×{time}・押し戻し×{push}・威力×{mul}',
    radiusMul: 1.5, timeMul: 1.5, pushMul: 1.5, dmgMul: 1.5,
  },
  /** 連鎖爆破（誘爆 + 魔力増幅）：誘爆がさらに誘爆を呼ぶ */
  chainblast: {
    name: '連鎖爆破',
    desc: '【進化】誘爆で倒した敵もさらに誘爆する（最大{depth}連鎖）、爆発の範囲+{radius}m',
    maxDepth: 4, extraRadius: 1,
  },
  /** ダイス軍団（兵士 + 水際の守り） */
  army: {
    name: 'ダイス軍団',
    desc: '【進化】1個のダイスから兵士が{per}体、いる時間×{time}・威力×{mul}（最大{max}体）',
    perDie: 2, timeMul: 1.5, dmgMul: 1.3, maxSoldiers: 24,
  },
  /** 天変地異（流星群 + 会心の六） */
  cataclysm: {
    name: '天変地異',
    desc: '【進化】隕石の数×{count}・爆発の範囲+{radius}m',
    countMul: 2, extraRadius: 1,
  },
  /** 三元素の極み（火炎 Lv5 + 雷撃 Lv5 + 氷結 Lv5）：3つの元素がひとつに */
  trinity: {
    name: '三元素の極み',
    desc: '【進化】雷撃・炎の威力×{mul}。止まったダイスが元素の大爆発を起こす（半径{radius}m・{burst}ダメージ）。巻き込んだ敵は{freeze}秒凍りつき、炎と雷に包まれる',
    dmgMul: 2, // 雷撃のダメージ・炎の毎秒ダメージの倍率
    radius: 3, // 大爆発の半径(m)
    burstMul: 1.5, // 大爆発のダメージ = ダイスのダメージ × これ
    freezeTime: 2, // 凍りつく秒数（ボスは凍らない）
  },
};

export const STATS = {
  power: {
    name: '研がれた角', rarity: 'common', maxLv: 8,
    desc: '攻撃力 +{atk}%（合計 +{total}%）',
    atkPct: 25, // 攻撃力 +%
  },
  reload: {
    name: '早撃ち', rarity: 'common', maxLv: 6,
    desc: 'ダイス装填速度 +{reload}%（合計 +{total}%）',
    reloadPct: 15, // 装填速度 +%
  },
  stock: {
    name: '大きなポーチ', rarity: 'common', maxLv: 4,
    desc: 'ダイスの最大ストック +{stock}、装填速度 +{reload}%（合計 ストック+{totalStock}・装填+{totalReload}%）',
    stock: 1, reloadPct: 5, // 最大ストック + / 装填速度 +%
  },
  size: {
    name: '巨大化', rarity: 'common', maxLv: 5,
    desc: 'ダイスの大きさ +{size}%・ダメージ +{atk}%（合計 +{totalSize}%・+{totalAtk}%）',
    sizePct: 20, atkPct: 10, // 大きさ +% / ダメージ +%
  },
  pierce: {
    name: '重量級', rarity: 'common', maxLv: 5,
    desc: '貫通 +{pierce}、転がる距離 +{dist}%、転がりダメージ +{dmg}%（合計 貫通+{totalPierce}・距離+{totalDist}%・+{totalDmg}%）。重い敵には残り貫通ぶん大ダメージ',
    pierce: 1, rollDistPct: 25, rollDmgPct: 15, // 貫通 + / 転がる距離 +% / 転がりダメージ +%
  },
  wall: {
    name: 'ライフアップ', rarity: 'common', maxLv: 5,
    desc: '最大ライフ +{life}%（合計 +{total}%、取得時に回復）',
    lifePct: 40, healPct: 30, // 最大ライフ +% / 取得時に最大ライフの%回復
  },
  regen: {
    name: 'リジェネ', rarity: 'common', maxLv: 5,
    desc: 'ライフが毎秒 最大ライフの{regen}% 回復',
    regenPct: 0.8, // 毎秒 最大ライフの%回復
  },
  armor: {
    name: 'お守り', rarity: 'common', maxLv: 4,
    desc: '自陣に入られた時のライフ減少 -{reduce}%（合計 -{total}%）',
    reducePct: 10, // ライフ減少 -%（重ねると掛け算）
  },
  xp: {
    name: '学習', rarity: 'common', maxLv: 3,
    desc: '獲得経験値 +{xp}%（合計 +{total}%）',
    xpPct: 20, // 経験値 +%
  },
  greed: {
    name: '強欲', rarity: 'common', maxLv: 3,
    desc: '獲得コイン +{gold}%（合計 +{total}%）',
    goldPct: 30, // コイン +%
  },
  loaded: {
    name: 'イカサマ', rarity: 'rare', maxLv: 3,
    desc: '最低出目 +{min}（{from}〜6が出る）',
    minFace: 1, // 最低出目 +
  },
  multi: {
    name: 'マルチスロー', rarity: 'epic', maxLv: 2,
    desc: '1回の投擲でダイス +{dice}個（合計 +{total}個）',
    dice: 1, // 1投の個数 +
  },
  six: {
    name: '会心の六', rarity: 'rare', maxLv: 4,
    desc: '出目6のダメージ ×{mul}',
    sixMulPct: 60, // 出目6のダメージ +%（×(1+0.6×Lv)）
  },
  snake: {
    name: '1の逆襲', rarity: 'rare', maxLv: 3,
    desc: '出目1のダメージが ×{mul}（イカサマと相性最悪）',
    base: 5, perLv: 3, // 出目1のダメージ ×(base + perLv×Lv)
  },
  moat: {
    name: 'ぬかるみマス', rarity: 'rare', maxLv: 3,
    desc: '自陣から{range}マス(m)以内の敵の移動速度 -{slow}%',
    slowPct: 25, maxSlowPct: 75, range: 8, // 減速 +%（最大）/ 自陣から何mまで
  },
  luck: {
    name: '四つ葉', rarity: 'rare', maxLv: 3,
    desc: 'レアカードが出やすくなる（幸運+{luck}）、コイン +{gold}%',
    luck: 2, goldPct: 10, // 幸運 + / コイン +%
  },
  slayer: {
    name: '巨人殺し', rarity: 'rare', maxLv: 4,
    desc: 'ボス・精鋭へのダメージ +{dmg}%（合計 +{total}%）',
    dmgPct: 25, // ボス・精鋭へのダメージ +%
  },
  vampire: {
    name: '吸血の刻印', rarity: 'epic', maxLv: 2,
    desc: '与えたダメージの{heal}%ぶんライフを回復（毎秒 最大ライフの{cap}%まで）',
    healPct: 1.5, capBasePct: 1, capPerLvPct: 1, // 与ダメの%回復 / 毎秒の回復上限（最大ライフの base+perLv×Lv %）
  },
  shieldbreak: {
    name: 'シールド砕き', rarity: 'common', maxLv: 5,
    desc: '敵のシールドへのダメージ +{dmg}%（合計 +{total}%）',
    dmgPct: 15, // シールドへのダメージ +%
  },
  farshot: {
    name: '遠当て', rarity: 'common', maxLv: 5,
    desc: '自陣から{range}mより遠くの敵へのダメージ +{dmg}%（合計 +{total}%）',
    dmgPct: 15, fromM: 20, // 自陣から fromM m より遠い敵へのダメージ +%
  },
  closeguard: {
    name: '水際の守り', rarity: 'common', maxLv: 5,
    desc: '自陣から{range}m以内の敵へのダメージ +{dmg}%（合計 +{total}%）',
    dmgPct: 15, withinM: 12, // 自陣から withinM m 以内の敵へのダメージ +%
  },
  amplify: {
    name: '魔力増幅', rarity: 'rare', maxLv: 5,
    desc: '雷撃・爆発・炎・毒・ブラックホール・台風などスキルの効果ダメージ +{dmg}%（合計 +{total}%）',
    dmgPct: 5, // スキルの効果ダメージ +%（雷撃・爆発・炎・毒・衝撃波・重力/ブラックホール・台風/大嵐・レーザー・トゲ・分裂・跳弾・誘爆・兵士・流星）
  },
  glass: {
    name: 'ガラスの大砲', rarity: 'epic', maxLv: 1,
    desc: '攻撃力 +{atk}%、ただし最大ライフ -{life}%',
    atkPct: 70, lifeLossPct: 40, // 攻撃力 +% / 最大ライフ -%
  },
  crit: {
    name: '会心', rarity: 'rare', maxLv: 5,
    desc: 'ダイスの攻撃が{chance}%の確率で会心（ダメージ×{mul}）',
    chancePct: 5, mul: 2, // ダイスの攻撃が chancePct% の確率で mul 倍
  },
  adversity: {
    name: '逆境', rarity: 'rare', maxLv: 3,
    desc: 'ライフが{life}%以下の時、与えるダメージ +{dmg}%',
    lifeBelowPct: 30, dmgPct: 30, // ライフが lifeBelowPct% 以下の時 与ダメージ +%
  },
  antiair: {
    name: '対空', rarity: 'common', maxLv: 5,
    desc: '飛行の敵へのダメージ +{dmg}%（合計 +{total}%）',
    dmgPct: 10, // 飛行の敵へのダメージ +%
  },
  armorpierce: {
    name: '鎧通し', rarity: 'rare', maxLv: 4,
    desc: '敵の装甲（ダメージ軽減）を{ignore}%無視する',
    ignorePct: 25, // 敵の装甲（ダメージ軽減）を % 無視
  },
  // ── 刻印ゲージで解放される強化カード ──
  brand: {
    name: '刻印の力', rarity: 'rare', maxLv: 3,
    desc: 'このランの刻印1ptごとに攻撃力 +{per}%。刻印をつけている時だけ出る',
    perPtPct: [1.5, 2.5, 3.5], // Lv1〜3 の、刻印1ptあたりの攻撃力 +%
  },
  dexterity: {
    name: '熟練の手', rarity: 'common', maxLv: 5,
    desc: '装填速度 +{reload}%・会心率 +{crit}%（合計 +{totalReload}%・+{totalCrit}%）',
    reloadPct: 6, critPct: 2, // 1枚ごとの 装填速度 +% / 会心率 +%
  },
  fortune: {
    name: '金運', rarity: 'rare', maxLv: 3,
    desc: '獲得コイン +{gold}%・幸運 +{luck}（合計 +{totalGold}%）',
    goldPct: 15, luck: 1, // 1枚ごとの コイン +% / 幸運 +
  },
  hyena: {
    name: 'ハイエナ', rarity: 'epic', maxLv: 2,
    desc: '精鋭（宝箱持ち）の出現率 +{elite}%、宝箱の選択肢 +{choices}',
    eliteChancePct: 50, chestChoices: 1, // 精鋭の出現率 +% / 宝箱の選択肢 +
  },
};

/** レベルアップで出る道具（ライフ回復・コイン） */
export const ITEMS = {
  u_heal: { name: 'ポーション', desc: 'ライフを最大ライフの{heal}%回復', healPct: 40 }, // healPct: 回復量（最大ライフの%）
  u_gold: { name: '金貨袋', desc: 'コインを獲得（ウェーブに応じて増加）' },
};

/**
 * ■ 図鑑の並び順（CODEX_ORDER）
 *   図鑑の「スキル」「強化カード」「進化」に並ぶ順番。ここに書いた順に上から並ぶ（カードの名前は右のコメント）。
 *   書き忘れたカードは、書いたカードの後ろに元の順番で並ぶ。存在しない名前は無視される。
 *   gaugeLast : true なら、刻印ゲージで解放されるカード（config/endgame.ts の GAUGE_UNLOCKS）は
 *               どこに書いても最後にまとめて並ぶ（ゲージで解放される順）。false ならここに書いた位置に並ぶ。
 */
export const CODEX_ORDER: { skill: string[]; stat: string[]; evo: string[]; gaugeLast: boolean } = {
  gaugeLast: true,
  skill: [
    'lightning', // 雷撃ダイス
    'frost', // 氷結ダイス
    'fire', // 火炎ダイス
    'poison', // 毒ダイス
    'explosion', // 爆裂ダイス
    'split', // 分裂ダイス
    'combo', // ゾロ目
    'bounce', // 跳弾
    'thorns', // トゲの罠マス
    'turret', // レーザー砲台
    'curse', // 呪いダイス
    'chain', // 誘爆ダイス
    'gravity', // 重力ダイス
    'typhoon', // 台風ダイス
    'soldier', // 兵士ダイス
    'meteor', // 流星群
    'midas', // 黄金の手
    'sanctuary', // 聖域の鐘
    'shackle', // 鎖の呪縛（刻印ゲージ）
    'shadow', // 影分身（刻印ゲージ）
    'mirror', // 反射の鏡（刻印ゲージ）
  ],
  stat: [
    'power', // 研がれた角
    'reload', // 早撃ち
    'stock', // 大きなポーチ
    'size', // 巨大化
    'pierce', // 重量級
    'multi', // マルチスロー
    'wall', // ライフアップ
    'regen', // リジェネ
    'armor', // お守り
    'vampire', // 吸血の刻印
    'xp', // 学習
    'greed', // 強欲
    'luck', // 四つ葉
    'loaded', // イカサマ
    'six', // 会心の六
    'snake', // 1の逆襲
    'crit', // 会心
    'slayer', // 巨人殺し
    'shieldbreak', // シールド砕き
    'armorpierce', // 鎧通し
    'antiair', // 対空
    'farshot', // 遠当て
    'closeguard', // 水際の守り
    'moat', // ぬかるみマス
    'amplify', // 魔力増幅
    'adversity', // 逆境
    'hyena', // ハイエナ
    'glass', // ガラスの大砲
    'brand', // 刻印の力（刻印ゲージ）
    'dexterity', // 熟練の手（刻印ゲージ）
    'fortune', // 金運（刻印ゲージ）
  ],
  evo: [
    'evo_thunder', // 雷神の裁き
    'evo_zero', // 絶対零度
    'evo_inferno', // 煉獄
    'evo_plague', // 疫病
    'evo_meteor', // メテオダイス
    'evo_mitosis', // 無限分裂
    'evo_jackpot', // ジャックポット
    'evo_pinball', // ピンボール
    'evo_fortress', // 茨の要塞
    'evo_megalaser', // メガレーザー
    'evo_doom', // 死の宣告
    'evo_chainblast', // 連鎖爆破
    'evo_blackhole', // ブラックホール
    'evo_storm', // 大嵐
    'evo_army', // ダイス軍団
    'evo_cataclysm', // 天変地異
    'evo_trinity', // 三元素の極み
    'evo_goldrush', // ミダス王の宝庫（刻印ゲージ）
    'evo_cathedral', // 大聖堂の鐘（刻印ゲージ）
    'evo_hellchain', // 冥府の鎖（刻印ゲージ）
    'evo_phantom', // 千の影（刻印ゲージ）
    'evo_mirrorcastle', // 鏡の城（刻印ゲージ）
  ],
};

/**
 * ■ カードのタグ（CARD_TAGS）… レベルアップのカードなどに出る「スキル」「強化」「進化」「NEW」「Lv1→2」「相性◎」の札
 *   cardSize : レベルアップのカードの上の文字の大きさ（px）
 *   size     : 図鑑・英雄の選択・研究などその他の画面の文字の大きさ（px）
 *   weight   : 文字の太さ（400 普通 〜 900 極太）
 *   colors   : [背景の色, 文字の色]。背景を 'transparent' にすると札ではなく文字だけになる
 */
export const CARD_TAGS: { cardSize: number; size: number; weight: number; colors: Record<'skill' | 'stat' | 'evo' | 'new' | 'lv' | 'synergy' | 'evoHint', [string, string]> } = {
  cardSize: 9.5,
  size: 10,
  weight: 800,
  colors: {
    skill: ['#2a6f97', '#ffffff'], // スキル
    stat: ['#6c584c', '#ffffff'], // 強化
    evo: ['#e2a634', '#140d08'], // 進化
    new: ['#ef476f', '#ffffff'], // NEW（初めて取るカード）
    lv: ['transparent', '#b5541d'], // Lv1→2
    synergy: ['#cdeee2', '#0b7a55'], // 相性◎
    evoHint: ['#ffe7b0', '#8a4f00'], // 進化に必要
  },
};
