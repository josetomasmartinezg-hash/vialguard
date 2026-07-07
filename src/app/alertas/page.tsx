"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Ban,
  Car,
  CheckCircle2,
  ChevronDown,
  Eye,
  Gauge,
  Radio,
  Repeat,
  ShieldAlert,
  WifiOff,
} from "lucide-react";

import { PageHeader, StatCard } from "@/components/PageHeader";
import {
  PlateBadge,
  SeverityBadge,
  StatusBadge,
  formatDateTime,
} from "@/components/Badges";
import { ALERT_TYPE_LABELS } from "@/lib/types";

type Alert = {
  id: string;
  title: string;
  message: string;
  severity: string;
  type: string;
  status: string;
  plate?: string | null;
  createdAt: string;
  camera?: { name: string; zone: string } | null;
};

type StatusFilter = "all" | "nueva" | "revisada" | "resuelta" | "prioritaria";

const SECTION_CONFIG: Record<
  string,
  {
    label: string;
    icon: typeof ShieldAlert;
    accent: string;
    border: string;
    bg: string;
    order: number;
  }
> = {
  LISTA_NEGRA: {
    label: ALERT_TYPE_LABELS.LISTA_NEGRA,
    icon: ShieldAlert,
    accent: "text-red-400",
    border: "border-l-red-500",
    bg: "bg-red-500/5",
    order: 1,
  },
  SIN_PLACA: {
    label: ALERT_TYPE_LABELS.SIN_PLACA,
    icon: Car,
    accent: "text-amber-400",
    border: "border-l-amber-500",
    bg: "bg-amber-500/5",
    order: 2,
  },
  VELOCIDAD: {
    label: ALERT_TYPE_LABELS.VELOCIDAD,
    icon: Gauge,
    accent: "text-orange-400",
    border: "border-l-orange-500",
    bg: "bg-orange-500/5",
    order: 3,
  },
  PASO_REPETIDO: {
    label: ALERT_TYPE_LABELS.PASO_REPETIDO,
    icon: Repeat,
    accent: "text-cyan-400",
    border: "border-l-cyan-500",
    bg: "bg-cyan-500/5",
    order: 4,
  },
  ZONA_RESTRINGIDA: {
    label: ALERT_TYPE_LABELS.ZONA_RESTRINGIDA,
    icon: Ban,
    accent: "text-purple-400",
    border: "border-l-purple-500",
    bg: "bg-purple-500/5",
    order: 5,
  },
  CAMARA_OFFLINE: {
    label: ALERT_TYPE_LABELS.CAMARA_OFFLINE,
    icon: WifiOff,
    accent: "text-slate-400",
    border: "border-l-slate-500",
    bg: "bg-slate-500/5",
    order: 6,
  },
};

const DEFAULT_SECTION = {
  label: "Otras alertas",
  icon: AlertTriangle,
  accent: "text-blue-400",
  border: "border-l-blue-500",
  bg: "bg-blue-500/5",
  order: 99,
};

function AlertCard({
  alert,
  onUpdate,
}: {
  alert: Alert;
  onUpdate: (id: string, status: string) => void;
}) {
  const isPriority = alert.severity === "critica" || alert.severity === "alta";

  return (
    <article
      className={`rounded-xl border border-[var(--border)] p-4 transition hover:border-slate-600 ${
        alert.status === "nueva" && isPriority ? "ring-1 ring-red-500/20" : ""
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <SeverityBadge severity={alert.severity} />
        <StatusBadge status={alert.status} />
        {alert.status === "nueva" ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase text-cyan-400">
            <Radio className="h-3 w-3" />
            Pendiente
          </span>
        ) : null}
      </div>

      <h3 className="font-semibold leading-snug">{alert.title}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">{alert.message}</p>

      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <div className="text-[10px] font-semibold uppercase text-[var(--muted)]">Placa</div>
          <div className="mt-0.5">
            <PlateBadge plate={alert.plate} />
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase text-[var(--muted)]">Ubicación</div>
          <div className="mt-0.5 font-medium">{alert.camera?.name ?? "—"}</div>
          <div className="text-xs text-[var(--muted)]">{alert.camera?.zone ?? ""}</div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
        <time className="text-xs text-[var(--muted)]">{formatDateTime(alert.createdAt)}</time>
        <div className="flex flex-wrap gap-2">
          {alert.plate ? (
            <Link
              href={`/seguimiento?plate=${encodeURIComponent(alert.plate)}`}
              className="btn btn-ghost !px-2 !py-1 text-xs"
            >
              Seguimiento
            </Link>
          ) : null}
          {alert.status === "nueva" ? (
            <button
              className="btn btn-ghost !px-2 !py-1 text-xs"
              onClick={() => onUpdate(alert.id, "revisada")}
            >
              <Eye className="h-3.5 w-3.5" />
              Revisar
            </button>
          ) : null}
          {alert.status !== "resuelta" ? (
            <button
              className="btn btn-ghost !px-2 !py-1 text-xs"
              onClick={() => onUpdate(alert.id, "resuelta")}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Resolver
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function AlertSection({
  type,
  alerts,
  collapsed,
  onToggle,
  onUpdate,
}: {
  type: string;
  alerts: Alert[];
  collapsed: boolean;
  onToggle: () => void;
  onUpdate: (id: string, status: string) => void;
}) {
  const config = SECTION_CONFIG[type] ?? DEFAULT_SECTION;
  const Icon = config.icon;
  const openCount = alerts.filter((a) => a.status === "nueva").length;
  const priorityCount = alerts.filter(
    (a) => a.severity === "critica" || a.severity === "alta"
  ).length;

  return (
    <section className={`card overflow-hidden border-l-4 ${config.border}`}>
      <button
        type="button"
        onClick={onToggle}
        className={`flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-white/[0.02] ${config.bg}`}
      >
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-2)] ${config.accent}`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold">{config.label}</h2>
            <span className="badge badge-baja">{alerts.length}</span>
            {openCount > 0 ? (
              <span className="badge badge-nueva">{openCount} nuevas</span>
            ) : null}
            {priorityCount > 0 ? (
              <span className="badge badge-alta">{priorityCount} prioritarias</span>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            {alerts.length === 0
              ? "Sin alertas en esta categoría"
              : `${alerts.length} alerta(s) registrada(s)`}
          </p>
        </div>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-[var(--muted)] transition ${collapsed ? "" : "rotate-180"}`}
        />
      </button>

      {!collapsed && alerts.length > 0 ? (
        <div className="grid gap-3 border-t border-[var(--border)] p-4 md:grid-cols-2 xl:grid-cols-3">
          {alerts.map((alert) => (
            <AlertCard key={alert.id} alert={alert} onUpdate={onUpdate} />
          ))}
        </div>
      ) : null}

      {!collapsed && alerts.length === 0 ? (
        <div className="border-t border-[var(--border)] px-4 py-8 text-center text-sm text-[var(--muted)]">
          No hay alertas de este tipo con el filtro actual
        </div>
      ) : null}
    </section>
  );
}

export default function AlertasPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    const res = await fetch("/api/alerts", { cache: "no-store" });
    const data = await res.json();
    setAlerts(data.alerts ?? []);
  }, []);

  const updateStatus = useCallback(
    async (id: string, status: string) => {
      await fetch(`/api/alerts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      load();
    },
    [load]
  );

  useEffect(() => {
    load();
    const interval = setInterval(load, 12000);
    return () => clearInterval(interval);
  }, [load]);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return alerts;
    if (statusFilter === "prioritaria") {
      return alerts.filter((a) => a.severity === "critica" || a.severity === "alta");
    }
    return alerts.filter((a) => a.status === statusFilter);
  }, [alerts, statusFilter]);

  const stats = useMemo(
    () => ({
      nuevas: alerts.filter((a) => a.status === "nueva").length,
      revisadas: alerts.filter((a) => a.status === "revisada").length,
      resueltas: alerts.filter((a) => a.status === "resuelta").length,
      prioritarias: alerts.filter(
        (a) =>
          (a.severity === "critica" || a.severity === "alta") && a.status !== "resuelta"
      ).length,
    }),
    [alerts]
  );

  const grouped = useMemo(() => {
    const groups = new Map<string, Alert[]>();

    for (const alert of filtered) {
      const list = groups.get(alert.type) ?? [];
      list.push(alert);
      groups.set(alert.type, list);
    }

    for (const [, list] of groups) {
      list.sort((a, b) => {
        const statusOrder = { nueva: 0, revisada: 1, resuelta: 2 };
        const sa = statusOrder[a.status as keyof typeof statusOrder] ?? 9;
        const sb = statusOrder[b.status as keyof typeof statusOrder] ?? 9;
        if (sa !== sb) return sa - sb;
        const sevOrder = { critica: 0, alta: 1, media: 2, baja: 3 };
        const sva = sevOrder[a.severity as keyof typeof sevOrder] ?? 9;
        const svb = sevOrder[b.severity as keyof typeof sevOrder] ?? 9;
        if (sva !== svb) return sva - svb;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    }

    return [...groups.entries()].sort((a, b) => {
      const orderA = (SECTION_CONFIG[a[0]] ?? DEFAULT_SECTION).order;
      const orderB = (SECTION_CONFIG[b[0]] ?? DEFAULT_SECTION).order;
      return orderA - orderB;
    });
  }, [filtered]);

  const toggleSection = (type: string) => {
    setCollapsed((prev) => ({ ...prev, [type]: !prev[type] }));
  };

  const filters: { id: StatusFilter; label: string }[] = [
    { id: "all", label: "Todas" },
    { id: "nueva", label: "Nuevas" },
    { id: "prioritaria", label: "Prioritarias" },
    { id: "revisada", label: "En revisión" },
    { id: "resuelta", label: "Resueltas" },
  ];

  return (
    <div>
      <PageHeader
        title="Centro de alertas"
        description="Alertas organizadas por categoría en el sector oriente: vehículos buscados, sin patente, exceso de velocidad y pasos repetidos."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Nuevas"
          value={stats.nuevas}
          hint="Requieren atención"
          tone={stats.nuevas > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Prioritarias"
          value={stats.prioritarias}
          hint="Críticas y altas sin resolver"
          tone={stats.prioritarias > 0 ? "danger" : "default"}
        />
        <StatCard
          label="En revisión"
          value={stats.revisadas}
          hint="Siendo gestionadas"
        />
        <StatCard
          label="Resueltas"
          value={stats.resueltas}
          hint="Cerradas"
          tone="success"
        />
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.id}
            className={`btn ${statusFilter === f.id ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setStatusFilter(f.id)}
          >
            {f.label}
            {f.id === "nueva" && stats.nuevas > 0 ? (
              <span className="ml-1 rounded-full bg-white/20 px-1.5 text-xs">{stats.nuevas}</span>
            ) : null}
            {f.id === "prioritaria" && stats.prioritarias > 0 ? (
              <span className="ml-1 rounded-full bg-white/20 px-1.5 text-xs">
                {stats.prioritarias}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {grouped.length === 0 ? (
        <div className="card empty-state">No hay alertas con este filtro</div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([type, sectionAlerts]) => (
            <AlertSection
              key={type}
              type={type}
              alerts={sectionAlerts}
              collapsed={collapsed[type] ?? false}
              onToggle={() => toggleSection(type)}
              onUpdate={updateStatus}
            />
          ))}
        </div>
      )}
    </div>
  );
}
