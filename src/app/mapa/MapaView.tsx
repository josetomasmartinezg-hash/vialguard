"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { OrienteMap } from "@/components/OrienteMap";
import type { MapCamera } from "@/lib/map-types";
import { cn } from "@/lib/types";
import { Camera, MapPin, Radio } from "lucide-react";
import { ZONE_LABELS } from "@/lib/santiago-oriente";

export function MapaView({ initialCameras }: { initialCameras: MapCamera[] }) {
  const [cameras, setCameras] = useState<MapCamera[]>(initialCameras);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoneFilter, setZoneFilter] = useState<string>("todas");

  useEffect(() => {
    const interval = setInterval(() => {
      fetch("/api/cameras", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => setCameras(d.cameras ?? []));
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const filtered =
    zoneFilter === "todas"
      ? cameras
      : cameras.filter((c) => c.zone === zoneFilter);

  const selected = cameras.find((c) => c.id === selectedId);

  return (
    <div>
      <PageHeader
        title="Mapa de cobertura"
        description="Vista geográfica del sector oriente de Santiago. Cada punto es una cámara Milesight SP111 ANPR en vía pública."
        actions={
          <Link href="/camaras" className="btn btn-ghost">
            <Camera className="h-4 w-4" />
            Ver inventario
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          className={cn("btn text-xs", zoneFilter === "todas" ? "btn-primary" : "btn-ghost")}
          onClick={() => setZoneFilter("todas")}
        >
          Todas las comunas
        </button>
        {ZONE_LABELS.map((zone) => (
          <button
            key={zone}
            className={cn("btn text-xs", zoneFilter === zone ? "btn-primary" : "btn-ghost")}
            onClick={() => setZoneFilter(zone)}
          >
            {zone}
          </button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <OrienteMap
            cameras={filtered}
            selectedId={selectedId}
            onSelect={(c) => setSelectedId(c.id)}
            className="h-[min(72vh,720px)] min-h-[420px]"
          />

          <div className="flex flex-wrap gap-4 text-xs text-[var(--muted)]">
            <span className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-full bg-green-500" />
              Cámara en línea
            </span>
            <span className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-full bg-red-500" />
              Sin señal
            </span>
            <span className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5" />
              Haz clic en un punto para ver detalle
            </span>
          </div>
        </div>

        <aside className="card flex max-h-[min(72vh,720px)] min-h-[420px] flex-col">
          <div className="border-b border-[var(--border)] px-4 py-3">
            <h2 className="font-semibold">Puntos ANPR ({filtered.length})</h2>
            <p className="text-xs text-[var(--muted)]">Sector oriente · Santiago</p>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {filtered.map((camera) => {
              const active = camera.id === selectedId;
              const online = camera.status === "online";
              return (
                <button
                  key={camera.id}
                  type="button"
                  onClick={() => setSelectedId(camera.id)}
                  className={cn(
                    "w-full rounded-xl border px-3 py-3 text-left transition",
                    active
                      ? "border-blue-500/50 bg-blue-500/10"
                      : "border-[var(--border)] bg-[var(--surface-2)] hover:border-blue-500/30"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-medium">{camera.name}</div>
                    <span
                      className={cn(
                        "badge shrink-0",
                        online ? "badge-resuelta" : "badge-alta"
                      )}
                    >
                      {online ? "En línea" : "Offline"}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[var(--muted)]">{camera.zone}</div>
                  <div className="mt-1 text-xs">{camera.location}</div>
                  <div className="mt-2 flex gap-3 text-xs text-[var(--muted)]">
                    <span>{camera._count?.events ?? 0} lecturas</span>
                    <span>{camera._count?.alerts ?? 0} alertas</span>
                  </div>
                </button>
              );
            })}
          </div>

          {selected ? (
            <div className="border-t border-[var(--border)] p-4 text-sm">
              <div className="mb-2 font-semibold">{selected.name}</div>
              <dl className="space-y-1 text-xs text-[var(--muted)]">
                <div className="flex justify-between gap-2">
                  <dt>Código</dt>
                  <dd className="font-mono text-[var(--text)]">{selected.code}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>GPS</dt>
                  <dd className="text-[var(--text)]">
                    {selected.latitude.toFixed(4)}, {selected.longitude.toFixed(4)}
                  </dd>
                </div>
                {selected.direction ? (
                  <div className="flex justify-between gap-2">
                    <dt>Sentido</dt>
                    <dd className="text-[var(--text)]">{selected.direction}</dd>
                  </div>
                ) : null}
              </dl>
              <Link
                href="/camaras"
                className="mt-3 inline-flex items-center gap-1 text-xs text-blue-300 hover:underline"
              >
                <Radio className="h-3 w-3" />
                Ver ficha completa
              </Link>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
