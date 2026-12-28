const EARTH_RADIUS_METERS = 6_371_008.8;

export interface GeoPoint {
  longitude: number;
  latitude: number;
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Computes spherical great-circle distance in meters (WGS-84 mean radius),
 * closely matching PostGIS ST_Distance on geography(Point, 4326).
 */
export function haversineDistanceMeters(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);

  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return Math.round(EARTH_RADIUS_METERS * c * 100) / 100;
}

/**
 * Computes initial compass heading in degrees (0-360, clockwise from true North).
 */
export function calculateBearingDegrees(from: GeoPoint, to: GeoPoint): number {
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);
  const dLon = toRadians(to.longitude - from.longitude);

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);

  return Math.round(((toDegrees(Math.atan2(y, x)) + 360) % 360) * 10) / 10;
}

export type CardinalDirection = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

const CARDINALS: readonly CardinalDirection[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/**
 * Converts a compass bearing in degrees (0-360, clockwise from true North) into an 8-point cardinal direction.
 */
export function headingToCardinal(degrees: number): CardinalDirection {
  const normalized = ((degrees % 360) + 360) % 360;
  const idx = Math.round(normalized / 45) % 8;
  return CARDINALS[idx]!;
}

export interface MovementTelemetryInput {
  currentLocation: GeoPoint;
  existingPreviousLocation: GeoPoint | null;
  currentTelemetry: {
    heading?: number;
    speedMps?: number;
    accuracyMeters?: number;
    lastMovedAt?: string;
    previousMovedAt?: string;
    headingSource?: 'reported' | 'derived';
  } | null;
  currentUpdatedAt?: string | null;
  nextLocation: GeoPoint;
  movedAt: string;
  reportedHeading?: number;
  reportedSpeedMps?: number;
  reportedAccuracyMeters?: number;
  /** Minimum displacement (m) to recompute derived heading (prevents GPS jitter spinning when stopped). */
  minHeadingDistanceMeters?: number;
  /** Maximum elapsed seconds between previous and current ping to auto-derive heading/speed. */
  maxDeriveAgeSeconds?: number;
  /** Minimum elapsed seconds to compute derived speed (prevents divide-by-zero / burst spikes). */
  minSpeedDeltaSeconds?: number;
  /** Maximum realistic auto-derived speed in m/s (~540 km/h). */
  maxDerivedSpeedMps?: number;
}

export interface ComputedMovementTelemetry {
  previousLocation: GeoPoint | null;
  movedDistanceMeters: number;
  telemetry: {
    heading?: number;
    speedMps?: number;
    accuracyMeters?: number;
    lastMovedAt: string;
    previousMovedAt?: string;
    headingSource?: 'reported' | 'derived';
  };
}

/**
 * Computes `previousLocation`, auto-derived compass `heading`, and auto-derived `speedMps`
 * from a previous -> current coordinate transition with GPS jitter deadband and stale-gap protection.
 */
export function computeMovementTelemetry(input: MovementTelemetryInput): ComputedMovementTelemetry {
  const minHeadingDist = input.minHeadingDistanceMeters ?? 3;
  const maxAgeSec = input.maxDeriveAgeSeconds ?? 300;
  const minSpeedDtSec = input.minSpeedDeltaSeconds ?? 0.5;
  const maxDerivedSpeed = input.maxDerivedSpeedMps ?? 150;

  const accuracy = input.reportedAccuracyMeters ?? input.currentTelemetry?.accuracyMeters;
  const deadbandMeters = Math.min(20, Math.max(minHeadingDist, (accuracy ?? 0) * 0.5));

  const displacement = haversineDistanceMeters(input.currentLocation, input.nextLocation);
  const prevTimestamp = input.currentTelemetry?.lastMovedAt ?? input.currentUpdatedAt ?? undefined;
  const prevMs = prevTimestamp ? Date.parse(prevTimestamp) : Number.NaN;
  const nextMs = Date.parse(input.movedAt);
  const dtSeconds =
    Number.isFinite(prevMs) && Number.isFinite(nextMs) ? (nextMs - prevMs) / 1000 : null;
  const isFresh = dtSeconds === null || (dtSeconds >= 0 && dtSeconds <= maxAgeSec);

  const previousLocation =
    displacement > 0
      ? { longitude: input.currentLocation.longitude, latitude: input.currentLocation.latitude }
      : input.existingPreviousLocation;
  const previousMovedAt =
    displacement > 0 ? prevTimestamp : input.currentTelemetry?.previousMovedAt;

  let heading = input.currentTelemetry?.heading;
  let headingSource = input.currentTelemetry?.headingSource;

  if (input.reportedHeading !== undefined) {
    heading = input.reportedHeading;
    headingSource = 'reported';
  } else if (displacement >= deadbandMeters && isFresh) {
    heading = calculateBearingDegrees(input.currentLocation, input.nextLocation);
    headingSource = 'derived';
  }

  let speedMps = input.currentTelemetry?.speedMps;
  if (input.reportedSpeedMps !== undefined) {
    speedMps = input.reportedSpeedMps;
  } else if (dtSeconds !== null && dtSeconds >= minSpeedDtSec && dtSeconds <= maxAgeSec) {
    if (displacement < deadbandMeters) {
      speedMps = 0;
    } else {
      const candidate = Math.round((displacement / dtSeconds) * 100) / 100;
      if (candidate <= maxDerivedSpeed) {
        speedMps = candidate;
      }
    }
  }

  return {
    previousLocation,
    movedDistanceMeters: displacement,
    telemetry: {
      ...(heading !== undefined ? { heading } : {}),
      ...(speedMps !== undefined ? { speedMps } : {}),
      ...(accuracy !== undefined ? { accuracyMeters: accuracy } : {}),
      lastMovedAt: input.movedAt,
      ...(previousMovedAt !== undefined ? { previousMovedAt } : {}),
      ...(headingSource !== undefined ? { headingSource } : {}),
    },
  };
}

export function formatCoordinates(loc: GeoPoint, precision = 4): string {
  const latDir = loc.latitude >= 0 ? 'N' : 'S';
  const lonDir = loc.longitude >= 0 ? 'E' : 'W';
  return `${Math.abs(loc.latitude).toFixed(precision)}° ${latDir}, ${Math.abs(loc.longitude).toFixed(precision)}° ${lonDir}`;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(meters < 10_000 ? 2 : 1)} km`;
}

export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * Ensures a GeoJSON linear ring is closed (last coordinate === first coordinate).
 */
export function normalizePolygonRing(coords: Array<[number, number]>): Array<[number, number]> {
  if (coords.length === 0) return [];
  const ring: Array<[number, number]> = coords.map(([longitude, latitude]) => [longitude, latitude]);
  const first = ring[0]!;
  const last = ring[ring.length - 1]!;
  if (first[0] !== last[0] || first[1] !== last[1]) {
    ring.push([first[0], first[1]]);
  }
  return ring;
}

/**
 * Approximates a geodesic circle as a closed GeoJSON linear ring [longitude, latitude][],
 * allowing circles to share the same PostGIS geography(MultiPolygon, 4326) GIST index.
 */
export function circleToPolygonRing(
  center: GeoPoint,
  radiusMeters: number,
  steps = 48,
): Array<[number, number]> {
  const latRad = toRadians(center.latitude);
  const angularDist = radiusMeters / EARTH_RADIUS_METERS;
  const ring: Array<[number, number]> = [];

  for (let i = 0; i < steps; i += 1) {
    const bearing = (2 * Math.PI * i) / steps;
    const sinLat =
      Math.sin(latRad) * Math.cos(angularDist) +
      Math.cos(latRad) * Math.sin(angularDist) * Math.cos(bearing);
    const destLat = Math.asin(Math.max(-1, Math.min(1, sinLat)));
    const destLon =
      toRadians(center.longitude) +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angularDist) * Math.cos(latRad),
        Math.cos(angularDist) - Math.sin(latRad) * Math.sin(destLat),
      );
    ring.push([
      Number(toDegrees(destLon).toFixed(6)),
      Number(toDegrees(destLat).toFixed(6)),
    ]);
  }
  return normalizePolygonRing(ring);
}

/**
 * Computes the arithmetic centroid of a GeoJSON linear ring.
 */
export function polygonCentroid(ring: Array<[number, number]>): GeoPoint {
  if (ring.length === 0) return { longitude: 0, latitude: 0 };
  const isClosed =
    ring.length > 1 &&
    ring[0]![0] === ring[ring.length - 1]![0] &&
    ring[0]![1] === ring[ring.length - 1]![1];
  const unique = isClosed ? ring.slice(0, -1) : ring;
  if (unique.length === 0) return { longitude: 0, latitude: 0 };
  let sumLon = 0;
  let sumLat = 0;
  for (const [longitude, latitude] of unique) {
    sumLon += longitude;
    sumLat += latitude;
  }
  return {
    longitude: Number((sumLon / unique.length).toFixed(6)),
    latitude: Number((sumLat / unique.length).toFixed(6)),
  };
}

export type AreaGeometryLike =
  | { type: 'Polygon'; coordinates: Array<Array<[number, number]>> }
  | { type: 'MultiPolygon'; coordinates: Array<Array<Array<[number, number]>>> };

function ringAreaEstimate(ring: Array<[number, number]>): number {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i += 1) {
    const [x1, y1] = ring[i]!;
    const [x2, y2] = ring[i + 1]!;
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area) / 2;
}

/**
 * Returns the primary (largest-area) polygon rings from a Polygon or MultiPolygon.
 */
export function extractPrimaryPolygonRings(geometry: AreaGeometryLike): Array<Array<[number, number]>> {
  if (geometry.type === 'Polygon') {
    return geometry.coordinates.map((ring) => normalizePolygonRing(ring));
  }
  let best: Array<Array<[number, number]>> = [[]];
  let bestArea = -1;
  for (const poly of geometry.coordinates) {
    const outer = normalizePolygonRing(poly[0] ?? []);
    const area = ringAreaEstimate(outer);
    if (area > bestArea) {
      bestArea = area;
      best = poly.map((r) => normalizePolygonRing(r));
    }
  }
  return best;
}

export function geometryCentroid(geometry: AreaGeometryLike): GeoPoint {
  const primary = extractPrimaryPolygonRings(geometry);
  return polygonCentroid(primary[0] ?? []);
}

export function geometryBbox(geometry: AreaGeometryLike): [number, number, number, number] {
  let minLongitude = 180;
  let minLatitude = 90;
  let maxLongitude = -180;
  let maxLatitude = -90;
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  for (const poly of polygons) {
    for (const ring of poly) {
      for (const [longitude, latitude] of ring) {
        if (longitude < minLongitude) minLongitude = longitude;
        if (latitude < minLatitude) minLatitude = latitude;
        if (longitude > maxLongitude) maxLongitude = longitude;
        if (latitude > maxLatitude) maxLatitude = latitude;
      }
    }
  }
  return [minLongitude, minLatitude, maxLongitude, maxLatitude];
}

export function countGeometryVertices(geometry: AreaGeometryLike): number {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  let total = 0;
  for (const poly of polygons) {
    for (const ring of poly) {
      total += ring.length;
    }
  }
  return total;
}

/**
 * Converts a GeoJSON polygon linear ring to EWKT for PostGIS geography(Polygon, 4326).
 */
export function polygonRingToWkt(ring: Array<[number, number]>): string {
  const closed = normalizePolygonRing(ring);
  const pairs = closed.map(([longitude, latitude]) => `${longitude} ${latitude}`).join(', ');
  return `SRID=4326;POLYGON((${pairs}))`;
}

/**
 * Converts a Polygon (with optional holes) or MultiPolygon into EWKT MultiPolygon for PostGIS geography(MultiPolygon, 4326).
 */
export function geometryToMultiPolygonWkt(geometry: AreaGeometryLike): string {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const polyStrings = polygons
    .map((rings) => {
      const ringStrings = rings
        .map((ring) => {
          const closed = normalizePolygonRing(ring);
          if (closed.length < 4) return null;
          return `(${closed.map(([longitude, latitude]) => `${longitude} ${latitude}`).join(', ')})`;
        })
        .filter((s): s is string => s !== null);
      if (ringStrings.length === 0) return null;
      return `(${ringStrings.join(', ')})`;
    })
    .filter((s): s is string => s !== null);

  return `SRID=4326;MULTIPOLYGON(${polyStrings.join(', ')})`;
}

function perpendicularDistanceSq(
  pt: [number, number],
  lineStart: [number, number],
  lineEnd: [number, number],
): number {
  let x = lineStart[0];
  let y = lineStart[1];
  let dx = lineEnd[0] - x;
  let dy = lineEnd[1] - y;

  if (dx !== 0 || dy !== 0) {
    const t = ((pt[0] - x) * dx + (pt[1] - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) {
      x = lineEnd[0];
      y = lineEnd[1];
    } else if (t > 0) {
      x += dx * t;
      y += dy * t;
    }
  }

  dx = pt[0] - x;
  dy = pt[1] - y;
  return dx * dx + dy * dy;
}

function douglasPeucker(points: Array<[number, number]>, sqTolerance: number): Array<[number, number]> {
  if (points.length <= 2) return points;
  let maxDistSq = 0;
  let maxIdx = 0;
  const first = points[0]!;
  const last = points[points.length - 1]!;

  for (let i = 1; i < points.length - 1; i += 1) {
    const dSq = perpendicularDistanceSq(points[i]!, first, last);
    if (dSq > maxDistSq) {
      maxDistSq = dSq;
      maxIdx = i;
    }
  }

  if (maxDistSq > sqTolerance) {
    const left = douglasPeucker(points.slice(0, maxIdx + 1), sqTolerance);
    const right = douglasPeucker(points.slice(maxIdx), sqTolerance);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

/**
 * Simplifies a closed GeoJSON linear ring using Douglas-Peucker while preserving a valid >= 4-point closed ring.
 */
export function simplifyPolygonRing(
  ring: Array<[number, number]>,
  toleranceDeg = 0.0005,
  maxVertices = 250,
): Array<[number, number]> {
  const closed = normalizePolygonRing(ring);
  if (closed.length <= 6) return closed;

  let tol = Math.max(0, toleranceDeg);
  const open = closed.slice(0, -1);

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const simplified = douglasPeucker([...open, open[0]!], tol * tol);
    const candidate = normalizePolygonRing(simplified);
    if (candidate.length >= 4 && candidate.length <= maxVertices) {
      return candidate.map(([longitude, latitude]) => [
        Number(longitude.toFixed(6)),
        Number(latitude.toFixed(6)),
      ]);
    }
    if (candidate.length < 4) {
      break;
    }
    tol = tol === 0 ? 0.0005 : tol * 1.8;
  }

  if (open.length + 1 > maxVertices) {
    const step = Math.ceil(open.length / Math.max(4, maxVertices - 1));
    const sampled: Array<[number, number]> = [];
    for (let i = 0; i < open.length; i += step) {
      const [longitude, latitude] = open[i]!;
      sampled.push([Number(longitude.toFixed(6)), Number(latitude.toFixed(6))]);
    }
    return normalizePolygonRing(sampled.length >= 3 ? sampled : open.slice(0, 3));
  }

  return closed;
}

export function simplifyGeometry<T extends AreaGeometryLike>(
  geometry: T,
  toleranceDeg = 0.0005,
  maxVerticesPerRing = 250,
): T {
  if (geometry.type === 'Polygon') {
    return {
      type: 'Polygon',
      coordinates: geometry.coordinates.map((r) => simplifyPolygonRing(r, toleranceDeg, maxVerticesPerRing)),
    } as T;
  }
  return {
    type: 'MultiPolygon',
    coordinates: geometry.coordinates.map((poly) =>
      poly.map((r) => simplifyPolygonRing(r, toleranceDeg, maxVerticesPerRing)),
    ),
  } as T;
}

function pointOnSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): boolean {
  const eps = 1e-10;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const sqLen = dx * dx + dy * dy;
  if (sqLen < 1e-18) {
    return Math.abs(px - x1) <= eps && Math.abs(py - y1) <= eps;
  }
  const cross = (py - y1) * dx - (px - x1) * dy;
  if (Math.abs(cross) > eps) return false;
  const dot = (px - x1) * dx + (py - y1) * dy;
  if (dot < -eps) return false;
  return dot <= sqLen + eps;
}

/**
 * Boundary-inclusive ray-casting point-in-polygon check matching PostGIS ST_Covers.
 */
export function pointInPolygon(point: GeoPoint, ring: Array<[number, number]>): boolean {
  const closed = normalizePolygonRing(ring);
  if (closed.length < 4) return false;

  const px = point.longitude;
  const py = point.latitude;
  let inside = false;

  for (let i = 0; i < closed.length - 1; i += 1) {
    const [xi, yi] = closed[i]!;
    const [xj, yj] = closed[i + 1]!;
    if (pointOnSegment(px, py, xi, yi, xj, yj)) {
      return true;
    }
    const intersects =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }

  return inside;
}

function pointStrictlyInsideRing(point: GeoPoint, ring: Array<[number, number]>): boolean {
  const closed = normalizePolygonRing(ring);
  if (closed.length < 4) return false;
  const px = point.longitude;
  const py = point.latitude;
  let inside = false;
  for (let i = 0; i < closed.length - 1; i += 1) {
    const [xi, yi] = closed[i]!;
    const [xj, yj] = closed[i + 1]!;
    if (pointOnSegment(px, py, xi, yi, xj, yj)) {
      return false;
    }
    const intersects =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

/**
 * Evaluates point containment for a Polygon with optional interior hole rings (rings[1..]).
 */
export function pointInPolygonWithHoles(
  point: GeoPoint,
  rings: Array<Array<[number, number]>>,
): boolean {
  const outer = rings[0];
  if (!outer || !pointInPolygon(point, outer)) return false;
  for (let i = 1; i < rings.length; i += 1) {
    const hole = rings[i];
    if (hole && pointStrictlyInsideRing(point, hole)) {
      return false;
    }
  }
  return true;
}

/**
 * Evaluates point containment for either a GeoJSON Polygon (with holes) or MultiPolygon.
 */
export function pointInGeometry(point: GeoPoint, geometry: AreaGeometryLike): boolean {
  if (geometry.type === 'Polygon') {
    return pointInPolygonWithHoles(point, geometry.coordinates);
  }
  for (const poly of geometry.coordinates) {
    if (pointInPolygonWithHoles(point, poly)) {
      return true;
    }
  }
  return false;
}

export function pointInBbox(point: GeoPoint, bbox: [number, number, number, number]): boolean {
  const [minLongitude, minLatitude, maxLongitude, maxLatitude] = bbox;
  return (
    point.longitude >= minLongitude &&
    point.longitude <= maxLongitude &&
    point.latitude >= minLatitude &&
    point.latitude <= maxLatitude
  );
}

export function pointInZone(
  point: GeoPoint,
  zone: {
    shape: 'polygon' | 'circle';
    geometry?: AreaGeometryLike | null;
    polygon: { type?: 'Polygon'; coordinates: Array<Array<[number, number]>> };
    center: GeoPoint;
    radiusMeters: number | null;
  },
): boolean {
  if (zone.shape === 'circle' && zone.radiusMeters !== null) {
    return haversineDistanceMeters(zone.center, point) <= zone.radiusMeters;
  }
  if (zone.geometry) {
    return pointInGeometry(point, zone.geometry);
  }
  return pointInPolygonWithHoles(point, zone.polygon.coordinates ?? []);
}
