"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { PlateBadge, formatDateTime } from "@/components/Badges";
import {
  INCIDENT_PRIORITY_LABELS,
  INCIDENT_STATUS_LABELS,
} from "@/lib/incidents";

type Incident = {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  plate?: string | null;
  createdAt: string;
  assignedTo?: { name: string } | null;
  _count: { alerts: number };
  alerts: Array<{ camera?: { name: string } | null }>;
};

export default function IncidentesClient() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    const res = await fetch(`/api/incidents?status=${filter}`, { cache: "no-store" });
    const data = await res.json();
    setIncidents(data.incidents ?? []);
  }, [filter]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, [load]);

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/incidents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  const filters = [
    { id: "all", label: "Todos" },
    { id: "abierto", label: "Abiertos" },
    { id: "en_gestion", label: "En gestión" },
    { id: "derivado", label: "Derivados" },
    { id: "cerrado", label: "Cerrados" },
  ];

  return (
    <div>
      <PageHeader
        title="Gestión de incidentes"
        description="Casos operativos con trazabilidad: cada alerta crítica puede convertirse en un incidente con evidencia y seguimiento."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.id}
            className={`btn ${filter === f.id ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {incidents.length === 0 ? (
          <div className="card empty-state">No hay incidentes con este filtro</div>
        ) : (
          incidents.map((inc) => (
            <article key={inc.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="mb-2 flex flex-wrap gap-2">
                    <span className="font-mono text-sm font-bold text-cyan-400">{inc.code}</span>
                    <span className={`badge badge-${inc.priority === "critica" ? "critica" : inc.priority === "alta" ? "alta" : "media"}`}>
                      {INCIDENT_PRIORITY_LABELS[inc.priority] ?? inc.priority}
                    </span>
                    <span className="badge badge-nueva">
                      {INCIDENT_STATUS_LABELS[inc.status] ?? inc.status}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold">{inc.title}</h3>
                  {inc.description ? (
                    <p className="mt-1 text-sm text-[var(--muted)]">{inc.description}</p>
                  ) : null}
                </div>
                {inc.plate ? <PlateBadge plate={inc.plate} /> : null}
              </div>

              <div className="mt-4 flex flex-wrap gap-4 text-sm text-[var(--muted)]">
                <span>{inc._count.alerts} alerta(s) vinculada(s)</span>
                <span>Asignado: {inc.assignedTo?.name ?? "—"}</span>
                <span>{formatDateTime(inc.createdAt)}</span>
                {inc.alerts[0]?.camera?.name ? (
                  <span>Último punto: {inc.alerts[0].camera.name}</span>
                ) : null}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {inc.plate ? (
                  <Link
                    href={`/seguimiento?plate=${encodeURIComponent(inc.plate)}`}
                    className="btn btn-ghost !py-1 text-xs"
                  >
                    Seguimiento en mapa
                  </Link>
                ) : null}
                {inc.status === "abierto" ? (
                  <button
                    className="btn btn-primary !py-1 text-xs"
                    onClick={() => updateStatus(inc.id, "en_gestion")}
                  >
                    Tomar gestión
                  </button>
                ) : null}
                {inc.status === "en_gestion" ? (
                  <button
                    className="btn btn-ghost !py-1 text-xs"
                    onClick={() => updateStatus(inc.id, "derivado")}
                  >
                    Derivar a autoridad
                  </button>
                ) : null}
                {inc.status !== "cerrado" ? (
                  <button
                    className="btn btn-ghost !py-1 text-xs"
                    onClick={() => updateStatus(inc.id, "cerrado")}
                  >
                    Cerrar incidente
                  </button>
                ) : null}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
