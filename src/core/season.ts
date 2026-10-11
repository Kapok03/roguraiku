import { SEASONS, SEASON_ORDER, type SeasonId } from '../config/seasons';
import { TEXT2 as X } from '../config/text_part2';
import { fillText } from '../config/cards';
import { dayDiff, todayKey } from './heat';
import type { StageTheme } from './themes';
import type { SaveData } from './meta';

export { SEASONS, SEASON_ORDER, type SeasonId };

/** board / sky colours of a season */
export function seasonLook(id: SeasonId): StageTheme {
  const c = SEASONS[id];
  return { name: c.name, ...c.board, baseWeight: 1 } as StageTheme;
}

export function isSeasonId(v: unknown): v is SeasonId {
  return typeof v === 'string' && v in SEASONS;
}

/** "today" — the developer-mode date when one is set */
export function effectiveToday(save: SaveData): string {
  return save.debug && save.debugDate ? save.debugDate : todayKey();
}

/** the season whose window (day - before … day + after) contains this date, with the year it belongs to */
export function seasonAt(date: string): { id: SeasonId; key: string } | null {
  const y = Number(date.slice(0, 4));
  for (const id of SEASON_ORDER) {
    const c = SEASONS[id];
    for (const yy of [y - 1, y, y + 1]) {
      const d = dayDiff(`${yy}-${c.day}`, date);
      if (d >= -c.before && d <= c.after) return { id, key: `${id}-${yy}` };
    }
  }
  return null;
}

/** the season a calendar-following ON setting shows: the next one whose window hasn't ended yet */
export function upcomingSeason(date: string): SeasonId {
  const y = Number(date.slice(0, 4));
  let best: SeasonId = SEASON_ORDER[0];
  let bd = Infinity;
  for (const id of SEASON_ORDER) {
    const c = SEASONS[id];
    for (const yy of [y - 1, y, y + 1]) {
      const d = dayDiff(date, `${yy}-${c.day}`); // days until the day
      if (d + c.after >= 0 && d < bd) {
        bd = d;
        best = id;
      }
    }
  }
  return best;
}

/**
 * シーズンの切り替え (on load / back at the menu). Returns a message when it changed.
 *  - while シーズン is ON it follows the calendar: once a season is over the next one is shown
 *    (developer mode keeps the season picked by hand, unless `follow`)
 *  - シーズンの自動切り替え: each season turns ON by itself once, `before` days ahead of its day
 *    (turning it OFF afterwards keeps it OFF until the next season)
 */
export function autoSeason(save: SaveData, follow = !save.debug): string | null {
  const st = save.settings;
  const today = effectiveToday(save);
  let msg: string | null = null;
  if (follow && st.season && st.season !== 'none') {
    const up = upcomingSeason(today);
    if (up !== st.season) {
      st.season = up;
      msg = fillText(X.season.changed, { name: SEASONS[up].name });
    }
  }
  if (st.seasonAuto === false) return msg;
  // the developer-mode date keeps its own record, so testing doesn't use up the real one
  const log = save.debug && save.debugDate ? (save.debugSeasonLog ??= {}) : (save.seasonLog ??= {});
  const cur = seasonAt(today);
  if (cur && !log[cur.key]) {
    log[cur.key] = 'on';
    if (st.season !== cur.id) {
      st.season = cur.id;
      msg = fillText(X.season.started, { name: SEASONS[cur.id].name });
    }
  }
  return msg;
}
