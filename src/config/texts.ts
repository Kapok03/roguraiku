/**
 * ═════════════════════════════════════════════════════════════════
 *  テキスト設定ファイル（カード・永久強化・ダイスの名前と説明文）
 * ═════════════════════════════════════════════════════════════════
 *
 * 説明文の {○○} の部分には、設定ファイル（config/cards.ts・config/balance.ts）の数値が
 * レベルに合わせて自動で入る。文章は自由に書き換えてOK（{○○} を消せばその数字は表示されない）。
 *
 * 一部のカードには「条件付きの文」（例：氷結の freeze）があり、
 * 条件を満たした時だけ desc の {freeze} の位置に入る。
 *
 * 敵の名前・説明文は config/enemies.ts にある。
 */

/** {key} を値に置き換える */
export function fillText(tpl: string, vars: Record<string, string | number>): string {
  return tpl.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export const CARD_TEXT: Record<string, { name: string; desc: string; [part: string]: string }> = {
  power: { name: '研がれた角', desc: '攻撃力 +{atk}%（合計 +{total}%）' },
  reload: { name: '早撃ち', desc: 'ダイス装填速度 +{reload}%（合計 +{total}%）' },
  stock: { name: '大きなポーチ', desc: 'ダイスの最大ストック +{stock}、装填速度 +{reload}%（合計 ストック+{totalStock}・装填+{totalReload}%）' },
  size: { name: '巨大化', desc: 'ダイスの大きさ +{size}%・ダメージ +{atk}%（合計 +{totalSize}%・+{totalAtk}%）' },
  pierce: { name: '重量級', desc: '貫通 +{pierce}、転がる距離 +{dist}%、転がりダメージ +{dmg}%（合計 貫通+{totalPierce}・距離+{totalDist}%・+{totalDmg}%）。重い敵には残り貫通ぶん大ダメージ' },
  wall: { name: 'ライフアップ', desc: '最大ライフ +{life}%（合計 +{total}%、取得時に回復）' },
  regen: { name: 'リジェネ', desc: 'ライフが毎秒 最大ライフの{regen}% 回復' },
  armor: { name: 'お守り', desc: '自陣に入られた時のライフ減少 -{reduce}%（合計 -{total}%）' },
  xp: { name: '学習', desc: '獲得経験値 +{xp}%（合計 +{total}%）' },
  greed: { name: '強欲', desc: '獲得コイン +{gold}%（合計 +{total}%）' },
  loaded: { name: 'イカサマ', desc: '最低出目 +{min}（{from}〜6が出る）' },
  multi: { name: 'マルチスロー', desc: '1回の投擲でダイス +{dice}個（合計 +{total}個）' },
  six: { name: '会心の六', desc: '出目6のダメージ ×{mul}' },
  snake: { name: '1の逆襲', desc: '出目1のダメージが ×{mul}（イカサマと相性最悪）' },
  moat: { name: 'ぬかるみマス', desc: '自陣から{range}マス(m)以内の敵の移動速度 -{slow}%' },
  luck: { name: '四つ葉', desc: 'レアカードが出やすくなる（幸運+{luck}）、コイン +{gold}%' },
  slayer: { name: '巨人殺し', desc: 'ボス・精鋭へのダメージ +{dmg}%（合計 +{total}%）' },
  vampire: { name: '吸血の刻印', desc: '与えたダメージの{heal}%ぶんライフを回復（毎秒 最大ライフの{cap}%まで）' },
  shieldbreak: { name: 'シールド砕き', desc: '敵のシールドへのダメージ +{dmg}%（合計 +{total}%）' },
  farshot: { name: '遠当て', desc: '自陣から{range}mより遠くの敵へのダメージ +{dmg}%（合計 +{total}%）' },
  closeguard: { name: '水際の守り', desc: '自陣から{range}m以内の敵へのダメージ +{dmg}%（合計 +{total}%）' },
  amplify: { name: '魔力増幅', desc: '雷撃・爆発・炎・毒などスキルの効果ダメージ +{dmg}%（合計 +{total}%）' },
  crit: { name: '会心', desc: 'ダイスの攻撃が{chance}%の確率で会心（ダメージ×{mul}）' },
  adversity: { name: '逆境', desc: 'ライフが{life}%以下の時、与えるダメージ +{dmg}%' },
  antiair: { name: '対空', desc: '飛行の敵へのダメージ +{dmg}%（合計 +{total}%）' },
  armorpierce: { name: '鎧通し', desc: '敵の装甲（ダメージ軽減）を{ignore}%無視する' },
  hyena: { name: 'ハイエナ', desc: '精鋭（宝箱持ち）の出現率 +{elite}%、宝箱の選択肢 +{choices}' },
  glass: { name: 'ガラスの大砲', desc: '攻撃力 +{atk}%、ただし最大ライフ -{life}%' },
  lightning: { name: '雷撃ダイス', desc: '止まったダイスから雷が {targets}体 に連鎖（{mul}ダメージ）' },
  frost: { name: '氷結ダイス', desc: '当たった敵を {slow} 減速、減速中は被ダメージ +{vuln}{freeze}', freeze: '、{chance}で凍結' },
  thorns: { name: 'トゲの罠マス', desc: '自陣から{range}m以内の敵に毎秒 攻撃力×{mul} のダメージ（ぬかるみマスと好相性）' },
  explosion: { name: '爆裂ダイス', desc: '着弾時に爆発（半径{radius}m / {mul}ダメージ）' },
  fire: { name: '火炎ダイス', desc: '止まった場所が燃え上がる（毎秒 攻撃力×{dps}）' },
  split: { name: '分裂ダイス', desc: '止まると小ダイス{count}個に分裂（{mul}ダメージ）' },
  combo: { name: 'ゾロ目', desc: '同時に投げたダイスの出目が揃うと ペア×{pair} / 3つ揃い×{triple}+衝撃波' },
  poison: { name: '毒ダイス', desc: '当たった敵に毒（最大{stacks}スタック）{spread}', spread: '、倒すと周囲{count}体に感染' },
  bounce: { name: '跳弾', desc: '着弾後、{range}m以内の別の敵へ {hops}回 跳ねて追撃（{mul}ダメージ）' },
  turret: { name: 'レーザー砲台', desc: '{interval}秒ごとに砲台がレーザーを発射。直線上の敵を全て貫通（攻撃力×{mul}、ウェーブごとに威力+{growth}%）、当たった敵は{slowTime}秒間 {slow}%減速' },
  gravity: { name: '重力ダイス', desc: '止まった地点に半径{radius}mの敵を引き寄せ圧縮（ボス・大型の敵は吸い込みにくい）' },
  curse: { name: '呪いダイス', desc: '当たった敵を{time}秒間呪い、全ての被ダメージ +{vuln}（雷撃・毒・レーザーと好相性）' },
  typhoon: { name: '台風ダイス', desc: '止まった場所から敵の方へ台風が進む（半径{radius}m・{time}秒）。敵を押し戻しながら毎秒{dps}ダメージ' },
  chain: { name: '誘爆ダイス', desc: 'ダイスで倒した敵が爆発し、周り（半径{radius}m）に最大HPの{pct}のダメージ' },
  soldier: { name: '兵士ダイス', desc: '止まったダイスが{time}秒間兵士になり、近くの敵を攻撃（攻撃力×{mul}・最大{max}体）' },
  meteor: { name: '流星群', desc: '{every}回投げるごとに隕石が{count}個、敵に降り注ぐ（攻撃力×{mul}）' },
  evo_thunder: { name: '雷神の裁き', desc: '【進化】雷撃の連鎖数+{targets}・射程+{range}m、着弾時にも落雷' },
  evo_meteor: { name: 'メテオダイス', desc: '【進化】爆発の範囲+{radius}m・威力×{mul}、跡地が燃える' },
  evo_zero: { name: '絶対零度', desc: '【進化】当たった敵を必ず凍結、凍結中の敵は被ダメージ×{mul}' },
  evo_mitosis: { name: '無限分裂', desc: '【進化】小ダイスが+{extra}個、さらにもう一度{split}個に分裂し威力×{mul}。小ダイスが止まると小さな衝撃波' },
  evo_jackpot: { name: 'ジャックポット', desc: '【進化】ペアが3つ揃い扱いに。揃った衝撃波が敵に当たるとコイン獲得' },
  evo_blackhole: { name: 'ブラックホール', desc: '【進化】重力の範囲×{mul}・ダメージ×{dmg}、吸い込んだ敵に継続ダメージ（ボス・大型の敵は吸い込みにくい）' },
  evo_fortress: { name: '茨の要塞', desc: '【進化】トゲの罠の範囲+{range}m・威力×{mul}、罠の中の敵は{slow}減速' },
  evo_inferno: { name: '煉獄', desc: '【進化】炎の範囲×{radius}・持続×{dur}・威力×{mul}{side}', side: '、さらに炎が左右に燃え広がる' },
  evo_plague: { name: '疫病', desc: '【進化】毒の最大スタック+{stacks}・威力×{mul}、倒すと周囲{count}体に必ず感染' },
  evo_pinball: { name: 'ピンボール', desc: '【進化】跳ねる回数+{hops}・跳ねる距離+{range}m、跳ねても威力が落ちない' },
  evo_megalaser: { name: 'メガレーザー', desc: '【進化】レーザーの発射間隔×{interval}・太さ×{width}・威力×{mul}' },
  evo_doom: { name: '死の宣告', desc: '【進化】ボス・精鋭への呪いの効果×{mul}、呪いの時間+{time}秒' },
  evo_storm: { name: '大嵐', desc: '【進化】台風の大きさ×{radius}・時間×{time}・押し戻し×{push}・威力×{mul}' },
  evo_chainblast: { name: '連鎖爆破', desc: '【進化】誘爆で倒した敵もさらに誘爆する（最大{depth}連鎖）、爆発の範囲+{radius}m' },
  evo_army: { name: 'ダイス軍団', desc: '【進化】1個のダイスから兵士が{per}体、いる時間×{time}・威力×{mul}（最大{max}体）' },
  evo_cataclysm: { name: '天変地異', desc: '【進化】隕石の数×{count}・爆発の範囲+{radius}m' },
  u_heal: { name: 'ポーション', desc: 'ライフを最大ライフの40%回復' },
  u_gold: { name: '金貨袋', desc: 'コインを獲得（ウェーブに応じて増加）' },
};

/**
 * 永久強化（タイトルの強化タブ）
 *   effect: 効果の文。{v} = 今のレベル × perLv（config/balance.ts）、{total} = 基本値 + {v}（参謀・魔導回路）
 *   before: まだ1つも買っていない時に表示する文（無ければ effect を使う）
 */
export const UPGRADE_TEXT: Record<string, { name: string; effect: string; before?: string }> = {
  m_atk: { name: '投擲訓練', effect: '攻撃力 +{v}%' },
  m_reload: { name: '装填機構', effect: '装填速度 +{v}%' },
  m_stock: { name: 'ダイス袋', effect: '最大ストック +{v}' },
  m_crit: { name: '六の目修行', effect: '出目6のダメージ +{v}%' },
  m_size: { name: '大型ダイス', effect: 'ダイスの大きさ +{v}%' },
  m_multi: { name: '二刀流の極意', effect: '最初から1投で2個', before: '最初から1投で2個投げる（巨大サイコロには無効）' },
  m_shield: { name: '盾砕きの技', effect: '敵のシールドへのダメージ +{v}%' },
  m_hp: { name: 'ライフ上限', effect: '最大ライフ +{v}%' },
  m_regen: { name: '回復の加護', effect: '毎秒 最大ライフの{v}%回復' },
  m_armor: { name: '守りの心得', effect: 'ライフ減少 -{v}%' },
  m_revive: { name: '不屈の魂', effect: 'ライフが0になっても1ランに{v}回 全回復して復活', before: 'ライフが0になっても1回だけ全回復して復活する' },
  m_gold: { name: '徴税官', effect: '獲得コイン +{v}%' },
  m_xp: { name: '戦術書庫', effect: '獲得経験値 +{v}%' },
  m_luck: { name: '幸運のお守り', effect: '幸運 +{v}（レアカード出現率UP）' },
  m_reroll: { name: '作戦会議', effect: 'リロール {v}回/ラン' },
  m_banish: { name: '禁書指定', effect: '除外 {v}回/ラン（そのカードは二度と出ない）' },
  m_choice: { name: '参謀', effect: 'カード選択肢 {total}枚', before: 'カード選択肢を増やす' },
  m_slot: { name: '魔導回路', effect: 'スキル枠 {total}' },
  m_auto: { name: '自動装填手', effect: 'ストック満タン時に自動投擲', before: 'ストック満タン時に自動で投擲' },
  m_start: { name: '先行投資', effect: '開始時に {v}回 レベルアップ' },
  m_pick: { name: '英雄の選択', effect: 'ゲーム開始時に全スキルから1つ選べる', before: 'ゲーム開始時に全スキルから好きなものを1つ選んで始められる' },
  m_chest: { name: '宝箱の目利き', effect: '宝箱でスキル・進化素材が出やすい（+{v}%）、Lv3で進化に必要なスキルがLv4に', before: '宝箱でスキルのレベルアップと進化素材が出やすくなる' },
};

/** ダイス（キャラクター）の名前と説明 */
export const DICE_TEXT: Record<string, { name: string; desc: string }> = {
  d_basic: { name: '職人のダイス', desc: '癖のない標準的なダイス。' },
  d_twin: { name: '双子のダイス', desc: '最初から1投で2個。ただしダイスの大きさ -40%。ゾロ目と好相性。' },
  d_gold: { name: '黄金のダイス', desc: 'コイン+60%・経験値+15%。攻撃力 -20%。稼ぎ用。' },
  d_chaos: { name: '混沌のダイス', desc: '出目が 0,0,1,4,8,12。選択肢+1、最大ライフ -30%。' },
  d_jackpot: { name: '一発勝負のダイス', desc: '出目が 0,0,0,0,0,50。大きさ+50%・攻撃力+100%。このダイスの時だけイカサマがLv4まで上がる（Lv4で出目は0か50だけ）。' },
  d_giant: { name: '巨大サイコロ', desc: '1回に1個しか投げられない（二刀流・マルチスロー無効）。代わりに大きさ+200%・貫通無限・攻撃力+50%。装填は30%遅い。' },
};
