/**
 * File: src/view/EntityRenderer.js
 * Marking Criterion Alignment: 2. Decoupled System Architecture (30%), 4. Multimedia & UI/UX Integration (20%)
 * Student-Authored Logic: Constructor, setTheme cultural palette/headwear material application, and sync() projection of headless GameEngine entity snapshots into Three.js transforms and health bars without mutating core state.
 * AI-Assisted Sections: Tagged flat blocks for zombie badge canvas symbols, procedural 3D voxel/turban/sash zombie rig construction (_createZombieRig), and procedural particle/shockwave mesh routines (spawnImpactSparks, spawnShockwaveEffect) (GitHub Copilot / Google Gemini).
 */
import * as THREE from 'three';
import { LOCALE_THEMES } from '../ui/LocaleTheme.js';

const DEFAULT_UK_PALETTES = LOCALE_THEMES['en-GB'].zombiePalettes;
const HIGH_CONTRAST_PALETTES = {
  walker: {
    skin: 0xfacc15,
    coat: 0x1e293b,
    trim: 0x38bdf8,
    pants: 0x0f172a,
    eye: 0x000000,
    crystal: null,
    scale: 1.0,
    headwear: 'cap'
  },
  runner: {
    skin: 0xf97316,
    coat: 0x431407,
    trim: 0x38bdf8,
    pants: 0x1c1917,
    eye: 0xffffff,
    crystal: null,
    scale: 1.0,
    headwear: 'hood'
  },
  brute: {
    skin: 0xe879f9,
    coat: 0x1e1b4b,
    trim: 0x38bdf8,
    pants: 0x090d16,
    eye: 0xffffff,
    crystal: 0x38bdf8,
    scale: 1.45,
    headwear: 'helm'
  }
};

function disposeObjectMaterials(object) {
  const materials = new Set();
  const textures = new Set();
  object.traverse((child) => {
    if (!child.material) return;
    for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
      materials.add(material);
      if (material.map) textures.add(material.map);
    }
  });
  for (const material of materials) material.dispose();
  for (const texture of textures) texture.dispose();
}

// --- BEGIN AI GENERATED: GitHub Copilot ---
const ZOMBIE_BADGE_COLORS = {
  walker: 0x38bdf8,
  runner: 0xfacc15,
  brute: 0xf43f5e
};

function drawZombieSymbol(context, type) {
  const symbols = { walker: '▲', runner: '⚡︎', brute: '🛡︎' };
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = 'bold 88px "Segoe UI Symbol", Arial, sans-serif';
  const symbol = symbols[type] || '▲';
  if (type === 'brute') {
    context.strokeStyle = '#fff';
    context.lineWidth = 3;
    context.strokeText(symbol, 64, 66);
  }
  context.fillText(symbol, 64, 66);
}
// --- END AI GENERATED ---

export class EntityRenderer {
  constructor(scene) {
    this.scene = scene;
    this.highContrast = false;
    this.zombiePalettes = DEFAULT_UK_PALETTES;
    this.themeColors = {
      accentHex: 0xa855f7,
      secondaryHex: 0x38bdf8,
      shockwaveArcHex: 0xe879f9,
      shockwaveRingHex: 0x38bdf8,
      orbCoreHex: 0x38bdf8,
      orbShellHex: 0xd946ef
    };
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
      collar: new THREE.BoxGeometry(0.52, 0.12, 0.30),
      sash: new THREE.BoxGeometry(0.51, 0.11, 0.29),
      hood: new THREE.BoxGeometry(0.50, 0.50, 0.44),
      cap: new THREE.BoxGeometry(0.50, 0.13, 0.48),
      capBrim: new THREE.BoxGeometry(0.54, 0.05, 0.42),
      helm: new THREE.BoxGeometry(0.50, 0.22, 0.48),
      pagri: new THREE.BoxGeometry(0.52, 0.22, 0.48),
      headwearBand: new THREE.BoxGeometry(0.54, 0.06, 0.50),
      cloak: new THREE.BoxGeometry(0.54, 0.60, 0.12),
      cloakHem: new THREE.BoxGeometry(0.56, 0.08, 0.14),
      speedBand: new THREE.BoxGeometry(0.24, 0.06, 0.23),
      shoulderStripe: new THREE.BoxGeometry(0.22, 0.10, 0.22),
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
      new THREE.MeshBasicMaterial({ color: this.themeColors.secondaryHex })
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

  setTheme(theme) {
    if (!theme) return;
    if (theme.colors) {
      this.themeColors = { ...this.themeColors, ...theme.colors };
      this.playerMarker.material.color.setHex(this.themeColors.secondaryHex);

      for (const orb of this.dropMeshes.values()) {
        orb.children[0].material.color.setHex(this.themeColors.orbCoreHex);
        orb.children[1].material.color.setHex(this.themeColors.orbShellHex);
      }
      for (const projectile of this.projMeshes.values()) {
        projectile.children[1].material.color.setHex(this.themeColors.accentHex);
      }
      for (const shockwave of this.shockwaves) {
        shockwave.arcMat.color.setHex(this.themeColors.shockwaveArcHex);
        shockwave.ringMat.color.setHex(this.themeColors.shockwaveRingHex);
      }
      for (const spark of this.sparks) {
        if (spark.themeColorKey) {
          spark.mesh.material.color.setHex(this.themeColors[spark.themeColorKey]);
        }
      }
    }

    if (theme.zombiePalettes) {
      this.zombiePalettes = theme.zombiePalettes;
      for (const entry of this.zombieMeshes.values()) {
        this.scene.remove(entry.root);
        disposeObjectMaterials(entry.root);
      }
      this.zombieMeshes.clear();
    }
  }

  // --- BEGIN AI GENERATED: GitHub Copilot ---
  _createZombieRig(zombie) {
    const paletteSet = this.highContrast ? HIGH_CONTRAST_PALETTES : this.zombiePalettes;
    const pal = (paletteSet || DEFAULT_UK_PALETTES)[zombie.type];
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    const bodyWidth = zombie.type === 'runner' ? 0.88 : 1;
    const bodyHeight = zombie.type === 'runner' ? 1.05 : 1;
    bodyGroup.scale.set(pal.scale * bodyWidth, pal.scale * bodyHeight, pal.scale);
    root.add(bodyGroup);

    const skinMat = new THREE.MeshStandardMaterial({ color: pal.skin, roughness: 0.75 });
    const coatMat = new THREE.MeshStandardMaterial({ color: pal.coat, roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: pal.trim,
      roughness: 0.55,
      emissive: pal.trim,
      emissiveIntensity: 0.22
    });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pal.pants, roughness: 0.85 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: pal.eye });
    const crystalMat = pal.crystal === null ? null : new THREE.MeshBasicMaterial({ color: pal.crystal });
    const flashables = [skinMat, coatMat, pantsMat];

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

    const torso = new THREE.Mesh(this.geos.torso, coatMat);
    torso.position.y = 0.33;
    torso.castShadow = true;
    torsoPivot.add(torso);

    const collar = new THREE.Mesh(this.geos.collar, trimMat);
    collar.position.set(0, 0.65, 0.02);
    torsoPivot.add(collar);

    if (zombie.type === 'walker') {
      const cloak = new THREE.Mesh(this.geos.cloak, coatMat);
      cloak.position.set(0, 0.34, -0.17);
      const cloakHem = new THREE.Mesh(this.geos.cloakHem, trimMat);
      cloakHem.position.set(0, 0.08, -0.17);
      torsoPivot.add(cloak, cloakHem);

      const scarf = new THREE.Mesh(this.geos.sash, trimMat);
      scarf.position.set(0, 0.38, 0.15);
      scarf.rotation.z = -0.45;

      const waistSash = new THREE.Mesh(this.geos.sash, trimMat);
      waistSash.position.set(0, 0.08, 0.02);
      waistSash.scale.y = 0.72;
      torsoPivot.add(scarf, waistSash);
    } else if (zombie.type === 'brute') {
      const vein1 = new THREE.Mesh(this.geos.chestVein, trimMat);
      vein1.position.set(0, 0.42, 0);
      vein1.rotation.z = 0.22;
      const vein2 = new THREE.Mesh(this.geos.chestVein, trimMat);
      vein2.position.set(0, 0.24, 0);
      vein2.rotation.z = -0.18;
      torsoPivot.add(vein1, vein2);
    }

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.89, zombie.type === 'runner' ? 0.08 : 0);
    if (zombie.type === 'runner' && pal.headwear === 'hood') {
      const hood = new THREE.Mesh(this.geos.hood, coatMat);
      hood.position.z = -0.04;
      headGroup.add(hood);
    }
    const head = new THREE.Mesh(this.geos.head, skinMat);
    head.castShadow = true;
    headGroup.add(head);

    if (pal.headwear === 'cap') {
      const cap = new THREE.Mesh(this.geos.cap, coatMat);
      cap.position.y = 0.25;
      const brim = new THREE.Mesh(this.geos.capBrim, trimMat);
      brim.position.set(0, 0.19, 0.09);
      headGroup.add(cap, brim);
    } else if (pal.headwear === 'helm') {
      const helm = new THREE.Mesh(this.geos.helm, coatMat);
      helm.position.y = 0.24;
      const brow = new THREE.Mesh(this.geos.headwearBand, trimMat);
      brow.position.set(0, 0.16, 0.02);
      headGroup.add(helm, brow);
    } else if (pal.headwear === 'pagri') {
      const pagri = new THREE.Mesh(this.geos.pagri, trimMat);
      pagri.position.y = 0.25;
      const wrap = new THREE.Mesh(this.geos.headwearBand, coatMat);
      wrap.position.set(0, 0.19, 0.02);
      headGroup.add(pagri, wrap);
    }

    const leftEye = new THREE.Mesh(this.geos.eye, eyeMat);
    leftEye.position.set(-0.11, 0.03, 0.225);
    const rightEye = new THREE.Mesh(this.geos.eye, eyeMat);
    rightEye.position.set(0.11, 0.03, 0.225);
    headGroup.add(leftEye, rightEye);
    torsoPivot.add(headGroup);

    const shoulderX = zombie.type === 'brute' ? 0.36 : 0.33;
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-shoulderX, 0.58, 0);
    const leftArm = new THREE.Mesh(this.geos.arm, coatMat);
    leftArm.position.y = -0.25;
    leftArm.castShadow = true;
    leftArmPivot.add(leftArm);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(shoulderX, 0.58, 0);
    const rightArm = new THREE.Mesh(this.geos.arm, coatMat);
    rightArm.position.y = -0.25;
    rightArm.castShadow = true;
    rightArmPivot.add(rightArm);

    if (zombie.type === 'brute' && crystalMat) {
      for (const armPivot of [leftArmPivot, rightArmPivot]) {
        const pad = new THREE.Mesh(this.geos.shoulderPad, coatMat);
        pad.position.y = 0.04;
        const spike = new THREE.Mesh(this.geos.spike, crystalMat);
        spike.position.set(0, 0.22, -0.04);
        spike.rotation.x = -0.25;
        armPivot.add(pad, spike);
      }
    }
    if (zombie.type === 'runner') {
      for (const [legPivot, armPivot] of [
        [leftLegPivot, leftArmPivot],
        [rightLegPivot, rightArmPivot]
      ]) {
        const ankleTrail = new THREE.Mesh(this.geos.speedBand, trimMat);
        ankleTrail.position.set(0, -0.52, 0);
        legPivot.add(ankleTrail);
        const shoulderTrail = new THREE.Mesh(this.geos.shoulderStripe, trimMat);
        shoulderTrail.position.set(0, 0.01, 0.04);
        armPivot.add(shoulderTrail);
      }
    }

    torsoPivot.add(leftArmPivot, rightArmPivot);
    bodyGroup.add(torsoPivot);

    const hpGroup = new THREE.Group();
    hpGroup.position.y = 1.95 * pal.scale * bodyHeight + 0.3;
    const hpBgMat = new THREE.MeshBasicMaterial({
      color: 0x090d16,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false
    });
    const hpFillMat = new THREE.MeshBasicMaterial({
      color: ZOMBIE_BADGE_COLORS[zombie.type] || 0x38bdf8,
      transparent: true,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false
    });
    const hpBg = new THREE.Mesh(this.geos.hpBg, hpBgMat);
    hpBg.position.x = 0.58;
    hpBg.scale.x = 0.92;
    hpBg.renderOrder = 10;
    const hpFill = new THREE.Mesh(this.geos.hpFill, hpFillMat);
    hpFill.position.set(0.58, 0, 0.01);
    hpFill.scale.x = 0.92;
    hpFill.renderOrder = 11;
    const symbolCanvas = document.createElement('canvas');
    symbolCanvas.width = 128;
    symbolCanvas.height = 128;
    const symbolContext = symbolCanvas.getContext('2d');
    const symbolColor = `#${(ZOMBIE_BADGE_COLORS[zombie.type] || 0x38bdf8)
      .toString(16)
      .padStart(6, '0')}`;
    symbolContext.fillStyle = symbolColor;
    symbolContext.shadowColor = symbolColor;
    symbolContext.shadowBlur = 12;
    drawZombieSymbol(symbolContext, zombie.type);
    const symbolTexture = new THREE.CanvasTexture(symbolCanvas);
    symbolTexture.colorSpace = THREE.SRGBColorSpace;
    const symbolMaterial = new THREE.SpriteMaterial({
      map: symbolTexture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
    const symbolSprite = new THREE.Sprite(symbolMaterial);
    symbolSprite.position.set(0.58, 0.2, 0.02);
    symbolSprite.scale.set(0.24, 0.24, 1);
    symbolSprite.renderOrder = 12;
    hpGroup.add(hpBg, hpFill, symbolSprite);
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
      barCenterX: 0.58,
      hpColor: ZOMBIE_BADGE_COLORS[zombie.type] || 0x38bdf8,
      flashables,
      baseColors: flashables.map((material) => material.color.getHex()),
      prevX: zombie.x,
      prevZ: zombie.z,
      heading: Math.atan2(-zombie.x, -zombie.z),
      stridePhase: Math.random() * Math.PI * 2
    };
  }
  // --- END AI GENERATED ---

  // --- BEGIN AI GENERATED: Google Gemini ---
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
      color: this.themeColors.shockwaveArcHex,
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
      color: this.themeColors.shockwaveRingHex,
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
      const themeColorKey = i % 2 === 0 ? 'shockwaveArcHex' : 'shockwaveRingHex';
      const sparkMat = new THREE.MeshBasicMaterial({ color: this.themeColors[themeColorKey] });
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
        life: 0.38,
        themeColorKey
      });
    }
  }
  // --- END AI GENERATED ---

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
      entry.hpFill.scale.x = 0.92 * hpRatio;
      entry.hpFill.position.x = entry.barCenterX - (1 - hpRatio) * 0.455;
      entry.hpFillMat.color.setHex(entry.hpColor);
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
          new THREE.MeshBasicMaterial({ color: this.themeColors.orbCoreHex })
        );
        const shell = new THREE.Mesh(
          this.geos.orbShell,
          new THREE.MeshBasicMaterial({ color: this.themeColors.orbShellHex, wireframe: true })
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
            color: this.themeColors.accentHex,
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
