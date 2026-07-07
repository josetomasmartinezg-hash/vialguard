import { LiveFeed } from "@/components/LiveFeed";
import { PageHeader, StatCard } from "@/components/PageHeader";
import { getDashboardStats, getVehicleTracks } from "@/lib/anpr";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { AlertTriangle, Car, Map, Radio, ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [stats, tracks, initialEvents, initialAlerts] = await Promise.all([
    getDashboardStats(),
    getVehicleTracks(8),
    prisma.anprEvent.findMany({
      include: { camera: true, alerts: true },
      orderBy: { capturedAt: "desc" },
      take: 12,
    }),
    prisma.alert.findMany({
      where: { status: "nueva" },
      include: { camera: true, event: true },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  return (
    <div>
      <PageHeader
        title="Panel ejecutivo"
        description="Vista gerencial del sector oriente: indicadores operativos, alertas prioritarias y actividad vehicular en tiempo real."
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/operaciones"
          className="card flex items-center gap-3 border-blue-500/30 bg-blue-500/5 p-4 hover:border-blue-500/50"
        >
          <Radio className="h-5 w-5 text-blue-400" />
          <div>
            <div className="font-semibold">Consola SOC</div>
            <div className="text-xs text-[var(--muted)]">Centro de comando en vivo</div>
          </div>
        </Link>
        <Link href="/incidentes" className="card flex items-center gap-3 p-4 hover:border-amber-500/40">
          <AlertTriangle className="h-5 w-5 text-amber-400" />
          <div>
            <div className="font-medium">Incidentes</div>
            <div className="text-xs text-[var(--muted)]">Casos y expedientes</div>
          </div>
        </Link>
        <Link href="/mapa" className="card flex items-center gap-3 p-4 hover:border-cyan-500/40">
          <Map className="h-5 w-5 text-cyan-400" />
          <div>
            <div className="font-medium">Mapa de cobertura</div>
            <div className="text-xs text-[var(--muted)]">6 puntos ANPR en sector oriente</div>
          </div>
        </Link>
        <Link href="/alertas" className="card flex items-center gap-3 p-4 hover:border-red-500/40">
          <ShieldAlert className="h-5 w-5 text-red-400" />
          <div>
            <div className="font-medium">Centro de alertas</div>
            <div className="text-xs text-[var(--muted)]">Por categoría y prioridad</div>
          </div>
        </Link>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Lecturas hoy"
          value={stats.eventsToday}
          hint="Detecciones ANPR del día"
        />
        <StatCard
          label="Alertas abiertas"
          value={stats.alertsOpen}
          hint="Pendientes de revisión"
          tone={stats.alertsOpen > 0 ? "danger" : "default"}
        />
        <StatCard
          label="Cámaras activas"
          value={`${stats.camerasOnline}/${stats.camerasTotal}`}
          hint="Puntos en vía pública"
          tone="success"
        />
        <StatCard
          label="Coincidencias lista negra"
          value={stats.blacklistHitsToday}
          hint="Alertas críticas hoy"
          tone={stats.blacklistHitsToday > 0 ? "warning" : "default"}
        />
      </div>

      <div className="mb-6 card p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Car className="h-4 w-4 text-cyan-400" />
            Placas más activas (24 h)
          </div>
          <Link href="/seguimiento" className="text-xs text-blue-300 hover:underline">
            Ver seguimiento completo →
          </Link>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {tracks.length === 0 ? (
            <div className="empty-state text-sm sm:col-span-2 lg:col-span-4">
              Sin datos de seguimiento
            </div>
          ) : (
            tracks.map((track) => (
              <Link
                key={track.plate}
                href={`/seguimiento?plate=${encodeURIComponent(track.plate)}`}
                className="flex items-center justify-between rounded-lg bg-[var(--surface-2)] px-3 py-2 text-sm hover:bg-slate-800"
              >
                <div>
                  <div className="font-mono font-bold tracking-wider">{track.plate}</div>
                  <div className="text-xs text-[var(--muted)]">
                    {track.cameras.length} punto(s) · {track.eventCount} pasos
                  </div>
                </div>
                {track.alertCount > 0 ? (
                  <span className="badge badge-alta">{track.alertCount} alertas</span>
                ) : null}
              </Link>
            ))
          )}
        </div>
      </div>

      <LiveFeed
        initialEvents={JSON.parse(JSON.stringify(initialEvents))}
        initialAlerts={JSON.parse(JSON.stringify(initialAlerts))}
      />
    </div>
  );
}
