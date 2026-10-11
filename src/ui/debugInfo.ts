import { CARDS } from '../core/cards';
import { ENEMIES, hpScale, threatHp } from '../core/enemies';
import type { DamageSource, Game } from '../core/game';
import { themeOf } from '../core/themes';
import { fmt } from '../render/world';
import { SRC_LABEL } from './screens';
import { TEXT2 } from '../config/text_part2';
import { fillText } from '../config/cards';

const L = TEXT2.debugInfo;

/** debug: a column of live numbers on the right side of the screen (stats, damage by source, enemies) */
export class DebugInfo {
  el: HTMLElement;
  private acc = 0;
  /** damage-by-source samples for the "last 10 s" DPS */
  private samples: { t: number; dmg: Partial<Record<DamageSource, number>> }[] = [];
  private lastRun = -1;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'debug-info';
    parent.appendChild(this.el);
  }

  remove() {
    this.el.remove();
  }

  update(g: Game, dt: number) {
    // a new run starts the history over
    if (g.time < this.lastRun) this.samples = [];
    this.lastRun = g.time;
    this.acc += dt;
    if (this.acc < 0.2) return;
    this.acc = 0;
    this.samples.push({ t: g.time, dmg: { ...g.dmgBySource } });
    while (this.samples.length > 2 && g.time - this.samples[0].t > 10) this.samples.shift();
    this.el.innerHTML = this.render(g);
  }

  private render(g: Game): string {
    const s = g.stats;
    const row = (k: string, v: string | number) => `<div><span>${k}</span><b>${v}</b></div>`;
    const sec = (t: string) => `<h4>${t}</h4>`;
    const pct = (v: number) => `${Math.round((v - 1) * 100)}%`;
    const avgFace = s.faces ? s.faces.reduce((a, b) => a + b, 0) / 6 : (s.minFace + 6) / 2;

    // enemies on the board
    const alive = g.enemies.filter((e) => e.alive);
    const hpSum = alive.reduce((a, e) => a + e.hp, 0);
    const boss = alive.find((e) => e.def.boss);

    // damage by source: total, share and DPS over the last 10 s
    const first = this.samples[0];
    const span = Math.max(0.5, g.time - first.t);
    const total = Object.values(g.dmgBySource).reduce((a, b) => a + (b ?? 0), 0);
    const rows = (Object.entries(g.dmgBySource) as [DamageSource, number][])
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => {
        const dps = (v - (first.dmg[k] ?? 0)) / span;
        return `<div class="di-dmg"><span>${SRC_LABEL[k] ?? k}</span><i style="width:${(v / (total || 1)) * 100}%"></i><b>${fmt(v)} <em>${fmt(dps)}/s</em></b></div>`;
      })
      .join('');
    const totalDps = (total - Object.values(first.dmg).reduce((a, b) => a + (b ?? 0), 0)) / span;

    const skills = CARDS.filter((c) => (c.kind === 'skill' || c.kind === 'evo') && (g.owned[c.id] ?? 0) > 0)
      .map((c) => `${c.name}${c.kind === 'skill' ? ` Lv${g.owned[c.id]}` : ''}`)
      .join('・');
    const stats = CARDS.filter((c) => c.kind === 'stat' && (g.owned[c.id] ?? 0) > 0)
      .map((c) => `${c.name}${c.maxLv > 1 ? ` ×${g.owned[c.id]}` : ''}`)
      .join('・');

    return `
      ${sec(L.progress)}
      ${row(L.wave, `${g.wave}　${themeOf(g.threat).name}`)}
      ${row(L.threat, fillText(L.threatV, { n: g.threat, hp: threatHp(g.threat).toFixed(1), w: hpScale(g.wave).toFixed(1) }))}
      ${row(L.time, `${Math.floor(g.time / 60)}:${String(Math.floor(g.time % 60)).padStart(2, '0')}`)}
      ${row(L.lvKills, `${g.level} / ${g.kills}`)}
      ${row(L.gold, fmt(Math.floor(g.gold)))}
      ${sec(L.attack)}
      ${row(L.atk, fmt(s.atk))}
      ${row(L.avgFace, fillText(L.avgFaceV, { n: avgFace.toFixed(1), dmg: fmt(s.atk * avgFace) }))}
      ${row(L.reload, `${s.reloadTime.toFixed(2)}s / ${g.stock}/${s.maxStock}`)}
      ${row(L.throws, `${s.dicePerThrow} / ${s.pierce >= 999 ? '∞' : s.pierce}`)}
      ${row(L.size, `×${s.size.toFixed(2)}`)}
      ${row(L.sixOne, `×${s.sixMul.toFixed(2)} / ×${s.oneMul}`)}
      ${row(L.boss, `+${pct(s.bossDmg)}`)}
      ${row(L.farNear, `+${pct(s.farDmg)} / +${pct(s.nearDmg)} / +${pct(s.skillDmg)}`)}
      ${row(L.shield, `+${pct(s.shieldDmg)}`)}
      ${sec(L.defense)}
      ${row(L.life, `${fmt(Math.max(0, g.wallHp))} / ${fmt(s.wallMaxHp)}`)}
      ${row(L.heal, fillText(L.healV, { n: (s.regen * 100).toFixed(2) }) + (s.vampire > 0 ? fillText(L.vampV, { n: (s.vampire * 100).toFixed(1), cap: (s.vampCap * 100).toFixed(0) }) : ''))}
      ${row(L.armor, `${Math.round(s.armor * 100)}%`)}
      ${row(L.moat, `-${Math.round(s.moatSlow * 100)}%`)}
      ${row(L.revive, `${Math.max(0, s.revives - g.revivesUsed)}/${s.revives}`)}
      ${row(L.guard, `${Math.max(0, s.guards - g.guardsUsed)}/${s.guards}${g.guardT > 0 ? ` (${g.guardT.toFixed(1)}s)` : ''}`)}
      ${sec(L.enemies)}
      ${row(L.count, `${alive.length} / ${fmt(hpSum)}`)}
      ${row(L.maxHp, fmt(alive.reduce((a, e) => Math.max(a, e.maxHp), 0)))}
      ${boss ? row(ENEMIES[boss.kind].name, `${fmt(boss.hp)} / ${fmt(boss.maxHp)}${boss.maxBarrier > 0 ? fillText(L.barrier, { n: fmt(boss.barrier) }) : ''}`) : ''}
      ${sec(fillText(L.damage, { n: fmt(totalDps) }))}
      ${rows || `<div class="di-none">${L.noDamage}</div>`}
      ${sec(L.build)}
      <p>${skills || L.noSkills}</p>
      <p>${stats || L.noStats}</p>`;
  }
}

