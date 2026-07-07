import { NextRequest, NextResponse } from "next/server";
import { generateDailyReport } from "@/lib/anpr";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") ?? undefined;
  const format = searchParams.get("format");

  const report = await generateDailyReport(date);

  if (format === "csv") {
    const rows = [
      ["Fecha", report.date],
      ["Total lecturas", report.totalEvents],
      ["Placas únicas", report.uniquePlates],
      ["Alertas generadas", report.alertsGenerated],
      ["Coincidencias lista negra", report.blacklistMatches],
      ["Sin placa", report.noPlateEvents],
      [],
      ["Alertas por severidad"],
      ...Object.entries(report.alertsBySeverity),
      [],
      ["Alertas por tipo"],
      ...Object.entries(report.alertsByType),
      [],
      ["Top cámaras", "Lecturas"],
      ...report.topCameras.map((c) => [c.name, c.count]),
    ];

    const csv = rows.map((row) => row.join(",")).join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="reporte-vial-${report.date}.csv"`,
      },
    });
  }

  const recentReports = await prisma.alert.findMany({
    where: {
      createdAt: {
        gte: new Date(new Date(report.date).setHours(0, 0, 0, 0)),
        lte: new Date(new Date(report.date).setHours(23, 59, 59, 999)),
      },
    },
    include: { camera: true },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ report, recentAlerts: recentReports });
}
