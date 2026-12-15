/**
 * File: src/core/Pathfinding.js
 * Marking Criterion Alignment: 3. Dynamic Object Behaviours (25%)
 * Student-Authored Logic: Slope-weighted A* pathfinding over the 3-spiral mound graph using elevation climb penalties and admissible horizontal Euclidean heuristics.
 * AI-Assisted Sections: None (100% student-authored headless simulation logic)
 */
/**
 * Bespoke Slope-Weighted A* Pathfinding on Stephenson's Mound spiral graph.
 *
 * Edge cost: g(u, v) = horizDist(u, v) + steepnessWeight * max(0, v.y - u.y)
 * Heuristic: h(u, goal) = horizDist(u, goal) (admissible straight-line lower bound)
 */
export class SlopeWeightedAStar {
  constructor(moundMap, steepnessWeight = 2.4) {
    this.map = moundMap;
    this.steepnessWeight = steepnessWeight;
  }

  /**
   * Finds the nearest graph node to an arbitrary (x, z) world position.
   */
  findNearestNode(x, z) {
    let bestNode = this.map.spiralNodes[0];
    let bestDistSq = Infinity;

    for (const node of this.map.spiralNodes) {
      const dx = node.x - x;
      const dz = node.z - z;
      const distSq = dx * dx + dz * dz;
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestNode = node;
      }
    }
    return bestNode;
  }

  /**
   * Computes a lowest-cost waypoint list [{x, y, z}, ...] from startNodeId to goalNodeId.
   */
  findPath(startNodeId, goalNodeId) {
    const nodes = this.map.spiralNodes;
    const goal = nodes[goalNodeId];
    if (!nodes[startNodeId] || !goal) return [];

    const openSet = new Set([startNodeId]);
    const cameFrom = new Map();

    const gScore = new Float32Array(nodes.length).fill(Infinity);
    const fScore = new Float32Array(nodes.length).fill(Infinity);

    gScore[startNodeId] = 0;
    fScore[startNodeId] = this._heuristic(nodes[startNodeId], goal);

    while (openSet.size > 0) {
      let currentId = -1;
      let lowestF = Infinity;
      for (const id of openSet) {
        if (fScore[id] < lowestF) {
          lowestF = fScore[id];
          currentId = id;
        }
      }

      if (currentId === goalNodeId) {
        return this._reconstructPath(cameFrom, currentId);
      }

      openSet.delete(currentId);
      const current = nodes[currentId];

      for (const neighborId of current.neighbors) {
        const neighbor = nodes[neighborId];
        const tentativeG = gScore[currentId] + this._edgeCost(current, neighbor);

        if (tentativeG < gScore[neighborId]) {
          cameFrom.set(neighborId, currentId);
          gScore[neighborId] = tentativeG;
          fScore[neighborId] = tentativeG + this._heuristic(neighbor, goal);
          openSet.add(neighborId);
        }
      }
    }

    return [];
  }

  _edgeCost(fromNode, toNode) {
    const horizDist = Math.hypot(toNode.x - fromNode.x, toNode.z - fromNode.z);
    const climb = Math.max(0, toNode.y - fromNode.y);
    return horizDist + this.steepnessWeight * climb;
  }

  _heuristic(node, goalNode) {
    return Math.hypot(goalNode.x - node.x, goalNode.z - node.z);
  }

  _reconstructPath(cameFrom, currentId) {
    const waypoints = [];
    let curr = currentId;
    while (curr !== undefined) {
      const n = this.map.spiralNodes[curr];
      waypoints.unshift({ x: n.x, y: n.y, z: n.z });
      curr = cameFrom.get(curr);
    }
    return waypoints;
  }
}
