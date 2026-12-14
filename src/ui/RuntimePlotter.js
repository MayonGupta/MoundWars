// --- BEGIN AI GENERATED: GitHub Copilot ---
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
    if (waveNumber > 1) this.waveTransitionTimes[waveNumber] = timeSec;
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
    this.renderAndDownload();
  }

  renderAndDownload() {
    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 650;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const margin = { left: 82, right: 110, top: 82, bottom: 90 };
    const plotWidth = canvas.width - margin.left - margin.right;
    const plotHeight = canvas.height - margin.top - margin.bottom;
    const right = margin.left + plotWidth;
    const bottom = margin.top + plotHeight;

    ctx.font = '700 24px Arial, sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Mound Wars: Runtime Resource, Points & Enemy Population Dynamics Across Waves 1-3',
      canvas.width / 2,
      42
    );

    const xMax = Math.max(
      10,
      ...this.samples.map((sample) => sample.timeSec),
      this.waveTransitionTimes[3] || 0
    );
    const maxPoints = Math.max(100, ...this.samples.map((sample) => sample.points));

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;

    const waveRegions = [
      [0, this.waveTransitionTimes[2] || xMax / 3, '#ecfdf5', 'WAVE 1'],
      [
        this.waveTransitionTimes[2] || xMax / 3,
        this.waveTransitionTimes[3] || (xMax * 2) / 3,
        '#eff6ff',
        'WAVE 2'
      ],
      [this.waveTransitionTimes[3] || (xMax * 2) / 3, xMax, '#fef2f2', 'WAVE 3']
    ];
    for (const [start, end, color, label] of waveRegions) {
      const x1 = margin.left + (start / xMax) * plotWidth;
      const x2 = margin.left + (end / xMax) * plotWidth;
      ctx.fillStyle = color;
      ctx.fillRect(x1, margin.top, x2 - x1, plotHeight);
      ctx.fillStyle = '#334155';
      ctx.font = '700 13px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, (x1 + x2) / 2, margin.top - 12);
    }

    ctx.textAlign = 'left';
    ctx.font = '12px Arial, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    for (let tick = 0; tick <= 10; tick++) {
      const y = bottom - (tick / 10) * plotHeight;
      ctx.beginPath();
      ctx.moveTo(margin.left, y);
      ctx.lineTo(right, y);
      ctx.strokeStyle = '#e2e8f0';
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'right';
      ctx.fillText(`${tick * 10}%`, margin.left - 10, y + 4);

      ctx.textAlign = 'left';
      ctx.fillText(`${Math.round((tick / 10) * maxPoints)} PTS`, right + 10, y + 4);
    }

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(margin.left, margin.top, plotWidth, plotHeight);
    ctx.stroke();

    for (let index = 1; index < 3; index++) {
      const transition = this.waveTransitionTimes[index + 1];
      if (transition === null) continue;
      const x = margin.left + (transition / xMax) * plotWidth;
      ctx.save();
      ctx.setLineDash([8, 7]);
      ctx.strokeStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(x, margin.top);
      ctx.lineTo(x, bottom);
      ctx.stroke();
      ctx.restore();
    }

    const xFor = (time) => margin.left + (time / xMax) * plotWidth;
    const leftFor = (pct) => bottom - (pct / 100) * plotHeight;
    const pointsFor = (points) => bottom - (points / maxPoints) * plotHeight;
    const zombiesFor = (count) => bottom - (count / 20) * plotHeight;

    const drawSeries = (key, color, width, yMapper) => {
      if (this.samples.length === 0) return;
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      this.samples.forEach((sample, index) => {
        const x = xFor(sample.timeSec);
        const y = yMapper(sample[key]);
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };

    drawSeries('beaconHpPct', '#16a34a', 3, leftFor);
    drawSeries('blasterEnergyPct', '#0284c7', 2.5, leftFor);
    drawSeries('points', '#d97706', 2.5, pointsFor);
    drawSeries('activeZombies', '#dc2626', 2.2, zombiesFor);

    ctx.textAlign = 'center';
    ctx.font = '700 14px Arial, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText('Elapsed Combat Time (s)', margin.left + plotWidth / 2, canvas.height - 22);

    ctx.save();
    ctx.translate(20, margin.top + plotHeight / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Left Axis: Beacon & Blaster (%)', 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(canvas.width - 25, margin.top + plotHeight / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(`Right Axis: PTS / Zombies (scaled to 20)`, 0, 0);
    ctx.restore();

    const legend = [
      ['Beacon Integrity (%)', '#16a34a'],
      ['Blaster Energy (%)', '#0284c7'],
      ['Points Balance (PTS)', '#d97706'],
      ['Active Zombies (×10 plot scale)', '#dc2626']
    ];
    ctx.font = '700 13px Arial, sans-serif';
    let legendX = margin.left;
    for (const [label, color] of legend) {
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(legendX, 68);
      ctx.lineTo(legendX + 30, 68);
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillText(label, legendX + 38, 73);
      legendX += ctx.measureText(label).width + 82;
    }

    for (const marker of this.events) {
      const x = xFor(marker.timeSec);
      let color = '#7c3aed';
      let symbol = 'O';
      if (marker.type === 'PULSE') {
        color = '#9333ea';
        symbol = 'S';
      } else if (marker.type === 'UPGRADE') {
        color = '#d97706';
        symbol = 'U';
      } else if (marker.type === 'ORB_COLLECTED') {
        color = '#0284c7';
        symbol = '•';
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, bottom - 8, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 9px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(symbol, x, bottom - 16);
    }

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'mound_wars_runtime_plot.png';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    }, 'image/png');
  }
}
// --- END AI GENERATED ---
