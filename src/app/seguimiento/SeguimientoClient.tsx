"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Compass,
  MapPin,
  Navigation,
  Radio,
  Search,
  Timer,
} from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { PlateBadge, formatDateTime } from "@/components/Badges";
import { TrackMap } from "@/components/TrackMap";
import type { PlateTrack } from "@/lib/tracking";
import type { VehicleTrack } from "@/lib/types";

type CameraRef = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  zone: string;
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "hace unos segundos";
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours} h`;
  return `hace ${Math.floor(hours / 24)} d`;
}

export default function SeguimientoClient({
  initialTracks,
  cameras,
}: {
  initialTracks: VehicleTrack[];
  cameras: CameraRef[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tracks, setTracks] = useState(initialTracks);
  const [selectedPlate, setSelectedPlate] = useState<string | null>(
    searchParams.get("plate")
  );
  const [track, setTrack] = useState<PlateTrack | null>(null);
  const [query, setQuery] = useState(searchParams.get("plate") ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoTrack, setAutoTrack] = useState(true);

  const loadTrack = useCallback(async (plate: string, silent = false) => {
    if (!plate.trim()) return;
    if (!silent) setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/tracking?plate=${encodeURIComponent(plate.trim())}&hours=24`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setTrack(null);
        setError(data.error ?? "No se encontró la placa");
        return;
      }
      const data = await res.json();
      setTrack(data.track);
      setSelectedPlate(data.track.plate);
    } catch {
      setError("Error al cargar el seguimiento");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const selectPlate = useCallback(
    (plate: string) => {
      setQuery(plate);
      setSelectedPlate(plate);
      router.replace(`/seguimiento?plate=${encodeURIComponent(plate)}`, {
        scroll: false,
      });
      loadTrack(plate);
    },
    [loadTrack, router]
  );

  useEffect(() => {
    const plate = searchParams.get("plate");
    if (plate && plate !== selectedPlate) {
      setQuery(plate);
      loadTrack(plate);
    }
  }, [searchParams, selectedPlate, loadTrack]);

  useEffect(() => {
    if (!selectedPlate || !autoTrack) return;

    const interval = setInterval(() => {
      loadTrack(selectedPlate, true);
    }, 5000);

    return () => clearInterval(interval);
  }, [selectedPlate, autoTrack, loadTrack]);

  useEffect(() => {
    const interval = setInterval(async () => {
      const res = await fetch("/api/tracking", { cache: "no-store" });
      const data = await res.json();
      if (data.tracks) setTracks(data.tracks);
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div>
      <PageHeader
        title="Seguimiento vehicular"
        description="Selecciona una placa para rastrear su recorrido en tiempo real por el sector oriente. El mapa se actualiza automáticamente con cada nueva lectura ANPR."
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <form
          className="flex flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            selectPlate(query);
          }}
        >
          <input
            className="input font-mono uppercase tracking-widest"
            placeholder="Ingresa patente: RBCD78"
            value={query}
            onChange={(e) => setQuery(e.target.value.toUpperCase())}
          />
          <button type="submit" className="btn btn-primary shrink-0" disabled={loading}>
            <Search className="h-4 w-4" />
            {loading ? "..." : "Rastrear"}
          </button>
        </form>

        {selectedPlate ? (
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={autoTrack}
              onChange={(e) => setAutoTrack(e.target.checked)}
              className="accent-blue-500"
            />
            <Radio className="h-4 w-4 text-cyan-400" />
            Seguimiento en vivo
          </label>
        ) : null}
      </div>

      <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
        <aside className="card max-h-[640px] overflow-hidden">
          <div className="border-b border-[var(--border)] px-4 py-3 text-sm font-semibold">
            Vehículos activos (24 h)
          </div>
          <div className="max-h-[580px] overflow-y-auto divide-y divide-[var(--border)]">
            {tracks.length === 0 ? (
              <div className="empty-state text-sm">Sin vehículos detectados</div>
            ) : (
              tracks.map((t) => {
                const active = selectedPlate === t.plate;
                return (
                  <button
                    key={t.plate}
                    type="button"
                    onClick={() => selectPlate(t.plate)}
                    className={`w-full px-4 py-3 text-left transition ${
                      active
                        ? "bg-blue-500/10 border-l-2 border-l-blue-400"
                        : "hover:bg-white/[0.02]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <PlateBadge plate={t.plate} />
                      {t.alertCount > 0 ? (
                        <span className="badge badge-alta">{t.alertCount}</span>
                      ) : null}
                    </div>
                    <div className="mt-1 text-xs text-[var(--muted)]">
                      {t.eventCount} pasos · {t.zones.join(", ")}
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--muted)]">
                      Último: {formatDateTime(t.lastSeen)}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <div className="space-y-4">
          {error ? (
            <div className="card border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </div>
          ) : null}

          {track ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="card p-4">
                  <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase text-[var(--muted)]">
                    <MapPin className="h-3.5 w-3.5" />
                    Ubicación actual
                  </div>
                  <div className="font-semibold">
                    {track.currentPosition?.cameraName ?? "—"}
                  </div>
                  <div className="text-xs text-[var(--muted)]">
                    {track.currentPosition?.zone}
                    {track.currentPosition?.address
                      ? ` · ${track.currentPosition.address}`
                      : ""}
                  </div>
                  {track.isLive ? (
                    <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-green-400">
                      <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-green-400" />
                      En movimiento / activo
                    </div>
                  ) : track.lastUpdated ? (
                    <div className="mt-2 text-xs text-[var(--muted)]">
                      Última señal: {timeAgo(track.lastUpdated)}
                    </div>
                  ) : null}
                </div>

                <div className="card p-4">
                  <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase text-[var(--muted)]">
                    <Navigation className="h-3.5 w-3.5" />
                    Dirección
                  </div>
                  <div className="font-semibold">
                    {track.movementLabel ?? "Sin desplazamiento registrado"}
                  </div>
                  {track.movementDirection ? (
                    <div className="mt-1 flex items-center gap-1 text-xs text-cyan-300">
                      <Compass className="h-3.5 w-3.5" />
                      Rumbo {track.movementDirection}
                      {track.movementBearing != null
                        ? ` (${Math.round(track.movementBearing)}°)`
                        : ""}
                    </div>
                  ) : null}
                </div>

                <div className="card p-4">
                  <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase text-[var(--muted)]">
                    <Timer className="h-3.5 w-3.5" />
                    Recorrido
                  </div>
                  <div className="font-semibold">{track.totalPoints} detecciones</div>
                  <div className="text-xs text-[var(--muted)]">
                    {track.zonesVisited.join(" → ")}
                  </div>
                </div>

                <div className="card p-4">
                  <div className="mb-1 text-xs font-semibold uppercase text-[var(--muted)]">
                    Vehículo
                  </div>
                  <PlateBadge plate={track.plate} />
                  {track.currentPosition?.vehicleType ? (
                    <div className="mt-2 text-xs text-[var(--muted)]">
                      {track.currentPosition.vehicleType}
                      {track.currentPosition.vehicleColor
                        ? ` · ${track.currentPosition.vehicleColor}`
                        : ""}
                    </div>
                  ) : null}
                  {track.watchlist ? (
                    <div className="mt-2 rounded border border-red-500/30 bg-red-500/10 px-2 py-1 text-xs text-red-300">
                      {track.watchlist.type.toUpperCase()}: {track.watchlist.reason}
                    </div>
                  ) : null}
                </div>
              </div>

              <TrackMap
                points={track.points}
                cameras={cameras}
                className="h-[480px] lg:h-[520px]"
              />

              <section className="card">
                <div className="border-b border-[var(--border)] px-4 py-3 font-semibold">
                  Línea de tiempo del recorrido
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {[...track.points].reverse().map((point, idx) => {
                    const isLatest = idx === 0;
                    return (
                      <div
                        key={point.id}
                        className={`flex gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0 ${
                          isLatest ? "bg-blue-500/5" : ""
                        }`}
                      >
                        <div
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            isLatest
                              ? "bg-blue-500 text-white"
                              : "bg-[var(--surface-2)] text-[var(--muted)]"
                          }`}
                        >
                          {point.sequence}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{point.cameraName}</span>
                            {isLatest ? (
                              <span className="badge badge-nueva">Actual</span>
                            ) : null}
                          </div>
                          <div className="text-xs text-[var(--muted)]">
                            {point.zone}
                            {point.address ? ` · ${point.address}` : ""}
                          </div>
                          <div className="text-xs text-[var(--muted)]">
                            {formatDateTime(point.capturedAt)}
                            {point.speedKmh
                              ? ` · ${Math.round(point.speedKmh)} km/h`
                              : ""}
                          </div>
                        </div>
                        {idx < track.points.length - 1 ? (
                          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[var(--muted)] opacity-40" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          ) : (
            <TrackMap points={[]} cameras={cameras} className="h-[520px]" />
          )}
        </div>
      </div>
    </div>
  );
}
