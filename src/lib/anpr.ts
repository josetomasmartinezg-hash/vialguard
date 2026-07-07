import type { Alert, Prisma } from "@prisma/client";

import { prisma } from "./db";
import type { AlertSeverity, MilesightAnprPayload } from "./types";
import { normalizePlate } from "./types";

type AnprEventWithCamera = Prisma.AnprEventGetPayload<{ include: { camera: true } }>;

import { SPEED_LIMIT_KMH } from "./santiago-oriente";

const REPEAT_WINDOW_MS = 60 * 60 * 1000;
const REPEAT_THRESHOLD = 4;

export async function findCameraByPayload(
  payload: MilesightAnprPayload & { deviceName?: string; sourceIp?: string }
) {
  if (payload.cameraCode) {
    const byCode = await prisma.camera.findUnique({ where: { code: payload.cameraCode } });
    if (byCode) return byCode;
  }
  if (payload.cameraId) {
    const byId = await prisma.camera.findUnique({ where: { id: payload.cameraId } });
    if (byId) return byId;
  }
  if (payload.deviceName) {
    const byDevice = await prisma.camera.findFirst({
      where: { deviceName: payload.deviceName },
    });
    if (byDevice) return byDevice;
    const byName = await prisma.camera.findFirst({
      where: { name: { contains: payload.deviceName } },
    });
    if (byName) return byName;
  }
  if (payload.sourceIp) {
    const byIp = await prisma.camera.findFirst({
      where: { ipAddress: payload.sourceIp },
    });
    if (byIp) return byIp;
  }
  return null;
}

export async function processAnprEvent(
  payload: MilesightAnprPayload,
  cameraId: string
): Promise<{ event: AnprEventWithCamera; alerts: Alert[] }> {
  const plate =
    payload.plate ?? payload.plateNumber ?? payload.licensePlate ?? null;
  const normalizedPlate = normalizePlate(plate);
  const hasPlate = payload.hasPlate ?? Boolean(normalizedPlate);
  const capturedAt = payload.timestamp
    ? new Date(payload.timestamp)
    : payload.captureTime
      ? new Date(payload.captureTime)
      : new Date();

  const event = await prisma.anprEvent.create({
    data: {
      plate: plate?.toUpperCase() ?? null,
      normalizedPlate,
      cameraId,
      capturedAt,
      vehicleType: payload.vehicleType ?? null,
      vehicleColor: payload.vehicleColor ?? payload.color ?? null,
      confidence: payload.confidence ?? 0,
      direction: payload.direction ?? null,
      speedKmh: payload.speedKmh ?? payload.speed ?? null,
      hasPlate,
      imageUrl: payload.imageUrl ?? payload.snapshotUrl ?? null,
      lane: payload.lane ?? null,
      rawPayload: JSON.stringify(payload),
    },
    include: { camera: true },
  });

  await prisma.camera.update({
    where: { id: cameraId },
    data: { lastSeenAt: new Date(), status: "online" },
  });

  const alerts = await generateAlertsForEvent(event);
  return { event, alerts };
}

async function generateAlertsForEvent(event: AnprEventWithCamera) {
  const alerts = [];

  if (!event.hasPlate || !event.normalizedPlate) {
    alerts.push(
      await createAlert({
        type: "SIN_PLACA",
        severity: "media",
        title: "Vehículo sin placa detectado",
        message: `Se detectó un vehículo sin placa en ${event.camera.name} (${event.camera.zone}).`,
        plate: null,
        cameraId: event.cameraId,
        eventId: event.id,
      })
    );
  }

  if (event.normalizedPlate) {
    const watchlistHits = await prisma.watchlistEntry.findMany({
      where: { normalizedPlate: event.normalizedPlate, active: true },
    });

    for (const entry of watchlistHits) {
      const severity: AlertSeverity =
        entry.type === "robado" || entry.type === "buscado"
          ? "critica"
          : entry.type === "restringido"
            ? "alta"
            : "baja";

      if (entry.type === "autorizado") continue;

      alerts.push(
        await createAlert({
          type: "LISTA_NEGRA",
          severity,
          title:
            entry.type === "robado"
              ? "¡Vehículo reportado como robado!"
              : entry.type === "buscado"
                ? "Vehículo en lista de búsqueda"
                : "Vehículo en lista restringida",
          message: `Placa ${event.plate} detectada en ${event.camera.name}. Motivo: ${entry.reason}`,
          plate: event.plate,
          cameraId: event.cameraId,
          eventId: event.id,
          metadata: { watchlistType: entry.type, watchlistId: entry.id },
        })
      );
    }

    const since = new Date(event.capturedAt.getTime() - REPEAT_WINDOW_MS);
    const recentPasses = await prisma.anprEvent.count({
      where: {
        normalizedPlate: event.normalizedPlate,
        cameraId: event.cameraId,
        capturedAt: { gte: since },
      },
    });

    if (recentPasses >= REPEAT_THRESHOLD) {
      alerts.push(
        await createAlert({
          type: "PASO_REPETIDO",
          severity: "media",
          title: "Paso repetido en la misma vía",
          message: `La placa ${event.plate} pasó ${recentPasses} veces en la última hora por ${event.camera.name}.`,
          plate: event.plate,
          cameraId: event.cameraId,
          eventId: event.id,
          metadata: { passCount: recentPasses },
        })
      );
    }
  }

  if (event.speedKmh && event.speedKmh > SPEED_LIMIT_KMH) {
    alerts.push(
      await createAlert({
        type: "VELOCIDAD",
        severity: event.speedKmh > SPEED_LIMIT_KMH + 20 ? "alta" : "media",
        title: "Posible exceso de velocidad",
        message: `${event.plate ?? "Vehículo"} registrado a ${Math.round(event.speedKmh)} km/h en ${event.camera.name} (límite ${SPEED_LIMIT_KMH} km/h).`,
        plate: event.plate,
        cameraId: event.cameraId,
        eventId: event.id,
        metadata: { speedKmh: event.speedKmh, limit: SPEED_LIMIT_KMH },
      })
    );
  }

  return alerts;
}

async function createAlert(input: {
  type: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  plate?: string | null;
  cameraId?: string;
  eventId?: string;
  metadata?: Record<string, unknown>;
}) {
  const recentDuplicate = await prisma.alert.findFirst({
    where: {
      type: input.type,
      plate: input.plate ?? undefined,
      cameraId: input.cameraId,
      status: { in: ["nueva", "en_gestion", "revisada"] },
      createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) },
    },
  });

  if (recentDuplicate && input.type !== "PASO_REPETIDO") {
    return recentDuplicate;
  }

  const slaMinutes: Record<AlertSeverity, number> = {
    critica: 5,
    alta: 15,
    media: 30,
    baja: 60,
  };

  return prisma.alert.create({
    data: {
      type: input.type,
      severity: input.severity,
      title: input.title,
      message: input.message,
      plate: input.plate ?? null,
      cameraId: input.cameraId,
      eventId: input.eventId,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      slaDueAt: new Date(Date.now() + slaMinutes[input.severity] * 60 * 1000),
    },
    include: { camera: true, event: true },
  });
}

export async function getDashboardStats() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [eventsToday, alertsOpen, cameras, uniquePlates, blacklistHits] =
    await Promise.all([
      prisma.anprEvent.count({ where: { capturedAt: { gte: startOfDay } } }),
      prisma.alert.count({
        where: { status: { in: ["nueva", "en_gestion", "revisada"] } },
      }),
      prisma.camera.findMany(),
      prisma.anprEvent.findMany({
        where: {
          capturedAt: { gte: startOfDay },
          normalizedPlate: { not: null },
        },
        distinct: ["normalizedPlate"],
        select: { normalizedPlate: true },
      }),
      prisma.alert.count({
        where: {
          type: "LISTA_NEGRA",
          createdAt: { gte: startOfDay },
        },
      }),
    ]);

  return {
    eventsToday,
    alertsOpen,
    camerasOnline: cameras.filter((c) => c.status === "online").length,
    camerasTotal: cameras.length,
    uniquePlatesToday: uniquePlates.length,
    blacklistHitsToday: blacklistHits,
  };
}

export async function getVehicleTracks(limit = 50) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const events = await prisma.anprEvent.findMany({
    where: {
      capturedAt: { gte: since },
      normalizedPlate: { not: null },
    },
    include: { camera: true },
    orderBy: { capturedAt: "desc" },
  });

  const map = new Map<
    string,
    {
      plate: string;
      events: typeof events;
      alertCount: number;
    }
  >();

  for (const event of events) {
    if (!event.normalizedPlate || !event.plate) continue;
    const existing = map.get(event.normalizedPlate);
    if (existing) {
      existing.events.push(event);
    } else {
      map.set(event.normalizedPlate, { plate: event.plate, events: [event], alertCount: 0 });
    }
  }

  const plates = [...map.keys()];
  const alertCounts = await prisma.alert.groupBy({
    by: ["plate"],
    where: {
      plate: { in: plates.map((p) => map.get(p)!.plate) },
      createdAt: { gte: since },
    },
    _count: { _all: true },
  });

  for (const row of alertCounts) {
    if (!row.plate) continue;
    const normalized = normalizePlate(row.plate);
    if (normalized && map.has(normalized)) {
      map.get(normalized)!.alertCount = row._count._all;
    }
  }

  return [...map.values()]
    .map(({ plate, events: evts, alertCount }) => {
      const sorted = [...evts].sort(
        (a, b) => a.capturedAt.getTime() - b.capturedAt.getTime()
      );
      return {
        plate,
        eventCount: sorted.length,
        firstSeen: sorted[0].capturedAt.toISOString(),
        lastSeen: sorted[sorted.length - 1].capturedAt.toISOString(),
        cameras: [...new Set(sorted.map((e) => e.camera.name))],
        zones: [...new Set(sorted.map((e) => e.camera.zone))],
        lastVehicleType: sorted[sorted.length - 1].vehicleType ?? undefined,
        alertCount,
      };
    })
    .sort((a, b) => b.eventCount - a.eventCount)
    .slice(0, limit);
}

export async function generateDailyReport(dateInput?: string) {
  const date = dateInput ? new Date(dateInput) : new Date();
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  const [events, alerts, cameraGroups] = await Promise.all([
    prisma.anprEvent.findMany({
      where: { capturedAt: { gte: start, lte: end } },
      select: { normalizedPlate: true, hasPlate: true },
    }),
    prisma.alert.findMany({ where: { createdAt: { gte: start, lte: end } } }),
    prisma.anprEvent.groupBy({
      by: ["cameraId"],
      where: { capturedAt: { gte: start, lte: end } },
      _count: { _all: true },
    }),
  ]);

  const cameras = await prisma.camera.findMany();
  const cameraMap = new Map(cameras.map((c) => [c.id, c.name]));

  const alertsBySeverity: Record<string, number> = {};
  const alertsByType: Record<string, number> = {};
  for (const alert of alerts) {
    alertsBySeverity[alert.severity] = (alertsBySeverity[alert.severity] ?? 0) + 1;
    alertsByType[alert.type] = (alertsByType[alert.type] ?? 0) + 1;
  }

  return {
    date: start.toISOString().slice(0, 10),
    totalEvents: events.length,
    uniquePlates: new Set(events.map((e) => e.normalizedPlate).filter(Boolean)).size,
    alertsGenerated: alerts.length,
    alertsBySeverity,
    alertsByType,
    topCameras: cameraGroups
      .map((g) => ({
        name: cameraMap.get(g.cameraId) ?? "Desconocida",
        count: g._count._all,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
    blacklistMatches: alerts.filter((a) => a.type === "LISTA_NEGRA").length,
    noPlateEvents: events.filter((e) => !e.hasPlate).length,
  };
}
