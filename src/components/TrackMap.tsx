"use client";

import { useEffect, useRef, useState } from "react";
import type { TrackPoint } from "@/lib/tracking";

function createRouteMarkerHtml(sequence: number, isCurrent: boolean, isPast: boolean) {
  if (isCurrent) {
    return `<div class="track-marker-current" style="
      width:44px;height:44px;border-radius:50%;
      background:rgba(59,130,246,0.25);
      border:3px solid #3b82f6;
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 0 0 6px rgba(59,130,246,0.2), 0 4px 16px rgba(0,0,0,0.5);
      animation: pulse-track 2s ease-in-out infinite;
    "><div style="
      width:14px;height:14px;border-radius:50%;background:#3b82f6;
    "></div></div>`;
  }

  const bg = isPast ? "#1e3a5f" : "#334155";
  const border = isPast ? "#3b82f6" : "#64748b";
  const color = isPast ? "#93c5fd" : "#cbd5e1";

  return `<div style="
    width:28px;height:28px;border-radius:50%;
    background:${bg};border:2px solid ${border};
    display:flex;align-items:center;justify-content:center;
    font-size:11px;font-weight:700;color:${color};
    box-shadow:0 2px 8px rgba(0,0,0,0.4);
  ">${sequence}</div>`;
}

function createCameraMarkerHtml() {
  return `<div style="
    width:24px;height:24px;border-radius:50%;
    background:rgba(100,116,139,0.2);
    border:1px solid rgba(100,116,139,0.5);
    display:flex;align-items:center;justify-content:center;
  "><div style="
    width:6px;height:6px;border-radius:50%;background:#64748b;
  "></div></div>`;
}

type LeafletNS = typeof import("leaflet");

type CameraRef = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  zone: string;
};

export function TrackMap({
  points,
  cameras = [],
  className = "h-[520px]",
}: {
  points: TrackPoint[];
  cameras?: CameraRef[];
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const routeLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const leafletRef = useRef<LeafletNS | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let disposed = false;

    async function initMap() {
      if (!containerRef.current) return;
      try {
        const L = (await import("leaflet")) as LeafletNS;
        if (disposed || !containerRef.current) return;

        leafletRef.current = L;
        const map = L.map(containerRef.current, {
          center: [-33.405, -70.565],
          zoom: 12,
          zoomControl: true,
          scrollWheelZoom: true,
        });

        L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> · CartoDB',
          subdomains: "abcd",
          maxZoom: 19,
        }).addTo(map);

        routeLayerRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;

        setTimeout(() => {
          if (!disposed && mapRef.current) {
            mapRef.current.invalidateSize();
            setReady(true);
          }
        }, 250);
      } catch (e) {
        console.error(e);
        if (!disposed) setError("No se pudo cargar el mapa de seguimiento");
      }
    }

    initMap();

    return () => {
      disposed = true;
      mapRef.current?.remove();
      mapRef.current = null;
      routeLayerRef.current = null;
      leafletRef.current = null;
      if (containerRef.current) {
        (containerRef.current as HTMLDivElement & { _leaflet_id?: number })._leaflet_id =
          undefined;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = routeLayerRef.current;
    const L = leafletRef.current;
    if (!ready || !map || !layer || !L) return;

    layer.clearLayers();

    const visitedCameraIds = new Set(points.map((p) => p.cameraId));

    cameras.forEach((camera) => {
      if (visitedCameraIds.has(camera.id)) return;
      const icon = L.divIcon({
        className: "vialguard-marker",
        html: createCameraMarkerHtml(),
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      L.marker([camera.latitude, camera.longitude], { icon })
        .bindPopup(`<strong>${camera.name}</strong><br/><small>${camera.zone}</small>`)
        .addTo(layer);
    });

    if (points.length === 0) return;

    const currentId = points[points.length - 1]?.id;
    const latLngs = points.map((p) => [p.latitude, p.longitude] as [number, number]);

    if (latLngs.length > 1) {
      L.polyline(latLngs, {
        color: "#3b82f6",
        weight: 4,
        opacity: 0.85,
        dashArray: "8 6",
        lineCap: "round",
        lineJoin: "round",
      }).addTo(layer);

      const last = points[points.length - 1];
      const prev = points.length > 1 ? points[points.length - 2] : null;
      if (prev && prev.cameraId !== last.cameraId) {
        const midLat = (prev.latitude + last.latitude) / 2;
        const midLng = (prev.longitude + last.longitude) / 2;
        const angle =
          (Math.atan2(
            last.longitude - prev.longitude,
            last.latitude - prev.latitude
          ) *
            180) /
          Math.PI;

        const arrowIcon = L.divIcon({
          className: "vialguard-marker",
          html: `<div style="
            font-size:22px;color:#22d3ee;transform:rotate(${90 - angle}deg);
            text-shadow:0 2px 6px rgba(0,0,0,0.6);
          ">➤</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });
        L.marker([midLat, midLng], { icon: arrowIcon }).addTo(layer);
      }
    }

    points.forEach((point) => {
      const isCurrent = point.id === currentId;
      const icon = L.divIcon({
        className: "vialguard-marker",
        html: createRouteMarkerHtml(point.sequence, isCurrent, !isCurrent),
        iconSize: isCurrent ? [44, 44] : [28, 28],
        iconAnchor: isCurrent ? [22, 22] : [14, 14],
        popupAnchor: [0, isCurrent ? -24 : -16],
      });

      const time = new Date(point.capturedAt).toLocaleString("es-CL", {
        dateStyle: "short",
        timeStyle: "medium",
      });

      L.marker([point.latitude, point.longitude], { icon, zIndexOffset: isCurrent ? 1000 : point.sequence })
        .bindPopup(
          `<div class="vialguard-popup">
            <strong>${isCurrent ? "📍 Ubicación actual" : `Paso #${point.sequence}`}</strong><br/>
            <span>${point.cameraName}</span><br/>
            <small>${point.zone}${point.address ? ` · ${point.address}` : ""}</small><br/>
            <small>${time}</small>
            ${point.speedKmh ? `<br/><small>${Math.round(point.speedKmh)} km/h</small>` : ""}
          </div>`
        )
        .addTo(layer);
    });

    const bounds = L.latLngBounds(latLngs);
    if (points.length === 1) {
      map.setView(latLngs[0], 15);
    } else {
      map.fitBounds(bounds.pad(0.2));
    }

    if (currentId) {
      const current = points[points.length - 1];
      map.flyTo([current.latitude, current.longitude], Math.max(map.getZoom(), 14), {
        duration: 0.6,
      });
    }

    setTimeout(() => map.invalidateSize(), 50);
  }, [ready, points, cameras]);

  if (error) {
    return (
      <div className={`card flex items-center justify-center ${className}`}>
        <div className="empty-state text-red-300">{error}</div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-[var(--border)] ${className}`}
    >
      <div ref={containerRef} className="h-full w-full min-h-[420px]" style={{ zIndex: 0 }} />
      {!ready ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[var(--surface)]">
          <span className="text-sm text-[var(--muted)]">Cargando mapa...</span>
        </div>
      ) : null}
      {points.length === 0 && ready ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <span className="rounded-lg bg-[var(--surface)]/90 px-4 py-2 text-sm text-[var(--muted)]">
            Selecciona una placa para ver su recorrido
          </span>
        </div>
      ) : null}
    </div>
  );
}
