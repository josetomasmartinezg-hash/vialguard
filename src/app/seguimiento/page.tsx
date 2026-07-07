import { Suspense } from "react";
import { getVehicleTracks } from "@/lib/anpr";
import { prisma } from "@/lib/db";
import SeguimientoClient from "./SeguimientoClient";

export const dynamic = "force-dynamic";

export default async function SeguimientoPage() {
  const [tracks, cameras] = await Promise.all([
    getVehicleTracks(100),
    prisma.camera.findMany({
      select: {
        id: true,
        name: true,
        latitude: true,
        longitude: true,
        zone: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedTracks = tracks.map((t) => ({
    ...t,
    firstSeen: t.firstSeen,
    lastSeen: t.lastSeen,
  }));

  return (
    <Suspense
      fallback={
        <div className="empty-state">Cargando seguimiento vehicular...</div>
      }
    >
      <SeguimientoClient initialTracks={serializedTracks} cameras={cameras} />
    </Suspense>
  );
}
