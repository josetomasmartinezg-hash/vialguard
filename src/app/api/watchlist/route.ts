import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { normalizePlate } from "@/lib/types";

export async function GET() {
  const entries = await prisma.watchlistEntry.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ entries });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { plate, type, reason, notes } = body as {
    plate: string;
    type: string;
    reason: string;
    notes?: string;
  };

  const normalizedPlate = normalizePlate(plate);
  if (!normalizedPlate) {
    return NextResponse.json({ error: "Placa inválida" }, { status: 400 });
  }

  const entry = await prisma.watchlistEntry.create({
    data: {
      plate: plate.toUpperCase(),
      normalizedPlate,
      type,
      reason,
      notes,
    },
  });

  return NextResponse.json({ entry }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID requerido" }, { status: 400 });
  }

  await prisma.watchlistEntry.update({
    where: { id },
    data: { active: false },
  });

  return NextResponse.json({ ok: true });
}
