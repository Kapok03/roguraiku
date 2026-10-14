import { CODES, type GiftCode } from '../config/codes';
import { CARD_MAP } from './cards';
import { DICE_MAP, type SaveData } from './meta';
import { gaugeAt } from './heat';

export type GiftResult = { kind: 'ok'; code: string; gift: GiftCode; unlocked: string[] } | { kind: 'used' } | { kind: 'expired' };

/**
 * プレゼントコード (config/codes.ts): each code works once per save.
 * Returns null when the text is not a gift code at all.
 */
export function redeemGift(save: SaveData, text: string, today: string): GiftResult | null {
  const code = text.trim();
  const gift = Object.prototype.hasOwnProperty.call(CODES, code) ? CODES[code] : undefined;
  if (!gift) return null;
  if (save.usedCodes?.includes(code)) return { kind: 'used' };
  if (gift.until && today > gift.until) return { kind: 'expired' };
  (save.usedCodes ??= []).push(code);
  if (gift.coins) {
    save.coins += gift.coins;
    save.totalCoins += gift.coins;
  }
  const unlocked: string[] = [];
  for (const id of gift.unlock ?? []) {
    if (!CARD_MAP[id] && !DICE_MAP[id]) continue;
    // researchable things count as researched; 刻印ゲージ rewards are opened for this save
    if (gaugeAt(id) === undefined && (CARD_MAP[id]?.unlock || DICE_MAP[id]?.unlock)) save.research[id] = true;
    else (save.codeUnlocks ??= {})[id] = true;
    unlocked.push(CARD_MAP[id]?.name ?? DICE_MAP[id]?.name ?? id);
  }
  if (gift.title) (save.titles ??= {})[gift.title] ??= today;
  return { kind: 'ok', code, gift, unlocked };
}
