import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const { status, assignedToId, assignToMe } = body as {
    status?: string;
    assignedToId?: string;
    assignToMe?: boolean;
  };

  const data: Record<string, unknown> = {};
  if (status) {
    data.status = status;
    if (status === "resuelta") {
      data.resolvedAt = new Date();
      data.resolvedBy = user.name;
    }
    if (status === "en_gestion") {
      data.assignedAt = new Date();
    }
  }
  if (assignToMe) {
    data.assignedToId = user.id;
    data.assignedAt = new Date();
    if (!status) data.status = "en_gestion";
  } else if (assignedToId !== undefined) {
    data.assignedToId = assignedToId;
    data.assignedAt = assignedToId ? new Date() : null;
  }

  const alert = await prisma.alert.update({
    where: { id },
    data,
    include: { camera: true, event: true, assignedTo: true, incident: true },
  });

  await logAudit({
    userId: user.id,
    action: "update",
    entity: "alert",
    entityId: id,
    details: { status, assignToMe },
  });

  return NextResponse.json({ alert });
}
