import { prisma } from "./db";

export async function searchEvents(params: {
  plate?: string;
  cameraId?: string;
  zone?: string;
  from?: string;
  to?: string;
  limit?: number;
}) {
  const { plate, cameraId, zone, from, to, limit = 100 } = params;
  const normalized = plate?.toUpperCase().replace(/[^A-Z0-9]/g, "");

  return prisma.anprEvent.findMany({
    where: {
      ...(normalized ? { normalizedPlate: { contains: normalized } } : {}),
      ...(cameraId ? { cameraId } : {}),
      ...(zone ? { camera: { zone: { contains: zone } } } : {}),
      ...(from || to
        ? {
            capturedAt: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(to) } : {}),
            },
          }
        : {}),
    },
    include: { camera: true, alerts: true },
    orderBy: { capturedAt: "desc" },
    take: limit,
  });
}

export async function searchPlateHistory(plate: string) {
  const normalized = plate.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const [events, alerts, watchlist] = await Promise.all([
    prisma.anprEvent.findMany({
      where: { normalizedPlate: normalized },
      include: { camera: true },
      orderBy: { capturedAt: "desc" },
      take: 200,
    }),
    prisma.alert.findMany({
      where: {
        OR: [
          { plate: normalized },
          { event: { normalizedPlate: normalized } },
        ],
      },
      include: { camera: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.watchlistEntry.findFirst({
      where: { normalizedPlate: normalized, active: true },
    }),
  ]);

  return { events, alerts, watchlist, normalizedPlate: normalized };
}
