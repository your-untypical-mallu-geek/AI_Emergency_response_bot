import { describe, expect, it } from 'vitest';
import { computeSafeRoute } from '../engine/pathfinder';
import { segmentIntersectsHazard } from '../engine/geo';
import type { HazardZone, LatLng } from '../types/swarm';

describe('computeSafeRoute (A* Hazard Pathfinder)', () => {
  const floodHazard: HazardZone = {
    id: 'haz-test-1',
    name: 'Test Flood Polygon',
    type: 'flash_flood',
    severity: 'critical',
    center: [29.76, -95.36],
    radiusMeters: 900,
    polygon: [
      [29.768, -95.368],
      [29.768, -95.352],
      [29.752, -95.352],
      [29.752, -95.368],
    ],
    active: true,
    createdAt: Date.now(),
  };

  it('returns a direct route when no hazards intersect', () => {
    const start: LatLng = [29.79, -95.39];
    const end: LatLng = [29.795, -95.38];
    const res = computeSafeRoute(start, end, [floodHazard], false);
    expect(res.route.length).toBe(2);
    expect(res.hazardAvoidedCount).toBe(0);
  });

  it('routes around active flood polygons for ground vehicles', () => {
    const start: LatLng = [29.76, -95.38];
    const end: LatLng = [29.76, -95.34];
    const res = computeSafeRoute(start, end, [floodHazard], false);
    expect(res.route.length).toBeGreaterThan(2);
    expect(res.hazardAvoidedCount).toBeGreaterThan(0);

    // Verify no segment in the computed route intersects the flood polygon
    for (let i = 1; i < res.route.length; i++) {
      expect(segmentIntersectsHazard(res.route[i - 1], res.route[i], [floodHazard])).toBe(false);
    }
  });
});
