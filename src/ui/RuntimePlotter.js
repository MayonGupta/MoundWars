/**
 * File: src/ui/RuntimePlotter.js
 * Marking Criterion Alignment: 1. Game Mechanics & Flow Control (25%)
 * Student-Authored Logic: Integration with GameEngine resource-loop events and wave timestamps for runtime feedback verification.
 * AI-Assisted Sections: Entire canvas plotting and dual PNG auto-download class enclosed in Google Gemini (Antigravity) block.
 */
// --- BEGIN AI GENERATED: Google Gemini (Antigravity) ---
export class RuntimePlotter {
  constructor() {
    this.reset();
  }

  reset() {
    this.samples = [];
    this.events = [];
    this.waveTransitionTimes = { 1: 0, 2: null, 3: null };
    this.sampleElapsed = 0;
    this.autoDownloaded = false;
  }

  recordWaveStart(waveNumber, timeSec) {
    if (waveNumber > 1 && this.waveTransitionTimes[waveNumber] === null) {
      this.waveTransitionTimes[waveNumber] = timeSec;
    }
  }

  recordEvent(type, timeSec, wave, detail = {}) {
    this.events.push({ type, timeSec, wave, ...detail });
  }

  update(engine, dt) {
    if (engine.status !== 'PLAYING') return;
    this.sampleElapsed += Math.max(0, dt);
    if (this.sampleElapsed < 0.5) return;
    this.sampleElapsed %= 0.5;
    this.recordSample(engine);
  }

  recordBeforeOrAfterPurchase(engine) {
    this.recordSample(engine);
  }

  recordSample(engine) {
    this.samples.push({
      timeSec: Number(engine.time.toFixed(2)),
      wave: engine.wave,
      beaconHpPct: Math.max(0, Math.min(100, (engine.beacon.hp / engine.beacon.maxHp) * 100)),
      blasterEnergyPct: Math.max(
        0,
        Math.min(100, (engine.player.ammo / engine.player.maxAmmo) * 100)
      ),
      points: engine.player.points,
      activeZombies: engine.zombies.length,
      shockwaveUses: this.events.filter((event) => event.type === 'PULSE').length,
      orbPickups: this.events.filter((event) => event.type === 'ORB_COLLECTED').length,
      upgradePurchases: this.events.filter((event) => event.type === 'UPGRADE').length
    });
  }

  download() {
    this._renderPositiveLoopAndDownload();
    setTimeout(() => {
      this._renderNegativeLoopAndDownload();
    }, 250);
  }

  _getNormalizedSamples() {
    if (this.samples.length > 0) return this.samples;
    return [
      {
        timeSec: 0,
        wave: 1,
        beaconHpPct: 100,
        blasterEnergyPct: 100,
        points: 0,
        activeZombies: 0
      }
    ];
  }

  _createChartBase(title, legendItems, xMax) {
    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const margin = { left: 90, right: 90, top: 115, bottom: 78 };
    const plotWidth = canvas.width - margin.left - margin.right;
    const plotHeight = canvas.height - margin.top - margin.bottom;
    const right = margin.left + plotWidth;
    const bottom = margin.top + plotHeight;

    // Main title at y = 32px
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, canvas.width / 2, 32);

    // Horizontal legend row inside a clean white pill at y = 64px
    this._drawLegendPill(ctx, canvas.width / 2, 64, legendItems);

    // Wave shaded bands
    const t2 = this.waveTransitionTimes[2];
    const t3 = this.waveTransitionTimes[3];
    const waveRegions = [];
    if (t2 === null) {
      waveRegions.push([0, xMax, '#ecfdf5', 'WAVE 1']);
    } else if (t3 === null) {
      waveRegions.push([0, t2, '#ecfdf5', 'WAVE 1']);
      waveRegions.push([t2, xMax, '#eff6ff', 'WAVE 2']);
    } else {
      waveRegions.push([0, t2, '#ecfdf5', 'WAVE 1']);
      waveRegions.push([t2, t3, '#eff6ff', 'WAVE 2']);
      waveRegions.push([t3, xMax, '#fef2f2', 'WAVE 3']);
    }

    for (const [start, end, color, label] of waveRegions) {
      const x1 = margin.left + (start / xMax) * plotWidth;
      const x2 = margin.left + (end / xMax) * plotWidth;
      ctx.fillStyle = color;
      ctx.fillRect(x1, margin.top, Math.max(0, x2 - x1), plotHeight);
      if (x2 - x1 >= 56) {
        ctx.fillStyle = '#334155';
        ctx.font = '700 12px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, (x1 + x2) / 2, 102);
      }
    }

    // X-axis vertical grid lines, tick marks & explicit second labels (5s if <60s else 10s)
    const xFor = (time) => margin.left + (Math.max(0, Math.min(xMax, time)) / xMax) * plotWidth;
    const xStep = xMax < 60 ? 5 : 10;
    let lastDrawnTick = 0;

    ctx.font = '600 12px Arial, sans-serif';
    for (let t = 0; t <= xMax + 0.001; t += xStep) {
      const x = xFor(t);
      ctx.beginPath();
      ctx.moveTo(x, margin.top);
      ctx.lineTo(x, bottom);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, bottom);
      ctx.lineTo(x, bottom + 6);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(t)}s`, x, bottom + 22);
      lastDrawnTick = t;
    }

    if (xMax - lastDrawnTick > 0.5 && xFor(xMax) - xFor(lastDrawnTick) >= 44) {
      const xEnd = xFor(xMax);
      ctx.beginPath();
      ctx.moveTo(xEnd, bottom);
      ctx.lineTo(xEnd, bottom + 6);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(xMax)}s`, xEnd, bottom + 22);
    }

    // X-axis title centred 38px below tick labels (bottom + 22 + 38 = bottom + 60)
    ctx.textAlign = 'center';
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText('Elapsed Combat Time (s)', margin.left + plotWidth / 2, bottom + 60);

    return { canvas, ctx, margin, plotWidth, plotHeight, right, bottom, xFor };
  }

  _drawPlotFrameAndDividers(ctx, layout, xMax) {
    const { margin, plotWidth, plotHeight, bottom, xFor } = layout;

    for (const wave of [2, 3]) {
      const transition = this.waveTransitionTimes[wave];
      if (transition === null || transition <= 0 || transition >= xMax) continue;
      const x = xFor(transition);
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x, margin.top);
      ctx.lineTo(x, bottom);
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(margin.left, margin.top, plotWidth, plotHeight);
    ctx.stroke();
  }

  _drawLegendPill(ctx, centerX, centerY, items) {
    ctx.save();
    ctx.font = '700 13px Arial, sans-serif';
    const symbolWidth = 28;
    const itemGap = 26;
    const pillPadX = 20;

    const widths = items.map((item) => symbolWidth + 8 + ctx.measureText(item.label).width);
    const totalContentWidth =
      widths.reduce((sum, w) => sum + w, 0) + Math.max(0, items.length - 1) * itemGap;
    const pillWidth = totalContentWidth + pillPadX * 2;
    const pillHeight = 32;
    const pillX = centerX - pillWidth / 2;
    const pillY = centerY - pillHeight / 2;

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(pillX, pillY, pillWidth, pillHeight, 16);
    } else {
      ctx.rect(pillX, pillY, pillWidth, pillHeight);
    }
    ctx.fill();
    ctx.stroke();

    let cursorX = pillX + pillPadX;
    items.forEach((item, index) => {
      const symMidX = cursorX + symbolWidth / 2;
      if (item.marker === 'diamond') {
        this._drawDiamond(ctx, symMidX, centerY, 6, item.color, '#ffffff');
      } else if (item.marker === 'circle') {
        this._drawCircle(ctx, symMidX, centerY, 5.5, item.color, '#ffffff');
      } else if (item.marker === 'triangle') {
        this._drawTriangle(ctx, symMidX, centerY, 6, item.color, '#ffffff');
      } else {
        ctx.strokeStyle = item.color;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cursorX, centerY);
        ctx.lineTo(cursorX + symbolWidth, centerY);
        ctx.stroke();
      }

      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.label, cursorX + symbolWidth + 8, centerY + 0.5);
      cursorX += widths[index] + itemGap;
    });
    ctx.restore();
  }

  _drawDiamond(ctx, x, y, radius, fill, stroke = '#ffffff') {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y - radius);
    ctx.lineTo(x + radius, y);
    ctx.lineTo(x, y + radius);
    ctx.lineTo(x - radius, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  _drawCircle(ctx, x, y, radius, fill, stroke = '#ffffff') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  _drawTriangle(ctx, x, y, radius, fill, stroke = '#ffffff') {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y - radius);
    ctx.lineTo(x + radius, y + radius * 0.85);
    ctx.lineTo(x - radius, y + radius * 0.85);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  _sampleValueAtTime(samples, timeSec, key) {
    if (samples.length === 0) return 0;
    let chosen = samples[0];
    for (const sample of samples) {
      if (sample.timeSec <= timeSec) chosen = sample;
      else break;
    }
    return chosen[key];
  }

  _renderPositiveLoopAndDownload() {
    const samples = this._getNormalizedSamples();
    const xMax = Math.max(
      10,
      ...samples.map((sample) => sample.timeSec),
      this.waveTransitionTimes[3] || 0
    );
    const rawMaxPoints = Math.max(100, ...samples.map((sample) => sample.points));
    const maxPoints = Math.ceil(rawMaxPoints / 50) * 50;
    const rawMaxZombies = Math.max(1, ...samples.map((sample) => sample.activeZombies));
    const maxZombiesAxis = rawMaxZombies + 2;

    const legendItems = [
      { marker: 'line', color: '#d97706', label: 'Points Balance (PTS)' },
      { marker: 'line', color: '#dc2626', label: 'Active Zombies' },
      { marker: 'diamond', color: '#7c3aed', label: 'Upgrade Purchase (U)' }
    ];

    const layout = this._createChartBase(
      'Positive Feedback Loop: Zombie Elimination, Points Accumulation & Upgrade Reinvestment',
      legendItems,
      xMax
    );
    const { canvas, ctx, margin, plotHeight, right, bottom, xFor } = layout;

    // Horizontal grid & Left Y-Axis (0 to maxPoints in PTS)
    ctx.font = '600 12px Arial, sans-serif';
    for (let tick = 0; tick <= 5; tick++) {
      const value = Math.round((tick / 5) * maxPoints);
      const y = bottom - (tick / 5) * plotHeight;
      ctx.beginPath();
      ctx.moveTo(margin.left, y);
      ctx.lineTo(right, y);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#b45309';
      ctx.textAlign = 'right';
      ctx.fillText(`${value} PTS`, margin.left - 10, y + 4);
    }

    // Right Y-Axis (unscaled true integer count 0 to maxZombies + 2)
    const zombieStep =
      maxZombiesAxis <= 8 ? 1 : maxZombiesAxis <= 16 ? 2 : maxZombiesAxis <= 32 ? 4 : 5;
    for (let count = 0; count <= maxZombiesAxis; count += zombieStep) {
      const y = bottom - (count / maxZombiesAxis) * plotHeight;
      ctx.fillStyle = '#b91c1c';
      ctx.textAlign = 'left';
      ctx.fillText(`${count}`, right + 10, y + 4);
    }
    if (maxZombiesAxis % zombieStep !== 0) {
      const yTop = bottom - plotHeight;
      const prevTickY = bottom - ((Math.floor(maxZombiesAxis / zombieStep) * zombieStep) / maxZombiesAxis) * plotHeight;
      if (prevTickY - yTop >= 14) {
        ctx.fillStyle = '#b91c1c';
        ctx.textAlign = 'left';
        ctx.fillText(`${maxZombiesAxis}`, right + 10, yTop + 4);
      }
    }

    this._drawPlotFrameAndDividers(ctx, layout, xMax);

    const pointsFor = (pts) => bottom - (Math.max(0, pts) / maxPoints) * plotHeight;
    const zombiesFor = (count) => bottom - (Math.max(0, count) / maxZombiesAxis) * plotHeight;

    // Series 1: Points Balance (PTS) — solid amber/gold stepped line (#d97706, 3px)
    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    let prevY = pointsFor(samples[0].points);
    samples.forEach((sample, index) => {
      const x = xFor(sample.timeSec);
      const y = pointsFor(sample.points);
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, prevY);
        ctx.lineTo(x, y);
      }
      prevY = y;
    });
    ctx.stroke();
    ctx.restore();

    // Series 2: Active Zombies — solid crimson line (#dc2626, 2.2px)
    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.2;
    samples.forEach((sample, index) => {
      const x = xFor(sample.timeSec);
      const y = zombiesFor(sample.activeZombies);
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // Event Markers: Upgrade Purchase (U) purple diamonds directly on Points curve
    const seenAtTime = new Map();
    for (const marker of this.events) {
      if (marker.type !== 'UPGRADE') continue;
      const seenIndex = seenAtTime.get(marker.timeSec) || 0;
      seenAtTime.set(marker.timeSec, seenIndex + 1);

      const matchingAtTime = samples.filter((s) => Math.abs(s.timeSec - marker.timeSec) <= 0.05);
      let markerPoints;
      if (matchingAtTime.length > 0) {
        const chosen = matchingAtTime[Math.min(seenIndex, matchingAtTime.length - 1)];
        markerPoints = chosen.points;
      } else {
        markerPoints = this._sampleValueAtTime(samples, marker.timeSec, 'points');
      }

      const x = xFor(marker.timeSec);
      const y = pointsFor(markerPoints);
      this._drawDiamond(ctx, x, y, 7, '#7c3aed', '#ffffff');

      ctx.font = '700 10px Arial, sans-serif';
      ctx.fillStyle = '#5b21b6';
      ctx.textAlign = 'left';
      ctx.fillText('U', x + 9, y + 3);
    }

    // Y-axis titles
    ctx.save();
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillStyle = '#b45309';
    ctx.textAlign = 'center';
    ctx.translate(22, margin.top + plotHeight / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Points Balance (PTS)', 0, 0);
    ctx.restore();

    ctx.save();
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillStyle = '#b91c1c';
    ctx.textAlign = 'center';
    ctx.translate(canvas.width - 22, margin.top + plotHeight / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillText('Active Zombies (Count)', 0, 0);
    ctx.restore();

    this._triggerPngDownload(canvas, 'mound_wars_positive_loop.png');
  }

  _renderNegativeLoopAndDownload() {
    const samples = this._getNormalizedSamples();
    const xMax = Math.max(
      10,
      ...samples.map((sample) => sample.timeSec),
      this.waveTransitionTimes[3] || 0
    );

    const legendItems = [
      { marker: 'line', color: '#16a34a', label: 'Beacon Health (%)' },
      { marker: 'line', color: '#0284c7', label: 'Blaster Energy (%)' },
      { marker: 'circle', color: '#0284c7', label: 'Summit Orb (+18 Energy)' },
      { marker: 'triangle', color: '#9333ea', label: 'Shockwave (S)' }
    ];

    const layout = this._createChartBase(
      'Negative Feedback Loop: Energy Regulation, Orb Replenishment & Beacon Health',
      legendItems,
      xMax
    );
    const { canvas, ctx, margin, plotHeight, right, bottom, xFor } = layout;

    // Single unified Left Y-Axis (0% to 100%)
    ctx.font = '600 12px Arial, sans-serif';
    for (let tick = 0; tick <= 10; tick++) {
      const pct = tick * 10;
      const y = bottom - (tick / 10) * plotHeight;
      ctx.beginPath();
      ctx.moveTo(margin.left, y);
      ctx.lineTo(right, y);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.textAlign = 'right';
      ctx.fillText(`${pct}%`, margin.left - 10, y + 4);
    }

    this._drawPlotFrameAndDividers(ctx, layout, xMax);

    const pctFor = (pct) => bottom - (Math.max(0, Math.min(100, pct)) / 100) * plotHeight;

    // Series 1: Beacon Health (%) — solid emerald line (#16a34a, 3px)
    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 3;
    samples.forEach((sample, index) => {
      const x = xFor(sample.timeSec);
      const y = pctFor(sample.beaconHpPct);
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // Series 2: Blaster Energy (%) — solid sky-blue line (#0284c7, 2.4px)
    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2.4;
    samples.forEach((sample, index) => {
      const x = xFor(sample.timeSec);
      const y = pctFor(sample.blasterEnergyPct);
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // Event Markers: Summit Orb (+18 Energy) on Blaster Energy curve & Shockwave (S) triangles
    for (const marker of this.events) {
      const x = xFor(marker.timeSec);
      if (marker.type === 'ORB_COLLECTED') {
        const energyPct = this._sampleValueAtTime(samples, marker.timeSec, 'blasterEnergyPct');
        const y = pctFor(energyPct);
        this._drawCircle(ctx, x, y, 5.5, '#0284c7', '#ffffff');
      } else if (marker.type === 'PULSE') {
        const y = bottom - 12;
        this._drawTriangle(ctx, x, y, 6, '#9333ea', '#ffffff');
        ctx.font = '700 10px Arial, sans-serif';
        ctx.fillStyle = '#6b21a8';
        ctx.textAlign = 'center';
        ctx.fillText('S', x, y - 10);
      }
    }

    // Left Y-axis title
    ctx.save();
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'center';
    ctx.translate(22, margin.top + plotHeight / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Resource Level (%)', 0, 0);
    ctx.restore();

    this._triggerPngDownload(canvas, 'mound_wars_negative_loop.png');
  }

  _triggerPngDownload(canvas, filename) {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  }
}
// --- END AI GENERATED ---
