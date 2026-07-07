import { prisma } from "./db";
import { normalizePlate } from "./types";

export async function generateIncidentCode() {
  const date = new Date();
  const prefix = `INC-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  const count = await prisma.incident.count({
    where: { code: { startsWith: prefix } },
  });
  return `${prefix}-${String(count + 1).padStart(3, "0")}`;
}

export async function createIncidentFromAlert(
  alertId: string,
  organizationId: string,
  assignedToId?: string
) {
  const alert = await prisma.alert.findUnique({
    where: { id: alertId },
    include: { camera: true, event: true },
  });
  if (!alert) throw new Error("Alerta no encontrada");
  if (alert.incidentId) {
    return prisma.incident.findUnique({
      where: { id: alert.incidentId },
      include: { assignedTo: true, alerts: { include: { camera: true } } },
    });
  }

  const code = await generateIncidentCode();
  const priority =
    alert.severity === "critica"
      ? "critica"
      : alert.severity === "alta"
        ? "alta"
        : "media";

  const incident = await prisma.incident.create({
    data: {
      code,
      title: alert.title,
      description: alert.message,
      priority,
      plate: alert.plate,
      normalizedPlate: normalizePlate(alert.plate),
      organizationId,
      assignedToId: assignedToId ?? null,
      alerts: { connect: { id: alertId } },
    },
    include: {
      assignedTo: true,
      alerts: { include: { camera: true, event: true } },
    },
  });

  await prisma.alert.update({
    where: { id: alertId },
    data: {
      status: "en_gestion",
      incidentId: incident.id,
      assignedToId: assignedToId ?? undefined,
      assignedAt: assignedToId ? new Date() : undefined,
    },
  });

  return incident;
}

export async function listIncidents(organizationId: string, status?: string) {
  return prisma.incident.findMany({
    where: {
      organizationId,
      ...(status && status !== "all" ? { status } : {}),
    },
    include: {
      assignedTo: { select: { id: true, name: true, email: true } },
      alerts: {
        include: { camera: true },
        orderBy: { createdAt: "desc" },
        take: 5,
      },
      _count: { select: { alerts: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
}

export const INCIDENT_STATUS_LABELS: Record<string, string> = {
  abierto: "Abierto",
  en_gestion: "En gestión",
  derivado: "Derivado",
  cerrado: "Cerrado",
};

export const INCIDENT_PRIORITY_LABELS: Record<string, string> = {
  critica: "Crítica",
  alta: "Alta",
  media: "Media",
  baja: "Baja",
};
