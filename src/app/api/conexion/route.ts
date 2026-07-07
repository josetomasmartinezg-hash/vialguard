import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getWebhookBaseUrl, MILESIGHT_HTTP_PATH } from "@/lib/milesight";

const OFFLINE_MS = 15 * 60 * 1000;

export async function GET(request: NextRequest) {
  const baseUrl = getWebhookBaseUrl(request);
  const now = Date.now();

  const cameras = await prisma.camera.findMany({
    include: {
      _count: { select: { events: true, alerts: true } },
    },
    orderBy: { name: "asc" },
  });

  const items = cameras.map((camera) => {
    const lastSeen = camera.lastSeenAt?.getTime() ?? 0;
    const online = now - lastSeen < OFFLINE_MS;
    return {
      id: camera.id,
      name: camera.name,
      code: camera.code,
      zone: camera.zone,
      ipAddress: camera.ipAddress,
      deviceName: camera.deviceName,
      lastSeenAt: camera.lastSeenAt,
      online,
      events: camera._count.events,
      alerts: camera._count.alerts,
      webhookHint: `${baseUrl}${MILESIGHT_HTTP_PATH}`,
    };
  });

  return NextResponse.json({
    webhookUrl: `${baseUrl}${MILESIGHT_HTTP_PATH}`,
    healthUrl: `${baseUrl}${MILESIGHT_HTTP_PATH}?health=1`,
    tcpPort: Number(process.env.MILESIGHT_TCP_PORT ?? 3344),
    authRequired: Boolean(
      process.env.MILESIGHT_WEBHOOK_USER && process.env.MILESIGHT_WEBHOOK_PASSWORD
    ),
    cameras: items,
    online: items.filter((c) => c.online).length,
    total: items.length,
  });
}
