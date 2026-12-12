import { GameEngine } from './src/core/GameEngine.js';

const engine = new GameEngine();
console.log('Initial player pos:', engine.player.x.toFixed(2), engine.player.z.toFixed(2));
console.log('Initial targets:', engine.zombies.length);

// Aim directly at the first target and fire
const target = engine.zombies[0];
engine.setAimDirection(
  target.x - engine.player.x,
  (target.y + 0.9) - (engine.player.y + 1.55),
  target.z - engine.player.z
);

engine.tryFire();
for (let step = 0; step < 60; step++) {
  engine.update(1 / 60, { strafe: 1, forward: 0 });
}

console.log('After 1s headless sim -> Player angle:', engine.player.angle.toFixed(2), 'Ammo:', engine.player.ammo);
