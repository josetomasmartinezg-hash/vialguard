"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { formatDateTime } from "@/components/Badges";

type AuditEntry = {
  id: string;
  action: string;
  entity: string;
  entityId?: string | null;
  details?: string | null;
  ipAddress?: string | null;
  createdAt: string;
  user?: { name: string; email: string; role: string } | null;
};

const ACTION_LABELS: Record<string, string> = {
  login: "Inicio de sesión",
  logout: "Cierre de sesión",
  create: "Creación",
  update: "Actualización",
  delete: "Eliminación",
  export: "Exportación",
};

export default function AuditoriaPage() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/audit")
      .then(async (r) => {
        if (!r.ok) {
          setError("No tienes permisos para ver la auditoría");
          return;
        }
        const data = await r.json();
        setLogs(data.logs ?? []);
      })
      .catch(() => setError("Error al cargar auditoría"));
  }, []);

  return (
    <div>
      <PageHeader
        title="Auditoría del sistema"
        description="Registro inmutable de acciones: accesos, cambios de alertas, incidentes y administración de usuarios."
      />

      {error ? (
        <div className="card empty-state text-red-300">{error}</div>
      ) : (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Usuario</th>
                <th>Acción</th>
                <th>Entidad</th>
                <th>Detalle</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-state">
                    Sin registros de auditoría
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap text-[var(--muted)]">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td>
                      <div className="font-medium">{log.user?.name ?? "Sistema"}</div>
                      <div className="text-xs text-[var(--muted)]">{log.user?.email}</div>
                    </td>
                    <td>
                      <span className="badge badge-baja">
                        {ACTION_LABELS[log.action] ?? log.action}
                      </span>
                    </td>
                    <td className="font-mono text-xs">
                      {log.entity}
                      {log.entityId ? ` · ${log.entityId.slice(0, 8)}` : ""}
                    </td>
                    <td className="max-w-xs truncate text-xs text-[var(--muted)]">
                      {log.details ?? "—"}
                    </td>
                    <td className="text-xs text-[var(--muted)]">{log.ipAddress ?? "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
