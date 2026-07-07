export type AlertSeverity = "critica" | "alta" | "media" | "baja";
export type AlertStatus = "nueva" | "revisada" | "resuelta";
export type WatchlistType = "robado" | "buscado" | "restringido" | "autorizado";

export interface MilesightAnprPayload {
  cameraCode?: string;
  cameraId?: string;
  deviceName?: string;
  sourceIp?: string;
  plate?: string;
  plateNumber?: string;
  licensePlate?: string;
  timestamp?: string;
  captureTime?: string;
  vehicleType?: string;
  vehicleColor?: string;
  color?: string;
  confidence?: number;
  direction?: string;
  speed?: number;
  speedKmh?: number;
  hasPlate?: boolean;
  imageUrl?: string;
  snapshotUrl?: string;
  lane?: number;
}

export interface DashboardStats {
  eventsToday: number;
  alertsOpen: number;
  camerasOnline: number;
  camerasTotal: number;
  uniquePlatesToday: number;
  blacklistHitsToday: number;
}

export interface VehicleTrack {
  plate: string;
  eventCount: number;
  firstSeen: string;
  lastSeen: string;
  cameras: string[];
  zones: string[];
  lastVehicleType?: string;
  alertCount: number;
}

export interface DailyReport {
  date: string;
  totalEvents: number;
  uniquePlates: number;
  alertsGenerated: number;
  alertsBySeverity: Record<string, number>;
  alertsByType: Record<string, number>;
  topCameras: { name: string; count: number }[];
  blacklistMatches: number;
  noPlateEvents: number;
}

export const ALERT_TYPE_LABELS: Record<string, string> = {
  LISTA_NEGRA: "Lista negra / vehículo buscado",
  SIN_PLACA: "Vehículo sin placa",
  PASO_REPETIDO: "Paso repetido sospechoso",
  VELOCIDAD: "Exceso de velocidad",
  CAMARA_OFFLINE: "Cámara sin señal",
  ZONA_RESTRINGIDA: "Acceso no autorizado",
};

export const SEVERITY_LABELS: Record<string, string> = {
  critica: "Crítica",
  alta: "Alta",
  media: "Media",
  baja: "Baja",
};

export const STATUS_LABELS: Record<string, string> = {
  nueva: "Nueva",
  en_gestion: "En gestión",
  revisada: "Revisada",
  resuelta: "Resuelta",
};

export function normalizePlate(plate?: string | null): string | null {
  if (!plate) return null;
  const normalized = plate.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return normalized.length > 0 ? normalized : null;
}

export function formatPlate(plate?: string | null): string {
  if (!plate) return "SIN PLACA";
  return plate.toUpperCase();
}

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}
