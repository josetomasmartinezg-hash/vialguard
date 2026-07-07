"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPlus,
  Clock,
  MapPin,
  Radio,
  Route,
  UserCheck,
} from "lucide-react";

import { PageHeader, StatCard } from "@/components/PageHeader";
import {
  AlertTypeBadge,
  PlateBadge,
  SeverityBadge,
  StatusBadge,
  formatDateTime,
} from "@/components/Badges";
import { TrackMap } from "@/components/TrackMap";
import type { TrackPoint } from "@/lib/tracking";

type QueueAlert = {
  id: string;
  title: string;
  message: string;
  severity: string;
  type: string;
  status: string;
  plate?: string | null;
  createdAt: string;
  slaDueAt?: string | null;
  camera?: { name: string; zone: string; latitude: number; longitude: number } | null;
  event?: { imageUrl?: string | null; speedKmh?: number | null } | null;
  assignedTo?: { id: string; name: string } | null;
  incident?: { id: string; code: string } | null;
};

type OperacionesData = {
  stats: {
    eventsToday: number;
    alertsOpen: number;
    camerasOnline: number;
    camerasTotal: number;
    blacklistHitsToday: number;
  };
  queue: QueueAlert[];
  myAlerts: number;
  incidentsOpen: number;
  slaBreached: number;
  operator: { name: string; role: string };
};

export default function OperacionesClient() {
  const [data, setData] = useState<OperacionesData | null>(null);
  const [selected, setSelected] = useState<QueueAlert | null>(null);
  const [trackPoints, setTrackPoints] = useState<TrackPoint[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch("/api/operaciones", { cache: "no-store" });
    const json = await res.json();
    setData(json);
    setLoading(false);
    return json as OperacionesData;
  }, []);

  useEffect(() => {
    load().then((json) => {
      if (json?.queue?.length) {
        setSelected((prev) => prev ?? json.queue[0]);
      }
    });
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, [load]);

  useEffect(() => {
    if (!selected?.plate) {
      setTrackPoints([]);
      return;
    }
    fetch(`/api/tracking?plate=${encodeURIComponent(selected.plate)}&hours=6`)
      .then((r) => r.json())
      .then((d) => setTrackPoints(d.track?.points ?? []))
      .catch(() => setTrackPoints([]));
  }, [selected?.plate, selected?.id]);

  async function patchAlert(id: string, body: Record<string, unknown>) {
    await fetch(`/api/alerts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    load();
  }

  async function createIncident(alertId: string) {
    await fetch("/api/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alertId }),
    });
    load();
  }

  function isSlaBreached(alert: QueueAlert) {
    return alert.slaDueAt && new Date(alert.slaDueAt) < new Date();
  }

  if (loading && !data) {
    return <div className="empty-state">Cargando consola de operaciones...</div>;
  }

  return (
    <div>
      <PageHeader
        title="Consola de operaciones"
        description={`Centro de comando SOC · Operador: ${data?.operator.name ?? "—"}`}
        actions={
          <span className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 px-3 py-2 text-xs font-semibold text-green-400">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            Monitoreo en vivo
          </span>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Cola activa" value={data?.queue.length ?? 0} hint="Alertas pendientes" />
        <StatCard
          label="Mis asignadas"
          value={data?.myAlerts ?? 0}
          hint="A tu cargo"
          tone="warning"
        />
        <StatCard
          label="SLA vencido"
          value={data?.slaBreached ?? 0}
          hint="Requieren acción urgente"
          tone={(data?.slaBreached ?? 0) > 0 ? "danger" : "default"}
        />
        <StatCard label="Incidentes abiertos" value={data?.incidentsOpen ?? 0} hint="Casos activos" />
        <StatCard
          label="Lista negra hoy"
          value={data?.stats.blacklistHitsToday ?? 0}
          hint="Coincidencias críticas"
          tone={(data?.stats.blacklistHitsToday ?? 0) > 0 ? "danger" : "default"}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
        <aside className="card flex max-h-[720px] flex-col overflow-hidden">
          <div className="border-b border-[var(--border)] px-4 py-3">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              Cola priorizada
            </div>
            <p className="text-xs text-[var(--muted)]">Ordenadas por severidad y antigüedad</p>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-[var(--border)]">
            {(data?.queue ?? []).map((alert) => {
              const active = selected?.id === alert.id;
              const breached = isSlaBreached(alert);
              return (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => setSelected(alert)}
                  className={`w-full px-4 py-3 text-left transition ${
                    active ? "bg-blue-500/10" : "hover:bg-white/[0.02]"
                  } ${breached ? "border-l-2 border-l-red-500" : ""}`}
                >
                  <div className="mb-1 flex flex-wrap gap-1">
                    <SeverityBadge severity={alert.severity} />
                    {breached ? (
                      <span className="badge badge-critica">SLA</span>
                    ) : null}
                  </div>
                  <div className="text-sm font-medium leading-snug">{alert.title}</div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[var(--muted)]">
                    <PlateBadge plate={alert.plate} />
                    <span>{formatDateTime(alert.createdAt)}</span>
                  </div>
                </button>
              );
            })}
            {(data?.queue ?? []).length === 0 ? (
              <div className="empty-state text-sm">Sin alertas en cola</div>
            ) : null}
          </div>
        </aside>

        <div className="space-y-4">
          {selected ? (
            <>
              <div className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="mb-2 flex flex-wrap gap-2">
                      <SeverityBadge severity={selected.severity} />
                      <AlertTypeBadge type={selected.type} />
                      <StatusBadge status={selected.status} />
                    </div>
                    <h2 className="text-xl font-bold">{selected.title}</h2>
                    <p className="mt-1 max-w-2xl text-sm text-[var(--muted)]">{selected.message}</p>
                  </div>
                  <PlateBadge plate={selected.plate} />
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-[var(--surface-2)] p-3">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[var(--muted)]">
                      <MapPin className="h-3.5 w-3.5" />
                      Ubicación
                    </div>
                    <div className="mt-1 font-medium">{selected.camera?.name ?? "—"}</div>
                    <div className="text-xs text-[var(--muted)]">{selected.camera?.zone}</div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-2)] p-3">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[var(--muted)]">
                      <Clock className="h-3.5 w-3.5" />
                      SLA
                    </div>
                    <div className="mt-1 font-medium">
                      {selected.slaDueAt ? formatDateTime(selected.slaDueAt) : "—"}
                    </div>
                    {isSlaBreached(selected) ? (
                      <div className="text-xs text-red-400">Tiempo excedido</div>
                    ) : null}
                  </div>
                  <div className="rounded-lg bg-[var(--surface-2)] p-3">
                    <div className="text-xs font-semibold uppercase text-[var(--muted)]">Asignado</div>
                    <div className="mt-1 font-medium">
                      {selected.assignedTo?.name ?? "Sin asignar"}
                    </div>
                    {selected.incident ? (
                      <div className="text-xs text-cyan-400">{selected.incident.code}</div>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    className="btn btn-primary"
                    onClick={() => patchAlert(selected.id, { assignToMe: true })}
                  >
                    <UserCheck className="h-4 w-4" />
                    Asignarme
                  </button>
                  {!selected.incident ? (
                    <button
                      className="btn btn-ghost"
                      onClick={() => createIncident(selected.id)}
                    >
                      <ClipboardPlus className="h-4 w-4" />
                      Crear incidente
                    </button>
                  ) : (
                    <Link href="/incidentes" className="btn btn-ghost">
                      Ver incidente {selected.incident.code}
                    </Link>
                  )}
                  {selected.plate ? (
                    <Link
                      href={`/seguimiento?plate=${encodeURIComponent(selected.plate)}`}
                      className="btn btn-ghost"
                    >
                      <Route className="h-4 w-4" />
                      Seguimiento
                    </Link>
                  ) : null}
                  {selected.status !== "resuelta" ? (
                    <button
                      className="btn btn-ghost"
                      onClick={() => patchAlert(selected.id, { status: "resuelta" })}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Resolver
                    </button>
                  ) : null}
                </div>
              </div>

              <TrackMap points={trackPoints} className="h-[380px]" />
            </>
          ) : (
            <div className="card empty-state">Selecciona una alerta de la cola</div>
          )}
        </div>
      </div>
    </div>
  );
}
