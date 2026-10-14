/**
 * ═════════════════════════════════════════════════════════════════
 *  画面の文字の設定ファイル（タイトル・タブ・ボタン・設定・一時停止・結果・日替わり などの文字はここで変更）
 * ═════════════════════════════════════════════════════════════════
 *
 * ■ 書き方
 *   'ゲーム開始' のように '' の中の文字を書き換えるだけで、その場所の表示が変わる。
 *   キーの名前（左側の start: など）は変えないこと。
 *
 * ■ {○○} の部分（例：'{n}日連続'、'危険度 {n}'）
 *   ゲーム中の数字や名前が自動で入る。消したり名前を変えたりしないこと（位置は動かしてよい）。
 *
 * ■ 太字・色
 *   <b>…</b> と書いてある所はそのまま残す（太字になる。遊び方などは白、<gold>…</gold> は金色の太字）。
 *   数字に色を付ける印（[#ff4444] など。config/cards.ts の TEXT_COLORS 参照）は、
 *   もともと説明文に色が付く場所（刻印・恩恵・カードなどの説明文）でしか効かない。この画面の文字では使えない。
 *
 * ■ 場所が分かりにくいものには、右に // で「どこに出るか」を書いてある。
 *
 * ■ 後半の toast（お知らせ）・confirm（確認の窓）・banner（ウェーブ開始などの見出し）・hud（ゲーム中）・
 *   popup（敵の上の文字）・req（解放条件）・stage（ステージ名）・season・misc（タブ名・時間の書き方・バッジの段階名）・
 *   debugInfo / debugBar（開発者モード）はゲーム中や画面の外に出る文字。
 *
 * カード・敵・ダイス・実績・刻印・恩恵・シーズンの名前や説明はそれぞれの設定ファイル
 * （config/cards.ts・enemies.ts・balance.ts・achievements.ts・endgame.ts・seasons.ts）にある。
 */

export const TEXT = {
  /** いろいろな画面で使う言葉 */
  common: {
    close: '閉じる', // 設定の閉じるボタン・閉じるボタン（×）の読み上げ名
    back: '戻る', // 図鑑ページの × ボタンの読み上げ名
    backToGame: 'ゲームに戻る', // 開発者モードの画面の下のボタン
    sep: '・', // 名前を並べる時の区切り（出現する敵・ステージ名など）
    sepWide: ' ・ ', // 前後に空白のある区切り（結果画面の見出しの下・実績のバッジの説明欄）
    rank: 'ランク{n}', // 刻印のランク（日替わり・一時停止）
    researchUnlock: '研究で解放', // まだ持っていないダイス・カード
    none: 'なし',
  },

  /** タイトル画面（上の部分・ロゴ） */
  title: {
    version: '0.1.1012-01', // バージョン（タイトルの遊び方の下・設定のセーブデータ削除の下に出る）
    versionLabel: 'V.{v}', // {v} に version が入る
    betaShow: true, // true = タイトルのコインの横に「ベータ版」を出す / false = 出さない（開発者モードの時は DEBUG がその下に並ぶ）
    beta: 'ベータ版',
    logo: 'ダイスボード',
    logoSub: 'DICE BOARD DEFENSE', // ロゴの下の小さい文字
    editCoins: 'ゴールドを編集', // ゴールド編集モードのコインのボタンの読み上げ名
    edit: '編集', // ゴールド編集モードのコインの横の文字
    settings: '設定', // 右上の歯車ボタンの読み上げ名
  },

  /** 下のタブ（実績タブの名前は config/achievements.ts の ACHIEVEMENT_TEXT.tabName） */
  tabs: {
    play: 'プレイ',
    upgrade: '強化',
    research: '研究',
    codex: '図鑑',
  },

  /** カードの種類の札 */
  tags: {
    skill: 'スキル',
    stat: '強化',
    evo: '進化',
    dice: 'ダイス', // 研究タブのダイスの札
  },

  /** プレイタブ */
  play: {
    modeNormal: '通常', // モード切り替えのボタン
    modeEndless: 'エンドレス',
    modeDaily: '日替わり',
    bestEndless: 'エンドレス最高', // 上の記録欄
    bestClear: '最高クリア',
    clearMark: 'CLEAR', // 最高クリアの欄（その難易度をクリア済みの時）
    runs: 'プレイ回数',
    kills: '総撃破',
    startEndless: 'エンドレス開始',
    start: 'ゲーム開始',
    dice: 'ダイス', // ダイスの選択欄
    diceNotOwned: '（未所持）',
    difficulty: '難易度',
    unlockCost: '（{cost}）', // 持っていないダイスの「研究で解放」の後ろ（{cost} = コインのアイコンと値段）
    unlockCostReq: '（{cost}・{req}）', // まだ研究できないダイス（{req} = 研究の条件）
    researchable: '研究可能', // 研究の条件の文の最後（例：ウェーブ10クリアで研究可能）
    endlessTitle: 'エンドレス：魔界の盤',
    endlessDesc: '危険度5の強さからウェーブが無限に続き、敵はどんどん強くなる。10ウェーブごとにボス、30ウェーブごとに魔王。',
    nextGoal: '次の目標：', // 次の目標の欄
    nextGoalWave: 'ウェーブ{n}クリア',
    nextGoalReward: '初回報酬',
    howToTitle: '遊び方',
    /** 遊び方の各行（<b>…</b> は白い太字、<gold>…</gold> は金色の太字。行を増やしてもよい） */
    howTo: [
      '・狙いたい場所を<b>タップ</b>するとサイコロを投擲。出目×攻撃力のダメージ！',
      '・着弾したサイコロは奥へ転がり敵をなぎ倒す。群れの少し<b>手前</b>に落とすと一網打尽！',
      '・飛んでいる途中でも敵の体に当たればヒット！硬い敵やボスには<b>直撃</b>を狙おう（ダメージ2倍）。',
      '・敵の駒が手前の金色の<b>自陣</b>に入ると<b>ライフ</b>が減る。0でゲームオーバー。',
      '・レベルアップでスキルを選んでビルドを作ろう。',
      '・倒れても<gold>コイン</gold>は持ち帰れる。強化と研究でどんどん強くなろう！',
    ],
  },

  /** 難易度（危険度）の表示と説明 */
  threat: {
    normal: '通常', // 危険度0
    level: '危険度 {n}',
    stage: 'ステージ：{name}',
    normalDesc: '30ウェーブを守り抜け。クリアで「危険度」と新しいステージが解放される。', // 危険度0の説明
    foes: '（出現：{foes}）', // ステージ名の後ろ
    stats: '敵HP ×{hp}・攻撃/速度UP ／ コイン ×{gold}',
  },

  /** 刻印（プレイタブの刻印の欄） */
  heat: {
    recordNone: 'この危険度の刻印クリア記録：なし', // 難易度の説明の下
    record: 'この危険度の刻印クリア記録：',
    title: '刻印',
    coinBonus: 'コイン +{n}%',
    hint: '自分で難しくして報酬アップ', // 刻印を付けていない時
    about: '付けた刻印の合計ポイントが多いほど獲得コインが増える。刻印をつけてクリアするとその分が<b>刻印ゲージ</b>に加わり、ゲージが貯まると新しいスキル・ダイス・強化が手に入る。同じ危険度は最高記録しか数えないので、いろいろな危険度で記録を伸ばそう。日替わりの試練のクリアでも +{n}。', // 刻印の欄を開いた時の説明
    clearAll: 'すべて外す',
  },

  /** 刻印ゲージ */
  gauge: {
    title: '刻印ゲージ',
    next: '次：{name}（{at}）',
    allDone: 'すべて解放！',
    tick: '{at}：{name}', // ゲージの目盛りに指を置いた時の文字
    kindUpgrade: '{name}（永久強化）', // 報酬の名前
    kindEvo: '（進化）',
    kindSkill: '（スキル）',
    kindStat: '（強化カード）',
    endless: 'エンドレスでは刻印ゲージは増えない（コインのボーナスのみ）', // ゲージの下の予想
    gain: 'この刻印（{pts}pt）で{threat}をクリアすると {gain}（{now} → {proj}）',
    gainItems: '：{items}を獲得',
    gainUntilNext: '：次の報酬まであと{n}',
    noGain: '{threat}の記録は{best}pt。{need}pt以上でクリアするとゲージが増える',
    howTo: '刻印をつけてクリアするとゲージが増える（{threat}の記録：{best}pt）',
    listTitle: '刻印ゲージの報酬',
    listSoon: 'この刻印でクリアすると獲得',
  },

  /** 日替わりの試練 */
  daily: {
    weekdays: ['日', '月', '火', '水', '木', '金', '土'], // 日曜日から順に
    today: '今日', // 連続日数の週の表示
    date: '{date}（{week}）', // 日付
    seasonSuffix: ' ・ {name}', // 日付の後ろのシーズン名
    title: '今日の試練', // 記念日でない日の名前
    timer: '次の試練まで',
    cleared: 'クリア済み',
    streak: '日連続',
    tileStage: 'ステージ',
    tileDice: 'ダイス',
    seasonStyle: ' ・ {name}仕様', // ステージの欄
    owned: '所持',
    notOwned: '未所持でも使える',
    bad: '刻印（不利）',
    good: '恩恵（有利）',
    stageStats: '敵HP {hp} ・ 攻撃/速度UP ／ コイン {gold}', // ステージをタップした時の説明
    foes: '出現する敵',
    commonFoes: '＋共通の敵',
    bosses: 'ボス',
    bossesAny: 'ボス（いずれか）', // 混ざったステージ
    lord: '魔王', // 最後のボスの名前が見つからない時
    doneReward: '今日の報酬は受け取り済み。',
    doneNext: '明日も続けると {n}日連続ボーナス',
    firstClear: '初クリア報酬',
    streakBonus: '連続ボーナス +{n}%',
    gauge: '刻印ゲージ +{n}',
    retry: 'もう一度挑む',
    go: '今日の試練に挑む',
    tomorrow: '明日', // 次の記念日の試練のお知らせ
    inDays: 'あと{n}日',
    teaser: '{when}：{name}{season}',
    teaserSeason: '（{name}）',
    best: '最長',
    bestValue: '{n}日',
    clears: '試練クリア',
    clearsValue: '{n}回',
    about: '毎日変更されるダイスに刻印（不利）と恩恵（有利）が付く特別ルール。<b>日替わりの試練ではいつも獲得経験値 +{xp}%</b>。持っていないダイスでも挑戦できる。0時に新しい試練になり、毎日続けてクリアすると報酬が増える（最大{n}日分）。特定の日には特別な試練が待っている。', // 一番下の説明（{xp} = config/endgame.ts の DAILY.xpBonus）
  },

  /** 実績タブ（ほとんどの文字は config/achievements.ts の ACHIEVEMENT_TEXT） */
  achieve: {
    hiddenName: '？？？', // まだ手に入れていない隠しバッジの名前
    hiddenDesc: '隠し実績。',
  },

  /** 強化タブ */
  upgrade: {
    attack: '攻撃', // 見出し
    defense: 'ライフ',
    economy: '経済',
    tactics: '戦術',
    tip: '購入ボタンを<b>長押し</b>すると連続で購入できます', // 上の説明
    unlock: '解放', // 条件の文の最後（例：ウェーブ10クリアで解放）
    max: 'MAX', // 最大まで強化したボタン
  },

  /** 研究タブ */
  research: {
    about: '研究すると、そのカードがレベルアップの選択肢に<b>出現するようになります</b>。新しいダイスも研究で解放。（{done}/{total}）', // 上の説明
    all: 'すべて', // 絞り込みのボタン
    skill: 'スキル',
    stat: '強化',
    evo: '進化',
    dice: 'ダイス',
    open: '未研究',
    allDone: 'すべて研究済み！',
    done: '研究済み',
    doneBtn: '済', // 研究済みのボタン
  },

  /** 図鑑 */
  codex: {
    gaugeUnlock: '刻印ゲージ{n}で解放', // まだ持っていないカード
    groupSkill: 'スキル（枠を使う・最大Lv5）',
    groupStat: '強化カード',
    groupEvo: '進化（スキルLv5＋対応カードで宝箱に出現）',
    diceGauge: '（刻印ゲージ{n}で解放）', // まだ持っていないダイス
    diceResearch: '（研究で解放）',
    foeWhere: '（{stages}・W{wave}〜）', // 敵の説明の後ろ（出てくるステージ）
    foeWave: '（W{wave}〜）', // 全ステージに出る敵
    bossLord: '（全ステージ W30）',
    bossWhere: '（{stage} W{wave}）',
    evoRecipes: '進化レシピ',
    dice: 'ダイス',
    enemies: '敵',
    noMatch: '該当なし', // 絞り込みで敵が0の時
    filterAll: 'すべて',
    filterType: '種類',
    filterStage: 'ステージ',
    filterWave: 'ウェーブ',
    stageSuffix: 'の盤', // ステージの絞り込みボタンでは、ステージ名からこの文字を消して表示
    /** 敵の種類の絞り込み */
    types: { ground: '地上', flying: '飛行', ranged: '遠距離', special: '特殊能力', boss: 'ボス' },
    /** ウェーブの絞り込み（数字の範囲はコードで決まっている） */
    waves: { w1: 'W1〜5', w6: 'W6〜10', w11: 'W11〜20', w21: 'W21〜30' },
    page: '図鑑', // 一時停止から開いた図鑑の見出し
    backToPause: '一時停止メニューに戻る',
  },

  /** 英雄の選択（最初のスキル選び） */
  hero: {
    title: '英雄の選択',
    pick: '最初に持っていくスキルを1つ選ぼう（{n}種類）',
    go: 'このスキルで始める',
  },

  /** レベルアップ・宝箱 */
  levelUp: {
    title: 'LEVEL UP!',
    chest: '宝箱！',
    startSub: '好きなスキルを1つ選んでゲームを始めよう',
    chestSub: '撃破報酬：強力なカードを1枚（進化の可能性あり）',
    levelSub: 'Lv {lv} ・ カードを1枚選択',
    banishSub: '除外するカードを選択',
    new: 'NEW', // 初めてのカードの札
    evoHint: '進化素材', // 進化に使うカードの札
    synergy: '相性◎',
    evoReq: '進化 ▶ {name}', // カードの下の進化の条件
    wasLv: '（前Lv：{prev}）', // 説明文が大きく変わる時の前のレベルの説明
    swipe: '◀ 左右にスライドで全部見られます ▶',
    holdBanish: '除外するカードを長押し',
    holdStart: 'カードを長押しで決定',
    hold: 'カード・リロール・除外は長押しで決定',
    hide: '非表示', // カードを隠して盤面を見るボタン
    reroll: 'リロール ({n})',
    banish: '除外 ({n})',
    banishStop: '除外をやめる',
    slots: 'スキル枠', // 下の能力の欄
    atk: '攻撃',
    reload: '装填',
    throws: '投擲数',
    pierce: '貫通',
  },

  /** 一時停止 */
  pause: {
    title: '一時停止',
    wave: 'ウェーブ',
    level: 'レベル',
    kills: '撃破',
    daily: '日替わりの試練（{name}）', // 刻印の欄の見出し
    heat: '刻印',
    heatPts: ' ・ {pts}pt（コイン +{n}%）',
    buff: '恩恵', // 恩恵の札
    noHeat: '刻印なし',
    build: '現在のビルド',
    banished: '除外したカード：',
    noCards: 'まだカードがありません',
    resume: '再開',
    codex: '図鑑（カード・敵・進化）',
    settings: '設定',
    retreat: 'ゲームを終える（コインは持ち帰り）',
  },

  /** 結果画面 */
  /** 称号（記念日の試練・プレゼントコードでもらえる） */
  titles: {
    header: '称号', // 実績の画面のバッジの下
    count: '{n}個', // 見出しの横
    none: 'まだ称号はありません。記念日の特別な試練をクリアしたり、プレゼントコードを入力すると手に入る。',
    hint: 'タップで付ける・外す（付けた称号はタイトルに表示される）',
    got: '{date} 入手', // 称号の下の小さい文字
    dailyReward: '称号『{name}』', // 日替わりの報酬欄（まだ持っていない時）
    dailyOwned: '称号『{name}』（入手済み）',
    resultNew: '称号『{name}』を手に入れた！', // 結果画面
    toastOn: '称号『{name}』を付けました',
    toastOff: '称号を外しました',
  },

  /** プレゼントコード（config/codes.ts） */
  gift: {
    button: 'プレゼントコードを入力', // 設定画面のボタン
    used: 'このコードはもう使われています',
    expired: 'このコードは期限切れです',
    coins: '{n}コイン',
    unlocked: '{names}が解放された',
    title: '称号『{name}』',
    got: '{items}を受け取った！', // message を書いていない時
  },

  /** 最終難易度（危険度20）を初めてクリアした時だけ出る大きな演出（2回目以降は出ない） */
  finale: {
    kicker: 'FINAL STAGE CLEAR', // 一番上の小さい文字
    title: '全危険度 制覇！',
    sub: '{stage}の魔物はすべて退けられた。盤上に永い平和が訪れる。',
    first: '初制覇', // 初めてクリアした時のハンコ
    time: 'プレイ時間',
    kills: '撃破数',
    heat: '刻印',
    heatNone: 'なし',
    next: 'まだ上を目指すなら、刻印をつけて挑もう',
    ok: '結果を見る',
  },

  result: {
    win: '全ウェーブ突破！',
    lose: 'ゲームオーバー',
    daily: '日替わりの試練（{name}）・', // 見出しの下の行
    endless: 'エンドレス',
    heat: ' ・ 刻印{n}',
    winSub: '全{n}ウェーブ突破',
    loseSub: 'ウェーブ {n} で力尽きた',
    newBest: '自己ベスト',
    reached: '到達',
    kills: '撃破',
    time: '時間',
    loot: '戦利品', // 報酬の内訳
    milestone: '初クリアボーナス（W{waves}）',
    firstClear: '初クリア報酬',
    clear: 'クリア報酬',
    heatBonus: '刻印ボーナス（{pts}pt ・ +{n}%）',
    dailyBonus: '日替わりの試練（{n}日連続）',
    newHeatBest: '{threat}の刻印記録を更新！（{pts}pt）', // 報酬の下のお知らせ
    gauge: '刻印ゲージ +{n}（{gauge}）',
    gaugeItem: '刻印ゲージの報酬：{name}が手に入った！',
    dailyDone: '今日の試練はクリア済み。また明日挑戦しよう',
    newThreat: '「危険度 {n}」{stage}が解放された！より強い敵とより多くのコインが待つ。',
    newThreatStage: '（{name}）',
    canResearch: '研究所で新しいカードを解放できます（{n}件）',
    researchable: '研究可能なカードがあります。コインを貯めて解放しよう',
    damage: 'ダメージ内訳',
    toHub: 'メニューに戻る',
    again: 'もう一度遊ぶ',
    /** ダメージ内訳の名前（開発者モードのダメージ表示でも使う） */
    sources: {
      impact: '着弾', roll: '転がり', hop: '跳弾', mini: '分裂', lightning: '雷撃', explosion: '爆発', fire: '炎',
      poison: '毒', thorns: '棘', shock: '衝撃波', gravity: '重力', turret: 'レーザー', typhoon: '台風', chain: '誘爆', soldier: '兵士', meteor: '流星', pit: '落とし穴', trinity: '三元素', bell: '聖域の鐘', mirror: '反射', gold: '金貨',
    } as Record<string, string>,
  },

  /** 設定 */
  settings: {
    title: '設定',
    sfx: '効果音',
    bgm: 'BGM',
    display: '表示の設定',
    displayOn: '{n}/4 ON', // 表示の設定でONになっている数
    shake: '画面の揺れ',
    numbers: 'ダメージ数値',
    faces: 'サイコロの目の表示',
    popups: '直撃・会心などの文字',
    quality: '高画質（影・パーティクル）',
    season: 'シーズン',
    seasonOn: '{name}（{day}）',
    seasonOff: 'OFF ・ 次は{name}（{day}）',
    seasonAuto: 'シーズンの自動切り替え',
    seasonAutoSub: 'シーズン日の{n}日前に自動でONになる',
    playTime: '総プレイ時間',
    playTimeValue: '{h}時間{m}分',
    debugOn: 'デバッグモード ON',
    coinDebugOn: 'ゴールド編集モード ON',
    off: 'OFFにする',
    reset: 'セーブデータを削除',
  },

  /** 開発者モード（デバッグ）でだけ出る文字 */
  debug: {
    tag: 'DEBUG', // タイトルのコインの横
    achReset: '未達成に戻す', // 実績の − ボタンの読み上げ名
    achForce: '達成にする',
    achForceAll: '全部達成にする',
    achResetAll: '全部無かったことに',
    gaugeMax: '刻印を全て入手（ゲージMAX）',
    gaugeReset: '無かったことに',
    dailyPrev: '◀ 前の日',
    dailyToday: '今日',
    dailyNext: '次の日 ▶',
    dailyDate: '日付を入力',
    upAll: 'すべて購入（MAX）',
    upReset: 'すべて無かったことに',
    unbuy: '1レベル戻す', // 強化の − ボタンの読み上げ名
    resAll: 'すべて研究する',
    resReset: 'すべて無かったことに',
    unresearch: '研究を取り消す', // 研究の − ボタンの読み上げ名
    cardsTitle: 'カードを自由に選択',
    cardsSkill: 'スキル',
    cardsEvo: '進化',
    cardsStat: '強化',
    metaTitle: 'タイトルの強化（デバッグ）',
    metaUpgrade: '強化',
    metaResearch: '研究',
    metaNote: '変更は今のゲームにもすぐ反映されます（ダイスの種類はそのまま）。−で取り消し。',
    spawnTitle: '敵を出現させる',
    spawnCommon: '共通',
    spawnBoss: 'ボス',
    spawnCount: '出現数',
    date: '今日の日付', // 設定のシーズンの下
    dateSub: '日替わりの試練・シーズンがこの日付になる',
    realToday: '本当の今日に戻す',
    seasonLogReset: '自動切り替えの記録をリセット',
  },

  // ── お知らせ（画面下にしばらく出る短いメッセージ） ──
  toast: {
    researched: '「{name}」を研究した！',
    seasonOn: '{name}仕様になりました',
    seasonOff: 'シーズンをOFFにしました',
    seasonLogReset: 'シーズンの自動切り替えの記録をリセットしました',
    saveDeleted: 'セーブデータを削除しました',
    pendingLoot: '前回のゲームの戦利品 +{coins} コイン',
    buyRepeat: '{n}回 強化しました',
    buyRepeatUndo: '{n}回 戻しました',
    // 開発者モード
    noChange: '変更はありません',
    upgradeAll: '強化を{n}レベル分 購入しました',
    researchAll: '{n}件を研究しました',
    upgradeReset: '強化を{n}件 無かったことにしました',
    researchReset: '研究を{n}件 無かったことにしました',
    achForceAll: '{n}件を達成にしました',
    achResetAll: '{n}件を未達成に戻しました',
    gaugeMax: '刻印ゲージ {n}（すべての報酬を解放）',
    gaugeReset: '刻印の記録とゲージを0に戻しました',
    spawned: '{name} ×{n} を出現させた',
    hpSet: 'HPを {n} にしました',
    coinsSet: 'ゴールドを {n} にしました',
    debugOn: 'デバッグモードON',
    debugOff: 'デバッグモードをOFFにしました',
    coinDebugOn: 'ゴールド編集モードON：メニューのゴールドをタップで編集',
    coinDebugOff: 'ゴールド編集モードをOFFにしました',
  },
  // ── 確認の窓・入力の窓 ──
  confirm: {
    cancel: 'キャンセル',
    ok: '決定',
    deleteTitle: 'セーブデータを削除',
    deleteBody: '本当に削除しますか？<br>コイン・強化・研究・実績などがすべて消え、元に戻せません。',
    deleteOk: '削除する',
    quitTitle: 'ゲームを終える',
    quitBody: 'ここで終了しますか？<br>ここまでに集めたコインは持ち帰れます。',
    quitOk: '終了する',
    continueTitle: '前回のゲームが途中です',
    // {stage} ステージ名 / {mode} 通常・エンドレス・危険度 / {wave} ウェーブ / {lv} レベル / {min} 分
    continueBody: '<b>{stage}</b>（{mode}）<br>ウェーブ <b>{wave}</b> ・ Lv {lv} ・ プレイ時間 {min}分<br><br>ウェーブ{wave}の最初から続けますか？<br><small style="color:var(--muted)">やめる場合、それまでのコインは持ち帰れます。</small>',
    continueOk: '続きから',
    continueNo: 'やめる',
    modeNormal: '通常',
    modeEndless: 'エンドレス',
    modeThreat: '危険度 {n}',
    codeTitle: 'コード入力',
    codePlaceholder: 'コードを入力',
    coinsTitle: 'ゴールドを編集',
    coinsBody: '好きな金額を入力（例：50000、1.5M、2B）',
    hpTitle: 'HPを変更',
    hpBody: '今のHP {hp} / 最大 {max}<br>好きな数字を入力（最大HPを超える数字は最大HPになる）',
    hpGod: '<br><b>※ 無敵ONの間はHPが最大に戻ります</b>',
    hpMax: '最大',
  },
  // ── ゲーム中の大きな見出し（ウェーブ開始・ボス撃破など） ──
  banner: {
    wave: 'WAVE {n}',
    waveFirst: '{stage} — 魔物の群れが来るぞ！',
    newEnemy: '新たな敵：{name}',
    bossNext: '次はボスだ。備えよ！',
    lordDown: '魔王撃破！！',
    lordDownEndless: 'ウェーブ{n}の魔王を討ち取った',
    lordDownSub: '盤上に平和が戻った',
    bossDown: 'BOSS 撃破！',
    bossDownSub: '宝箱を獲得 ・ 盤上の敵も一掃した',
    elite: '精鋭出現！',
    eliteSub: '倒すと宝箱を落とす',
    revive: '不屈の魂！',
    reviveSub: 'ライフが全回復した — 敵を押し返せ！',
    guard: '無敵の構え！',
    guardSub: '{time}秒間 ダメージを受けない（残り{left}回）',
    rush: '増援接近！',
    rushSub: '時間切れ — 次のウェーブが押し寄せる',
    enrage: '激昂！',
    enrageSub: '魔王の動きが速くなった',
  },
  // ── ゲーム中の画面（HUD） ──
  hud: {
    pause: '一時停止',
    speed: '速度切替',
    tutorial: '狙いたい場所をタップしてサイコロを投げよう！',
    stock: 'ストック',
    enraged: '（激昂）',
    backToChoice: 'カード選択に戻る',
  },
  // ── 敵の上に出る文字 ──
  popup: {
    fall: '落下!',
    crit: '会心!',
    shieldBreak: 'シールド破壊',
    guard: 'ガード!',
    revive: '復活!',
    direct: '直撃!',
    pair: 'ゾロ目!',
    triple: '3つ揃い!!',
  },
  // ── 研究・強化の解放条件（{verb} = 研究可能 / 解放 など） ──
  req: {
    gauge: '刻印ゲージ{n}で{verb}',
    wave: 'ウェーブ{n}クリアで{verb}',
    clear: '危険度{n}クリアで{verb}',
    heat: '刻印{n}pt以上でクリアすると{verb}',
  },
  // ── ステージの名前（危険度0〜10 の順。危険度11〜20 は hard の形で「・極」が付く） ──
  stage: {
    names: ['草原の盤', '砂漠の盤', '氷雪の盤', '火山の盤', '墓地の盤', '魔界の盤', '天空の盤', '深海の盤', '機械の盤', '毒沼の盤', '混沌の盤'],
    hard: '{name}・極',
  },
  // ── シーズンの切り替わり ──
  season: {
    changed: 'シーズンが{name}に切り替わりました',
    started: '{name}シーズンが始まりました！',
  },
  // ── その他 ──
  misc: {
    pageTitle: 'ダイスボード - Dice Board Defense', // ブラウザのタブに出る名前
    minutes: '{m}分',
    hours: '{h}時間',
    hoursMinutes: '{h}時間{m}分',
    // 実績バッジの枠の段階の名前
    tierNames: ['銅', '銀', '金', '翠玉', '蒼玉', '紅玉', '紫水晶', 'ダイヤ'],
  },
  // ── 開発者モード：画面右の数値パネル（情報表示 ON） ──
  debugInfo: {
    progress: '進行',
    wave: 'ウェーブ',
    threat: '危険度',
    threatV: '{n}（敵HP×{hp}・W倍率×{w}）',
    time: '時間',
    lvKills: 'Lv / 撃破',
    gold: 'ゴールド',
    attack: '攻撃',
    atk: '攻撃力',
    avgFace: '出目の期待値',
    avgFaceV: '{n}（1投 約{dmg}）',
    reload: '装填 / ストック',
    throws: '投擲数 / 貫通',
    size: '大きさ',
    sixOne: '出目6 / 出目1',
    boss: 'ボス・精鋭',
    farNear: '遠 / 近 / スキル',
    shield: 'シールド特効',
    defense: '防御',
    life: 'ライフ',
    heal: '回復',
    healV: '毎秒 {n}%',
    vampV: '・吸血 {n}%（上限{cap}%/s）',
    armor: '被ダメ軽減',
    moat: 'ぬかるみ',
    revive: '復活',
    guard: '無敵',
    enemies: '盤上の敵',
    count: '数 / 合計HP',
    maxHp: '最大HP',
    barrier: '（盾 {n}）',
    damage: '与ダメージ（直近10秒 {n}/s）',
    noDamage: 'まだダメージなし',
    build: 'ビルド',
    noSkills: 'スキルなし',
    noStats: '強化なし',
  },
  // ── 開発者モード：ゲーム中のボタン ──
  debugBar: {
    open: '▼ デバッグ',
    close: '▲ たたむ',
    god: '無敵',
    freeze: '敵の停止',
    gameStop: 'ゲームの停止',
    nextWave: '次のウェーブ',
    kill: '敵を全滅',
    levelUp: 'レベルアップ',
    chest: '宝箱',
    hp: 'HPを変更',
    noLevel: 'レベルアップ・宝箱停止',
    cards: 'カードを選ぶ',
    spawn: '敵を出現',
    meta: '強化',
    reload: '装填無視',
    autoPick: '自動選択',
    info: '情報表示',
    speed: '速度 ×{n}',
    on: 'ON',
    off: 'OFF',
  },
};
