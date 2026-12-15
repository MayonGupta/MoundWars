/**
 * File: test-headless.js
 * Marking Criterion Alignment: 2. Decoupled System Architecture (30%)
 * Student-Authored Logic: Node.js headless simulation test suite verifying title/pause/wave-break transitions, firing, upgrades, Beacon repair, Summit Orb pickups, and pure Shockwave physics without DOM or Three.js.
 * AI-Assisted Sections: Tagged blocks for ContextualHintSystem unit tests, configured wave/knockback checks, and Max Energy upgrade assertions (GitHub Copilot).
 */
import assert from 'node:assert/strict';
import { GameEngine } from './src/core/GameEngine.js';
import { ContextualHintSystem } from './src/ui/ContextualHintSystem.js';

const engine = new GameEngine();
console.log('Slice 4 Headless Verification Started. Wave:', engine.wave);

// --- BEGIN AI GENERATED: GitHub Copilot ---
const hintEngine = {
  status: 'PLAYING',
  wave: 1,
  player: { ammo: 12, maxAmmo: 45, pulseCooldown: 0, pulseCooldownMax: 6 },
  beacon: { hp: 100, maxHp: 100 },
  ammoDrops: [{}],
  zombies: []
};
const lowThresholdEngine = {
  ...hintEngine,
  player: { ...hintEngine.player, ammo: 13 }
};
const thresholdHints = new ContextualHintSystem();
assert.equal(thresholdHints.update(lowThresholdEngine, 0.2), '');
const hints = new ContextualHintSystem();
assert.match(hints.update(hintEngine, 0.2), /Low Blaster Energy/);
assert.equal(hints.update(hintEngine, 4), '');
assert.equal(hints.update(hintEngine, 6), '', 'A fired rule must observe its cooldown');
hintEngine.player.ammo = 24;
hints.update(hintEngine, 0.2);
hintEngine.player.ammo = 12;
assert.match(hints.update(hintEngine, 0.2), /Low Blaster Energy/, 'Clearing the condition rearms its rule');

const hindiHints = new ContextualHintSystem();
hindiHints.setLocale('hi-IN');
assert.match(hindiHints.update(hintEngine, 0.2), /ब्लास्टर ऊर्जा कम है/);

const swarmEngine = {
  status: 'PLAYING',
  wave: 1,
  player: { ammo: 45, maxAmmo: 45, pulseCooldown: 0, pulseCooldownMax: 6 },
  beacon: { hp: 100, maxHp: 100 },
  ammoDrops: [],
  zombies: [
    { type: 'walker', x: 2, z: 0 },
    { type: 'runner', x: -2, z: 0 }
  ]
};
const swarmHints = new ContextualHintSystem();
assert.match(swarmHints.update(swarmEngine, 0.2), /Press \[SPACE\]/);

const bruteHintEngine = {
  status: 'PLAYING',
  wave: 2,
  player: { ammo: 45, maxAmmo: 45, pulseCooldown: 0, pulseCooldownMax: 6 },
  beacon: { hp: 100, maxHp: 100 },
  ammoDrops: [],
  zombies: [{ type: 'brute', x: 30, z: 30 }]
};
const bruteHints = new ContextualHintSystem();
assert.match(bruteHints.update(bruteHintEngine, 0.2), /Heavy Brute \[🛡️\] approaching/);
// --- END AI GENERATED ---

const titleEngine = new GameEngine();
assert.equal(titleEngine.player.maxAmmo, 45);
assert.equal(titleEngine.player.ammo, 45);
assert.equal(titleEngine.waveTotalZombies, 10);
titleEngine.reset(true);
assert.equal(titleEngine.status, 'TITLE');
titleEngine.consumeEvents();
titleEngine.update(1);
assert.equal(titleEngine.time, 0, 'Simulation should remain paused on the title screen');
assert.equal(titleEngine.startGame(), true);
assert.equal(titleEngine.status, 'PLAYING');
assert.deepEqual(titleEngine.consumeEvents().map((event) => event.type), ['WAVE_START']);
assert.equal(titleEngine.startGame(), false, 'Starting should only work from the title state');

// --- BEGIN AI GENERATED: GitHub Copilot ---
const fireEngine = new GameEngine();
assert.equal(fireEngine.tryFire(), true);
assert.equal(fireEngine.player.ammo, 42, 'Each shot should consume three energy');
fireEngine.player.fireCooldown = 0;
fireEngine.player.ammo = 2;
assert.equal(fireEngine.tryFire(), false, 'A shot should not fire with less than three energy');

const configuredWaves = [
  { wave: 1, total: 10, interval: 1.7, walker: 7, runner: 3, brute: 0 },
  { wave: 2, total: 15, interval: 1.45, walker: 8, runner: 5, brute: 2 },
  { wave: 3, total: 20, interval: 1.2, walker: 9, runner: 7, brute: 4 }
];
for (const expected of configuredWaves) {
  const waveEngine = new GameEngine();
  waveEngine._startWave(expected.wave);
  assert.equal(waveEngine.waveTotalZombies, expected.total);
  assert.equal(waveEngine.director.getWaveConfig(expected.wave).spawnInterval, expected.interval);
  for (let i = 0; i < expected.total; i++) waveEngine._spawnZombie();
  const counts = waveEngine.zombies.reduce((result, zombie) => {
    result[zombie.type] += 1;
    return result;
  }, { walker: 0, runner: 0, brute: 0 });
  assert.deepEqual(counts, {
    walker: expected.walker,
    runner: expected.runner,
    brute: expected.brute
  });
}
const tunedZombieEngine = new GameEngine();
assert.equal(tunedZombieEngine.player.pulseCooldownMax, 9);
tunedZombieEngine.spawnZombie(0, 'walker');
assert.equal(tunedZombieEngine.zombies[0].baseSpeed, 2.773);
assert.equal(tunedZombieEngine.zombies[0].beaconDamage, 9.6);

const knockbackEngine = new GameEngine();
knockbackEngine.zombies = [];
knockbackEngine.spawnZombie(Math.PI / 2, 'walker');
const knockbackTarget = knockbackEngine.zombies[0];
knockbackTarget.x = 0;
knockbackTarget.z = -4;
knockbackTarget.y = knockbackEngine.map.getHeight(knockbackTarget.x, knockbackTarget.z);
knockbackTarget.hp = 100;
knockbackTarget.path = [{ x: 0, y: knockbackTarget.y, z: -4 }];
knockbackEngine.projectiles.push({
  x: 0,
  y: knockbackTarget.y + 0.9,
  z: -4,
  vx: 0,
  vy: 0,
  vz: 0,
  damage: 35,
  life: 1
});
knockbackEngine._updateProjectiles(1 / 60);
assert.ok(knockbackTarget.z < -4.4, 'A surviving hit should knock a zombie back down the slope');
// --- END AI GENERATED ---

engine.spawnZombie(Math.PI / 2, 'walker');
const target = engine.zombies[engine.zombies.length - 1];
target.x = 0;
target.z = -4;
target.y = engine.map.getHeight(target.x, target.z);
target.path = [{ x: target.x, y: target.y, z: target.z }];
engine.setAimDirection(
  target.x - engine.player.x,
  target.y + 0.9 - (engine.player.y + 1.55),
  target.z - engine.player.z
);

for (let i = 0; i < 60; i++) {
  if (i === 1) engine.tryFire();
  engine.update(1 / 60, { strafe: 0, forward: 0 });
}

const events = engine.drainEvents();
console.log('Emitted domain events (headless):', events.map((e) => e.type));
assert.ok(events.some((event) => event.type === 'HIT'), 'Expected a headless HIT event');

engine.timeScale = 0.75;
engine.player.points = 120;
assert.equal(engine.buyUpgrade('damage'), true);
console.log('TimeScale:', engine.timeScale, '| Upgraded Damage:', engine.player.damage);
console.log('Telemetry samples logged:', engine.telemetry.records.length);

const interWaveEngine = new GameEngine();
interWaveEngine.waveSpawned = interWaveEngine.waveTotalZombies;
interWaveEngine.update(1 / 60);
assert.equal(interWaveEngine.status, 'WAVE_BREAK');

const breakTime = interWaveEngine.time;
interWaveEngine.update(1);
assert.equal(interWaveEngine.time, breakTime, 'Simulation should pause during the armory break');

interWaveEngine.player.points = 120;
interWaveEngine.beacon.hp = 50;
assert.equal(interWaveEngine.getUpgradeOptions().length, 4);
assert.equal(interWaveEngine.buyUpgrade(2), true, 'Upgrades should be purchasable during the break');
assert.equal(interWaveEngine.buyUpgrade(3), true, 'Beacon repair should be purchasable during the break');
assert.equal(interWaveEngine.beacon.hp, 80);

// --- BEGIN AI GENERATED: GitHub Copilot ---
const capacityEngine = new GameEngine();
capacityEngine.status = 'WAVE_BREAK';
capacityEngine.player.points = 60;
assert.equal(capacityEngine.buyUpgrade('ammoCapacity'), true);
assert.equal(capacityEngine.player.maxAmmo, 60);
assert.equal(capacityEngine.player.ammo, 60, 'A Max Energy upgrade should also refill the added capacity');
// --- END AI GENERATED ---

assert.equal(interWaveEngine.startNextWave(), true);
assert.equal(interWaveEngine.status, 'PLAYING');
assert.equal(interWaveEngine.wave, 2);
assert.equal(interWaveEngine.waveTotalZombies, 15);
assert.equal(interWaveEngine.beacon.hp, 80, 'Starting a new wave should not restore Beacon HP');

const interWaveEvents = interWaveEngine.consumeEvents();
assert.ok(interWaveEvents.some((event) => event.type === 'WAVE_BREAK'));
assert.ok(interWaveEvents.some((event) => event.type === 'WAVE_START' && event.wave === 2));
console.log('Inter-wave armory and deployment checks passed.');

const pauseEngine = new GameEngine();
assert.equal(pauseEngine.togglePause(), true);
const pausedTime = pauseEngine.time;
assert.equal(pauseEngine.tryFire(), false);
pauseEngine.update(1);
assert.equal(pauseEngine.time, pausedTime, 'Simulation time should freeze while paused');
assert.equal(pauseEngine.togglePause(), true);
assert.equal(pauseEngine.status, 'PLAYING');

const orbEngine = new GameEngine();
orbEngine.player.ammo = 20;
orbEngine.orbSpawnTimer = 10;
orbEngine.ammoDrops.push({
  id: 100,
  x: orbEngine.player.x,
  y: orbEngine.player.y,
  z: orbEngine.player.z,
  amount: 18,
  life: 5
});
orbEngine.update(1 / 60);
assert.equal(orbEngine.player.ammo, 38, 'Walking over an energy orb should restore 18 energy');
assert.ok(orbEngine.consumeEvents().some((event) => event.type === 'ORB_COLLECTED'));

const pulseEngine = new GameEngine();
pulseEngine.player.ammo = 20;
pulseEngine.ammoDrops.push({
  id: 101,
  x: pulseEngine.player.x,
  y: pulseEngine.player.y,
  z: pulseEngine.player.z - 2,
  amount: 18,
  life: 5
});
assert.equal(pulseEngine.triggerBeaconPulse(), true);
assert.equal(pulseEngine.player.ammo, 20, 'Shockwave should not magnetize energy orbs');
assert.equal(pulseEngine.ammoDrops.length, 1);
console.log('Pause, energy orb, and pure shockwave checks passed.');
