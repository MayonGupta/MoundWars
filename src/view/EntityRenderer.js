// --- BEGIN AI GENERATED: Gemini ---
import * as THREE from 'three';

export class EntityRenderer {
  constructor(scene) {
    this.scene = scene;
    this.zombieMeshes = new Map();
    this.projMeshes = new Map();

    this.playerMarker = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 1.4, 12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    this.scene.add(this.playerMarker);
  }

  sync(engine, cameraMode) {
    this.playerMarker.visible = cameraMode === 'OVERHEAD';
    this.playerMarker.position.set(engine.player.x, engine.player.y + 0.8, engine.player.z);

    const activeZombies = new Set();
    for (const z of engine.zombies) {
      activeZombies.add(z.id);
      let mesh = this.zombieMeshes.get(z.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.45, 0.9, 4, 8),
          new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 })
        );
        this.scene.add(mesh);
        this.zombieMeshes.set(z.id, mesh);
      }
      mesh.position.set(z.x, z.y + 0.9, z.z);
    }
    for (const [id, mesh] of this.zombieMeshes.entries()) {
      if (!activeZombies.has(id)) {
        this.scene.remove(mesh);
        this.zombieMeshes.delete(id);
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
  }
}
// --- END AI GENERATED ---
