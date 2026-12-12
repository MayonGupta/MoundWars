// --- BEGIN AI GENERATED: Gemini ---
/**
 * Procedural Web Audio Synthesizer triggered by decoupled GameEngine events.
 * Requires zero external audio assets while providing sensory redundancy for
 * shots, hitmarkers, kills, ammo pickups, Beacon pulse, and Beacon alarms.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  handleEvents(events) {
    if (this.muted || !events || events.length === 0) return;
    this._ensureContext();
    if (!this.ctx) return;

    for (const ev of events) {
      switch (ev.type) {
        case 'FIRE':
          this._playTone(540, 160, 0.08, 'sawtooth', 0.11);
          break;
        case 'HIT':
          this._playTone(ev.killed ? 1250 : 920, ev.killed ? 1650 : 780, 0.06, 'triangle', 0.16);
          break;
        case 'DRY_FIRE':
          this._playTone(210, 170, 0.05, 'square', 0.08);
          break;
        case 'AMMO_PICKUP':
          this._playTone(520, 880, 0.12, 'sine', 0.14);
          break;
        case 'PULSE':
          this._playTone(260, 65, 0.35, 'sawtooth', 0.18);
          break;
        case 'UPGRADE':
          this._playTone(440, 660, 0.14, 'triangle', 0.15);
          break;
        case 'BEACON_DAMAGED':
          this._playTone(150, 110, 0.22, 'square', 0.16);
          break;
        case 'WAVE_START':
        case 'WAVE_BREAK':
          this._playTone(330, 495, 0.25, 'sine', 0.14);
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

  _playTone(startFreq, endFreq, duration, type, gainPeak) {
    const now = this.ctx.currentTime;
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
}
// --- END AI GENERATED ---
