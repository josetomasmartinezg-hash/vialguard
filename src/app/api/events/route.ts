import { NextRequest, NextResponse } from "next/server";
import {
  findCameraByPayload,
  processAnprEvent,
} from "@/lib/anpr";
import { normalizeMilesightPayload, extractClientIp } from "@/lib/milesight";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = Number(searchParams.get("limit") ?? 50);

  const events = await prisma.anprEvent.findMany({
    include: { camera: true, alerts: true },
    orderBy: { capturedAt: "desc" },
    take: limit,
  });

  return NextResponse.json({ events });
}

export async function POST(request: NextRequest) {
  try {
    const raw = (await request.json()) as Record<string, unknown>;
    const sourceIp = extractClientIp(request);
    const payload = normalizeMilesightPayload(raw, sourceIp);
    let camera = await findCameraByPayload(payload);

    if (!camera) {
      return NextResponse.json(
        {
          error: "Cámara no registrada",
          hint: "Configura IP o deviceName en /conexion",
        },
        { status: 404 }
      );
    }

    const result = await processAnprEvent(payload, camera.id);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "No se pudo procesar el evento ANPR" },
      { status: 500 }
    );
  }
}
