/**
 * ═════════════════════════════════════════════════════════════════
 *  敵の設定ファイル（敵のステータス・名前・説明、難易度の伸び方）
 * ═════════════════════════════════════════════════════════════════
 *
 * ■ ENEMY_STATS … 敵1体ごとの基本値（ウェーブ1・危険度0のときの値）
 *   hp: 体力 / speed: 移動速度(m/秒) / dps: 自陣に張り付いた時の毎秒ダメージ（遠距離の敵は1発のダメージの元）
 *   radius: 当たり判定の大きさ / gold: 倒した時のコイン / xp: 経験値
 *   fromWave: 出現し始めるウェーブ / weight: 出現しやすさ（0 = ウェーブの通常出現なし）
 *   能力（あるものだけ）：
 *     armor: ダメージ軽減率（0.5 = 半減、炎・毒・トゲは軽減されない）
 *     shield: 攻撃を完全に防ぐ回数（雷・炎・毒・トゲは防げない）
 *     regen: 2秒攻撃されないと毎秒 最大HPのこの割合だけ回復
 *     blink: ときどき前に跳ぶ距離(m)
 *     revive: true = 一度だけHP半分で復活 / kamikaze: true = 自陣で自爆（dps = 自爆ダメージ）
 *     heavy: true = 重い（転がるダイスを止める） / flying: true = 飛行（転がるダイスが当たらない）
 *     rangedStopZ: 遠距離攻撃を始める位置（数字が小さいほど遠く。-24 なら自陣から24m）
 *     split: 倒すと分裂（n: 数、hpFrac: 分裂体のHP割合）
 *   ボス（ai）：summon 呼び出す数 / every 呼び出し間隔(秒) / shootEvery 弾の間隔 / landAt 着地するHP割合 / enrageAt 激昂するHP割合
 *
 * ■ THREATS … 危険度ごとの強さ（0〜20。11〜20 は 1〜10 のステージの強化版「・極」）
 * ■ WAVE … ウェーブが進むごとの強さの伸び
 * ■ ELITE … 精鋭（金色のオーラの強敵）
 */

export interface EnemyCfg {
  name: string;
  desc: string;
  hp: number;
  speed: number;
  dps: number;
  radius: number;
  gold: number;
  xp: number;
  fromWave: number;
  weight: number;
  armor?: number;
  shield?: number;
  regen?: number;
  blink?: number;
  revive?: boolean;
  kamikaze?: boolean;
  heavy?: boolean;
  flying?: boolean;
  rangedStopZ?: number;
  hoverY?: number;
  split?: { n: number; hpFrac: number };
  ai?: { summon?: number; every?: number; shootEvery?: number; landAt?: number; enrageAt?: number };
}

export const ENEMY_STATS: Record<string, EnemyCfg> = {
  grunt: { name: 'ゴブリン', desc: '基本の雑兵。数で押してくる。', hp: 10, speed: 2.2, dps: 5, radius: 0.5, gold: 1, xp: 1, fromWave: 1, weight: 10 },
  runner: { name: 'ウルフ', desc: '足が速い。早めに処理しよう。', hp: 6, speed: 4.2, dps: 4, radius: 0.45, gold: 1, xp: 1, fromWave: 3, weight: 6 },
  tank: { name: '重装オーク', desc: '硬く重い。転がるダイスを止めてしまう。', hp: 55, speed: 1.2, dps: 12, radius: 0.85, gold: 4, xp: 4, fromWave: 5, weight: 3, heavy: true },
  archer: { name: 'ゴブリン弓兵', desc: '遠くから自陣を狙い撃つ。遠投で仕留めよう。', hp: 12, speed: 2, dps: 6, radius: 0.5, gold: 2, xp: 2, fromWave: 7, weight: 3, rangedStopZ: -24 },
  bat: { name: '吸血コウモリ', desc: '飛行。転がるダイスは当たらない。着弾や雷で撃ち落とせ。', hp: 8, speed: 3, dps: 4, radius: 0.5, gold: 1, xp: 1, fromWave: 9, weight: 4, flying: true },
  shaman: { name: 'シャーマン', desc: '周囲の仲間を回復する。優先して狙え。', hp: 20, speed: 1.6, dps: 3, radius: 0.55, gold: 3, xp: 3, fromWave: 12, weight: 2 },
  slime: { name: 'ビッグスライム', desc: '倒すと2匹に分裂する。', hp: 22, speed: 1.7, dps: 6, radius: 0.7, gold: 2, xp: 2, fromWave: 15, weight: 3, split: { n: 2, hpFrac: 0.35 } },
  slimelet: { name: 'スライム', desc: '', hp: 8, speed: 2.4, dps: 3, radius: 0.4, gold: 0, xp: 1, fromWave: 999, weight: 0 },
  scorpion: { name: '砂漠サソリ', desc: '素早く硬い砂漠のサソリ。', hp: 14, speed: 3.2, dps: 5, radius: 0.55, gold: 1, xp: 1, fromWave: 2, weight: 6 },
  mummy: { name: 'ミイラ', desc: '一度倒しても半分の体力で起き上がる。', hp: 16, speed: 1.8, dps: 5, radius: 0.5, gold: 2, xp: 2, fromWave: 4, weight: 4, revive: true },
  snowman: { name: '雪だるま', desc: '倒すと転がる雪玉2つに分かれる。', hp: 26, speed: 1.6, dps: 5, radius: 0.65, gold: 2, xp: 2, fromWave: 3, weight: 4, split: { n: 2, hpFrac: 0.35 } },
  snowball: { name: '雪玉', desc: '', hp: 8, speed: 2.8, dps: 3, radius: 0.4, gold: 0, xp: 1, fromWave: 999, weight: 0 },
  yeti: { name: 'イエティ', desc: '巨体の雪男。転がるダイスを止めてしまう。', hp: 60, speed: 1.1, dps: 10, radius: 0.9, gold: 4, xp: 4, fromWave: 6, weight: 3, heavy: true },
  imp: { name: '火の精', desc: '素早く飛び回る。転がるダイスは当たらない。', hp: 9, speed: 3.4, dps: 4, radius: 0.45, gold: 1, xp: 1, fromWave: 3, weight: 5, flying: true, hoverY: 1.4 },
  magma: { name: 'マグマゴーレム', desc: '溶岩の巨人。倒すと火の精を2体生み出す。', hp: 80, speed: 0.9, dps: 12, radius: 0.95, gold: 5, xp: 5, fromWave: 5, weight: 3, heavy: true, split: { n: 2, hpFrac: 0.15 } },
  ghost: { name: 'ゴースト', desc: '宙に浮く亡霊。転がるダイスはすり抜ける。', hp: 12, speed: 2.2, dps: 4, radius: 0.5, gold: 1, xp: 1, fromWave: 2, weight: 4, flying: true, hoverY: 0.7 },
  skeleton: { name: 'スケルトン', desc: '倒しても一度だけ起き上がる骸骨兵。', hp: 10, speed: 2.3, dps: 5, radius: 0.5, gold: 1, xp: 1, fromWave: 3, weight: 6, revive: true },
  boss_ogre: { name: 'オーガキング', desc: '手下を呼び出す巨人。', hp: 280, speed: 1, dps: 18, radius: 1.6, gold: 60, xp: 30, fromWave: 999, weight: 0, heavy: true, ai: { summon: 3, every: 6.5 } },
  boss_dragon: { name: '紅蓮のドラゴン', desc: '飛行しながら火球を吐き、コウモリを呼ぶ。転がるダイスは届かない。', hp: 380, speed: 1.1, dps: 20, radius: 1.8, gold: 150, xp: 60, fromWave: 999, weight: 0, flying: true, ai: { summon: 3, every: 3.6, shootEvery: 3.6, landAt: 0.7 } },
  boss_lord: { name: '魔王ダイスイーター', desc: '最終ウェーブの主。HPが減ると激昂する。', hp: 700, speed: 0.7, dps: 60, radius: 2, gold: 400, xp: 100, fromWave: 999, weight: 0, heavy: true, ai: { summon: 4, every: 6, enrageAt: 0.5 } },
  mage: { name: 'ゴブリン魔術師', desc: 'かなり遠くから呪いの弾を撃つ。', hp: 14, speed: 1.8, dps: 6, radius: 0.5, gold: 2, xp: 2, fromWave: 12, weight: 2, rangedStopZ: -27 },
  cobra: { name: '砂吐きコブラ', desc: '鎌首をもたげて毒の砂を吐きかける。', hp: 12, speed: 2.2, dps: 5, radius: 0.5, gold: 2, xp: 2, fromWave: 4, weight: 4, rangedStopZ: -22 },
  icewitch: { name: '氷の魔女', desc: '遠くから氷の礫を放つ魔女。', hp: 14, speed: 1.7, dps: 6, radius: 0.5, gold: 2, xp: 2, fromWave: 5, weight: 3, rangedStopZ: -25 },
  salamander: { name: 'サラマンダー', desc: '火の玉を吐く火トカゲ。', hp: 16, speed: 2, dps: 6, radius: 0.55, gold: 2, xp: 2, fromWave: 4, weight: 4, rangedStopZ: -21 },
  banshee: { name: 'バンシー', desc: '宙に浮き、叫び声の弾を飛ばす。転がるダイスは当たらない。', hp: 12, speed: 2.2, dps: 5, radius: 0.5, gold: 2, xp: 2, fromWave: 5, weight: 3, flying: true, rangedStopZ: -23, hoverY: 1.6 },
  boss_worm: { name: 'サンドワーム', desc: '砂の大蛇。砂漠サソリを呼び出す。', hp: 300, speed: 1, dps: 18, radius: 1.5, gold: 60, xp: 30, fromWave: 999, weight: 0, heavy: true, ai: { summon: 3, every: 6 } },
  boss_pharaoh: { name: 'ファラオ', desc: '呪いの弾を放ち、ミイラを蘇らせる王。HPが減ると激昂する。', hp: 400, speed: 0.9, dps: 22, radius: 1.5, gold: 150, xp: 60, fromWave: 999, weight: 0, heavy: true, ai: { summon: 3, every: 3.4, shootEvery: 3.4, enrageAt: 0.4 } },
  boss_yetiking: { name: 'イエティキング', desc: '雪山の王。雪玉を転がしてくる。', hp: 320, speed: 0.9, dps: 20, radius: 1.6, gold: 60, xp: 30, fromWave: 999, weight: 0, heavy: true, ai: { summon: 4, every: 6 } },
  boss_frostdragon: { name: 'フロストドラゴン', desc: '氷の息を吐く竜。HP70%で地上に降りる。', hp: 380, speed: 1.1, dps: 20, radius: 1.8, gold: 150, xp: 60, fromWave: 999, weight: 0, flying: true, ai: { summon: 3, every: 3.6, shootEvery: 3.6, landAt: 0.7 } },
  boss_titan: { name: 'ラーヴァタイタン', desc: '溶岩の巨人の王。火の精を生み出し続ける。', hp: 320, speed: 0.85, dps: 22, radius: 1.7, gold: 60, xp: 30, fromWave: 999, weight: 0, heavy: true, ai: { summon: 3, every: 6 } },
  boss_phoenix: { name: 'フェニックス', desc: '不死鳥。倒しても一度だけ蘇る。飛行中は転がるダイスが届かない。', hp: 220, speed: 1.2, dps: 18, radius: 1.7, gold: 150, xp: 60, fromWave: 999, weight: 0, revive: true, flying: true, ai: { summon: 2, every: 3.4, shootEvery: 3.4 } },
  boss_reaper: { name: '死神', desc: '宙を漂う死神。ゴーストを呼び出す。', hp: 280, speed: 1.1, dps: 20, radius: 1.4, gold: 60, xp: 30, fromWave: 999, weight: 0, flying: true, hoverY: 1, ai: { summon: 3, every: 6 } },
  boss_lich: { name: 'リッチ', desc: '不死の魔術師。呪いの弾とスケルトンで攻め、一度だけ蘇る。', hp: 300, speed: 0.9, dps: 22, radius: 1.5, gold: 150, xp: 60, fromWave: 999, weight: 0, revive: true, heavy: true, ai: { summon: 4, every: 3.5, shootEvery: 3.5 } },
  harpy: { name: 'ハーピー', desc: '空を素早く飛ぶ鳥人。転がるダイスは当たらない。', hp: 12, speed: 3.6, dps: 5, radius: 0.5, gold: 1, xp: 1, fromWave: 2, weight: 5, flying: true, hoverY: 1.6 },
  gargoyle: { name: 'ガーゴイル', desc: '石の体でダメージを半減する。炎・毒・トゲの罠は軽減されない。', hp: 30, speed: 1.5, dps: 8, radius: 0.65, gold: 3, xp: 3, fromWave: 4, weight: 4, armor: 0.5 },
  stormcloud: { name: '雷雲の精', desc: '空の上から雷を落としてくる。', hp: 14, speed: 2, dps: 7, radius: 0.55, gold: 2, xp: 2, fromWave: 5, weight: 2, flying: true, rangedStopZ: -24, hoverY: 2 },
  crab: { name: 'カニ兵', desc: 'ハサミの盾で最初の2回の攻撃を完全に防ぐ。雷・炎・毒・トゲは防げない。', hp: 16, speed: 2, dps: 6, radius: 0.6, gold: 2, xp: 2, fromWave: 2, weight: 6, shield: 2 },
  jelly: { name: 'オオクラゲ', desc: '宙を漂い、倒すと小クラゲ2匹に分かれる。転がるダイスは当たらない。', hp: 22, speed: 1.8, dps: 5, radius: 0.6, gold: 2, xp: 2, fromWave: 3, weight: 4, flying: true, hoverY: 0.8, split: { n: 2, hpFrac: 0.35 } },
  jellylet: { name: '小クラゲ', desc: '', hp: 8, speed: 2.4, dps: 3, radius: 0.4, gold: 0, xp: 1, fromWave: 999, weight: 0, flying: true, hoverY: 0.7 },
  merman: { name: '半魚人', desc: '槍の先から水の弾を撃ち出す。', hp: 15, speed: 2, dps: 6, radius: 0.5, gold: 2, xp: 2, fromWave: 4, weight: 4, rangedStopZ: -23 },
  clockwork: { name: 'ゼンマイ兵', desc: '真鍮の装甲でダメージを3割カット。炎・毒・トゲの罠は軽減されない。', hp: 18, speed: 2, dps: 6, radius: 0.5, gold: 2, xp: 2, fromWave: 2, weight: 5, armor: 0.3 },
  bomber: { name: 'ボム兵', desc: '自陣にたどり着くと自爆して大ダメージ。最優先で倒せ。', hp: 8, speed: 3.4, dps: 20, radius: 0.45, gold: 1, xp: 1, fromWave: 3, weight: 3, kamikaze: true },
  cannon: { name: '砲撃ロボ', desc: 'はるか遠くから砲弾を撃ち込む重いロボ。転がるダイスを止めてしまう。', hp: 30, speed: 1.2, dps: 7, radius: 0.8, gold: 4, xp: 4, fromWave: 7, weight: 2, heavy: true, rangedStopZ: -28 },
  troll: { name: '沼トロール', desc: '2秒間攻撃されないと傷がみるみる再生する。炎や毒で再生を止めろ。', hp: 50, speed: 1.2, dps: 11, radius: 0.85, gold: 4, xp: 4, fromWave: 4, weight: 3, regen: 0.06, heavy: true },
  frog: { name: '毒ガエル', desc: 'ときどき大きく跳ねて一気に距離を詰める。', hp: 12, speed: 2.3, dps: 5, radius: 0.5, gold: 1, xp: 1, fromWave: 2, weight: 6, blink: 4 },
  witch: { name: '沼の魔女', desc: '遠くから酸の雫を投げつける。', hp: 15, speed: 1.8, dps: 6, radius: 0.5, gold: 2, xp: 2, fromWave: 4, weight: 3, rangedStopZ: -25 },
  shadowknight: { name: '影の騎士', desc: '盾で2回まで攻撃を防ぎ、鎧でダメージを3割カット。雷・炎・毒が有効。', hp: 26, speed: 1.7, dps: 9, radius: 0.6, gold: 3, xp: 3, fromWave: 3, weight: 4, armor: 0.3, shield: 2 },
  voidbeast: { name: '虚無の獣', desc: '空間を跳んで瞬時に間合いを詰める。', hp: 18, speed: 3.2, dps: 6, radius: 0.55, gold: 2, xp: 2, fromWave: 3, weight: 4, blink: 4 },
  starseer: { name: '星詠み', desc: '宙に浮かび、星の光を遠くから撃ち込む。', hp: 16, speed: 2, dps: 7, radius: 0.5, gold: 2, xp: 2, fromWave: 4, weight: 3, flying: true, rangedStopZ: -27, hoverY: 1.6 },
  boss_roc: { name: 'ロック鳥', desc: '天空の巨鳥。ハーピーを呼び、HP60%で地上に降りる。', hp: 320, speed: 1.2, dps: 18, radius: 1.8, gold: 60, xp: 30, fromWave: 999, weight: 0, flying: true, ai: { summon: 3, every: 5, landAt: 0.6 } },
  boss_storm: { name: '嵐の巨人', desc: '雷を投げつけハーピーを呼ぶ巨人。鎧でダメージを軽減し、HPが減ると激昂する。', hp: 340, speed: 0.85, dps: 24, radius: 1.6, gold: 150, xp: 60, fromWave: 999, weight: 0, armor: 0.15, heavy: true, ai: { summon: 2, every: 3.4, shootEvery: 3.4, enrageAt: 0.3 } },
  boss_kraken: { name: 'クラーケン', desc: '深海の大ダコ。触手で4回まで攻撃を防ぎ、カニ兵を呼ぶ。', hp: 340, speed: 0.95, dps: 20, radius: 1.7, gold: 60, xp: 30, fromWave: 999, weight: 0, shield: 4, heavy: true, ai: { summon: 3, every: 6 } },
  boss_leviathan: { name: 'リヴァイアサン', desc: '海の竜王。水の弾とクラゲで攻め、一度だけ蘇る。', hp: 400, speed: 0.95, dps: 24, radius: 1.7, gold: 150, xp: 60, fromWave: 999, weight: 0, revive: true, heavy: true, ai: { summon: 2, every: 3.4, shootEvery: 3.4 } },
  boss_golem: { name: '機械ゴーレム', desc: '装甲でダメージを軽減する歯車仕掛けの巨人。ボム兵を送り出す。', hp: 250, speed: 0.85, dps: 22, radius: 1.7, gold: 60, xp: 30, fromWave: 999, weight: 0, armor: 0.25, heavy: true, ai: { summon: 2, every: 7 } },
  boss_mecha: { name: '機甲竜', desc: '鋼鉄の竜。砲弾を撃ちゼンマイ兵を降下させる。HP60%で着地する。', hp: 380, speed: 1.1, dps: 22, radius: 1.8, gold: 150, xp: 60, fromWave: 999, weight: 0, armor: 0.1, flying: true, ai: { summon: 2, every: 3.4, shootEvery: 3.4, landAt: 0.6 } },
  boss_hydra: { name: 'ヒドラ', desc: '再生する多頭の蛇。毒ガエルを呼び、一度だけ蘇る。', hp: 240, speed: 0.95, dps: 20, radius: 1.7, gold: 60, xp: 30, fromWave: 999, weight: 0, regen: 0.012, revive: true, heavy: true, ai: { summon: 3, every: 6 } },
  boss_swamplord: { name: '沼の主', desc: '酸を吐き毒ガエルを生み出す沼の巨人。再生し、HPが減ると激昂する。', hp: 440, speed: 0.85, dps: 24, radius: 1.7, gold: 150, xp: 60, fromWave: 999, weight: 0, regen: 0.01, heavy: true, ai: { summon: 3, every: 3.4, shootEvery: 3.4, enrageAt: 0.4 } },
  boss_eye: { name: '虚無の眼', desc: '宙に浮かぶ巨大な眼。呪いの弾と虚無の獣で攻め、HP50%で降りてくる。', hp: 360, speed: 1, dps: 20, radius: 1.7, gold: 60, xp: 30, fromWave: 999, weight: 0, flying: true, ai: { summon: 2, every: 3.4, shootEvery: 3.4, landAt: 0.5 } },
  boss_chaos: { name: '混沌竜', desc: '星を喰らう竜。雷を吐き影の騎士を呼ぶ。HP60%で着地し、一度だけ蘇る。', hp: 440, speed: 1.1, dps: 26, radius: 1.8, gold: 150, xp: 60, fromWave: 999, weight: 0, revive: true, flying: true, ai: { summon: 2, every: 3.4, shootEvery: 3.4, landAt: 0.6 } },
};

/**
 * 危険度ごとの強さ（上から 危険度0, 1, 2 … 10）
 *   hp: 敵HPの倍率 / hpPerWave: ウェーブごとのHP追加の伸び(%、複利) / dmgPerWave: ウェーブごとの攻撃力の伸び(%)
 *   gold: コイン倍率 / shield: 敵のシールド（最大HPの%、0 = なし） / stageHp: そのステージ専用のHP倍率
 *   エンドレスは危険度5の値を使う。
 */
export const THREATS: { hp: number; hpPerWave: number; dmgPerWave: number; gold: number; shield: number; stageHp: number }[] = [
  { hp: 1, hpPerWave: 0, dmgPerWave: 0, gold: 1, shield: 0, stageHp: 1 }, // 0 草原の盤
  { hp: 2.4, hpPerWave: 0.8, dmgPerWave: 1.2, gold: 1.39, shield: 0, stageHp: 1 }, // 1 砂漠の盤
  { hp: 4.4, hpPerWave: 1.6, dmgPerWave: 2.4, gold: 1.86, shield: 0, stageHp: 1 }, // 2 氷雪の盤
  { hp: 7, hpPerWave: 2.4, dmgPerWave: 3.6, gold: 2.41, shield: 10, stageHp: 1 }, // 3 火山の盤
  { hp: 9.18, hpPerWave: 2.88, dmgPerWave: 4.32, gold: 3.04, shield: 13, stageHp: 1 }, // 4 墓地の盤
  { hp: 12.32, hpPerWave: 3.36, dmgPerWave: 5.04, gold: 3.75, shield: 16, stageHp: 1.3 }, // 5 魔界の盤
  { hp: 18.4, hpPerWave: 4, dmgPerWave: 6, gold: 4.54, shield: 19, stageHp: 1.2 }, // 6 天空の盤
  { hp: 23.4, hpPerWave: 4.64, dmgPerWave: 6.96, gold: 5.41, shield: 22, stageHp: 1.4 }, // 7 深海の盤
  { hp: 26.68, hpPerWave: 5.28, dmgPerWave: 7.92, gold: 6.36, shield: 25, stageHp: 1.3 }, // 8 機械の盤
  { hp: 27.456, hpPerWave: 5.92, dmgPerWave: 8.88, gold: 7.39, shield: 28, stageHp: 1.45 }, // 9 毒沼の盤
  { hp: 34.44, hpPerWave: 6.56, dmgPerWave: 9.84, gold: 8.5, shield: 31, stageHp: 1.25 }, // 10 混沌の盤
  { hp: 44.8, hpPerWave: 7.2, dmgPerWave: 10.8, gold: 9.95, shield: 34, stageHp: 1 }, // 11 砂漠の盤・極
  { hp: 58.2, hpPerWave: 7.84, dmgPerWave: 11.76, gold: 11.64, shield: 37, stageHp: 1 }, // 12 氷雪の盤・極
  { hp: 75.7, hpPerWave: 8.48, dmgPerWave: 12.72, gold: 13.61, shield: 40, stageHp: 1 }, // 13 火山の盤・極
  { hp: 98.4, hpPerWave: 9.12, dmgPerWave: 13.68, gold: 15.93, shield: 43, stageHp: 1 }, // 14 墓地の盤・極
  { hp: 127.9, hpPerWave: 9.76, dmgPerWave: 14.64, gold: 18.64, shield: 46, stageHp: 1.3 }, // 15 魔界の盤・極
  { hp: 166.2, hpPerWave: 10.4, dmgPerWave: 15.6, gold: 21.8, shield: 49, stageHp: 1.2 }, // 16 天空の盤・極
  { hp: 216.1, hpPerWave: 11.04, dmgPerWave: 16.56, gold: 25.51, shield: 52, stageHp: 1.4 }, // 17 深海の盤・極
  { hp: 280.9, hpPerWave: 11.68, dmgPerWave: 17.52, gold: 29.85, shield: 55, stageHp: 1.3 }, // 18 機械の盤・極
  { hp: 365.2, hpPerWave: 12.32, dmgPerWave: 18.48, gold: 34.92, shield: 58, stageHp: 1.45 }, // 19 毒沼の盤・極
  { hp: 474.8, hpPerWave: 12.96, dmgPerWave: 19.44, gold: 40.86, shield: 61, stageHp: 1.25 }, // 20 混沌の盤・極
];

/** ウェーブが進むごとの強さ（危険度に関係なく全員にかかる） */
export const WAVE = {
  hpGrowth: 1.165, // 1ウェーブごとのHP倍率（複利）
  hpLinear: 0.03, // さらに1ウェーブごとに +3%
  lateFrom: 12, // このウェーブ以降は…
  lateHp: 0.08, // …1ウェーブごとにさらに +8%
  dmgPerWave: 0.07, // 攻撃力 +7% / ウェーブ
  speedPerWave: 0.01, // 移動速度 +1% / ウェーブ（最大 +30%）
  countBase: 8, // 1ウェーブの敵の数 = countBase + countPerWave × ウェーブ + countQuad × ウェーブ²
  countPerWave: 2,
  countQuad: 0.03,
  // ── エンドレスの後半（softFrom より後のウェーブ）──
  // それまでの「毎ウェーブ ×1.27 前後」の伸びを、ウェーブが進むほど (softFrom ÷ ウェーブ)^softDecay の割合に弱める。
  // softDecay 1 → W60でW30の約130倍・W100で約5000倍（毎ウェーブの伸びが W40で+18% → W60で+12% → W100で+7%）。
  // 数字を大きくするほど後半がゆるやか（1.5 なら W100 で約300倍）。0 にすると今までどおり（伸びが落ちない）。
  // 敵の数も softFrom 以降は加速せず、一定のペースで増える。ステージ（最大W30）には影響しない。
  softFrom: 30,
  softDecay: 1,
  goldBase: 0.34, // 倒した時のコイン倍率 = goldBase × (1 + goldPerWave × (ウェーブ-1))
  goldPerWave: 0.06,
};

/** 精鋭（W6以降にときどき出る金色の強敵。倒すと宝箱） */
export const ELITE = {
  fromWave: 6,
  chance: 0.12, // 出現確率 = chance + chancePerWave × ウェーブ
  chancePerWave: 0.006,
  hpMul: 7,
  dmgMul: 2,
  speedMul: 0.85,
  sizeMul: 1.3,
  rewardMul: 3, // コイン・経験値の倍率
};
