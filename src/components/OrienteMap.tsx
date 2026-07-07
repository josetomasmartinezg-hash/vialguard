"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";

import type { MapCamera } from "@/lib/map-types";

export type { MapCamera };

const ORIENTE_CENTER: [number, number] = [-33.405, -70.565];
const ORIENTE_ZOOM = 12;

function createMarkerHtml(online: boolean) {
  const color = online ? "#22c55e" : "#ef4444";
  const glow = online ? "rgba(34,197,94,0.35)" : "rgba(239,68,68,0.35)";
  return `<div style="
    width:36px;height:36px;border-radius:50%;
    background:${glow};
    border:2px solid ${color};
    display:flex;align-items:center;justify-content:center;
    box-shadow:0 4px 14px rgba(0,0,0,0.45);
  "><div style="
    width:12px;height:12px;border-radius:50%;background:${color};
  "></div></div>`;
}

type LeafletNS = typeof import("leaflet");

export function OrienteMap({
  cameras,
  selectedId,
  onSelect,
  className = "h-[520px]",
}: {
  cameras: MapCamera[];
  selectedId?: string | null;
  onSelect?: (camera: MapCamera) => void;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markersLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const leafletRef = useRef<LeafletNS | null>(null);
  const onSelectRef = useRef(onSelect);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  onSelectRef.current = onSelect;

  useEffect(() => {
    let disposed = false;

    async function initMap() {
      if (!containerRef.current) return;

      try {
        const L = (await import("leaflet")) as LeafletNS;
        if (disposed || !containerRef.current) return;

        leafletRef.current = L;

        const map = L.map(containerRef.current, {
          center: ORIENTE_CENTER,
          zoom: ORIENTE_ZOOM,
          zoomControl: true,
          scrollWheelZoom: true,
        });

        L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> · CartoDB',
          subdomains: "abcd",
          maxZoom: 19,
        }).addTo(map);

        markersLayerRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;

        setTimeout(() => {
          if (!disposed && mapRef.current) {
            mapRef.current.invalidateSize();
            setReady(true);
          }
        }, 250);
      } catch (e) {
        console.error(e);
        if (!disposed) setError("No se pudo cargar el mapa");
      }
    }

    initMap();

    return () => {
      disposed = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      leafletRef.current = null;
      if (containerRef.current) {
        // Permite reinicializar tras React Strict Mode
        (containerRef.current as HTMLDivElement & { _leaflet_id?: number })._leaflet_id =
          undefined;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    const L = leafletRef.current;
    if (!ready || !map || !layer || !L) return;

    layer.clearLayers();
    if (cameras.length === 0) return;

    const bounds = L.latLngBounds(
      cameras.map((c) => [c.latitude, c.longitude] as [number, number])
    );

    cameras.forEach((camera) => {
      const online = camera.status === "online";
      const icon = L.divIcon({
        className: "vialguard-marker",
        html: createMarkerHtml(online),
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        popupAnchor: [0, -20],
      });

      const marker = L.marker([camera.latitude, camera.longitude], { icon })
        .bindPopup(
          `<div class="vialguard-popup">
            <strong>${camera.name}</strong><br/>
            <span>${camera.zone}</span><br/>
            <small>${camera.location}</small><br/>
            <small>${camera._count?.events ?? 0} lecturas · ${camera._count?.alerts ?? 0} alertas</small>
          </div>`
        );

      marker.on("click", () => onSelectRef.current?.(camera));
      marker.addTo(layer);
    });

    map.fitBounds(bounds.pad(0.15));
    setTimeout(() => map.invalidateSize(), 50);
  }, [ready, cameras]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !selectedId || !map) return;
    const camera = cameras.find((c) => c.id === selectedId);
    if (!camera) return;
    map.flyTo([camera.latitude, camera.longitude], 15, { duration: 0.8 });
  }, [ready, selectedId, cameras]);

  if (cameras.length === 0) {
    return (
      <div className={`card flex items-center justify-center ${className}`}>
        <div className="empty-state">
          <MapPin className="mx-auto mb-2 h-8 w-8 opacity-50" />
          Cargando puntos del mapa...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`card flex items-center justify-center ${className}`}>
        <div className="empty-state text-red-300">{error}</div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-xl border border-[var(--border)] ${className}`}>
      <div ref={containerRef} className="h-full w-full min-h-[420px]" style={{ zIndex: 0 }} />
      {!ready ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[var(--surface)]">
          <span className="text-sm text-[var(--muted)]">Cargando mapa...</span>
        </div>
      ) : null}
    </div>
  );
}
