/**
 * File: src/view/SceneManager.js
 * Marking Criterion Alignment: 2. Decoupled System Architecture (30%), 4. Multimedia & UI/UX Integration (20%)
 * Student-Authored Logic: Read-only camera/theme integration bridging GameEngine mound heightfield and player coordinates into Three.js FPS/overhead views.
 * AI-Assisted Sections: Entire Three.js scene, lighting, terrain mesh, campus surroundings, and FPS blaster mesh builder enclosed in a single flat Google Gemini block.
 */
// --- BEGIN AI GENERATED: Gemini ---
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

export class SceneManager {
  constructor(container, moundMap) {
    this.map = moundMap;
    this.cameraMode = 'FPS';
    this.highContrast = false;
    this.themeColors = { accentHex: 0xa855f7 };
    this.recoilAmount = 0;
    this.muzzleFlashTimer = 0;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1b2434);
    this.scene.fog = new THREE.FogExp2(0x1b2434, 0.0075);

    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 260);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    container.appendChild(this.renderer.domElement);

    this.controls = new PointerLockControls(this.camera, document.body);
    this.scene.add(this.controls.object);

    this._setupLighting();
    this._buildMoundTerrain();
    this._buildSpiralPaths();
    this._buildSummitParapet();
    this._buildBeacon();
    this._buildFirstPersonBlaster();
    this._buildCampusSurroundings();

    window.addEventListener('resize', () => this._onResize());
  }

  _setupLighting() {
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x2f3e2b, 1.0);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.2);
    dirLight.position.set(35, 55, 28);
    dirLight.castShadow = true;
    this.scene.add(dirLight);
  }

  _buildMoundTerrain() {
    const size = 180;
    const segments = 140;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    this.terrainGeo = geo;
    this._paintTerrainColors(false);

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.05
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  _paintTerrainColors(highContrast) {
    const pos = this.terrainGeo.attributes.position;
    const colors = [];

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = this.map.getHeight(x, z);
      pos.setY(i, y);

      const r = Math.hypot(x, z);
      if (highContrast) {
        if (r <= this.map.summitRadius) {
          colors.push(0.22, 0.25, 0.32);
        } else {
          colors.push(0.08, 0.10, 0.15);
        }
      } else if (r <= this.map.summitRadius) {
        colors.push(0.42, 0.44, 0.48);
      } else if (r < this.map.baseRadius) {
        const slopeTint = 0.24 + (y / this.map.summitHeight) * 0.14;
        colors.push(0.20, slopeTint + 0.18, 0.16);
      } else {
        colors.push(0.16, 0.27, 0.15);
      }
    }

    this.terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    this.terrainGeo.computeVertexNormals();
  }

  _buildSpiralPaths() {
    this.pathMat = new THREE.MeshStandardMaterial({
      color: 0x9c8b75,
      roughness: 0.9
    });
    const nodeGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.18, 12);

    for (const node of this.map.spiralNodes) {
      const disc = new THREE.Mesh(nodeGeo, this.pathMat);
      disc.position.set(node.x, node.y + 0.06, node.z);
      disc.receiveShadow = true;
      this.scene.add(disc);
    }
  }

  setHighContrast(enabled) {
    this.highContrast = enabled;
    this._paintTerrainColors(enabled);
    this.pathMat.color.setHex(enabled ? 0x38bdf8 : 0x9c8b75);
    this.scene.background.setHex(enabled ? 0x05070c : 0x1b2434);
    this.scene.fog.color.setHex(enabled ? 0x05070c : 0x1b2434);
  }

  setThemeColors(colors) {
    this.themeColors = { ...this.themeColors, ...colors };
    const applyAccent = (object) => {
      if (!object.isMesh || !object.material) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material.userData?.isThemeAccent) continue;
        if (material.color) material.color.setHex(this.themeColors.accentHex);
        if (material.emissive) material.emissive.setHex(this.themeColors.accentHex);
      }
    };

    this.scene.traverse(applyAccent);
    this.blasterGroup.traverse(applyAccent);
    this.beaconLight.color.setHex(this.themeColors.accentHex);
  }

  _buildSummitParapet() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x525660, roughness: 0.8 });
    const count = 28;
    const r = this.map.summitRadius - 0.2;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.42), stoneMat);
      block.position.set(Math.cos(angle) * r, this.map.summitHeight + 0.3, Math.sin(angle) * r);
      block.rotation.y = -angle + Math.PI / 2;
      this.scene.add(block);
    }

    const outerRingGeo = new THREE.RingGeometry(
      this.map.summitRadius - 0.55,
      this.map.summitRadius - 0.42,
      64
    );
    outerRingGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: this.themeColors.accentHex,
      side: THREE.DoubleSide
    });
    ringMat.userData.isThemeAccent = true;
    const outerTrack = new THREE.Mesh(outerRingGeo, ringMat);
    outerTrack.position.y = this.map.summitHeight + 0.03;
    this.scene.add(outerTrack);

    const innerRingGeo = new THREE.RingGeometry(
      this.map.beaconRadius + 0.42,
      this.map.beaconRadius + 0.54,
      48
    );
    innerRingGeo.rotateX(-Math.PI / 2);
    const innerTrack = new THREE.Mesh(innerRingGeo, ringMat);
    innerTrack.position.y = this.map.summitHeight + 0.03;
    this.scene.add(innerTrack);
  }

  _buildBeacon() {
    const baseY = this.map.summitHeight;

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.7, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x1b1426, roughness: 0.4 })
    );
    base.position.y = baseY + 0.35;
    this.scene.add(base);

    const coreMat = new THREE.MeshBasicMaterial({ color: this.themeColors.accentHex });
    coreMat.userData.isThemeAccent = true;
    this.beaconCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), coreMat);
    this.beaconCore.position.y = baseY + 1.45;
    this.scene.add(this.beaconCore);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.5, 1.5),
      new THREE.MeshPhysicalMaterial({
        color: 0xe9d5ff,
        transparent: true,
        opacity: 0.32,
        roughness: 0.1
      })
    );
    glass.position.y = baseY + 1.45;
    this.scene.add(glass);

    const beamMat = new THREE.MeshBasicMaterial({
      color: this.themeColors.accentHex,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide
    });
    beamMat.userData.isThemeAccent = true;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 75, 16, 1, true),
      beamMat
    );
    beam.position.y = baseY + 38;
    this.scene.add(beam);

    this.beaconLight = new THREE.PointLight(this.themeColors.accentHex, 2.2, 20);
    this.beaconLight.position.y = baseY + 2.2;
    this.scene.add(this.beaconLight);
  }

  _buildFirstPersonBlaster() {
    this.blasterGroup = new THREE.Group();
    this.blasterRestPos = new THREE.Vector3(0.30, -0.26, -0.52);
    this.blasterGroup.position.copy(this.blasterRestPos);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      roughness: 0.35,
      metalness: 0.7
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.3,
      metalness: 0.85
    });
    const glowMat = new THREE.MeshBasicMaterial({ color: this.themeColors.accentHex });
    glowMat.userData.isThemeAccent = true;

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.44), bodyMat);
    this.blasterGroup.add(receiver);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.36, 12), trimMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.035, -0.26);
    this.blasterGroup.add(barrel);

    const underRail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.28), bodyMat);
    underRail.position.set(0, -0.025, -0.22);
    this.blasterGroup.add(underRail);

    const coreCrystal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.18), glowMat);
    coreCrystal.position.set(0, 0.072, -0.04);
    this.blasterGroup.add(coreCrystal);

    for (const zOff of [-0.18, -0.28, -0.37]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.007, 8, 16), glowMat);
      coil.position.set(0, 0.035, zOff);
      this.blasterGroup.add(coil);
    }

    const muzzleFlashMat = new THREE.MeshBasicMaterial({
      color: this.themeColors.accentHex,
      transparent: true,
      opacity: 0.9
    });
    muzzleFlashMat.userData.isThemeAccent = true;
    this.muzzleFlash = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), muzzleFlashMat);
    this.muzzleFlash.position.set(0, 0.035, -0.47);
    this.muzzleFlash.visible = false;
    this.blasterGroup.add(this.muzzleFlash);

    this.camera.add(this.blasterGroup);
  }

  _buildCampusSurroundings() {
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x5c636e,
      roughness: 0.92,
      side: THREE.DoubleSide
    });

    const ringRoadGeo = new THREE.RingGeometry(26.4, 32.8, 72);
    ringRoadGeo.rotateX(-Math.PI / 2);
    const ringRoad = new THREE.Mesh(ringRoadGeo, roadMat);
    ringRoad.position.y = 0.04;
    ringRoad.receiveShadow = true;
    this.scene.add(ringRoad);

    const dashGeo = new THREE.RingGeometry(29.52, 29.68, 72);
    dashGeo.rotateX(-Math.PI / 2);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1, side: THREE.DoubleSide });
    const dashLine = new THREE.Mesh(dashGeo, dashMat);
    dashLine.position.y = 0.05;
    this.scene.add(dashLine);

    const westSpur = new THREE.Mesh(new THREE.PlaneGeometry(14, 6.5), roadMat);
    westSpur.rotation.x = -Math.PI / 2;
    westSpur.position.set(-36, 0.04, 0);
    this.scene.add(westSpur);

    const eastSpur = new THREE.Mesh(new THREE.PlaneGeometry(16, 5.5), roadMat);
    eastSpur.rotation.x = -Math.PI / 2;
    eastSpur.position.set(38, 0.04, -4);
    this.scene.add(eastSpur);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = 33.4;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 8), poleMat);
      pole.position.set(Math.cos(a) * r, 1.3, Math.sin(a) * r);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), bulbMat);
      bulb.position.set(Math.cos(a) * r, 2.65, Math.sin(a) * r);
      this.scene.add(pole, bulb);
    }

    this._buildJosephineButlerBuilding();
    this._buildStudentAccommodation();
  }

  _buildJosephineButlerBuilding() {
    const jbGroup = new THREE.Group();
    jbGroup.position.set(-43, 0, 0);

    const brickMat = new THREE.MeshStandardMaterial({ color: 0x8b4534, roughness: 0.85 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xe7e0d0, roughness: 0.75 });
    const windowMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.6 });
    const greenRoofMat = new THREE.MeshStandardMaterial({ color: 0x527338, roughness: 0.95 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });

    const wings = [
      { z: -9.5, rotY: 0.18, width: 12, depth: 17 },
      { z: 9.5, rotY: -0.18, width: 12, depth: 17 }
    ];

    for (const w of wings) {
      const wing = new THREE.Group();
      wing.position.set(0, 0, w.z);
      wing.rotation.y = w.rotY;

      const lower = new THREE.Mesh(new THREE.BoxGeometry(w.width, 3.2, w.depth), brickMat);
      lower.position.y = 1.6;
      wing.add(lower);

      const upper = new THREE.Mesh(new THREE.BoxGeometry(w.width + 0.3, 3.0, w.depth + 0.3), creamMat);
      upper.position.y = 4.7;
      wing.add(upper);

      const glassBand = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.5, w.depth - 2.2), windowMat);
      glassBand.position.set(w.width / 2 + 0.12, 4.7, 0);
      wing.add(glassBand);

      const fascia = new THREE.Mesh(new THREE.BoxGeometry(w.width + 0.9, 0.45, w.depth + 0.9), trimMat);
      fascia.position.y = 6.4;
      wing.add(fascia);

      const sedumRoof = new THREE.Mesh(
        new THREE.BoxGeometry(w.width + 0.2, 0.35, w.depth + 0.2),
        greenRoofMat
      );
      sedumRoof.position.y = 6.72;
      wing.add(sedumRoof);
      jbGroup.add(wing);
    }

    const atrium = new THREE.Mesh(new THREE.BoxGeometry(9, 5.6, 5.5), windowMat);
    atrium.position.set(1.0, 2.8, 0);
    jbGroup.add(atrium);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 7.2), trimMat);
    canopy.position.set(6.8, 3.1, 0);
    jbGroup.add(canopy);

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 1024;
    signCanvas.height = 256;
    const ctx = signCanvas.getContext('2d');

    ctx.fillStyle = '#3b0764';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 12;
    ctx.strokeRect(12, 12, 1000, 232);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JOSEPHINE BUTLER', 512, 95);
    ctx.fillStyle = '#e9d5ff';
    ctx.font = 'bold 52px system-ui, -apple-system, sans-serif';
    ctx.fillText('COLLEGE', 512, 175);

    const signTex = new THREE.CanvasTexture(signCanvas);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 4.4, 17.5),
      [
        new THREE.MeshBasicMaterial({ map: signTex }),
        trimMat,
        trimMat,
        trimMat,
        trimMat,
        trimMat
      ]
    );
    signBoard.position.set(6.2, 8.6, 0);
    jbGroup.add(signBoard);

    this.scene.add(jbGroup);
  }

  _buildStudentAccommodation() {
    const brickMat = new THREE.MeshStandardMaterial({ color: 0x924a38, roughness: 0.85 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xe4dcc8, roughness: 0.8 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x333942, roughness: 0.75 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });

    const blocks = [
      { x: -16, z: -44, rotY: 0.25 },
      { x: 4, z: -46, rotY: -0.1 },
      { x: 24, z: -42, rotY: -0.45 },
      { x: 42, z: -28, rotY: -0.9 },
      { x: 48, z: -8, rotY: -1.45 },
      { x: 46, z: 14, rotY: 1.25 },
      { x: 36, z: 34, rotY: 0.75 },
      { x: 16, z: 45, rotY: 0.2 },
      { x: -8, z: 46, rotY: -0.15 },
      { x: -26, z: 40, rotY: -0.55 }
    ];

    for (const b of blocks) {
      const hall = new THREE.Group();
      hall.position.set(b.x, 0, b.z);
      hall.rotation.y = b.rotY;

      const body = new THREE.Mesh(new THREE.BoxGeometry(11.5, 7.2, 7.5), brickMat);
      body.position.y = 3.6;
      hall.add(body);

      const centerBay = new THREE.Mesh(new THREE.BoxGeometry(4.4, 7.25, 7.7), creamMat);
      centerBay.position.y = 3.62;
      hall.add(centerBay);

      for (const floorY of [1.8, 4.0, 6.0]) {
        for (const wx of [-4.0, -2.2, 0, 2.2, 4.0]) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 7.82), winMat);
          win.position.set(wx, floorY, 0);
          hall.add(win);
        }
      }

      const roof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 2.8, 4), roofMat);
      roof.position.y = 8.6;
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.05, 1.0, 0.72);
      hall.add(roof);
      this.scene.add(hall);
    }

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3525 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x264224, roughness: 0.9 });
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r = 64 + (i % 3) * 5;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 3.2, 6), trunkMat);
      trunk.position.set(Math.cos(a) * r, 1.6, Math.sin(a) * r);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6.5, 7), leafMat);
      crown.position.set(Math.cos(a) * r, 5.8, Math.sin(a) * r);
      this.scene.add(trunk, crown);
    }
  }

  triggerFireEffect() {
    this.recoilAmount = 0.09;
    this.muzzleFlashTimer = 0.065;
  }

  toggleCameraMode() {
    this.cameraMode = this.cameraMode === 'FPS' ? 'OVERHEAD' : 'FPS';
  }

  getAimVector() {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    return dir;
  }

  syncTitleCamera(elapsed) {
    const angle = elapsed * 0.075;
    this.camera.position.set(Math.sin(angle) * 50, 32, Math.cos(angle) * 50);
    this.camera.lookAt(0, this.map.summitHeight * 0.32, 0);
    this.beaconCore.rotation.y = elapsed * 1.8;
    this.blasterGroup.visible = false;
  }

  syncCamera(player, elapsed, dt = 0.016) {
    this.beaconCore.rotation.y = elapsed * 1.8;

    if (this.blasterGroup) {
      this.blasterGroup.visible = this.cameraMode === 'FPS';
      this.recoilAmount = Math.max(0, this.recoilAmount - dt * 0.65);
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
      this.muzzleFlash.visible = this.muzzleFlashTimer > 0;

      const bobX = player.isMoving ? Math.cos(elapsed * 9) * 0.012 : 0;
      const bobY = player.isMoving ? Math.abs(Math.sin(elapsed * 9)) * 0.012 : 0;

      this.blasterGroup.position.set(
        this.blasterRestPos.x + bobX,
        this.blasterRestPos.y - bobY + this.recoilAmount * 0.18,
        this.blasterRestPos.z + this.recoilAmount
      );
      this.blasterGroup.rotation.x = this.recoilAmount * 1.1;
    }

    if (this.cameraMode === 'FPS') {
      this.controls.object.position.set(player.x, player.y + 1.55, player.z);
    } else {
      this.camera.position.set(0, 44, 42);
      this.camera.lookAt(-4, 4, 0);
    }
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
// --- END AI GENERATED ---
