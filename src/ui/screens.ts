import { ACHIEVEMENTS, ACHIEVEMENT_TEXT, ACHIEVEMENT_TYPES, achDesc, achHiddenFor, achState, achValue, badgeColor, badgeTier, countedAchievements, fmtMinutes, unclaimedCount, visibleAchievements, type AchievementType } from '../core/achievements';
import { CARDS, CARD_MAP, RARITY_LABEL, cardHint, codexCards, evoNeeds, type CardDef } from '../core/cards';
import { ENEMIES, FINAL_WAVE, MAX_THREAT, STAGE_BOSSES, mixedBossPool, threatGold, threatHp, type EnemyDef, type EnemyKind } from '../core/enemies';
import type { Game } from '../core/game';
import {
  DICE_TYPES, META_UPGRADES, WAVE_MILESTONES, isCardUnlocked, metaCost, researchList, type SaveData,
} from '../core/meta';
import { affordable, freeGold, shiftDate, dailyActive, dailyDone, dailyReward, dailyUnlocked, endlessActive, endlessUnlocked, heatUnlocked, maxSelectableThreat, metaLocked, reqText, researchLocked, todaysPlan, type RunReward } from '../core/progress';
import { DAILY, DAILY_BUFFS, dailyFixed, GAUGE, GAUGE_UNLOCKS, HEAT_IDS, HEAT_MODS, MAX_HEAT, buffDesc, dayDiff, gaugeAt, heatCoinMul, heatDesc, heatGauge, heatPoints, nextGaugeUnlock } from '../core/heat';
import { fmt } from '../render/world';
import { TEXT_COLORS, fillText, type TextColor } from '../config/cards';
import { TEXT } from '../config/text';
import { DICE_MAP, META_MAP, isDiceUnlocked } from '../core/meta';
import { THEMES, stageEnemies, themeOf } from '../core/themes';
import { SEASONS, SEASON_ORDER, effectiveToday, upcomingSeason } from '../core/season';
import { icon } from './icons';
import { skillPips } from './hud';

export type HubTab = 'play' | 'upgrade' | 'research' | 'codex' | 'achieve';

const KIND_TAG: Record<string, string> = {
  skill: `<span class="tag tag-skill">${TEXT.tags.skill}</span>`,
  stat: `<span class="tag tag-stat">${TEXT.tags.stat}</span>`,
  evo: `<span class="tag tag-evo">${TEXT.tags.evo}</span>`,
  util: '',
};

/** <b>…</b> in a TEXT sentence → bold in the normal text colour, <gold>…</gold> → bold gold */
function rich(s: string): string {
  return s.replace(/<b>/g, '<b style="color:var(--text)">').replace(/<gold>/g, '<b style="color:var(--gold)">').replace(/<\/gold>/g, '</b>');
}

/** list filters on the research tab and the enemy codex (kept while the screen is redrawn) */
export const uiFilter = { research: 'all', enemy: 'all', badge: '', dice: '', badgeSeen: false, heatOpen: false, dailyInfo: 'dice' as 'dice' | 'stage' };
/** 図鑑の敵の絞り込み（複数選択。同じ行の中はどれか、行どうしは全部を満たすもの） */
export const enemyFilter = { type: new Set<string>(), stage: new Set<number>(), wave: new Set<string>() };

function filterChips(group: 'research' | 'enemy', items: [string, string][]): string {
  const cur = uiFilter[group];
  return `<div class="filter-row">${items.map(([k, label]) => `<button class="chip-btn ${cur === k ? 'active' : ''}" data-filter="${group}:${k}">${label}</button>`).join('')}</div>`;
}

const ENEMY_FILTERS: [string, string][] = (['ground', 'flying', 'ranged', 'special', 'boss'] as const).map((k) => [k, TEXT.codex.types[k]]);
/** ウェーブの区切り（出現し始めるウェーブ） */
const WAVE_FILTERS: [string, string, number, number][] = [['w1', TEXT.codex.waves.w1, 1, 5], ['w6', TEXT.codex.waves.w6, 6, 10], ['w11', TEXT.codex.waves.w11, 11, 20], ['w21', TEXT.codex.waves.w21, 21, 30]];

/** the wave an enemy first shows up in (bosses: the wave they lead) */
function enemyWave(e: EnemyDef): number {
  if (!e.boss) return e.fromWave;
  if (e.kind === 'boss_lord') return 30;
  const i = STAGE_BOSSES.findIndex((p) => p?.includes(e.kind));
  return i >= 0 && STAGE_BOSSES[i]![1] === e.kind ? 20 : 10;
}

/** does an enemy appear on stage i (危険度11〜20 replay the same stages)? */
function enemyOnStage(e: EnemyDef, i: number): boolean {
  if (e.kind === 'boss_lord') return true;
  if (e.boss) {
    if (STAGE_BOSSES[i]?.includes(e.kind)) return true;
    // 魔界 / 混沌 draw the bosses of earlier stages
    return STAGE_BOSSES[i] === null && mixedBossPool(i).some((p) => p.includes(e.kind));
  }
  return e.themes ? e.themes.includes(i) : i === 0 || (THEMES[i].baseWeight > 0 && e.fromWave <= 30);
}

function enemyPasses(e: EnemyDef): boolean {
  const f = enemyFilter;
  if (f.type.size && ![...f.type].some((k) => enemyMatches(e, k))) return false;
  if (f.stage.size && ![...f.stage].some((i) => enemyOnStage(e, i))) return false;
  if (f.wave.size) {
    const w = enemyWave(e);
    if (!WAVE_FILTERS.some(([k, , lo, hi]) => f.wave.has(k) && w >= lo && w <= hi)) return false;
  }
  return true;
}

/** chip rows for the enemy codex (tap to toggle, 「すべて」 clears the row) */
function enemyFilterHtml(): string {
  const f = enemyFilter;
  const row = (label: string, group: string, items: [string, string][], set: Set<string> | Set<number>) =>
    `<div class="filter-row"><span class="filter-label">${label}</span><button class="chip-btn ${set.size ? '' : 'active'}" data-efilter="${group}:*">${TEXT.codex.filterAll}</button>${items
      .map(([k, l]) => `<button class="chip-btn ${(set as Set<string | number>).has(group === 'stage' ? Number(k) : k) ? 'active' : ''}" data-efilter="${group}:${k}">${l}</button>`)
      .join('')}</div>`;
  const stages = THEMES.map((t, i) => [String(i), t.name.replace(TEXT.codex.stageSuffix, '')] as [string, string]);
  return `<div class="enemy-filters">
    ${row(TEXT.codex.filterType, 'type', ENEMY_FILTERS, f.type)}
    ${row(TEXT.codex.filterStage, 'stage', stages, f.stage)}
    ${row(TEXT.codex.filterWave, 'wave', WAVE_FILTERS.map(([k, l]) => [k, l] as [string, string]), f.wave)}
  </div>`;
}

/** toggle one chip (from main.ts) */
export function toggleEnemyFilter(spec: string) {
  const [group, key] = spec.split(':') as ['type' | 'stage' | 'wave', string];
  const set = enemyFilter[group] as Set<string | number>;
  if (key === '*') return set.clear();
  const v = group === 'stage' ? Number(key) : key;
  if (set.has(v)) set.delete(v);
  else set.add(v);
}

function enemyMatches(e: EnemyDef, f: string): boolean {
  switch (f) {
    case 'ground': return !e.boss && !e.flying;
    case 'flying': return !e.boss && !!e.flying;
    case 'ranged': return !e.boss && e.rangedStopZ !== undefined;
    case 'special': return !e.boss && !!(e.armor || e.shield || e.regen || e.blink || e.kamikaze || e.revive || e.splitInto || e.heavy);
    case 'boss': return !!e.boss;
    default: return true;
  }
}

/** black or white, whichever reads better on this colour */
function inkOn(color: number): string {
  const r = (color >> 16) & 255;
  const g = (color >> 8) & 255;
  const b = color & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#1b1206' : '#ffffff';
}

export function threatLabel(t: number): string {
  return t === 0 ? TEXT.threat.normal : fillText(TEXT.threat.level, { n: t });
}

export function threatDesc(t: number): string {
  const stage = `<b style="color:var(--text)">${fillText(TEXT.threat.stage, { name: themeOf(t).name })}</b>`;
  if (t === 0) return `${stage}<br>${TEXT.threat.normalDesc}`;
  const foes = stageEnemies(t).map((e) => e.name).join(TEXT.common.sep);
  return `${stage}${fillText(TEXT.threat.foes, { foes })}<br>${fillText(TEXT.threat.stats, { hp: threatHp(t).toFixed(1), gold: threatGold(t).toFixed(2) })}`;
}

/** best 刻印 cleared on a threat, shown under the threat picker */
function heatRecord(save: SaveData, t: number): string {
  const best = save.bestHeat?.[t] ?? 0;
  if (!best) return save.maxThreatCleared >= t && heatUnlocked(save) ? `<div class="heat-record none">${icon('flame', 13)}${TEXT.heat.recordNone}</div>` : '';
  return `<div class="heat-record">${icon('flame', 13)}${TEXT.heat.record}<b>${best}pt</b><em>/${MAX_HEAT}</em></div>`;
}

export function hasAffordable(save: SaveData): { up: boolean; res: boolean } {
  const up = META_UPGRADES.some((m) => {
    const lv = save.upgrades[m.id] ?? 0;
    return lv < m.maxLv && !metaLocked(save, m.id) && affordable(save, metaCost(m, lv));
  });
  const res = researchList().some((r) => !save.research[r.id] && !researchLocked(save, r) && affordable(save, r.cost));
  return { up, res };
}

export function hubHtml(save: SaveData, tab: HubTab): string {
  const aff = hasAffordable(save);
  const tabs: [HubTab, string, string, boolean][] = [
    ['play', 'dice', TEXT.tabs.play, false],
    ['upgrade', 'up', TEXT.tabs.upgrade, aff.up],
    ['research', 'book', TEXT.tabs.research, aff.res],
    ['codex', 'cards', TEXT.tabs.codex, false],
    ['achieve', 'trophy', ACHIEVEMENT_TEXT.tabName, unclaimedCount(save) > 0],
  ];
  return `
  <div class="wrap">
    <div class="hub-head">
      ${save.coinDebug
        ? `<button class="coin-pill coin-edit" data-act="edit-coins" aria-label="${TEXT.title.editCoins}">${icon('coin', 20)}<span id="hub-coins">${fmt(save.coins)}</span><em>${TEXT.title.edit}</em></button>`
        : `<div class="coin-pill">${icon('coin', 20)}<span id="hub-coins">${freeGold(save) ? '∞' : fmt(save.coins)}</span></div>`}${TEXT.title.betaShow || save.debug ? `<span class="hub-tags">${TEXT.title.betaShow ? `<span class="tag tag-beta">${TEXT.title.beta}</span>` : ''}${save.debug ? `<span class="tag tag-debug">${TEXT.debug.tag}</span>` : ''}</span>` : ''}
      <button class="btn-icon" data-act="settings" aria-label="${TEXT.title.settings}">${icon('gear', 20)}</button>
    </div>
    <div class="tabs-body">${tabBody(save, tab)}</div>
    <div class="tabbar">
      ${tabs.map(([id, ic, label, dot]) => `<button class="tab ${tab === id ? 'on' : ''}" data-tab="${id}">${dot ? '<i class="dot"></i>' : ''}${icon(ic, 20)}${label}</button>`).join('')}
    </div>
  </div>`;
}

function tabBody(save: SaveData, tab: HubTab): string {
  switch (tab) {
    case 'play':
      return playTab(save);
    case 'upgrade':
      return upgradeTab(save);
    case 'research':
      return researchTab(save);
    case 'codex':
      return codexTab(save);
    case 'achieve':
      return achievementsTab(save);
  }
}

/** what is drawn on a badge: its text if it has one, otherwise its icon */
function badgeFace(a: { icon: string; text?: string }, size: number): string {
  return a.text ? `<span class="badge-text" style="font-size:${Math.round(size * (a.text.length > 3 ? 0.5 : 0.6))}px">${a.text}</span>` : icon(a.icon, size);
}

/** 称号: the ones earned, tap one to wear it (shown under the logo) */
function titlesHtml(save: SaveData): string {
  const T = TEXT.titles;
  const list = Object.entries(save.titles ?? {});
  const chips = list
    .map(([name, date]) => `<button class="title-chip ${save.titleOn === name ? 'on' : ''}" data-act="title-set" data-title="${name}">${icon('crown', 13)}<b>${name}</b><small>${fillText(T.got, { date: date.replace(/-/g, '/') })}</small></button>`)
    .join('');
  return `<div class="section-title">${T.header}<em class="title-count">${fillText(T.count, { n: list.length })}</em></div>
    ${list.length ? `<div class="title-hint">${T.hint}</div><div class="title-list">${chips}</div>` : `<div class="card-panel title-none">${T.none}</div>`}`;
}

/** the worn 称号 under the logo */
export function titleRibbon(save: SaveData): string {
  return save.titleOn && save.titles?.[save.titleOn] ? `<div class="title-ribbon">${icon('crown', 13)}${save.titleOn}</div>` : '';
}

/** 実績: badge wall (tap one to see it) + the list grouped by what it counts */
function achievementsTab(save: SaveData): string {
  // 隠し実績: never counted; on the badge wall only once reached
  const T = ACHIEVEMENT_TEXT;
  const shown = visibleAchievements(save);
  const counted = countedAchievements();
  const done = counted.filter((a) => achState(save, a.id) > 0).length;
  const sel = shown.find((a) => a.id === uiFilter.badge) ?? null;
  const badges = shown.map((a) => {
    const st = achState(save, a.id);
    const col = badgeColor(a);
    return `<button class="badge ${st ? 'got' : ''} ${a.rainbow && st ? 'rainbow' : `tier-${badgeTier(a)}`} ${sel?.id === a.id ? 'sel' : ''} ${st === 1 ? 'new' : ''}" data-badge="${a.id}" style="--c:${col}" aria-label="${achHiddenFor(save, a) ? TEXT.achieve.hiddenName : a.name}">${st ? badgeFace(a, 22) : '<b>?</b>'}</button>`;
  }).join('');
  const detail = sel
    ? (() => {
        const st = achState(save, sel.id);
        const hid = achHiddenFor(save, sel);
        return `<div class="badge-detail pinned" style="--c:${badgeColor(sel)}">
          <div class="badge ${st ? 'got' : ''} big ${sel.rainbow && st ? 'rainbow' : `tier-${badgeTier(sel)}`}">${st ? badgeFace(sel, 30) : '<b>?</b>'}</div>
          <div><b>${hid ? TEXT.achieve.hiddenName : sel.name}</b>${hid ? `<p>${TEXT.achieve.hiddenDesc}</p>` : `<p>${achDesc(sel)}</p>`}<em>${sel.hidden ? `${T.hiddenLabel}${TEXT.common.sepWide}` : ''}${st ? T.got : T.notGot}${sel.reward && !hid ? `${TEXT.common.sepWide}${fillText(T.reward, { coins: fmt(sel.reward) })}` : ''}</em></div>
          ${st === 1 ? `<button class="btn-buy gold" data-claim="${sel.id}">${sel.reward ? `${icon('coin', 14)}${fmt(sel.reward)}` : T.claim}</button>` : ''}
        </div>`;
      })()
    : uiFilter.badgeSeen
      ? '' // once a badge has been tapped, an empty spot stays empty (no hint)
      : `<div class="badge-detail hint-only">${T.tapHint}</div>`;
  const groups = (Object.keys(ACHIEVEMENT_TYPES) as AchievementType[])
    .map((type) => {
      const list = ACHIEVEMENTS.filter((a) => a.type === type && !a.hidden);
      if (!list.length) return '';
      const rows = list
        .map((a) => {
          const st = achState(save, a.id);
          const v = achValue(save, a.type);
          // ステージ / 隠し: reached or not; everything else: a progress bar
          const yesNo = a.type === 'clear' || a.type === 'debug';
          const prog = yesNo ? (st ? 1 : 0) : Math.min(1, Math.max(0, v) / Math.max(1, a.target));
          const cur = Math.max(0, Math.min(v, a.target));
          const progTxt = yesNo ? (st ? T.reached : T.notReached) : a.type === 'playtime' ? `${fmtMinutes(cur)} / ${fmtMinutes(a.target)}` : `${fmt(cur)} / ${fmt(a.target)}`;
          const btn = st === 2
            ? `<button class="btn-buy done" disabled>${icon('check', 16)}${T.done}</button>`
            : st === 1
              ? `<button class="btn-buy gold" data-claim="${a.id}">${a.reward ? `${icon('coin', 14)}${fmt(a.reward)}` : T.claim}</button>`
              : `<button class="btn-buy" disabled>${a.reward ? `${icon('coin', 14)}${fmt(a.reward)}` : T.notYet}</button>`;
          return `
          <div class="up-row ach-row ${st ? 'owned' : 'locked'}">
            <div class="badge ${st ? 'got' : ''} tier-${badgeTier(a)}" style="--c:${badgeColor(a)}">${st ? badgeFace(a, 22) : '<b>?</b>'}</div>
            <div class="up-info">
              <div class="up-name">${a.name}</div>
              <div class="up-eff">${achDesc(a)}</div>
              <div class="ach-bar"><i style="width:${prog * 100}%"></i></div>
              <div class="ach-prog">${progTxt}</div>
            </div>
            ${save.debug && st ? `<button class="btn-sub dbg-step" data-achreset="${a.id}" aria-label="${TEXT.debug.achReset}">−</button>` : ''}
            ${save.debug && !st ? `<button class="btn-sub dbg-ach" data-achforce="${a.id}">${TEXT.debug.achForce}</button>` : btn}
          </div>`;
        })
        .join('');
      return `<div class="section-title">${ACHIEVEMENT_TYPES[type].label}</div>${rows}`;
    })
    .join('');
  return `
    <div class="card-panel" style="font-size:12px;color:var(--muted);line-height:1.5">${icon('trophy', 14)} ${fillText(T.header, { n: `<b style="color:var(--text)">${done}`, total: `${counted.length}</b>` })}</div>
    ${save.debug ? `<div class="dbg-ach-all"><button class="btn-sub dbg-ach" data-act="ach-force-all">${icon('chip', 14)}${TEXT.debug.achForceAll}</button><button class="btn-sub" data-act="ach-reset-all">${TEXT.debug.achResetAll}</button></div>` : ''}
    <div class="badge-wall">${badges}</div>
    ${titlesHtml(save)}
    ${(() => {
      const wait = ACHIEVEMENTS.filter((a) => achState(save, a.id) === 1);
      if (!wait.length) return '';
      const coins = wait.reduce((s, a) => s + a.reward, 0);
      return `<button class="btn-main gold claim-all" data-act="claim-all">${icon('coin', 18)}${fillText(T.claimAll, { n: wait.length, coins: fmt(coins) })}</button>`;
    })()}
    ${detail}
    ${groups}`;
}

/** 刻印: tap the header to open, ± on each row */
function heatPanel(save: SaveData): string {
  const r = save.heat ?? {};
  const pts = heatPoints(r);
  const open = uiFilter.heatOpen;
  const rows = HEAT_IDS.map((id) => {
    const m = HEAT_MODS[id];
    const rk = Math.min(m.maxRank, r[id] ?? 0);
    const pips = Array.from({ length: m.maxRank }, (_, i) => `<i class="${i < rk ? 'on' : ''}"></i>`).join('');
    return `<div class="heat-row ${rk ? 'on' : ''}">
      <div class="up-ico">${icon(m.icon, 18)}</div>
      <div class="heat-info"><b>${m.name}<em>${m.pt}pt</em></b><span class="heat-desc">${hiNum(heatDesc(id, Math.max(1, rk)))}</span><div class="heat-pips">${pips}</div></div>
      <button class="btn-sub heat-btn" data-heat="${id}:-1" ${rk <= 0 ? 'disabled' : ''}>−</button>
      <button class="btn-sub heat-btn" data-heat="${id}:1" ${rk >= m.maxRank ? 'disabled' : ''}>＋</button>
    </div>`;
  }).join('');
  return `<div class="heat-panel ${pts ? 'lit' : ''}">
    ${gaugeBar(save)}
    ${save.debug ? `<div class="dbg-ach-all heat-dbg"><button class="btn-sub dbg-ach" data-act="gauge-max">${icon('chip', 14)}${TEXT.debug.gaugeMax}</button><button class="btn-sub" data-act="gauge-reset">${TEXT.debug.gaugeReset}</button></div>` : ''}
    <button class="heat-head" data-act="heat-toggle">${icon('flame', 16)}<span>${TEXT.heat.title}</span><b>${pts}<small>/${MAX_HEAT}pt</small></b><em>${pts ? fillText(TEXT.heat.coinBonus, { n: Math.round((heatCoinMul(pts) - 1) * 100) }) : TEXT.heat.hint}</em>${icon(open ? 'up' : 'plus', 14)}</button>
    ${open ? `<div class="heat-body"><p>${fillText(TEXT.heat.about, { n: GAUGE.perDaily })}</p>${rows}${pts ? `<button class="btn-sub heat-clear" data-act="heat-clear">${TEXT.heat.clearAll}</button>` : ''}${gaugeList(save)}</div>` : ''}
  </div>`;
}

/** name of a 刻印ゲージ reward */
export function gaugeItemName(id: string, kind: string): string {
  if (kind === 'dice') return DICE_MAP[id]?.name ?? id;
  if (kind === 'upgrade') return fillText(TEXT.gauge.kindUpgrade, { name: META_MAP[id]?.name ?? id });
  const c = CARD_MAP[id];
  return c ? `${c.name}${c.kind === 'evo' ? TEXT.gauge.kindEvo : c.kind === 'skill' ? TEXT.gauge.kindSkill : TEXT.gauge.kindStat}` : id;
}

/** 刻印ゲージ: value, progress to the next reward */
/** what clearing the selected threat with the 刻印 now set would add to the gauge */
function gaugeForecast(save: SaveData) {
  const endless = endlessActive(save);
  const t = Math.min(save.selectedThreat, maxSelectableThreat(save));
  const pts = heatPoints(save.heat ?? {});
  const best = save.bestHeat?.[t] ?? 0;
  const gain = endless ? 0 : Math.max(0, Math.min(MAX_HEAT, pts) - best);
  return { endless, t, pts, best, gain, proj: heatGauge(save) + gain };
}

function gaugeBar(save: SaveData): string {
  const g = heatGauge(save);
  const max = GAUGE_UNLOCKS[GAUGE_UNLOCKS.length - 1]?.at ?? 1;
  const next = nextGaugeUnlock(save);
  // prediction: clearing the selected threat with the 刻印 now set
  const { endless, t, pts, best, gain, proj } = gaugeForecast(save);
  const pctOf = (v: number) => `${(Math.min(1, v / max) * 100).toFixed(2)}%`;
  const ticks = GAUGE_UNLOCKS.map((u) => {
    const cls = g >= u.at ? 'got' : proj >= u.at ? 'soon' : '';
    return `<span class="gauge-tick ${cls}" style="left:${pctOf(u.at)}" title="${fillText(TEXT.gauge.tick, { at: u.at, name: gaugeItemName(u.id, u.kind) })}"></span>`;
  }).join('');
  const soon = GAUGE_UNLOCKS.filter((u) => u.at > g && u.at <= proj);
  let forecast = '';
  if (endless && pts) forecast = TEXT.gauge.endless;
  else if (gain > 0)
    forecast = `${fillText(TEXT.gauge.gain, { pts, threat: threatLabel(t), gain: `<b>+${gain}</b>`, now: g, proj })}${soon.length ? fillText(TEXT.gauge.gainItems, { items: `<span class="gf-get">${soon.map((u) => gaugeItemName(u.id, u.kind)).join(TEXT.common.sep)}</span>` }) : next ? fillText(TEXT.gauge.gainUntilNext, { n: next.at - proj }) : ''}`;
  else if (pts > 0) forecast = fillText(TEXT.gauge.noGain, { threat: threatLabel(t), best, need: best + 1 });
  else if (next) forecast = fillText(TEXT.gauge.howTo, { threat: threatLabel(t), best });
  return `<div class="gauge-row">
    <div class="gauge-top">${icon('flame', 14)}<span>${TEXT.gauge.title}</span><b>${g}</b><small>/${max}</small>${next ? `<em>${fillText(TEXT.gauge.next, { name: gaugeItemName(next.id, next.kind), at: next.at })}</em>` : `<em>${TEXT.gauge.allDone}</em>`}</div>
    <div class="gauge-bar"><i class="gauge-now" style="width:${pctOf(g)}"></i>${gain > 0 ? `<i class="gauge-proj" style="left:${pctOf(g)};width:calc(${pctOf(proj)} - ${pctOf(g)})"></i>` : ''}${ticks}</div>
    ${forecast ? `<div class="gauge-forecast">${forecast}</div>` : ''}
  </div>`;
}

/** every 刻印ゲージ reward, got or not */
function gaugeList(save: SaveData): string {
  const g = heatGauge(save);
  const { proj } = gaugeForecast(save);
  return `<div class="gauge-list"><div class="section-title">${TEXT.gauge.listTitle}</div>${GAUGE_UNLOCKS.map((u) => {
    const got = g >= u.at;
    const soon = !got && proj >= u.at;
    return `<div class="gauge-item ${got ? 'got' : soon ? 'soon' : ''}"><b>${u.at}</b><span>${gaugeItemName(u.id, u.kind)}${soon ? `<em>${TEXT.gauge.listSoon}</em>` : ''}</span>${got ? icon('check', 14) : soon ? icon('star', 13) : icon('lock', 12)}</div>`;
  }).join('')}</div>`;
}

/** 日替わりの試練: the day's fixed rules instead of the dice / threat pickers */
const WEEKDAYS = TEXT.daily.weekdays;
const weekday = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return WEEKDAYS[new Date(y, m - 1, d).getDay()];
};
/** time left until the next 日替わりの試練 (local midnight), as hh:mm:ss */
export function dailyCountdown(now = new Date()): string {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const t = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(t / 3600))}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}`;
}

/** 日替わり: what the stage tile shows when tapped — strength, the enemies that come and the bosses */
function dailyStageInfo(plan: { theme: number; threat: number; season?: string }): string {
  const foes = Object.values(ENEMIES).filter((e) => !e.boss && e.themes?.includes(plan.theme));
  const common = Object.values(ENEMIES).filter((e) => !e.boss && !e.themes && e.desc);
  const pair = STAGE_BOSSES[plan.theme];
  const bosses = pair ? pair.map((k, i) => `W${(i + 1) * 10} ${ENEMIES[k].name}`) : [...new Set(mixedBossPool(plan.theme).flat())].map((k) => ENEMIES[k].name);
  const chip = (e: EnemyDef) => `<span class="dly-foe"><i style="background:#${e.color.toString(16).padStart(6, '0')}"></i>${e.name}</span>`;
  return `<b>${THEMES[plan.theme]?.name ?? ''}${TEXT.common.sep}${threatLabel(plan.threat)}</b>
    <div class="dly-stat">${fillText(TEXT.daily.stageStats, { hp: `<em>×${threatHp(plan.threat).toFixed(1)}</em>`, gold: `<em>×${threatGold(plan.threat).toFixed(2)}</em>` })}</div>
    <div class="dly-foes"><small>${TEXT.daily.foes}</small>${foes.map(chip).join('')}${common.length ? `<span class="dly-foe more">${TEXT.daily.commonFoes}</span>` : ''}</div>
    <div class="dly-foes"><small>${pair ? TEXT.daily.bosses : TEXT.daily.bossesAny}</small>${bosses.map((b) => `<span class="dly-foe boss">${icon('skullx', 11)}${b}</span>`).join('')}<span class="dly-foe boss">${icon('skullx', 11)}W30 ${ENEMIES.boss_lord?.name ?? TEXT.daily.lord}</span></div>`;
}

/**
 * 日替わりの試練: an overview before playing — today's name, the time left, the streak week,
 * stage + dice, the 刻印 (bad) and 恩恵 (good) side by side, the reward, then the button.
 */
function dailyPanel(save: SaveData, modeRow: string): string {
  const plan = todaysPlan(save);
  const dice = DICE_MAP[plan.dice] ?? DICE_TYPES[0];
  const col = '#' + dice.color.toString(16).padStart(6, '0');
  const done = dailyDone(save);
  const log = save.dailyLog;
  const alive = !!log?.last && dayDiff(log.last, plan.date) <= 1;
  const streak = alive ? log!.streak : 0;
  const streakNext = log?.last && dayDiff(log.last, plan.date) === 1 ? log.streak + 1 : done ? streak : 1;
  const bonus = DAILY.streakBonus * Math.min(DAILY.streakMax, Math.max(0, streakNext - 1));
  // the week up to today: a day is lit when it is part of the current streak
  const week = Array.from({ length: 7 }, (_, k) => {
    const d = shiftDate(plan.date, k - 6);
    const lit = !!log?.last && alive && dayDiff(d, log.last) >= 0 && dayDiff(d, log.last) < log.streak;
    const today = k === 6;
    return `<div class="dly-day ${lit ? 'lit' : ''} ${today ? 'today' : ''}"><i>${lit ? icon('check', 12) : today ? '?' : ''}</i><small>${today ? TEXT.daily.today : weekday(d)}</small></div>`;
  }).join('');
  const bad = HEAT_IDS.filter((id) => plan.heat[id])
    .map((id) => `<div class="dly-mod bad"><span class="dly-ico">${icon(HEAT_MODS[id].icon, 15)}</span><div><b>${HEAT_MODS[id].name}${(plan.heat[id] ?? 0) > 1 ? ` <em>${fillText(TEXT.common.rank, { n: plan.heat[id] ?? 0 })}</em>` : ''}</b><p>${hiNum(heatDesc(id, plan.heat[id] ?? 1))}</p></div></div>`)
    .join('');
  const good = plan.buffs
    .map((id) => `<div class="dly-mod good"><span class="dly-ico">${icon(DAILY_BUFFS[id].icon, 15)}</span><div><b>${DAILY_BUFFS[id].name}</b><p>${hiNum(buffDesc(id))}</p></div></div>`)
    .join('');
  // the next special day (within a month) as a teaser
  let teaser = '';
  for (let k = 1; k <= 31; k++) {
    const d = shiftDate(plan.date, k);
    const f = dailyFixed(d);
    if (f?.name) {
      const when = k === 1 ? TEXT.daily.tomorrow : fillText(TEXT.daily.inDays, { n: k });
      const season = f.season ? fillText(TEXT.daily.teaserSeason, { name: SEASONS[f.season].name }) : '';
      teaser = `<div class="dly-teaser">${icon('star', 13)}<span>${fillText(TEXT.daily.teaser, { when, name: `<b>${f.name}</b>`, season })}</span></div>`;
      break;
    }
  }
  const owned = isDiceUnlocked(save, dice.id);
  const info = uiFilter.dailyInfo;
  return `
  <div class="logo small"><h1>${TEXT.title.logo}</h1><small>${TEXT.title.logoSub}</small></div>
  ${titleRibbon(save)}
  <div class="card-panel play-panel dly">
    ${modeRow}
    <div class="dly-head ${plan.season ? `season-${plan.season}` : ''}">
      <div class="dly-title">
        <small>${fillText(TEXT.daily.date, { date: plan.date.replace(/-/g, '/'), week: weekday(plan.date) })}${plan.season ? fillText(TEXT.daily.seasonSuffix, { name: SEASONS[plan.season].name }) : ''}</small>
        <h3>${plan.name ? `${icon('star', 16)}${plan.name}` : TEXT.daily.title}</h3>
      </div>
      <div class="dly-timer"><small>${TEXT.daily.timer}</small><b data-countdown>${dailyCountdown()}</b></div>
      ${done ? `<div class="dly-stamp">${icon('check', 14)}${TEXT.daily.cleared}</div>` : ''}
    </div>
    ${save.debug ? `<div class="dbg-ach-all daily-dbg"><button class="btn-sub" data-act="daily-prev">${TEXT.debug.dailyPrev}</button><button class="btn-sub" data-act="daily-today">${TEXT.debug.dailyToday}</button><button class="btn-sub" data-act="daily-next">${TEXT.debug.dailyNext}</button></div>
      <div class="daily-dbg-date"><small>${icon('chip', 12)} ${TEXT.debug.dailyDate}</small><input type="date" class="dbg-date" data-dbgdate value="${plan.date}"></div>` : ''}
    <div class="dly-streak">
      <div class="dly-flame ${streak ? 'on' : ''}">${icon('flame', 22)}<b>${streak}</b><small>${TEXT.daily.streak}</small></div>
      <div class="dly-week">${week}</div>
    </div>
    <div class="dly-load">
      <button class="dly-tile ${info === 'stage' ? 'sel' : ''}" data-act="daily-info" data-info="stage"><small>${TEXT.daily.tileStage} ${icon('info', 11)}</small><b>${THEMES[plan.theme]?.name ?? ''}</b><span>${threatLabel(plan.threat)}${plan.season ? fillText(TEXT.daily.seasonStyle, { name: SEASONS[plan.season].name }) : ''}</span></button>
      <button class="dly-tile ${info === 'dice' ? 'sel' : ''}" data-act="daily-info" data-info="dice"><small>${TEXT.daily.tileDice} ${icon('info', 11)}</small><b><span class="dice-swatch" style="background:${col}"></span>${dice.name}</b><span>${owned ? TEXT.daily.owned : TEXT.daily.notOwned}</span></button>
    </div>
    <div class="dly-info ${info}">${info === 'stage' ? dailyStageInfo(plan) : `<b>${dice.name}</b>${hiNum(dice.desc)}`}</div>
    <div class="dly-mods">
      <div class="dly-col"><div class="dly-h bad">${icon('skull', 13)}${TEXT.daily.bad}</div>${bad || `<div class="dly-none">${TEXT.common.none}</div>`}</div>
      <div class="dly-col"><div class="dly-h good">${icon('star', 13)}${TEXT.daily.good}</div>${good || `<div class="dly-none">${TEXT.common.none}</div>`}</div>
    </div>
    <div class="dly-reward ${done ? 'done' : ''}">
      ${done
        ? `${icon('check', 16)}<span>${TEXT.daily.doneReward}<br><small>${fillText(TEXT.daily.doneNext, { n: streak + 1 })}</small></span>`
        : `<span class="dly-coin">${icon('coin', 18)}<b>${fmt(dailyReward(plan.threat, streakNext))}</b></span><span class="dly-rw-sub">${TEXT.daily.firstClear}${bonus ? `<em>${fillText(TEXT.daily.streakBonus, { n: bonus })}</em>` : ''}${GAUGE.perDaily ? `<em class="g">${icon('flame', 11)}${fillText(TEXT.daily.gauge, { n: GAUGE.perDaily })}</em>` : ''}${dailyFixed(plan.date)?.title && !save.titles?.[dailyFixed(plan.date)!.title!] ? `<em class="t">${icon('crown', 11)}${fillText(TEXT.titles.dailyReward, { name: dailyFixed(plan.date)!.title! })}</em>` : ''}</span>`}
    </div>
    <button class="btn-play" data-act="start">${icon('timer', 26)}${done ? TEXT.daily.retry : TEXT.daily.go}</button>
    ${teaser}
    <div class="dly-foot"><span>${TEXT.daily.best} <b>${fillText(TEXT.daily.bestValue, { n: log?.bestStreak ?? 0 })}</b></span><span>${TEXT.daily.clears} <b>${fillText(TEXT.daily.clearsValue, { n: log?.clears ?? 0 })}</b></span></div>
  </div>
  <div class="card-panel" style="font-size:12px;line-height:1.6;color:var(--muted)">${fillText(TEXT.daily.about, { n: DAILY.streakMax, xp: DAILY.xpBonus })}</div>`;
}

function playTab(save: SaveData): string {
  // any dice can be looked at; a locked one is only shown (the run keeps the last owned dice and can't start)
  const dice = DICE_TYPES.find((d) => d.id === (uiFilter.dice || save.selectedDice)) ?? DICE_TYPES[0];
  const owned = isDiceUnlocked(save, dice.id);
  const di = DICE_TYPES.findIndex((d) => d.id === dice.id);
  const maxThreat = maxSelectableThreat(save);
  const t = Math.min(save.selectedThreat, maxThreat);
  const best = Math.max(save.bestWaveByThreat[t] ?? 0, t === 0 ? save.bestWave : 0);
  const next = WAVE_MILESTONES.find((m) => !save.milestones[`w${m.wave}`]);
  const col = '#' + dice.color.toString(16).padStart(6, '0');
  const endless = endlessActive(save);
  const daily = dailyActive(save);
  const modeRow = endlessUnlocked(save) || dailyUnlocked(save)
    ? `<div class="mode-row">
        <button class="mode-btn ${endless || daily ? '' : 'on'}" data-act="mode-normal">${icon('flag', 16)}${TEXT.play.modeNormal}</button>
        ${endlessUnlocked(save) ? `<button class="mode-btn ${endless && !daily ? 'on' : ''}" data-act="mode-endless">${icon('star', 16)}${TEXT.play.modeEndless}</button>` : ''}
        ${dailyUnlocked(save) ? `<button class="mode-btn ${daily ? 'on' : ''}" data-act="mode-daily">${icon('timer', 16)}${TEXT.play.modeDaily}${dailyDone(save) ? '' : '<i class="dot"></i>'}</button>` : ''}
      </div>`
    : '';
  if (daily) return dailyPanel(save, modeRow);
  return `
  <div class="logo"><h1>${TEXT.title.logo}</h1><small>${TEXT.title.logoSub}</small></div>
  ${titleRibbon(save)}
  <div class="card-panel play-panel">
    <div class="best">
      <div>${endless ? TEXT.play.bestEndless : TEXT.play.bestClear}<b>${endless ? `W${save.bestEndless ?? 0}` : best >= FINAL_WAVE && save.maxThreatCleared >= t ? TEXT.play.clearMark : `W${best}`}</b></div>
      <div>${TEXT.play.runs}<b>${save.runs}</b></div>
      <div>${TEXT.play.kills}<b>${fmt(save.totalKills)}</b></div>
    </div>
    ${modeRow}
    ${heatUnlocked(save) && !endless ? heatPanel(save) : ''}
    ${owned
      ? `<button class="btn-play" data-act="start">${icon('dice', 26)}${endless ? TEXT.play.startEndless : TEXT.play.start}</button>`
      : `<button class="btn-play locked" disabled>${icon('lock', 24)}${TEXT.common.researchUnlock}</button>`}
    <div class="sel-row">
      <div class="selector">
        <button class="arrow" data-act="dice-prev" ${di <= 0 ? 'disabled' : ''}>◀</button>
        <div class="val ${owned ? '' : 'dice-locked'}"><small>${TEXT.play.dice}${owned ? '' : TEXT.play.diceNotOwned}</small><b>${owned ? '' : icon('lock', 14)}<span class="dice-swatch" style="background:${col}"></span>${dice.name}</b></div>
        <button class="arrow" data-act="dice-next" ${di >= DICE_TYPES.length - 1 ? 'disabled' : ''}>▶</button>
      </div>
      ${endless ? '' : `<div class="selector">
        <button class="arrow" data-act="threat-prev" ${t <= 0 ? 'disabled' : ''}>◀</button>
        <div class="val"><small>${TEXT.play.difficulty}</small><b>${threatLabel(t)}</b></div>
        <button class="arrow" data-act="threat-next" ${t >= maxThreat ? 'disabled' : ''}>▶</button>
      </div>`}
    </div>
    <div class="sel-desc">${owned ? '' : `<span class="dice-lock-note">${icon('lock', 13)} ${TEXT.common.researchUnlock}${dice.unlock ? (researchLocked(save, dice.unlock) ? fillText(TEXT.play.unlockCostReq, { cost: `${icon('coin', 12)}${fmt(dice.unlock.cost)}`, req: reqText(save, dice.unlock, TEXT.play.researchable) }) : fillText(TEXT.play.unlockCost, { cost: `${icon('coin', 12)}${fmt(dice.unlock.cost)}` })) : ''}</span><br>`}${hiNum(dice.desc)}<br>${endless ? '' : heatRecord(save, t)}${endless ? `<b style="color:var(--text)">${TEXT.play.endlessTitle}</b><br>${TEXT.play.endlessDesc}` : threatDesc(t)}</div>
  </div>
  ${next ? `<div class="card-panel" style="display:flex;gap:10px;align-items:center">${icon('flag', 22)}<div style="flex:1;font-size:13px;font-weight:700">${TEXT.play.nextGoal}<b>${fillText(TEXT.play.nextGoalWave, { n: next.wave })}</b><div style="font-size:11px;color:var(--muted)">${TEXT.play.nextGoalReward} ${icon('coin', 11)} ${next.reward}</div></div></div>` : ''}
  <div class="card-panel" style="font-size:12px;line-height:1.6;color:var(--muted)">
    <b style="color:var(--text)">${TEXT.play.howToTitle}</b><br>
    ${TEXT.play.howTo.map(rich).join('<br>\n    ')}
  </div>
  ${versionHtml()}`;
}

/** バージョン表記（config/text.ts の title.version） */
function versionHtml(): string {
  return `<div class="version">${fillText(TEXT.title.versionLabel, { v: TEXT.title.version })}</div>`;
}

function lvBar(lv: number, max: number): string {
  if (max > 20) return '';
  let h = '<div class="lvbar">';
  for (let i = 0; i < max; i++) h += `<i class="${i < lv ? 'on' : ''}"></i>`;
  return h + '</div>';
}

export function upgradeTab(save: SaveData): string {
  const groups: [string, string][] = [
    ['attack', TEXT.upgrade.attack],
    ['defense', TEXT.upgrade.defense],
    ['economy', TEXT.upgrade.economy],
    ['tactics', TEXT.upgrade.tactics],
  ];
  const tip = `<div class="card-panel" style="font-size:12px;color:var(--muted);padding:9px 12px">${icon('info', 14)} ${rich(TEXT.upgrade.tip)}</div>`;
  const dbg = save.debug ? `<div class="dbg-ach-all"><button class="btn-sub dbg-ach" data-act="up-all">${icon('chip', 14)}${TEXT.debug.upAll}</button><button class="btn-sub" data-act="up-reset">${TEXT.debug.upReset}</button></div>` : '';
  return tip + dbg + groups
    .map(([g, label]) => {
      const rows = META_UPGRADES.filter((m) => m.group === g)
        .map((m) => {
          const lv = save.upgrades[m.id] ?? 0;
          const max = lv >= m.maxLv;
          const locked = metaLocked(save, m.id);
          const lockTxt = reqText(save, m, TEXT.upgrade.unlock);
          const cost = metaCost(m, lv);
          const eff = max ? hiNum(m.effect(lv)) : lv === 0 ? hiNum(m.effect(1)) : `${hiNum(m.effect(lv))} → ${hiNum(m.effect(lv + 1))}`;
          return `
          <div class="up-row ${locked ? 'locked' : ''}">
            <div class="up-ico">${icon(locked ? 'lock' : m.icon, 22)}</div>
            <div class="up-info">
              <div class="up-name">${m.name}<em>Lv ${lv}/${m.maxLv}</em></div>
              <div class="up-eff">${locked ? `<span class="req">${lockTxt}</span>` : eff}</div>
              ${lvBar(lv, m.maxLv)}
            </div>
            ${save.debug && lv > 0 ? `<button class="btn-sub dbg-step" data-unbuy="${m.id}" aria-label="${TEXT.debug.unbuy}">−</button>` : ''}
            ${max ? `<button class="btn-buy done" disabled>${icon('check', 16)}${TEXT.upgrade.max}</button>` : `<button class="btn-buy" data-buy="${m.id}" ${locked || !affordable(save, cost) ? 'disabled' : ''}>${icon('coin', 14)}${fmt(cost)}</button>`}
          </div>`;
        })
        .join('');
      return `<div class="section-title">${label}</div>${rows}`;
    })
    .join('');
}

export function researchTab(save: SaveData): string {
  const f = uiFilter.research;
  const items = researchList().filter((r) => {
    if (f === 'all') return true;
    if (f === 'dice') return r.kind === 'dice';
    const c = CARD_MAP[r.id];
    return !!c && c.kind === f;
  });
  const open = items.filter((r) => !save.research[r.id]);
  const done = items.filter((r) => save.research[r.id]);
  const row = (r: (typeof items)[number], owned: boolean) => {
    const locked = researchLocked(save, r);
    const c = r.kind === 'card' ? CARD_MAP[r.id] : null;
    const rar = r.kind === 'dice' ? 'r-dice' : `r-${r.rarity}`;
    const tag = c ? KIND_TAG[c.kind] : `<span class="tag tag-stat">${TEXT.tags.dice}</span>`;
    return `
      <div class="up-row ${locked && !owned ? 'locked' : ''}">
        <div class="up-ico ${rar}">${icon(locked && !owned ? 'lock' : r.icon, 22)}</div>
        <div class="up-info">
          <div class="up-name">${r.name}${tag}</div>
          <div class="up-eff">${locked && !owned ? `<span class="req">${reqText(save, r, TEXT.play.researchable)}</span><br>` : ''}${hiNum(r.desc)}</div>
        </div>
        ${owned && save.debug ? `<button class="btn-sub dbg-step" data-unresearch="${r.id}" aria-label="${TEXT.debug.unresearch}">−</button>` : ''}
        ${owned ? `<button class="btn-buy done" disabled>${icon('check', 16)}${TEXT.research.doneBtn}</button>` : `<button class="btn-buy" data-research="${r.id}" ${locked || !affordable(save, r.cost) ? 'disabled' : ''}>${icon('coin', 14)}${fmt(r.cost)}</button>`}
      </div>`;
  };
  return `
    <div class="card-panel" style="font-size:12px;color:var(--muted);line-height:1.5">${icon('info', 14)} ${rich(fillText(TEXT.research.about, { done: done.length, total: items.length }))}</div>
    ${save.debug ? `<div class="dbg-ach-all"><button class="btn-sub dbg-ach" data-act="res-all">${icon('chip', 14)}${TEXT.debug.resAll}</button><button class="btn-sub" data-act="res-reset">${TEXT.debug.resReset}</button></div>` : ''}
    ${filterChips('research', [['all', TEXT.research.all], ['skill', TEXT.research.skill], ['stat', TEXT.research.stat], ['evo', TEXT.research.evo], ['dice', TEXT.research.dice]])}
    <div class="section-title">${TEXT.research.open}</div>
    ${open.map((r) => row(r, false)).join('') || `<div class="up-eff" style="text-align:center;padding:20px">${TEXT.research.allDone}</div>`}
    ${done.length ? `<div class="section-title">${TEXT.research.done}</div>${done.map((r) => row(r, true)).join('')}` : ''}`;
}

function codexTab(save: SaveData): string {
  const card = (c: CardDef) => {
    const ok = isCardUnlocked(save, c.id);
    const gat = gaugeAt(c.id);
    return `<div class="codex-item ${ok ? '' : 'locked'}"><div class="up-ico r-${c.rarity}">${icon(ok ? c.icon : 'lock', 18)}</div><div><b>${c.name}</b><p>${ok ? hiNum(c.desc(1)) : gat !== undefined ? fillText(TEXT.codex.gaugeUnlock, { n: gat }) : TEXT.common.researchUnlock}</p></div></div>`;
  };
  const groups: [string, CardDef[]][] = [
    [TEXT.codex.groupSkill, codexCards('skill')],
    [TEXT.codex.groupStat, codexCards('stat')],
    [TEXT.codex.groupEvo, codexCards('evo')],
  ];
  const evoInfo = codexCards('evo')
    .map((c) => `<div class="evo-recipe">${icon(c.icon, 16)}<b>${c.name}</b><span>＝ ${evoNeeds(c).map(([n, lv]) => `${CARD_MAP[n].name}${lv > 1 ? ` Lv${lv}` : ''}`).join(' ＋ ')}</span></div>`)
    .join('');
  const dice = DICE_TYPES.map((d) => {
    const ok = isDiceUnlocked(save, d.id);
    const gat = gaugeAt(d.id);
    const col = d.color.toString(16).padStart(6, '0');
    return `<div class="codex-item ${ok ? '' : 'locked'}"><div class="up-ico" style="background:#${col};color:${d.pip}">${icon(ok ? 'dice' : 'lock', 18)}</div><div><b>${d.name}</b><p>${hiNum(d.desc)}${ok ? '' : gat !== undefined ? fillText(TEXT.codex.diceGauge, { n: gat }) : TEXT.codex.diceResearch}</p></div></div>`;
  }).join('');
  const enemies = Object.values(ENEMIES)
    .filter((e) => e.desc && enemyPasses(e))
    .map((e) => {
      const own = e.themes?.filter((t) => !THEMES[t].mix) ?? [];
      const stages = (own.length ? own : e.themes ?? []).map((t) => THEMES[t].name).join(TEXT.common.sep);
      const where = e.boss ? bossWhere(e.kind) : e.themes ? fillText(TEXT.codex.foeWhere, { stages, wave: e.fromWave }) : fillText(TEXT.codex.foeWave, { wave: e.fromWave });
      const col = e.color.toString(16).padStart(6, '0');
      return `<div class="codex-item"><div class="up-ico" style="background:#${col};color:${inkOn(e.color)};box-shadow:inset 0 0 0 2px rgba(0,0,0,0.25)">${icon(e.boss ? 'skullx' : 'skull', 18)}</div><div><b>${e.name}</b><p>${hiNum(e.desc)}${where}</p></div></div>`;
    })
    .join('');
  return `${groups.map(([t, cs]) => `<div class="section-title">${t}</div><div class="codex-grid">${cs.map(card).join('')}</div>`).join('')}
    <div class="section-title">${TEXT.codex.evoRecipes}</div><div class="evo-recipes">${evoInfo}</div>
    <div class="section-title">${TEXT.codex.dice}</div><div class="codex-grid">${dice}</div>
    <div class="section-title">${TEXT.codex.enemies}</div>${enemyFilterHtml()}<div class="codex-grid">${enemies || `<div class="up-eff">${TEXT.codex.noMatch}</div>`}</div>`;
}

/** For researched evolutions: which skill level + partner card the offered card leads to. */
function evoReqHtml(c: CardDef, g: Game): string {
  if (c.kind === 'util' || c.kind === 'evo') return '';
  const lines: string[] = [];
  for (const e of CARDS) {
    if (e.kind !== 'evo' || !g.cfg.unlocked.has(e.id) || g.owned[e.id]) continue;
    const needs = evoNeeds(e);
    if (!needs.some(([n]) => n === c.id)) continue;
    // each ingredient with a tick (picking this card counts as +1 level)
    const parts = needs.map(([n, lv]) => {
      const have = (g.owned[n] ?? 0) + (c.id === n ? 1 : 0);
      const ok = have >= lv;
      return lv > 1
        ? `${CARD_MAP[n].name} Lv${lv} <span class="${ok ? 'ok' : 'ng'}">${ok ? '✓' : `(${have}/${lv})`}</span>`
        : `${CARD_MAP[n].name} <span class="${ok ? 'ok' : 'ng'}">${ok ? '✓' : '✗'}</span>`;
    });
    lines.push(`${fillText(TEXT.levelUp.evoReq, { name: `<b>${e.name}</b>` })}<br>${parts.join(' ＋ ')}`);
  }
  return lines.length ? `<div class="evo-req">${lines.join('<hr style="border:0;border-top:1px dashed rgba(180,110,0,.4);margin:3px 0">')}</div>` : '';
}

/** debug: set any card's level during a run */
export function debugCardsHtml(g: Game): string {
  const groups: [string, CardDef[]][] = [
    [TEXT.debug.cardsSkill, codexCards('skill')],
    [TEXT.debug.cardsEvo, codexCards('evo')],
    [TEXT.debug.cardsStat, codexCards('stat')],
  ];
  const row = (c: CardDef) => {
    const lv = g.owned[c.id] ?? 0;
    return `
      <div class="up-row dbg-card ${lv ? 'owned' : ''}">
        <div class="up-ico r-${c.rarity}">${icon(c.icon, 20)}</div>
        <div class="up-info"><div class="up-name">${c.name}<em>Lv ${lv}/${g.maxLvOf(c)}</em></div><div class="up-eff">${hiNum(c.desc(Math.max(1, lv)))}</div></div>
        <button class="btn-sub dbg-step" data-dbgcard="${c.id}" data-delta="-1" ${lv <= 0 ? 'disabled' : ''}>−</button>
        <button class="btn-buy dbg-step" data-dbgcard="${c.id}" data-delta="1" ${lv >= g.maxLvOf(c) ? 'disabled' : ''}>＋</button>
      </div>`;
  };
  return `
  <div class="wrap">
    <div class="hub-head"><h2 style="font-size:20px;font-weight:900">${icon('chip', 20)} ${TEXT.debug.cardsTitle}</h2>
      <button class="btn-icon" data-act="close-dbgcards" aria-label="${TEXT.common.close}">${icon('close', 20)}</button></div>
    <div class="tabs-body">${groups.map(([t, cs]) => `<div class="section-title">${t}</div>${cs.map(row).join('')}`).join('')}</div>
    <button class="btn-main gold" data-act="close-dbgcards">${icon('play', 18)}${TEXT.common.backToGame}</button>
  </div>`;
}

/** "(砂漠の盤 W10)" for stage bosses */
function bossWhere(kind: string): string {
  if (kind === 'boss_lord') return TEXT.codex.bossLord;
  const i = STAGE_BOSSES.findIndex((p) => p?.includes(kind as EnemyKind));
  if (i < 0) return '';
  return fillText(TEXT.codex.bossWhere, { stage: THEMES[i].name, wave: STAGE_BOSSES[i]![0] === kind ? 10 : 20 });
}

/** codex as a standalone page (opened from the pause menu) */
export function codexPageHtml(save: SaveData): string {
  return `
  <div class="wrap">
    <div class="hub-head"><h2 style="font-size:20px;font-weight:900">${icon('book', 20)} ${TEXT.codex.page}</h2>
      <button class="btn-icon" data-act="close-codex" aria-label="${TEXT.common.back}">${icon('close', 20)}</button></div>
    <div class="tabs-body">${codexTab(save)}</div>
    <button class="btn-main gold" data-act="close-codex">${icon('play', 18)}${TEXT.codex.backToPause}</button>
  </div>`;
}

// ───────────────────────────── level up ─────────────────────────────
/** the card text at the next level, with every number that changes shown as "old→new" */
/**
 * Colour the numbers in a description so the effect reads at a glance:
 * +20% → green, -30% → red, ×2 → violet, plain values (3秒 / 4体 / 半径2m) → amber.
 * Text already inside a tag (e.g. the old/new numbers of a level diff) is left alone.
 */
const NUM_SRC = /([+＋\-−×]\s?)?\d+(?:\.\d+)?(?:%|秒|m|倍|体|回|個|連鎖|スタック)?/.source;
const pair = (c: TextColor): [string, string] => (Array.isArray(c) ? c : [c, c]);
const escRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** words from config/cards.ts TEXT_COLORS, longest first so '猛毒' wins over '毒' */
const WORDS = Object.keys(TEXT_COLORS.words).filter(Boolean).sort((a, b) => b.length - a.length);
const HI_RE = new RegExp(`${WORDS.length ? `(${WORDS.map(escRe).join('|')})|` : '((?!x)x)|'}(${NUM_SRC})`, 'g');
// number colours → CSS variables (dark panels / light level-up cards)
if (typeof document !== 'undefined') {
  for (const [k, c] of Object.entries(TEXT_COLORS.numbers)) {
    const [dark, light] = pair(c);
    document.documentElement.style.setProperty(`--n-${k}`, dark);
    document.documentElement.style.setProperty(`--n-${k}-card`, light);
  }
}
/** [#ff4444] (or [#ff4444,#b3261e] = dark screens, light level-up cards) right before a number colours just that number */
// each colour may be wrapped in quotes: ['#ff4444'] / ["#ff4444", "#b3261e"]
const Q = `['"‘’＇]?`;
const MARK_SRC = `\\[${Q}(#[0-9a-fA-F]{3,8})${Q}(?:\\s*[,/、]\\s*${Q}(#[0-9a-fA-F]{3,8})${Q})?\\]`;
const MARK_RE = new RegExp(`${MARK_SRC}\\s*(${NUM_SRC})?`, 'g');
/** [#ff4444]文字[/] colours everything up to [/] (another [#…] can't start inside it) */
const CLOSE_SRC = `\\[\\s*/\\s*\\]`;
const RANGE_RE = new RegExp(`${MARK_SRC}((?:(?!\\[${Q}#)[\\s\\S])*?)${CLOSE_SRC}`, 'g');
const CLOSE_RE = new RegExp(CLOSE_SRC, 'g');
export function hiNum(html: string): string {
  let depth = 0;
  return html
    .split(/(<[^>]+>)/)
    .map((seg) => {
      if (seg.startsWith('<')) {
        if (!/^<(br|img|svg|path|circle|rect|line|polyline|polygon|use)\b|\/>$/.test(seg)) depth += seg.startsWith('</') ? -1 : 1;
        return seg;
      }
      // colour marks first; they become placeholders so the automatic colouring below skips them
      const held: string[] = [];
      const hold = (html: string) => {
        held.push(html);
        return `\uE000${String.fromCharCode(0xe100 + held.length - 1)}`;
      };
      seg = seg.replace(RANGE_RE, (_m, dark: string, light: string | undefined, text: string) =>
        depth > 0 || !text ? text : hold(`<span class="n-mark t-mark" style="--c:${dark};--c2:${light ?? dark}">${text}</span>`),
      );
      seg = seg.replace(MARK_RE, (_m, dark: string, light: string | undefined, n: string | undefined) => {
        if (!n || depth > 0) return n ?? '';
        return hold(`<span class="n-mark" style="--c:${dark};--c2:${light ?? dark}">${n}</span>`);
      });
      seg = seg.replace(CLOSE_RE, ''); // a [/] whose start got split off (e.g. by a level diff)
      if (depth === 0) {
        seg = seg.replace(HI_RE, (m, word: string | undefined, _n: string, sign: string | undefined) => {
          if (word) {
            const [dark, light] = pair(TEXT_COLORS.words[word]);
            return `<span class="hw${TEXT_COLORS.wordsBold ? ' hw-b' : ''}" style="--c:${dark};--c2:${light}">${m}</span>`;
          }
          const k = !sign ? 'val' : /[+＋]/.test(sign) ? 'up' : sign.includes('×') ? 'mul' : 'down';
          return `<span class="n-${k}">${m}</span>`;
        });
      }
      return seg.replace(/\uE000(.)/g, (_m, c: string) => held[c.charCodeAt(0) - 0xe100]);
    })
    .join('');
}

/** remove [#color] / [/] marks for places that show a description as plain text */
export function stripMarks(text: string): string {
  return text.replace(new RegExp(`${MARK_SRC}\\s*`, 'g'), '').replace(CLOSE_RE, '');
}

function descDiff(prev: string, next: string): string {
  if (prev === next) return next;
  const re = /(\d+(?:\.\d+)?)/;
  const a = prev.split(re);
  const b = next.split(re);
  // same sentence, only numbers moved → highlight them
  if (a.length === b.length && a.every((x, i) => i % 2 === 1 || x === b[i])) {
    return b.map((x, i) => (i % 2 === 1 && x !== a[i] ? `<span class="d-old">${a[i]}</span>→<b class="d-new">${x}</b>` : x)).join('');
  }
  // the text grew (a new effect unlocked at this level)
  if (next.startsWith(prev)) return `${prev}<b class="d-new">${next.slice(prev.length)}</b>`;
  return `${next}<span class="d-was">${fillText(TEXT.levelUp.wasLv, { prev })}</span>`;
}

/** the skill being looked at on the 英雄の選択 screen (set by main.ts) */
export let heroSel: string | null = null;
export function setHeroSel(id: string | null) {
  heroSel = id;
}

/**
 * 英雄の選択: every skill laid out like the codex; tap one to read it, then confirm.
 * `sel` = the skill currently looked at (falls back to the first one).
 */
export function heroPickHtml(g: Game, sel: string | null): string {
  const ids = g.offer!.cards;
  const cur = sel && ids.includes(sel) ? sel : ids[0];
  const c = CARD_MAP[cur];
  const grid = ids
    .map((id) => {
      const k = CARD_MAP[id];
      return `<button class="hero-item ${id === cur ? 'on' : ''}" data-startsel="${id}"><div class="up-ico r-${k.rarity}">${icon(k.icon, 20)}</div><b>${k.name}</b></button>`;
    })
    .join('');
  return `
  <div class="wrap lv-wrap hero-wrap">
    <div class="lv-title chest"><h2>${TEXT.hero.title}</h2><p>${fillText(TEXT.hero.pick, { n: ids.length })}</p></div>
    <div class="hero-grid">${grid}</div>
    <div class="hero-detail r-${c.rarity}">
      <div class="up-ico r-${c.rarity}">${icon(c.icon, 26)}</div>
      <div class="hero-info">
        <div class="hero-name">${c.name}<span class="tag tag-rar">${RARITY_LABEL[c.rarity]}</span>${KIND_TAG[c.kind] ?? ''}</div>
        <div class="hero-desc">${hiNum(c.desc(1))}</div>
      </div>
    </div>
    <div class="lv-actions">
      <button class="btn-sub" data-act="hide-choice">${icon('close', 16)}${TEXT.levelUp.hide}</button>
      <button class="btn-main gold hero-go" data-act="hero-go" data-card-id="${cur}">${icon('check', 18)}${TEXT.hero.go}</button>
    </div>
  </div>`;
}

export function levelUpHtml(g: Game, banishMode: boolean): string {
  const offer = g.offer!;
  if (offer.start) return heroPickHtml(g, heroSel);
  const cards = offer.cards
    .map((id, i) => {
      const c = CARD_MAP[id];
      const lv = (g.owned[id] ?? 0) + 1;
      const isNew = lv === 1 && c.kind !== 'util';
      const lvTxt = c.kind === 'util' ? '' : isNew ? `<span class="tag tag-new">${TEXT.levelUp.new}</span>` : `<span class="lv">Lv ${lv - 1} → ${lv}</span>`;
      const hint = c.kind === 'util' || c.kind === 'evo' ? null : cardHint(id, g.owned, g.cfg.unlocked);
      const hintTxt = hint === 'evo' ? `<span class="tag tag-hint-evo">${TEXT.levelUp.evoHint}</span>` : hint === 'synergy' ? `<span class="tag tag-hint">${TEXT.levelUp.synergy}</span>` : '';
      return `
      <button class="lcard r-${c.rarity} ${banishMode && c.kind !== 'util' ? 'banishing' : ''}" data-card="${id}" style="animation-delay:${i * 0.06}s">
        <span class="rar" style="color:var(--${c.rarity})">${RARITY_LABEL[c.rarity]}</span>
        <div class="up-ico r-${c.rarity}">${icon(c.icon, 28)}</div>
        <div style="min-width:0">
          <div class="lname">${c.name}<span class="tags">${KIND_TAG[c.kind]}${lvTxt}${hintTxt}</span></div>
          <div class="ldesc">${hiNum(lv >= 2 ? descDiff(c.desc(lv - 1), c.desc(lv)) : c.desc(lv))}</div>
          ${evoReqHtml(c, g)}
        </div>
      </button>`;
    })
    .join('');
  const s = g.stats;
  const slotsUsed = g.skillCount;
  return `
  <div class="wrap lv-wrap">
    <div class="lv-title ${offer.chest || offer.start ? 'chest' : ''}">
      <h2>${offer.start ? TEXT.hero.title : offer.chest ? TEXT.levelUp.chest : TEXT.levelUp.title}</h2>
      <p>${offer.start ? TEXT.levelUp.startSub : offer.chest ? TEXT.levelUp.chestSub : fillText(TEXT.levelUp.levelSub, { lv: g.level - g.pendingLevelUps + 1 })}${banishMode ? ` ／ <span style="color:var(--red)">${TEXT.levelUp.banishSub}</span>` : ''}</p>
    </div>
    <div class="cards-wrap"><div class="cards">${cards}</div></div>
    <div class="swipe-hint">${TEXT.levelUp.swipe}</div>
    <div class="hold-hint">${banishMode ? TEXT.levelUp.holdBanish : offer.start ? TEXT.levelUp.holdStart : TEXT.levelUp.hold}</div>
    <div class="lv-actions">
      <button class="btn-sub" data-act="hide-choice">${icon('close', 16)}${TEXT.levelUp.hide}</button>
      ${offer.start ? '' : `<button class="btn-sub hold-btn" data-holdact="reroll" ${g.rerollsLeft <= 0 ? 'disabled' : ''}>${icon('reroll', 16)}${fillText(TEXT.levelUp.reroll, { n: g.rerollsLeft })}</button>
      <button class="btn-sub hold-btn ${banishMode ? 'active' : ''}" data-holdact="banish" ${g.banishesLeft <= 0 && !banishMode ? 'disabled' : ''}>${icon('ban', 16)}${banishMode ? TEXT.levelUp.banishStop : fillText(TEXT.levelUp.banish, { n: g.banishesLeft })}</button>`}
    </div>
    <div class="build-row">${skillPips(g)}</div>
    <div class="stat-line">
      <span>${TEXT.levelUp.slots} <b>${slotsUsed}/${s.skillSlots >= 50 ? "∞" : s.skillSlots}</b></span>
      <span>${TEXT.levelUp.atk} <b>${fmt(s.atk)}</b></span>
      <span>${TEXT.levelUp.reload} <b>${s.reloadTime.toFixed(2)}s</b></span>
      <span>${TEXT.levelUp.throws} <b>${s.dicePerThrow}</b></span>
      <span>${TEXT.levelUp.pierce} <b>${s.pierce}</b></span>
    </div>
  </div>`;
}

/** 一時停止: the 刻印 (and 日替わりの試練) this run is played with */
function heatDeckHtml(g: Game): string {
  const r = g.cfg.heat ?? {};
  const ids = HEAT_IDS.filter((id) => (r[id] ?? 0) > 0);
  const buffs = (g.cfg.buffs ?? []).filter((id) => DAILY_BUFFS[id]);
  if (!ids.length && !g.cfg.daily) return '';
  const rows = ids
    .map((id) => {
      const m = HEAT_MODS[id];
      const rk = Math.min(m.maxRank, r[id] ?? 0);
      return `<div class="codex-item heat-item"><div class="up-ico">${icon(m.icon, 18)}</div><div><b>${m.name}${m.maxRank > 1 ? ` ${fillText(TEXT.common.rank, { n: rk })}` : ''}<em>${rk * m.pt}pt</em></b><p>${hiNum(heatDesc(id, rk))}</p></div></div>`;
    })
    .join('') +
    buffs.map((id) => `<div class="codex-item heat-item buff"><div class="up-ico">${icon(DAILY_BUFFS[id].icon, 18)}</div><div><b>${DAILY_BUFFS[id].name}<em>${TEXT.pause.buff}</em></b><p>${hiNum(buffDesc(id))}</p></div></div>`).join('');
  return `<div class="section-title">${g.cfg.daily ? fillText(TEXT.pause.daily, { name: g.cfg.daily }) : TEXT.pause.heat}${g.mods.heat ? fillText(TEXT.pause.heatPts, { pts: g.mods.heat, n: Math.round((heatCoinMul(g.mods.heat) - 1) * 100) }) : ''}</div>
      <div class="codex-grid pause-build">${rows || `<div class="up-eff">${TEXT.pause.noHeat}</div>`}</div>`;
}

export function pauseHtml(g: Game): string {
  const owned = CARDS.filter((c) => c.kind !== 'util' && (g.owned[c.id] ?? 0) > 0);
  return `
  <div class="wrap center-col">
    <div class="modal pause-modal">
      <h2>${TEXT.pause.title}</h2>
      <div class="kv">
        <div><small>${TEXT.pause.wave}</small><b>${g.wave}</b></div>
        <div><small>${TEXT.pause.level}</small><b>${g.level}</b></div>
        <div><small>${TEXT.pause.kills}</small><b>${g.kills}</b></div>
      </div>
      ${heatDeckHtml(g)}
      <div class="section-title">${TEXT.pause.build}</div>
      ${g.banished.size ? `<div class="banned-row">${icon('ban', 14)} ${TEXT.pause.banished}${[...g.banished].map((id) => `<span>${CARD_MAP[id]?.name ?? id}</span>`).join('')}</div>` : ''}
      <div class="codex-grid pause-build">${owned.map((c) => `<div class="codex-item"><div class="up-ico r-${c.rarity}">${icon(c.icon, 18)}</div><div><b>${c.name} ${c.maxLv > 1 ? `Lv${g.owned[c.id]}` : ''}</b><p>${hiNum(c.desc(g.owned[c.id]))}</p></div></div>`).join('') || `<div class="up-eff">${TEXT.pause.noCards}</div>`}</div>
      <button class="btn-main gold" data-act="resume">${icon('play', 18)}${TEXT.pause.resume}</button>
      <button class="btn-main ghost" data-act="pause-codex">${icon('book', 18)}${TEXT.pause.codex}</button>
      <button class="btn-main ghost" data-act="settings">${icon('gear', 18)}${TEXT.pause.settings}</button>
      <button class="btn-main ghost" data-act="retreat">${icon('flag', 18)}${TEXT.pause.retreat}</button>
    </div>
  </div>`;
}

export const SRC_LABEL: Record<string, string> = TEXT.result.sources;

export function resultHtml(g: Game, rew: RunReward, save: SaveData, timeSec: number): string {
  const win = rew.cleared;
  const total = Object.values(g.dmgBySource).reduce((a, b) => a + (b ?? 0), 0) || 1;
  const dmg = Object.entries(g.dmgBySource)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .map(([k, v]) => `<div class="dmg-row"><span>${SRC_LABEL[k] ?? k}</span><div class="bar"><i style="width:${((v ?? 0) / total) * 100}%"></i></div><em><b>${fmt(v ?? 0)}</b> ${Math.round(((v ?? 0) / total) * 100)}%</em></div>`)
    .join('');
  const canResearch = researchList().filter((r) => !save.research[r.id] && !researchLocked({ ...save, debug: false }, r));
  const affordable = canResearch.filter((r) => r.cost <= save.coins);
  const mm = Math.floor(timeSec / 60);
  const ss = Math.floor(timeSec % 60).toString().padStart(2, '0');
  return `
  <div class="wrap" style="overflow-y:auto">
    <div class="result-head ${win ? 'win' : 'lose'}">
      <h2>${win ? TEXT.result.win : TEXT.result.lose}</h2>
      <p>${g.cfg.daily ? fillText(TEXT.result.daily, { name: g.cfg.daily }) : ''}${g.cfg.endless ? TEXT.result.endless : threatLabel(rew.threat)}${rew.heat ? fillText(TEXT.result.heat, { n: rew.heat }) : ''}${TEXT.common.sepWide}${win ? fillText(TEXT.result.winSub, { n: FINAL_WAVE }) : fillText(TEXT.result.loseSub, { n: g.wave })}${rew.newBest ? `<span class="newbest">${TEXT.result.newBest}</span>` : ''}</p>
    </div>
    <div class="kv">
      <div><small>${TEXT.result.reached}</small><b>W${win ? FINAL_WAVE : g.wave}</b></div>
      <div><small>${TEXT.result.kills}</small><b>${g.kills}</b></div>
      <div><small>${TEXT.result.time}</small><b>${mm}:${ss}</b></div>
    </div>
    <div class="card-panel">
      <div class="reward-list">
        <div><span>${TEXT.result.loot}</span><b>${fmt(rew.runGold)}</b></div>
        ${rew.milestoneGold ? `<div><span>${fillText(TEXT.result.milestone, { waves: rew.milestones.join(', W') })}</span><b>${fmt(rew.milestoneGold)}</b></div>` : ''}
        ${rew.clearGold ? `<div><span>${rew.newThreat ? TEXT.result.firstClear : TEXT.result.clear}</span><b>${fmt(rew.clearGold)}</b></div>` : ''}
        ${rew.heatGold ? `<div><span>${fillText(TEXT.result.heatBonus, { pts: rew.heat, n: Math.round((heatCoinMul(rew.heat) - 1) * 100) })}</span><b>${fmt(rew.heatGold)}</b></div>` : ''}
        ${rew.dailyGold ? `<div><span>${fillText(TEXT.result.dailyBonus, { n: rew.dailyStreak })}</span><b>${fmt(rew.dailyGold)}</b></div>` : ''}
      </div>
      <div class="reward-total">${icon('coin', 26)}<span id="reward-count">0</span></div>
      ${rew.newTitle ? `<div class="hint unlock">${icon('crown', 16)}${fillText(TEXT.titles.resultNew, { name: rew.newTitle })}</div>` : ''}
      ${rew.newBestHeat ? `<div class="hint">${icon('flame', 16)}${fillText(TEXT.result.newHeatBest, { threat: threatLabel(rew.threat), pts: rew.heat })}</div>` : ''}
      ${rew.gaugeGain > 0 ? `<div class="hint">${icon('flame', 16)}${fillText(TEXT.result.gauge, { n: rew.gaugeGain, gauge: rew.gauge })}</div>` : ''}
      ${rew.unlocked.map((u) => `<div class="hint unlock">${icon('star', 16)}${fillText(TEXT.result.gaugeItem, { name: `<b>${gaugeItemName(u.id, u.kind)}</b>` })}</div>`).join('')}
      ${g.cfg.daily && win && !rew.dailyGold ? `<div class="hint">${icon('flag', 16)}${TEXT.result.dailyDone}</div>` : ''}
      ${rew.newThreat && rew.threat < MAX_THREAT ? `<div class="hint">${icon('star', 16)}${fillText(TEXT.result.newThreat, { n: rew.threat + 1, stage: rew.threat + 1 > 10 ? fillText(TEXT.result.newThreatStage, { name: themeOf(rew.threat + 1).name }) : '' })}</div>` : ''}
      ${affordable.length ? `<div class="hint">${icon('book', 16)}${fillText(TEXT.result.canResearch, { n: affordable.length })}</div>` : canResearch.length ? `<div class="hint">${icon('book', 16)}${TEXT.result.researchable}</div>` : ''}
    </div>
    <div class="card-panel">
      <div class="section-title" style="margin-top:0">${TEXT.result.damage}</div>
      ${dmg || '<div class="up-eff">—</div>'}
      <div class="build-row">${skillPips(g)}</div>
    </div>
    <button class="btn-main gold" data-act="to-hub">${icon('cards', 18)}${TEXT.result.toHub}</button>
    <button class="btn-main ghost" data-act="again">${icon('reroll', 18)}${TEXT.result.again}</button>
  </div>`;
}

/** シーズン: ON/OFF (follows the calendar), the once-a-year auto switch, and in developer mode the date + any season */
function seasonSettings(save: SaveData): string {
  const s = save.settings;
  const tog = (key: string, on: boolean) => `<button class="toggle ${on ? 'on' : ''}" data-toggle="${key}" aria-pressed="${on}"></button>`;
  const cur = s.season && s.season !== 'none' ? SEASONS[s.season] : null;
  const today = effectiveToday(save);
  const next = SEASONS[upcomingSeason(today)];
  const dbg = save.debug
    ? `<div class="season-dbg">
        <div class="set-row"><span>${icon('chip', 14)} ${TEXT.debug.date}<small class="set-sub">${TEXT.debug.dateSub}</small></span>
          <input type="date" class="dbg-date" data-dbgdate value="${today}"></div>
        <div class="dbg-ach-all">${save.debugDate ? `<button class="btn-sub" data-act="dbgdate-today">${TEXT.debug.realToday}</button>` : ''}<button class="btn-sub" data-act="season-log-reset">${TEXT.debug.seasonLogReset}</button></div>
        <div class="season-chips">${(['none', ...SEASON_ORDER] as const).map((id) => `<button class="btn-sub ${(s.season ?? 'none') === id ? 'active' : ''}" data-act="season-pick" data-season="${id}">${id === 'none' ? TEXT.common.none : SEASONS[id].name}</button>`).join('')}</div>
      </div>`
    : '';
  return `
      <div class="set-row"><span>${TEXT.settings.season}<small class="set-sub">${cur ? fillText(TEXT.settings.seasonOn, { name: cur.name, day: cur.day.replace('-', '/') }) : fillText(TEXT.settings.seasonOff, { name: next.name, day: next.day.replace('-', '/') })}</small></span>${tog('season', !!cur)}</div>
      <div class="set-row"><span>${TEXT.settings.seasonAuto}<small class="set-sub">${fillText(TEXT.settings.seasonAutoSub, { n: next.before })}</small></span>${tog('seasonAuto', s.seasonAuto !== false)}</div>
      ${dbg}`;
}

export function settingsHtml(save: SaveData): string {
  const s = save.settings;
  const tog = (key: string, on: boolean) => `<button class="toggle ${on ? 'on' : ''}" data-toggle="${key}" aria-pressed="${on}"></button>`;
  const h = Math.floor(save.playTime / 3600);
  const m = Math.floor((save.playTime % 3600) / 60);
  return `
  <div class="wrap center-col">
    <div class="modal settings-modal">
      <h2>${TEXT.settings.title}</h2>
      <div class="set-row"><span>${TEXT.settings.sfx}</span><input type="range" min="0" max="1" step="0.05" value="${s.sfx}" data-range="sfx"></div>
      <div class="set-row"><span>${TEXT.settings.bgm}</span><input type="range" min="0" max="1" step="0.05" value="${s.bgm}" data-range="bgm"></div>
      <details class="set-group">
        <summary><span>${TEXT.settings.display}</span><em>${fillText(TEXT.settings.displayOn, { n: [s.shake, s.numbers, s.faces, s.popups].filter(Boolean).length })}</em></summary>
        <div class="set-row"><span>${TEXT.settings.shake}</span>${tog('shake', s.shake)}</div>
        <div class="set-row"><span>${TEXT.settings.numbers}</span>${tog('numbers', s.numbers)}</div>
        <div class="set-row"><span>${TEXT.settings.faces}</span>${tog('faces', s.faces)}</div>
        <div class="set-row"><span>${TEXT.settings.popups}</span>${tog('popups', s.popups)}</div>
      </details>
      <div class="set-row"><span>${TEXT.settings.quality}</span>${tog('quality', s.quality === 'high')}</div>
      ${seasonSettings(save)}
      <button class="btn-main ghost gift-btn" data-act="gift-code">${icon('chest', 16)}${TEXT.gift.button}</button>
      <div class="set-row secret-row" data-act="secret" style="color:var(--muted);font-size:12px"><span>${TEXT.settings.playTime}</span><span>${fillText(TEXT.settings.playTimeValue, { h, m })}</span></div>
      ${save.debug ? `<div class="set-row debug-row"><span>${icon('chip', 16)} ${TEXT.settings.debugOn}</span><button class="btn-sub" data-act="debug-off" style="flex:none;padding:6px 12px">${TEXT.settings.off}</button></div>` : ''}
      ${save.coinDebug ? `<div class="set-row debug-row"><span>${icon('coin', 16)} ${TEXT.settings.coinDebugOn}</span><button class="btn-sub" data-act="coindebug-off" style="flex:none;padding:6px 12px">${TEXT.settings.off}</button></div>` : ''}
      <button class="btn-main" data-act="close-settings">${icon('check', 18)}${TEXT.common.close}</button>
      <button class="btn-main ghost" data-act="reset" style="color:#ff8fa3;font-size:13px">${icon('close', 16)}${TEXT.settings.reset}</button>
      ${versionHtml()}
    </div>
  </div>`;
}

/** debug: title-screen upgrades / research, opened mid-run (changes apply to the current run) */
export function debugMetaHtml(save: SaveData, tab: 'upgrade' | 'research'): string {
  return `
  <div class="wrap">
    <div class="hub-head"><h2 style="font-size:20px;font-weight:900">${icon('chip', 20)} ${TEXT.debug.metaTitle}</h2>
      <button class="btn-icon" data-act="close-dbgcards" aria-label="${TEXT.common.close}">${icon('close', 20)}</button></div>
    <div class="mode-row">
      <button class="btn-sub ${tab === 'upgrade' ? 'active' : ''}" data-act="dbgmeta-upgrade">${TEXT.debug.metaUpgrade}</button>
      <button class="btn-sub ${tab === 'research' ? 'active' : ''}" data-act="dbgmeta-research">${TEXT.debug.metaResearch}</button>
    </div>
    <div class="card-panel" style="font-size:12px;color:var(--muted)">${icon('info', 14)} ${TEXT.debug.metaNote}</div>
    <div class="tabs-body">${tab === 'upgrade' ? upgradeTab(save) : researchTab(save)}</div>
    <button class="btn-main gold" data-act="close-dbgcards">${icon('play', 18)}${TEXT.common.backToGame}</button>
  </div>`;
}

/** debug: spawn any enemy, any number */
export function debugSpawnHtml(count: number): string {
  const groups: [string, EnemyDef[]][] = [];
  const all = Object.values(ENEMIES);
  groups.push([TEXT.debug.spawnCommon, all.filter((e) => !e.themes && !e.boss)]);
  THEMES.forEach((t, i) => {
    if (t.mix) return;
    const list = all.filter((e) => !e.boss && e.themes?.includes(i) && !e.themes.some((x) => x < i && !THEMES[x].mix));
    if (list.length) groups.push([t.name, list]);
  });
  groups.push([TEXT.debug.spawnBoss, all.filter((e) => e.boss)]);
  const btn = (e: EnemyDef) => {
    const col = e.color.toString(16).padStart(6, '0');
    return `<button class="spawn-btn" data-spawn="${e.kind}"><i style="background:#${col}"></i>${e.name}</button>`;
  };
  return `
  <div class="wrap">
    <div class="hub-head"><h2 style="font-size:20px;font-weight:900">${icon('skull', 20)} ${TEXT.debug.spawnTitle}</h2>
      <button class="btn-icon" data-act="close-dbgcards" aria-label="${TEXT.common.close}">${icon('close', 20)}</button></div>
    <div class="spawn-count">
      <span>${TEXT.debug.spawnCount}</span>
      <button class="btn-sub dbg-step" data-spawnn="-1">−</button><b>${count}</b><button class="btn-sub dbg-step" data-spawnn="1">＋</button>
      ${[1, 5, 10, 20].map((n) => `<button class="btn-sub ${n === count ? 'active' : ''}" data-spawnset="${n}">${n}</button>`).join('')}
    </div>
    <div class="tabs-body">${groups.map(([t, list]) => `<div class="section-title">${t}</div><div class="spawn-grid">${list.map(btn).join('')}</div>`).join('')}</div>
    <button class="btn-main gold" data-act="close-dbgcards">${icon('play', 18)}${TEXT.common.backToGame}</button>
  </div>`;
}

