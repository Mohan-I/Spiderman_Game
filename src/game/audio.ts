const BGM_URL = '/assets/aistudio/bgmusic_5e9c177a.mp3';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgm: HTMLAudioElement | null = null;
  private bgmPlaying = false;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureBgm(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.bgm) {
      const audio = new Audio(BGM_URL);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.34;
      audio.muted = this.muted;
      this.bgm = audio;
    }
    return this.bgm;
  }

  public unlock() {
    this.ensureCtx();
    if (this.bgmPlaying && this.bgm && this.bgm.paused && !this.muted) {
      this.bgm.play().catch(() => {});
    }
  }

  public startBgm(restart = false) {
    const bgm = this.ensureBgm();
    if (!bgm) return;
    this.bgmPlaying = true;
    bgm.muted = this.muted;
    bgm.volume = 0.34;
    if (restart) {
      bgm.currentTime = 0;
    }
    if (!this.muted) {
      bgm.play().catch(() => {});
    }
  }

  public setBgmState(mode: 'PLAYING' | 'PAUSED' | 'ENDED') {
    const bgm = this.bgm;
    if (!bgm) return;
    if (mode === 'PLAYING') {
      this.bgmPlaying = true;
      bgm.volume = 0.34;
      if (!this.muted && bgm.paused) {
        bgm.play().catch(() => {});
      }
    } else if (mode === 'PAUSED') {
      bgm.volume = 0.14;
    } else {
      this.bgmPlaying = false;
      bgm.pause();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.bgm) {
      this.bgm.muted = muted;
      if (!muted && this.bgmPlaying && this.bgm.paused) {
        this.bgm.play().catch(() => {});
      }
    }
  }

  public stopBgm() {
    this.bgmPlaying = false;
    if (this.bgm) {
      this.bgm.pause();
      this.bgm.currentTime = 0;
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.14,
    delay = 0
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, gainLevel = 0.1) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainLevel, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public jump() {
    this.playTone(190, 420, 0.11, 'triangle', 0.11);
  }

  public wallKick() {
    this.playTone(260, 560, 0.1, 'sine', 0.11);
  }

  public webThwip() {
    this.playNoise(0.09, 2600, 0.14);
    this.playTone(620, 1250, 0.08, 'sawtooth', 0.06);
  }

  public swingAttach() {
    this.playNoise(0.12, 1800, 0.13);
    this.playTone(340, 740, 0.12, 'triangle', 0.09);
  }

  public swingWhoosh() {
    this.playNoise(0.16, 650, 0.08);
  }

  public punch(comboStep = 1) {
    const base = comboStep === 3 ? 220 : 160;
    this.playNoise(0.07, 900 + comboStep * 250, 0.12);
    this.playTone(base, 65, 0.09, 'square', 0.09);
  }

  public hitEnemy(stealth = false) {
    this.playNoise(0.1, 1400, 0.15);
    this.playTone(stealth ? 520 : 280, 90, 0.14, 'sawtooth', 0.12);
    if (stealth) {
      this.playTone(880, 1320, 0.16, 'triangle', 0.1, 0.04);
    }
  }

  public shieldClang() {
    this.playTone(980, 720, 0.12, 'square', 0.11);
    this.playTone(1480, 1100, 0.14, 'triangle', 0.09, 0.02);
  }

  public webBind() {
    this.playTone(540, 290, 0.13, 'sine', 0.12);
    this.playNoise(0.08, 2200, 0.1);
  }

  public spiderSense() {
    this.playTone(740, 1080, 0.14, 'sine', 0.1);
    this.playTone(1080, 1420, 0.18, 'sine', 0.08, 0.09);
  }

  public collectCore() {
    this.playTone(523, 659, 0.11, 'triangle', 0.13, 0);
    this.playTone(659, 784, 0.11, 'triangle', 0.13, 0.07);
    this.playTone(784, 1046, 0.18, 'triangle', 0.14, 0.14);
  }

  public collectEmblem() {
    this.playTone(659, 880, 0.1, 'sine', 0.12, 0);
    this.playTone(880, 1318, 0.2, 'sine', 0.13, 0.08);
  }

  public collectArtifact() {
    this.playTone(587, 740, 0.11, 'triangle', 0.13, 0);
    this.playTone(740, 988, 0.11, 'triangle', 0.13, 0.07);
    this.playTone(988, 1480, 0.24, 'sine', 0.14, 0.14);
  }

  public openChest() {
    this.playNoise(0.09, 1200, 0.11);
    this.playTone(330, 440, 0.1, 'triangle', 0.11, 0);
    this.playTone(440, 660, 0.16, 'triangle', 0.12, 0.08);
  }

  public collectMoney() {
    this.playTone(988, 1318, 0.08, 'sine', 0.1, 0);
    this.playTone(1318, 1760, 0.11, 'sine', 0.09, 0.05);
  }

  public bossWake() {
    this.playTone(140, 72, 0.35, 'sawtooth', 0.16, 0);
    this.playNoise(0.28, 420, 0.14);
  }

  public bossSpecial() {
    this.playTone(460, 920, 0.18, 'sawtooth', 0.11, 0);
    this.playTone(920, 310, 0.25, 'square', 0.1, 0.12);
  }

  public bossDefeat() {
    const notes = [392, 494, 587, 784, 988];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.03, 0.2, 'triangle', 0.13, idx * 0.08);
    });
  }

  public heal() {
    this.playTone(392, 523, 0.14, 'sine', 0.12, 0);
    this.playTone(523, 659, 0.18, 'sine', 0.12, 0.1);
  }

  public hurt() {
    this.playTone(210, 75, 0.22, 'sawtooth', 0.16);
    this.playNoise(0.14, 520, 0.14);
  }

  public sectorClear() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.18, 'triangle', 0.13, idx * 0.09);
    });
  }

  public thunder() {
    this.playNoise(0.95, 160, 0.08);
    this.playTone(95, 42, 0.55, 'triangle', 0.06, 0.06);
  }

  public launchVent() {
    this.playNoise(0.24, 980, 0.14);
    this.playTone(220, 720, 0.22, 'sine', 0.11, 0);
  }

  public crateBreak() {
    this.playNoise(0.14, 720, 0.16);
    this.playTone(180, 75, 0.12, 'square', 0.1, 0);
  }

  public terminalHack() {
    this.playTone(540, 810, 0.1, 'sine', 0.11, 0);
    this.playTone(810, 1220, 0.14, 'triangle', 0.11, 0.07);
  }

  public sonicBell() {
    this.playTone(320, 310, 0.65, 'sine', 0.16, 0);
    this.playTone(640, 620, 0.55, 'triangle', 0.12, 0.02);
    this.playTone(960, 930, 0.45, 'sine', 0.08, 0.04);
  }

  public venomTransform() {
    this.playTone(110, 58, 0.7, 'sawtooth', 0.15, 0);
    this.playNoise(0.55, 340, 0.14);
    this.playTone(165, 290, 0.35, 'square', 0.09, 0.45);
  }

  public bombDrop() {
    this.playTone(580, 260, 0.16, 'sine', 0.1);
  }

  public bombExplode() {
    this.playNoise(0.24, 340, 0.18);
    this.playTone(135, 48, 0.25, 'sawtooth', 0.14, 0);
  }

  public gameOver() {
    this.playTone(330, 220, 0.22, 'sawtooth', 0.12, 0);
    this.playTone(220, 110, 0.35, 'sawtooth', 0.12, 0.18);
  }
}

export const sound = new SoundEngine();
