import { PageHeader } from "@/components/PageHeader";
import { generateDailyReport } from "@/lib/anpr";
import { ALERT_TYPE_LABELS, SEVERITY_LABELS } from "@/lib/types";
import Link from "next/link";
import { Download } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ReportesPage() {
  const report = await generateDailyReport();
  const today = report.date;

  return (
    <div>
      <PageHeader
        title="Reportes"
        description="Resumen diario de actividad ANPR en Santiago sector oriente: lecturas, alertas por severidad y arterias con más tráfico."
        actions={
          <Link
            href={`/api/reports?date=${today}&format=csv`}
            className="btn btn-primary"
          >
            <Download className="h-4 w-4" />
            Exportar CSV
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-4">
          <div className="text-xs uppercase text-[var(--muted)]">Fecha</div>
          <div className="mt-2 text-2xl font-bold">{report.date}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs uppercase text-[var(--muted)]">Total lecturas</div>
          <div className="mt-2 text-2xl font-bold">{report.totalEvents}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs uppercase text-[var(--muted)]">Placas únicas</div>
          <div className="mt-2 text-2xl font-bold">{report.uniquePlates}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs uppercase text-[var(--muted)]">Alertas generadas</div>
          <div className="mt-2 text-2xl font-bold text-amber-400">
            {report.alertsGenerated}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-4">
          <h2 className="mb-4 font-semibold">Alertas por severidad</h2>
          <div className="space-y-2">
            {Object.entries(report.alertsBySeverity).length === 0 ? (
              <div className="text-sm text-[var(--muted)]">Sin alertas hoy</div>
            ) : (
              Object.entries(report.alertsBySeverity).map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg bg-[var(--surface-2)] px-3 py-2"
                >
                  <span>{SEVERITY_LABELS[key] ?? key}</span>
                  <span className="font-bold">{value}</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="card p-4">
          <h2 className="mb-4 font-semibold">Alertas por tipo</h2>
          <div className="space-y-2">
            {Object.entries(report.alertsByType).length === 0 ? (
              <div className="text-sm text-[var(--muted)]">Sin alertas hoy</div>
            ) : (
              Object.entries(report.alertsByType).map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg bg-[var(--surface-2)] px-3 py-2 text-sm"
                >
                  <span>{ALERT_TYPE_LABELS[key] ?? key}</span>
                  <span className="font-bold">{value}</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="card p-4 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Puntos con más actividad</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {report.topCameras.map((camera) => (
              <div
                key={camera.name}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3"
              >
                <div className="font-medium">{camera.name}</div>
                <div className="text-2xl font-bold text-cyan-300">{camera.count}</div>
                <div className="text-xs text-[var(--muted)]">lecturas hoy</div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-4 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Indicadores de riesgo</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-red-500/10 px-4 py-3">
              <div className="text-sm text-red-300">Coincidencias lista negra</div>
              <div className="text-3xl font-bold">{report.blacklistMatches}</div>
            </div>
            <div className="rounded-lg bg-amber-500/10 px-4 py-3">
              <div className="text-sm text-amber-300">Vehículos sin placa</div>
              <div className="text-3xl font-bold">{report.noPlateEvents}</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
