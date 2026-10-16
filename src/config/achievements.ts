/**
 * ═════════════════════════════════════════════════════════════════
 *  実績の設定ファイル（名前・説明文・条件・報酬はここで変更）
 * ═════════════════════════════════════════════════════════════════
 *
 * 1行が1つの実績。上から順に表示される（同じ type はまとめて表示）。
 *   id     : 実績の名前（英数字。セーブに使うので、一度出した後は変えない）
 *   type   : 何を数えるか（下の ACHIEVEMENT_TYPES のどれか）
 *   target : 達成に必要な数
 *   name   : 実績の名前
 *   desc   : 説明文。{n} に target（1.2K / 3.4M のように短く）、{stage} にステージ名（type が clear の時）、
 *            {time} に時間（type が playtime の時。target の分を「30分」「10時間」のように）が入る
 *   reward : 達成して「受け取る」を押した時にもらえるコイン（0 なら無し）
 *   icon   : バッジの絵（sword, crown, skull, trophy, star, coin, dice, flame, bolt, heart, book, timer, wrench など
 *            src/ui/icons.ts にある名前）。バッジの色は type ごと（ACHIEVEMENT_TYPES の color）
 *   hidden : true にすると隠し実績（達成するまで一覧にも合計数にも出ない。達成したらバッジ一覧にだけ出る）
 *   code   : type が code の時、コード入力欄にこの文字を入れると手に入る（大文字・小文字も区別する）
 *   rainbow: true にするとバッジの枠が虹色になる
 *   color  : このバッジだけの色（例 color: '#ffd700'）。書かなければ ACHIEVEMENT_TYPES の type ごとの色になる
 *   text   : 絵（icon）の代わりにバッジに書く文字（例 text: 'sfjk'）
 *   day    : type が special の時、その記念日の試練（config/endgame.ts の DAILY.fixed の 'MM-DD'）。どの年でもクリアすれば達成
 *   tier   : 枠の素材（0 銅・1 銀・2 金・3 翠玉・4 蒼玉・5 紅玉・6 紫水晶・7 ダイヤ）。書かなければ同じ type の中の順番で自動で決まる
 *
 * 数字の区切りに _ を使えます（1_000_000 = 100万）。
 */

export type AchievementType =
  | 'clear' // その危険度をクリア（target = 危険度。0 = 通常）
  | 'wave' // どこかで到達したウェーブ
  | 'endless' // エンドレスで到達したウェーブ
  | 'damage' // 累計ダメージ
  | 'hit' // 1回の攻撃の最大ダメージ
  | 'kills' // 累計撃破数
  | 'bosses' // 累計ボス撃破数
  | 'level' // 1回のゲームで到達したレベル
  | 'evos' // 累計の進化回数
  | 'coins' // 累計で稼いだコイン
  | 'runs' // 遊んだ回数
  | 'research' // 研究した数
  | 'upgrades' // 永久強化の合計レベル
  | 'badges' // 手に入れたバッジの数（隠しバッジは数えない）
  | 'heat' // 刻印をつけてクリアした最高ポイント
  | 'gauge' // 刻印ゲージ
  | 'daily' // 日替わりの試練をクリアした回数
  | 'streak' // 日替わりの試練の最長連続日数
  | 'playtime' // 総プレイ時間（target は分。説明文の {time} は「30分」「10時間」のように表示）
  | 'debug' // 開発者モードをONにした（target は 1）
  | 'special' // 記念日の特別な試練をクリア（day に 'MM-DD'、target は 1）
  | 'code'; // コード入力で手に入る（code に入力する文字を書く）

/** 実績タブの見出しとバッジの色（type ごと。'#rrggbb' の形。1つずつ変えたい時は各実績の color） */
export const ACHIEVEMENT_TYPES: Record<AchievementType, { label: string; color: string }> = {
  clear: { label: 'ステージ', color: '#e63946' },
  wave: { label: 'ウェーブ', color: '#f4a261' },
  endless: { label: 'エンドレス', color: '#9d4edd' },
  damage: { label: '累計ダメージ', color: '#ff7b00' },
  hit: { label: '一撃の重さ', color: '#ffd166' },
  kills: { label: '撃破数', color: '#8d99ae' },
  bosses: { label: 'ボス撃破', color: '#c1121f' },
  level: { label: 'レベル', color: '#06d6a0' },
  evos: { label: '進化', color: '#f72585' },
  coins: { label: 'コイン', color: '#ffb703' },
  runs: { label: 'プレイ回数', color: '#4cc9f0' },
  research: { label: '研究', color: '#3a86ff' },
  upgrades: { label: '永久強化', color: '#2a9d8f' },
  badges: { label: 'バッジ収集', color: '#ffd166' },
  heat: { label: '刻印', color: '#d9480f' },
  gauge: { label: '刻印ゲージ', color: '#e85d04' },
  daily: { label: '日替わりの試練', color: '#0096c7' },
  streak: { label: '連続挑戦', color: '#48cae4' },
  playtime: { label: 'プレイ時間', color: '#adb5bd' },
  debug: { label: '隠し', color: '#06d6a0' },
  special: { label: '記念日の試練', color: '#e76f51' },
  code: { label: '特別', color: '#ff70a6' },
};

export interface AchievementCfg {
  id: string;
  type: AchievementType;
  target: number;
  name: string;
  desc: string;
  reward: number;
  icon: string;
  hidden?: boolean;
  /** type が code の時：コード入力欄に入れる文字（大文字・小文字も区別する） */
  code?: string;
  /** バッジの枠を虹色にする */
  rainbow?: boolean;
  /** このバッジだけの色（'#ff0000' など。無ければ type の色） */
  color?: string;
  /** type が special の時：記念日の試練の日付 'MM-DD' */
  day?: string;
  /** 枠の素材 0〜7（無ければ同じ type の中の順番で自動） */
  tier?: number;
  /** 絵の代わりにバッジに書く文字（短い英数字） */
  text?: string;
}

/** 実績タブ・バッジの画面の文字（{n} {total} {name} {coins} の部分には数字や名前が入る） */
export const ACHIEVEMENT_TEXT = {
  tabName: '実績', // 下のタブの名前
  header: 'バッジ {n} / {total} 獲得。実績を達成するとバッジが手に入り、「受け取る」で報酬のコインがもらえます。',
  tapHint: 'バッジをタップすると説明が見られます',
  claim: '受け取る', // 報酬が0の時の受け取りボタン
  notYet: '未達成', // 報酬が0で未達成の時のボタン
  done: '済', // 受け取り済みのボタン
  reached: '達成済み', // ステージなど「はい/いいえ」の実績の進み具合
  notReached: '未達成',
  got: '獲得済み', // バッジの説明欄
  notGot: '未獲得',
  hiddenLabel: '隠し', // バッジの説明欄で隠しバッジに付く文字
  reward: '報酬 {coins}コイン',
  toastReached: '実績達成：「{name}」', // 達成した時のお知らせ
  toastMore: ' ほか{n}件', // 同時に複数達成した時に後ろに付く
  toastClaim: '実績の報酬 +{coins} コイン',
  toastCode: 'バッジ「{name}」を手に入れた！', // コードでバッジを手に入れた時
  toastCodeOwned: 'バッジ「{name}」はもう持っています',
  claimAll: 'まとめて受け取る（{n}件・{coins}コイン）', // バッジ一覧の下のボタン
  toastClaimAll: '{n}件の報酬 +{coins} コイン',
  noUnclaimed: '受け取っていない報酬はありません', // 実績タブをもう一度押した時、受け取るものが無い場合
};

export const ACHIEVEMENTS: AchievementCfg[] = [
  // ステージ
  { id: 'clear0', type: 'clear', target: 0, name: 'はじめての勝利', desc: '{stage}をクリアする', reward: 1000, icon: 'flag' },
  { id: 'clear1', type: 'clear', target: 1, name: '砂を越えて', desc: '{stage}をクリアする', reward: 2000, icon: 'flag' },
  { id: 'clear2', type: 'clear', target: 2, name: '雪原の踏破者', desc: '{stage}をクリアする', reward: 3500, icon: 'flag' },
  { id: 'clear3', type: 'clear', target: 3, name: '火口の向こう', desc: '{stage}をクリアする', reward: 5000, icon: 'flag' },
  { id: 'clear4', type: 'clear', target: 4, name: '墓守を越えて', desc: '{stage}をクリアする', reward: 7000, icon: 'flag' },
  { id: 'clear5', type: 'clear', target: 5, name: '魔界踏破', desc: '{stage}をクリアする', reward: 10_000, icon: 'flag' },
  { id: 'clear6', type: 'clear', target: 6, name: '天空の覇者', desc: '{stage}をクリアする', reward: 14_000, icon: 'flag' },
  { id: 'clear7', type: 'clear', target: 7, name: '深海の探索者', desc: '{stage}をクリアする', reward: 19_000, icon: 'flag' },
  { id: 'clear8', type: 'clear', target: 8, name: '鉄の心臓', desc: '{stage}をクリアする', reward: 25_000, icon: 'flag' },
  { id: 'clear9', type: 'clear', target: 9, name: '毒沼を渡る', desc: '{stage}をクリアする', reward: 32_000, icon: 'flag' },
  { id: 'clear10', type: 'clear', target: 10, name: '混沌を制す者', desc: '{stage}をクリアする', reward: 40_000, icon: 'castle' },
  { id: 'clear11', type: 'clear', target: 11, name: '極・砂漠', desc: '{stage}をクリアする', reward: 45_000, icon: 'flag' },
  { id: 'clear12', type: 'clear', target: 12, name: '極・氷雪', desc: '{stage}をクリアする', reward: 65_000, icon: 'flag' },
  { id: 'clear13', type: 'clear', target: 13, name: '極・火山', desc: '{stage}をクリアする', reward: 90_000, icon: 'flag' },
  { id: 'clear14', type: 'clear', target: 14, name: '極・墓地', desc: '{stage}をクリアする', reward: 130_000, icon: 'flag' },
  { id: 'clear15', type: 'clear', target: 15, name: '極みへの道', desc: '{stage}をクリアする', reward: 200_000, icon: 'flag' },
  { id: 'clear16', type: 'clear', target: 16, name: '極・天空', desc: '{stage}をクリアする', reward: 300_000, icon: 'flag' },
  { id: 'clear17', type: 'clear', target: 17, name: '極・深海', desc: '{stage}をクリアする', reward: 450_000, icon: 'flag' },
  { id: 'clear18', type: 'clear', target: 18, name: '極・機械', desc: '{stage}をクリアする', reward: 700_000, icon: 'flag' },
  { id: 'clear19', type: 'clear', target: 19, name: '極・毒沼', desc: '{stage}をクリアする', reward: 1_000_000, icon: 'flag' },
  { id: 'clear20', type: 'clear', target: 20, name: 'ダイスの王', desc: '{stage}をクリアする', reward: 2_000_000, icon: 'crown', color: '#ffd700' },
  // ウェーブ
  { id: 'wave5', type: 'wave', target: 5, name: '最初の一歩', desc: 'ウェーブ{n}に到達する', reward: 50, icon: 'waves' },
  { id: 'wave10', type: 'wave', target: 10, name: '防衛線', desc: 'ウェーブ{n}に到達する', reward: 300, icon: 'waves' },
  { id: 'wave15', type: 'wave', target: 15, name: '踏ん張りどころ', desc: 'ウェーブ{n}に到達する', reward: 500, icon: 'waves' },
  { id: 'wave20', type: 'wave', target: 20, name: '持久戦', desc: 'ウェーブ{n}に到達する', reward: 800, icon: 'waves' },
  { id: 'wave30', type: 'wave', target: 30, name: '最後の砦', desc: 'ウェーブ{n}に到達する', reward: 2000, icon: 'waves' },
  // エンドレス
  { id: 'endless10', type: 'endless', target: 10, name: '夜の入口', desc: 'エンドレスでウェーブ{n}に到達する', reward: 1000, icon: 'orbit' },
  { id: 'endless25', type: 'endless', target: 25, name: '眠れない夜', desc: 'エンドレスでウェーブ{n}に到達する', reward: 5000, icon: 'orbit' },
  { id: 'endless50', type: 'endless', target: 50, name: '終わらない夜', desc: 'エンドレスでウェーブ{n}に到達する', reward: 20_000, icon: 'orbit' },
  { id: 'endless75', type: 'endless', target: 75, name: '夜明けは遠く', desc: 'エンドレスでウェーブ{n}に到達する', reward: 80_000, icon: 'orbit' },
  { id: 'endless100', type: 'endless', target: 100, name: '無限の守護者', desc: 'エンドレスでウェーブ{n}に到達する', reward: 300_000, icon: 'orbit' },
  { id: 'endless150', type: 'endless', target: 150, name: '永劫の番人', desc: 'エンドレスでウェーブ{n}に到達する', reward: 1_000_000, icon: 'orbit' },
  { id: 'endless200', type: 'endless', target: 200, name: '時の果て', desc: 'エンドレスでウェーブ{n}に到達する', reward: 3_000_000, icon: 'orbit' },
  // 累計ダメージ
  { id: 'dmg0', type: 'damage', target: 1000, name: 'はじめの一撃', desc: '累計で{n}ダメージ与える', reward: 20, icon: 'boom' },
  { id: 'dmg01', type: 'damage', target: 10_000, name: '小手調べ', desc: '累計で{n}ダメージ与える', reward: 50, icon: 'boom' },
  { id: 'dmg1', type: 'damage', target: 100_000, name: '投げ慣れ', desc: '累計で{n}ダメージ与える', reward: 200, icon: 'boom' },
  { id: 'dmg11', type: 'damage', target: 1_000_000, name: '百万の傷', desc: '累計で{n}ダメージ与える', reward: 800, icon: 'boom' },
  { id: 'dmg2', type: 'damage', target: 10_000_000, name: '破壊の化身', desc: '累計で{n}ダメージ与える', reward: 3000, icon: 'boom' },
  { id: 'dmg21', type: 'damage', target: 100_000_000, name: '災厄の手', desc: '累計で{n}ダメージ与える', reward: 12_000, icon: 'boom' },
  { id: 'dmg3', type: 'damage', target: 1_000_000_000, name: '天変のダイス', desc: '累計で{n}ダメージ与える', reward: 50_000, icon: 'comet' },
  { id: 'dmg31', type: 'damage', target: 10_000_000_000, name: '星砕き', desc: '累計で{n}ダメージ与える', reward: 200_000, icon: 'comet' },
  { id: 'dmg32', type: 'damage', target: 100_000_000_000, name: '銀河崩し', desc: '累計で{n}ダメージ与える', reward: 800_000, icon: 'comet' },
  { id: 'dmg33', type: 'damage', target: 1_000_000_000_000, name: '宇宙の終わり', desc: '累計で{n}ダメージ与える', reward: 3_000_000, icon: 'comet' },
  // 一撃の重さ
  { id: 'hit0', type: 'hit', target: 100, name: '手ごたえ', desc: '1回の攻撃で{n}ダメージ与える', reward: 20, icon: 'crit' },
  { id: 'hit1', type: 'hit', target: 1000, name: '会心の一投', desc: '1回の攻撃で{n}ダメージ与える', reward: 300, icon: 'crit' },
  { id: 'hit11', type: 'hit', target: 10_000, name: '痛恨の一撃', desc: '1回の攻撃で{n}ダメージ与える', reward: 1200, icon: 'crit' },
  { id: 'hit2', type: 'hit', target: 100_000, name: '一撃必殺', desc: '1回の攻撃で{n}ダメージ与える', reward: 5000, icon: 'crit' },
  { id: 'hit21', type: 'hit', target: 1_000_000, name: '山を砕く', desc: '1回の攻撃で{n}ダメージ与える', reward: 25_000, icon: 'crit' },
  { id: 'hit3', type: 'hit', target: 10_000_000, name: '神の一投', desc: '1回の攻撃で{n}ダメージ与える', reward: 100_000, icon: 'bolt' },
  { id: 'hit31', type: 'hit', target: 100_000_000, name: '天地開闢', desc: '1回の攻撃で{n}ダメージ与える', reward: 500_000, icon: 'bolt' },
  { id: 'hit32', type: 'hit', target: 1_000_000_000, name: '理を越えて', desc: '1回の攻撃で{n}ダメージ与える', reward: 2_000_000, icon: 'bolt' },
  // 撃破数
  { id: 'kill0', type: 'kills', target: 100, name: '見習い狩人', desc: '累計で{n}体倒す', reward: 50, icon: 'sword' },
  { id: 'kill1', type: 'kills', target: 1000, name: '魔物退治', desc: '累計で{n}体倒す', reward: 300, icon: 'sword' },
  { id: 'kill11', type: 'kills', target: 5000, name: '討伐隊長', desc: '累計で{n}体倒す', reward: 1500, icon: 'sword' },
  { id: 'kill2', type: 'kills', target: 20_000, name: '百戦錬磨', desc: '累計で{n}体倒す', reward: 5000, icon: 'sword' },
  { id: 'kill21', type: 'kills', target: 50_000, name: '千人斬り', desc: '累計で{n}体倒す', reward: 15_000, icon: 'sword' },
  { id: 'kill3', type: 'kills', target: 200_000, name: '殲滅者', desc: '累計で{n}体倒す', reward: 50_000, icon: 'skullx' },
  { id: 'kill31', type: 'kills', target: 1_000_000, name: '屍の山', desc: '累計で{n}体倒す', reward: 250_000, icon: 'skullx' },
  { id: 'kill32', type: 'kills', target: 5_000_000, name: '終末の使者', desc: '累計で{n}体倒す', reward: 1_000_000, icon: 'skullx' },
  // ボス撃破
  { id: 'boss1', type: 'bosses', target: 1, name: '巨人狩り', desc: 'ボスを{n}体倒す', reward: 200, icon: 'skull' },
  { id: 'boss11', type: 'bosses', target: 5, name: 'ボスキラー', desc: 'ボスを累計{n}体倒す', reward: 800, icon: 'skull' },
  { id: 'boss12', type: 'bosses', target: 10, name: '王殺し', desc: 'ボスを累計{n}体倒す', reward: 1500, icon: 'skull' },
  { id: 'boss13', type: 'bosses', target: 25, name: '覇者の証', desc: 'ボスを累計{n}体倒す', reward: 3000, icon: 'skull' },
  { id: 'boss2', type: 'bosses', target: 50, name: 'ボスハンター', desc: 'ボスを累計{n}体倒す', reward: 5000, icon: 'skull' },
  { id: 'boss21', type: 'bosses', target: 100, name: '百の首', desc: 'ボスを累計{n}体倒す', reward: 15_000, icon: 'skull' },
  { id: 'boss22', type: 'bosses', target: 250, name: '伝説の狩人', desc: 'ボスを累計{n}体倒す', reward: 50_000, icon: 'skull' },
  { id: 'boss23', type: 'bosses', target: 500, name: '神殺し', desc: 'ボスを累計{n}体倒す', reward: 150_000, icon: 'skull' },
  // レベル
  { id: 'lv5', type: 'level', target: 5, name: '駆け出し', desc: '1回のゲームでレベル{n}になる', reward: 20, icon: 'up' },
  { id: 'lv10', type: 'level', target: 10, name: '見習い投手', desc: '1回のゲームでレベル{n}になる', reward: 100, icon: 'up' },
  { id: 'lv20', type: 'level', target: 20, name: '成長期', desc: '1回のゲームでレベル{n}になる', reward: 300, icon: 'up' },
  { id: 'lv30', type: 'level', target: 30, name: '一人前', desc: '1回のゲームでレベル{n}になる', reward: 1000, icon: 'up' },
  { id: 'lv40', type: 'level', target: 40, name: '熟練の投手', desc: '1回のゲームでレベル{n}になる', reward: 3000, icon: 'up' },
  { id: 'lv50', type: 'level', target: 50, name: '達人', desc: '1回のゲームでレベル{n}になる', reward: 8000, icon: 'up' },
  { id: 'lv60', type: 'level', target: 60, name: '名人', desc: '1回のゲームでレベル{n}になる', reward: 20_000, icon: 'up' },
  { id: 'lv80', type: 'level', target: 80, name: '伝説の投手', desc: '1回のゲームでレベル{n}になる', reward: 60_000, icon: 'up' },
  { id: 'lv100', type: 'level', target: 100, name: 'ダイスの神髄', desc: '1回のゲームでレベル{n}になる', reward: 200_000, icon: 'up' },
  // 進化
  { id: 'evo1', type: 'evos', target: 1, name: '進化の目覚め', desc: 'スキルを{n}回進化させる', reward: 300, icon: 'star' },
  { id: 'evo11', type: 'evos', target: 5, name: '進化の芽', desc: 'スキルを累計{n}回進化させる', reward: 1000, icon: 'star' },
  { id: 'evo12', type: 'evos', target: 15, name: '進化の連鎖', desc: 'スキルを累計{n}回進化させる', reward: 3000, icon: 'star' },
  { id: 'evo2', type: 'evos', target: 30, name: '進化の探究者', desc: 'スキルを累計{n}回進化させる', reward: 8000, icon: 'cards' },
  { id: 'evo21', type: 'evos', target: 60, name: '進化論', desc: 'スキルを累計{n}回進化させる', reward: 20_000, icon: 'cards' },
  { id: 'evo22', type: 'evos', target: 100, name: '創世の手', desc: 'スキルを累計{n}回進化させる', reward: 50_000, icon: 'cards' },
  { id: 'evo23', type: 'evos', target: 250, name: '万物流転', desc: 'スキルを累計{n}回進化させる', reward: 150_000, icon: 'cards' },
  // コイン
  { id: 'coin0', type: 'coins', target: 1000, name: 'へそくり', desc: '累計で{n}コイン稼ぐ', reward: 50, icon: 'coin' },
  { id: 'coin1', type: 'coins', target: 10_000, name: '小金持ち', desc: '累計で{n}コイン稼ぐ', reward: 500, icon: 'coin' },
  { id: 'coin11', type: 'coins', target: 100_000, name: '商人', desc: '累計で{n}コイン稼ぐ', reward: 3000, icon: 'coin' },
  { id: 'coin2', type: 'coins', target: 1_000_000, name: '大富豪', desc: '累計で{n}コイン稼ぐ', reward: 20_000, icon: 'chest' },
  { id: 'coin21', type: 'coins', target: 10_000_000, name: '黄金郷', desc: '累計で{n}コイン稼ぐ', reward: 100_000, icon: 'chest' },
  { id: 'coin22', type: 'coins', target: 100_000_000, name: '国家予算', desc: '累計で{n}コイン稼ぐ', reward: 500_000, icon: 'chest' },
  { id: 'coin23', type: 'coins', target: 1_000_000_000, name: '富の化身', desc: '累計で{n}コイン稼ぐ', reward: 2_000_000, icon: 'chest' },
  // プレイ回数
  { id: 'runs1', type: 'runs', target: 1, name: 'はじめての盤', desc: '{n}回遊ぶ', reward: 20, icon: 'dice' },
  { id: 'runs5', type: 'runs', target: 5, name: '慣れてきた', desc: '{n}回遊ぶ', reward: 100, icon: 'dice' },
  { id: 'runs10', type: 'runs', target: 10, name: '常連', desc: '{n}回遊ぶ', reward: 300, icon: 'dice' },
  { id: 'runs25', type: 'runs', target: 25, name: 'おなじみ', desc: '{n}回遊ぶ', reward: 1000, icon: 'dice' },
  { id: 'runs50', type: 'runs', target: 50, name: 'やめられない', desc: '{n}回遊ぶ', reward: 3000, icon: 'dice' },
  { id: 'runs100', type: 'runs', target: 100, name: 'ダイス中毒', desc: '{n}回遊ぶ', reward: 10_000, icon: 'loaded' },
  { id: 'runs250', type: 'runs', target: 250, name: '盤上の求道者', desc: '{n}回遊ぶ', reward: 30_000, icon: 'loaded' },
  { id: 'runs1000', type: 'runs', target: 1000, name: '盤上に生きる', desc: '{n}回遊ぶ', reward: 300_000, icon: 'loaded' },
  { id: 'runs500', type: 'runs', target: 500, name: '永遠の挑戦者', desc: '{n}回遊ぶ', reward: 100_000, icon: 'loaded' },
  // 研究
  { id: 'res1', type: 'research', target: 1, name: 'はじめての研究', desc: '{n}個研究する', reward: 50, icon: 'book' },
  { id: 'res5', type: 'research', target: 5, name: '見習い研究者', desc: '{n}個研究する', reward: 300, icon: 'book' },
  { id: 'res10', type: 'research', target: 10, name: '研究者', desc: '{n}個研究する', reward: 1000, icon: 'book' },
  { id: 'res20', type: 'research', target: 20, name: '博士', desc: '{n}個研究する', reward: 5000, icon: 'book' },
  { id: 'res30', type: 'research', target: 30, name: '大賢者', desc: '{n}個研究する', reward: 20_000, icon: 'book' },
  { id: 'res40', type: 'research', target: 40, name: '全知', desc: '{n}個研究する', reward: 60_000, icon: 'book' },
  { id: 'res50', type: 'research', target: 50, name: '叡智の書庫', desc: '{n}個研究する', reward: 150_000, icon: 'book' },
  { id: 'res59', type: 'research', target: 59, name: '万象の研究者', desc: '{n}個研究する（すべての研究）', reward: 400_000, icon: 'book' },
  // 永久強化
  { id: 'up10', type: 'upgrades', target: 10, name: '準備運動', desc: '永久強化を合計Lv{n}にする', reward: 100, icon: 'hammer' },
  { id: 'up25', type: 'upgrades', target: 25, name: '鍛錬の日々', desc: '永久強化を合計Lv{n}にする', reward: 400, icon: 'hammer' },
  { id: 'up50', type: 'upgrades', target: 50, name: '鍛錬', desc: '永久強化を合計Lv{n}にする', reward: 1000, icon: 'hammer' },
  { id: 'up100', type: 'upgrades', target: 100, name: '修行者', desc: '永久強化を合計Lv{n}にする', reward: 4000, icon: 'hammer' },
  { id: 'up200', type: 'upgrades', target: 200, name: '達人の域', desc: '永久強化を合計Lv{n}にする', reward: 12_000, icon: 'hammer' },
  { id: 'up300', type: 'upgrades', target: 300, name: '極限の鍛錬', desc: '永久強化を合計Lv{n}にする', reward: 30_000, icon: 'fist' },
  { id: 'up500', type: 'upgrades', target: 500, name: '超越', desc: '永久強化を合計Lv{n}にする', reward: 100_000, icon: 'fist' },
  { id: 'up750', type: 'upgrades', target: 750, name: '無双', desc: '永久強化を合計Lv{n}にする', reward: 300_000, icon: 'fist' },
  { id: 'up1000', type: 'upgrades', target: 1000, name: '完全体', desc: '永久強化を合計Lv{n}にする', reward: 1_000_000, icon: 'fist' },
  { id: 'up1250', type: 'upgrades', target: 1250, name: '極みの門', desc: '永久強化を合計Lv{n}にする', reward: 2_000_000, icon: 'fist' },
  { id: 'up1500', type: 'upgrades', target: 1500, name: '天井知らず', desc: '永久強化を合計Lv{n}にする', reward: 4_000_000, icon: 'fist' },
  // プレイ時間
  { id: 'time10', type: 'playtime', target: 10, name: 'ちょっと一息', desc: '合計{time}遊ぶ', reward: 50, icon: 'timer' },
  { id: 'time30', type: 'playtime', target: 30, name: 'ハマってきた', desc: '合計{time}遊ぶ', reward: 200, icon: 'timer' },
  { id: 'time60', type: 'playtime', target: 60, name: 'ひと休み', desc: '合計{time}遊ぶ', reward: 500, icon: 'timer' },
  { id: 'time180', type: 'playtime', target: 180, name: '時間泥棒', desc: '合計{time}遊ぶ', reward: 2000, icon: 'timer' },
  { id: 'time600', type: 'playtime', target: 600, name: '盤上の住人', desc: '合計{time}遊ぶ', reward: 10_000, icon: 'timer' },
  { id: 'time1200', type: 'playtime', target: 1200, name: 'ダイスと共に', desc: '合計{time}遊ぶ', reward: 30_000, icon: 'timer' },
  { id: 'time3000', type: 'playtime', target: 3000, name: '人生の一部', desc: '合計{time}遊ぶ', reward: 100_000, icon: 'timer' },
  { id: 'time6000', type: 'playtime', target: 6000, name: '永住権', desc: '合計{time}遊ぶ', reward: 300_000, icon: 'timer' },
  // バッジ収集
  { id: 'heat1', type: 'heat', target: 1, name: '最初の刻印', desc: '刻印を{n}pt以上つけてクリアする', reward: 3000, icon: 'flame' },
  { id: 'heat3', type: 'heat', target: 3, name: '焼き付く覚悟', desc: '刻印を{n}pt以上つけてクリアする', reward: 8000, icon: 'flame' },
  { id: 'heat5', type: 'heat', target: 5, name: '熱を帯びる', desc: '刻印を{n}pt以上つけてクリアする', reward: 20_000, icon: 'flame' },
  { id: 'heat8', type: 'heat', target: 8, name: '灼熱の盤', desc: '刻印を{n}pt以上つけてクリアする', reward: 50_000, icon: 'flame' },
  { id: 'heat10', type: 'heat', target: 10, name: '十の刻印', desc: '刻印を{n}pt以上つけてクリアする', reward: 100_000, icon: 'flame' },
  { id: 'heat13', type: 'heat', target: 13, name: '業火の挑戦者', desc: '刻印を{n}pt以上つけてクリアする', reward: 250_000, icon: 'flame' },
  { id: 'heat16', type: 'heat', target: 16, name: '鋼の意志', desc: '刻印を{n}pt以上つけてクリアする', reward: 600_000, icon: 'flame' },
  { id: 'heat20', type: 'heat', target: 20, name: '炎の王冠', desc: '刻印を{n}pt以上つけてクリアする', reward: 1_500_000, icon: 'crown' },
  { id: 'heat26', type: 'heat', target: 26, name: '刻印の極致', desc: 'すべての刻印（{n}pt）をつけてクリアする', reward: 5_000_000, icon: 'crown', rainbow: true },
  { id: 'gauge10', type: 'gauge', target: 10, name: '火種', desc: '刻印ゲージを{n}にする', reward: 10_000, icon: 'flame' },
  { id: 'gauge30', type: 'gauge', target: 30, name: '燃え広がる', desc: '刻印ゲージを{n}にする', reward: 40_000, icon: 'flame' },
  { id: 'gauge60', type: 'gauge', target: 60, name: '業火の記録', desc: '刻印ゲージを{n}にする', reward: 120_000, icon: 'flame' },
  { id: 'gauge100', type: 'gauge', target: 100, name: '百の焔', desc: '刻印ゲージを{n}にする', reward: 400_000, icon: 'flame' },
  { id: 'gauge200', type: 'gauge', target: 200, name: '焔の書', desc: '刻印ゲージを{n}にする', reward: 1_500_000, icon: 'book' },
  { id: 'gauge350', type: 'gauge', target: 350, name: '刻まれし伝説', desc: '刻印ゲージを{n}にする', reward: 5_000_000, icon: 'crown' },
  { id: 'daily1', type: 'daily', target: 1, name: '今日の挑戦者', desc: '日替わりの試練を{n}回クリアする', reward: 1000, icon: 'timer' },
  { id: 'daily7', type: 'daily', target: 7, name: '試練の常連', desc: '日替わりの試練を{n}回クリアする', reward: 8000, icon: 'timer' },
  { id: 'daily30', type: 'daily', target: 30, name: 'ひと月の修行', desc: '日替わりの試練を{n}回クリアする', reward: 50_000, icon: 'timer' },
  { id: 'daily100', type: 'daily', target: 100, name: '百日の試練', desc: '日替わりの試練を{n}回クリアする', reward: 300_000, icon: 'timer' },
  { id: 'daily365', type: 'daily', target: 365, name: '一年の盤', desc: '日替わりの試練を{n}回クリアする', reward: 2_000_000, icon: 'timer', rainbow: true },
  { id: 'streak3', type: 'streak', target: 3, name: '三日坊主じゃない', desc: '日替わりの試練を{n}日続けてクリアする', reward: 3000, icon: 'star' },
  { id: 'streak7', type: 'streak', target: 7, name: '一週間の誓い', desc: '日替わりの試練を{n}日続けてクリアする', reward: 15_000, icon: 'star' },
  { id: 'streak14', type: 'streak', target: 14, name: '二週間の継続', desc: '日替わりの試練を{n}日続けてクリアする', reward: 50_000, icon: 'star' },
  { id: 'streak30', type: 'streak', target: 30, name: '皆勤賞', desc: '日替わりの試練を{n}日続けてクリアする', reward: 200_000, icon: 'star' },
  { id: 'badge5', type: 'badges', target: 5, name: 'コレクター見習い', desc: 'バッジを{n}個手に入れる', reward: 300, icon: 'trophy' },
  { id: 'badge10', type: 'badges', target: 10, name: 'バッジ好き', desc: 'バッジを{n}個手に入れる', reward: 800, icon: 'trophy' },
  { id: 'badge25', type: 'badges', target: 25, name: '収集家', desc: 'バッジを{n}個手に入れる', reward: 3000, icon: 'trophy' },
  { id: 'badge50', type: 'badges', target: 50, name: '陳列棚', desc: 'バッジを{n}個手に入れる', reward: 12_000, icon: 'trophy' },
  { id: 'badge75', type: 'badges', target: 75, name: '博物館', desc: 'バッジを{n}個手に入れる', reward: 40_000, icon: 'trophy' },
  { id: 'badge100', type: 'badges', target: 100, name: '伝説の収集家', desc: 'バッジを{n}個手に入れる', reward: 150_000, icon: 'trophy' },
  { id: 'badge125', type: 'badges', target: 125, name: '殿堂入り', desc: 'バッジを{n}個手に入れる', reward: 1_000_000, icon: 'trophy' },
  { id: 'badge150', type: 'badges', target: 168, name: 'コンプリート', desc: 'バッジを{n}個手に入れる（すべてのバッジ）', reward: 3_000_000, icon: 'trophy', rainbow: true },
  // 記念日の特別な試練（その日の日替わりの試練をクリア。どの年でもよい）
  { id: 'sp_newyear', type: 'special', day: '01-01', target: 1, name: '初日の出の覇者', desc: '元日の「初日の出の試練」をクリアする', reward: 20_000, icon: 'star', tier: 2 },
  { id: 'sp_kakizome', type: 'special', day: '01-02', target: 1, name: '書き初めの達人', desc: '1月2日の「書き初めの試練」をクリアする', reward: 10_000, icon: 'book', tier: 1 },
  { id: 'sp_valentine', type: 'special', day: '02-14', target: 1, name: '甘い罠の生還者', desc: 'バレンタインの「甘い罠の試練」をクリアする', reward: 10_000, icon: 'heart', tier: 1 },
  { id: 'sp_whiteday', type: 'special', day: '03-14', target: 1, name: 'お返しの達人', desc: 'ホワイトデーの「ホワイトデーの試練」をクリアする', reward: 10_000, icon: 'coin', tier: 1 },
  { id: 'sp_aprilfool', type: 'special', day: '04-01', target: 1, name: '大うそつき', desc: 'エイプリルフールの試練をクリアする', reward: 10_000, icon: 'dice', tier: 1 },
  { id: 'sp_sakura', type: 'special', day: '04-05', target: 1, name: '花吹雪の剣士', desc: 'お花見の「花吹雪の試練」をクリアする', reward: 15_000, icon: 'star', tier: 2 },
  { id: 'sp_summer', type: 'special', day: '08-15', target: 1, name: '大花火の主', desc: '夏祭りの「大花火の試練」をクリアする', reward: 15_000, icon: 'flame', tier: 2 },
  { id: 'sp_halloween', type: 'special', day: '10-31', target: 1, name: '百鬼夜行を払う者', desc: 'ハロウィンの「百鬼夜行の試練」をクリアする', reward: 25_000, icon: 'skull', tier: 3 },
  { id: 'sp_xmaseve', type: 'special', day: '12-24', target: 1, name: '聖夜の前触れ', desc: 'クリスマスイブの「聖夜前夜の試練」をクリアする', reward: 15_000, icon: 'star', tier: 2 },
  { id: 'sp_xmas', type: 'special', day: '12-25', target: 1, name: '聖夜の守り手', desc: 'クリスマスの「聖夜の試練」をクリアする', reward: 25_000, icon: 'crown', tier: 3 },
  { id: 'sp_newyeareve', type: 'special', day: '12-31', target: 1, name: '大晦日の勝者', desc: '大晦日の「大晦日の試練」をクリアする', reward: 20_000, icon: 'trophy', tier: 2 },
  // 隠し（達成するまで一覧にも合計数にも出ない。達成したらバッジ一覧にだけ出る）
  { id: 'dev', type: 'debug', target: 1, name: '開発者の鍵', desc: '開発者モードを有効にする', reward: 0, icon: 'wrench', hidden: true, rainbow: true },
  { id: 'devm', type: 'code', target: 1, name: '開発者の力', desc: '開発者モード(コイン変更)を有効にする', reward: 0, icon: 'wrench', code: 'kapokm', hidden: true, rainbow: true },
  // コードで手に入る隠しバッジ（設定の「総プレイ時間」を5回タップ → コード入力。code に入力する文字）
  { id: 'supporter', type: 'code', target: 1, name: 'サポーター', desc: '支援者限定', reward: 0, icon: 'heart', hidden: true, code: 'thxspt', rainbow: true },
  { id: 'earlyaccess', type: 'code', target: 1, name: 'アーリーアクセス', desc: '早期アクセス限定', reward: 0, icon: 'star', hidden: true, code: 'thxea', rainbow: true },
  { id: 'sfjk', type: 'code', target: 1, name: 'sfjk', desc: 'sfjkメンバー限定バッジ', reward: 0, icon: 'star', text: 'sfjk', color: '#5ce03b', hidden: true, code: 'codesfjk', rainbow: true },
];
