import { GameEngine } from './core/GameEngine.js';
import { SceneManager } from './view/SceneManager.js';
import { EntityRenderer } from './view/EntityRenderer.js';
import { AudioManager } from './view/AudioManager.js';
import { HudController } from './ui/HudController.js';

const engine = new GameEngine();
const sceneManager = new SceneManager(document.getElementById('app'), engine.map);
const entityRenderer = new EntityRenderer(sceneManager.scene);
const audio = new AudioManager();

const uiState = { cameraMode: 'FPS' };
const keys = {};
let firing = false;

function downloadTelemetry() {
  const csv = engine.telemetry.toCSV();
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `mound_wars_telemetry_w${engine.wave}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function handleTogglePause() {
  if (!engine.togglePause()) return;

  firing = false;
  if (engine.status === 'PAUSED' && document.pointerLockElement) {
    document.exitPointerLock();
  } else if (engine.status === 'PLAYING' && uiState.cameraMode === 'FPS') {
    sceneManager.controls.lock();
  }
}

function handleNextWave() {
  if (engine.startNextWave() && uiState.cameraMode === 'FPS') {
    sceneManager.controls.lock();
  }
}

const hud = new HudController({
  onRestart: () => {
    engine.reset();
    if (uiState.cameraMode === 'FPS') sceneManager.controls.lock();
  },
  onBuyUpgrade: (slot) => engine.buyUpgrade(slot),
  onNextWave: handleNextWave,
  onToggleCamera: () => {
    sceneManager.toggleCameraMode();
    uiState.cameraMode = sceneManager.cameraMode;
  },
  onTogglePause: handleTogglePause
});

window.addEventListener('keydown', (event) => {
  keys[event.code] = true;

  if (event.code === 'KeyP') handleTogglePause();
  if (event.code === 'KeyV') {
    sceneManager.toggleCameraMode();
    uiState.cameraMode = sceneManager.cameraMode;
  }
  if (event.code === 'Space') {
    if (engine.status === 'WAVE_BREAK') {
      handleNextWave();
    } else {
      engine.triggerBeaconPulse();
    }
  }
  if (event.code === 'Enter' && engine.status === 'WAVE_BREAK') handleNextWave();
  if (event.code === 'Digit1') engine.buyUpgrade(1);
  if (event.code === 'Digit2') engine.buyUpgrade(2);
  if (event.code === 'Digit3') engine.buyUpgrade(3);
  if (event.code === 'KeyT') downloadTelemetry();
  if (event.code === 'KeyR' && engine.status !== 'PLAYING') engine.reset();
});

window.addEventListener('keyup', (event) => {
  keys[event.code] = false;
});

window.addEventListener('mousedown', (event) => {
  if (event.button !== 0 || engine.status !== 'PLAYING') return;
  if (event.target instanceof Element && event.target.closest('button')) return;

  if (!sceneManager.controls.isLocked) {
    if (!sceneManager.renderer.domElement.contains(event.target)) return;
    if (uiState.cameraMode === 'FPS') {
      sceneManager.controls.lock();
      return;
    }
  }
  firing = true;
});

window.addEventListener('mouseup', () => {
  firing = false;
});

let lastTime = performance.now();

function loop(now) {
  requestAnimationFrame(loop);
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  const strafe =
    (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const forward =
    (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);

  if (engine.status === 'PLAYING') {
    sceneManager.syncCamera(engine.player, engine.time, dt);
    const aim = sceneManager.getAimVector();
    engine.setAimDirection(aim.x, aim.y, aim.z);

    if (firing && engine.tryFire()) {
      sceneManager.triggerFireEffect();
    }
  }

  engine.update(dt, { strafe, forward });

  const events = engine.consumeEvents();
  const audioEvents = events.map((event) =>
    event.type === 'ORB_COLLECTED' ? { ...event, type: 'AMMO_PICKUP' } : event
  );
  audio.handleEvents(audioEvents);

  for (const event of events) {
    if (event.type === 'PULSE') {
      entityRenderer.spawnShockwaveEffect(
        event.x,
        event.y,
        event.z,
        engine.player.aimDir.x,
        engine.player.aimDir.z
      );
    }
    if (event.type === 'HIT') {
      hud.triggerHitmarker(event.killed);
      entityRenderer.spawnImpactSparks(event.x, event.y, event.z, event.killed);
    }
    if (
      event.type === 'WAVE_BREAK' ||
      event.type === 'VICTORY' ||
      event.type === 'DEFEAT'
    ) {
      firing = false;
      if (document.pointerLockElement) document.exitPointerLock();
    }
  }

  entityRenderer.sync(engine, uiState.cameraMode, sceneManager.camera, dt);
  sceneManager.render();
  hud.update(engine, uiState, dt);
}

requestAnimationFrame(loop);
