import type { HazardZone, LatLng } from '../types/swarm';
import { haversineKm, segmentIntersectsHazard } from './geo';

export interface RouteResult {
  route: LatLng[];
  distanceKm: number;
  hazardAvoidedCount: number;
}

interface GridNode {
  id: string;
  pos: LatLng;
}

/**
 * Generates a local tactical routing graph between start and end with intermediate
 * grid waypoints so A* can route cleanly around active flood/collapse polygons.
 */
export function computeSafeRoute(
  start: LatLng,
  end: LatLng,
  hazards: HazardZone[],
  isAerialDrone = false
): RouteResult {
  const activeHazards = hazards.filter((h) => h.active);

  // Aerial drones can fly over road blockades/bridges, but still avoid severe storm cells
  const relevantHazards = isAerialDrone
    ? activeHazards.filter((h) => h.type === 'storm_cell')
    : activeHazards;

  // Fast path: direct segment is completely clear
  if (!segmentIntersectsHazard(start, end, relevantHazards, 12)) {
    return {
      route: [start, end],
      distanceKm: haversineKm(start, end),
      hazardAvoidedCount: 0,
    };
  }

  // Build a 7x7 bounding grid around start & end with padding
  const minLat = Math.min(start[0], end[0]) - 0.035;
  const maxLat = Math.max(start[0], end[0]) + 0.035;
  const minLng = Math.min(start[1], end[1]) - 0.045;
  const maxLng = Math.max(start[1], end[1]) + 0.045;

  const gridSize = 7;
  const nodes: GridNode[] = [{ id: 'START', pos: start }, { id: 'END', pos: end }];

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const lat = minLat + ((maxLat - minLat) * r) / (gridSize - 1);
      const lng = minLng + ((maxLng - minLng) * c) / (gridSize - 1);
      nodes.push({ id: `G_${r}_${c}`, pos: [lat, lng] });
    }
  }

  // A* search
  const gScore = new Map<string, number>();
  const fScore = new Map<string, number>();
  const cameFrom = new Map<string, string>();
  const openSet = new Set<string>(['START']);

  gScore.set('START', 0);
  fScore.set('START', haversineKm(start, end));

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  while (openSet.size > 0) {
    let currentId = '';
    let lowestF = Infinity;
    for (const id of openSet) {
      const f = fScore.get(id) ?? Infinity;
      if (f < lowestF) {
        lowestF = f;
        currentId = id;
      }
    }

    if (currentId === 'END') {
      const path: LatLng[] = [];
      let curr: string | undefined = 'END';
      while (curr) {
        const node = nodeMap.get(curr);
        if (node) path.unshift(node.pos);
        curr = cameFrom.get(curr);
      }
      let totalKm = 0;
      for (let i = 1; i < path.length; i++) {
        totalKm += haversineKm(path[i - 1], path[i]);
      }
      return {
        route: path,
        distanceKm: totalKm,
        hazardAvoidedCount: relevantHazards.length,
      };
    }

    openSet.delete(currentId);
    const currentNode = nodeMap.get(currentId);
    if (!currentNode) continue;

    for (const neighbor of nodes) {
      if (neighbor.id === currentId) continue;
      const dist = haversineKm(currentNode.pos, neighbor.pos);
      // Limit edge length to keep routes realistic
      if (dist > 6.5 && neighbor.id !== 'END' && currentId !== 'START') continue;

      const hitsHazard = segmentIntersectsHazard(currentNode.pos, neighbor.pos, relevantHazards, 8);
      // Heavy penalty for hazard intersection so A* strongly prefers safe detours
      const edgeCost = hitsHazard ? dist + 500 : dist;
      const tentativeG = (gScore.get(currentId) ?? Infinity) + edgeCost;

      if (tentativeG < (gScore.get(neighbor.id) ?? Infinity)) {
        cameFrom.set(neighbor.id, currentId);
        gScore.set(neighbor.id, tentativeG);
        fScore.set(neighbor.id, tentativeG + haversineKm(neighbor.pos, end));
        openSet.add(neighbor.id);
      }
    }
  }

  // Fallback if completely boxed in
  return {
    route: [start, end],
    distanceKm: haversineKm(start, end),
    hazardAvoidedCount: 0,
  };
}
