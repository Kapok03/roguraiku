/**
 * ═════════════════════════════════════════════════════════════════
 *  プレゼントコードの設定ファイル（そのセーブデータで1度だけ使えるコード）
 * ═════════════════════════════════════════════════════════════════
 *
 * 設定画面の「総プレイ時間」を3回タップすると開くコード入力で入力すると、書いたものがもらえる。
 * 同じセーブデータでは1つのコードにつき1度だけ（セーブデータを削除するとまた使える）。
 * コードは大文字・小文字を区別する。左側の '…' がコード。
 *
 *   coins   : もらえるコイン
 *   unlock  : 解放されるカード・ダイスの名前（研究していなくても、刻印ゲージが届いていなくても使えるようになる）
 *             例) ['gravity', 'evo_blackhole', 'd_gold']
 *             カードの名前は config/cards.ts、ダイスの名前は config/balance.ts の DICE を参照
 *   message : 入力した時に出るメッセージ（書かなければ、もらったものが自動で表示される）
 *   until   : この日まで使える（'YYYY-MM-DD'。書かなければいつでも）
 *
 * ※ 'kapok' / 'kapokm' と config/achievements.ts の code に書いたものは別の用途なので使わないこと。
 */

export interface GiftCode {
  coins?: number;
  unlock?: string[];
  message?: string;
  until?: string;
}

export const CODES: Record<string, GiftCode> = {
  michi: { coins: 30_000 },
  welcome: { coins: 10_000,},
};
