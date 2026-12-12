// --- BEGIN AI GENERATED: Gemini ---
import * as THREE from 'three';

const NORMAL_ZOMBIE_STYLES = {
  walker: { color: 0xef4444, scale: [1.0, 1.0, 1.0] },
  runner: { color: 0xf97316, scale: [0.82, 0.92, 0.82] },
  brute: { color: 0x7e22ce, scale: [1.45, 1.35, 1.45] }
};

const HIGH_CONTRAST_STYLES = {
  walker: { color: 0xfacc15, scale: [1.0, 1.0, 1.0] },
  runner: { color: 0xf43f5e, scale: [0.82, 0.92, 0.82] },
  brute: { color: 0xe879f9, scale: [1.45, 1.35, 1.45] }
};

export class EntityRenderer {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.zombieEntries = new Map();
    this.projMeshes = new Map();
    this.ammoMeshes = new Map();
    this.sparks = [];
    this.highContrast = false;

    this.playerMarker = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 1.4, 12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    this.scene.add(this.playerMarker);

    const pulseGeo = new THREE.RingGeometry(0.8, 1.3, 48);
    pulseGeo.rotateX(-Math.PI / 2);
    this.pulseMesh = new THREE.Mesh(
      pulseGeo,
      new THREE.MeshBasicMaterial({
        color: 0xe879f9,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide
      })
    );
    this.pulseMesh.visible = false;
    this.scene.add(this.pulseMesh);
  }

  setHighContrast(enabled) {
    this.highContrast = enabled;
  }

  spawnImpactBurst(x, y, z, killed = false) {
    const count = killed ? 10 : 5;
    const color = killed ? 0xf43f5e : 0xfef08a;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.14, 0.14),
        new THREE.MeshBasicMaterial({ color })
      );
      mesh.position.set(x, y, z);
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.5 + Math.random() * 4.5;
      this.scene.add(mesh);
      this.sparks.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 2.0 + Math.random() * 3.5,
        vz: Math.sin(angle) * speed,
        life: 0.28
      });
    }
  }

  sync(engine, cameraMode, highContrast = this.highContrast, dt = 0.016) {
    this.highContrast = highContrast;
    this.playerMarker.visible = cameraMode === 'OVERHEAD';
    this.playerMarker.position.set(engine.player.x, engine.player.y + 0.8, engine.player.z);

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      s.vy -= 12 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.mesh.scale.setScalar(Math.max(0.01, s.life / 0.28));
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.sparks.splice(i, 1);
      }
    }

    if (engine.player.pulseFlashTimer > 0) {
      const progress = 1 - engine.player.pulseFlashTimer / 0.35;
      const scale = 1 + progress * 16;
      this.pulseMesh.visible = true;
      this.pulseMesh.position.set(engine.player.x, engine.player.y + 0.25, engine.player.z);
      this.pulseMesh.scale.set(scale, 1, scale);
      this.pulseMesh.material.opacity = 0.8 * (1 - progress);
    } else {
      this.pulseMesh.visible = false;
    }

    const palette = highContrast ? HIGH_CONTRAST_STYLES : NORMAL_ZOMBIE_STYLES;

    const activeZombies = new Set();
    for (const z of engine.zombies) {
      activeZombies.add(z.id);
      let entry = this.zombieEntries.get(z.id);
      const style = palette[z.type] || palette.walker;

      if (!entry) {
        const group = new THREE.Group();

        const bodyMesh = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.45, 0.9, 4, 8),
          new THREE.MeshStandardMaterial({ color: style.color, roughness: 0.55 })
        );
        bodyMesh.scale.set(...style.scale);
        group.add(bodyMesh);

        const barBg = new THREE.Mesh(
          new THREE.PlaneGeometry(1.15, 0.16),
          new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
        );
        const barFill = new THREE.Mesh(
          new THREE.PlaneGeometry(1.08, 0.11),
          new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
        );
        barFill.position.z = 0.01;

        const hpHolder = new THREE.Group();
        hpHolder.position.y = z.type === 'brute' ? 1.55 : 1.18;
        hpHolder.add(barBg, barFill);
        group.add(hpHolder);

        this.scene.add(group);
        entry = { group, bodyMesh, hpHolder, barFill };
        this.zombieEntries.set(z.id, entry);
      }

      const heightOffset = z.type === 'brute' ? 1.2 : 0.9;
      entry.group.position.set(z.x, z.y + heightOffset, z.z);

      if (z.hitFlashTimer > 0) {
        entry.bodyMesh.material.color.setHex(0xffffff);
        entry.bodyMesh.material.emissive.setHex(0x666666);
      } else {
        entry.bodyMesh.material.color.setHex(style.color);
        entry.bodyMesh.material.emissive.setHex(0x000000);
      }

      entry.hpHolder.lookAt(this.camera.position);
      const hpRatio = Math.max(0, Math.min(1, z.hp / z.maxHp));
      entry.barFill.scale.x = Math.max(0.001, hpRatio);
      entry.barFill.position.x = -(1 - hpRatio) * 0.54;

      if (hpRatio > 0.5) {
        entry.barFill.material.color.setHex(0x22c55e);
      } else if (hpRatio > 0.25) {
        entry.barFill.material.color.setHex(0xfacc15);
      } else {
        entry.barFill.material.color.setHex(0xef4444);
      }
    }

    for (const [id, entry] of this.zombieEntries.entries()) {
      if (!activeZombies.has(id)) {
        this.scene.remove(entry.group);
        this.zombieEntries.delete(id);
      }
    }

    const activeProjs = new Set();
    for (const p of engine.projectiles) {
      activeProjs.add(p.id);
      let mesh = this.projMeshes.get(p.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xfacc15 })
        );
        this.scene.add(mesh);
        this.projMeshes.set(p.id, mesh);
      }
      mesh.position.set(p.x, p.y, p.z);
    }
    for (const [id, mesh] of this.projMeshes.entries()) {
      if (!activeProjs.has(id)) {
        this.scene.remove(mesh);
        this.projMeshes.delete(id);
      }
    }

    const activeDrops = new Set();
    for (const d of engine.ammoDrops) {
      activeDrops.add(d.id);
      let mesh = this.ammoMeshes.get(d.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.45, 0.55),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee })
        );
        this.scene.add(mesh);
        this.ammoMeshes.set(d.id, mesh);
      }
      mesh.position.set(d.x, d.y + 0.35 + Math.sin(engine.time * 4 + d.id) * 0.1, d.z);
      mesh.rotation.y = engine.time * 2.2;
    }
    for (const [id, mesh] of this.ammoMeshes.entries()) {
      if (!activeDrops.has(id)) {
        this.scene.remove(mesh);
        this.ammoMeshes.delete(id);
      }
    }
  }
}
// --- END AI GENERATED ---
