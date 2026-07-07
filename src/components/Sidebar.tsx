"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Camera,
  ClipboardList,
  FileSearch,
  LayoutDashboard,
  Map,
  Monitor,
  Radio,
  Route,
  Search,
  Shield,
  Users,
  ListChecks,
} from "lucide-react";
import { cn } from "@/lib/types";

const navSections = [
  {
    title: "Operaciones",
    items: [
      { href: "/operaciones", label: "Consola SOC", icon: Monitor },
      { href: "/", label: "Panel general", icon: LayoutDashboard },
      { href: "/alertas", label: "Alertas", icon: AlertTriangle },
      { href: "/incidentes", label: "Incidentes", icon: ClipboardList },
      { href: "/seguimiento", label: "Seguimiento", icon: Route },
    ],
  },
  {
    title: "Inteligencia",
    items: [
      { href: "/mapa", label: "Mapa", icon: Map },
      { href: "/buscar", label: "Buscar placa", icon: Search },
      { href: "/watchlist", label: "Listas de control", icon: ListChecks },
      { href: "/reportes", label: "Reportes", icon: BarChart3 },
    ],
  },
  {
    title: "Infraestructura",
    items: [
      { href: "/camaras", label: "Cámaras", icon: Camera },
      { href: "/conexion", label: "Conexión ANPR", icon: Radio },
    ],
  },
  {
    title: "Administración",
    items: [
      { href: "/auditoria", label: "Auditoría", icon: FileSearch },
      { href: "/usuarios", label: "Usuarios", icon: Users },
    ],
  },
];

const flatNav = navSections.flatMap((s) => s.items);

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] lg:flex lg:flex-col">
      <div className="border-b border-[var(--border)] px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 shadow-lg shadow-blue-500/20">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-wide">VialGuard</div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-cyan-400/80">
              Enterprise
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto p-3">
        {navSections.map((section) => (
          <div key={section.title}>
            <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-[var(--muted)]">
              {section.title}
            </div>
            <div className="space-y-0.5">
              {section.items.map(({ href, label, icon: Icon }) => {
                const active = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                      active
                        ? "bg-blue-500/15 text-blue-300 shadow-sm"
                        : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-white"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--border)] p-4 text-[10px] leading-relaxed text-[var(--muted)]">
        <div className="font-semibold text-[var(--text)]">Sector Oriente</div>
        Las Condes · Vitacura · Providencia
        <br />
        La Reina · Lo Barnechea
      </div>
    </aside>
  );
}

export function MobileNav() {
  const pathname = usePathname();

  return (
    <div className="flex gap-2 overflow-x-auto border-b border-[var(--border)] bg-[var(--surface)] p-2 lg:hidden">
      {flatNav.slice(0, 7).map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium",
            pathname === href ? "bg-blue-500/15 text-blue-300" : "text-[var(--muted)]"
          )}
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </Link>
      ))}
    </div>
  );
}
