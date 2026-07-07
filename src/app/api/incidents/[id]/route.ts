import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user || user.role === "cliente") {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const { status, assignedToId, priority } = body as {
    status?: string;
    assignedToId?: string;
    priority?: string;
  };

  const incident = await prisma.incident.update({
    where: { id, organizationId: user.organizationId },
    data: {
      ...(status ? { status } : {}),
      ...(assignedToId !== undefined ? { assignedToId } : {}),
      ...(priority ? { priority } : {}),
      ...(status === "cerrado"
        ? { resolvedAt: new Date(), resolvedBy: user.name }
        : {}),
    },
    include: {
      assignedTo: true,
      alerts: { include: { camera: true } },
    },
  });

  await logAudit({
    userId: user.id,
    action: "update",
    entity: "incident",
    entityId: id,
    details: { status, priority },
  });

  return NextResponse.json({ incident });
}
