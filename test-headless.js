import assert from 'node:assert/strict';
import { GameEngine } from './src/core/GameEngine.js';

const engine = new GameEngine();
console.log('Slice 4 Headless Verification Started. Wave:', engine.wave);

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
assert.equal(interWaveEngine.getUpgradeOptions().length, 3);
assert.equal(interWaveEngine.buyUpgrade(2), true, 'Upgrades should be purchasable during the break');
assert.equal(interWaveEngine.buyUpgrade(3), true, 'Beacon repair should be purchasable during the break');
assert.equal(interWaveEngine.beacon.hp, 80);
assert.equal(interWaveEngine.startNextWave(), true);
assert.equal(interWaveEngine.status, 'PLAYING');
assert.equal(interWaveEngine.wave, 2);
assert.equal(interWaveEngine.waveTotalZombies, 14);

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
  amount: 15,
  life: 5
});
orbEngine.update(1 / 60);
assert.equal(orbEngine.player.ammo, 35, 'Walking over an energy orb should restore ammo');
assert.ok(orbEngine.consumeEvents().some((event) => event.type === 'ORB_COLLECTED'));

const pulseEngine = new GameEngine();
pulseEngine.player.ammo = 20;
pulseEngine.ammoDrops.push({
  id: 101,
  x: pulseEngine.player.x,
  y: pulseEngine.player.y,
  z: pulseEngine.player.z - 2,
  amount: 15,
  life: 5
});
assert.equal(pulseEngine.triggerBeaconPulse(), true);
assert.equal(pulseEngine.player.ammo, 20, 'Shockwave should not magnetize energy orbs');
assert.equal(pulseEngine.ammoDrops.length, 1);
console.log('Pause, energy orb, and pure shockwave checks passed.');
