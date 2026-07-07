"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import {
  AlertTypeBadge,
  PlateBadge,
  SeverityBadge,
  formatDateTime,
} from "@/components/Badges";
import { Search } from "lucide-react";

type SearchResult = {
  events: Array<{
    id: string;
    plate?: string | null;
    capturedAt: string;
    vehicleType?: string | null;
    vehicleColor?: string | null;
    speedKmh?: number | null;
    camera: { name: string; zone: string; address?: string | null };
  }>;
  alerts: Array<{
    id: string;
    title: string;
    severity: string;
    type: string;
    createdAt: string;
    camera?: { name: string } | null;
  }>;
  watchlist?: {
    type: string;
    reason: string;
    notes?: string | null;
  } | null;
  normalizedPlate: string;
};

export default function BuscarPage() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("plate") ?? "");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function search(plate: string) {
    if (!plate.trim()) return;
    setLoading(true);
    const res = await fetch(`/api/search?plate=${encodeURIComponent(plate.trim())}`);
    const data = await res.json();
    setResult(data);
    setLoading(false);
  }

  useEffect(() => {
    const initial = searchParams.get("plate");
    if (initial) search(initial);
  }, [searchParams]);

  return (
    <div>
      <PageHeader
        title="Buscar placa"
        description="Historial de un vehículo en el sector oriente de Santiago: lecturas por comuna, alertas y estado en listas de Carabineros o control interno."
      />

      <form
        className="card mb-6 flex flex-col gap-3 p-4 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          search(query);
        }}
      >
        <input
          className="input font-mono uppercase tracking-widest"
          placeholder="Ej: RBCD78 o RBCD-78"
          value={query}
          onChange={(e) => setQuery(e.target.value.toUpperCase())}
        />
        <button type="submit" className="btn btn-primary sm:w-auto" disabled={loading}>
          <Search className="h-4 w-4" />
          {loading ? "Buscando..." : "Buscar"}
        </button>
      </form>

      {result ? (
        <div className="space-y-6">
          <div className="card p-4">
            <div className="flex flex-wrap items-center gap-3">
              <PlateBadge plate={result.normalizedPlate} />
              <div className="text-sm text-[var(--muted)]">
                {result.events.length} lectura(s) · {result.alerts.length} alerta(s)
              </div>
              <a
                href={`/seguimiento?plate=${encodeURIComponent(result.normalizedPlate)}`}
                className="ml-auto text-xs text-cyan-300 hover:underline"
              >
                Ver seguimiento en mapa →
              </a>
            </div>
            {result.watchlist ? (
              <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm">
                <div className="font-semibold text-red-300">
                  En lista: {result.watchlist.type.toUpperCase()}
                </div>
                <div>{result.watchlist.reason}</div>
                {result.watchlist.notes ? (
                  <div className="mt-1 text-[var(--muted)]">{result.watchlist.notes}</div>
                ) : null}
              </div>
            ) : null}
          </div>

          <section className="card">
            <div className="border-b border-[var(--border)] px-4 py-3 font-semibold">
              Historial de pasos
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Ubicación</th>
                    <th>Vehículo</th>
                    <th>Velocidad</th>
                  </tr>
                </thead>
                <tbody>
                  {result.events.map((event) => (
                    <tr key={event.id}>
                      <td className="text-[var(--muted)]">
                        {formatDateTime(event.capturedAt)}
                      </td>
                      <td>
                        <div>{event.camera.name}</div>
                        <div className="text-xs text-[var(--muted)]">
                          {event.camera.zone}
                          {event.camera.address ? ` · ${event.camera.address}` : ""}
                        </div>
                      </td>
                      <td>
                        {[event.vehicleType, event.vehicleColor].filter(Boolean).join(" · ") ||
                          "—"}
                      </td>
                      <td>
                        {event.speedKmh ? `${Math.round(event.speedKmh)} km/h` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {result.alerts.length > 0 ? (
            <section className="card">
              <div className="border-b border-[var(--border)] px-4 py-3 font-semibold">
                Alertas asociadas
              </div>
              <div className="divide-y divide-[var(--border)]">
                {result.alerts.map((alert) => (
                  <div key={alert.id} className="space-y-1 px-4 py-3">
                    <div className="flex gap-2">
                      <SeverityBadge severity={alert.severity} />
                      <AlertTypeBadge type={alert.type} />
                    </div>
                    <div className="font-medium">{alert.title}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {alert.camera?.name ?? "Sistema"} · {formatDateTime(alert.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
