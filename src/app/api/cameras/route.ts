import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const cameras = await prisma.camera.findMany({
    include: {
      _count: { select: { events: true, alerts: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ cameras });
}
