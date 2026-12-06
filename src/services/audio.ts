type MusicMode = 'none' | 'menu' | 'battle';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicVolume = 0.45;
  private sfxVolume = 0.7;
  private currentMusicMode: MusicMode = 'none';
  private loopTimer: number | null = null;
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume * 0.25;
      this.sfxGain.gain.value = this.sfxVolume * 0.4;
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setVolumes(musicVol: number, sfxVol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, musicVol));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVol));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.24, this.ctx.currentTime, 0.05);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume * 0.42, this.ctx.currentTime, 0.05);
    }
  }

  public startMusic(mode: MusicMode): void {
    if (this.currentMusicMode === mode) return;
    this.currentMusicMode = mode;
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (mode === 'none') return;

    this.stepIndex = 0;
    const tempoMs = mode === 'menu' ? 420 : 280;

    this.loopTimer = window.setInterval(() => {
      if (this.musicVolume <= 0.01) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running' || !this.musicGain) return;

      if (mode === 'menu') {
        // Warm heroic fantasy arpeggio (D Dorian / Pentatonic)
        const melody = [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63];
        const bass = [146.83, 146.83, 174.61, 174.61, 130.81, 130.81, 164.81, 146.83];
        const idx = this.stepIndex % melody.length;
        this.playMusicNote(melody[idx], 0.36, 'triangle', 0.22);
        if (idx % 2 === 0) {
          this.playMusicNote(bass[idx], 0.65, 'sine', 0.28);
        }
      } else {
        // Energetic MOBA battle pulse
        const lead = [329.63, 392.0, 440.0, 392.0, 523.25, 493.88, 440.0, 392.0];
        const bass = [164.81, 164.81, 196.0, 164.81, 220.0, 196.0, 164.81, 146.83];
        const idx = this.stepIndex % lead.length;
        this.playMusicNote(lead[idx], 0.2, 'sawtooth', 0.11);
        this.playMusicNote(bass[idx], 0.24, 'triangle', 0.24);
        if (idx % 2 === 0) {
          this.playPercussionTick(idx % 4 === 0);
        }
      }
      this.stepIndex++;
    }, tempoMs);
  }

  private playMusicNote(
    freq: number,
    duration: number,
    type: OscillatorType,
    level: number
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(level, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playPercussionTick(heavy: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 120 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    gain.gain.setValueAtTime(heavy ? 0.3 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume = 0.35,
    delay = 0
  ): void {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.tone(520, 780, 0.07, 'sine', 0.2);
  }

  public playAttack(): void {
    this.tone(260, 110, 0.11, 'triangle', 0.28);
  }

  public playSkillCast(): void {
    this.tone(360, 840, 0.22, 'sawtooth', 0.22);
    this.tone(540, 1080, 0.24, 'sine', 0.2, 0.04);
  }

  public playUltimate(): void {
    this.tone(180, 55, 0.48, 'sawtooth', 0.42);
    this.tone(440, 880, 0.36, 'triangle', 0.3, 0.05);
    this.tone(660, 1320, 0.4, 'sine', 0.25, 0.12);
  }

  public playTowerShot(): void {
    this.tone(620, 220, 0.18, 'square', 0.18);
  }

  public playGold(): void {
    this.tone(987.77, 1318.51, 0.1, 'sine', 0.24);
    this.tone(1318.51, 1567.98, 0.14, 'sine', 0.22, 0.07);
  }

  public playMathCorrect(): void {
    this.tone(523.25, 523.25, 0.1, 'triangle', 0.3);
    this.tone(659.25, 659.25, 0.1, 'triangle', 0.3, 0.08);
    this.tone(783.99, 1046.5, 0.22, 'triangle', 0.35, 0.16);
  }

  public playMathWrong(): void {
    this.tone(260, 190, 0.16, 'sawtooth', 0.26);
    this.tone(190, 130, 0.22, 'sawtooth', 0.26, 0.14);
  }

  public playLevelUp(): void {
    this.tone(440, 554.37, 0.12, 'triangle', 0.28);
    this.tone(554.37, 659.25, 0.12, 'triangle', 0.28, 0.1);
    this.tone(659.25, 880, 0.26, 'triangle', 0.34, 0.2);
  }

  public playKill(): void {
    this.tone(330, 660, 0.14, 'sawtooth', 0.28);
    this.tone(660, 990, 0.22, 'triangle', 0.3, 0.1);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, n * 1.02, 0.25, 'triangle', 0.34, i * 0.12));
  }

  public playDefeat(): void {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => this.tone(n, n * 0.96, 0.28, 'sawtooth', 0.26, i * 0.15));
  }

  public playCrit(): void {
    this.tone(420, 960, 0.09, 'sawtooth', 0.3);
    this.tone(880, 440, 0.12, 'triangle', 0.22, 0.04);
  }

  public playStun(): void {
    this.tone(240, 120, 0.18, 'square', 0.22);
    this.tone(520, 340, 0.16, 'sine', 0.2, 0.05);
  }

  public playRecall(): void {
    this.tone(440, 660, 0.22, 'sine', 0.22);
    this.tone(660, 880, 0.26, 'triangle', 0.2, 0.12);
  }

  public playRegen(): void {
    this.tone(523.25, 783.99, 0.24, 'sine', 0.22);
    this.tone(659.25, 987.77, 0.22, 'triangle', 0.18, 0.06);
  }

  public playSpell(): void {
    this.tone(380, 920, 0.2, 'triangle', 0.28);
    this.tone(760, 1140, 0.18, 'sine', 0.22, 0.05);
  }

  public playObjective(): void {
    this.tone(220, 440, 0.28, 'sawtooth', 0.3);
    this.tone(440, 659.25, 0.3, 'triangle', 0.28, 0.12);
    this.tone(659.25, 880, 0.38, 'sine', 0.26, 0.22);
  }
}

export const soundEngine = new SoundEngine();
