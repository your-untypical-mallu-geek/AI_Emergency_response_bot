import type { HazardZone, LatLng } from '../types/swarm';

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes Haversine distance in kilometers between two LatLng coordinates.
 */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Ray-casting algorithm to determine if a point lies inside a polygon.
 */
export function isPointInPolygon(point: LatLng, polygon: LatLng[]): boolean {
  if (polygon.length < 3) return false;
  const [x, y] = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Checks if a line segment between two points intersects any active hazard zone.
 * Samples intermediate points along the segment for fast, deterministic collision detection.
 */
export function segmentIntersectsHazard(
  a: LatLng,
  b: LatLng,
  hazards: HazardZone[],
  samples = 8
): boolean {
  const activeHazards = hazards.filter((h) => h.active);
  if (activeHazards.length === 0) return false;

  for (let s = 0; s <= samples; s++) {
    const t = s / samples;
    const pt: LatLng = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (const hazard of activeHazards) {
      if (isPointInPolygon(pt, hazard.polygon)) {
        return true;
      }
      const distMeters = haversineKm(pt, hazard.center) * 1000;
      if (distMeters <= hazard.radiusMeters) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Builds a Google Maps Directions deep-link with safe waypoints.
 */
export function buildGoogleMapsDeepLink(route: LatLng[]): string {
  if (route.length < 2) {
    return 'https://www.google.com/maps';
  }
  const origin = `${route[0][0].toFixed(5)},${route[0][1].toFixed(5)}`;
  const destination = `${route[route.length - 1][0].toFixed(5)},${route[route.length - 1][1].toFixed(5)}`;
  const middle = route.slice(1, -1);

  const params = new URLSearchParams({
    api: '1',
    origin,
    destination,
    travelmode: 'driving',
  });

  if (middle.length > 0) {
    const waypoints = middle
      .slice(0, 6)
      .map((pt) => `${pt[0].toFixed(5)},${pt[1].toFixed(5)}`)
      .join('|');
    params.set('waypoints', waypoints);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
