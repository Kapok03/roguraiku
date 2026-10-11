import { CARDS, CARD_MAP, evoNeeds } from '../core/cards';
import { TEXT2 as X } from '../config/text_part2';
import { ENEMIES, FINAL_WAVE } from '../core/enemies';
import type { Game } from '../core/game';
import { fmt } from '../render/world';
import { icon } from './icons';

export class Hud {
  el: HTMLElement;
  private q = <T extends HTMLElement>(sel: string) => this.el.querySelector(sel) as T;
  private waveNum!: HTMLElement;
  private waveBar!: HTMLElement;
  private hpFill!: HTMLElement;
  private hpLag!: HTMLElement;
  private hpText!: HTMLElement;
  private hpBar!: HTMLElement;
  private lvl!: HTMLElement;
  private xpFill!: HTMLElement;
  private coins!: HTMLElement;
  private boss!: HTMLElement;
  private bossName!: HTMLElement;
  private bossFill!: HTMLElement;
  private skills!: HTMLElement;
  private stockDice!: HTMLElement;
  private stock!: HTMLElement;
  private banner!: HTMLElement;
  private vignette!: HTMLElement;
  private tutorial!: HTMLElement;
  private skillKey = '';
  private stockKey = '';
  private lastHp = 0;
  private hurtT = 0;
  private waveTotal = 1;

  constructor(el: HTMLElement, onPause: () => void, onSpeed: () => number) {
    this.el = el;
    el.innerHTML = `
      <div class="vignette"></div>
      <div class="hud-top">
        <div class="chip wave-box">
          <div class="wave-label">WAVE<b>1</b><span>/${FINAL_WAVE}</span></div>
          <div class="mini-bar"><i></i></div>
        </div>
        <div class="chip wall-box">
          <div class="wall-row">${icon('heart', 16)}<div class="hpbar"><i class="lag"></i><i class="fill"></i><span>100</span></div></div>
          <div class="xp-row"><div class="lvl">Lv 1</div><div class="xpbar"><i></i></div></div>
        </div>
        <div class="hud-right">
          <button class="btn-icon" data-act="pause" aria-label="${X.hud.pause}">${icon('pause', 20)}</button>
          <button class="btn-icon speed" data-act="speed" aria-label="${X.hud.speed}">×1</button>
          <div class="coins">${icon('coin', 14)}<span>0</span></div>
        </div>
      </div>
      <div class="boss-bar"><div class="boss-name"></div><div class="bar"><i></i><b class="boss-shield"></b></div></div>
      <div class="banner"><h2></h2><p></p></div>
      <div class="tutorial"><div class="hand">${icon('fist', 44)}</div><p>${X.hud.tutorial}</p></div>
      <div class="hud-bottom">
        <div class="skills"></div>
        <div class="stock"><div class="stock-dice"></div><div class="stock-label">${X.hud.stock}</div></div>
      </div>`;
    this.waveNum = this.q('.wave-label b');
    this.waveBar = this.q('.wave-box .mini-bar i');
    this.hpFill = this.q('.hpbar .fill');
    this.hpLag = this.q('.hpbar .lag');
    this.hpText = this.q('.hpbar span');
    this.hpBar = this.q('.hpbar');
    this.lvl = this.q('.lvl');
    this.xpFill = this.q('.xpbar i');
    this.coins = this.q('.coins span');
    this.boss = this.q('.boss-bar');
    this.bossName = this.q('.boss-name');
    this.bossFill = this.q('.boss-bar .bar i');
    this.skills = this.q('.skills');
    this.stockDice = this.q('.stock-dice');
    this.stock = this.q('.stock');
    this.banner = this.q('.banner');
    this.vignette = this.q('.vignette');
    this.tutorial = this.q('.tutorial');
    this.q('[data-act=pause]').addEventListener('click', onPause);
    const sp = this.q('[data-act=speed]');
    sp.addEventListener('click', () => {
      sp.textContent = `×${onSpeed()}`;
    });
  }

  show(on: boolean) {
    this.el.classList.toggle('on', on);
  }

  /** "/30" in normal runs, "/∞" in endless mode */
  setWaveMax(max: number | null) {
    this.q('.wave-label span').textContent = `/${max ?? '∞'}`;
  }

  /** full-screen white flash (final boss down) */
  flash() {
    const f = document.createElement('div');
    f.className = 'screen-flash';
    this.el.appendChild(f);
    setTimeout(() => f.remove(), 1200);
  }

  setSpeedLabel(v: number) {
    this.q('[data-act=speed]').textContent = `×${v}`;
  }

  reset() {
    // force a redraw: an empty build has the same key as the reset value
    this.skillKey = '#';
    this.skills.innerHTML = '';
    this.stockKey = '';
    this.lastHp = 0;
    this.boss.classList.remove('on');
  }

  setTutorial(on: boolean) {
    this.tutorial.classList.toggle('on', on);
  }

  bannerShow(title: string, sub: string, boss = false, grand = false) {
    this.banner.querySelector('h2')!.textContent = title;
    this.banner.querySelector('p')!.textContent = sub;
    this.banner.classList.toggle('boss', boss);
    this.banner.classList.toggle('grand', grand);
    this.banner.classList.remove('show');
    void this.banner.offsetWidth;
    this.banner.classList.add('show');
  }

  noStock() {
    this.stock.classList.remove('shake');
    void this.stock.offsetWidth;
    this.stock.classList.add('shake');
  }

  onWave(g: Game) {
    this.waveTotal = Math.max(1, g.spawnQueue.length + g.enemies.length);
  }

  update(g: Game, dt: number) {
    this.waveNum.textContent = String(g.wave);
    const remaining = g.spawnQueue.length + g.enemies.length;
    this.waveBar.style.width = `${Math.max(0, 100 - (remaining / this.waveTotal) * 100)}%`;

    const max = g.stats.wallMaxHp;
    const hp = Math.max(0, g.wallHp);
    const r = hp / max;
    this.hpFill.style.width = `${r * 100}%`;
    this.hpLag.style.width = `${r * 100}%`;
    this.hpText.textContent = `${fmt(hp)} / ${fmt(max)}`;
    this.hpBar.classList.toggle('low', r < 0.3);
    this.hpBar.classList.toggle('guard', g.guardT > 0);
    if (hp < this.lastHp - 0.5) this.hurtT = 0.25;
    this.lastHp = hp;
    this.hurtT -= dt;
    this.vignette.classList.toggle('hurt', this.hurtT > 0 || r < 0.25);

    this.lvl.textContent = `Lv ${g.level}`;
    this.xpFill.style.width = `${(g.xp / g.xpToNext()) * 100}%`;
    this.coins.textContent = fmt(Math.floor(g.gold));

    const boss = g.enemies.find((e) => e.def.boss);
    if (boss) {
      if (!this.boss.classList.contains('on')) {
        this.boss.classList.add('on');
        this.bossName.textContent = ENEMIES[boss.kind].name + (boss.enraged ? X.hud.enraged : '');
      }
      if (boss.enraged) this.bossName.textContent = ENEMIES[boss.kind].name + X.hud.enraged;
      this.bossFill.style.width = `${(boss.hp / boss.maxHp) * 100}%`;
      (this.boss.querySelector('.boss-shield') as HTMLElement).style.width = boss.maxBarrier > 0 ? `${(boss.barrier / boss.maxBarrier) * 100}%` : '0';
    } else this.boss.classList.remove('on');

    // skills
    const owned = CARDS.filter((c) => (c.kind === 'skill' || c.kind === 'evo') && (g.owned[c.id] ?? 0) > 0);
    const key = owned.map((c) => `${c.id}${g.owned[c.id]}`).join();
    if (key !== this.skillKey) {
      this.skillKey = key;
      this.skills.innerHTML = skillPips(g);
    }

    // stock
    const n = g.stats.maxStock;
    const sk = `${n}|${g.stock}`;
    if (sk !== this.stockKey) {
      this.stockKey = sk;
      let h = '';
      for (let i = 0; i < n; i++) h += `<div class="sdie ${i < g.stock ? 'full' : ''}"><i></i></div>`;
      this.stockDice.innerHTML = h;
    }
    const filling = this.stockDice.children[g.stock] as HTMLElement | undefined;
    if (filling) (filling.firstChild as HTMLElement).style.height = `${g.reloadProg * 100}%`;
  }
}

export function skillPips(g: Game): string {
  const evoOf = new Map<string, string>();
  // an evolution marks every skill in its recipe (三元素の極み: fire, lightning and frost)
  for (const c of CARDS) if (c.kind === 'evo' && g.owned[c.id]) for (const [n] of evoNeeds(c)) if (CARD_MAP[n]?.kind === 'skill') evoOf.set(n, c.id);
  const shown = new Set<string>();
  return CARDS.filter((c) => c.kind === 'skill' && (g.owned[c.id] ?? 0) > 0)
    .map((c) => {
      const evo = evoOf.get(c.id);
      // skills merged into one evolution share a single pip
      if (evo) {
        if (shown.has(evo)) return '';
        shown.add(evo);
      }
      const ic = evo ? CARD_MAP[evo].icon : c.icon;
      return `<div class="skill-pip ${evo ? 'evo' : ''}" title="${evo ? CARD_MAP[evo].name : c.name}">${icon(ic, 18)}<b>${evo ? '★' : g.owned[c.id]}</b></div>`;
    })
    .join('');
}
