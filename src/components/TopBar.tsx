"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, LogOut, Shield, UserCircle } from "lucide-react";
import { ROLE_LABELS, type SessionUser, type UserRole } from "@/lib/auth-constants";

export function TopBar() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => setUser(null));

    const loadAlerts = () => {
      fetch("/api/alerts")
        .then((r) => r.json())
        .then((d) => {
          const open = (d.alerts ?? []).filter(
            (a: { status: string }) => a.status === "nueva" || a.status === "en_gestion"
          );
          setAlertCount(open.length);
        })
        .catch(() => {});
    };
    loadAlerts();
    const interval = setInterval(loadAlerts, 15000);
    return () => clearInterval(interval);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (!user) return null;

  const roleLabel = ROLE_LABELS[user.role as UserRole] ?? user.role;

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 py-3 backdrop-blur md:px-6">
      <div className="flex items-center gap-3 lg:hidden">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500">
          <Shield className="h-4 w-4 text-white" />
        </div>
        <span className="text-sm font-bold">VialGuard</span>
      </div>

      <div className="hidden items-center gap-2 text-sm lg:flex">
        <span className="rounded-full bg-green-500/15 px-2.5 py-1 text-xs font-semibold text-green-400">
          ● Operativo
        </span>
        <span className="text-[var(--muted)]">{user.organizationName}</span>
      </div>

      <div className="flex items-center gap-3">
        <a
          href="/operaciones"
          className="relative flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--muted)] transition hover:bg-[var(--surface-2)] hover:text-white"
        >
          <Bell className="h-4 w-4" />
          <span className="hidden sm:inline">Consola</span>
          {alertCount > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {alertCount > 99 ? "99+" : alertCount}
            </span>
          ) : null}
        </a>

        <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5">
          <UserCircle className="h-5 w-5 text-cyan-400" />
          <div className="hidden text-left sm:block">
            <div className="text-xs font-semibold leading-tight">{user.name}</div>
            <div className="text-[10px] text-[var(--muted)]">{roleLabel}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="btn btn-ghost !px-2.5 !py-2"
          title="Cerrar sesión"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
