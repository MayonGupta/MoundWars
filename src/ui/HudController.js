/**
 * File: src/ui/HudController.js
 * Marking Criterion Alignment: 4. Multimedia & UI/UX Integration (20%)
 * Student-Authored Logic: Decoupled read-only snapshot HUD binding, 3-column dock vitals, wave pill, shop upgrades, polar radar projection, cognitive accessibility toggles, and Foveal Reticle Cues math (Blaster energy ratio, Shockwave readiness, and behind-summit threat chevron angle).
 * AI-Assisted Sections: Tagged flat blocks for static SVG icon definitions, intro carousel HTML templates, foveal SVG DOM mutation, contextual hint banner update, pause/guide DOM templates, and Victory/Defeat end-screen HTML markup (GitHub Copilot / Google Gemini (Antigravity)).
 */
import { LOCALE_THEMES, formatLocaleNumber } from './LocaleTheme.js';

const ICONS = {
  shield: (color) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  bolt: (color) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  pulse: (color) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="2" fill="${color}" stroke="none"/><path d="M8.5 8.5a5 5 0 0 0 0 7"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M5.5 5.5a9.2 9.2 0 0 0 0 13"/><path d="M18.5 5.5a9.2 9.2 0 0 1 0 13"/></svg>`,
  // --- BEGIN AI GENERATED: GitHub Copilot ---
  energyCapacity: (color) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="6" width="17" height="12" rx="2"/><path d="M22 10v4M12 8l-3 4h3l-1 4 4-5h-3l1-3"/></svg>`,
  // --- END AI GENERATED ---
  fireRate: (color) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  damage: (color) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg>`,
  repair: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>'
};

export class HudController {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.locale = 'en-GB';
    this.pauseSubView = 'MAIN';
    this.pauseGuideTab = 'CONTROLS';
    this.waveEl = document.getElementById('wave-pill');
    this.vitalsEl = document.getElementById('hud-vitals-dock');
    this.shopEl = document.getElementById('shop-modal');
    this.pauseEl = document.getElementById('pause-modal');
    this.endEl = document.getElementById('end-modal');
    this.startEl = document.getElementById('start-modal');
    this.fovealEl = document.getElementById('foveal-hud');
    this.hintEl = document.getElementById('contextual-hint');
    this.hitmarkerEl = document.getElementById('hitmarker');
    this.viewBtn = document.getElementById('btn-view');
    this.pauseBtn = document.getElementById('btn-pause');
    this.radarCanvas = document.getElementById('radar');
    this.radarCtx = this.radarCanvas.getContext('2d');
    this.hitTimer = 0;
    this.musicMuted = false;
    this.startSlide = 0;
    this.currentHint = '';
    this._lastStartKey = '';
    this._lastShopKey = '';
    this._lastPauseKey = '';
    this._lastEndKey = '';

    this.viewBtn.onclick = () => this.callbacks.onToggleCamera();
    this.pauseBtn.onclick = () => this.callbacks.onTogglePause();
    this.setLocale('en-GB');
  }

  setLocale(localeCode) {
    this.locale = LOCALE_THEMES[localeCode] ? localeCode : 'en-GB';
    const theme = LOCALE_THEMES[this.locale];

    document.documentElement.lang = this.locale;
    document.body.classList.toggle('lang-hi', this.locale === 'hi-IN');
    document.documentElement.style.setProperty('--accent', theme.colors.cssAccent);
    document.documentElement.style.setProperty('--energy-color', theme.colors.cssEnergy);
    document.documentElement.style.setProperty('--shockwave-color', theme.colors.cssShockwave);
    document.documentElement.style.setProperty('--points-color', theme.colors.cssPoints);

    const crosshairDot = document.getElementById('crosshair-dot');
    if (crosshairDot) crosshairDot.style.borderColor = theme.colors.cssPulse;

    this._lastShopKey = '';
    this._lastPauseKey = '';
    this._lastEndKey = '';
    this._lastStartKey = '';
  }

  setMusicMuted(muted) {
    this.musicMuted = Boolean(muted);
    this._lastStartKey = '';
    this._lastPauseKey = '';
  }

  setStartSlide(slide) {
    this.startSlide = Math.max(0, Math.min(3, slide));
    this._lastStartKey = '';
  }

  navigateStartSlide(direction) {
    this.setStartSlide(this.startSlide + direction);
  }

  setFovealCuesEnabled(enabled) {
    if (this.callbacks.onSetFoveal) this.callbacks.onSetFoveal(Boolean(enabled));
    this._lastPauseKey = '';
  }

  setContextualHintsEnabled(enabled) {
    if (this.callbacks.onSetHints) this.callbacks.onSetHints(Boolean(enabled));
    this._lastPauseKey = '';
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

    const theme = LOCALE_THEMES[this.locale];
    this.pauseBtn.textContent = `II ${theme.strings.pauseBtn}`;
    this.viewBtn.textContent = theme.strings.devBtn(uiState.cameraMode);
    this._renderStart(engine, theme);
    this._renderWavePill(engine, theme);
    this._renderVitals(engine, theme);
    this._renderRadar(engine, theme);
    this._renderShop(engine, theme);
    this._renderPause(engine, theme, uiState);
    this._renderEnd(engine, theme, uiState);
    this._renderFoveal(engine, uiState);
    this._renderContextualHint(uiState.contextualHint);
  }

  _renderStart(engine, theme) {
    const isTitle = engine.status === 'TITLE';
    this.startEl.classList.toggle('visible', isTitle);
    for (const id of ['wave-pill', 'hud-vitals-dock', 'radar-wrap', 'crosshair-wrap', 'dev-bar']) {
      document.getElementById(id).classList.toggle('ui-hidden', isTitle);
    }

    if (!isTitle) {
      this.startEl.removeAttribute('role');
      this.startEl.removeAttribute('aria-modal');
      this._lastStartKey = '';
      return;
    }

    this.startEl.setAttribute('role', 'dialog');
    this.startEl.setAttribute('aria-modal', 'true');
    this.startEl.setAttribute('aria-labelledby', 'start-title');
    const key = `${this.locale}|${this.musicMuted}|${this.startSlide}`;
    if (key === this._lastStartKey) return;
    this._lastStartKey = key;

    // --- BEGIN AI GENERATED: GitHub Copilot ---
    const languageButtons = Object.values(LOCALE_THEMES)
      .map(
        (locale) => `
          <button class="lang-choice-btn ${this.locale === locale.code ? 'active' : ''}"
            data-lang="${locale.code}" lang="${locale.code}"
            aria-pressed="${this.locale === locale.code}">
            ${locale.nativeName}
          </button>`
      )
      .join('');
    const slideContent = this._renderStartSlide(theme);
    const slideDots = theme.strings.slideTitles
      .map(
        (title, index) => `
          <button type="button" aria-label="${theme.strings.slideAria(index + 1)}"
            aria-current="${index === this.startSlide ? 'step' : 'false'}"
            data-slide="${index}">${index + 1}</button>`
      )
      .join('');

    this.startEl.innerHTML = `
      <section class="start-box">
        <div class="start-top-row">
          <div class="lang-toggle-row" aria-label="${theme.strings.menuLanguage}">
            ${languageButtons}
          </div>
          <button class="start-music-btn" id="btn-start-music"
            aria-label="${theme.strings.menuMusic}"
            aria-pressed="${!this.musicMuted}">
            ${this.musicMuted ? theme.strings.musicToggleOff : theme.strings.musicToggleOn}
          </button>
        </div>
        <div class="start-heading">
          <p class="start-eyebrow">${theme.strings.gameSubtitle}</p>
          <h1 id="start-title">${theme.strings.gameTitle}</h1>
        </div>
        <section class="start-slide-card" aria-live="polite">
          <h2 class="start-slide-title">${theme.strings.slideTitles[this.startSlide]}</h2>
          ${slideContent}
        </section>
        <nav class="intro-nav-bar" aria-label="${theme.strings.slideTitles[this.startSlide]}">
          <button type="button" id="btn-slide-prev" ${this.startSlide === 0 ? 'disabled' : ''}>
            ${theme.strings.previousSlide}
          </button>
          <div class="intro-dots" role="group" aria-label="${theme.strings.slideTitles.join(' • ')}">
            ${slideDots}
          </div>
          <button type="button" id="btn-slide-next" ${this.startSlide === 3 ? 'disabled' : ''}>
            ${theme.strings.nextSlide}
          </button>
        </nav>
        <button class="start-cta" id="btn-start-game">${theme.strings.startBtn}</button>
      </section>
    `;
    // --- END AI GENERATED ---

    this.startEl.querySelectorAll('.lang-choice-btn').forEach((button) => {
      button.onclick = () => this.callbacks.onChangeLocale(button.dataset.lang);
    });
    this.startEl.querySelector('#btn-start-music').onclick = () => {
      const muted = this.callbacks.onToggleMusic();
      this.setMusicMuted(muted);
    };
    this.startEl.querySelector('#btn-slide-prev').onclick = () => this.navigateStartSlide(-1);
    this.startEl.querySelector('#btn-slide-next').onclick = () => this.navigateStartSlide(1);
    this.startEl.querySelectorAll('[data-slide]').forEach((button) => {
      button.onclick = () => this.setStartSlide(Number(button.dataset.slide));
    });
    this.startEl.querySelector('#btn-start-game').onclick = () => this.callbacks.onStartGame();
  }

  // --- BEGIN AI GENERATED: GitHub Copilot ---
  _renderStartSlide(theme) {
    if (this.startSlide === 0) {
      return `
        <h3 class="start-slide-copy"><strong>${theme.strings.aboutTitle}</strong></h3>
        <p class="start-slide-copy">${theme.strings.backstory}</p>
      `;
    }

    if (this.startSlide === 1) {
      const zombies = ['walker', 'runner', 'brute']
        .map((type) => {
          const zombie = theme.strings.zombieGuide[type];
          return `
            <article class="start-guide-card">
              <span class="guide-symbol ${type}">${zombie.symbol}</span>
              <h4>${zombie.title}</h4>
              <p>${zombie.description}</p>
            </article>
          `;
        })
        .join('');
      return `<div class="start-zombie-grid">${zombies}</div>`;
    }

    if (this.startSlide === 2) {
      const cards = [
        {
          symbol: '✦',
          title: theme.strings.blasterTitle,
          description: theme.strings.blasterDescription
        },
        {
          symbol: '◎',
          title: theme.strings.shockwaveTitle,
          description: theme.strings.shockwaveDescription
        },
        {
          symbol: '◆',
          title: theme.strings.upgradeGuideTitle,
          description: theme.strings.upgradeGuideDescription
        }
      ]
        .map(
          (item) => `
            <article class="start-guide-card">
              <span class="guide-symbol">${item.symbol}</span>
              <h4>${item.title}</h4>
              <p>${item.description}</p>
            </article>
          `
        )
        .join('');
      return `<div class="start-weapons-grid">${cards}</div>`;
    }

    const controls = theme.strings.coreControls
      .map(
        (control) => `
          <div class="start-control-card">
            <span>${control.action}</span><kbd>${control.key}</kbd>
          </div>
        `
      )
      .join('');
    return `<div class="start-control-grid">${controls}</div>`;
  }
  // --- END AI GENERATED ---

  // Foveal reticle cues keep Blaster energy, Shockwave readiness, and behind-summit threat direction in central vision to reduce eye travel.
  _renderFoveal(engine, uiState) {
    const active = uiState.fovealCues && engine.status === 'PLAYING';
    this.fovealEl.classList.toggle('ui-hidden', !active);
    if (!active) return;

    const energy = Math.max(0, Math.min(1, engine.player.ammo / engine.player.maxAmmo));
    const pulseReady = engine.player.pulseCooldown <= 0;
    const shockwave = Math.max(
      0,
      Math.min(1, 1 - engine.player.pulseCooldown / engine.player.pulseCooldownMax)
    );

    const aim = engine.player.aimDir;
    const aimLength = Math.hypot(aim.x, aim.z) || 1;
    const forwardX = aim.x / aimLength;
    const forwardZ = aim.z / aimLength;
    const outsideFovDot = Math.cos((75 * Math.PI) / 360);
    let threat = null;
    for (const zombie of engine.zombies) {
      if (Math.hypot(zombie.x, zombie.z) > 14) continue;
      const dx = zombie.x - engine.player.x;
      const dz = zombie.z - engine.player.z;
      const distance = Math.hypot(dx, dz) || 1;
      const dot = (forwardX * dx + forwardZ * dz) / distance;
      if (dot >= outsideFovDot) continue;
      if (!threat || distance < threat.distance) {
        threat = { dx, dz, distance };
      }
    }

    const threatAngle = threat
      ? Math.atan2(
          forwardX * threat.dz - forwardZ * threat.dx,
          forwardX * threat.dx + forwardZ * threat.dz
        ) *
        (180 / Math.PI)
      : null;

    // --- BEGIN AI GENERATED: GitHub Copilot ---
    const energyArc = this.fovealEl.querySelector('#energy-arc');
    const shockwaveArc = this.fovealEl.querySelector('#shockwave-arc');
    energyArc.style.strokeDashoffset = `${100 * (1 - energy)}`;
    energyArc.classList.toggle('warning', energy < 0.2);
    shockwaveArc.style.strokeDashoffset = `${100 * (1 - shockwave)}`;
    shockwaveArc.classList.toggle('ready', pulseReady);

    const chevron = this.fovealEl.querySelector('#threat-chevron');
    chevron.classList.toggle('visible', threatAngle !== null);
    if (threatAngle !== null) {
      chevron.setAttribute('transform', `rotate(${threatAngle} 80 80)`);
    }
    // --- END AI GENERATED ---
  }

  // --- BEGIN AI GENERATED: GitHub Copilot ---
  _renderContextualHint(message) {
    const nextHint = message || '';
    if (nextHint === this.currentHint) return;
    this.currentHint = nextHint;
    this.hintEl.textContent = nextHint;
    this.hintEl.classList.toggle('visible', Boolean(nextHint));
  }
  // --- END AI GENERATED ---

  _renderWavePill(engine, theme) {
    const remaining = engine.waveTotalZombies - engine.waveKills;
    this.waveEl.innerHTML = `
      <span class="wave-num" style="color:${theme.colors.cssPulseReady}">${theme.strings.waveLabel(
        formatLocaleNumber(engine.wave, this.locale),
        formatLocaleNumber(engine.maxWaves, this.locale)
      )}</span>
      <span class="wave-sep"></span>
      <span class="wave-left">${theme.strings.leftLabel(formatLocaleNumber(remaining, this.locale))}</span>
    `;
  }

  // Bind read-only engine vitals into the 3-column dock HUD without mutating simulation state.
  _renderVitals(engine, theme) {
    const hpPercent = Math.max(0, (engine.beacon.hp / engine.beacon.maxHp) * 100);
    const hpColor = hpPercent > 35 ? '#22c55e' : hpPercent > 15 ? '#f59e0b' : '#ef4444';
    const ammoPercent = Math.max(0, (engine.player.ammo / engine.player.maxAmmo) * 100);
    const ammoColor = theme.colors.cssEnergy;
    const pulseReady = engine.player.pulseCooldown <= 0;
    const pulsePercent = pulseReady
      ? 100
      : Math.max(0, (1 - engine.player.pulseCooldown / engine.player.pulseCooldownMax) * 100);
    const pulseColor = theme.colors.cssShockwave;

    this.vitalsEl.innerHTML = `
      <div class="vital-card" role="group" aria-label="${theme.strings.beaconIntegrity}">
        <div class="vital-icon">${ICONS.shield(hpColor)}</div>
        <span class="vital-label">${theme.strings.vitalBeacon}</span>
        <div class="vital-track"><div class="vital-fill" style="width:${hpPercent}%;background:${hpColor}"></div></div>
        <div class="vital-num" style="color:${hpColor}">${formatLocaleNumber(Math.round(hpPercent), this.locale)}%</div>
      </div>

      <div class="vital-card" role="group" aria-label="${theme.strings.blasterEnergy}">
        <div class="vital-icon">${ICONS.bolt(theme.colors.cssEnergy)}</div>
        <span class="vital-label">${theme.strings.vitalBlaster}</span>
        <div class="vital-track"><div class="vital-fill" style="width:${ammoPercent}%;background:${ammoColor}"></div></div>
        <div class="vital-num" style="color:${ammoColor}">${formatLocaleNumber(engine.player.ammo, this.locale)}/${formatLocaleNumber(engine.player.maxAmmo, this.locale)}</div>
      </div>

      <div class="vital-card" role="group" aria-label="${theme.strings.shockwave} [Space]">
        <div class="vital-icon">${ICONS.pulse(pulseColor)}</div>
        <span class="vital-label">${theme.strings.vitalShockwave}</span>
        <div class="vital-track"><div class="vital-fill" style="width:${pulsePercent}%;background:${pulseColor}"></div></div>
        <div class="vital-num" style="color:${pulseColor}">${pulseReady ? theme.strings.ready : `${formatLocaleNumber(Math.round(pulsePercent), this.locale)}%`}</div>
      </div>

      <div class="points-row" style="color:${theme.colors.cssPoints}">
        <span>◆ ${theme.strings.points}</span>
        <span>${formatLocaleNumber(engine.player.points, this.locale)}</span>
      </div>
    `;
  }

  _renderShop(engine, theme) {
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
    const key = `${this.locale}|${engine.wave}|${engine.player.points}|${engine.beacon.hp}|${options.map((option) => option.level).join(',')}`;
    if (key === this._lastShopKey) return;
    this._lastShopKey = key;

    const iconMap = {
      1: ICONS.fireRate(theme.colors.cssAccent),
      2: ICONS.damage(theme.colors.cssPulse),
      3: ICONS.repair,
      4: ICONS.energyCapacity(theme.colors.cssEnergy)
    };
    const tiles = options
      .map((option) => {
        const localizedUpgrade = theme.strings.upgrades[option.slot];
        const subBadge =
          option.type === 'stat'
            ? `<div class="tile-lvl">${theme.strings.levelTag(
                formatLocaleNumber(option.level, this.locale),
                formatLocaleNumber(option.maxLevel, this.locale)
              )}</div>`
            : `<div class="tile-lvl">${theme.strings.powerUp}</div>`;
        const buttonLabel =
          option.type === 'stat' && option.level >= option.maxLevel
            ? theme.strings.maxTag
            : option.disabledReason
            ? theme.strings.fullHpTag
            : theme.strings.ptsTag(formatLocaleNumber(option.cost, this.locale));

        return `
          <div class="upgrade-card">
            <div class="tile-icon">${iconMap[option.slot]}</div>
            <div class="tile-title">${localizedUpgrade.title}</div>
            ${subBadge}
            <div class="tile-stat" style="color:${theme.colors.cssEnergy}">${localizedUpgrade.stat}</div>
            <button class="tile-btn" style="background:${option.canBuy ? theme.colors.cssAccent : ''}" data-slot="${option.slot}" ${option.canBuy ? '' : 'disabled'}>
              ${buttonLabel}
            </button>
          </div>
        `;
      })
      .join('');

    this.shopEl.innerHTML = `
      <div class="shop-box">
        <div class="shop-head">
          <h2>${theme.strings.waveCleared(formatLocaleNumber(engine.wave, this.locale))}</h2>
          <div class="shop-pts" style="color:${theme.colors.cssPoints}">◆ ${formatLocaleNumber(engine.player.points, this.locale)}</div>
        </div>
        <div class="shop-grid">${tiles}</div>
        <div class="shop-foot">
          <button class="next-wave-btn" id="btn-next-wave">${theme.strings.nextWave}</button>
        </div>
      </div>
    `;

    this.shopEl.querySelectorAll('.tile-btn').forEach((button) => {
      button.onclick = () => this.callbacks.onBuyUpgrade(Number(button.dataset.slot));
    });
    this.shopEl.querySelector('#btn-next-wave').onclick = () => this.callbacks.onNextWave();
  }

  _renderPauseGuide(theme) {
    // --- BEGIN AI GENERATED: GitHub Copilot ---
    const tabs = [
      ['CONTROLS', theme.strings.guideTabs.controls],
      ['ZOMBIES', theme.strings.guideTabs.zombies],
      ['WEAPONS', theme.strings.guideTabs.weapons]
    ];
    let content = '';

    if (this.pauseGuideTab === 'CONTROLS') {
      const rows = theme.strings.controls
        .map(
          (control) =>
            `<div class="ctrl-row"><span>${control.action}</span><span class="kbd">${control.key}</span></div>`
        )
        .join('');
      content = `<div class="controls-list">${rows}</div>`;
    } else if (this.pauseGuideTab === 'ZOMBIES') {
      const cards = ['walker', 'runner', 'brute']
        .map((type) => {
          const zombie = theme.strings.zombieGuide[type];
          return `
            <article class="start-guide-card">
              <span class="guide-symbol ${type}">${zombie.symbol}</span>
              <h4>${zombie.title}</h4>
              <p>${zombie.description}</p>
            </article>
          `;
        })
        .join('');
      content = `<div class="start-zombie-grid">${cards}</div>`;
    } else {
      const cards = [
        [theme.strings.blasterTitle, theme.strings.blasterDescription],
        [theme.strings.shockwaveTitle, theme.strings.shockwaveDescription],
        [theme.strings.upgradeGuideTitle, theme.strings.upgradeGuideDescription]
      ]
        .map(
          ([title, description]) => `
            <article class="start-guide-card">
              <h4>${title}</h4><p>${description}</p>
            </article>
          `
        )
        .join('');
      content = `<div class="start-weapons-grid">${cards}</div>`;
    }

    const tabButtons = tabs
      .map(
        ([tab, label]) => `
          <button type="button" role="tab" data-guide-tab="${tab}"
            aria-selected="${this.pauseGuideTab === tab}">${label}</button>
        `
      )
      .join('');
    this.pauseEl.innerHTML = `
      <div class="pause-box pause-guide-box">
        <h2>${theme.strings.gameGuide}</h2>
        <div class="pause-guide-tabs" role="tablist">${tabButtons}</div>
        <section class="pause-guide-content" role="tabpanel">${content}</section>
        <button class="menu-nav-btn" id="btn-guide-back">${theme.strings.backToPause}</button>
      </div>
    `;
    // --- END AI GENERATED ---

    this.pauseEl.querySelectorAll('[data-guide-tab]').forEach((button) => {
      button.onclick = () => {
        this.pauseGuideTab = button.dataset.guideTab;
        this._lastPauseKey = '';
      };
    });
    this.pauseEl.querySelector('#btn-guide-back').onclick = () => {
      this.pauseSubView = 'MAIN';
      this._lastPauseKey = '';
    };
  }

  _renderPause(engine, theme, uiState) {
    if (engine.status !== 'PAUSED') {
      this.pauseEl.classList.remove('visible');
      this.pauseEl.removeAttribute('role');
      this.pauseEl.removeAttribute('aria-modal');
      this._lastPauseKey = '';
      this.pauseSubView = 'MAIN';
      this.pauseGuideTab = 'CONTROLS';
      return;
    }

    this.pauseEl.classList.add('visible');
    this.pauseEl.setAttribute('role', 'dialog');
    this.pauseEl.setAttribute('aria-modal', 'true');
    const key = `${this.locale}|${this.pauseSubView}|${this.pauseGuideTab}|${this.musicMuted}|${uiState.fovealCues}|${uiState.contextualHints}`;
    if (key === this._lastPauseKey) return;
    this._lastPauseKey = key;

    if (this.pauseSubView === 'GUIDE') {
      this._renderPauseGuide(theme);
      return;
    }

    // --- BEGIN AI GENERATED: GitHub Copilot ---
    this.pauseEl.innerHTML = `
      <div class="pause-box">
        <h2>${theme.strings.pausedTitle}</h2>
        <div class="pause-settings-grid">
          <section class="pause-card">
            <h3 class="pause-card-label">${theme.strings.menuLanguage}</h3>
            <div class="lang-toggle-row">
              <button class="lang-choice-btn ${this.locale === 'en-GB' ? 'active' : ''}" data-lang="en-GB" lang="en-GB" aria-pressed="${this.locale === 'en-GB'}">
                ${LOCALE_THEMES['en-GB'].nativeName}
              </button>
              <button class="lang-choice-btn ${this.locale === 'hi-IN' ? 'active' : ''}" data-lang="hi-IN" lang="hi-IN" aria-pressed="${this.locale === 'hi-IN'}">
                ${LOCALE_THEMES['hi-IN'].nativeName}
              </button>
            </div>
            <div class="setting-row">
              <span>${theme.strings.menuMusic}</span>
              <button class="setting-toggle" id="btn-pause-music"
                aria-label="${theme.strings.menuMusic}" aria-pressed="${!this.musicMuted}">
                ${this.musicMuted ? theme.strings.musicToggleOff : theme.strings.musicToggleOn}
              </button>
            </div>
          </section>

          <section class="pause-card">
            <h3 class="pause-card-label">${theme.strings.cognitiveSupport}</h3>
            <div class="setting-row">
              <span>${theme.strings.fovealReticleCues}</span>
              <button class="setting-toggle" id="btn-foveal-toggle"
                aria-label="${theme.strings.fovealReticleCues}" aria-pressed="${uiState.fovealCues}">
                ${uiState.fovealCues ? theme.strings.settingOn : theme.strings.settingOff}
              </button>
            </div>
            <div class="setting-row">
              <span>${theme.strings.contextualHints}</span>
              <button class="setting-toggle" id="btn-hints-toggle"
                aria-label="${theme.strings.contextualHints}" aria-pressed="${uiState.contextualHints}">
                ${uiState.contextualHints ? theme.strings.settingOn : theme.strings.settingOff}
              </button>
            </div>
          </section>
        </div>
        <button class="menu-nav-btn" id="btn-pause-guide">
          <span>${theme.strings.gameGuide}</span><span aria-hidden="true">→</span>
        </button>
        <div class="pause-actions">
          <button style="background:${theme.colors.cssAccent};color:#fff;" id="btn-resume">${theme.strings.resume}</button>
          <button style="background:#1e293b;color:#f8fafc;border:1px solid #334155;" id="btn-pause-restart">${theme.strings.restartIntro}</button>
        </div>
      </div>
    `;
    // --- END AI GENERATED ---

    this.pauseEl.querySelectorAll('.lang-choice-btn').forEach((button) => {
      button.onclick = () => this.callbacks.onChangeLocale(button.dataset.lang);
    });
    this.pauseEl.querySelector('#btn-pause-music').onclick = () => {
      this.setMusicMuted(this.callbacks.onToggleMusic());
    };
    this.pauseEl.querySelector('#btn-foveal-toggle').onclick = () => this.callbacks.onToggleFoveal();
    this.pauseEl.querySelector('#btn-hints-toggle').onclick = () => this.callbacks.onToggleHints();
    this.pauseEl.querySelector('#btn-pause-guide').onclick = () => {
      this.pauseSubView = 'GUIDE';
      this.pauseGuideTab = 'CONTROLS';
      this._lastPauseKey = '';
    };
    this.pauseEl.querySelector('#btn-resume').onclick = () => this.callbacks.onTogglePause();
    this.pauseEl.querySelector('#btn-pause-restart').onclick = () => this.callbacks.onRestart();
  }

  _renderRadar(engine, theme) {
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

    ctx.fillStyle = theme.colors.cssPulse;
    ctx.beginPath();
    ctx.arc(half, half, 3.5, 0, Math.PI * 2);
    ctx.fill();

    const playerX = half + engine.player.x * scale;
    const playerZ = half + engine.player.z * scale;
    const lookAngle = Math.atan2(engine.player.aimDir.z, engine.player.aimDir.x);
    ctx.fillStyle = theme.colors.cssEnergy;
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.moveTo(playerX, playerZ);
    ctx.arc(playerX, playerZ, 20, lookAngle - 0.55, lookAngle + 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = theme.colors.secondaryHex;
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
        zombie.type === 'brute' ? '#f43f5e' : zombie.type === 'runner' ? '#facc15' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(half + zombie.x * scale, half + zombie.z * scale, zombie.type === 'brute' ? 3.6 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  showEndScreen(engine, theme = LOCALE_THEMES[this.locale], uiState = {}) {
    if (engine.status !== 'VICTORY' && engine.status !== 'DEFEAT') {
      this.endEl.classList.remove('visible');
      this.endEl.removeAttribute('role');
      this.endEl.removeAttribute('aria-modal');
      this._lastEndKey = '';
      return;
    }

    const won = engine.status === 'VICTORY';
    const wavesSurvived = won ? engine.maxWaves : Math.max(0, engine.wave - 1);
    const totalKills = uiState?.totalKills ?? engine.waveKills ?? 0;
    const key = `${this.locale}|${engine.status}|${wavesSurvived}|${totalKills}`;
    this.endEl.classList.add('visible');
    this.endEl.setAttribute('role', 'dialog');
    this.endEl.setAttribute('aria-modal', 'true');
    if (key === this._lastEndKey) return;
    this._lastEndKey = key;

    const formattedSurvived = formatLocaleNumber(wavesSurvived, this.locale);
    const formattedMaxWaves = formatLocaleNumber(engine.maxWaves, this.locale);
    const formattedKills = formatLocaleNumber(totalKills, this.locale);

    // --- BEGIN AI GENERATED: Google Gemini (Antigravity) ---
    this.endEl.innerHTML = `
      <div class="end-box">
        <h1 style="color:${won ? '#4ade80' : '#f87171'}">
          ${won ? theme.strings.victoryTitle : theme.strings.defeatTitle}
        </h1>
        <p class="end-message">${won ? theme.strings.victoryMessage : theme.strings.defeatMessage}</p>
        <p class="end-stats">${theme.strings.endStats(formattedSurvived, formattedMaxWaves, formattedKills)}</p>
        <button class="next-wave-btn end-restart-btn" id="btn-end-restart">${theme.strings.endRestart}</button>
      </div>
    `;
    // --- END AI GENERATED ---
    this.endEl.querySelector('#btn-end-restart').onclick = () => this.callbacks.onRestart();
  }

  _renderEnd(engine, theme, uiState) {
    this.showEndScreen(engine, theme, uiState);
  }
}
