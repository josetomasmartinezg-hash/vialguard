import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDashboardStats } from "@/lib/anpr";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const [stats, queue, myAlerts, incidentsOpen] = await Promise.all([
    getDashboardStats(),
    prisma.alert.findMany({
      where: { status: { in: ["nueva", "en_gestion", "revisada"] } },
      include: {
        camera: true,
        event: true,
        assignedTo: { select: { id: true, name: true } },
        incident: { select: { id: true, code: true } },
      },
      orderBy: [{ severity: "asc" }, { createdAt: "desc" }],
      take: 50,
    }),
    prisma.alert.count({
      where: { assignedToId: user.id, status: { in: ["nueva", "en_gestion", "revisada"] } },
    }),
    prisma.incident.count({
      where: { organizationId: user.organizationId, status: { not: "cerrado" } },
    }),
  ]);

  const severityOrder: Record<string, number> = {
    critica: 0,
    alta: 1,
    media: 2,
    baja: 3,
  };
  queue.sort(
    (a, b) =>
      (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9) ||
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const slaBreached = queue.filter(
    (a) => a.slaDueAt && a.slaDueAt < new Date() && a.status !== "resuelta"
  ).length;

  return NextResponse.json({
    stats,
    queue,
    myAlerts,
    incidentsOpen,
    slaBreached,
    operator: { name: user.name, role: user.role },
  });
}
