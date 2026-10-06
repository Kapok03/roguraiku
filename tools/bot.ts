/**
 * A human-like bot that plays the real game simulation.
 * Used to verify balance, pacing and whether card choices matter.
 */
import { Game, THROW_ORIGIN, type Enemy } from '../src/core/game';
import { CARD_MAP } from '../src/core/cards';
import { Rng } from '../src/core/rng';

export interface BotProfile {
  /** aim error standard deviation in meters */
  aimSigma: number;
  /** minimum seconds between swipes */
  swipeInterval: number;
  /** probability per decision tick that the player is attentive (models distraction) */
  attention: number;
  cardPolicy: 'smart' | 'random' | 'forced';
  /** for 'forced' policy: pick this card whenever offered */
  forced?: string[];
  /** cards the bot never picks (if any alternative) */
  avoid?: string[];
}

export const PROFILES: Record<string, BotProfile> = {
  casual: { aimSigma: 1.6, swipeInterval: 0.75, attention: 0.85, cardPolicy: 'smart' },
  normal: { aimSigma: 1.0, swipeInterval: 0.55, attention: 0.95, cardPolicy: 'smart' },
  expert: { aimSigma: 0.5, swipeInterval: 0.4, attention: 1, cardPolicy: 'smart' },
  random: { aimSigma: 1.0, swipeInterval: 0.55, attention: 0.95, cardPolicy: 'random' },
};

export class Bot {
  rng: Rng;
  nextThrow = 0;
  constructor(public g: Game, public p: BotProfile, seed = 1) {
    this.rng = new Rng(seed * 7919 + 13);
  }

  private target(): [number, number] | null {
    const g = this.g;
    let best: Enemy | null = null;
    let bestScore = -Infinity;
    for (const e of g.enemies) {
      if (!e.alive || e.z < -50) continue;
      let score = e.z * 0.3;
      for (const o of g.enemies) {
        if (o !== e && o.alive && Math.abs(o.x - e.x) < 2 && o.z - e.z < 1 && o.z - e.z > -5) score += 1.1;
      }
      if (e.kind === 'shaman' || e.def.rangedStopZ !== undefined) score += 3;
      if (e.def.boss) score += e.def.ai?.shootEvery ? 12 : 4;
      if (e.elite) score += 3;
      if (e.def.kamikaze) score += 2 + Math.max(0, e.z + 15) * 0.3;
      if (e.hp < e.maxHp * 0.3) score -= 1;
      if (score > bestScore) {
        bestScore = score;
        best = e;
      }
    }
    if (!best) return null;
    const dist = Math.hypot(best.x - THROW_ORIGIN.x, best.z - THROW_ORIGIN.z);
    const flight = 0.38 + dist * 0.011;
    const sp = best.state === 'walk' ? best.speed * (1 - best.slow) : 0;
    // single tough targets: go for the direct hit; crowds: land slightly in front so the roll ploughs through
    const single = best.def.heavy || best.def.boss || best.elite || best.kind === 'shaman' || best.def.rangedStopZ !== undefined || best.flying;
    const tz = best.z + sp * flight + (single ? 0 : 0.9);
    return [best.x + this.rng.gauss() * this.p.aimSigma, tz + this.rng.gauss() * this.p.aimSigma * 1.3];
  }

  tick() {
    const g = this.g;
    if (g.phase === 'choice' && g.offer) {
      g.choose(this.pickCard(g.offer.cards));
      return;
    }
    if (g.phase !== 'playing') return;
    if (g.time >= this.nextThrow && g.canThrow() && g.enemies.length) {
      if (this.rng.chance(this.p.attention)) {
        const t = this.target();
        if (t) {
          g.throwVolley(t[0], t[1]);
          this.nextThrow = g.time + this.p.swipeInterval * this.rng.range(0.85, 1.25);
        }
      } else this.nextThrow = g.time + 0.5;
    }
  }

  pickCard(cards: string[]): string {
    if (this.p.cardPolicy === 'random') return this.rng.pick(cards);
    if (this.p.forced) {
      for (const f of this.p.forced) if (cards.includes(f)) return f;
    }
    let best = cards[0];
    let bestScore = -Infinity;
    for (const id of cards) {
      let s = this.score(id) + this.rng.range(0, 3);
      if (this.p.avoid?.includes(id)) s -= 100;
      if (s > bestScore) {
        bestScore = s;
        best = id;
      }
    }
    return best;
  }

  score(id: string): number {
    const g = this.g;
    const o = g.owned;
    const lv = o[id] ?? 0;
    const hpRatio = g.wallHp / g.stats.wallMaxHp;
    const c = CARD_MAP[id];
    if (c.kind === 'evo') return 30;
    if (c.kind === 'skill') {
      const base: Record<string, number> = {
        lightning: 10, frost: 7, thorns: 6, explosion: 10, fire: 9, split: 9, combo: g.stats.dicePerThrow > 1 ? 10 : 0,
        poison: 8, bounce: 9, turret: 10, gravity: 9, curse: 9, typhoon: 9, chain: 8, soldier: 9, meteor: 9,
      };
      return (base[id] ?? 8) + lv * 1.5;
    }
    switch (id) {
      case 'power': return 10;
      case 'reload': return 9;
      case 'multi': return 15;
      case 'stock': return 4;
      case 'size': return 6;
      case 'pierce': return 6;
      case 'wall': return hpRatio < 0.5 ? 10 : 5;
      case 'regen': return 5;
      case 'armor': return 5;
      case 'xp': return g.wave < 8 ? 7 : 2;
      case 'greed': return 3;
      case 'loaded': return 7 + (o.combo ? 5 : 0);
      case 'six': return 6;
      case 'snake': return 4;
      case 'moat': return 5;
      case 'luck': return 3;
      case 'slayer': return g.wave % 10 >= 6 ? 7 : 3;
      case 'vampire': return 7;
      case 'glass': return hpRatio > 0.7 ? 7 : 1;
      case 'u_heal': return hpRatio < 0.4 ? 14 : 0;
      case 'u_gold': return 1;
      case 'farshot': return 5;
      case 'closeguard': return 5;
      case 'amplify': return 4 + Object.keys(g.stats.skills).length;
      case 'crit': return 7;
      case 'adversity': return hpRatio < 0.5 ? 6 : 3;
      case 'antiair': return 4;
      case 'armorpierce': return 4;
      case 'hyena': return 3;
    }
    return 5;
  }
}

export interface RunResult {
  wave: number;
  cleared: boolean;
  time: number;
  gold: number;
  kills: number;
  level: number;
  owned: Record<string, number>;
  dmg: Record<string, number>;
  combos: { pair: number; triple: number };
}

export function playRun(g: Game, p: BotProfile, seed: number, maxTime = 60 * 40): RunResult {
  const bot = new Bot(g, p, seed);
  const dt = 1 / 30;
  while ((g.phase === 'playing' || g.phase === 'choice') && g.time < maxTime) {
    bot.tick();
    g.step(dt);
    g.events.length = 0;
  }
  return {
    wave: g.wave,
    cleared: g.phase === 'victory',
    time: g.time,
    gold: g.gold,
    kills: g.kills,
    level: g.level,
    owned: { ...g.owned },
    dmg: { ...(g.dmgBySource as Record<string, number>) },
    combos: { ...g.combos },
  };
}
