import { CARD_TAGS } from '../config/cards';

/** カードのタグの大きさ・色を config/cards.ts の CARD_TAGS から作って貼る */
export function applyTagStyle() {
  const T = CARD_TAGS;
  const c = T.colors;
  const col = (sel: string, [bg, fg]: [string, string]) => `${sel} { background: ${bg}; color: ${fg}; }`;
  const css = `
.tag { font-size: ${T.size}px; font-weight: ${T.weight}; padding: 1px 6px; }
.lcard .tag { font-size: ${T.cardSize}px; padding: 0 5px; line-height: 1.45; }
.lcard .lname .tags { flex-wrap: wrap; gap: 3px; row-gap: 3px; justify-content: center; align-items: center; }
.lcard .lv { font-size: ${T.cardSize + 1}px; font-weight: ${T.weight}; color: ${c.lv[1]}; background: ${c.lv[0]}; padding: 0 3px; border-radius: 3px; }
${col('.tag-skill', c.skill)}
${col('.tag-stat, .lcard .tag-stat', c.stat)}
${col('.tag-evo', c.evo)}
${col('.tag-new', c.new)}
${col('.tag-hint, .lcard .tag-hint', c.synergy)}
${col('.tag-hint-evo, .lcard .tag-hint-evo', c.evoHint)}
`;
  let el = document.getElementById('tag-style');
  if (!el) {
    el = document.createElement('style');
    el.id = 'tag-style';
    document.head.appendChild(el);
  }
  el.textContent = css;
}
