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
 *   desc   : 説明文。{n} に target（1.2K / 3.4M のように短く）、{stage} にステージ名（type が clear の時）が入る
 *   reward : 達成して「受け取る」を押した時にもらえるコイン（0 なら無し）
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
  | 'playtime'; // 総プレイ時間（分）

/** 実績タブの見出し（type ごと） */
export const ACHIEVEMENT_TYPES: Record<AchievementType, string> = {
  clear: 'ステージ',
  wave: 'ウェーブ',
  endless: 'エンドレス',
  damage: '累計ダメージ',
  hit: '一撃の重さ',
  kills: '撃破数',
  bosses: 'ボス撃破',
  level: 'レベル',
  evos: '進化',
  coins: 'コイン',
  runs: 'プレイ回数',
  research: '研究',
  upgrades: '永久強化',
  playtime: 'プレイ時間',
};

export interface AchievementCfg {
  id: string;
  type: AchievementType;
  target: number;
  name: string;
  desc: string;
  reward: number;
}

export const ACHIEVEMENTS: AchievementCfg[] = [
  // ステージ
  { id: 'clear0', type: 'clear', target: 0, name: 'はじめての勝利', desc: '{stage}をクリアする', reward: 200 },
  { id: 'clear1', type: 'clear', target: 1, name: '砂を越えて', desc: '{stage}をクリアする', reward: 500 },
  { id: 'clear3', type: 'clear', target: 3, name: '火口の向こう', desc: '{stage}をクリアする', reward: 1500 },
  { id: 'clear5', type: 'clear', target: 5, name: '魔界踏破', desc: '{stage}をクリアする', reward: 5000 },
  { id: 'clear10', type: 'clear', target: 10, name: '混沌を制す者', desc: '{stage}をクリアする', reward: 30_000 },
  { id: 'clear15', type: 'clear', target: 15, name: '極みへの道', desc: '{stage}をクリアする', reward: 200_000 },
  { id: 'clear20', type: 'clear', target: 20, name: 'ダイスの王', desc: '{stage}をクリアする', reward: 2_000_000 },
  // ウェーブ
  { id: 'wave10', type: 'wave', target: 10, name: '防衛線', desc: 'ウェーブ{n}に到達する', reward: 100 },
  { id: 'wave20', type: 'wave', target: 20, name: '持久戦', desc: 'ウェーブ{n}に到達する', reward: 300 },
  { id: 'endless50', type: 'endless', target: 50, name: '終わらない夜', desc: 'エンドレスでウェーブ{n}に到達する', reward: 20_000 },
  { id: 'endless100', type: 'endless', target: 100, name: '無限の守護者', desc: 'エンドレスでウェーブ{n}に到達する', reward: 300_000 },
  // ダメージ
  { id: 'dmg1', type: 'damage', target: 100_000, name: '投げ慣れ', desc: '累計で{n}ダメージ与える', reward: 200 },
  { id: 'dmg2', type: 'damage', target: 10_000_000, name: '破壊の化身', desc: '累計で{n}ダメージ与える', reward: 3000 },
  { id: 'dmg3', type: 'damage', target: 1_000_000_000, name: '天変のダイス', desc: '累計で{n}ダメージ与える', reward: 50_000 },
  { id: 'hit1', type: 'hit', target: 1000, name: '会心の一投', desc: '1回の攻撃で{n}ダメージ与える', reward: 300 },
  { id: 'hit2', type: 'hit', target: 100_000, name: '一撃必殺', desc: '1回の攻撃で{n}ダメージ与える', reward: 5000 },
  { id: 'hit3', type: 'hit', target: 10_000_000, name: '神の一投', desc: '1回の攻撃で{n}ダメージ与える', reward: 100_000 },
  // 撃破
  { id: 'kill1', type: 'kills', target: 1000, name: '魔物退治', desc: '累計で{n}体倒す', reward: 300 },
  { id: 'kill2', type: 'kills', target: 20_000, name: '百戦錬磨', desc: '累計で{n}体倒す', reward: 5000 },
  { id: 'kill3', type: 'kills', target: 200_000, name: '殲滅者', desc: '累計で{n}体倒す', reward: 50_000 },
  { id: 'boss1', type: 'bosses', target: 1, name: '巨人狩り', desc: 'ボスを{n}体倒す', reward: 200 },
  { id: 'boss2', type: 'bosses', target: 50, name: 'ボスハンター', desc: 'ボスを累計{n}体倒す', reward: 5000 },
  // レベル・進化
  { id: 'lv20', type: 'level', target: 20, name: '成長期', desc: '1回のゲームでレベル{n}になる', reward: 300 },
  { id: 'lv40', type: 'level', target: 40, name: '熟練の投手', desc: '1回のゲームでレベル{n}になる', reward: 3000 },
  { id: 'evo1', type: 'evos', target: 1, name: '進化の目覚め', desc: 'スキルを{n}回進化させる', reward: 300 },
  { id: 'evo2', type: 'evos', target: 30, name: '進化の探究者', desc: 'スキルを累計{n}回進化させる', reward: 8000 },
  // コイン・その他
  { id: 'coin1', type: 'coins', target: 10_000, name: '小金持ち', desc: '累計で{n}コイン稼ぐ', reward: 500 },
  { id: 'coin2', type: 'coins', target: 1_000_000, name: '大富豪', desc: '累計で{n}コイン稼ぐ', reward: 20_000 },
  { id: 'runs10', type: 'runs', target: 10, name: '常連', desc: '{n}回遊ぶ', reward: 300 },
  { id: 'runs100', type: 'runs', target: 100, name: 'ダイス中毒', desc: '{n}回遊ぶ', reward: 10_000 },
  { id: 'res10', type: 'research', target: 10, name: '研究者', desc: '{n}個研究する', reward: 1000 },
  { id: 'res30', type: 'research', target: 30, name: '大賢者', desc: '{n}個研究する', reward: 20_000 },
  { id: 'up50', type: 'upgrades', target: 50, name: '鍛錬', desc: '永久強化を合計Lv{n}にする', reward: 1000 },
  { id: 'up300', type: 'upgrades', target: 300, name: '極限の鍛錬', desc: '永久強化を合計Lv{n}にする', reward: 30_000 },
  { id: 'time60', type: 'playtime', target: 60, name: 'ひと休み', desc: '合計{n}分遊ぶ', reward: 500 },
  { id: 'time600', type: 'playtime', target: 600, name: '盤上の住人', desc: '合計{n}分遊ぶ', reward: 10_000 },
];
