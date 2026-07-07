import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createIncidentFromAlert, listIncidents } from "@/lib/incidents";
import { logAudit } from "@/lib/audit";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const status = new URL(request.url).searchParams.get("status") ?? "all";
  const incidents = await listIncidents(user.organizationId, status);
  return NextResponse.json({ incidents });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role === "cliente") {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = await request.json();
  const { alertId, assignedToId } = body as {
    alertId?: string;
    assignedToId?: string;
  };

  if (!alertId) {
    return NextResponse.json({ error: "alertId requerido" }, { status: 400 });
  }

  const incident = await createIncidentFromAlert(
    alertId,
    user.organizationId,
    assignedToId ?? user.id
  );

  await logAudit({
    userId: user.id,
    action: "create",
    entity: "incident",
    entityId: incident?.id,
    details: { alertId, code: incident?.code },
  });

  return NextResponse.json({ incident });
}
