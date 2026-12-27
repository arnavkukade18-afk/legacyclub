class GameSoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  public unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playGem(combo: number) {
    const pitchBoost = Math.min(combo, 8) * 55;
    this.tone(540 + pitchBoost, 860 + pitchBoost, 0.11, 'triangle', 0.085);
    this.tone(820 + pitchBoost, 1180 + pitchBoost, 0.09, 'sine', 0.045, 0.04);
  }

  public playTrophy() {
    this.tone(523.25, 523.25, 0.1, 'triangle', 0.09, 0);
    this.tone(659.25, 659.25, 0.1, 'triangle', 0.09, 0.06);
    this.tone(783.99, 783.99, 0.12, 'triangle', 0.09, 0.12);
    this.tone(1046.5, 1174.66, 0.22, 'sine', 0.08, 0.18);
  }

  public playJump() {
    this.tone(240, 560, 0.14, 'sine', 0.075);
  }

  public playMove() {
    this.tone(300, 390, 0.055, 'sine', 0.035);
  }

  public playDash() {
    this.tone(180, 740, 0.18, 'sawtooth', 0.045);
    this.tone(420, 920, 0.18, 'triangle', 0.05);
  }

  public playPowerUp() {
    this.tone(392, 523.25, 0.12, 'sine', 0.08, 0);
    this.tone(523.25, 659.25, 0.14, 'sine', 0.08, 0.07);
    this.tone(659.25, 987.77, 0.22, 'triangle', 0.08, 0.14);
  }

  public playShieldBreak() {
    this.tone(640, 140, 0.26, 'sawtooth', 0.075);
    this.tone(480, 980, 0.16, 'sine', 0.05);
  }

  public playHit() {
    this.tone(185, 58, 0.28, 'sawtooth', 0.11);
    this.tone(110, 42, 0.24, 'square', 0.06);
  }

  public playLevelUp() {
    this.tone(440, 440, 0.1, 'triangle', 0.07, 0);
    this.tone(554.37, 554.37, 0.1, 'triangle', 0.07, 0.08);
    this.tone(659.25, 659.25, 0.12, 'triangle', 0.075, 0.16);
    this.tone(880, 880, 0.24, 'sine', 0.085, 0.24);
  }

  public playGameOver() {
    this.tone(392, 349.23, 0.18, 'sawtooth', 0.06, 0);
    this.tone(311.13, 261.63, 0.2, 'sawtooth', 0.06, 0.16);
    this.tone(220, 110, 0.42, 'triangle', 0.08, 0.34);
  }
}

export const gameSound = new GameSoundEngine();
