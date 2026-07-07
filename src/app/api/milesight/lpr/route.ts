import { NextRequest, NextResponse } from "next/server";
import { processAnprEvent } from "@/lib/anpr";
import { persistMilesightImages } from "@/lib/captures";
import {
  extractClientIp,
  getWebhookBaseUrl,
  isMilesightNativePayload,
  normalizeMilesightPayload,
  verifyMilesightAuth,
} from "@/lib/milesight";
import { prisma } from "@/lib/db";

async function handleLprPayload(request: NextRequest, raw: Record<string, unknown>) {
  if (!verifyMilesightAuth(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const sourceIp = extractClientIp(request);
  const payload = normalizeMilesightPayload(raw, sourceIp);
  let camera = await import("@/lib/anpr").then((m) => m.findCameraByPayload(payload));

  if (!camera) {
    return NextResponse.json(
      {
        error: "Cámara no registrada en VialGuard",
        hint: "Registra ipAddress o deviceName en /conexion",
        sourceIp,
        deviceName: payload.deviceName,
      },
      { status: 404 }
    );
  }

  const result = await processAnprEvent(payload, camera.id);

  if (isMilesightNativePayload(raw)) {
    const imagePath = await persistMilesightImages(raw, result.event.id);
    if (imagePath) {
      await prisma.anprEvent.update({
        where: { id: result.event.id },
        data: { imageUrl: imagePath },
      });
      result.event.imageUrl = imagePath;
    }
  }

  return NextResponse.json(
    {
      ok: true,
      eventId: result.event.id,
      alerts: result.alerts.length,
      camera: camera.name,
    },
    { status: 201 }
  );
}

/** Endpoint nativo Milesight — configurar en cámara: Data Transmission > HTTP POST */
export async function POST(request: NextRequest) {
  try {
    const raw = (await request.json()) as Record<string, unknown>;
    return handleLprPayload(request, raw);
  } catch (error) {
    console.error("Milesight LPR POST error:", error);
    return NextResponse.json({ error: "Payload inválido" }, { status: 400 });
  }
}

/** Milesight también soporta HTTP GET con query params */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  if (searchParams.get("health") === "1") {
    return NextResponse.json({
      ok: true,
      service: "VialGuard Milesight LPR",
      url: `${getWebhookBaseUrl(request)}${request.nextUrl.pathname}`,
    });
  }

  const raw: Record<string, unknown> = {};
  for (const [key, value] of searchParams.entries()) {
    raw[key] = value;
  }

  if (!raw.plate && !raw.device) {
    return NextResponse.json({
      ok: true,
      message: "Endpoint LPR Milesight activo. Usa POST JSON o GET con parámetros plate, device, time, etc.",
      ejemplo: `${getWebhookBaseUrl(request)}${request.nextUrl.pathname}?plate=RBCD78&device=SP111-APOQUINDO-KENNEDY&time=2026-07-06T22:00:00`,
    });
  }

  try {
    return handleLprPayload(request, raw);
  } catch (error) {
    console.error("Milesight LPR GET error:", error);
    return NextResponse.json({ error: "No se pudo procesar" }, { status: 400 });
  }
}
