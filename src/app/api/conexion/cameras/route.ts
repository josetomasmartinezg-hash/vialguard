import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const { id, ipAddress, deviceName } = body as {
    id: string;
    ipAddress?: string;
    deviceName?: string;
  };

  if (!id) {
    return NextResponse.json({ error: "ID requerido" }, { status: 400 });
  }

  const camera = await prisma.camera.update({
    where: { id },
    data: {
      ...(ipAddress !== undefined ? { ipAddress: ipAddress || null } : {}),
      ...(deviceName !== undefined ? { deviceName: deviceName || null } : {}),
    },
  });

  return NextResponse.json({ camera });
}
