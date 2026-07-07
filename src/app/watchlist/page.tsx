"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { PlateBadge, formatDateTime } from "@/components/Badges";
import { Plus, Trash2 } from "lucide-react";

type Entry = {
  id: string;
  plate: string;
  type: string;
  reason: string;
  notes?: string | null;
  active: boolean;
  createdAt: string;
};

const typeLabels: Record<string, string> = {
  robado: "Robado",
  buscado: "Buscado",
  restringido: "Restringido",
  autorizado: "Autorizado",
};

export default function WatchlistPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [plate, setPlate] = useState("");
  const [type, setType] = useState("buscado");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");

  async function load() {
    const res = await fetch("/api/watchlist");
    const data = await res.json();
    setEntries((data.entries ?? []).filter((e: Entry) => e.active));
  }

  async function addEntry(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plate, type, reason, notes }),
    });
    setPlate("");
    setReason("");
    setNotes("");
    load();
  }

  async function removeEntry(id: string) {
    await fetch(`/api/watchlist?id=${id}`, { method: "DELETE" });
    load();
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <PageHeader
        title="Listas de control"
        description="Patentes robadas, buscadas o restringidas. Al circular por el sector oriente, las cámaras ANPR generan alertas automáticas."
      />

      <form onSubmit={addEntry} className="card mb-6 grid gap-3 p-4 md:grid-cols-2">
        <input
          className="input font-mono uppercase"
          placeholder="Placa"
          value={plate}
          onChange={(e) => setPlate(e.target.value.toUpperCase())}
          required
        />
        <select
          className="input"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="robado">Robado</option>
          <option value="buscado">Buscado</option>
          <option value="restringido">Restringido</option>
          <option value="autorizado">Autorizado</option>
        </select>
        <input
          className="input md:col-span-2"
          placeholder="Motivo / referencia policial"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
        />
        <input
          className="input md:col-span-2"
          placeholder="Notas (modelo, color, etc.)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <button type="submit" className="btn btn-primary md:col-span-2">
          <Plus className="h-4 w-4" />
          Agregar a lista
        </button>
      </form>

      <div className="card table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Placa</th>
              <th>Tipo</th>
              <th>Motivo</th>
              <th>Notas</th>
              <th>Registro</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={6} className="empty-state">
                  No hay registros en listas
                </td>
              </tr>
            ) : (
              entries.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    <PlateBadge plate={entry.plate} />
                  </td>
                  <td>{typeLabels[entry.type] ?? entry.type}</td>
                  <td>{entry.reason}</td>
                  <td className="text-[var(--muted)]">{entry.notes ?? "—"}</td>
                  <td className="text-[var(--muted)]">{formatDateTime(entry.createdAt)}</td>
                  <td>
                    <button
                      className="btn btn-ghost !px-2 !py-1 text-xs"
                      onClick={() => removeEntry(entry.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Quitar
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
