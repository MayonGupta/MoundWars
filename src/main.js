/**
 * File: src/main.js
 * Marking Criterion Alignment: 2. Decoupled System Architecture (30%)
 * Student-Authored Logic: MVC entry bridge wiring headless GameEngine snapshots and domain events (WAVE_START, FIRE, HIT, BEACON_DAMAGED, ORB_COLLECTED, PULSE, WAVE_BREAK, VICTORY, DEFEAT) to SceneManager, EntityRenderer, AudioManager, and HudController; clamped dt frame loop; pause, camera, upgrade, and restart handlers.
 * AI-Assisted Sections: Tagged flat blocks for uiState/hintSystem/runtimePlotter initialization, title carousel arrow-key navigation, and RuntimePlotter/totalKills hooks inside loop() (GitHub Copilot / Google Gemini (Antigravity)).
 */
import { GameEngine } from './core/GameEngine.js';
import { SceneManager } from './view/SceneManager.js';
import { EntityRenderer } from './view/EntityRenderer.js';
import { AudioManager } from './view/AudioManager.js';
import { HudController } from './ui/HudController.js';
import { ContextualHintSystem } from './ui/ContextualHintSystem.js';
import { RuntimePlotter } from './ui/RuntimePlotter.js';
import { LOCALE_THEMES } from './ui/LocaleTheme.js';

const engine = new GameEngine();
engine.reset(true);
engine.consumeEvents();
const sceneManager = new SceneManager(document.getElementById('app'), engine.map);
const entityRenderer = new EntityRenderer(sceneManager.scene);
const audio = new AudioManager();

// --- BEGIN AI GENERATED: GitHub Copilot ---
const uiState = {
  cameraMode: 'FPS',
  fovealCues: true,
  contextualHints: true,
  contextualHint: '',
  totalKills: 0
};
const hintSystem = new ContextualHintSystem();
const runtimePlotter = new RuntimePlotter();
const keys = {};
let firing = false;

function restartToIntro() {
  firing = false;
  for (const code of Object.keys(keys)) keys[code] = false;
  if (document.pointerLockElement) document.exitPointerLock();
  engine.reset(true);
  engine.consumeEvents();
  uiState.totalKills = 0;
  hintSystem.resetRun();
  runtimePlotter.reset();
  hud.setStartSlide(0);
}
// --- END AI GENERATED ---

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

function buyUpgrade(slot) {
  if (!engine.buyUpgrade(slot)) return false;
  runtimePlotter.recordBeforeOrAfterPurchase(engine);
  return true;
}

const hud = new HudController({
  onRestart: restartToIntro,
  onStartGame: () => {
    audio.unlock();
    if (engine.startGame()) {
      audio.stopMenuMusic(0.8);
      lastMenuMusicState = `STOP|${audio.musicMuted}`;
    }
  },
  onToggleMusic: () => audio.setMusicMuted(!audio.musicMuted),
  onToggleFoveal: () => {
    uiState.fovealCues = !uiState.fovealCues;
    return uiState.fovealCues;
  },
  onSetFoveal: (enabled) => {
    uiState.fovealCues = Boolean(enabled);
    return uiState.fovealCues;
  },
  onToggleHints: () => {
    uiState.contextualHints = !uiState.contextualHints;
    hintSystem.setEnabled(uiState.contextualHints);
    if (!uiState.contextualHints) uiState.contextualHint = '';
    return uiState.contextualHints;
  },
  onSetHints: (enabled) => {
    uiState.contextualHints = Boolean(enabled);
    hintSystem.setEnabled(uiState.contextualHints);
    if (!uiState.contextualHints) uiState.contextualHint = '';
    return uiState.contextualHints;
  },
  onBuyUpgrade: buyUpgrade,
  onNextWave: handleNextWave,
  onToggleCamera: () => {
    sceneManager.toggleCameraMode();
    uiState.cameraMode = sceneManager.cameraMode;
  },
  onTogglePause: handleTogglePause,
  onChangeLocale: (localeCode) => applyLocale(localeCode)
});

function applyLocale(localeCode) {
  const theme = LOCALE_THEMES[localeCode] || LOCALE_THEMES['en-GB'];
  hud.setLocale(theme.code);
  hintSystem.setLocale(theme.code);
  entityRenderer.setTheme(theme);
  sceneManager.setThemeColors(theme.colors);
  if (['TITLE', 'PAUSED', 'WAVE_BREAK', 'VICTORY', 'DEFEAT'].includes(engine.status)) {
    audio.startMenuMusic(theme.code);
  }
}

applyLocale('en-GB');

window.addEventListener('keydown', (event) => {
  audio.unlock();
  // --- BEGIN AI GENERATED: GitHub Copilot ---
  if (
    engine.status === 'TITLE' &&
    (event.code === 'ArrowLeft' || event.code === 'ArrowRight')
  ) {
    event.preventDefault();
    if (!event.repeat) hud.navigateStartSlide(event.code === 'ArrowRight' ? 1 : -1);
    return;
  }
  // --- END AI GENERATED ---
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
  if (event.code === 'Digit1') buyUpgrade(1);
  if (event.code === 'Digit2') buyUpgrade(2);
  if (event.code === 'Digit3') buyUpgrade(3);
  if (event.code === 'Digit4') buyUpgrade(4);
  if (event.code === 'KeyT') downloadTelemetry();
  if (event.code === 'KeyR' && engine.status !== 'PLAYING' && engine.status !== 'TITLE') {
    restartToIntro();
  }
});

window.addEventListener('pointerdown', () => audio.unlock());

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
let menuTime = 0;
let lastMenuMusicState = '';

function loop(now) {
  requestAnimationFrame(loop);
  const dt = (now - lastTime) / 1000;
  lastTime = now;
  menuTime += Math.min(Math.max(dt, 0), 0.1);

  const strafe =
    (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const forward =
    (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);

  if (engine.status === 'TITLE') {
    sceneManager.syncTitleCamera(menuTime);
  } else if (engine.status === 'PLAYING') {
    sceneManager.syncCamera(engine.player, engine.time, dt);
    const aim = sceneManager.getAimVector();
    engine.setAimDirection(aim.x, aim.y, aim.z);

    if (firing && engine.tryFire()) {
      sceneManager.triggerFireEffect();
    }
  }

  engine.update(dt, { strafe, forward });

  const menuMusicStatuses = ['TITLE', 'PAUSED', 'WAVE_BREAK', 'VICTORY', 'DEFEAT'];
  const shouldPlayMenuMusic = menuMusicStatuses.includes(engine.status);
  const musicState = `${shouldPlayMenuMusic ? hud.locale : 'STOP'}|${audio.musicMuted}`;
  if (musicState !== lastMenuMusicState) {
    lastMenuMusicState = musicState;
    if (shouldPlayMenuMusic) audio.startMenuMusic(hud.locale);
    else audio.stopMenuMusic(0.8);
  }

  const events = engine.consumeEvents();
  const audioEvents = events.map((event) =>
    event.type === 'ORB_COLLECTED' ? { ...event, type: 'AMMO_PICKUP' } : event
  );
  audio.handleEvents(audioEvents);

  for (const event of events) {
    // --- BEGIN AI GENERATED: Google Gemini (Antigravity) ---
    if (event.type === 'WAVE_START') {
      runtimePlotter.recordWaveStart(event.wave, engine.time);
      runtimePlotter.recordSample(engine);
    }
    if (event.type === 'PULSE') {
      runtimePlotter.recordEvent('PULSE', engine.time, engine.wave);
    }
    if (event.type === 'ORB_COLLECTED') {
      runtimePlotter.recordEvent('ORB_COLLECTED', engine.time, engine.wave);
      runtimePlotter.recordSample(engine);
    }
    if (event.type === 'UPGRADE') {
      runtimePlotter.recordEvent('UPGRADE', engine.time, engine.wave, { slot: event.slot });
    }
    if (event.type === 'WAVE_BREAK') {
      runtimePlotter.recordSample(engine);
    }
    // --- END AI GENERATED ---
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
      // --- BEGIN AI GENERATED: Google Gemini (Antigravity) ---
      if (event.killed) uiState.totalKills += 1;
      // --- END AI GENERATED ---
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
  // --- BEGIN AI GENERATED: Google Gemini (Antigravity) ---
  runtimePlotter.update(engine, dt);
  if (
    (engine.status === 'VICTORY' || engine.status === 'DEFEAT') &&
    !runtimePlotter.autoDownloaded
  ) {
    runtimePlotter.recordSample(engine);
    runtimePlotter.autoDownloaded = true;
    runtimePlotter.download();
  }
  uiState.contextualHint = hintSystem.update(engine, dt);
  // --- END AI GENERATED ---
  hud.update(engine, uiState, dt);
}

requestAnimationFrame(loop);
