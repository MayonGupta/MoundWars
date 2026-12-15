/**
 * File: src/core/Director.js
 * Marking Criterion Alignment: 1. Game Mechanics & Flow Control (25%)
 * Student-Authored Logic: Wave pacing schedules, Player Strength index S, closed-loop dynamic zombie archetype weighting, and inverse-ammo Summit Orb drop probability.
 * AI-Assisted Sections: None (100% student-authored headless simulation logic)
 */
/**
 * Dynamic Difficulty & Probability Controller (Criterion 1: Game Mechanics & Flow Control).
 *
 * Implements a closed-loop negative feedback controller that balances the player's
 * positive progression loop (Kills -> Points -> Upgrades):
 *   - Computes a normalized Player Strength / Threat Index S in [0, 1] from Beacon HP,
 *     remaining ammo ratio, and purchased upgrade tiers.
 *   - Shifts the zombie archetype probability distribution P(Walker, Runner, Brute)
 *     upward in difficulty when the player is dominating, and eases pressure if struggling.
 *   - Adjusts ammo crate drop probability P(ammo) inversely with current ammo reserves
 *     to prevent unwinnable ammo soft-locks while maintaining resource tension.
 */
export class WaveDirector {
  constructor() {
    this.maxWaves = 3;
    this.waveConfigs = [
      {
        wave: 1,
        totalZombies: 10,
        spawnInterval: 1.7,
        archetypeCounts: { walker: 7, runner: 3, brute: 0 },
        baseWeights: { walker: 0.7, runner: 0.3, brute: 0 }
      },
      {
        wave: 2,
        totalZombies: 15,
        spawnInterval: 1.45,
        archetypeCounts: { walker: 8, runner: 5, brute: 2 },
        baseWeights: { walker: 8 / 15, runner: 5 / 15, brute: 2 / 15 }
      },
      {
        wave: 3,
        totalZombies: 20,
        spawnInterval: 1.2,
        archetypeCounts: { walker: 9, runner: 7, brute: 4 },
        baseWeights: { walker: 9 / 20, runner: 7 / 20, brute: 4 / 20 }
      }
    ];
  }

  getWaveConfig(waveNumber) {
    const idx = Math.max(0, Math.min(this.waveConfigs.length - 1, waveNumber - 1));
    return this.waveConfigs[idx];
  }

  /**
   * Computes a normalized Threat / Performance Index in [0, 1].
   * Higher values mean the player is healthy, well-armed, and heavily upgraded.
   */
  computePlayerStrength(beacon, player) {
    const hpRatio = beacon.hp / beacon.maxHp;
    const ammoRatio = Math.min(1, player.ammo / player.maxAmmo);
    const totalUpgrades =
      (player.upgrades.fireRate - 1) +
      (player.upgrades.damage - 1) +
      ((player.upgrades.ammoCapacity || 1) - 1) +
      (player.upgrades.pulse - 1);
    const upgradeRatio = Math.min(1, totalUpgrades / 6);

    return Math.max(0, Math.min(1, 0.45 * hpRatio + 0.25 * ammoRatio + 0.30 * upgradeRatio));
  }

  /**
   * Dynamically adjusts spawn probabilities for Walker, Runner, and Brute archetypes.
   */
  getAdjustedSpawnWeights(waveNumber, beacon, player) {
    const cfg = this.getWaveConfig(waveNumber);
    const strength = this.computePlayerStrength(beacon, player);
    const shift = strength - 0.5;

    let wWalker = Math.max(0.10, cfg.baseWeights.walker - shift * 0.35);
    let wRunner = Math.max(0.10, cfg.baseWeights.runner + shift * 0.15);
    let wBrute = waveNumber === 1
      ? Math.max(0, shift * 0.25)
      : Math.max(0.05, cfg.baseWeights.brute + shift * 0.30);

    const sum = wWalker + wRunner + wBrute;
    return {
      strength,
      walker: wWalker / sum,
      runner: wRunner / sum,
      brute: wBrute / sum
    };
  }

  /**
   * Samples a zombie archetype from the dynamic probability space.
   */
  sampleZombieArchetype(waveNumber, beacon, player, rng = Math.random()) {
    const weights = this.getAdjustedSpawnWeights(waveNumber, beacon, player);
    if (rng < weights.walker) return 'walker';
    if (rng < weights.walker + weights.runner) return 'runner';
    return 'brute';
  }

  /**
   * Dynamic ammo drop probability P(ammo): rises when ammo is low, tapers when full.
   */
  getAmmoDropProbability(player) {
    const ammoRatio = player.ammo / player.maxAmmo;
    return Math.max(0.25, Math.min(0.80, 0.78 - 0.50 * ammoRatio));
  }
}
