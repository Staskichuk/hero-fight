type OscType = OscillatorType;

export class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = false;
  unlocked = false;

  async unlock(): Promise<void> {
    if (this.unlocked && this.ctx) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.35;
    this.master.connect(this.ctx.destination);
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    this.unlocked = true;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.35;
  }

  private now(): number {
    return this.ctx?.currentTime ?? 0;
  }

  private tone(
    freq: number,
    dur: number,
    type: OscType = 'square',
    vol = 0.2,
    slideTo?: number,
  ): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.now();
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    }
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol = 0.15, filterFreq = 1200): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.now();
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  jump(): void {
    this.tone(280, 0.12, 'sine', 0.18, 620);
    this.tone(180, 0.18, 'triangle', 0.1, 90);
  }

  punch(): void {
    this.noise(0.08, 0.22, 800);
    this.tone(120, 0.1, 'sawtooth', 0.18, 40);
  }

  hit(): void {
    this.noise(0.1, 0.25, 600);
    this.tone(90, 0.14, 'square', 0.2, 30);
  }

  block(): void {
    this.tone(520, 0.06, 'triangle', 0.15);
    this.tone(780, 0.08, 'sine', 0.1);
    this.noise(0.05, 0.1, 2000);
  }

  shieldHum(): void {
    this.tone(180, 0.25, 'sine', 0.06);
    this.tone(360, 0.25, 'triangle', 0.04);
  }

  superCharge(): void {
    this.tone(120, 0.4, 'sawtooth', 0.12, 480);
    this.tone(90, 0.45, 'sine', 0.1, 360);
  }

  superBeam(): void {
    this.noise(0.35, 0.28, 900);
    this.tone(80, 0.5, 'sawtooth', 0.22, 40);
    this.tone(400, 0.25, 'square', 0.12, 1200);
  }

  witherRoar(): void {
    this.tone(55, 0.55, 'sawtooth', 0.18, 35);
    this.tone(90, 0.4, 'square', 0.1, 50);
    this.noise(0.35, 0.16, 300);
  }

  tripodSiren(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.now();
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.linearRampToValueAtTime(320, t + 0.35);
    osc.frequency.linearRampToValueAtTime(160, t + 0.7);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.8);
  }

  land(): void {
    this.noise(0.08, 0.14, 400);
    this.tone(70, 0.1, 'triangle', 0.1);
  }

  victory(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.22, 'square', 0.14), i * 90);
    });
    setTimeout(() => this.tone(1318, 0.4, 'triangle', 0.12), 360);
  }

  defeat(): void {
    this.tone(220, 0.3, 'sawtooth', 0.14, 80);
    this.tone(160, 0.4, 'triangle', 0.1, 50);
  }

  uiClick(): void {
    this.tone(660, 0.05, 'square', 0.08);
  }

  introWhoosh(): void {
    this.noise(0.35, 0.18, 500);
    this.tone(200, 0.3, 'sine', 0.1, 80);
  }
}

export const audio = new ArcadeAudio();
