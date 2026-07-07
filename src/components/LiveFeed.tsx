"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTypeBadge, PlateBadge, SeverityBadge, formatDateTime } from "./Badges";

type EventRow = {
  id: string;
  plate?: string | null;
  capturedAt: string;
  vehicleType?: string | null;
  speedKmh?: number | null;
  camera: { name: string; zone: string };
  alerts: Array<{ id: string; severity: string; type: string }>;
};

type AlertRow = {
  id: string;
  title: string;
  message: string;
  severity: string;
  type: string;
  plate?: string | null;
  status: string;
  createdAt: string;
  camera?: { name: string } | null;
};

export function LiveFeed({
  initialEvents = [],
  initialAlerts = [],
}: {
  initialEvents?: EventRow[];
  initialAlerts?: AlertRow[];
}) {
  const [events, setEvents] = useState<EventRow[]>(initialEvents);
  const [alerts, setAlerts] = useState<AlertRow[]>(initialAlerts);
  const [loading, setLoading] = useState(initialEvents.length === 0);

  async function refresh() {
    try {
      const [eventsRes, alertsRes] = await Promise.all([
        fetch("/api/events?limit=12", { cache: "no-store" }),
        fetch("/api/alerts?limit=8&status=nueva", { cache: "no-store" }),
      ]);
      const eventsData = await eventsRes.json();
      const alertsData = await alertsRes.json();
      setEvents(eventsData.events ?? []);
      setAlerts(alertsData.alerts ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 8000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="card">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <h2 className="font-semibold">Lecturas en vivo</h2>
          <span className="text-xs text-[var(--muted)]">Actualiza cada 8 s</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Hora</th>
                <th>Placa</th>
                <th>Ubicación</th>
                <th>Vel.</th>
              </tr>
            </thead>
            <tbody>
              {events.length === 0 ? (
                <tr>
                  <td colSpan={4} className="empty-state">
                    {loading ? "Cargando lecturas..." : "Sin lecturas aún"}
                  </td>
                </tr>
              ) : (
                events.map((event) => (
                  <tr key={event.id}>
                    <td className="whitespace-nowrap text-[var(--muted)]">
                      {formatDateTime(event.capturedAt)}
                    </td>
                    <td>
                      <Link href={`/buscar?plate=${event.plate ?? ""}`}>
                        <PlateBadge plate={event.plate} />
                      </Link>
                    </td>
                    <td>
                      <div>{event.camera.name}</div>
                      <div className="text-xs text-[var(--muted)]">{event.camera.zone}</div>
                    </td>
                    <td>{event.speedKmh ? `${Math.round(event.speedKmh)} km/h` : "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <h2 className="font-semibold">Alertas recientes</h2>
          <Link href="/alertas" className="text-xs text-blue-300 hover:underline">
            Ver todas
          </Link>
        </div>
        <div className="divide-y divide-[var(--border)]">
          {alerts.length === 0 ? (
            <div className="empty-state">No hay alertas nuevas</div>
          ) : (
            alerts.map((alert) => (
              <div key={alert.id} className="space-y-2 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={alert.severity} />
                  <AlertTypeBadge type={alert.type} />
                  {alert.plate ? <PlateBadge plate={alert.plate} /> : null}
                </div>
                <div className="font-medium">{alert.title}</div>
                <div className="text-sm text-[var(--muted)]">{alert.message}</div>
                <div className="text-xs text-[var(--muted)]">
                  {alert.camera?.name ?? "Sistema"} · {formatDateTime(alert.createdAt)}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
