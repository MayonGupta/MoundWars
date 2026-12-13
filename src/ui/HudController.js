const ICONS = {
  shield: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  bolt: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  pulse: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M8.5 8.5a5 5 0 0 0 0 7"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M5.5 5.5a9.2 9.2 0 0 0 0 13"/><path d="M18.5 5.5a9.2 9.2 0 0 1 0 13"/></svg>',
  fireRate: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2.2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  damage: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f472b6" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg>',
  repair: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>'
};

export class HudController {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.waveEl = document.getElementById('wave-pill');
    this.vitalsEl = document.getElementById('vitals-hud');
    this.shopEl = document.getElementById('shop-modal');
    this.pauseEl = document.getElementById('pause-modal');
    this.endEl = document.getElementById('end-modal');
    this.hitmarkerEl = document.getElementById('hitmarker');
    this.viewBtn = document.getElementById('btn-view');
    this.pauseBtn = document.getElementById('btn-pause');
    this.radarCanvas = document.getElementById('radar');
    this.radarCtx = this.radarCanvas.getContext('2d');
    this.hitTimer = 0;
    this._lastShopKey = '';
    this._lastPauseKey = '';
    this._lastEndKey = '';

    this.viewBtn.onclick = () => this.callbacks.onToggleCamera();
    this.pauseBtn.onclick = () => this.callbacks.onTogglePause();
  }

  triggerHitmarker(isKill = false) {
    this.hitTimer = 0.16;
    this.hitmarkerEl.classList.add('active');
    this.hitmarkerEl.classList.toggle('kill', isKill);
  }

  update(engine, uiState, dt = 0.016) {
    if (this.hitTimer > 0) {
      this.hitTimer -= dt;
      if (this.hitTimer <= 0) {
        this.hitmarkerEl.classList.remove('active', 'kill');
      }
    }

    this.viewBtn.textContent = `DEV: ${uiState.cameraMode} [V]`;
    this._renderWavePill(engine);
    this._renderVitals(engine);
    this._renderRadar(engine);
    this._renderShop(engine);
    this._renderPause(engine);
    this._renderEnd(engine);
  }

  _renderWavePill(engine) {
    const remaining = engine.waveTotalZombies - engine.waveKills;
    this.waveEl.innerHTML = `
      <span class="wave-num">WAVE ${engine.wave}/${engine.maxWaves}</span>
      <span class="wave-sep"></span>
      <span class="wave-left">${remaining} LEFT</span>
    `;
  }

  _renderVitals(engine) {
    const hpPercent = Math.max(0, (engine.beacon.hp / engine.beacon.maxHp) * 100);
    const hpColor = hpPercent > 55 ? '#10b981' : hpPercent > 25 ? '#f59e0b' : '#ef4444';
    const ammoPercent = Math.max(0, (engine.player.ammo / engine.player.maxAmmo) * 100);
    const ammoColor = ammoPercent <= 20 ? '#f59e0b' : '#38bdf8';
    const pulseReady = engine.player.pulseCooldown <= 0;
    const pulsePercent = pulseReady
      ? 100
      : Math.max(0, (1 - engine.player.pulseCooldown / engine.player.pulseCooldownMax) * 100);
    const pulseColor = pulseReady ? '#d946ef' : '#64748b';

    this.vitalsEl.innerHTML = `
      <div class="vital-row" title="Beacon Integrity">
        <div class="vital-icon">${ICONS.shield}</div>
        <div class="vital-track"><div class="vital-fill" style="width:${hpPercent}%;background:${hpColor}"></div></div>
        <div class="vital-num" style="color:${hpColor}">${Math.round(hpPercent)}%</div>
      </div>

      <div class="vital-row" title="Blaster Energy">
        <div class="vital-icon">${ICONS.bolt}</div>
        <div class="vital-track"><div class="vital-fill" style="width:${ammoPercent}%;background:${ammoColor}"></div></div>
        <div class="vital-num" style="color:${ammoColor}">${engine.player.ammo}/${engine.player.maxAmmo}</div>
      </div>

      <div class="vital-row" title="Shockwave [Space]">
        <div class="vital-icon" style="color:${pulseColor}">${ICONS.pulse}</div>
        <div class="vital-track"><div class="vital-fill" style="width:${pulsePercent}%;background:${pulseColor}"></div></div>
        <div class="vital-num" style="color:${pulseReady ? '#f0abfc' : '#94a3b8'}">${pulseReady ? 'READY' : `${Math.round(pulsePercent)}%`}</div>
      </div>

      <div class="points-row">
        <span>◆ POINTS</span>
        <span>${engine.player.points}</span>
      </div>
    `;
  }

  _renderShop(engine) {
    if (engine.status !== 'WAVE_BREAK') {
      this.shopEl.classList.remove('visible');
      this.shopEl.removeAttribute('role');
      this.shopEl.removeAttribute('aria-modal');
      this._lastShopKey = '';
      return;
    }

    this.shopEl.classList.add('visible');
    this.shopEl.setAttribute('role', 'dialog');
    this.shopEl.setAttribute('aria-modal', 'true');
    const options = engine.getUpgradeOptions();
    const key = `${engine.wave}|${engine.player.points}|${engine.beacon.hp}|${options.map((option) => option.level).join(',')}`;
    if (key === this._lastShopKey) return;
    this._lastShopKey = key;

    const iconMap = { 1: ICONS.fireRate, 2: ICONS.damage, 3: ICONS.repair };
    const tiles = options
      .map((option) => {
        const subBadge =
          option.type === 'stat'
            ? `<div class="tile-lvl">LV. ${option.level} / ${option.maxLevel}</div>`
            : '<div class="tile-lvl">POWER-UP</div>';
        const buttonLabel =
          option.type === 'stat' && option.level >= option.maxLevel
            ? 'MAX'
            : option.disabledReason || `${option.cost} PTS`;

        return `
          <div class="shop-tile">
            <div class="tile-icon">${iconMap[option.slot]}</div>
            <div class="tile-title">${option.title}</div>
            ${subBadge}
            <div class="tile-stat">${option.statText}</div>
            <button class="tile-btn" data-slot="${option.slot}" ${option.canBuy ? '' : 'disabled'}>
              ${buttonLabel}
            </button>
          </div>
        `;
      })
      .join('');

    this.shopEl.innerHTML = `
      <div class="shop-box">
        <div class="shop-head">
          <h2>WAVE ${engine.wave} CLEARED</h2>
          <div class="shop-pts">◆ ${engine.player.points} PTS</div>
        </div>
        <div class="shop-grid">${tiles}</div>
        <div class="shop-foot">
          <button class="next-wave-btn" id="btn-next-wave">NEXT WAVE →</button>
        </div>
      </div>
    `;

    this.shopEl.querySelectorAll('.tile-btn').forEach((button) => {
      button.onclick = () => this.callbacks.onBuyUpgrade(Number(button.dataset.slot));
    });
    this.shopEl.querySelector('#btn-next-wave').onclick = () => this.callbacks.onNextWave();
  }

  _renderPause(engine) {
    if (engine.status !== 'PAUSED') {
      this.pauseEl.classList.remove('visible');
      this.pauseEl.removeAttribute('role');
      this.pauseEl.removeAttribute('aria-modal');
      this._lastPauseKey = '';
      return;
    }

    this.pauseEl.classList.add('visible');
    this.pauseEl.setAttribute('role', 'dialog');
    this.pauseEl.setAttribute('aria-modal', 'true');
    if (this._lastPauseKey === 'PAUSED') return;
    this._lastPauseKey = 'PAUSED';

    this.pauseEl.innerHTML = `
      <div class="pause-box">
        <h2>PAUSED &amp; CONTROLS</h2>
        <div class="controls-list">
          <div class="ctrl-row"><span>Move Around Summit</span><span class="kbd">W A S D</span></div>
          <div class="ctrl-row"><span>Aim &amp; Fire Blaster</span><span class="kbd">Mouse / Click</span></div>
          <div class="ctrl-row"><span>Beacon Shockwave</span><span class="kbd">Space</span></div>
          <div class="ctrl-row"><span>Collect Energy Orbs</span><span class="kbd">Walk Over Deck Orbs</span></div>
          <div class="ctrl-row"><span>Dev Camera (FPS / Overhead)</span><span class="kbd">V</span></div>
          <div class="ctrl-row"><span>Pause / Resume</span><span class="kbd">P</span></div>
        </div>
        <div class="pause-actions">
          <button style="background:#9333ea;color:#fff;" id="btn-resume">RESUME</button>
          <button style="background:#1e293b;color:#f8fafc;border:1px solid #334155;" id="btn-pause-restart">RESTART</button>
        </div>
      </div>
    `;

    this.pauseEl.querySelector('#btn-resume').onclick = () => this.callbacks.onTogglePause();
    this.pauseEl.querySelector('#btn-pause-restart').onclick = () => this.callbacks.onRestart();
  }

  _renderRadar(engine) {
    const ctx = this.radarCtx;
    const size = this.radarCanvas.width;
    const half = size / 2;
    const scale = (half - 6) / (engine.map.baseRadius + 4);

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(11, 15, 25, 0.9)';
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(half, half, engine.map.baseRadius * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(half, half, engine.map.summitRadius * scale, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#d946ef';
    ctx.beginPath();
    ctx.arc(half, half, 3.5, 0, Math.PI * 2);
    ctx.fill();

    const playerX = half + engine.player.x * scale;
    const playerZ = half + engine.player.z * scale;
    const lookAngle = Math.atan2(engine.player.aimDir.z, engine.player.aimDir.x);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.beginPath();
    ctx.moveTo(playerX, playerZ);
    ctx.arc(playerX, playerZ, 20, lookAngle - 0.55, lookAngle + 0.55);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(playerX, playerZ, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#22c55e';
    for (const orb of engine.ammoDrops) {
      ctx.beginPath();
      ctx.arc(half + orb.x * scale, half + orb.z * scale, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const zombie of engine.zombies) {
      ctx.fillStyle =
        zombie.type === 'brute' ? '#a855f7' : zombie.type === 'runner' ? '#fb923c' : '#ef4444';
      ctx.beginPath();
      ctx.arc(half + zombie.x * scale, half + zombie.z * scale, zombie.type === 'brute' ? 3.6 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderEnd(engine) {
    if (engine.status !== 'VICTORY' && engine.status !== 'DEFEAT') {
      this.endEl.classList.remove('visible');
      this.endEl.removeAttribute('role');
      this.endEl.removeAttribute('aria-modal');
      this._lastEndKey = '';
      return;
    }

    const key = `${engine.status}|${engine.player.points}|${engine.beacon.hp}`;
    this.endEl.classList.add('visible');
    this.endEl.setAttribute('role', 'dialog');
    this.endEl.setAttribute('aria-modal', 'true');
    if (key === this._lastEndKey) return;
    this._lastEndKey = key;

    const won = engine.status === 'VICTORY';
    this.endEl.innerHTML = `
      <div class="end-box">
        <h1 style="color:${won ? '#4ade80' : '#f87171'}">
          ${won ? 'VICTORY' : 'DEFEAT'}
        </h1>
        <p>Score: <strong>${engine.player.points}</strong> • Beacon HP: <strong>${engine.beacon.hp}%</strong></p>
        <button class="next-wave-btn" id="btn-end-restart">PLAY AGAIN</button>
      </div>
    `;
    this.endEl.querySelector('#btn-end-restart').onclick = () => this.callbacks.onRestart();
  }
}
