/** Procedural Web Audio sound effects + a light generative BGM. No asset files needed. */
type SfxName =
  | 'throw' | 'land' | 'hit' | 'kill' | 'lightning' | 'explosion' | 'levelup' | 'wave' | 'wallhit'
  | 'coin' | 'click' | 'combo' | 'boss' | 'victory' | 'defeat' | 'buy' | 'freeze' | 'error' | 'chest';

class Audio {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfx!: GainNode;
  bgm!: GainNode;
  noiseBuf!: AudioBuffer;
  room!: ConvolverNode;
  roomSend!: GainNode;
  sfxVol = 0.8;
  bgmVol = 0.5;
  private last: Partial<Record<SfxName, number>> = {};
  private bgmTimer: number | null = null;
  private step = 0;
  private intensity = 0;

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 6;
    this.master.connect(comp).connect(this.ctx.destination);
    this.sfx = this.ctx.createGain();
    this.sfx.gain.value = this.sfxVol;
    this.sfx.connect(this.master);
    // a small wooden room: everything gets a touch of reverb so it sounds like a table, not a chip
    this.room = this.ctx.createConvolver();
    this.room.buffer = this.roomImpulse(1.1);
    this.roomSend = this.ctx.createGain();
    this.roomSend.gain.value = 0.22;
    this.sfx.connect(this.roomSend).connect(this.room).connect(this.master);
    this.bgm = this.ctx.createGain();
    this.bgm.gain.value = this.bgmVol * 0.35;
    this.bgm.connect(this.master);
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  suspend(on: boolean) {
    if (!this.ctx) return;
    if (on) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  setVolumes(sfx: number, bgm: number) {
    this.sfxVol = sfx;
    this.bgmVol = bgm;
    if (!this.ctx) return;
    this.sfx.gain.value = sfx;
    this.bgm.gain.value = bgm * 0.35;
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, filter: BiquadFilterType, freq: number, q = 1, slideTo?: number, delay = 0) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, t);
    if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.sfx);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  /** decaying stereo-less noise tail used as the room's impulse response */
  private roomImpulse(sec: number): AudioBuffer {
    const c = this.ctx!;
    const len = Math.round(c.sampleRate * sec);
    const b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    return b;
  }

  /** a wooden knock / dice clack: a short resonant noise burst */
  private clack(freq: number, vol: number, delay = 0, q = 7) {
    this.noise(0.035, vol, 'bandpass', freq, q, undefined, delay);
  }

  /** a body thump with a falling pitch (drums, impacts, heavy knocks) */
  private thump(from: number, to: number, dur: number, vol: number, delay = 0) {
    this.tone(from, dur, 'sine', vol, to, delay);
  }

  /** metal: inharmonic partials that ring and die away (coins, bells, gongs) */
  private bell(freq: number, vol: number, dur = 0.5, delay = 0) {
    const ratios = [1, 2.76, 5.4, 8.93];
    ratios.forEach((k, i) => this.tone(freq * k, dur / (1 + i * 0.6), 'sine', vol / (1 + i * 1.4), undefined, delay));
  }

  /** a plucked string: a bright saw that closes down quickly (lute / harp-ish) */
  private pluck(freq: number, dur: number, vol: number, delay = 0, out?: AudioNode) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, t);
    f.type = 'lowpass';
    f.Q.value = 2;
    f.frequency.setValueAtTime(Math.min(9000, freq * 8), t);
    f.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 1.2), t + dur * 0.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(out ?? this.sfx);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  play(name: SfxName, strength = 1) {
    if (!this.ctx || this.sfxVol <= 0) return;
    const now = this.ctx.currentTime;
    const minGap: Partial<Record<SfxName, number>> = { hit: 0.03, kill: 0.04, land: 0.03, lightning: 0.05, explosion: 0.06, wallhit: 0.18, coin: 0.05, freeze: 0.1 };
    if ((minGap[name] ?? 0) > 0 && now - (this.last[name] ?? 0) < minGap[name]!) return;
    this.last[name] = now;
    const r = 0.9 + Math.random() * 0.2;
    switch (name) {
      case 'throw':
        // the dice rattle in the hand, then a soft whoosh
        this.clack(3800 * r, 0.45, 0, 4);
        this.clack(3100 * r, 0.35, 0.03, 4);
        this.noise(0.16, 0.35, 'bandpass', 700 * r, 1.2, 2600, 0.04);
        break;
      case 'land':
        // a die hitting the wooden board and bouncing twice
        this.thump(170 * r, 90, 0.07, 0.3 * strength);
        this.clack(2600 * r, 0.6 * strength, 0, 5);
        this.clack(3200 * r, 0.35 * strength, 0.055 * r, 5);
        this.clack(3600 * r, 0.18 * strength, 0.09 * r, 5);
        break;
      case 'hit':
        this.noise(0.05, 0.16, 'lowpass', 900 * r);
        this.thump(190 * r, 80, 0.07, 0.16);
        break;
      case 'kill':
        // the piece pops off the board
        this.tone(320 * r, 0.07, 'sine', 0.2, 900);
        this.clack(1900 * r, 0.35, 0.01, 4);
        break;
      case 'lightning':
        for (let k = 0; k < 6; k++) this.noise(0.03, 0.18 * Math.random() + 0.06, 'highpass', 2500 + Math.random() * 3000, 1, undefined, k * 0.03 * Math.random() + k * 0.02);
        this.tone(1400, 0.12, 'sawtooth', 0.03, 200);
        break;
      case 'explosion':
        this.noise(0.55, 0.5 * strength, 'lowpass', 1400, 1, 90);
        this.thump(85, 32, 0.45, 0.42 * strength);
        this.noise(0.25, 0.08 * strength, 'highpass', 3000, 1, undefined, 0.08);
        break;
      case 'levelup':
        // a plucked major arpeggio with a little bell on top
        [523, 659, 784, 1047].forEach((f, i) => this.pluck(f, 0.5, 0.11, i * 0.07));
        this.bell(2093, 0.05, 0.6, 0.3);
        break;
      case 'chest':
        // lid knock, then a cascade of bells
        this.clack(900, 0.25, 0, 3);
        [1047, 1319, 1568, 2093, 2637].forEach((f, i) => this.bell(f, 0.05, 0.7, 0.08 + i * 0.07));
        break;
      case 'wave':
        // war drums and a horn
        this.thump(95, 45, 0.3, 0.45);
        this.thump(95, 45, 0.3, 0.38, 0.22);
        this.pluck(196, 0.7, 0.07, 0.05);
        this.pluck(294, 0.8, 0.07, 0.2);
        break;
      case 'wallhit':
        this.thump(95, 45, 0.22, 0.38);
        this.clack(700, 0.22, 0, 3);
        break;
      case 'coin':
        this.bell(1900 * r, 0.06, 0.35);
        this.bell(2500 * r, 0.05, 0.4, 0.05);
        break;
      case 'click':
        // a wooden tick
        this.clack(1800, 0.6, 0, 4);
        this.tone(1200, 0.02, 'sine', 0.05);
        break;
      case 'buy':
        this.bell(1700, 0.06, 0.35);
        this.pluck(659, 0.35, 0.09, 0.03);
        this.pluck(988, 0.4, 0.08, 0.08);
        break;
      case 'error':
        this.clack(420, 0.25, 0, 3);
        this.clack(330, 0.22, 0.09, 3);
        break;
      case 'combo':
        [660, 880, 1320].forEach((f, i) => this.pluck(f * (strength > 2 ? 1.25 : 1), 0.3, 0.09, i * 0.05));
        this.bell(2640 * (strength > 2 ? 1.25 : 1), 0.04, 0.5, 0.15);
        break;
      case 'freeze':
        this.bell(2600 * r, 0.04, 0.3);
        this.noise(0.25, 0.05, 'highpass', 6000);
        break;
      case 'boss':
        // a slow drum roll and a deep gong
        for (let k = 0; k < 5; k++) this.thump(80, 40, 0.25, 0.2 + k * 0.05, k * 0.11);
        this.bell(98, 0.3, 2.2, 0.55);
        break;
      case 'victory':
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.pluck(f, 0.6, 0.12, i * 0.12));
        [1568, 2093, 2637].forEach((f, i) => this.bell(f, 0.05, 1.2, 0.85 + i * 0.1));
        break;
      case 'defeat':
        [392, 330, 262, 196].forEach((f, i) => this.pluck(f, 0.9, 0.1, i * 0.25));
        this.thump(70, 35, 0.6, 0.35, 1);
        break;
    }
  }

  // ── generative BGM: driving minor-key loop whose intensity follows the action ──
  setIntensity(v: number) {
    this.intensity = Math.max(0, Math.min(1, v));
  }

  startBgm() {
    if (!this.ctx || this.bgmTimer !== null) return;
    const bpm = 128;
    const stepDur = 60 / bpm / 2;
    let next = this.ctx.currentTime + 0.05;
    const bass = [45, 45, 57, 45, 43, 43, 55, 43, 41, 41, 53, 41, 43, 43, 55, 47];
    const lead = [69, 0, 72, 0, 74, 0, 72, 69, 67, 0, 69, 0, 71, 0, 67, 0];
    const tick = () => {
      if (!this.ctx) return;
      while (next < this.ctx.currentTime + 0.2) {
        const i = this.step % 16;
        const bar = Math.floor(this.step / 16) % 4;
        const n = bass[(i + bar * 4) % 16];
        this.pluck(440 * Math.pow(2, (n - 69) / 12), stepDur * 1.6, 0.16, next - this.ctx.currentTime, this.bgm);
        if (i % 4 === 0) this.bgmKick(next);
        if (this.intensity > 0.3 && i % 4 === 2) this.bgmHat(next, 0.05);
        if (this.intensity > 0.55 && i % 2 === 1) this.bgmHat(next, 0.03);
        if (this.intensity > 0.6 && lead[i]) this.pluck(440 * Math.pow(2, (lead[i] + (bar === 3 ? -2 : 0) - 69) / 12), stepDur * 2.2, 0.05, next - this.ctx.currentTime, this.bgm);
        next += stepDur;
        this.step++;
      }
    };
    this.bgmTimer = window.setInterval(tick, 50);
  }

  stopBgm() {
    if (this.bgmTimer !== null) clearInterval(this.bgmTimer);
    this.bgmTimer = null;
  }

  private bgmKick(t: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g).connect(this.bgm);
    o.start(t);
    o.stop(t + 0.25);
    // the skin of a frame drum: a soft slap on top of the low thump
    const s2 = c.createBufferSource();
    s2.buffer = this.noiseBuf;
    const f2 = c.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.value = 900;
    f2.Q.value = 1.2;
    const g2 = c.createGain();
    g2.gain.setValueAtTime(0.12, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    s2.connect(f2).connect(g2).connect(this.bgm);
    s2.start(t, Math.random() * 0.5);
    s2.stop(t + 0.08);
  }

  private bgmHat(t: number, vol: number) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    // a shaker: grainy, softer and a bit longer than a hi-hat
    f.type = 'bandpass';
    f.frequency.value = 5200;
    f.Q.value = 0.8;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * 1.3, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    s.connect(f).connect(g).connect(this.bgm);
    s.start(t, Math.random() * 0.5);
    s.stop(t + 0.1);
  }
}

export const audio = new Audio();
