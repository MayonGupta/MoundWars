/**
 * File: src/view/AudioManager.js
 * Marking Criterion Alignment: 4. Multimedia & UI/UX Integration (20%)
 * Student-Authored Logic: AudioContext unlock/lifecycle management, mute toggles, locale-driven cultural routing (en-GB vs. hi-IN), state-driven music playback (TITLE, WAVE_BREAK, VICTORY, DEFEAT vs. silent combat during PLAYING), and domain event audio dispatch.
 * AI-Assisted Sections: Tagged flat blocks for Web Audio API procedural synthesizer oscillators, gain envelopes, filter scheduling (_startIndianMenuMusic, _startUkMenuMusic, _scheduleBellTone, _scheduleTablaStroke, _playTone) (Google Gemini / GitHub Copilot).
 */
/**
 * Procedural Web Audio Synthesizer triggered by decoupled GameEngine events.
 * Requires zero external audio assets while providing sensory redundancy for
 * shots, hitmarkers, kills, ammo pickups, Beacon pulse, and Beacon alarms.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicMuted = false;
    this.currentMenuLocale = 'en-GB';
    this.musicTimer = null;
    this.musicActive = false;
    this.pendingMusicLocale = null;
    this.musicNodes = new Set();
    this.musicOscillators = new Map();
  }

  _ensureContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch((error) => {
        if (error.name !== 'NotAllowedError') {
          console.error('Unable to resume the audio context.', error);
        }
      }).then(() => {
        if (this.ctx.state !== 'running' || this.musicMuted || !this.pendingMusicLocale) return;
        const locale = this.pendingMusicLocale;
        this.pendingMusicLocale = null;
        this.musicActive = true;
        this._startMenuMusicNow(locale);
      });
    }
  }

  unlock() {
    this._ensureContext();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  setMusicMuted(muted) {
    this.musicMuted = Boolean(muted);
    if (this.musicMuted) {
      this.stopMenuMusic();
    } else {
      this.startMenuMusic(this.currentMenuLocale);
    }
    return this.musicMuted;
  }

  startMenuMusic(locale = 'en-GB') {
    const nextLocale = locale === 'hi-IN' ? 'hi-IN' : 'en-GB';
    if (this.musicMuted) {
      this.stopMenuMusic();
      this.currentMenuLocale = nextLocale;
      return;
    }

    if (
      this.currentMenuLocale === nextLocale &&
      (this.musicActive || this.pendingMusicLocale === nextLocale)
    ) {
      this._ensureContext();
      return;
    }

    this.stopMenuMusic();
    this.currentMenuLocale = nextLocale;
    this._ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state !== 'running') {
      this.pendingMusicLocale = nextLocale;
      return;
    }

    this._startMenuMusicNow(nextLocale);
  }

  // Route menu audio to UK Cathedral intervals or Indian Raga Yaman / Tabla synthesis based on active locale.
  _startMenuMusicNow(locale) {
    this.musicActive = true;
    if (locale === 'hi-IN') {
      this._startIndianMenuMusic();
    } else {
      this._startUkMenuMusic();
    }
  }

  // Stop background loop during active PLAYING combat so spatial SFX and cognitive cues remain clear.
  stopMenuMusic(fadeSeconds = 0) {
    this.pendingMusicLocale = null;
    this.musicActive = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }

    const now = this.ctx ? this.ctx.currentTime : 0;
    for (const [oscillator, voice] of this.musicOscillators) {
      if (voice.stopAt !== null && now >= voice.stopAt) continue;
      const fade = fadeSeconds > 0
        ? Math.min(fadeSeconds, voice.stopAt === null ? fadeSeconds : voice.stopAt - now)
        : 0;
      if (fade > 0) {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setTargetAtTime(0.0001, now, Math.max(0.01, fade / 3));
        oscillator.stop(now + fade);
        for (const extraOscillator of voice.extraOscillators) {
          extraOscillator.stop(now + fade);
        }
      } else {
        oscillator.stop();
        for (const extraOscillator of voice.extraOscillators) extraOscillator.stop();
      }
    }
  }

  // --- BEGIN AI GENERATED: GitHub Copilot ---
  _trackMusicVoice(oscillator, gain, stopAt, extraNodes = [], extraOscillators = []) {
    const nodes = [oscillator, gain, ...extraNodes];
    for (const node of nodes) this.musicNodes.add(node);
    this.musicOscillators.set(oscillator, { stopAt, gain, extraOscillators });
    oscillator.onended = () => {
      this.musicOscillators.delete(oscillator);
      for (const node of nodes) {
        if (this.musicNodes.delete(node)) node.disconnect();
      }
    };
  }

  _scheduleMusicTone(
    frequency,
    type,
    peak,
    filterFrequency,
    startAt,
    duration,
    attack,
    glideFrom = null
  ) {
    const oscillator = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    oscillator.type = type;
    if (glideFrom) {
      oscillator.frequency.setValueAtTime(glideFrom, startAt);
      oscillator.frequency.exponentialRampToValueAtTime(frequency, startAt + 0.14);
    } else {
      oscillator.frequency.setValueAtTime(frequency, startAt);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFrequency, startAt);
    gain.gain.setValueAtTime(0.0008, startAt);
    gain.gain.linearRampToValueAtTime(peak, startAt + attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, startAt + duration);

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    oscillator.start(startAt);
    const stopAt = startAt + duration;
    oscillator.stop(stopAt);
    this._trackMusicVoice(oscillator, gain, stopAt, [filter]);
  }

  _startIndianMenuMusic() {
    const now = this.ctx.currentTime;
    const droneFilterFrequency = 650;
    const tanpuraNotes = [
      [110.0, 'sawtooth', 0.01, -3],
      [146.83, 'triangle', 0.018, 2],
      [293.66, 'sawtooth', 0.009, -1],
      [146.83, 'triangle', 0.014, 0]
    ];
    for (const [frequency, type, volume, detune] of tanpuraNotes) {
      const oscillator = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      const shimmer = this.ctx.createOscillator();
      const shimmerDepth = this.ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, now);
      oscillator.detune.setValueAtTime(detune, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(droneFilterFrequency, now);
      gain.gain.setValueAtTime(volume, now);
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(0.18, now);
      shimmerDepth.gain.setValueAtTime(2.2, now);
      shimmer.connect(shimmerDepth);
      shimmerDepth.connect(oscillator.detune);
      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      oscillator.start(now);
      shimmer.start(now);
      this._trackMusicVoice(
        oscillator,
        gain,
        null,
        [filter, shimmer, shimmerDepth],
        [shimmer]
      );
    }

    const beatSeconds = 60 / 92;
    const leadPhrase = [
      [0, 293.66],
      [2, 329.63],
      [4, 369.99],
      [6, 415.3],
      [8, 440.0],
      [10, 493.88],
      [12, 554.37],
      [14, 587.33],
      [15, 554.37]
    ];
    const tablaTheka = [
      'Dha', 'Dhin', 'Dhin', 'Dha',
      'Dha', 'Dhin', 'Dhin', 'Dha',
      'Dha', 'Tin', 'Tin', 'Ta',
      'Ta', 'Dhin', 'Dhin', 'Dha'
    ];
    let beatIndex = 0;

    const playBeat = () => {
      if (!this.ctx || this.musicMuted || this.currentMenuLocale !== 'hi-IN') return;
      const beat = beatIndex % 16;
      const startAt = this.ctx.currentTime + 0.025;
      const leadNote = leadPhrase.find(([position]) => position === beat);
      if (leadNote) {
        const [position, frequency] = leadNote;
        const previousPosition = position === 15 ? position - 1 : position - 2;
        const previous = leadPhrase.find(([candidate]) => candidate === previousPosition);
        this._scheduleMusicTone(
          frequency,
          beat % 4 === 0 ? 'sawtooth' : 'triangle',
          0.045,
          1150,
          startAt,
          0.72,
          0.1,
          previous ? previous[1] : null
        );
      }
      this._scheduleTablaStroke(tablaTheka[beat], startAt);
      beatIndex += 1;
    };

    playBeat();
    this.musicTimer = setInterval(playBeat, beatSeconds * 1000);
  }

  _startUkMenuMusic() {
    const chords = [
      [146.83, 220.0, 369.99],
      [98.0, 146.83, 246.94],
      [130.81, 196.0, 329.63],
      [110.0, 164.81, 277.18]
    ];
    const bells = [587.33, 659.25, 739.99, 880.0];
    const beatSeconds = 60 / 76;
    let beatIndex = 0;

    const playBeat = () => {
      if (!this.ctx || this.musicMuted || this.currentMenuLocale !== 'en-GB') return;
      const beat = beatIndex % 16;
      const startAt = this.ctx.currentTime + 0.025;
      if (beat % 4 === 0) {
        const chord = chords[Math.floor(beat / 4) % chords.length];
        chord.forEach((frequency, index) => {
          this._scheduleMusicTone(
            frequency,
            index === 1 ? 'sine' : 'triangle',
            index === 2 ? 0.026 : 0.035,
            720,
            startAt,
            beatSeconds * 3.8,
            0.8
          );
        });
      }
      this._scheduleBellTone(bells[beat % bells.length], startAt);
      beatIndex += 1;
    };

    playBeat();
    this.musicTimer = setInterval(playBeat, beatSeconds * 1000);
  }

  _scheduleBellTone(frequency, startAt) {
    const carrier = this.ctx.createOscillator();
    const modulator = this.ctx.createOscillator();
    const modulationGain = this.ctx.createGain();
    const amplitude = this.ctx.createGain();
    carrier.type = 'sine';
    modulator.type = 'sine';
    carrier.frequency.setValueAtTime(frequency, startAt);
    modulator.frequency.setValueAtTime(frequency * 2.4, startAt);
    modulationGain.gain.setValueAtTime(frequency * 0.55, startAt);
    modulationGain.gain.exponentialRampToValueAtTime(0.01, startAt + 0.72);
    amplitude.gain.setValueAtTime(0.0005, startAt);
    amplitude.gain.linearRampToValueAtTime(0.045, startAt + 0.018);
    amplitude.gain.exponentialRampToValueAtTime(0.0005, startAt + 0.75);
    modulator.connect(modulationGain);
    modulationGain.connect(carrier.frequency);
    carrier.connect(amplitude);
    amplitude.connect(this.ctx.destination);
    carrier.start(startAt);
    modulator.start(startAt);
    const stopAt = startAt + 0.78;
    carrier.stop(stopAt);
    modulator.stop(stopAt);
    this._trackMusicVoice(carrier, amplitude, stopAt, [modulator, modulationGain], [modulator]);
  }

  _scheduleTablaStroke(syllable, startAt) {
    if (syllable === 'Dha' || syllable === 'Dhin') {
      const bayan = this.ctx.createOscillator();
      const lowPass = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      bayan.type = 'sine';
      bayan.frequency.setValueAtTime(140, startAt);
      bayan.frequency.exponentialRampToValueAtTime(68, startAt + 0.18);
      lowPass.type = 'lowpass';
      lowPass.frequency.setValueAtTime(220, startAt);
      gain.gain.setValueAtTime(0.0005, startAt);
      gain.gain.linearRampToValueAtTime(0.065, startAt + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0005, startAt + 0.27);
      bayan.connect(lowPass);
      lowPass.connect(gain);
      gain.connect(this.ctx.destination);
      bayan.start(startAt);
      const stopAt = startAt + 0.29;
      bayan.stop(stopAt);
      this._trackMusicVoice(bayan, gain, stopAt, [lowPass]);
    }

    if (syllable !== 'Dha') {
      const dayan = this.ctx.createOscillator();
      const bandPass = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      const frequency = syllable === 'Tin' || syllable === 'Ta' ? 880 : 520;
      dayan.type = 'triangle';
      dayan.frequency.setValueAtTime(frequency, startAt);
      bandPass.type = 'bandpass';
      bandPass.frequency.setValueAtTime(frequency, startAt);
      bandPass.Q.setValueAtTime(8, startAt);
      gain.gain.setValueAtTime(0.0005, startAt);
      gain.gain.linearRampToValueAtTime(0.018, startAt + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0005, startAt + 0.12);
      dayan.connect(bandPass);
      bandPass.connect(gain);
      gain.connect(this.ctx.destination);
      dayan.start(startAt);
      const stopAt = startAt + 0.14;
      dayan.stop(stopAt);
      this._trackMusicVoice(dayan, gain, stopAt, [bandPass]);
    }
  }
  // --- END AI GENERATED ---

  playFire() {
    this._playTone(540, 160, 0.08, 'sawtooth', 0.11);
  }

  playHit(killed) {
    this._playTone(killed ? 1250 : 920, killed ? 1650 : 780, 0.06, 'triangle', 0.16);
  }

  playUpgrade() {
    this._playTone(440, 660, 0.14, 'triangle', 0.15);
  }

  playPulse() {
    this._playTone(260, 65, 0.35, 'sawtooth', 0.18);
  }

  playWaveClear() {
    this._playTone(523, 659, 0.14, 'sine', 0.12);
    this._playTone(659, 784, 0.18, 'sine', 0.13, 0.12);
    this._playTone(784, 1046, 0.24, 'sine', 0.14, 0.28);
  }

  handleEvents(events) {
    if (this.muted || !events || events.length === 0) return;
    this._ensureContext();
    if (!this.ctx) return;

    for (const ev of events) {
      switch (ev.type) {
        case 'FIRE':
          this.playFire();
          break;
        case 'HIT':
          this.playHit(ev.killed);
          break;
        case 'DRY_FIRE':
          this._playTone(210, 170, 0.05, 'square', 0.08);
          break;
        case 'AMMO_PICKUP':
          this._playTone(520, 880, 0.12, 'sine', 0.14);
          break;
        case 'PULSE':
          this.playPulse();
          break;
        case 'UPGRADE':
          this.playUpgrade();
          break;
        case 'BEACON_DAMAGED':
          this._playTone(150, 110, 0.22, 'square', 0.16);
          break;
        case 'WAVE_START':
          this._playTone(330, 495, 0.25, 'sine', 0.14);
          break;
        case 'WAVE_BREAK':
          this.playWaveClear();
          break;
        case 'VICTORY':
          this._playTone(523, 784, 0.45, 'triangle', 0.18);
          break;
        case 'DEFEAT':
          this._playTone(220, 90, 0.5, 'triangle', 0.18);
          break;
        default:
          break;
      }
    }
  }

  // --- BEGIN AI GENERATED: Google Gemini ---
  _playTone(startFreq, endFreq, duration, type, gainPeak, delay = 0) {
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }
  // --- END AI GENERATED ---
}
