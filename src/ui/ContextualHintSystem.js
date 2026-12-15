/**
 * File: src/ui/ContextualHintSystem.js
 * Marking Criterion Alignment: 4. Multimedia & UI/UX Integration (20%)
 * Student-Authored Logic: Cognitive accessibility hint state machine, 200ms evaluation interval, three domain rules (low energy, summit swarm/Beacon danger, active Brute), hysteresis re-arm thresholds, and 4s display / 6s cooldown timing.
 * AI-Assisted Sections: None (cognitive rule logic and hysteresis state machine authored and verified by student).
 */
import { LOCALE_THEMES } from './LocaleTheme.js';

const SAMPLE_INTERVAL = 0.2;
const DISPLAY_DURATION = 4;
const RULE_COOLDOWN = 6;

export class ContextualHintSystem {
  constructor() {
    this.enabled = true;
    this.locale = 'en-GB';
    this.elapsed = 0;
    this.sampleTime = 0;
    this.currentHint = '';
    this.hintRemaining = 0;
    this.activeRule = '';
    this.ruleStates = this._createRuleStates();
  }

  _createRuleStates() {
    return {
      lowEnergy: { blocked: false, cooldownUntil: 0 },
      shockwave: { blocked: false, cooldownUntil: 0 },
      brute: { blocked: false, cooldownUntil: 0 }
    };
  }

  setLocale(locale) {
    this.locale = LOCALE_THEMES[locale] ? locale : 'en-GB';
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.currentHint = '';
      this.hintRemaining = 0;
      this.activeRule = '';
    }
  }

  resetRun() {
    this.elapsed = 0;
    this.sampleTime = 0;
    this.currentHint = '';
    this.hintRemaining = 0;
    this.activeRule = '';
    this.ruleStates = this._createRuleStates();
  }

  update(engine, dt) {
    if (!this.enabled || engine.status !== 'PLAYING') {
      this.currentHint = '';
      this.hintRemaining = 0;
      this.activeRule = '';
      this.sampleTime = 0;
      return this.currentHint;
    }

    const elapsed = Math.max(0, dt);
    this.elapsed += elapsed;
    if (this.hintRemaining > 0) {
      this.hintRemaining = Math.max(0, this.hintRemaining - elapsed);
      if (this.hintRemaining === 0) {
        this.currentHint = '';
        const state = this.ruleStates[this.activeRule];
        if (state && state.blocked) state.cooldownUntil = this.elapsed + RULE_COOLDOWN;
        this.activeRule = '';
      }
    }

    // Evaluate cognitive support rules every 200ms using hysteresis thresholds so hints help without flickering or spamming.
    this.sampleTime += elapsed;
    if (this.sampleTime < SAMPLE_INTERVAL) return this.currentHint;
    this.sampleTime %= SAMPLE_INTERVAL;

    const energy = engine.player.ammo;
    const activeOrbs = engine.ammoDrops.length;
    const beaconHpRatio = engine.beacon.hp / engine.beacon.maxHp;
    const zombiesNearBeacon = engine.zombies.filter(
      (zombie) => Math.hypot(zombie.x, zombie.z) <= 6
    ).length;
    const activeBrutes = engine.zombies.filter((zombie) => zombie.type === 'brute').length;
    const shockwaveReady = engine.player.pulseCooldown <= 0;

    const conditions = {
      lowEnergy: energy <= 12 && activeOrbs > 0,
      shockwave:
        shockwaveReady && (zombiesNearBeacon >= 2 || beaconHpRatio <= 0.65),
      brute: activeBrutes >= 1
    };
    const cleared = {
      lowEnergy: energy >= 24 || activeOrbs === 0,
      shockwave:
        engine.player.pulseCooldown > 0 ||
        (zombiesNearBeacon < 2 && beaconHpRatio > 0.65),
      brute: activeBrutes === 0
    };

    // Re-arm each rule only after the player resolves the condition or state meaningfully recovers.
    for (const [rule, state] of Object.entries(this.ruleStates)) {
      if (state.blocked && cleared[rule]) {
        state.blocked = false;
        state.cooldownUntil = 0;
      }
    }

    if (this.currentHint) return this.currentHint;

    const hintText = LOCALE_THEMES[this.locale].strings.hintText;
    const hintRules = [
      ['lowEnergy', hintText.lowEnergy],
      ['shockwave', hintText.shockwave],
      ['brute', hintText.brute]
    ];
    const nextHint = hintRules.find(([rule]) => {
      const state = this.ruleStates[rule];
      return conditions[rule] && !state.blocked && this.elapsed >= state.cooldownUntil;
    });

    if (!nextHint) return this.currentHint;
    const [rule, message] = nextHint;
    this.currentHint = message;
    this.hintRemaining = DISPLAY_DURATION;
    this.activeRule = rule;
    this.ruleStates[rule].blocked = true;
    return this.currentHint;
  }
}
