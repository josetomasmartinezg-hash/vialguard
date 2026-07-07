import { prisma } from "@/lib/db";
import { MapaView } from "./MapaView";

export const dynamic = "force-dynamic";

export default async function MapaPage() {
  const cameras = await prisma.camera.findMany({
    include: { _count: { select: { events: true, alerts: true } } },
    orderBy: { name: "asc" },
  });

  return <MapaView initialCameras={JSON.parse(JSON.stringify(cameras))} />;
}
