/**
 * Procedural Web Audio synthesizer for EarnOS Adventure.
 * Zero external audio files — all SFX and upbeat adventure loop are generated in code.
 */
const MUTE_STORAGE_KEY = 'earnos_sound_muted';

function loadSavedMute(): boolean {
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private coinCombo = 0;
  private lastCoinTime = 0;
  private speechUnlocked = false;
  private cachedVoice: SpeechSynthesisVoice | null = null;
  private voicesBound = false;
  public muted = loadSavedMute();

  private pickAnnouncerVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;
    // Prefer crisp, lively English voices commonly installed on Android, iOS, and desktop
    const preferred = [
      (v: SpeechSynthesisVoice) => /en[-_]US/i.test(v.lang) && /natural|google|samantha|aria|jenny|zira|alex|daniel/i.test(v.name),
      (v: SpeechSynthesisVoice) => /en[-_](US|GB|AU)/i.test(v.lang) && v.localService,
      (v: SpeechSynthesisVoice) => /en[-_]/i.test(v.lang),
    ];
    for (const test of preferred) {
      const match = voices.find(test);
      if (match) return match;
    }
    return voices[0] ?? null;
  }

  private bindVoiceList(): void {
    if (this.voicesBound || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.voicesBound = true;
    const refresh = () => {
      this.cachedVoice = this.pickAnnouncerVoice();
    };
    refresh();
    try {
      window.speechSynthesis.addEventListener('voiceschanged', refresh);
    } catch {
      window.speechSynthesis.onvoiceschanged = refresh;
    }
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.34;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    // Prime SpeechSynthesis silently inside first user gesture so Android/iOS allow voice playback later
    if (!this.speechUnlocked && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.speechUnlocked = true;
      this.bindVoiceList();
      try {
        const primer = new SpeechSynthesisUtterance('');
        primer.volume = 0;
        primer.rate = 1;
        window.speechSynthesis.speak(primer);
      } catch {
        // Ignore speech unlock errors on restricted webviews
      }
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
    } catch {
      // Ignore storage errors in private browsing
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.34, this.ctx.currentTime, 0.03);
    }
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.22,
    delay = 0,
  ): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /**
   * Plays an energetic game-announcer "EarnOS!" voice using the device's
   * SpeechSynthesis engine, paired safely with mute checking and mobile queue reset.
   */
  public speakEarnOS(): void {
    if (this.muted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      this.bindVoiceList();
      const synth = window.speechSynthesis;
      synth.cancel();
      // Slight resume safeguard for Android Chrome pausing speech after idle
      if (synth.paused) synth.resume();
      const utter = new SpeechSynthesisUtterance('Earn O S!');
      const voice = this.cachedVoice ?? this.pickAnnouncerVoice();
      if (voice) {
        this.cachedVoice = voice;
        utter.voice = voice;
      }
      utter.lang = voice?.lang || 'en-US';
      utter.pitch = 1.22;
      utter.rate = 1.12;
      utter.volume = 1.0;
      synth.speak(utter);
    } catch {
      // Fall back quietly to Web Audio fanfare on devices without TTS
    }
  }

  public playJump(isDouble = false): void {
    if (isDouble) {
      this.playTone(340, 760, 0.16, 'sine', 0.2);
      this.playTone(510, 1020, 0.14, 'triangle', 0.14, 0.03);
    } else {
      this.playTone(230, 520, 0.14, 'sine', 0.2);
    }
  }

  public playLand(): void {
    this.playTone(130, 62, 0.09, 'triangle', 0.14);
  }

  public playGroundPound(): void {
    this.playTone(190, 48, 0.24, 'sawtooth', 0.2);
    this.playTone(95, 36, 0.28, 'sine', 0.28, 0.01);
  }

  public playSpring(): void {
    this.playTone(210, 880, 0.28, 'sine', 0.24);
    this.playTone(300, 1080, 0.22, 'triangle', 0.15, 0.04);
  }

  public playCoin(): void {
    const now = performance.now();
    if (now - this.lastCoinTime < 900) {
      this.coinCombo = Math.min(this.coinCombo + 1, 7);
    } else {
      this.coinCombo = 0;
    }
    this.lastCoinTime = now;
    const base = 740 + this.coinCombo * 55;
    this.playTone(base, base * 1.02, 0.08, 'sine', 0.2);
    this.playTone(base * 1.498, base * 1.5, 0.22, 'triangle', 0.2, 0.055);
  }

  public playBoxHit(hasReward = true): void {
    if (!hasReward) {
      // Dull soft thud for already-used box or solid ceiling
      this.playTone(165, 95, 0.085, 'triangle', 0.12);
      return;
    }
    // Crisp energetic punch + bright rising power-up fanfare
    this.playTone(260, 560, 0.09, 'square', 0.14);
    this.playTone(523.25, 523.25, 0.11, 'triangle', 0.2, 0.05);
    this.playTone(659.25, 659.25, 0.11, 'triangle', 0.2, 0.11);
    this.playTone(783.99, 783.99, 0.13, 'triangle', 0.22, 0.17);
    this.playTone(1046.5, 1174.66, 0.26, 'sine', 0.24, 0.23);
    this.playTone(1567.98, 1567.98, 0.2, 'sine', 0.11, 0.28);
  }

  public playStomp(): void {
    this.playTone(300, 95, 0.14, 'square', 0.15);
    this.playTone(520, 860, 0.12, 'sine', 0.18, 0.05);
  }

  public playHurt(): void {
    this.playTone(260, 90, 0.22, 'sawtooth', 0.2);
    this.playTone(180, 72, 0.22, 'triangle', 0.18, 0.05);
  }

  public playHeal(): void {
    [523, 659, 784, 1046].forEach((f, i) => {
      this.playTone(f, f, 0.14, 'sine', 0.16, i * 0.055);
    });
  }

  public playShield(): void {
    [440, 554, 659, 880, 1108].forEach((f, i) => {
      this.playTone(f, f * 1.03, 0.16, 'triangle', 0.16, i * 0.045);
    });
  }

  public playCheckpoint(): void {
    [392, 523, 659, 784].forEach((f, i) => {
      this.playTone(f, f, 0.18, 'triangle', 0.2, i * 0.07);
    });
  }

  public playBossSlam(): void {
    this.playTone(120, 38, 0.34, 'sawtooth', 0.22);
    this.playTone(76, 30, 0.38, 'sine', 0.3, 0.01);
  }

  public playBossHit(): void {
    this.playTone(420, 180, 0.16, 'square', 0.18);
    this.playTone(620, 980, 0.18, 'triangle', 0.2, 0.06);
  }

  public playVictory(): void {
    const notes = [523, 659, 784, 1046, 784, 1046, 1318];
    const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52, 0.64];
    notes.forEach((f, i) => {
      this.playTone(f, f, i === notes.length - 1 ? 0.5 : 0.14, 'triangle', 0.22, times[i]);
    });
  }

  public playUiClick(): void {
    this.playTone(620, 820, 0.06, 'sine', 0.12);
  }

  public startMusic(worldIndex = 0): void {
    this.stopMusic();
    // Cheerful marimba/adventure progressions varying subtly per world
    const progressions: number[][][] = [
      // Shopping World - bright C major
      [[261.6, 329.6, 392.0, 523.3], [293.7, 349.2, 440.0, 523.3], [329.6, 392.0, 493.9, 659.3], [349.2, 440.0, 523.3, 698.5]],
      // Brand Mission - sunny G major
      [[392.0, 493.9, 587.3, 784.0], [329.6, 392.0, 493.9, 659.3], [261.6, 329.6, 392.0, 523.3], [293.7, 369.9, 440.0, 587.3]],
      // Reward Kingdom - lively F major
      [[349.2, 440.0, 523.3, 698.5], [293.7, 349.2, 440.0, 587.3], [233.1, 293.7, 349.2, 466.2], [261.6, 329.6, 392.0, 523.3]],
      // Verification Valley - crisp D major
      [[293.7, 370.0, 440.0, 587.3], [246.9, 293.7, 370.0, 493.9], [196.0, 246.9, 293.7, 392.0], [220.0, 277.2, 329.6, 440.0]],
      // EarnOS Castle - heroic A minor
      [[220.0, 261.6, 329.6, 440.0], [174.6, 220.0, 261.6, 349.2], [196.0, 246.9, 293.7, 392.0], [164.8, 207.7, 246.9, 329.6]],
    ];
    const prog = progressions[worldIndex % progressions.length];
    const pattern = [0, 2, 1, 3, 2, 1, 0, 2];
    const stepMs = worldIndex === 4 ? 195 : 225;

    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
      const bar = Math.floor(this.musicStep / 8) % prog.length;
      const beat = this.musicStep % 8;
      const chord = prog[bar];
      const note = chord[pattern[beat]];
      // Soft marimba lead
      this.playTone(note, note, 0.14, 'triangle', 0.055);
      // Warm bass on 0 and 4
      if (beat === 0 || beat === 4) {
        this.playTone(chord[0] * 0.5, chord[0] * 0.5, 0.24, 'sine', 0.075);
      }
      this.musicStep++;
    }, stepMs);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
