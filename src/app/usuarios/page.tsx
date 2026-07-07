"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { ROLE_LABELS, type UserRole } from "@/lib/auth-constants";
import { formatDateTime } from "@/components/Badges";
import { UserPlus } from "lucide-react";

type UserRow = {
  id: string;
  email: string;
  name: string;
  role: string;
  active: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
};

export default function UsuariosPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    email: "",
    name: "",
    role: "operador",
    password: "",
  });

  function load() {
    fetch("/api/users")
      .then(async (r) => {
        if (!r.ok) {
          setError("Solo administradores pueden gestionar usuarios");
          return;
        }
        const data = await r.json();
        setUsers(data.users ?? []);
      })
      .catch(() => setError("Error al cargar usuarios"));
  }

  useEffect(() => {
    load();
  }, []);

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowForm(false);
      setForm({ email: "", name: "", role: "operador", password: "" });
      load();
    }
  }

  return (
    <div>
      <PageHeader
        title="Usuarios y roles"
        description="Administración de accesos: operadores, supervisores y administradores de la organización."
        actions={
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
            <UserPlus className="h-4 w-4" />
            Nuevo usuario
          </button>
        }
      />

      {showForm ? (
        <form onSubmit={createUser} className="card mb-6 grid gap-3 p-4 sm:grid-cols-2">
          <input
            className="input"
            placeholder="Nombre completo"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <input
            className="input"
            type="email"
            placeholder="correo@empresa.cl"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <select
            className="input"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            <option value="operador">Operador</option>
            <option value="supervisor">Supervisor</option>
            <option value="admin">Administrador</option>
            <option value="cliente">Cliente (solo lectura)</option>
          </select>
          <input
            className="input"
            type="password"
            placeholder="Contraseña temporal"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
          <button type="submit" className="btn btn-primary sm:col-span-2">
            Crear usuario
          </button>
        </form>
      ) : null}

      {error ? (
        <div className="card empty-state text-red-300">{error}</div>
      ) : (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Último acceso</th>
                <th>Registro</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="font-medium">{u.name}</div>
                    <div className="text-xs text-[var(--muted)]">{u.email}</div>
                  </td>
                  <td>{ROLE_LABELS[u.role as UserRole] ?? u.role}</td>
                  <td>
                    <span className={`badge ${u.active ? "badge-resuelta" : "badge-alta"}`}>
                      {u.active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="text-[var(--muted)]">
                    {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "Nunca"}
                  </td>
                  <td className="text-[var(--muted)]">{formatDateTime(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
