import { MoundMap } from './MoundMap.js';

export class GameEngine {
  constructor() {
    this.map = new MoundMap();
    this.reset();
  }

  reset() {
    this.time = 0;
    this.timeScale = 1.0;
    this.status = 'PLAYING';

    this.beacon = {
      hp: 100,
      maxHp: 100
    };

    this.player = {
      angle: 0,
      x: 0,
      y: this.map.summitHeight,
      z: 4.4,
      speed: 6.0,
      isMoving: false,
      ammo: 40,
      maxAmmo: 60,
      points: 0,
      fireCooldown: 0,
      fireInterval: 0.22,
      damage: 35,
      aimDir: { x: 0, y: -0.22, z: -1 }
    };

    this.projectiles = [];
    this.zombies = [];
    this._nextEntityId = 1;
    this._spawnSlice1Targets();
  }

  _spawnSlice1Targets() {
    const sampleNodes = [3, 7, 18, 22, 33, 38];
    for (const idx of sampleNodes) {
      const node = this.map.spiralNodes[idx];
      if (!node) continue;
      this.zombies.push({
        id: this._nextEntityId++,
        type: 'walker',
        x: node.x,
        y: node.y,
        z: node.z,
        hp: 70,
        maxHp: 70,
        radius: 0.65
      });
    }
  }

  setAimDirection(dx, dy, dz) {
    const len = Math.hypot(dx, dy, dz) || 1;
    this.player.aimDir = { x: dx / len, y: dy / len, z: dz / len };
  }

  tryFire() {
    if (this.status !== 'PLAYING') return false;
    if (this.player.fireCooldown > 0 || this.player.ammo <= 0) return false;

    this.player.ammo -= 1;
    this.player.fireCooldown = this.player.fireInterval;

    const speed = 40.0;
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

    return true;
  }

  update(rawDt, input = { strafe: 0, forward: 0 }) {
    if (this.status !== 'PLAYING') return;
    const dt = Math.min(rawDt, 0.05) * this.timeScale;
    this.time += dt;

    this._updatePlayer(dt, input);
    this._updateProjectiles(dt);
  }

  _updatePlayer(dt, input) {
    if (this.player.fireCooldown > 0) {
      this.player.fireCooldown = Math.max(0, this.player.fireCooldown - dt);
    }

    const fx = this.player.aimDir.x;
    const fz = this.player.aimDir.z;
    const fLen = Math.hypot(fx, fz) || 1;
    const fwdX = fx / fLen;
    const fwdZ = fz / fLen;
    const rightX = -fwdZ;
    const rightZ = fwdX;

    let wishX = rightX * (input.strafe || 0) + fwdX * (input.forward || 0);
    let wishZ = rightZ * (input.strafe || 0) + fwdZ * (input.forward || 0);
    const wishLen = Math.hypot(wishX, wishZ);

    if (wishLen > 0.001) {
      wishX /= wishLen;
      wishZ /= wishLen;
      this.player.isMoving = true;
    } else {
      this.player.isMoving = false;
    }

    this.player.x += wishX * this.player.speed * dt;
    this.player.z += wishZ * this.player.speed * dt;

    const minRadius = this.map.beaconRadius + 0.6;
    const maxRadius = this.map.summitRadius - 0.65;
    const r = Math.hypot(this.player.x, this.player.z);

    if (r > maxRadius) {
      this.player.x = (this.player.x / r) * maxRadius;
      this.player.z = (this.player.z / r) * maxRadius;
    } else if (r < minRadius) {
      if (r > 0.0001) {
        this.player.x = (this.player.x / r) * minRadius;
        this.player.z = (this.player.z / r) * minRadius;
      } else {
        this.player.z = minRadius;
      }
    }

    this.player.y = this.map.getHeight(this.player.x, this.player.z);
    this.player.angle = Math.atan2(this.player.z, this.player.x);
  }

  _updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.life -= dt;

      let hit = false;

      for (let j = this.zombies.length - 1; j >= 0; j--) {
        const z = this.zombies[j];
        const horizDist = Math.hypot(p.x - z.x, p.z - z.z);
        const vertDist = Math.abs(p.y - (z.y + 0.9));
        if (horizDist <= z.radius + 0.25 && vertDist <= 1.1) {
          z.hp -= p.damage;
          hit = true;
          if (z.hp <= 0) {
            this.zombies.splice(j, 1);
            this.player.points += 25;
          }
          break;
        }
      }

      const groundY = this.map.getHeight(p.x, p.z);
      if (hit || p.y <= groundY || p.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }
  }
}
