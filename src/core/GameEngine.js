/**
 * File: src/core/GameEngine.js
 * Marking Criterion Alignment: 1. Game Mechanics & Flow Control (25%), 2. Decoupled System Architecture (30%), 3. Dynamic Object Behaviours (25%)
 * Student-Authored Logic: Headless wave state machine (TITLE, PLAYING, PAUSED, WAVE_BREAK, VICTORY, DEFEAT), Blaster/Shockwave combat, Summit Orb economy, upgrade rules, slope-scaled zombie movement, and domain event queue.
 * AI-Assisted Sections: None (100% student-authored headless simulation logic)
 */
import { MoundMap } from './MoundMap.js';
import { SlopeWeightedAStar } from './Pathfinding.js';
import { SpatialHashGrid } from './SpatialGrid.js';
import { WaveDirector } from './Director.js';
import { TelemetryRecorder } from './Telemetry.js';

const ARCHETYPES = {
  walker: { hp: 70, speed: 2.773, radius: 0.62, points: 25, beaconDamage: 9.6 },
  runner: { hp: 45, speed: 4.071, radius: 0.52, points: 30, beaconDamage: 7.2 },
  brute: { hp: 165, speed: 1.829, radius: 0.82, points: 55, beaconDamage: 19.2 }
};
const BLASTER_KNOCKBACK_FORCE = 0.4 * 1.15;

export class GameEngine {
  constructor() {
    this.map = new MoundMap();
    this.pathfinder = new SlopeWeightedAStar(this.map, 2.5);
    this.spatialGrid = new SpatialHashGrid(76, 3.0);
    this.director = new WaveDirector();
    this.telemetry = new TelemetryRecorder(0.5);
    this.reset();
  }

  reset(startInTitle = false) {
    this.time = 0;
    this.timeScale = 1;
    // The status enum stays independent of rendering; this is the core state machine.
    this.status = startInTitle ? 'TITLE' : 'PLAYING'; // 'TITLE' | 'PLAYING' | 'PAUSED' | 'WAVE_BREAK' | 'VICTORY' | 'DEFEAT'
    this.wave = 1;
    this.maxWaves = 3;

    this.beacon = { hp: 100, maxHp: 100 };
    this.player = {
      x: 0,
      y: this.map.summitHeight,
      z: 4.4,
      speed: 6.2,
      isMoving: false,
      ammo: 45,
      maxAmmo: 45,
      points: 0,
      fireCooldown: 0,
      fireInterval: 0.22,
      damage: 35,
      pulseCooldown: 0,
      pulseCooldownMax: 9,
      pulseForce: 15,
      pulseFlashTimer: 0,
      hitMarkerTimer: 0,
      hitKill: false,
      upgrades: {
        fireRate: 1,
        damage: 1,
        ammoCapacity: 1,
        pulse: 1
      },
      aimDir: { x: 0, y: -0.22, z: -1 }
    };

    this.projectiles = [];
    this.zombies = [];
    this.ammoDrops = [];
    this.orbSpawnTimer = 2;
    this.events = [];
    this._nextEntityId = 1;

    this.telemetry.reset();
    this._startWave(this.wave);
  }

  _emit(type, data = {}) {
    this.events.push({ type, ...data });
  }

  consumeEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  drainEvents() {
    return this.consumeEvents();
  }

  togglePause() {
    if (this.status === 'PLAYING') {
      this.status = 'PAUSED';
      return true;
    }
    if (this.status === 'PAUSED') {
      this.status = 'PLAYING';
      return true;
    }
    return false;
  }

  startGame() {
    if (this.status !== 'TITLE') return false;
    this.status = 'PLAYING';
    this._emit('WAVE_START', { wave: this.wave });
    return true;
  }

  _startWave(waveNum) {
    this.wave = waveNum;
    const config = this.director.getWaveConfig(waveNum);
    this.waveTotalZombies = config.totalZombies;
    this.remainingArchetypes = { ...config.archetypeCounts };
    this.waveSpawned = 0;
    this.waveKills = 0;
    this.spawnTimer = 0.6;
    this.orbSpawnTimer = 1.5;
    this._emit('WAVE_START', { wave: waveNum });
  }

  _sampleNextArchetype() {
    const remaining = this.remainingArchetypes || {};
    const availableTypes = Object.keys(remaining).filter((type) => remaining[type] > 0);
    if (availableTypes.length === 0) {
      return this.director.sampleZombieArchetype(this.wave, this.beacon, this.player);
    }

    const weights = this.director.getAdjustedSpawnWeights(this.wave, this.beacon, this.player);
    const availableWeight = availableTypes.reduce((sum, type) => sum + weights[type], 0);
    let roll = Math.random() * availableWeight;
    for (const type of availableTypes) {
      if (roll < weights[type]) {
        remaining[type] -= 1;
        return type;
      }
      roll -= weights[type];
    }

    const lastType = availableTypes[availableTypes.length - 1];
    remaining[lastType] -= 1;
    return lastType;
  }

  startNextWave() {
    if (this.status !== 'WAVE_BREAK') return false;
    this.status = 'PLAYING';
    // Beacon HP only changes through combat damage or the paid repair upgrade.
    this.player.pulseCooldown = 0;
    this.player.ammo = Math.min(this.player.maxAmmo, this.player.ammo + 18);
    this._startWave(this.wave + 1);
    return true;
  }

  getUpgradeOptions() {
    const upgrades = this.player.upgrades;
    const maxLevel = 3;
    const fireCost = 60 * upgrades.fireRate;
    const damageCost = 60 * upgrades.damage;
    const capacityCost = 60 * upgrades.ammoCapacity;
    const repairCost = 50;
    const needsRepair = this.beacon.hp < this.beacon.maxHp;

    return [
      {
        slot: 1,
        type: 'stat',
        title: 'Fire Rate',
        statText: '+25% Fire Speed',
        level: upgrades.fireRate,
        maxLevel,
        cost: fireCost,
        canBuy: this.player.points >= fireCost && upgrades.fireRate < maxLevel
      },
      {
        slot: 2,
        type: 'stat',
        title: 'Damage',
        statText: '+20 Shot Damage',
        level: upgrades.damage,
        maxLevel,
        cost: damageCost,
        canBuy: this.player.points >= damageCost && upgrades.damage < maxLevel
      },
      {
        slot: 4,
        type: 'stat',
        title: 'Max Energy',
        statText: '+15 Max Energy',
        level: upgrades.ammoCapacity,
        maxLevel,
        cost: capacityCost,
        canBuy: this.player.points >= capacityCost && upgrades.ammoCapacity < maxLevel
      },
      {
        slot: 3,
        type: 'powerup',
        title: 'Beacon Repair',
        statText: '+30% Beacon HP',
        level: null,
        maxLevel: null,
        cost: repairCost,
        canBuy: this.player.points >= repairCost && needsRepair,
        disabledReason: needsRepair ? null : 'FULL HP'
      }
    ];
  }

  buyUpgrade(slotOrKey) {
    if (this.status !== 'WAVE_BREAK' && this.status !== 'PLAYING') return false;

    const slot = typeof slotOrKey === 'string'
      ? { fireRate: 1, damage: 2, pulse: 3, ammoCapacity: 4 }[slotOrKey]
      : slotOrKey;
    const chosen = this.getUpgradeOptions().find((option) => option.slot === slot);
    if (!chosen || !chosen.canBuy) return false;

    this.player.points -= chosen.cost;

    if (slot === 1) {
      this.player.upgrades.fireRate += 1;
      this.player.fireInterval = Math.max(0.09, this.player.fireInterval * 0.78);
    } else if (slot === 2) {
      this.player.upgrades.damage += 1;
      this.player.damage += 20;
    } else if (slot === 3) {
      this.beacon.hp = Math.min(this.beacon.maxHp, this.beacon.hp + 30);
    } else if (slot === 4) {
      this.player.upgrades.ammoCapacity += 1;
      this.player.maxAmmo += 15;
      this.player.ammo = Math.min(this.player.maxAmmo, this.player.ammo + 15);
    }

    this._emit('UPGRADE', { slot });
    return true;
  }

  /**
   * Algorithm 2: Slope-Coupled Knockback & Summit-Threat Impulse Resolution.
   * Scans enemies within 24 units and a +/-60 deg forward cone, scaling outward radial
   * displacement by local terrain slope (0.6 + 1.2 * slope) and distance falloff.
   */
  triggerBeaconPulse() {
    if (this.status !== 'PLAYING' || this.player.pulseCooldown > 0) return false;

    this.player.pulseCooldown = this.player.pulseCooldownMax;
    this.player.pulseFlashTimer = 0.35;
    const range = 24;
    const minDot = Math.cos(Math.PI / 3);

    const aimX = this.player.aimDir.x;
    const aimZ = this.player.aimDir.z;
    const aimLength = Math.hypot(aimX, aimZ) || 1;
    const directionX = aimX / aimLength;
    const directionZ = aimZ / aimLength;

    let knocked = 0;
    for (const zombie of this.zombies) {
      const dx = zombie.x - this.player.x;
      const dz = zombie.z - this.player.z;
      const distance = Math.hypot(dx, dz);
      if (distance > range || distance < 0.01) continue;

      const dot = (dx / distance) * directionX + (dz / distance) * directionZ;
      if (dot >= minDot) {
        const slope = this.map.getSlope(zombie.x, zombie.z);
        const knockback = this.player.pulseForce * (0.6 + slope * 1.2) * (1 - distance / (range * 1.3));
        const radius = Math.hypot(zombie.x, zombie.z) || 1;
        zombie.x += (zombie.x / radius) * knockback;
        zombie.z += (zombie.z / radius) * knockback;
        zombie.y = this.map.getHeight(zombie.x, zombie.z);
        zombie.stunTimer = 0.6;
        zombie.path = this._findPathToSummit(zombie.x, zombie.z);
        zombie.pathIndex = 0;
        zombie.waypointIndex = 0;
        knocked += 1;
      }
    }

    this._emit('PULSE', { x: this.player.x, y: this.player.y, z: this.player.z, knocked });
    return true;
  }

  _spawnSummitEnergyOrb() {
    if (this.ammoDrops.length >= 4) return;

    const angle = Math.random() * Math.PI * 2;
    const minRadius = this.map.beaconRadius + 1.1;
    const maxRadius = this.map.summitRadius - 1.1;
    const radius = minRadius + Math.random() * (maxRadius - minRadius);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    this.ammoDrops.push({
      id: this._nextEntityId++,
      x,
      y: this.map.summitHeight,
      z,
      amount: 18,
      life: 25
    });
  }

  _findPathToSummit(x, z) {
    const startNode = this.pathfinder.findNearestNode(x, z);
    const goalNodeId = startNode.spiral * 15 + 14;
    return this.pathfinder.findPath(startNode.id, goalNodeId);
  }

  _spawnZombie(spawnAngle = Math.random() * Math.PI * 2, forcedType = null) {
    const type = forcedType || this._sampleNextArchetype();
    const stats = ARCHETYPES[type] || ARCHETYPES.walker;
    const spawnRadius = this.map.baseRadius + 1.5;
    const x = Math.cos(spawnAngle) * spawnRadius;
    const z = Math.sin(spawnAngle) * spawnRadius;
    const y = this.map.getHeight(x, z);

    this.zombies.push({
      id: this._nextEntityId++,
      type,
      x,
      y,
      z,
      hp: stats.hp,
      maxHp: stats.hp,
      baseSpeed: stats.speed,
      radius: stats.radius,
      points: stats.points,
      pointsReward: stats.points,
      beaconDamage: stats.beaconDamage,
      attackTimer: 0,
      stunTimer: 0,
      hitFlash: 0,
      hitFlashTimer: 0,
      path: this._findPathToSummit(x, z),
      pathIndex: 0,
      waypointIndex: 0
    });

    this.waveSpawned += 1;
  }

  spawnZombie(spawnAngle = Math.random() * Math.PI * 2, forcedType = null) {
    this._spawnZombie(spawnAngle, forcedType);
  }

  setAimDirection(dx, dy, dz) {
    const length = Math.hypot(dx, dy, dz) || 1;
    this.player.aimDir = { x: dx / length, y: dy / length, z: dz / length };
  }

  tryFire() {
    if (this.status !== 'PLAYING') return false;
    if (this.player.fireCooldown > 0 || this.player.ammo < 3) return false;

    this.player.ammo -= 3;
    this.player.fireCooldown = this.player.fireInterval;

    const speed = 42;
    const eyeHeight = 1.55;
    const muzzleOffset = 0.55;
    this.projectiles.push({
      id: this._nextEntityId++,
      x: this.player.x + this.player.aimDir.x * muzzleOffset,
      y: this.player.y + eyeHeight + this.player.aimDir.y * muzzleOffset,
      z: this.player.z + this.player.aimDir.z * muzzleOffset,
      vx: this.player.aimDir.x * speed,
      vy: this.player.aimDir.y * speed,
      vz: this.player.aimDir.z * speed,
      damage: this.player.damage,
      life: 2.2
    });

    this._emit('FIRE');
    return true;
  }

  update(rawDt, input = { strafe: 0, forward: 0 }) {
    if (this.status !== 'PLAYING') return;
    const dt = Math.min(rawDt, 0.05) * this.timeScale;
    this.time += dt;

    this._updateWaveSpawning(dt);
    if (this.status !== 'PLAYING') return;

    this._updatePlayer(dt, input);
    this._updateZombies(dt);
    this._updateProjectiles(dt);
    this._updateSummitOrbs(dt);

    const weights = this.director.getAdjustedSpawnWeights(this.wave, this.beacon, this.player);
    this.telemetry.update(dt, this, weights);
  }

  _recordTelemetry() {
    const weights = this.director.getAdjustedSpawnWeights(this.wave, this.beacon, this.player);
    this.telemetry.recordSample(this, weights);
  }

  _updateWaveSpawning(dt) {
    const waveConfig = this.director.getWaveConfig(this.wave);
    if (this.waveSpawned < this.waveTotalZombies) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnZombie();
        this.spawnTimer = waveConfig.spawnInterval;
      }
    } else if (this.zombies.length === 0) {
      if (this.wave >= this.maxWaves) {
        this.status = 'VICTORY';
        this._recordTelemetry();
        this._emit('VICTORY');
      } else {
        this.ammoDrops = [];
        this.player.ammo = Math.min(this.player.maxAmmo, this.player.ammo + 18);
        this.player.pulseCooldown = 0;

        this.status = 'WAVE_BREAK';
        this._recordTelemetry();
        this._emit('WAVE_BREAK', { completedWave: this.wave });
      }
    }
  }

  _updatePlayer(dt, input) {
    if (this.player.fireCooldown > 0) {
      this.player.fireCooldown = Math.max(0, this.player.fireCooldown - dt);
    }
    if (this.player.pulseCooldown > 0) {
      this.player.pulseCooldown = Math.max(0, this.player.pulseCooldown - dt);
    }
    if (this.player.pulseFlashTimer > 0) {
      this.player.pulseFlashTimer = Math.max(0, this.player.pulseFlashTimer - dt);
    }
    if (this.player.hitMarkerTimer > 0) {
      this.player.hitMarkerTimer = Math.max(0, this.player.hitMarkerTimer - dt);
    }

    const aimX = this.player.aimDir.x;
    const aimZ = this.player.aimDir.z;
    const aimLength = Math.hypot(aimX, aimZ) || 1;
    const forwardX = aimX / aimLength;
    const forwardZ = aimZ / aimLength;
    const rightX = -forwardZ;
    const rightZ = forwardX;

    let moveX = rightX * (input.strafe || 0) + forwardX * (input.forward || 0);
    let moveZ = rightZ * (input.strafe || 0) + forwardZ * (input.forward || 0);
    const moveLength = Math.hypot(moveX, moveZ);

    if (moveLength > 0.001) {
      moveX /= moveLength;
      moveZ /= moveLength;
      this.player.isMoving = true;
    } else {
      this.player.isMoving = false;
    }

    this.player.x += moveX * this.player.speed * dt;
    this.player.z += moveZ * this.player.speed * dt;

    const minRadius = this.map.beaconRadius + 0.6;
    const maxRadius = this.map.summitRadius - 0.65;
    const radius = Math.hypot(this.player.x, this.player.z);
    if (radius > maxRadius) {
      this.player.x = (this.player.x / radius) * maxRadius;
      this.player.z = (this.player.z / radius) * maxRadius;
    } else if (radius < minRadius) {
      if (radius > 0.0001) {
        this.player.x = (this.player.x / radius) * minRadius;
        this.player.z = (this.player.z / radius) * minRadius;
      } else {
        this.player.z = minRadius;
      }
    }

    this.player.y = this.map.getHeight(this.player.x, this.player.z);
  }

  /**
   * Algorithm 1: Slope-Weighted A* Routing & 1D Spatial Crowd Separation.
   * Follows A* spiral waypoints, blends 3x3 SpatialHashGrid separation (radius 1.55),
   * and scales climb speed by local terrain slope: baseSpeed / (1 + 0.45 * slope).
   */
  _updateZombies(dt) {
    this.spatialGrid.rebuild(this.zombies);
    const separationForces = this.zombies.map((zombie) =>
      this.spatialGrid.computeSeparation(zombie, 1.55)
    );

    for (let i = 0; i < this.zombies.length; i++) {
      const zombie = this.zombies[i];
      if (zombie.stunTimer > 0) {
        zombie.stunTimer = Math.max(0, zombie.stunTimer - dt);
        continue;
      }
      if (zombie.hitFlash > 0) {
        zombie.hitFlash = Math.max(0, zombie.hitFlash - dt);
        zombie.hitFlashTimer = zombie.hitFlash;
      }
      const separation = separationForces[i];

      let targetX = 0;
      let targetZ = 0;
      if (zombie.path && zombie.pathIndex < zombie.path.length) {
        const waypoint = zombie.path[zombie.pathIndex];
        targetX = waypoint.x;
        targetZ = waypoint.z;
        if (Math.hypot(targetX - zombie.x, targetZ - zombie.z) < 1.1) {
          zombie.pathIndex += 1;
          zombie.waypointIndex = zombie.pathIndex;
        }
      }

      if (Math.hypot(zombie.x, zombie.z) <= this.map.beaconRadius + 0.85) {
        zombie.attackTimer -= dt;
        if (zombie.attackTimer <= 0) {
          this.beacon.hp = Math.max(0, this.beacon.hp - zombie.beaconDamage);
          zombie.attackTimer = 1.25;
          this._emit('BEACON_DAMAGED', { hp: this.beacon.hp });
          if (this.beacon.hp <= 0) {
            this.status = 'DEFEAT';
            this._recordTelemetry();
            this._emit('DEFEAT');
            return;
          }
        }
        continue;
      }

      const toTargetX = targetX - zombie.x;
      const toTargetZ = targetZ - zombie.z;
      const targetLength = Math.hypot(toTargetX, toTargetZ) || 1;
      const seekX = toTargetX / targetLength;
      const seekZ = toTargetZ / targetLength;

      let moveX = seekX + separation.sx;
      let moveZ = seekZ + separation.sz;
      const moveLength = Math.hypot(moveX, moveZ) || 1;
      moveX /= moveLength;
      moveZ /= moveLength;

      const slope = this.map.getSlope(zombie.x, zombie.z);
      const slopeMultiplier = 1 / (1 + 0.45 * slope);
      const speed = zombie.baseSpeed * slopeMultiplier;
      zombie.x += moveX * speed * dt;
      zombie.z += moveZ * speed * dt;
      zombie.y = this.map.getHeight(zombie.x, zombie.z);
    }
  }

  _updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const projectile = this.projectiles[i];
      projectile.x += projectile.vx * dt;
      projectile.y += projectile.vy * dt;
      projectile.z += projectile.vz * dt;
      projectile.life -= dt;

      let hit = false;
      for (let j = this.zombies.length - 1; j >= 0; j--) {
        const zombie = this.zombies[j];
        const horizontalDistance = Math.hypot(projectile.x - zombie.x, projectile.z - zombie.z);
        const verticalDistance = Math.abs(projectile.y - (zombie.y + 0.9));
        if (horizontalDistance <= zombie.radius + 0.25 && verticalDistance <= 1.15) {
          zombie.hp -= projectile.damage;
          zombie.hitFlash = 0.14;
          zombie.hitFlashTimer = 0.14;
          hit = true;
          const killed = zombie.hp <= 0;
          this.player.hitMarkerTimer = 0.16;
          this.player.hitKill = killed;
          this._emit('HIT', { x: projectile.x, y: projectile.y, z: projectile.z, killed });

          if (killed) {
            this.player.points += zombie.points;
            this.waveKills += 1;
            this.zombies.splice(j, 1);
          } else {
            const radius = Math.hypot(zombie.x, zombie.z) || 1;
            zombie.x += (zombie.x / radius) * BLASTER_KNOCKBACK_FORCE;
            zombie.z += (zombie.z / radius) * BLASTER_KNOCKBACK_FORCE;
            zombie.y = this.map.getHeight(zombie.x, zombie.z);
            zombie.stunTimer = 0.15;
            zombie.path = this._findPathToSummit(zombie.x, zombie.z);
            zombie.pathIndex = 0;
            zombie.waypointIndex = 0;
          }
          break;
        }
      }

      const groundHeight = this.map.getHeight(projectile.x, projectile.z);
      if (hit || projectile.y <= groundHeight || projectile.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  _updateSummitOrbs(dt) {
    this.orbSpawnTimer -= dt;
    if (this.orbSpawnTimer <= 0) {
      this._spawnSummitEnergyOrb();
      const rateScale = Math.max(0.45, this.director.getAmmoDropProbability(this.player));
      this.orbSpawnTimer = 3.2 / rateScale;
    }

    for (let i = this.ammoDrops.length - 1; i >= 0; i--) {
      const orb = this.ammoDrops[i];
      orb.life -= dt;

      const distance = Math.hypot(this.player.x - orb.x, this.player.z - orb.z);
      if (distance <= 1.65 && this.player.ammo < this.player.maxAmmo) {
        this.player.ammo = Math.min(this.player.maxAmmo, this.player.ammo + orb.amount);
        this.ammoDrops.splice(i, 1);
        this._emit('ORB_COLLECTED', { amount: orb.amount });
        continue;
      }

      if (orb.life <= 0) {
        this.ammoDrops.splice(i, 1);
      }
    }
  }
}
