// --- BEGIN AI GENERATED: Gemini ---
import { GameEngine } from './core/GameEngine.js';
import { SceneManager } from './view/SceneManager.js';
import { EntityRenderer } from './view/EntityRenderer.js';

const engine = new GameEngine();
const sceneManager = new SceneManager(document.getElementById('app'), engine.map);
const entityRenderer = new EntityRenderer(sceneManager.scene);
const hudEl = document.getElementById('hud');

const keys = {};
let firing = false;

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyV') sceneManager.toggleCameraMode();
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

window.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  if (!sceneManager.controls.isLocked && sceneManager.cameraMode === 'FPS') {
    sceneManager.controls.lock();
    return;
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

  const strafe = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
  const forward = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);

  sceneManager.syncCamera(engine.player, engine.time, dt);
  const aim = sceneManager.getAimVector();
  engine.setAimDirection(aim.x, aim.y, aim.z);

  if (firing && engine.tryFire()) {
    sceneManager.triggerFireEffect();
  }
  engine.update(dt, { strafe, forward });

  entityRenderer.sync(engine, sceneManager.cameraMode);
  sceneManager.render();

  hudEl.innerHTML = `
    <strong>MOUND WARS (Slice 1.5)</strong><br/>
    Beacon HP: ${engine.beacon.hp}/${engine.beacon.maxHp} |
    Ammo: ${engine.player.ammo}/${engine.player.maxAmmo} |
    Points: ${engine.player.points} |
    Targets: ${engine.zombies.length} |
    View: ${sceneManager.cameraMode} (V)
  `;
}

requestAnimationFrame(loop);
// --- END AI GENERATED ---
