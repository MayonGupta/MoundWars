import * as THREE from 'three';

function disposeObjectMaterials(object) {
  const materials = new Set();
  object.traverse((child) => {
    if (!child.material) return;
    for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
      materials.add(material);
    }
  });
  for (const material of materials) material.dispose();
}

export class EntityRenderer {
  constructor(scene) {
    this.scene = scene;
    this.highContrast = false;
    this.zombieMeshes = new Map();
    this.projMeshes = new Map();
    this.dropMeshes = new Map();
    this.sparks = [];
    this.shockwaves = [];

    this.geos = {
      head: new THREE.BoxGeometry(0.46, 0.46, 0.46),
      eye: new THREE.BoxGeometry(0.09, 0.07, 0.04),
      torso: new THREE.BoxGeometry(0.48, 0.66, 0.26),
      arm: new THREE.BoxGeometry(0.18, 0.64, 0.18),
      leg: new THREE.BoxGeometry(0.20, 0.66, 0.20),
      shoulderPad: new THREE.BoxGeometry(0.26, 0.22, 0.30),
      spike: new THREE.BoxGeometry(0.10, 0.24, 0.10),
      chestVein: new THREE.BoxGeometry(0.34, 0.07, 0.28),
      hpBg: new THREE.PlaneGeometry(1.05, 0.13),
      hpFill: new THREE.PlaneGeometry(0.99, 0.08),
      projCore: new THREE.SphereGeometry(0.14, 8, 8),
      projGlow: new THREE.SphereGeometry(0.26, 8, 8),
      orbCore: new THREE.OctahedronGeometry(0.26, 0),
      orbShell: new THREE.BoxGeometry(0.48, 0.48, 0.48),
      spark: new THREE.BoxGeometry(0.11, 0.11, 0.11)
    };

    this.playerMarker = new THREE.Mesh(
      new THREE.ConeGeometry(0.6, 1.5, 12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    this.scene.add(this.playerMarker);
  }

  setHighContrast(enabled) {
    this.highContrast = enabled;
    for (const entry of this.zombieMeshes.values()) {
      this.scene.remove(entry.root);
      disposeObjectMaterials(entry.root);
    }
    this.zombieMeshes.clear();
  }

  _getArchetypePalette(type) {
    if (this.highContrast) {
      return {
        walker: {
          skin: 0xfacc15,
          shirt: 0x1e293b,
          pants: 0x0f172a,
          eye: 0x000000,
          emissiveEye: false,
          vein: null,
          scale: 1.0
        },
        runner: {
          skin: 0xf97316,
          shirt: 0x431407,
          pants: 0x1c1917,
          eye: 0xffffff,
          emissiveEye: true,
          vein: null,
          scale: 0.92
        },
        brute: {
          skin: 0xe879f9,
          shirt: 0x1e1b4b,
          pants: 0x090d16,
          eye: 0xffffff,
          emissiveEye: true,
          vein: 0x38bdf8,
          scale: 1.48
        }
      }[type];
    }

    return {
      walker: {
        skin: 0x5d8c43,
        shirt: 0x15808d,
        pants: 0x374151,
        eye: 0x111827,
        emissiveEye: false,
        vein: null,
        scale: 1.0
      },
      runner: {
        skin: 0xd97706,
        shirt: 0x78350f,
        pants: 0x451a03,
        eye: 0xfef08a,
        emissiveEye: true,
        vein: 0xf59e0b,
        scale: 0.92
      },
      brute: {
        skin: 0x261d36,
        shirt: 0x181224,
        pants: 0x120d1c,
        eye: 0xe879f9,
        emissiveEye: true,
        vein: 0xc084fc,
        scale: 1.48
      }
    }[type];
  }

  _createZombieRig(zombie) {
    const palette = this._getArchetypePalette(zombie.type);
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    bodyGroup.scale.setScalar(palette.scale);
    root.add(bodyGroup);

    const skinMat = new THREE.MeshStandardMaterial({ color: palette.skin, roughness: 0.75 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: palette.shirt, roughness: 0.85 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: palette.pants, roughness: 0.85 });
    const eyeMat = palette.emissiveEye
      ? new THREE.MeshBasicMaterial({ color: palette.eye })
      : new THREE.MeshStandardMaterial({ color: palette.eye, roughness: 0.9 });
    const flashables = [skinMat, shirtMat, pantsMat];

    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.13, 0.66, 0);
    const leftLeg = new THREE.Mesh(this.geos.leg, pantsMat);
    leftLeg.position.y = -0.33;
    leftLeg.castShadow = true;
    leftLegPivot.add(leftLeg);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.13, 0.66, 0);
    const rightLeg = new THREE.Mesh(this.geos.leg, pantsMat);
    rightLeg.position.y = -0.33;
    rightLeg.castShadow = true;
    rightLegPivot.add(rightLeg);
    bodyGroup.add(leftLegPivot, rightLegPivot);

    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.66, 0);
    if (zombie.type === 'runner') {
      torsoPivot.rotation.x = 0.34;
    } else if (zombie.type === 'brute') {
      torsoPivot.scale.set(1.25, 1.0, 1.2);
    }

    const torso = new THREE.Mesh(this.geos.torso, shirtMat);
    torso.position.y = 0.33;
    torso.castShadow = true;
    torsoPivot.add(torso);

    if (palette.vein) {
      const veinMat = new THREE.MeshBasicMaterial({ color: palette.vein });
      const vein1 = new THREE.Mesh(this.geos.chestVein, veinMat);
      vein1.position.set(0, 0.42, 0);
      vein1.rotation.z = 0.22;
      const vein2 = new THREE.Mesh(this.geos.chestVein, veinMat);
      vein2.position.set(0, 0.24, 0);
      vein2.rotation.z = -0.18;
      torsoPivot.add(vein1, vein2);
    }

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.89, zombie.type === 'runner' ? 0.08 : 0);
    const head = new THREE.Mesh(this.geos.head, skinMat);
    head.castShadow = true;
    headGroup.add(head);

    const leftEye = new THREE.Mesh(this.geos.eye, eyeMat);
    leftEye.position.set(-0.11, 0.03, 0.225);
    const rightEye = new THREE.Mesh(this.geos.eye, eyeMat);
    rightEye.position.set(0.11, 0.03, 0.225);
    headGroup.add(leftEye, rightEye);
    torsoPivot.add(headGroup);

    const shoulderX = zombie.type === 'brute' ? 0.36 : 0.33;
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-shoulderX, 0.58, 0);
    const leftArm = new THREE.Mesh(this.geos.arm, skinMat);
    leftArm.position.y = -0.25;
    leftArm.castShadow = true;
    leftArmPivot.add(leftArm);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(shoulderX, 0.58, 0);
    const rightArm = new THREE.Mesh(this.geos.arm, skinMat);
    rightArm.position.y = -0.25;
    rightArm.castShadow = true;
    rightArmPivot.add(rightArm);

    if (zombie.type === 'brute') {
      const spikeMat = new THREE.MeshBasicMaterial({ color: 0xd946ef });
      for (const armPivot of [leftArmPivot, rightArmPivot]) {
        const pad = new THREE.Mesh(this.geos.shoulderPad, shirtMat);
        pad.position.y = 0.04;
        const spike = new THREE.Mesh(this.geos.spike, spikeMat);
        spike.position.set(0, 0.22, -0.04);
        spike.rotation.x = -0.25;
        armPivot.add(pad, spike);
      }
    }

    torsoPivot.add(leftArmPivot, rightArmPivot);
    bodyGroup.add(torsoPivot);

    const hpGroup = new THREE.Group();
    hpGroup.position.y = 1.95 * palette.scale + 0.3;
    const hpBgMat = new THREE.MeshBasicMaterial({
      color: 0x090d16,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false
    });
    const hpFillMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false
    });
    const hpBg = new THREE.Mesh(this.geos.hpBg, hpBgMat);
    hpBg.renderOrder = 10;
    const hpFill = new THREE.Mesh(this.geos.hpFill, hpFillMat);
    hpFill.position.z = 0.01;
    hpFill.renderOrder = 11;
    hpGroup.add(hpBg, hpFill);
    root.add(hpGroup);

    this.scene.add(root);
    return {
      root,
      torsoPivot,
      leftLegPivot,
      rightLegPivot,
      leftArmPivot,
      rightArmPivot,
      hpGroup,
      hpFill,
      hpFillMat,
      flashables,
      baseColors: flashables.map((material) => material.color.getHex()),
      prevX: zombie.x,
      prevZ: zombie.z,
      heading: Math.atan2(-zombie.x, -zombie.z),
      stridePhase: Math.random() * Math.PI * 2
    };
  }

  spawnImpactSparks(x, y, z, isKill = false) {
    const count = isKill ? 16 : 8;
    const color = isKill ? 0xfacc15 : 0xe879f9;

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(
        this.geos.spark,
        new THREE.MeshBasicMaterial({ color })
      );
      mesh.position.set(x, y, z);
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const speed = (isKill ? 3.8 : 2.2) * (0.4 + Math.random() * 0.8);
      this.sparks.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 1.8 + Math.random() * 3,
        vz: Math.sin(angle) * speed,
        life: isKill ? 0.45 : 0.26
      });
    }
  }

  spawnShockwaveEffect(x, y, z, dirX = 0, dirZ = -1) {
    const yaw = Math.atan2(dirX, dirZ);
    const arcGeo = new THREE.RingGeometry(0.75, 1.55, 36, 1, -Math.PI / 3, (2 * Math.PI) / 3);
    arcGeo.rotateX(-Math.PI / 2);
    arcGeo.rotateY(yaw - Math.PI / 2);
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const arcMesh = new THREE.Mesh(arcGeo, arcMat);
    arcMesh.position.set(x, y + 0.35, z);
    this.scene.add(arcMesh);

    const ringGeo = new THREE.RingGeometry(0.55, 0.85, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.set(x, y + 0.3, z);
    this.scene.add(ringMesh);

    this.shockwaves.push({
      arcMesh,
      arcMat,
      ringMesh,
      ringMat,
      age: 0,
      duration: 0.42
    });

    for (let i = 0; i < 24; i++) {
      const spread = (Math.random() - 0.5) * (Math.PI * 0.66);
      const angle = yaw + spread;
      const speed = 18 + Math.random() * 12;
      const sparkMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xf0abfc : 0x38bdf8
      });
      const mesh = new THREE.Mesh(this.geos.spark, sparkMat);
      mesh.position.set(
        x + Math.sin(angle) * 0.8,
        y + 0.7 + Math.random() * 0.5,
        z + Math.cos(angle) * 0.8
      );
      this.scene.add(mesh);

      this.sparks.push({
        mesh,
        vx: Math.sin(angle) * speed,
        vy: -1.5 + Math.random() * 2.0,
        vz: Math.cos(angle) * speed,
        life: 0.38
      });
    }
  }

  sync(engine, cameraMode, camera, dt = 0.016) {
    this.playerMarker.visible = cameraMode === 'OVERHEAD';
    this.playerMarker.position.set(engine.player.x, engine.player.y + 0.85, engine.player.z);

    const activeZombies = new Set();
    for (const zombie of engine.zombies) {
      activeZombies.add(zombie.id);
      let entry = this.zombieMeshes.get(zombie.id);
      if (!entry) {
        entry = this._createZombieRig(zombie);
        this.zombieMeshes.set(zombie.id, entry);
      }

      entry.root.position.set(zombie.x, zombie.y, zombie.z);
      const dx = zombie.x - entry.prevX;
      const dz = zombie.z - entry.prevZ;
      const stepDistance = Math.hypot(dx, dz);
      entry.prevX = zombie.x;
      entry.prevZ = zombie.z;

      const targetHeading =
        stepDistance > 0.0005 ? Math.atan2(dx, dz) : Math.atan2(-zombie.x, -zombie.z);
      let headingDiff = targetHeading - entry.heading;
      while (headingDiff > Math.PI) headingDiff -= Math.PI * 2;
      while (headingDiff < -Math.PI) headingDiff += Math.PI * 2;
      entry.heading += headingDiff * Math.min(1, dt * 10);
      entry.root.rotation.y = entry.heading;

      const isAtBeacon = Math.hypot(zombie.x, zombie.z) <= engine.map.beaconRadius + 1.05;
      if (!isAtBeacon) {
        entry.stridePhase += stepDistance * (zombie.type === 'runner' ? 5.2 : 3.8);
        const swing = Math.sin(entry.stridePhase);
        entry.leftLegPivot.rotation.x = swing * 0.65;
        entry.rightLegPivot.rotation.x = -swing * 0.65;

        if (zombie.type === 'runner') {
          entry.leftArmPivot.rotation.x = -0.65 - swing * 0.75;
          entry.rightArmPivot.rotation.x = -0.65 + swing * 0.75;
        } else {
          entry.leftArmPivot.rotation.x = -Math.PI / 2.25 + swing * 0.16;
          entry.rightArmPivot.rotation.x = -Math.PI / 2.25 - swing * 0.16;
        }
      } else {
        const slam = Math.sin(engine.time * 8.5 + zombie.id);
        entry.leftLegPivot.rotation.x = 0;
        entry.rightLegPivot.rotation.x = 0;
        entry.leftArmPivot.rotation.x = -Math.PI * 0.65 + slam * 0.55;
        entry.rightArmPivot.rotation.x = -Math.PI * 0.65 + slam * 0.55;
      }

      const flashing = zombie.hitFlash > 0;
      for (let i = 0; i < entry.flashables.length; i++) {
        entry.flashables[i].color.setHex(flashing ? 0xffffff : entry.baseColors[i]);
      }

      if (camera) entry.hpGroup.lookAt(camera.position);
      const hpRatio = Math.max(0.01, Math.min(1, zombie.hp / zombie.maxHp));
      entry.hpFill.scale.x = hpRatio;
      entry.hpFill.position.x = -(1 - hpRatio) * 0.495;
      entry.hpFillMat.color.setHex(
        hpRatio > 0.55 ? 0x22c55e : hpRatio > 0.25 ? 0xfacc15 : 0xef4444
      );
    }

    for (const [id, entry] of this.zombieMeshes.entries()) {
      if (!activeZombies.has(id)) {
        this.scene.remove(entry.root);
        disposeObjectMaterials(entry.root);
        this.zombieMeshes.delete(id);
      }
    }

    const activeDrops = new Set();
    for (const drop of engine.ammoDrops) {
      activeDrops.add(drop.id);
      let orb = this.dropMeshes.get(drop.id);
      if (!orb) {
        orb = new THREE.Group();
        const core = new THREE.Mesh(
          this.geos.orbCore,
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        const shell = new THREE.Mesh(
          this.geos.orbShell,
          new THREE.MeshBasicMaterial({ color: 0xd946ef, wireframe: true })
        );
        orb.add(core, shell);
        this.scene.add(orb);
        this.dropMeshes.set(drop.id, orb);
      }
      const bob = Math.sin(engine.time * 4.2 + drop.id) * 0.14;
      orb.position.set(drop.x, drop.y + 0.65 + bob, drop.z);
      orb.rotation.y = engine.time * 2.2 + drop.id;
    }

    for (const [id, orb] of this.dropMeshes.entries()) {
      if (!activeDrops.has(id)) {
        this.scene.remove(orb);
        disposeObjectMaterials(orb);
        this.dropMeshes.delete(id);
      }
    }

    const activeProjectiles = new Set();
    for (const projectile of engine.projectiles) {
      activeProjectiles.add(projectile.id);
      let mesh = this.projMeshes.get(projectile.id);
      if (!mesh) {
        mesh = new THREE.Group();
        const core = new THREE.Mesh(
          this.geos.projCore,
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        const glow = new THREE.Mesh(
          this.geos.projGlow,
          new THREE.MeshBasicMaterial({
            color: 0xd946ef,
            transparent: true,
            opacity: 0.65
          })
        );
        mesh.add(core, glow);
        this.scene.add(mesh);
        this.projMeshes.set(projectile.id, mesh);
      }
      mesh.position.set(projectile.x, projectile.y, projectile.z);
    }

    for (const [id, mesh] of this.projMeshes.entries()) {
      if (!activeProjectiles.has(id)) {
        this.scene.remove(mesh);
        disposeObjectMaterials(mesh);
        this.projMeshes.delete(id);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const spark = this.sparks[i];
      spark.life -= dt;
      spark.vy -= 9.8 * dt;
      spark.mesh.position.x += spark.vx * dt;
      spark.mesh.position.y += spark.vy * dt;
      spark.mesh.position.z += spark.vz * dt;
      spark.mesh.scale.setScalar(Math.max(0.01, spark.life * 2.5));

      if (spark.life <= 0) {
        this.scene.remove(spark.mesh);
        spark.mesh.material.dispose();
        this.sparks.splice(i, 1);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const shockwave = this.shockwaves[i];
      shockwave.age += dt;
      const t = Math.min(1, shockwave.age / shockwave.duration);
      const ease = 1 - Math.pow(1 - t, 3);

      shockwave.arcMesh.scale.setScalar(1 + ease * 15);
      shockwave.arcMesh.position.y -= dt * 1.4;
      shockwave.arcMat.opacity = 0.9 * (1 - t);

      shockwave.ringMesh.scale.setScalar(1 + ease * 9);
      shockwave.ringMat.opacity = 0.65 * (1 - t);

      if (t >= 1) {
        this.scene.remove(shockwave.arcMesh);
        this.scene.remove(shockwave.ringMesh);
        shockwave.arcMesh.geometry.dispose();
        shockwave.arcMat.dispose();
        shockwave.ringMesh.geometry.dispose();
        shockwave.ringMat.dispose();
        this.shockwaves.splice(i, 1);
      }
    }
  }
}
