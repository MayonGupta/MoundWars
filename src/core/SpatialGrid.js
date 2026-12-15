/**
 * File: src/core/SpatialGrid.js
 * Marking Criterion Alignment: 3. Dynamic Object Behaviours (25%)
 * Student-Authored Logic: Contiguous 1D-flattened spatial hash grid, 3x3 neighbourhood queries, and inverse-distance crowd separation steering with deterministic co-location tie-breaking.
 * AI-Assisted Sections: None (100% student-authored headless simulation logic)
 */
/**
 * Flattened 1D Spatial Hash Grid & Crowd Separation Steering (Lecture 1 Grid Quantization).
 *
 * Maps continuous world (x, z) coordinates onto a contiguous 1D array of spatial cells:
 *   cellX = floor((x + halfSpan) / cellSize)
 *   cellZ = floor((z + halfSpan) / cellSize)
 *   index = cellZ * gridWidth + cellX
 *
 * Enables O(1) cell insertion and localized 3x3 neighborhood queries so zombies spread
 * naturally across Stephenson's Mound spiral pathways without overlapping.
 */
export class SpatialHashGrid {
  constructor(worldRadius = 35, cellSize = 2.0) {
    this.cellSize = cellSize;
    this.halfSpan = worldRadius;
    this.gridWidth = Math.ceil((worldRadius * 2) / cellSize);
    this.totalCells = this.gridWidth * this.gridWidth;

    // Contiguous 1D bucket array for cache-friendly spatial indexing
    this.cells = Array.from({ length: this.totalCells }, () => []);
  }

  clear() {
    for (let i = 0; i < this.totalCells; i++) {
      this.cells[i].length = 0;
    }
  }

  _toCellCoords(x, z) {
    const cx = Math.max(
      0,
      Math.min(this.gridWidth - 1, Math.floor((x + this.halfSpan) / this.cellSize))
    );
    const cz = Math.max(
      0,
      Math.min(this.gridWidth - 1, Math.floor((z + this.halfSpan) / this.cellSize))
    );
    return { cx, cz };
  }

  _flattenIndex(cx, cz) {
    return cz * this.gridWidth + cx;
  }

  /**
   * Rebuilds the 1D spatial grid from current entity positions.
   */
  rebuild(entities) {
    this.clear();
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      const { cx, cz } = this._toCellCoords(e.x, e.z);
      const idx = this._flattenIndex(cx, cz);
      this.cells[idx].push(e);
    }
  }

  /**
   * Queries all entities within `radius` of (x, z) by inspecting only the 3x3
   * surrounding grid cells.
   */
  queryRadius(x, z, radius, excludeId = -1) {
    const results = [];
    const { cx, cz } = this._toCellCoords(x, z);
    const radiusSq = radius * radius;

    for (let dz = -1; dz <= 1; dz++) {
      const nz = cz + dz;
      if (nz < 0 || nz >= this.gridWidth) continue;

      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx;
        if (nx < 0 || nx >= this.gridWidth) continue;

        const bucket = this.cells[this._flattenIndex(nx, nz)];
        for (let i = 0; i < bucket.length; i++) {
          const other = bucket[i];
          if (other.id === excludeId) continue;

          const distSq = (other.x - x) ** 2 + (other.z - z) ** 2;
          if (distSq <= radiusSq) {
            results.push(other);
          }
        }
      }
    }

    return results;
  }

  /**
   * Computes a normalized/weighted 2D separation steering vector (sx, sz)
   * using inverse-distance repulsion from nearby zombies.
   */
  computeSeparation(zombie, desiredSpacing = 1.45) {
    const neighbors = this.queryRadius(zombie.x, zombie.z, desiredSpacing, zombie.id);
    let steerX = 0;
    let steerZ = 0;

    for (let i = 0; i < neighbors.length; i++) {
      const other = neighbors[i];
      let dx = zombie.x - other.x;
      let dz = zombie.z - other.z;
      let dist = Math.hypot(dx, dz);

      // Deterministic tie-breaker if two entities occupy identical coordinates
      if (dist < 0.0001) {
        const angle = (zombie.id * 2.39996) % (Math.PI * 2);
        dx = Math.cos(angle) * 0.05;
        dz = Math.sin(angle) * 0.05;
        dist = 0.05;
      }

      if (dist < desiredSpacing) {
        const strength = (desiredSpacing - dist) / desiredSpacing;
        steerX += (dx / dist) * strength;
        steerZ += (dz / dist) * strength;
      }
    }

    return { sx: steerX, sz: steerZ };
  }
}
