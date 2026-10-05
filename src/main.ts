import './style.css';
import { audio } from './audio';
import { CARD_MAP } from './core/cards';
import { ENEMIES } from './core/enemies';
import { Game, MAX_THROW_Z, MIN_THROW_Z, type GameEvent, type Phase } from './core/game';
import { DICE_MAP, DICE_TYPES, type SaveData } from './core/meta';
import { applyRunResult, buyResearch, buyUpgrade, makeRunConfig } from './core/progress';
import { World, fmt } from './render/world';
import { loadSave, resetSave, writeSave } from './save';
import { Hud } from './ui/hud';
import { hubHtml, levelUpHtml, pauseHtml, resultHtml, settingsHtml, type HubTab } from './ui/screens';

const STEP = 1 / 60;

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
  private banishMode = false;
  private settingsReturn: Mode = 'hub';
  private throwsThisRun = 0;

  // input state
  private drag: { id: number; sx: number; sy: number; t: number; moved: boolean } | null = null;
  private aim: [number, number] | null = null;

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
    this.showHub();
    this.creditPending();
    document.getElementById('loading')?.remove();
    requestAnimationFrame((t) => this.frame(t));
  }

  // ───────────────────────────── settings ─────────────────────────────
  applySettings() {
    const s = this.save.settings;
    audio.setVolumes(s.sfx, s.bgm);
    this.world.shakeEnabled = s.shake;
    this.world.numbersEnabled = s.numbers;
    if (this.world.quality !== s.quality) this.world.setQuality(s.quality);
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

  showHub() {
    this.mode = 'hub';
    this.world.menuMode = true;
    this.hud.show(false);
    this.screen(hubHtml(this.save, this.tab));
  }

  private refreshHub() {
    const body = this.screens.querySelector('.tabs-body');
    const top = body?.scrollTop ?? 0;
    this.screen(hubHtml(this.save, this.tab), '', false);
    const nb = this.screens.querySelector('.tabs-body');
    if (nb) nb.scrollTop = top;
  }

  private onClick(e: Event) {
    const el = (e.target as HTMLElement).closest('[data-act],[data-tab],[data-buy],[data-research],[data-toggle]') as HTMLElement | null;
    if (!el || (el as HTMLButtonElement).disabled) return;
    audio.init();
    const d = el.dataset;
    if (d.tab) {
      this.tab = d.tab as HubTab;
      audio.play('click');
      this.screen(hubHtml(this.save, this.tab), '', false);
      return;
    }
    if (d.buy) {
      if (buyUpgrade(this.save, d.buy)) {
        audio.play('buy');
        this.persist();
        this.refreshHub();
      } else audio.play('error');
      return;
    }
    if (d.research) {
      if (buyResearch(this.save, d.research)) {
        audio.play('chest');
        const it = CARD_MAP[d.research]?.name ?? DICE_MAP[d.research]?.name;
        this.toast(`「${it}」を研究した！`);
        this.persist();
        this.refreshHub();
      } else audio.play('error');
      return;
    }
    if (d.toggle) {
      const s = this.save.settings;
      if (d.toggle === 'shake') s.shake = !s.shake;
      if (d.toggle === 'numbers') s.numbers = !s.numbers;
      if (d.toggle === 'quality') s.quality = s.quality === 'high' ? 'low' : 'high';
      this.applySettings();
      this.persist();
      const on = d.toggle === 'shake' ? s.shake : d.toggle === 'numbers' ? s.numbers : s.quality === 'high';
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', String(on));
      audio.play('click');
      return;
    }
    switch (d.act) {
      case 'start':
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
        if (confirm('本当にセーブデータを削除しますか？（元に戻せません）')) {
          this.save = resetSave();
          this.applySettings();
          this.showHub();
        }
        break;
      case 'resume':
        this.resume();
        break;
      case 'retreat':
        if (this.game && confirm('ゲームを終えますか？ここまでのコインは持ち帰れます。')) this.finishRun();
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
        const list = DICE_TYPES.filter((x) => !x.unlock || this.save.research[x.id]);
        const i = list.findIndex((x) => x.id === this.save.selectedDice);
        const ni = Math.max(0, Math.min(list.length - 1, (i < 0 ? 0 : i) + (d.act === 'dice-next' ? 1 : -1)));
        this.save.selectedDice = list[ni].id;
        audio.play('click');
        this.persist();
        this.refreshHub();
        break;
      }
      case 'threat-prev':
      case 'threat-next': {
        const max = this.save.maxThreatCleared + 1;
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
    const key = el.dataset.range as 'sfx' | 'bgm' | undefined;
    if (!key) return;
    this.save.settings[key] = Number(el.value);
    this.applySettings();
    this.persist();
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
    if (gold > 0) setTimeout(() => this.toast(`前回のゲームの戦利品 +${fmt(gold)} コイン`), 600);
    this.refreshHub();
  }

  // ───────────────────────────── run flow ─────────────────────────────
  startRun() {
    audio.init();
    audio.startBgm();
    this.game = new Game(makeRunConfig(this.save));
    const dice = DICE_MAP[this.save.selectedDice] ?? DICE_TYPES[0];
    this.world.setDiceLook({ color: dice.color, pip: dice.pip, values: this.game.stats.faces });
    this.world.reset();
    this.world.menuMode = false;
    this.world.resize();
    this.hud.reset();
    this.hud.setSpeedLabel(this.timeScale);
    this.hud.show(true);
    this.hud.setTutorial(!this.save.seenTutorial);
    this.screens.innerHTML = '';
    this.runTime = 0;
    this.acc = 0;
    this.throwsThisRun = 0;
    this.mode = 'run';
    this.processEvents();
    if (this.game.phase === 'choice') this.showChoice();
  }

  pause() {
    if (this.mode !== 'run' || !this.game) return;
    this.mode = 'paused';
    this.cancelDrag();
    this.screen(pauseHtml(this.game), 'dim');
  }

  resume() {
    if (!this.game) return;
    this.screens.innerHTML = '';
    this.mode = 'run';
    this.last = performance.now();
    if (this.game.phase === 'choice') this.showChoice();
  }

  /** anim: 'full' = fade in, 'cards' = only the cards deal in, 'none' = still (no flicker) */
  private showChoice(anim: 'full' | 'cards' | 'none' = 'full') {
    if (!this.game) return;
    if (anim !== 'none') this.choiceShownAt = performance.now();
    this.mode = 'choice';
    this.cancelDrag();
    this.cancelHold();
    this.screen(levelUpHtml(this.game, this.banishMode), `dim ${anim === 'cards' ? 'still-bg' : ''}`, anim !== 'none');
  }

  // ── hold-to-pick: a card is chosen only after pressing it for HOLD_MS, so a throw-tap can't pick by accident
  private hold: { el: HTMLElement; id: string; timer: number; pointer: number } | null = null;
  private choiceShownAt = 0;

  private setupHold() {
    const HOLD_MS = 450;
    this.screens.addEventListener('pointerdown', (e) => {
      const el = (e.target as HTMLElement).closest('[data-card]') as HTMLElement | null;
      if (!el || this.mode !== 'choice' || this.hold) return;
      if (performance.now() - this.choiceShownAt < 250) return;
      audio.init();
      el.classList.add('holding');
      const id = el.dataset.card!;
      const timer = window.setTimeout(() => {
        this.hold = null;
        el.classList.remove('holding');
        this.pickCard(id);
      }, HOLD_MS);
      this.hold = { el, id, timer, pointer: e.pointerId };
    });
    const end = (e: PointerEvent) => {
      if (!this.hold || e.pointerId !== this.hold.pointer) return;
      this.cancelHold();
    };
    this.screens.addEventListener('pointerup', end);
    this.screens.addEventListener('pointercancel', end);
    this.screens.addEventListener('pointerleave', end);
    this.screens.addEventListener('contextmenu', (e) => {
      if ((e.target as HTMLElement).closest('[data-card]')) e.preventDefault();
    });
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
    if (g.phase === 'choice') this.showChoice('cards');
    else {
      this.screens.innerHTML = '';
      this.mode = 'run';
      this.last = performance.now();
    }
  }

  private finishRun() {
    const g = this.game;
    if (!g) return;
    this.cancelDrag();
    this.save.pending = null;
    const rew = applyRunResult(this.save, g, this.runTime);
    this.persist();
    this.mode = 'result';
    this.hud.show(false);
    audio.play(rew.cleared ? 'victory' : 'defeat');
    this.screen(resultHtml(g, rew, this.save, this.runTime), 'dim');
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
  private setupInput(el: HTMLElement) {
    el.addEventListener('pointerdown', (e) => {
      audio.init();
      if (this.mode !== 'run' || !this.game || this.drag) return;
      el.setPointerCapture(e.pointerId);
      this.drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false };
      this.aim = null;
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.drag || e.pointerId !== this.drag.id || !this.game) return;
      const dx = e.clientX - this.drag.sx;
      const dy = e.clientY - this.drag.sy;
      if (Math.hypot(dx, dy) > 12) this.drag.moved = true;
      if (!this.drag.moved) return;
      this.aim = this.dragTarget(dx, dy);
      if (this.aim) {
        const s = this.game.stats;
        this.world.showAim(this.aim[0], this.aim[1], s.dicePerThrow, s.size, this.game.stock >= 1);
      } else this.world.hideAim();
    });
    const up = (e: PointerEvent) => {
      if (!this.drag || e.pointerId !== this.drag.id) return;
      const d = this.drag;
      this.drag = null;
      this.world.hideAim();
      if (this.mode !== 'run' || !this.game) return;
      let target: [number, number] | null = null;
      if (!d.moved && performance.now() - d.t < 400) {
        const r = el.getBoundingClientRect();
        target = this.world.screenToGround(e.clientX - r.left, e.clientY - r.top);
        if (target && target[1] > MAX_THROW_Z + 1.2) target = null; // tapped on the wall / behind
      } else target = this.aim;
      this.aim = null;
      if (!target) return;
      this.tryThrow(target[0], target[1]);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', () => this.cancelDrag());
  }

  private cancelDrag() {
    this.drag = null;
    this.aim = null;
    this.world.hideAim();
  }

  /** swipe vector → ground target. Swiping up ~40% of the screen reaches the far end. */
  private dragTarget(dx: number, dy: number): [number, number] | null {
    if (dy > 30) return null; // pulled down = cancel
    const w = this.world;
    const [ax, ay] = w.groundToScreen(0, -2);
    const [, fy] = w.groundToScreen(0, MIN_THROW_Z);
    const gain = (ay - fy) / (w.height * 0.38);
    const sx = ax + dx * gain * 1.15;
    const sy = Math.max(fy, ay + Math.min(0, dy) * gain);
    const p = w.screenToGround(sx, sy);
    if (!p) return [0, MIN_THROW_Z];
    return this.game!.clampTarget(p[0], p[1]);
  }

  private tryThrow(x: number, z: number) {
    const g = this.game!;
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
    if (g && this.mode === 'run' && g.phase === 'playing') {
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
      if (phase === 'choice') this.showChoice();
      else if (phase === 'over' || phase === 'victory') {
        // let the final moment breathe before the result screen
        this.mode = 'result';
        setTimeout(() => this.finishRun(), phase === 'victory' ? 1200 : 900);
      }
      // music intensity follows pressure
      const pressure = Math.min(1, g.enemies.length / 25 + (1 - g.wallHp / g.stats.wallMaxHp) * 0.6);
      audio.setIntensity(0.25 + pressure * 0.75);
    }
    this.world.render(this.mode === 'run' || this.mode === 'result' ? dt : this.mode === 'hub' ? dt : 0, g);
    if (g && (this.mode === 'run' || this.mode === 'choice')) this.hud.update(g, dt);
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
          this.hud.bannerShow(`BOSS ${ENEMIES[e.boss].name}`, ENEMIES[e.boss].desc, true);
          this.world.addShake(0.6);
        } else {
          audio.play('wave');
          this.hud.bannerShow(`WAVE ${e.wave}`, e.wave === 1 ? '魔物の群れが来るぞ！' : waveHint(e.wave));
        }
        this.save.pending = { gold: g.gold, wave: g.wave - 1, kills: g.kills };
        this.persist();
        break;
      }
      case 'waveclear':
        audio.play('coin');
        break;
      case 'bosskill':
        this.hud.bannerShow('BOSS 撃破！', '宝箱を獲得', false);
        break;
      case 'elite':
        this.hud.bannerShow('精鋭出現！', '倒すと宝箱を落とす', false);
        break;
      case 'overtime':
        this.hud.bannerShow('増援接近！', '時間切れ — 次のウェーブが押し寄せる', true);
        break;
      case 'enrage':
        this.hud.bannerShow('激昂！', '魔王の動きが速くなった', true);
        break;
      default:
        break;
    }
  }
}

function waveHint(w: number): string {
  const intro = Object.values(ENEMIES).find((e) => e.fromWave === w);
  if (intro) return `新たな敵：${intro.name}`;
  if (w % 10 === 9) return '次はボスだ。備えよ！';
  return '';
}

const app = new App();
if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __app: App }).__app = app;
