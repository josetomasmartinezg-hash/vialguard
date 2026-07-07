import { prisma } from "./db";
import { normalizePlate } from "./types";

export interface TrackPoint {
  id: string;
  sequence: number;
  capturedAt: string;
  plate: string;
  latitude: number;
  longitude: number;
  cameraId: string;
  cameraName: string;
  zone: string;
  address?: string | null;
  direction?: string | null;
  speedKmh?: number | null;
  vehicleType?: string | null;
  vehicleColor?: string | null;
}

export interface PlateTrack {
  plate: string;
  normalizedPlate: string;
  points: TrackPoint[];
  currentPosition: TrackPoint | null;
  previousPosition: TrackPoint | null;
  movementBearing: number | null;
  movementDirection: string | null;
  movementLabel: string | null;
  lastUpdated: string | null;
  isLive: boolean;
  totalPoints: number;
  zonesVisited: string[];
  watchlist?: {
    type: string;
    reason: string;
  } | null;
}

const DIRECTIONS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

function bearingDegrees(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) -
    Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function compassLabel(degrees: number): string {
  const idx = Math.round(degrees / 45) % 8;
  return DIRECTIONS[idx];
}

function movementLabel(from: TrackPoint, to: TrackPoint): string {
  if (from.cameraId === to.cameraId) {
    return `Detenido en ${to.cameraName}`;
  }
  return `${from.cameraName} → ${to.cameraName}`;
}

export async function getPlateTrack(
  plate: string,
  options?: { hours?: number; limit?: number }
): Promise<PlateTrack | null> {
  const normalized = normalizePlate(plate);
  if (!normalized) return null;

  const hours = options?.hours ?? 24;
  const limit = options?.limit ?? 200;
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);

  const events = await prisma.anprEvent.findMany({
    where: {
      normalizedPlate: normalized,
      capturedAt: { gte: since },
    },
    include: { camera: true },
    orderBy: { capturedAt: "asc" },
    take: limit,
  });

  if (events.length === 0) return null;

  const points: TrackPoint[] = events.map((event, index) => ({
    id: event.id,
    sequence: index + 1,
    capturedAt: event.capturedAt.toISOString(),
    plate: event.plate ?? normalized,
    latitude: event.camera.latitude,
    longitude: event.camera.longitude,
    cameraId: event.cameraId,
    cameraName: event.camera.name,
    zone: event.camera.zone,
    address: event.camera.address,
    direction: event.direction,
    speedKmh: event.speedKmh,
    vehicleType: event.vehicleType,
    vehicleColor: event.vehicleColor,
  }));

  const currentPosition = points[points.length - 1] ?? null;
  let previousPosition: TrackPoint | null = null;

  for (let i = points.length - 2; i >= 0; i--) {
    if (points[i].cameraId !== currentPosition?.cameraId) {
      previousPosition = points[i];
      break;
    }
  }

  let movementBearing: number | null = null;
  let movementDirection: string | null = null;
  let movementText: string | null = null;

  if (currentPosition && previousPosition) {
    movementBearing = bearingDegrees(
      previousPosition.latitude,
      previousPosition.longitude,
      currentPosition.latitude,
      currentPosition.longitude
    );
    movementDirection = compassLabel(movementBearing);
    movementText = movementLabel(previousPosition, currentPosition);
  } else if (currentPosition) {
    movementText = `En ${currentPosition.cameraName}`;
  }

  const lastSeen = currentPosition?.capturedAt ?? null;
  const isLive = lastSeen
    ? Date.now() - new Date(lastSeen).getTime() < 3 * 60 * 1000
    : false;

  const watchlist = await prisma.watchlistEntry.findFirst({
    where: { normalizedPlate: normalized, active: true },
    select: { type: true, reason: true },
  });

  return {
    plate: events[events.length - 1].plate ?? normalized,
    normalizedPlate: normalized,
    points,
    currentPosition,
    previousPosition,
    movementBearing,
    movementDirection,
    movementLabel: movementText,
    lastUpdated: lastSeen,
    isLive,
    totalPoints: points.length,
    zonesVisited: [...new Set(points.map((p) => p.zone))],
    watchlist,
  };
}
