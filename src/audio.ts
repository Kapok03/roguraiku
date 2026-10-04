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

  play(name: SfxName, strength = 1) {
    if (!this.ctx || this.sfxVol <= 0) return;
    const now = this.ctx.currentTime;
    const minGap: Partial<Record<SfxName, number>> = { hit: 0.03, kill: 0.04, land: 0.03, lightning: 0.05, explosion: 0.06, wallhit: 0.18, coin: 0.05, freeze: 0.1 };
    if ((minGap[name] ?? 0) > 0 && now - (this.last[name] ?? 0) < minGap[name]!) return;
    this.last[name] = now;
    const r = 0.9 + Math.random() * 0.2;
    switch (name) {
      case 'throw':
        this.noise(0.18, 0.25, 'bandpass', 900 * r, 2, 2800);
        break;
      case 'land':
        this.tone(140 * r, 0.12, 'sine', 0.35 * strength, 60);
        this.noise(0.06, 0.15, 'lowpass', 1200);
        break;
      case 'hit':
        this.tone(320 * r, 0.06, 'square', 0.06, 160);
        this.noise(0.05, 0.12, 'highpass', 2500);
        break;
      case 'kill':
        this.tone(520 * r, 0.09, 'triangle', 0.12, 1100);
        break;
      case 'lightning':
        this.noise(0.22, 0.25, 'bandpass', 3200 * r, 3, 800);
        this.tone(1800, 0.08, 'sawtooth', 0.04, 400);
        break;
      case 'explosion':
        this.noise(0.5, 0.5 * strength, 'lowpass', 900, 1, 80);
        this.tone(90, 0.35, 'sine', 0.4 * strength, 35);
        break;
      case 'levelup':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.15, undefined, i * 0.07));
        break;
      case 'chest':
        [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.14, undefined, i * 0.06));
        break;
      case 'wave':
        this.tone(220, 0.5, 'sawtooth', 0.08, 330);
        this.tone(330, 0.6, 'sawtooth', 0.06, 440, 0.12);
        break;
      case 'wallhit':
        this.tone(70, 0.2, 'sine', 0.35, 40);
        this.noise(0.12, 0.2, 'lowpass', 500);
        break;
      case 'coin':
        this.tone(1320 * r, 0.08, 'square', 0.05);
        this.tone(1760 * r, 0.12, 'square', 0.05, undefined, 0.06);
        break;
      case 'click':
        this.tone(660, 0.05, 'triangle', 0.1);
        break;
      case 'buy':
        this.tone(660, 0.08, 'triangle', 0.14);
        this.tone(990, 0.14, 'triangle', 0.14, undefined, 0.07);
        break;
      case 'error':
        this.tone(160, 0.15, 'square', 0.08, 120);
        break;
      case 'combo':
        [660, 880, 1320].forEach((f, i) => this.tone(f * (strength > 2 ? 1.25 : 1), 0.16, 'square', 0.07, undefined, i * 0.05));
        break;
      case 'freeze':
        this.tone(2400 * r, 0.15, 'sine', 0.05, 1800);
        break;
      case 'boss':
        this.tone(55, 1.2, 'sawtooth', 0.25, 45);
        this.tone(82, 1.2, 'sawtooth', 0.15, 60);
        this.noise(1.0, 0.15, 'lowpass', 300);
        break;
      case 'victory':
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.16, undefined, i * 0.12));
        break;
      case 'defeat':
        [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.5, 'sawtooth', 0.08, f * 0.9, i * 0.22));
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
        this.bgmNote(n, stepDur * 0.9, 'triangle', 0.22, next);
        if (i % 4 === 0) this.bgmKick(next);
        if (this.intensity > 0.3 && i % 4 === 2) this.bgmHat(next, 0.05);
        if (this.intensity > 0.55 && i % 2 === 1) this.bgmHat(next, 0.03);
        if (this.intensity > 0.6 && lead[i]) this.bgmNote(lead[i] + (bar === 3 ? -2 : 0), stepDur * 1.6, 'square', 0.035, next);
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

  private bgmNote(midi: number, dur: number, type: OscillatorType, vol: number, t: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.bgm);
    o.start(t);
    o.stop(t + dur + 0.05);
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
  }

  private bgmHat(t: number, vol: number) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 7000;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(f).connect(g).connect(this.bgm);
    s.start(t, Math.random() * 0.5);
    s.stop(t + 0.06);
  }
}

export const audio = new Audio();
