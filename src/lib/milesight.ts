import type { MilesightAnprPayload } from "./types";
import { normalizePlate } from "./types";

/** Formato HTTP POST nativo de cámaras Milesight LPR/ANPR */
export interface MilesightNativeLpr {
  device?: string;
  time?: string;
  plate?: string;
  type?: string;
  speed?: string | number;
  direction?: string;
  detection_region?: string | number;
  region?: string;
  confidence?: string | number;
  plate_color?: string;
  vehicle_type?: string;
  vehicle_color?: string;
  plate_image?: string;
  full_image?: string;
  ip?: string;
  channel?: string;
}

const VEHICLE_TYPE_MAP: Record<string, string> = {
  "0": "Desconocido",
  "1": "Sedán",
  "2": "Motocicleta",
  "3": "Bus",
  "4": "Camión",
  "5": "Minibús",
  car: "Sedán",
  "motor bike": "Motocicleta",
  bus: "Bus",
  truck: "Camión",
  minibus: "Minibús",
};

function parseSpeed(value?: string | number | null): number | undefined {
  if (value === undefined || value === null || value === "" || value === "-") return undefined;
  const n = typeof value === "number" ? value : parseFloat(String(value));
  return Number.isFinite(n) ? n : undefined;
}

function parseConfidence(value?: string | number | null): number {
  if (value === undefined || value === null || value === "") return 0;
  const n = typeof value === "number" ? value : parseFloat(String(value));
  if (!Number.isFinite(n)) return 0;
  return n > 1 ? n / 100 : n;
}

function parseTime(value?: string): string | undefined {
  if (!value) return undefined;
  const d = new Date(value.replace(" ", "T"));
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

function mapDirection(dir?: string): string | undefined {
  if (!dir) return undefined;
  const lower = dir.toLowerCase();
  if (lower === "approach" || lower === "in") return "Acercándose";
  if (lower === "away" || lower === "out") return "Alejándose";
  return dir;
}

function mapVehicleType(value?: string): string | undefined {
  if (!value) return undefined;
  return VEHICLE_TYPE_MAP[value.toLowerCase()] ?? VEHICLE_TYPE_MAP[value] ?? value;
}

export function isMilesightNativePayload(data: unknown): data is MilesightNativeLpr {
  if (!data || typeof data !== "object") return false;
  const obj = data as Record<string, unknown>;
  return (
    ("device" in obj || "time" in obj) &&
    ("plate" in obj || "detection_region" in obj || "vehicle_type" in obj)
  );
}

export function normalizeMilesightPayload(
  raw: unknown,
  sourceIp?: string | null
): MilesightAnprPayload & {
  deviceName?: string;
  sourceIp?: string;
  milesightListType?: string;
} {
  if (isMilesightNativePayload(raw)) {
    const plate = raw.plate?.trim() || undefined;
    const lane = raw.detection_region
      ? Number(raw.detection_region)
      : undefined;

    return {
      plate,
      plateNumber: plate,
      timestamp: parseTime(raw.time),
      vehicleType: mapVehicleType(raw.vehicle_type),
      vehicleColor: raw.vehicle_color,
      color: raw.vehicle_color,
      confidence: parseConfidence(raw.confidence),
      direction: mapDirection(raw.direction),
      speedKmh: parseSpeed(raw.speed),
      hasPlate: Boolean(plate && normalizePlate(plate)),
      lane: Number.isFinite(lane) ? lane : undefined,
      imageUrl: raw.plate_image ? "milesight:plate" : undefined,
      snapshotUrl: raw.full_image ? "milesight:full" : undefined,
      deviceName: raw.device,
      sourceIp: sourceIp ?? raw.ip ?? undefined,
      milesightListType: raw.type,
      cameraCode: undefined,
    };
  }

  const generic = raw as MilesightAnprPayload & Record<string, unknown>;
  return {
    ...generic,
    sourceIp: sourceIp ?? undefined,
    deviceName: (generic.device as string) ?? generic.deviceName,
  };
}

export function extractClientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? null;
  const realIp = request.headers.get("x-real-ip");
  return realIp?.trim() ?? null;
}

export function verifyMilesightAuth(request: Request): boolean {
  const user = process.env.MILESIGHT_WEBHOOK_USER;
  const pass = process.env.MILESIGHT_WEBHOOK_PASSWORD;
  if (!user || !pass) return true;

  const header = request.headers.get("authorization");
  if (!header?.startsWith("Basic ")) return false;

  const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
  const [u, p] = decoded.split(":");
  return u === user && p === pass;
}

export function getWebhookBaseUrl(request?: Request): string {
  if (process.env.VIALGUARD_PUBLIC_URL) return process.env.VIALGUARD_PUBLIC_URL.replace(/\/$/, "");
  if (request) {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const proto = request.headers.get("x-forwarded-proto") ?? "http";
    if (host) return `${proto}://${host}`;
  }
  return "http://localhost:3000";
}

export const MILESIGHT_HTTP_PATH = "/api/milesight/lpr";
