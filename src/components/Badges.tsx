import { ALERT_TYPE_LABELS, SEVERITY_LABELS, STATUS_LABELS, cn } from "@/lib/types";

export function SeverityBadge({ severity }: { severity: string }) {
  return (
    <span className={cn("badge", `badge-${severity}`)}>
      {SEVERITY_LABELS[severity] ?? severity}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "resuelta" || status === "cerrado"
      ? "badge-resuelta"
      : status === "en_gestion"
        ? "badge-media"
        : "badge-nueva";
  return (
    <span className={cn("badge", tone)}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function AlertTypeBadge({ type }: { type: string }) {
  return (
    <span className="badge badge-baja">{ALERT_TYPE_LABELS[type] ?? type}</span>
  );
}

export function PlateBadge({ plate }: { plate?: string | null }) {
  const value = plate ?? "SIN PLACA";
  return (
    <span
      className={cn(
        "rounded-md px-2 py-1 font-mono text-xs font-bold tracking-widest",
        plate ? "bg-slate-800 text-cyan-300" : "bg-amber-950 text-amber-300"
      )}
    >
      {value}
    </span>
  );
}

export function formatDateTime(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("es-CL", {
    dateStyle: "short",
    timeStyle: "medium",
  }).format(date);
}
