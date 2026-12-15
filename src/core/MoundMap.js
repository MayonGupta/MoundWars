/**
 * File: src/core/MoundMap.js
 * Marking Criterion Alignment: 3. Dynamic Object Behaviours (25%)
 * Student-Authored Logic: Radial heightfield model of The Mound at Josephine Butler College (Durham), finite-difference slope gradient calculation, and 3-spiral navigation graph construction.
 * AI-Assisted Sections: None (100% student-authored headless simulation logic)
 */
// Keep terrain geometry and spiral routing headless so core physics remain independent of rendering libraries.
export class MoundMap {
  constructor() {
    this.baseRadius = 26.0;
    this.summitRadius = 6.5;
    this.patrolRadius = 5.3;
    this.beaconRadius = 1.6;
    this.summitHeight = 10.0;

    this.spiralNodes = this._buildSpiralGraph();
  }

  getHeight(x, z) {
    const r = Math.hypot(x, z);
    if (r <= this.summitRadius) return this.summitHeight;
    if (r >= this.baseRadius) return 0;

    const t = (this.baseRadius - r) / (this.baseRadius - this.summitRadius);
    return this.summitHeight * Math.pow(t, 1.15);
  }

  getSlope(x, z) {
    const eps = 0.25;
    const hCenter = this.getHeight(x, z);
    const dx = (this.getHeight(x + eps, z) - hCenter) / eps;
    const dz = (this.getHeight(x, z + eps) - hCenter) / eps;
    return Math.hypot(dx, dz);
  }

  _buildSpiralGraph() {
    const nodes = [];
    const numSpirals = 3;
    const stepsPerSpiral = 14;
    const totalTwist = Math.PI * 1.65;

    for (let s = 0; s < numSpirals; s++) {
      const baseAngle = (s * Math.PI * 2) / numSpirals;
      for (let i = 0; i <= stepsPerSpiral; i++) {
        const progress = i / stepsPerSpiral;
        const r = this.baseRadius - progress * (this.baseRadius - (this.summitRadius + 0.3));
        const angle = baseAngle + progress * totalTwist;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        const y = this.getHeight(x, z);

        nodes.push({
          id: s * (stepsPerSpiral + 1) + i,
          spiral: s,
          step: i,
          x,
          y,
          z,
          neighbors: []
        });
      }
    }

    const stride = stepsPerSpiral + 1;
    for (let s = 0; s < numSpirals; s++) {
      for (let i = 0; i < stepsPerSpiral; i++) {
        const curr = nodes[s * stride + i];
        const next = nodes[s * stride + i + 1];
        curr.neighbors.push(next.id);
        next.neighbors.push(curr.id);

        if (i === 4 || i === 9) {
          const nextSpiral = (s + 1) % numSpirals;
          const bridge = nodes[nextSpiral * stride + i];
          curr.neighbors.push(bridge.id);
          bridge.neighbors.push(curr.id);
        }
      }
    }

    return nodes;
  }
}
