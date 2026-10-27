import { ACHIEVEMENT_TEXT, checkAchievements, claimAchievement, claimAllAchievements, forceAchievement, forceAllAchievements, resetAllAchievements, redeemCode, resetAchievement, type RunProgress } from './core/achievements';
import { fillText } from './config/cards';
import { TEXT as X } from './config/text';
import { applyTagStyle } from './ui/tagStyle';
import { icon } from './ui/icons';
import './style.css';
import { audio } from './audio';
import { CARD_MAP } from './core/cards';
import { ENEMIES, FINAL_WAVE, MAX_THREAT, type EnemyKind } from './core/enemies';
import { Game, type GameEvent, type Phase } from './core/game';
import { DICE_MAP, DICE_TYPES, isDiceUnlocked, type SaveData, type SavedRun } from './core/meta';
import { HEAT_MODS, MAX_HEAT, heatGauge, type HeatId } from './core/heat';
import { redeemGift } from './core/codes';
import { SEASONS, autoSeason, effectiveToday, isSeasonId, upcomingSeason, type SeasonId } from './core/season';
import { ENDLESS_THREAT, applyRunResult, buyResearch, buyUpgrade, dailyActive, dailyDate, dailyLook, shiftDate, todaysPlan, debugMaxAllUpgrades, debugResearchAll, debugResetAllResearch, debugResetAllUpgrades, endlessActive, makeRunConfig, maxSelectableThreat, undoResearch, undoUpgrade } from './core/progress';
import { World, fmt } from './render/world';
import { loadSave, resetSave, writeSave } from './save';
import { Hud } from './ui/hud';
import { DebugInfo } from './ui/debugInfo';
import { lookIndex, themeIndex, themeOf } from './core/themes';
import { dailyCountdown, uiPrefs, toggleEnemyFilter, stripMarks, codexPageHtml, debugCardsHtml, debugMetaHtml, debugSpawnHtml, hubHtml, uiFilter, levelUpHtml, pauseHtml, setHeroSel, resultHtml, settingsHtml, type HubTab } from './ui/screens';

const STEP = 1 / 60;
/** コード入力でこれを入れると LLM観戦ツール が出る */
const LLM_CODE = 'dbLM';

type Mode = 'hub' | 'run' | 'paused' | 'choice' | 'result';

class App {
  save: SaveData = loadSave();
  world: World;
  hud: Hud;
  game: Game | null = null;
  mode: Mode = 'hub';
  tab: HubTab = 'play';
  screens: HTMLElement;
  private acc = 0;
  /** debug: simulation speed multiplier */
  timeScale = 1;
  private last = performance.now();
  private runTime = 0;
  /** dice type of the current run (kept for the continue checkpoint) */
  private runDice = 'd_basic';
  private banishMode = false;
  private settingsReturn: Mode = 'hub';
  private throwsThisRun = 0;


  constructor() {
    const gl = document.getElementById('gl')!;
    this.world = new World(gl, document.getElementById('ftxt')!);
    this.hud = new Hud(
      document.getElementById('hud')!,
      () => this.pause(),
      () => {
        this.timeScale = this.timeScale >= 2 ? 1 : 2;
        audio.play('click');
        return this.timeScale;
      },
    );
    this.screens = document.getElementById('screens')!;
    this.applySettings();
    this.setupInput(gl);
    window.addEventListener('resize', () => this.world.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.mode === 'run') this.pause();
      audio.suspend(document.hidden);
    });
    this.screens.addEventListener('click', (e) => this.onClick(e));
    this.screens.addEventListener('input', (e) => this.onInput(e));
    this.setupHold();
    this.setupBuyRepeat();
    // 日替わり: the time left ticks every second, and at midnight the new challenge appears by itself
    let day = dailyDate(this.save);
    window.setInterval(() => {
      const el = this.screens.querySelector('[data-countdown]');
      if (el) el.textContent = dailyCountdown();
      const now = dailyDate(this.save);
      if (now !== day) {
        day = now;
        if (this.mode === 'hub' && !this.screens.querySelector('.modal')) this.refreshHub();
      }
    }, 1000);
    this.showHub();
    if (this.save.run) this.offerContinue();
    else this.creditPending();
    document.getElementById('loading')?.remove();
    requestAnimationFrame((t) => this.frame(t));
  }

  // ───────────────────────────── settings ─────────────────────────────
  applySettings() {
    const s = this.save.settings;
    audio.setVolumes(s.sfx, s.bgm);
    this.world.shakeEnabled = s.shake;
    this.world.numbersEnabled = s.numbers;
    this.world.facesEnabled = s.faces;
    this.world.popupsEnabled = s.popups;
    if (this.world.quality !== s.quality) this.world.setQuality(s.quality);
    this.world.setSeason(this.shownSeason());
    uiPrefs.tapButtons = s.holdButtons === false;
  }

  /** season on the board: a daily's own season (in that run / while it is picked in the hub), otherwise the setting */
  private shownSeason(): 'none' | SeasonId {
    if (this.mode !== 'hub' && this.game) return this.game.cfg.season ?? this.save.settings.season ?? 'none';
    if (this.mode === 'hub' && dailyActive(this.save)) {
      const p = todaysPlan(this.save);
      if (p.season) return p.season;
    }
    return this.save.settings.season ?? 'none';
  }

  /** シーズンの切り替え (calendar / once-a-year auto ON); `follow` also moves a hand-picked developer-mode season */
  private checkSeason(follow?: boolean) {
    const msg = autoSeason(this.save, follow);
    if (msg) {
      this.persist();
      this.toast(msg);
    }
    this.world.setSeason(this.shownSeason());
  }

  persist() {
    writeSave(this.save);
  }

  toast(msg: string) {
    const t = document.getElementById('toast')!;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout((t as unknown as { _h: number })._h);
    (t as unknown as { _h: number })._h = window.setTimeout(() => t.classList.remove('show'), 1800);
  }

  // ───────────────────────────── screens ─────────────────────────────
  /** `animate` = fade the screen in; re-renders of the same screen stay still (no flicker) */
  private screen(html: string, cls = '', animate = true) {
    this.screens.innerHTML = `<div class="screen on ${cls} ${animate ? '' : 'still'}">${html}</div>`;
  }

  /** stage shown behind the hub = the one the next run will use */
  private hubTheme() {
    if (dailyActive(this.save)) return dailyLook(todaysPlan(this.save));
    return lookIndex(endlessActive(this.save) ? ENDLESS_THREAT : Math.min(this.save.selectedThreat, maxSelectableThreat(this.save)));
  }

  /** 実績: mark newly reached ones and say so */
  private noteAchievements(run?: RunProgress) {
    const fresh = checkAchievements(this.save, run);
    if (!fresh.length) return;
    this.persist();
    audio.play('chest');
    const T = ACHIEVEMENT_TEXT;
    this.toast(fillText(T.toastReached, { name: fresh[0].name }) + (fresh.length > 1 ? fillText(T.toastMore, { n: fresh.length - 1 }) : ''));
  }

  showHub() {
    this.noteAchievements();
    this.mode = 'hub';
    this.world.menuMode = true;
    this.checkSeason();
    this.world.setTheme(this.hubTheme());
    this.hud.show(false);
    this.screen(hubHtml(this.save, this.tab));
  }

  /** a title-screen upgrade / research changed: redraw the hub, or (debug, mid-run) the in-game upgrade screen */
  private refreshMeta() {
    if (this.mode === 'hub') {
      this.refreshHub();
      return;
    }
    if (this.game && this.dbgMetaTab) {
      const cfg = makeRunConfig(this.save);
      this.game.debugRebase(cfg.base, cfg.unlocked);
      this.rerender(debugMetaHtml(this.save, this.dbgMetaTab));
    }
  }

  /** redraw a scrolling overlay without losing the scroll position */
  private rerender(html: string) {
    const top = this.screens.querySelector('.tabs-body')?.scrollTop ?? 0;
    this.screen(html, 'dim', false);
    const nb = this.screens.querySelector('.tabs-body');
    if (nb) nb.scrollTop = top;
  }

  /** debug overlays (state) */
  private dbgMetaTab: 'upgrade' | 'research' | null = null;
  private spawnCount = 5;

  private refreshHub() {
    this.noteAchievements();
    this.world.setSeason(this.shownSeason());
    this.world.setTheme(this.hubTheme());
    const body = this.screens.querySelector('.tabs-body');
    const top = body?.scrollTop ?? 0;
    this.screen(hubHtml(this.save, this.tab), '', false);
    const nb = this.screens.querySelector('.tabs-body');
    if (nb) nb.scrollTop = top;
  }

  private onClick(e: Event) {
    const el = (e.target as HTMLElement).closest(
      '[data-act],[data-heat],[data-startsel],[data-tab],[data-buy],[data-badge],[data-efilter],[data-claim],[data-achforce],[data-achreset],[data-research],[data-toggle],[data-dbgcard],[data-unbuy],[data-unresearch],[data-spawn],[data-spawnn],[data-spawnset],[data-filter]',
    ) as HTMLElement | null;
    if (!el || (el as HTMLButtonElement).disabled) return;
    audio.init();
    const d = el.dataset;
    if (d.startsel && this.mode === 'choice') {
      // 英雄の選択: look at a skill (picking it needs the confirm button)
      const grid = this.screens.querySelector('.hero-grid');
      const top = grid?.scrollTop ?? 0;
      setHeroSel(d.startsel);
      audio.play('click');
      this.showChoice('none');
      const g2 = this.screens.querySelector('.hero-grid');
      if (g2) g2.scrollTop = top;
      return;
    }
    if (d.heat) {
      const [id, step] = d.heat.split(':') as [HeatId, string];
      const m = HEAT_MODS[id];
      if (m) {
        const r = (this.save.heat ??= {});
        r[id] = Math.max(0, Math.min(m.maxRank, (r[id] ?? 0) + Number(step)));
        audio.play(Number(step) > 0 ? 'buy' : 'click');
        this.persist();
        this.refreshHub();
      }
      return;
    }
    if (d.efilter) {
      toggleEnemyFilter(d.efilter);
      audio.play('click');
      if (this.mode === 'hub') this.refreshHub();
      else if (this.screens.querySelector('[data-act=close-codex]')) this.rerender(codexPageHtml(this.save));
      return;
    }
    if (d.filter) {
      const [group, key] = d.filter.split(':') as ['research' | 'enemy', string];
      uiFilter[group] = key;
      audio.play('click');
      if (this.mode === 'hub') this.refreshHub();
      else if (this.screens.querySelector('[data-act=close-codex]')) this.rerender(codexPageHtml(this.save));
      else if (this.dbgMetaTab) this.rerender(debugMetaHtml(this.save, this.dbgMetaTab));
      return;
    }
    if (d.tab) {
      // 実績 tapped again while open: jump to the first reward still waiting
      if (d.tab === 'achieve' && this.tab === 'achieve' && this.mode === 'hub') {
        audio.play('click');
        const row = this.screens.querySelector('.ach-row [data-claim]')?.closest('.ach-row') as HTMLElement | null;
        if (row) {
          row.scrollIntoView({ behavior: 'smooth', block: 'center' });
          row.classList.remove('flash');
          void row.offsetWidth;
          row.classList.add('flash');
        } else this.toast(ACHIEVEMENT_TEXT.noUnclaimed);
        return;
      }
      this.tab = d.tab as HubTab;
      audio.play('click');
      this.screen(hubHtml(this.save, this.tab), '', false);
      return;
    }
    if (d.buy) {
      if (this.suppressBuyClick) {
        // the press already bought repeatedly; ignore the click that ends it
        this.suppressBuyClick = false;
        return;
      }
      if (buyUpgrade(this.save, d.buy)) {
        audio.play('buy');
        this.persist();
        this.refreshMeta();
      } else audio.play('error');
      return;
    }
    // debug: mark an achievement reached / not reached
    if (d.achforce || d.achreset) {
      const ok = d.achforce ? forceAchievement(this.save, d.achforce) : resetAchievement(this.save, d.achreset!);
      if (ok) {
        audio.play('click');
        this.persist();
        // redraw without re-checking, so a reset one stays reset until something changes
        const body = this.screens.querySelector('.tabs-body');
        const top = body?.scrollTop ?? 0;
        this.screen(hubHtml(this.save, this.tab), '', false);
        const nb = this.screens.querySelector('.tabs-body');
        if (nb) nb.scrollTop = top;
      }
      return;
    }
    if (d.badge) {
      // バッジ: tap to show its details (tap again to close)
      uiFilter.badge = uiFilter.badge === d.badge ? '' : d.badge;
      uiFilter.badgeSeen = true;
      audio.play('click');
      this.refreshHub();
      return;
    }
    if (d.claim) {
      // taken from the badge details: close them afterwards
      if (el.closest('.badge-detail')) uiFilter.badge = '';
      const got = claimAchievement(this.save, d.claim);
      if (got > 0 || this.save.achievements?.[d.claim] === 2) {
        audio.play('coin');
        if (got > 0) this.toast(fillText(ACHIEVEMENT_TEXT.toastClaim, { coins: fmt(got) }));
        this.persist();
        this.refreshHub();
      }
      return;
    }
    if (d.research) {
      if (buyResearch(this.save, d.research)) {
        audio.play('chest');
        const it = CARD_MAP[d.research]?.name ?? DICE_MAP[d.research]?.name;
        this.toast(fillText(X.toast.researched, { name: it ?? '' }));
        this.persist();
        this.refreshMeta();
      } else audio.play('error');
      return;
    }
    // debug: take back a title-screen upgrade / research
    if (d.unbuy || d.unresearch) {
      if (d.unbuy && this.suppressBuyClick) {
        // the long press already took levels back; ignore the click that ends it
        this.suppressBuyClick = false;
        return;
      }
      const ok = d.unbuy ? undoUpgrade(this.save, d.unbuy) : undoResearch(this.save, d.unresearch!);
      if (ok) {
        audio.play('click');
        this.persist();
        this.refreshMeta();
      } else audio.play('error');
      return;
    }
    // debug: enemy spawner
    if (d.spawnn || d.spawnset) {
      this.spawnCount = d.spawnset ? Number(d.spawnset) : Math.max(1, Math.min(50, this.spawnCount + Number(d.spawnn)));
      audio.play('click');
      this.rerender(debugSpawnHtml(this.spawnCount));
      return;
    }
    if (d.spawn && this.game) {
      this.game.debugSpawn(d.spawn as EnemyKind, this.spawnCount);
      audio.play('buy');
      this.toast(fillText(X.toast.spawned, { name: ENEMIES[d.spawn as EnemyKind].name, n: this.spawnCount }));
      return;
    }
    if (d.dbgcard && this.game) {
      this.game.debugCard(d.dbgcard, Number(d.delta));
      audio.play('buy');
      const body = this.screens.querySelector('.tabs-body');
      const top = body?.scrollTop ?? 0;
      this.screen(debugCardsHtml(this.game), 'dim', false);
      const nb = this.screens.querySelector('.tabs-body');
      if (nb) nb.scrollTop = top;
      return;
    }
    if (d.toggle) {
      const s = this.save.settings;
      if (d.toggle === 'shake') s.shake = !s.shake;
      if (d.toggle === 'numbers') s.numbers = !s.numbers;
      if (d.toggle === 'faces') s.faces = !s.faces;
      if (d.toggle === 'popups') s.popups = !s.popups;
      if (d.toggle === 'holdButtons') s.holdButtons = s.holdButtons === false;
      if (d.toggle === 'season' || d.toggle === 'seasonAuto') {
        if (d.toggle === 'season') {
          s.season = s.season && s.season !== 'none' ? 'none' : upcomingSeason(effectiveToday(this.save));
          this.toast(s.season !== 'none' ? fillText(X.toast.seasonOn, { name: SEASONS[s.season].name }) : X.toast.seasonOff);
        } else s.seasonAuto = s.seasonAuto === false;
        this.applySettings();
        this.persist();
        audio.play('click');
        this.screen(settingsHtml(this.save), 'dim', false);
        return;
      }
      if (d.toggle === 'quality') s.quality = s.quality === 'high' ? 'low' : 'high';
      this.applySettings();
      this.persist();
      const on = d.toggle === 'quality' ? s.quality === 'high' : d.toggle === 'holdButtons' ? s.holdButtons !== false : !!s[d.toggle as 'shake' | 'numbers' | 'faces' | 'popups'];
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', String(on));
      // the count in the folded 表示の設定 header
      const em = this.screens.querySelector('.set-group summary em');
      if (em) em.textContent = `${[s.shake, s.numbers, s.faces, s.popups].filter(Boolean).length}/4 ON`;
      audio.play('click');
      return;
    }
    switch (d.act) {
      // debug: every upgrade / research bought or undone at once (free, no refund)
      case 'up-all':
      case 'up-reset':
      case 'res-all':
      case 'res-reset': {
        const fn = { 'up-all': debugMaxAllUpgrades, 'up-reset': debugResetAllUpgrades, 'res-all': debugResearchAll, 'res-reset': debugResetAllResearch }[d.act];
        const n = fn(this.save);
        audio.play(n ? 'buy' : 'click');
        const up = d.act.startsWith('up');
        this.toast(fillText(n === 0 ? X.toast.noChange : d.act.endsWith('all') ? (up ? X.toast.upgradeAll : X.toast.researchAll) : up ? X.toast.upgradeReset : X.toast.researchReset, { n }));
        this.persist();
        this.refreshMeta();
        return;
      }
      // debug: all normal achievements reached / undone (hidden badges untouched)
      case 'ach-force-all':
      case 'ach-reset-all': {
        const n = d.act === 'ach-force-all' ? forceAllAchievements(this.save) : resetAllAchievements(this.save);
        audio.play('click');
        this.toast(fillText(d.act === 'ach-force-all' ? X.toast.achForceAll : X.toast.achResetAll, { n }));
        uiFilter.badge = '';
        this.persist();
        // redraw without re-checking, so undone ones stay undone
        const body = this.screens.querySelector('.tabs-body');
        const top = body?.scrollTop ?? 0;
        this.screen(hubHtml(this.save, this.tab), '', false);
        const nb = this.screens.querySelector('.tabs-body');
        if (nb) nb.scrollTop = top;
        break;
      }
      case 'claim-all': {
        const [n, coins] = claimAllAchievements(this.save);
        if (n > 0) {
          audio.play('coin');
          uiFilter.badge = '';
          this.toast(fillText(ACHIEVEMENT_TEXT.toastClaimAll, { n, coins: fmt(coins) }));
          this.persist();
          this.refreshHub();
        }
        break;
      }
      case 'start':
        // a locked dice on show: no run (the button is disabled too)
        if (!dailyActive(this.save) && uiFilter.dice && !isDiceUnlocked(this.save, uiFilter.dice)) {
          audio.play('error');
          break;
        }
        // the dice on show may have been researched since it was picked
        if (uiFilter.dice && isDiceUnlocked(this.save, uiFilter.dice)) this.save.selectedDice = uiFilter.dice;
        audio.play('click');
        this.startRun();
        break;
      case 'again':
        this.startRun();
        break;
      case 'to-hub':
        audio.play('click');
        this.endToHub();
        break;
      case 'settings':
        this.settingsReturn = this.mode;
        audio.play('click');
        this.screen(settingsHtml(this.save), 'dim');
        break;
      case 'close-settings':
        audio.play('click');
        if (this.settingsReturn === 'paused' && this.game) this.screen(pauseHtml(this.game), 'dim');
        else this.showHub();
        break;
      case 'reset':
        audio.play('click');
        this.confirm(X.confirm.deleteTitle, X.confirm.deleteBody, X.confirm.deleteOk, () => {
          this.save = resetSave();
          this.applySettings();
          this.showHub();
          this.toast(X.toast.saveDeleted);
        }, true);
        break;
      case 'modal-ok': {
        const cb = this.modalOk;
        this.closeModal();
        cb?.();
        break;
      }
      case 'modal-cancel': {
        audio.play('click');
        const cb = this.modalCancel;
        this.closeModal();
        cb?.();
        break;
      }
      case 'secret':
        this.secretTap();
        break;
      case 'code-ok':
        this.submitCode();
        break;
      case 'coindebug-off':
        this.save.coinDebug = false;
        this.persist();
        this.toast(X.toast.coinDebugOff);
        this.screen(settingsHtml(this.save), 'dim', false);
        break;
      case 'edit-coins':
        if (this.save.coinDebug) this.openCoinEditor();
        break;
      case 'hp-ok':
        this.submitHp();
        break;
      case 'coins-ok':
        this.submitCoins();
        break;
      // developer mode: show any season / the 自動切り替え record starts over / back to the real date
      case 'season-pick':
        if (!this.save.debug) break;
        this.save.settings.season = d.season === 'none' ? 'none' : isSeasonId(d.season) ? d.season : 'none';
        audio.play('click');
        this.applySettings();
        this.persist();
        this.screen(settingsHtml(this.save), 'dim', false);
        break;
      case 'season-log-reset':
        this.save.seasonLog = {};
        this.save.debugSeasonLog = {};
        audio.play('click');
        this.persist();
        this.toast(X.toast.seasonLogReset);
        break;
      case 'dbgdate-today':
        this.save.debugDate = undefined;
        audio.play('click');
        this.checkSeason(true);
        this.persist();
        this.screen(settingsHtml(this.save), 'dim', false);
        break;
      case 'llm-off':
        // the panel may be driving a run: start clean without it
        this.save.llmTools = false;
        this.persist();
        location.reload();
        break;
      case 'debug-off':
        this.save.debug = false;
        this.persist();
        this.toast(X.toast.debugOff);
        this.screen(settingsHtml(this.save), 'dim', false);
        break;
      case 'pause-codex':
        audio.play('click');
        if (this.game) this.screen(codexPageHtml(this.save), 'dim');
        break;
      case 'close-dbgcards':
        audio.play('click');
        this.dbgMetaTab = null;
        this.processEvents();
        this.resume();
        break;
      case 'dbgmeta-upgrade':
      case 'dbgmeta-research':
        audio.play('click');
        this.dbgMetaTab = d.act === 'dbgmeta-upgrade' ? 'upgrade' : 'research';
        this.screen(debugMetaHtml(this.save, this.dbgMetaTab), 'dim', false);
        break;
      case 'hero-go':
        if (this.mode === 'choice' && d.cardId && this.game?.offer?.start) {
          setHeroSel(null);
          this.pickCard(d.cardId);
        }
        break;
      case 'hide-choice':
        audio.play('click');
        this.cancelHold();
        this.setChoiceHidden(true);
        break;
      case 'show-choice':
        audio.play('click');
        this.setChoiceHidden(false);
        break;
      case 'close-codex':
        audio.play('click');
        if (this.game) this.screen(pauseHtml(this.game), 'dim');
        break;
      case 'resume':
        this.resume();
        break;
      case 'retreat':
        audio.play('click');
        this.confirm(X.confirm.quitTitle, X.confirm.quitBody, X.confirm.quitOk, () => this.finishRun());
        break;
      case 'reroll':
        if (this.game?.reroll()) {
          audio.play('click');
          this.banishMode = false;
          this.showChoice('cards');
        }
        break;
      case 'banish':
        this.banishMode = !this.banishMode;
        audio.play('click');
        this.showChoice('none');
        break;
      case 'dice-prev':
      case 'dice-next': {
        // browse every dice; only an owned one becomes the dice you play with
        const list = DICE_TYPES;
        const i = list.findIndex((x) => x.id === (uiFilter.dice || this.save.selectedDice));
        const ni = Math.max(0, Math.min(list.length - 1, (i < 0 ? 0 : i) + (d.act === 'dice-next' ? 1 : -1)));
        uiFilter.dice = list[ni].id;
        if (isDiceUnlocked(this.save, list[ni].id)) this.save.selectedDice = list[ni].id;
        audio.play('click');
        this.persist();
        this.refreshHub();
        break;
      }
      case 'daily-info':
        uiFilter.dailyInfo = d.info === 'stage' ? 'stage' : 'dice';
        audio.play('click');
        this.refreshHub();
        break;
      case 'mode-normal':
      case 'mode-endless':
      case 'mode-daily':
        this.save.endless = d.act === 'mode-endless';
        this.save.daily = d.act === 'mode-daily';
        audio.play('click');
        this.persist();
        this.refreshHub();
        break;
      // 刻印
      case 'heat-toggle':
        uiFilter.heatOpen = !uiFilter.heatOpen;
        audio.play('click');
        this.refreshHub();
        break;
      // debug: 刻印ゲージ MAX (every threat cleared with every 刻印) / back to nothing
      case 'gauge-max':
      case 'gauge-reset': {
        if (!this.save.debug) break;
        if (d.act === 'gauge-max') {
          this.save.bestHeat = Object.fromEntries(Array.from({ length: MAX_THREAT + 1 }, (_, t) => [t, MAX_HEAT]));
          this.save.maxHeat = MAX_HEAT;
        } else {
          this.save.bestHeat = {};
          this.save.maxHeat = 0;
          if (this.save.dailyLog) this.save.dailyLog.clears = 0;
        }
        audio.play('click');
        this.toast(d.act === 'gauge-max' ? fillText(X.toast.gaugeMax, { n: heatGauge(this.save) }) : X.toast.gaugeReset);
        this.persist();
        this.refreshHub();
        break;
      }
      // debug: move the 日替わりの試練 to another day
      case 'daily-prev':
      case 'daily-next':
      case 'daily-today':
        if (!this.save.debug) break;
        this.save.debugDate = d.act === 'daily-today' ? undefined : shiftDate(dailyDate(this.save), d.act === 'daily-next' ? 1 : -1);
        audio.play('click');
        this.checkSeason(true);
        this.persist();
        this.refreshHub();
        break;
      case 'heat-clear':
        this.save.heat = {};
        audio.play('click');
        this.persist();
        this.refreshHub();
        break;
      case 'threat-prev':
      case 'threat-next': {
        const max = maxSelectableThreat(this.save);
        this.save.selectedThreat = Math.max(0, Math.min(max, this.save.selectedThreat + (d.act === 'threat-next' ? 1 : -1)));
        audio.play('click');
        this.persist();
        this.refreshHub();
        break;
      }
    }
  }

  private onInput(e: Event) {
    const el = e.target as HTMLInputElement;
    // developer mode: pretend today is another date (日替わりの試練 and シーズン follow it)
    if (el.dataset.dbgdate !== undefined) {
      if (!this.save.debug || (el.value && !/^\d{4}-\d{2}-\d{2}$/.test(el.value))) return;
      this.save.debugDate = el.value || undefined;
      this.checkSeason(true);
      this.persist();
      if (this.screens.querySelector('.settings-modal')) this.screen(settingsHtml(this.save), 'dim', false);
      else if (this.mode === 'hub') this.refreshHub();
      return;
    }
    const key = el.dataset.range as 'sfx' | 'bgm' | undefined;
    if (!key) return;
    this.save.settings[key] = Number(el.value);
    this.applySettings();
    this.persist();
  }

  /** the page was reloaded / closed during a run → ask whether to continue from the start of that wave */
  private offerContinue() {
    const r = this.save.run!;
    const mode = r.endless ? X.confirm.modeEndless : r.threat === 0 ? X.confirm.modeNormal : fillText(X.confirm.modeThreat, { n: r.threat });
    const mm = Math.floor(r.runTime / 60);
    this.confirm(
      X.confirm.continueTitle,
      fillText(X.confirm.continueBody, { stage: themeOf(r.threat).name, mode, wave: r.cp.wave, lv: r.cp.level, min: mm }),
      X.confirm.continueOk,
      () => this.startRun(r),
      false,
      { label: X.confirm.continueNo, onCancel: () => {
        this.save.run = null;
        this.persist();
        this.creditPending();
      } },
    );
  }

  /** the app was closed during a run last time → hand over that run's loot */
  private creditPending() {
    const p = this.save.pending;
    if (!p) return;
    const gold = Math.floor(p.gold);
    this.save.coins += gold;
    this.save.totalCoins += gold;
    this.save.totalKills += p.kills;
    this.save.bestWave = Math.max(this.save.bestWave, p.wave);
    this.save.pending = null;
    this.persist();
    if (gold > 0) setTimeout(() => this.toast(fillText(X.toast.pendingLoot, { coins: fmt(gold) })), 600);
    this.refreshHub();
  }

  // ───────────────────────────── in-game dialogs ─────────────────────────────
  private modalOk: (() => void) | null = null;
  private modalCancel: (() => void) | null = null;

  private openModal(html: string) {
    this.closeModal();
    const m = document.createElement('div');
    m.className = 'modal-layer';
    m.innerHTML = `<div class="modal modal-box">${html}</div>`;
    this.screens.appendChild(m);
  }

  private closeModal() {
    this.screens.querySelector('.modal-layer')?.remove();
    this.modalOk = null;
    this.modalCancel = null;
  }

  /** in-game replacement for window.confirm */
  private confirm(title: string, body: string, ok: string, onOk: () => void, danger = false, cancel?: { label: string; onCancel: () => void }) {
    this.openModal(`
      <h2>${title}</h2>
      <p class="modal-text">${body}</p>
      <div class="modal-actions">
        <button class="btn-main ghost" data-act="modal-cancel">${cancel?.label ?? X.confirm.cancel}</button>
        <button class="btn-main ${danger ? 'danger' : 'gold'}" data-act="modal-ok">${ok}</button>
      </div>`);
    this.modalOk = onOk;
    this.modalCancel = cancel?.onCancel ?? null;
  }

  // secret: tap the play-time row 5 times quickly → code entry
  private secretTaps: number[] = [];
  private secretTap() {
    const now = performance.now();
    this.secretTaps = this.secretTaps.filter((t) => now - t < 2500);
    this.secretTaps.push(now);
    if (this.secretTaps.length < 3) return; // 総プレイ時間を3回タップでコード入力
    this.secretTaps = [];
    this.openCodeModal();
  }

  /** コード入力の窓（プレゼントコード・隠しコード共通） */
  private openCodeModal() {
    audio.play('chest');
    this.openModal(`
      <h2>${X.confirm.codeTitle}</h2>
      <input class="code-input" id="code-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="20" placeholder="${X.confirm.codePlaceholder}">
      <div class="modal-actions">
        <button class="btn-main ghost" data-act="modal-cancel">${X.confirm.cancel}</button>
        <button class="btn-main gold" data-act="code-ok">${X.confirm.ok}</button>
      </div>`);
    const input = document.getElementById('code-input') as HTMLInputElement;
    input.focus();
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.submitCode();
    });
  }

  /** ゴールド編集モード: type any amount (10000, 1.5M, 2e9 …) */
  private openCoinEditor() {
    audio.play('click');
    this.openModal(`
      <h2>${X.confirm.coinsTitle}</h2>
      <p class="modal-text">${X.confirm.coinsBody}</p>
      <input class="code-input" id="coin-input" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="24" value="${Math.floor(this.save.coins)}">
      <div class="coin-quick">${[0, 1000, 100_000, 10_000_000, 1_000_000_000].map((v) => `<button class="chip-btn" data-coinset="${v}">${fmt(v)}</button>`).join('')}</div>
      <div class="modal-actions">
        <button class="btn-main ghost" data-act="modal-cancel">${X.confirm.cancel}</button>
        <button class="btn-main gold" data-act="coins-ok">${X.confirm.ok}</button>
      </div>`);
    const input = document.getElementById('coin-input') as HTMLInputElement;
    input.focus();
    input.select();
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.submitCoins();
    });
    for (const b of this.screens.querySelectorAll<HTMLElement>('[data-coinset]')) {
      b.addEventListener('click', () => {
        input.value = b.dataset.coinset!;
        input.focus();
      });
    }
  }

  /** debug: set the life to any number (the game stands still while the box is open) */
  private openHpEditor() {
    const g = this.game;
    if (!g) return;
    const wasStopped = this.gameStopped;
    this.gameStopped = true;
    this.hpEditResume = () => { this.gameStopped = wasStopped; };
    const max = g.stats.wallMaxHp;
    this.openModal(`
      <h2>${X.confirm.hpTitle}</h2>
      <p class="modal-text">${fillText(X.confirm.hpBody, { hp: fmt(Math.max(0, g.wallHp)), max: fmt(max) })}${g.invincible ? X.confirm.hpGod : ''}</p>
      <input class="code-input" id="hp-input" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="24" value="${Math.ceil(Math.max(0, g.wallHp))}">
      <div class="coin-quick">${[['1', 1], ['10%', max * 0.1], ['30%', max * 0.3], ['50%', max * 0.5], [X.confirm.hpMax, max]].map(([l, v]) => `<button class="chip-btn" data-hpset="${Math.max(1, Math.round(v as number))}">${l}</button>`).join('')}</div>
      <div class="modal-actions">
        <button class="btn-main ghost" data-act="modal-cancel">${X.confirm.cancel}</button>
        <button class="btn-main gold" data-act="hp-ok">${X.confirm.ok}</button>
      </div>`);
    this.modalCancel = () => this.hpEditResume?.();
    const input = document.getElementById('hp-input') as HTMLInputElement;
    input.focus();
    input.select();
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.submitHp();
    });
    for (const b of this.screens.querySelectorAll<HTMLElement>('[data-hpset]')) {
      b.addEventListener('click', () => {
        input.value = b.dataset.hpset!;
        input.focus();
      });
    }
  }

  private submitHp() {
    const g = this.game;
    const input = document.getElementById('hp-input') as HTMLInputElement | null;
    const v = parseAmount(input?.value ?? '');
    if (!g || v === null || v <= 0) {
      audio.play('error');
      input?.classList.remove('wrong');
      void input?.offsetWidth;
      input?.classList.add('wrong');
      return;
    }
    g.wallHp = Math.min(g.stats.wallMaxHp, v);
    this.closeModal();
    this.hpEditResume?.();
    this.hpEditResume = null;
    audio.play('buy');
    this.toast(fillText(X.toast.hpSet, { n: fmt(g.wallHp) }));
  }

  private submitCoins() {
    const input = document.getElementById('coin-input') as HTMLInputElement | null;
    const v = parseAmount(input?.value ?? '');
    if (v === null) {
      audio.play('error');
      input?.classList.remove('wrong');
      void input?.offsetWidth;
      input?.classList.add('wrong');
      return;
    }
    this.save.coins = v;
    this.persist();
    this.closeModal();
    audio.play('buy');
    this.toast(fillText(X.toast.coinsSet, { n: fmt(v) }));
    if (this.mode === 'hub') this.refreshHub();
  }

  private submitCode() {
    const input = document.getElementById('code-input') as HTMLInputElement | null;
    // codes are case-sensitive
    const code = (input?.value ?? '').trim();
    // LLM観戦ツール（右下のパネル）を出す
    if (code === LLM_CODE) {
      const fresh = !this.save.llmTools;
      this.save.llmTools = true;
      this.persist();
      this.closeModal();
      audio.play(fresh ? 'victory' : 'click');
      this.toast(fresh ? X.toast.llmOn : X.toast.llmAlready);
      this.enableLlmTools();
      this.screen(settingsHtml(this.save), 'dim', false);
      return;
    }
    // プレゼントコード (config/codes.ts): once per save
    const gift = code === 'kapok' || code === 'kapokm' ? null : redeemGift(this.save, code, effectiveToday(this.save));
    if (gift) {
      const G = X.gift;
      if (gift.kind !== 'ok') {
        audio.play('error');
        this.toast(gift.kind === 'used' ? G.used : G.expired);
        return;
      }
      const items = [
        gift.gift.coins ? fillText(G.coins, { n: fmt(gift.gift.coins) }) : '',
        gift.unlocked.length ? fillText(G.unlocked, { names: gift.unlocked.join('・') }) : '',
      ].filter(Boolean);
      this.persist();
      this.closeModal();
      audio.play('victory');
      this.toast(gift.gift.message || fillText(G.got, { items: items.join('・') }));
      this.screen(settingsHtml(this.save), 'dim', false);
      return;
    }
    const badge = code === 'kapok' || code === 'kapokm' ? null : redeemCode(this.save, code);
    if (code === 'kapokm') {
      // gold-only debug: nothing else changes
      this.save.coinDebug = true;
      this.persist();
      this.closeModal();
      audio.play('victory');
      this.toast(X.toast.coinDebugOn);
      this.screen(settingsHtml(this.save), 'dim', false);
      // 隠し実績「開発者の力」（config/achievements.ts で code: 'kapokm' のバッジ）
      window.setTimeout(() => this.noteAchievements(), 1400);
    } else if (badge) {
      // コードで手に入る隠しバッジ（config/achievements.ts の code）
      const r = badge;
      this.persist();
      this.closeModal();
      audio.play(r.fresh ? 'victory' : 'click');
      const T = ACHIEVEMENT_TEXT;
      this.toast(fillText(r.fresh ? T.toastCode : T.toastCodeOwned, { name: r.a.name }));
    } else if (code === 'kapok') {
      this.save.debug = true;
      this.persist();
      this.closeModal();
      audio.play('victory');
      this.toast(X.toast.debugOn);
      this.screen(settingsHtml(this.save), 'dim', false);
      // 隠し実績「開発者の鍵」
      window.setTimeout(() => this.noteAchievements(), 1400);
    } else {
      audio.play('error');
      input?.classList.remove('wrong');
      void input?.offsetWidth;
      input?.classList.add('wrong');
    }
  }

  /** debug panel folded away */
  private dbgCollapsed = false;
  /** debug: the whole simulation is stopped (no steps, no throws, no clock) */
  private gameStopped = false;
  /** restores the game-stop state after the HP editor closes */
  private hpEditResume: (() => void) | null = null;

  /** debug: live numbers down the right side */
  private infoOn = false;
  private infoPanel: DebugInfo | null = null;
  private syncInfoPanel() {
    if (this.infoOn && this.save.debug && this.game) {
      this.infoPanel ??= new DebugInfo(this.hud.el);
      this.infoPanel.update(this.game, 1);
    } else {
      this.infoPanel?.remove();
      this.infoPanel = null;
    }
  }

  /** in-run debug buttons (debug mode only) */
  private setupDebugPanel() {
    this.hud.el.querySelector('.debug-panel')?.remove();
    this.infoPanel?.remove();
    this.infoPanel = null;
    this.syncInfoPanel();
    if (!this.save.debug || !this.game) return;
    const p = document.createElement('div');
    p.className = `debug-panel ${this.dbgCollapsed ? 'collapsed' : ''}`;
    p.innerHTML = `
      <button data-dbg="collapse" class="dbg-toggle">${this.dbgCollapsed ? X.debugBar.open : X.debugBar.close}</button>
      <button data-dbg="god" class="${this.game.invincible ? 'on' : ''}">${dbgOnOff(X.debugBar.god, this.game.invincible)}</button>
      <button data-dbg="freeze" class="${this.game.freezeEnemies ? 'on' : ''}">${dbgOnOff(X.debugBar.freeze, this.game.freezeEnemies)}</button>
      <button data-dbg="gamestop" class="${this.gameStopped ? 'on' : ''}">${dbgOnOff(X.debugBar.gameStop, this.gameStopped)}</button>
      <button data-dbg="wave">${X.debugBar.nextWave}</button>
      <button data-dbg="kill">${X.debugBar.kill}</button>
      <button data-dbg="level">${X.debugBar.levelUp}</button>
      <button data-dbg="chest">${X.debugBar.chest}</button>
      <button data-dbg="hp">${X.debugBar.hp}</button>
      <button data-dbg="nolevel" class="${this.game.blockLevelUps ? 'on' : ''}">${dbgOnOff(X.debugBar.noLevel, this.game.blockLevelUps)}</button>
      <button data-dbg="cards">${X.debugBar.cards}</button>
      <button data-dbg="spawn">${X.debugBar.spawn}</button>
      <button data-dbg="meta">${X.debugBar.meta}</button>
      <button data-dbg="reload">${dbgOnOff(X.debugBar.reload, false)}</button>
      <button data-dbg="autopick" class="${this.autoPick ? 'on' : ''}">${dbgOnOff(X.debugBar.autoPick, this.autoPick)}</button>
      <button data-dbg="info" class="${this.infoOn ? 'on' : ''}">${dbgOnOff(X.debugBar.info, this.infoOn)}</button>
      <button data-dbg="speed">${fillText(X.debugBar.speed, { n: 1 })}</button>`;
    p.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('[data-dbg]') as HTMLElement | null;
      const g = this.game;
      // usable while playing and while the level-up cards are hidden
      const hiddenChoice = this.mode === 'choice' && this.screens.classList.contains('choice-hidden');
      if (!b || !g || (this.mode !== 'run' && !hiddenChoice)) return;
      audio.play('click');
      // overlay screens: the hidden level-up returns when they close (resume → enterChoice)
      const overlay = (html: string) => {
        this.setChoiceHidden(false);
        this.mode = 'paused';
        this.screen(html, 'dim');
      };
      switch (b.dataset.dbg) {
        case 'collapse':
          // fold the panel away so it doesn't cover the board
          this.dbgCollapsed = !this.dbgCollapsed;
          p.classList.toggle('collapsed', this.dbgCollapsed);
          b.textContent = this.dbgCollapsed ? X.debugBar.open : X.debugBar.close;
          break;
        case 'info':
          this.infoOn = !this.infoOn;
          b.textContent = dbgOnOff(X.debugBar.info, this.infoOn);
          b.classList.toggle('on', this.infoOn);
          this.syncInfoPanel();
          break;
        case 'nolevel':
          g.blockLevelUps = !g.blockLevelUps;
          b.textContent = dbgOnOff(X.debugBar.noLevel, g.blockLevelUps);
          b.classList.toggle('on', g.blockLevelUps);
          break;
        case 'gamestop':
          // everything stands still (enemies, dice, timers, effects) but the debug buttons keep working
          this.gameStopped = !this.gameStopped;
          b.textContent = dbgOnOff(X.debugBar.gameStop, this.gameStopped);
          b.classList.toggle('on', this.gameStopped);
          break;
        case 'freeze':
          g.freezeEnemies = !g.freezeEnemies;
          b.textContent = dbgOnOff(X.debugBar.freeze, g.freezeEnemies);
          b.classList.toggle('on', g.freezeEnemies);
          break;
        case 'spawn':
          overlay(debugSpawnHtml(this.spawnCount));
          break;
        case 'meta':
          this.dbgMetaTab = 'upgrade';
          overlay(debugMetaHtml(this.save, 'upgrade'));
          break;
        case 'god':
          g.invincible = !g.invincible;
          b.textContent = dbgOnOff(X.debugBar.god, g.invincible);
          b.classList.toggle('on', g.invincible);
          break;
        case 'wave':
          g.debugNextWave();
          break;
        case 'kill':
          g.debugKillAll();
          break;
        case 'chest':
          g.debugChest();
          break;
        case 'hp':
          this.openHpEditor();
          break;
        case 'level':
          g.debugLevelUp();
          break;
        case 'cards':
          overlay(debugCardsHtml(g));
          break;
        case 'autopick':
          this.autoPick = !this.autoPick;
          b.textContent = dbgOnOff(X.debugBar.autoPick, this.autoPick);
          b.classList.toggle('on', this.autoPick);
          break;
        case 'reload':
          g.infiniteStock = !g.infiniteStock;
          b.textContent = dbgOnOff(X.debugBar.reload, g.infiniteStock);
          b.classList.toggle('on', g.infiniteStock);
          break;
        case 'speed': {
          const steps = [1, 2, 4, 8];
          this.timeScale = steps[(steps.indexOf(this.timeScale) + 1) % steps.length];
          b.textContent = fillText(X.debugBar.speed, { n: this.timeScale });
          this.hud.setSpeedLabel(this.timeScale);
          break;
        }
      }
      this.processEvents();
    });
    this.hud.el.appendChild(p);
  }

  // ───────────────────────────── run flow ─────────────────────────────
  startRun(resume?: SavedRun) {
    this.gameStopped = false; // a new run always starts moving
    audio.init();
    audio.startBgm();
    let cfg = makeRunConfig(this.save);
    if (resume) {
      // same dice / stage / mode / 刻印 as the interrupted run, picked up at the start of its wave
      cfg = makeRunConfig(this.save, undefined, { dice: resume.dice, heat: resume.heat ?? {}, daily: resume.daily, threat: resume.threat, endless: resume.endless });
      cfg.threat = resume.threat;
      cfg.endless = resume.endless;
      cfg.resume = resume.cp;
    }
    this.game = new Game(cfg);
    this.runDice = cfg.dice ?? resume?.dice ?? this.save.selectedDice;
    const dice = DICE_MAP[this.runDice] ?? DICE_TYPES[0];
    this.world.setSeason(cfg.season ?? this.save.settings.season ?? 'none');
    this.world.setDiceLook({ color: dice.color, pip: dice.pip, values: this.game.stats.faces });
    this.world.setTheme(this.game.cfg.daily ? dailyLook({ theme: this.game.theme, threat: this.game.threat }) : lookIndex(this.game.threat));
    this.world.reset();
    this.world.menuMode = false;
    this.world.resize();
    this.hud.reset();
    this.hud.setSpeedLabel(this.timeScale);
    this.hud.setWaveMax(this.game.cfg.endless ? null : FINAL_WAVE);
    this.hud.setWaveMax(this.game.cfg.endless ? null : FINAL_WAVE);
    this.hud.show(true);
    this.hud.setTutorial(!this.save.seenTutorial);
    this.setupDebugPanel();
    this.screens.innerHTML = '';
    this.runTime = resume?.runTime ?? 0;
    if (resume) this.hud.setTutorial(false);
    this.acc = 0;
    this.throwsThisRun = 0;
    this.mode = 'run';
    this.processEvents();
    if (this.game.phase === 'choice') this.enterChoice();
  }

  pause() {
    if ((this.mode !== 'run' && this.mode !== 'choice') || !this.game) return;
    this.setChoiceHidden(false);
    this.cancelHold();
    this.mode = 'paused';
    this.cancelDrag();
    this.screen(pauseHtml(this.game), 'dim');
  }

  resume() {
    if (!this.game) return;
    this.screens.innerHTML = '';
    this.mode = 'run';
    this.last = performance.now();
    if (this.game.phase === 'choice') this.enterChoice();
  }

  private lordDownAt = -1e9;

  private celebrating() {
    return performance.now() - this.lordDownAt < 3500;
  }

  /** debug: level-up choices are picked at random automatically */
  private autoPick = false;

  /** a level-up / chest offer is waiting: show it (or let debug auto-pick handle it) */
  private enterChoice(anim: 'full' | 'cards' = 'full') {
    const g = this.game;
    if (!g) return;
    if (this.autoPick && this.save.debug) {
      let guard = 0;
      while (g.phase === 'choice' && g.offer && guard++ < 50) {
        g.choose(g.offer.cards[Math.floor(Math.random() * g.offer.cards.length)]);
      }
      this.processEvents();
      this.screens.innerHTML = '';
      this.mode = 'run';
      this.last = performance.now();
      return;
    }
    this.showChoice(anim);
  }

  /** hide the level-up cards to look at the board / reach the HUD (game stays frozen) */
  private setChoiceHidden(hidden: boolean) {
    this.screens.classList.toggle('choice-hidden', hidden);
    this.screens.querySelector('.choice-return')?.remove();
    if (hidden) {
      const b = document.createElement('button');
      b.className = 'choice-return';
      b.dataset.act = 'show-choice';
      b.innerHTML = X.hud.backToChoice;
      this.screens.appendChild(b);
    }
  }

  /** anim: 'full' = fade in, 'cards' = only the cards deal in, 'none' = still (no flicker) */
  private showChoice(anim: 'full' | 'cards' | 'none' = 'full') {
    if (!this.game) return;
    if (anim !== 'none') this.choiceShownAt = performance.now();
    this.setChoiceHidden(false);
    this.mode = 'choice';
    this.cancelDrag();
    this.cancelHold();
    this.screen(levelUpHtml(this.game, this.banishMode), `dim ${anim === 'cards' ? 'still-bg' : ''}`, anim !== 'none');
    this.watchCardScroll();
  }

  /** when the cards don't fit (4 choices on a phone) show edge fades + a slide hint */
  private watchCardScroll() {
    const wrap = this.screens.querySelector('.cards-wrap') as HTMLElement | null;
    const row = wrap?.querySelector('.cards') as HTMLElement | null;
    if (!wrap || !row) return;
    const update = () => {
      const max = row.scrollWidth - row.clientWidth;
      wrap.classList.toggle('scrolls', max > 2);
      wrap.classList.toggle('at-start', row.scrollLeft <= 2);
      wrap.classList.toggle('at-end', row.scrollLeft >= max - 2);
    };
    row.addEventListener('scroll', update, { passive: true });
    update();
    requestAnimationFrame(update);
  }

  // ── hold-to-pick: a card is chosen only after pressing it for HOLD_MS, so a throw-tap can't pick by accident
  private hold: { el: HTMLElement; id: string; timer: number; pointer: number; x: number; y: number } | null = null;
  private choiceShownAt = 0;
  private hintTimer = 0;

  /** long-press actions on the level-up screen */
  private choiceAct(act: string) {
    if (act === 'reroll') {
      if (this.game?.reroll()) {
        audio.play('click');
        this.banishMode = false;
        this.showChoice('cards');
      } else audio.play('error');
    } else if (act === 'banish') {
      this.banishMode = !this.banishMode;
      audio.play('click');
      this.showChoice('none');
    }
  }

  private setupHold() {
    const HOLD_MS = 450;
    this.screens.addEventListener('pointerdown', (e) => {
      const el = (e.target as HTMLElement).closest('[data-card],[data-holdact]') as HTMLElement | null;
      if (!el || this.mode !== 'choice' || this.hold || (el as HTMLButtonElement).disabled) return;
      if (performance.now() - this.choiceShownAt < 250) return;
      audio.init();
      el.classList.add('holding');
      const id = el.dataset.card ?? '';
      const act = el.dataset.holdact;
      // 設定でタップにした時: リロール・除外は click で決まる（長押しはカードだけ）
      if (act && uiPrefs.tapButtons) {
        el.classList.remove('holding');
        return;
      }
      const timer = window.setTimeout(() => {
        this.hold = null;
        el.classList.remove('holding');
        // cards and the リロール / 除外 buttons all need a long press, so a stray throw-tap can't trigger them
        if (act) this.choiceAct(act);
        else this.pickCard(id);
      }, HOLD_MS);
      this.hold = { el, id, timer, pointer: e.pointerId, x: e.clientX, y: e.clientY };
    });
    // sliding through the cards (4 choices on a phone) is a scroll, not a pick
    this.screens.addEventListener('pointermove', (e) => {
      if (this.hold && e.pointerId === this.hold.pointer && Math.hypot(e.clientX - this.hold.x, e.clientY - this.hold.y) > 10) this.cancelHold();
    });
    this.screens.addEventListener('pointercancel', (e) => {
      if (this.hold && e.pointerId === this.hold.pointer) this.cancelHold();
    });
    const end = (e: PointerEvent) => {
      if (!this.hold || e.pointerId !== this.hold.pointer) return;
      // released too early → make the "hold to pick" hint impossible to miss
      const card = this.hold.el;
      this.cancelHold();
      const hint = this.screens.querySelector('.hold-hint') as HTMLElement | null;
      for (const el of [hint, card]) {
        if (!el) continue;
        el.classList.remove('nudge');
        void el.offsetWidth;
        el.classList.add('nudge');
      }
      // keep the hint loud for a moment so it can't be missed
      if (hint) {
        hint.classList.add('loud');
        clearTimeout(this.hintTimer);
        this.hintTimer = window.setTimeout(() => hint.classList.remove('loud'), 1600);
      }
      audio.play('click');
    };
    this.screens.addEventListener('pointerup', end);
    // タップ設定: the リロール / 除外 buttons act on a plain tap
    this.screens.addEventListener('click', (e) => {
      if (!uiPrefs.tapButtons || this.mode !== 'choice') return;
      const el = (e.target as HTMLElement).closest('[data-holdact]') as HTMLButtonElement | null;
      if (!el || el.disabled || performance.now() - this.choiceShownAt < 250) return;
      this.choiceAct(el.dataset.holdact!);
    });
    this.screens.addEventListener('pointerleave', end);
    this.screens.addEventListener('contextmenu', (e) => {
      if ((e.target as HTMLElement).closest('[data-card],[data-buy]')) e.preventDefault();
    });
  }

  // ── press-and-hold on an upgrade's buy button keeps buying, faster and faster
  private buyRepeat: { id: string; pointer: number; timer: number; count: number; undo: boolean } | null = null;
  private suppressBuyClick = false;

  private setupBuyRepeat() {
    this.screens.addEventListener('pointerdown', (e) => {
      // debug mode: the − button repeats too (takes levels back)
      const btn = (e.target as HTMLElement).closest('[data-buy],[data-unbuy]') as HTMLButtonElement | null;
      if (!btn || btn.disabled || (this.mode !== 'hub' && !this.dbgMetaTab) || this.buyRepeat) return;
      this.suppressBuyClick = false;
      const undo = btn.dataset.unbuy !== undefined;
      const id = (undo ? btn.dataset.unbuy : btn.dataset.buy)!;
      const tick = (delay: number) => {
        if (!this.buyRepeat) return;
        if (!(undo ? undoUpgrade(this.save, id) : buyUpgrade(this.save, id))) {
          this.stopBuyRepeat();
          return;
        }
        this.buyRepeat.count++;
        this.suppressBuyClick = true;
        if (this.buyRepeat.count % 2 === 1) audio.play('buy');
        this.refreshMeta();
        this.screens.querySelector(undo ? `[data-unbuy="${id}"]` : `[data-buy="${id}"]`)?.classList.add('repeating');
        this.buyRepeat.timer = window.setTimeout(() => tick(Math.max(35, delay * 0.85)), delay);
      };
      this.buyRepeat = { id, pointer: e.pointerId, count: 0, undo, timer: window.setTimeout(() => tick(160), 420) };
    });
    const end = (e: PointerEvent) => {
      if (this.buyRepeat && e.pointerId === this.buyRepeat.pointer) this.stopBuyRepeat();
    };
    this.screens.addEventListener('pointerup', end);
    this.screens.addEventListener('pointercancel', end);
    this.screens.addEventListener('pointerleave', end);
  }

  private stopBuyRepeat() {
    if (!this.buyRepeat) return;
    clearTimeout(this.buyRepeat.timer);
    if (this.buyRepeat.count > 0) {
      this.persist();
      this.toast(fillText(this.buyRepeat.undo ? X.toast.buyRepeatUndo : X.toast.buyRepeat, { n: this.buyRepeat.count }));
    }
    this.buyRepeat = null;
    this.screens.querySelector('.repeating')?.classList.remove('repeating');
  }

  private cancelHold() {
    if (!this.hold) return;
    clearTimeout(this.hold.timer);
    this.hold.el.classList.remove('holding');
    this.hold = null;
  }

  private pickCard(id: string) {
    const g = this.game;
    if (!g || g.phase !== 'choice') return;
    if (this.banishMode) {
      if (g.banish(id)) {
        audio.play('error');
        this.banishMode = false;
        this.showChoice('cards');
      }
      return;
    }
    const chest = g.offer?.chest;
    g.choose(id);
    audio.play(chest ? 'chest' : 'buy');
    this.processEvents();
    if (g.phase === 'choice') this.enterChoice('cards');
    else {
      this.screens.innerHTML = '';
      this.mode = 'run';
      this.last = performance.now();
    }
  }

  /** 最終難易度クリアの大きな演出: light rays, falling confetti, a crown and the title over the result screen */
  private showFinale(g: Game) {
    const F = X.finale;
    this.save.finalClears = (this.save.finalClears ?? 0) + 1; // shown once: never again after this
    this.persist();
    const mm = Math.floor(this.runTime / 60);
    const ss = String(Math.floor(this.runTime % 60)).padStart(2, '0');
    const heat = g.mods.heat;
    const colors = ['#ffd60a', '#ffb703', '#fff3b0', '#ff006e', '#4cc9f0', '#80ffdb', '#ffffff'];
    const confetti = Array.from({ length: 70 }, (_, i) => {
      const c = colors[i % colors.length];
      return `<i style="left:${Math.random() * 100}%;background:${c};animation-delay:${(Math.random() * 3).toFixed(2)}s;animation-duration:${(2.8 + Math.random() * 2.4).toFixed(2)}s;--sx:${((Math.random() - 0.5) * 160).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg;width:${(6 + Math.random() * 6).toFixed(0)}px;height:${(9 + Math.random() * 9).toFixed(0)}px"></i>`;
    }).join('');
    const layer = document.createElement('div');
    layer.className = 'finale-layer';
    layer.innerHTML = `
      <div class="finale-rays"></div>
      <div class="finale-confetti">${confetti}</div>
      <div class="finale-box">
        <div class="finale-crown">${icon('crown', 64)}</div>
        <small class="finale-kicker">${F.kicker}</small>
        <h1 class="finale-title">${F.title}</h1>
        <div class="finale-stamp">${F.first}</div>
        <p class="finale-sub">${fillText(F.sub, { stage: themeOf(g.threat).name })}</p>
        <div class="finale-stats">
          <div><small>${F.time}</small><b>${mm}:${ss}</b></div>
          <div><small>${F.kills}</small><b>${fmt(g.kills)}</b></div>
          <div><small>${F.heat}</small><b>${heat ? `${heat}pt` : F.heatNone}</b></div>
        </div>
        ${heat < MAX_HEAT ? `<p class="finale-next">${F.next}</p>` : ''}
        <button class="btn-main gold finale-ok">${icon('trophy', 18)}${F.ok}</button>
      </div>`;
    layer.querySelector('.finale-ok')!.addEventListener('click', () => {
      audio.play('click');
      layer.classList.add('out');
      setTimeout(() => layer.remove(), 450);
    });
    document.body.appendChild(layer);
    setTimeout(() => audio.play('victory'), 700);
  }

  /** LLM観戦ツール: loaded only when switched on (normal play never downloads or shows it) */
  private llmLoaded = false;
  enableLlmTools() {
    if (this.llmLoaded) return;
    this.llmLoaded = true;
    void import('./ui/llmSpectator').then((m) => m.initLlmSpectator(this));
  }

  /** the FIRST clear of the last threat (normal mode, not a daily) — the grand finale plays only once */
  private isFinalClear(g: Game): boolean {
    return !g.cfg.endless && !g.cfg.daily && g.threat >= MAX_THREAT && this.save.maxThreatCleared < MAX_THREAT && !this.save.finalClears;
  }

  private finishRun(finale = false) {
    const g = this.game;
    if (!g) return;
    this.cancelDrag();
    this.save.pending = null;
    this.save.run = null;
    const rew = applyRunResult(this.save, g, this.runTime);
    this.persist();
    this.noteAchievements();
    this.mode = 'result';
    this.hud.show(false);
    audio.play(rew.cleared ? 'victory' : 'defeat');
    this.screen(resultHtml(g, rew, this.save, this.runTime), 'dim');
    if (finale) this.showFinale(g);
    // count-up animation
    const el = document.getElementById('reward-count');
    if (el) {
      const t0 = performance.now();
      const tick = () => {
        const k = Math.min(1, (performance.now() - t0) / 900);
        el.textContent = fmt(Math.round(rew.total * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(tick);
        else audio.play('coin');
      };
      requestAnimationFrame(tick);
    }
  }

  private endToHub() {
    this.game = null;
    this.world.reset();
    audio.setIntensity(0);
    this.showHub();
  }

  // ───────────────────────────── input ─────────────────────────────
  /** tap to throw: the die is thrown at the touched spot on the board the moment the finger lands */
  private setupInput(el: HTMLElement) {
    el.addEventListener('pointerdown', (e) => {
      audio.init();
      if (this.mode !== 'run' || !this.game) return;
      const r = el.getBoundingClientRect();
      const p = this.world.screenToGround(e.clientX - r.left, e.clientY - r.top);
      if (!p) return; // tapped the sky
      const [x, z] = this.game.clampTarget(p[0], p[1]);
      this.tryThrow(x, z);
    });
  }

  private cancelDrag() {
    this.world.hideAim();
  }

  private tryThrow(x: number, z: number) {
    const g = this.game!;
    if (this.gameStopped && this.save.debug) return;
    if (g.throwVolley(x, z)) {
      audio.play('throw');
      this.throwsThisRun++;
      if (!this.save.seenTutorial && this.throwsThisRun >= 3) {
        this.save.seenTutorial = true;
        this.hud.setTutorial(false);
        this.persist();
      }
    } else {
      audio.play('error');
      this.hud.noStock();
    }
  }

  // ───────────────────────────── loop ─────────────────────────────
  private frame(t: number) {
    const dt = Math.min(0.05, (t - this.last) / 1000);
    this.last = t;
    const g = this.game;
    // a level-up earned by the final blow waits until the celebration is over
    if (g && this.mode === 'run' && g.phase === 'choice' && !this.celebrating()) this.enterChoice();
    if (g && this.mode === 'run' && g.phase === 'playing' && !(this.gameStopped && this.save.debug)) {
      this.acc += dt * this.timeScale;
      this.runTime += dt * this.timeScale;
      let steps = 0;
      while (this.acc >= STEP && steps < 5 * this.timeScale) {
        g.step(STEP);
        this.acc -= STEP;
        steps++;
        if (g.phase !== 'playing') break;
      }
      this.processEvents();
      const phase = g.phase as Phase;
      if (phase === 'choice' && !this.celebrating()) this.enterChoice();
      else if (phase === 'over' || phase === 'victory') {
        // let the final moment breathe before the result screen
        this.mode = 'result';
        // after the demon lord falls, let the celebration play before the result screen
        const lordRecent = performance.now() - this.lordDownAt < 4000;
        // 最終難易度クリア: a longer, golden celebration, then the grand finale over the result screen
        const finale = phase === 'victory' && this.isFinalClear(g);
        if (finale) {
          this.world.celebrate(14, true);
          this.hud.flash();
          audio.play('victory');
        }
        setTimeout(() => this.finishRun(finale), phase === 'victory' ? (finale ? 4200 : lordRecent ? 3800 : 1200) : 900);
      }
      // music intensity follows pressure
      const pressure = Math.min(1, g.enemies.length / 25 + (1 - g.wallHp / g.stats.wallMaxHp) * 0.6);
      audio.setIntensity(0.25 + pressure * 0.75);
    }
    const stopped = this.gameStopped && this.save.debug && this.mode === 'run';
    this.world.render(stopped ? 0 : this.mode === 'run' || this.mode === 'result' ? dt : this.mode === 'hub' ? dt : 0, g);
    if (g && (this.mode === 'run' || this.mode === 'choice')) this.hud.update(g, dt);
    if (g && this.infoPanel && (this.mode === 'run' || this.mode === 'choice')) this.infoPanel.update(g, dt);
    requestAnimationFrame((tt) => this.frame(tt));
  }

  private processEvents() {
    const g = this.game;
    if (!g) return;
    for (const e of g.drainEvents()) {
      this.world.handle(e, g);
      this.sound(e, g);
    }
  }

  private sound(e: GameEvent, g: Game) {
    switch (e.t) {
      case 'land':
        audio.play('land', e.mini ? 0.5 : 1);
        break;
      case 'hit':
        audio.play('hit');
        break;
      case 'kill':
        audio.play(e.boss ? 'explosion' : 'kill', 1.5);
        break;
      case 'lightning':
        audio.play('lightning');
        break;
      case 'explosion':
        audio.play('explosion', e.big ? 1.3 : 0.8);
        break;
      case 'meteorhit':
        audio.play('explosion', 0.9);
        break;
      case 'chainboom':
        audio.play('explosion', 0.5);
        break;
      case 'bell':
        audio.play('levelup', 0.6);
        break;
      case 'shock':
        audio.play('explosion', 0.6);
        break;
      case 'combo':
        audio.play('combo', e.kind);
        break;
      case 'levelup':
        audio.play('levelup');
        break;
      case 'wallhit':
        audio.play('wallhit');
        break;
      case 'gold':
        audio.play('coin');
        break;
      case 'wave': {
        this.hud.onWave(g);
        if (e.boss) {
          audio.play('boss');
          this.hud.bannerShow(`BOSS ${ENEMIES[e.boss].name}`, stripMarks(ENEMIES[e.boss].desc), true);
          this.world.addShake(0.6);
        } else {
          audio.play('wave');
          this.hud.bannerShow(fillText(X.banner.wave, { n: e.wave }), e.wave === 1 ? fillText(X.banner.waveFirst, { stage: themeOf(g.threat).name }) : waveHint(e.wave, g.threat));
        }
        this.save.pending = { gold: g.gold, wave: g.wave - 1, kills: g.kills };
        this.save.run = { threat: g.threat, endless: !!g.cfg.endless, dice: this.runDice, heat: g.cfg.heat, daily: g.cfg.daily, runTime: this.runTime, cp: g.checkpoint() };
        this.persist();
        this.noteAchievements(g.runProgress());
        break;
      }
      case 'waveclear':
        audio.play('coin');
        break;
      case 'bosskill':
        if (e.kind === 'boss_lord') {
          // the last boss: fireworks, flash and fanfare
          this.hud.bannerShow(X.banner.lordDown, g.cfg.endless ? fillText(X.banner.lordDownEndless, { n: g.wave }) : X.banner.lordDownSub, false, true);
          this.hud.flash();
          this.world.celebrate(4);
          audio.play('victory');
          this.lordDownAt = performance.now();
        } else this.hud.bannerShow(X.banner.bossDown, X.banner.bossDownSub, false);
        break;
      case 'elite':
        this.hud.bannerShow(X.banner.elite, X.banner.eliteSub, false);
        break;
      case 'lastStand':
        this.hud.bannerShow(X.banner.revive, X.banner.reviveSub, false, true);
        this.hud.flash();
        this.world.addShake(0.5);
        audio.play('chest');
        break;
      case 'guard':
        this.hud.bannerShow(X.banner.guard, fillText(X.banner.guardSub, { time: e.time, left: e.left }), false);
        audio.play('chest', 0.6);
        break;
      case 'overtime':
        this.hud.bannerShow(X.banner.rush, X.banner.rushSub, true);
        break;
      case 'enrage':
        this.hud.bannerShow(X.banner.enrage, X.banner.enrageSub, true);
        break;
      default:
        break;
    }
  }
}

/** 開発者モードのボタン名 + ON/OFF */
function dbgOnOff(label: string, on: boolean): string {
  return `${label} ${on ? X.debugBar.on : X.debugBar.off}`;
}

function waveHint(w: number, threat: number): string {
  const t = themeIndex(threat);
  const intro = Object.values(ENEMIES).find((e) => e.fromWave === w && (!e.themes || e.themes.includes(t)) && e.weight > 0);
  if (intro) return fillText(X.banner.newEnemy, { name: intro.name });
  if (w % 10 === 9) return X.banner.bossNext;
  return '';
}

document.title = X.misc.pageTitle;
applyTagStyle();
const app = new App();
if (new URLSearchParams(location.search).has('debug')) Object.assign(window as unknown as Record<string, unknown>, { __app: app, __audio: audio });

// LLM観戦ツール（Gemini / LM Studio）: only after the code 'dbLM' was entered on this save
if (app.save.llmTools) app.enableLlmTools();




/** "1,500" / "1.5k" / "2M" / "3B" / "1e9" → a whole, non-negative number (null if unreadable) */
function parseAmount(text: string): number | null {
  const t = text.trim().replace(/[,_\s]/g, '').toLowerCase();
  const m = t.match(/^(\d+(?:\.\d+)?(?:e\d+)?)([kmbt]?)$/);
  if (!m) return null;
  const mul = { '': 1, k: 1e3, m: 1e6, b: 1e9, t: 1e12 }[m[2] as '' | 'k' | 'm' | 'b' | 't'];
  const v = Math.floor(Number(m[1]) * mul);
  return Number.isFinite(v) && v >= 0 && v <= 1e15 ? v : null;
}
