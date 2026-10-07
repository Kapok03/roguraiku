import { CARDS } from '../core/cards';
import { ENEMIES, hpScale, threatHp } from '../core/enemies';
import type { DamageSource, Game } from '../core/game';
import { themeOf } from '../core/themes';
import { fmt } from '../render/world';
import { SRC_LABEL } from './screens';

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
      ${sec('進行')}
      ${row('ウェーブ', `${g.wave}　${themeOf(g.threat).name}`)}
      ${row('危険度', `${g.threat}（敵HP×${threatHp(g.threat).toFixed(1)}・W倍率×${hpScale(g.wave).toFixed(1)}）`)}
      ${row('時間', `${Math.floor(g.time / 60)}:${String(Math.floor(g.time % 60)).padStart(2, '0')}`)}
      ${row('Lv / 撃破', `${g.level} / ${g.kills}`)}
      ${row('ゴールド', fmt(Math.floor(g.gold)))}
      ${sec('攻撃')}
      ${row('攻撃力', fmt(s.atk))}
      ${row('出目の期待値', `${avgFace.toFixed(1)}（1投 約${fmt(s.atk * avgFace)}）`)}
      ${row('装填 / ストック', `${s.reloadTime.toFixed(2)}s / ${g.stock}/${s.maxStock}`)}
      ${row('投擲数 / 貫通', `${s.dicePerThrow} / ${s.pierce >= 999 ? '∞' : s.pierce}`)}
      ${row('大きさ', `×${s.size.toFixed(2)}`)}
      ${row('出目6 / 出目1', `×${s.sixMul.toFixed(2)} / ×${s.oneMul}`)}
      ${row('ボス・精鋭', `+${pct(s.bossDmg)}`)}
      ${row('遠 / 近 / スキル', `+${pct(s.farDmg)} / +${pct(s.nearDmg)} / +${pct(s.skillDmg)}`)}
      ${row('シールド特効', `+${pct(s.shieldDmg)}`)}
      ${sec('防御')}
      ${row('ライフ', `${fmt(Math.max(0, g.wallHp))} / ${fmt(s.wallMaxHp)}`)}
      ${row('回復', `毎秒 ${(s.regen * 100).toFixed(2)}%${s.vampire > 0 ? `・吸血 ${(s.vampire * 100).toFixed(1)}%（上限${(s.vampCap * 100).toFixed(0)}%/s）` : ''}`)}
      ${row('被ダメ軽減', `${Math.round(s.armor * 100)}%`)}
      ${row('ぬかるみ', `-${Math.round(s.moatSlow * 100)}%`)}
      ${row('復活', `${Math.max(0, s.revives - g.revivesUsed)}/${s.revives}`)}
      ${row('無敵', `${Math.max(0, s.guards - g.guardsUsed)}/${s.guards}${g.guardT > 0 ? ` (${g.guardT.toFixed(1)}s)` : ''}`)}
      ${sec('盤上の敵')}
      ${row('数 / 合計HP', `${alive.length} / ${fmt(hpSum)}`)}
      ${row('最大HP', fmt(alive.reduce((a, e) => Math.max(a, e.maxHp), 0)))}
      ${boss ? row(ENEMIES[boss.kind].name, `${fmt(boss.hp)} / ${fmt(boss.maxHp)}${boss.maxBarrier > 0 ? `（盾 ${fmt(boss.barrier)}）` : ''}`) : ''}
      ${sec(`与ダメージ（直近10秒 ${fmt(totalDps)}/s）`)}
      ${rows || '<div class="di-none">まだダメージなし</div>'}
      ${sec('ビルド')}
      <p>${skills || 'スキルなし'}</p>
      <p>${stats || '強化なし'}</p>`;
  }
}

