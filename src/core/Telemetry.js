/**
 * File: src/core/Telemetry.js
 * Marking Criterion Alignment: 1. Game Mechanics & Flow Control (25%)
 * Student-Authored Logic: Fixed-interval headless simulation state sampler (Beacon HP, ammo, points, active zombies, dynamic Director probabilities) and CSV serializer.
 * AI-Assisted Sections: None (100% student-authored headless simulation logic)
 */
/**
 * Headless Telemetry Recorder for Runtime Resource Plots (Criterion 1 Evidence).
 * Samples simulation metrics at fixed intervals and serializes to CSV.
 */
export class TelemetryRecorder {
  constructor(sampleInterval = 1.0) {
    this.sampleInterval = sampleInterval;
    this.accumulator = 0;
    this.records = [];
  }

  reset() {
    this.accumulator = 0;
    this.records = [];
  }

  recordSample(engine, weights) {
    this.records.push({
      time: Number(engine.time.toFixed(2)),
      wave: engine.wave,
      beaconHp: engine.beacon.hp,
      ammo: engine.player.ammo,
      points: engine.player.points,
      activeZombies: engine.zombies.length,
      playerStrength: Number(weights.strength.toFixed(3)),
      pBrute: Number(weights.brute.toFixed(3)),
      pAmmoDrop: Number(engine.director.getAmmoDropProbability(engine.player).toFixed(3))
    });
  }

  update(dt, engine, weights) {
    if (this.records.length === 0) {
      this.recordSample(engine, weights);
    }
    this.accumulator += dt;
    if (this.accumulator >= this.sampleInterval) {
      this.accumulator -= this.sampleInterval;
      this.recordSample(engine, weights);
    }
  }

  toCSV() {
    const headers = [
      'time_s',
      'wave',
      'beacon_hp',
      'ammo',
      'points',
      'active_zombies',
      'player_strength_index',
      'prob_brute_spawn',
      'prob_ammo_drop'
    ];
    const rows = this.records.map((r) =>
      [
        r.time,
        r.wave,
        r.beaconHp,
        r.ammo,
        r.points,
        r.activeZombies,
        r.playerStrength,
        r.pBrute,
        r.pAmmoDrop
      ].join(',')
    );
    return [headers.join(','), ...rows].join('\n');
  }
}
