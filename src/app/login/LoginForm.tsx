"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Shield } from "lucide-react";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("operador@vialguard.cl");
  const [password, setPassword] = useState("VialGuard2026!");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Error al iniciar sesión");
      setLoading(false);
      return;
    }

    const next = searchParams.get("next") ?? "/operaciones";
    router.push(next);
    router.refresh();
  }

  return (
    <div className="login-bg flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 shadow-xl shadow-blue-500/30">
            <Shield className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold">VialGuard Enterprise</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Plataforma de seguridad vehicular · Santiago Oriente
          </p>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 shadow-2xl">
          <h2 className="mb-4 text-lg font-semibold">Iniciar sesión</h2>

          {error ? (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </div>
          ) : null}

          <label className="mb-4 block">
            <span className="mb-1.5 block text-xs font-semibold uppercase text-[var(--muted)]">
              Correo corporativo
            </span>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </label>

          <label className="mb-6 block">
            <span className="mb-1.5 block text-xs font-semibold uppercase text-[var(--muted)]">
              Contraseña
            </span>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                className="input pr-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                onClick={() => setShowPass(!showPass)}
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>

          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {loading ? "Verificando..." : "Acceder a la plataforma"}
          </button>

          <div className="mt-6 rounded-lg bg-[var(--surface-2)] p-3 text-xs text-[var(--muted)]">
            <div className="mb-1 font-semibold text-[var(--text)]">Cuentas demo</div>
            <div>operador@vialguard.cl · supervisor@vialguard.cl · admin@vialguard.cl</div>
            <div className="mt-1 font-mono text-cyan-400/80">VialGuard2026!</div>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-[var(--muted)]">
          Acceso restringido · Bitácora de auditoría activa
        </p>
      </div>
    </div>
  );
}
