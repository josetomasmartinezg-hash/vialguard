"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { CheckCircle2, Copy, Radio, Wifi, WifiOff } from "lucide-react";

type CameraConn = {
  id: string;
  name: string;
  code: string;
  zone: string;
  ipAddress?: string | null;
  deviceName?: string | null;
  lastSeenAt?: string | null;
  online: boolean;
  events: number;
};

type ConnInfo = {
  webhookUrl: string;
  healthUrl: string;
  tcpPort: number;
  authRequired: boolean;
  cameras: CameraConn[];
  online: number;
  total: number;
};

export default function ConexionPage() {
  const [info, setInfo] = useState<ConnInfo | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, { ipAddress: string; deviceName: string }>>({});

  async function load() {
    const res = await fetch("/api/conexion");
    const data = await res.json();
    setInfo(data);
    const initial: Record<string, { ipAddress: string; deviceName: string }> = {};
    for (const cam of data.cameras ?? []) {
      initial[cam.id] = {
        ipAddress: cam.ipAddress ?? "",
        deviceName: cam.deviceName ?? cam.code,
      };
    }
    setEdits(initial);
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 20000);
    return () => clearInterval(interval);
  }, []);

  async function saveCamera(id: string) {
    const edit = edits[id];
    if (!edit) return;
    await fetch("/api/conexion/cameras", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        ipAddress: edit.ipAddress,
        deviceName: edit.deviceName,
      }),
    });
    load();
  }

  function copyText(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  if (!info) {
    return <div className="empty-state">Cargando configuración de conexión...</div>;
  }

  return (
    <div>
      <PageHeader
        title="Conexión con cámaras"
        description="Configura las Milesight SP111 ya instaladas en sector oriente para enviar lecturas ANPR reales a VialGuard."
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <div className="card p-4 lg:col-span-2">
          <div className="mb-2 flex items-center gap-2 font-semibold">
            <Radio className="h-4 w-4 text-cyan-400" />
            URL para configurar en cada cámara
          </div>
          <p className="mb-3 text-sm text-[var(--muted)]">
            En la cámara: <strong>Settings → Data Transmission → Post → HTTP</strong>.
            Método <strong>POST</strong>, pega esta URL.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="flex-1 rounded-lg bg-[var(--surface-2)] px-3 py-2 text-xs break-all">
              {info.webhookUrl}
            </code>
            <button
              className="btn btn-ghost text-xs"
              onClick={() => copyText(info.webhookUrl, "webhook")}
            >
              <Copy className="h-3.5 w-3.5" />
              {copied === "webhook" ? "Copiado" : "Copiar"}
            </button>
          </div>
        </div>

        <div className="card p-4">
          <div className="text-xs uppercase text-[var(--muted)]">Estado en vivo</div>
          <div className="mt-2 text-3xl font-bold text-green-400">
            {info.online}/{info.total}
          </div>
          <div className="text-sm text-[var(--muted)]">cámaras con señal (&lt; 15 min)</div>
          <div className="mt-3 text-xs text-[var(--muted)]">
            TCP alternativo: puerto <strong>{info.tcpPort}</strong>
            {info.authRequired ? " · Auth HTTP activa" : ""}
          </div>
        </div>
      </div>

      <section className="card mb-6 p-4">
        <h2 className="mb-3 font-semibold">Guía oficial Milesight (HTTP POST — recomendado para 4G)</h2>
        <p className="mb-3 text-sm text-[var(--muted)]">
          Según la documentación de Milesight, las SP111 deben enviar lecturas LPR por{" "}
          <strong>HTTP POST en JSON</strong> a tu servidor. Referencia:{" "}
          <a
            href="https://support.milesight.com/support/solutions/articles/69000643552-how-to-set-anpr-solution"
            target="_blank"
            rel="noreferrer"
            className="text-cyan-400 hover:underline"
          >
            Configuración ANPR Milesight
          </a>
        </p>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-[var(--muted)]">
          <li>
            Accede a la cámara: Wi‑Fi directo de la SP111, IP local o portal 4G del operador
            (Entel/Movistar/WOM con APN de datos activo).
          </li>
          <li>
            Menú: <strong>Advanced Settings → LPR → Settings</strong> (o ANPR en firmware antiguo).
          </li>
          <li>Activa <strong>Enable License Plate Recognition</strong> y dibuja la zona ROI en la vía.</li>
          <li>
            En <strong>LPR Message Post Settings</strong>:
            <ul className="mt-1 list-disc pl-5">
              <li>Post Type: <strong>HTTP</strong></li>
              <li>HTTP Method: <strong>POST</strong></li>
              <li>HTTP Notification URL: la URL de arriba</li>
              <li>Snapshot Type: <strong>All</strong> o <strong>License Plate</strong></li>
              {info.authRequired ? (
                <li>
                  User / Password: credenciales configuradas en el servidor VialGuard
                </li>
              ) : null}
            </ul>
          </li>
          <li>
            En el campo <strong>device</strong> de la cámara (nombre del equipo), usa el mismo
            código que en la tabla de abajo — así VialGuard sabe qué punto de Santiago es.
          </li>
          <li>
            Prueba de salud (desde cualquier navegador):{" "}
            <button
              type="button"
              className="text-cyan-400 hover:underline"
              onClick={() => copyText(info.healthUrl, "health")}
            >
              {info.healthUrl}
            </button>
          </li>
        </ol>
      </section>

      <section className="card mb-6 grid gap-4 p-4 md:grid-cols-2">
        <div>
          <h3 className="mb-2 font-semibold text-amber-300">Método alternativo: TCP</h3>
          <p className="text-sm text-[var(--muted)]">
            Si el firmware no permite HTTP estable por 4G, usa TCP. En la cámara: Post Type{" "}
            <strong>TCP</strong>, IP pública de tu servidor, puerto <strong>{info.tcpPort}</strong>.
            En VialGuard ejecuta: <code className="text-xs">npm run milesight:tcp</code>
          </p>
        </div>
        <div>
          <h3 className="mb-2 font-semibold text-cyan-300">Requisitos en Santiago (4G solar)</h3>
          <ul className="space-y-1 text-sm text-[var(--muted)]">
            <li>• SIM con datos y señal estable en el punto (Apoquindo, Manquehue, etc.)</li>
            <li>• URL <strong>HTTPS pública</strong> — las cámaras no alcanzan localhost</li>
            <li>• Panel solar con batería cargada (revisar en web de la cámara)</li>
            <li>• Cámara con firmware LPR/ANPR actualizado (Milesight)</li>
          </ul>
        </div>
      </section>

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-primary text-sm"
          onClick={async () => {
            const cam = info.cameras[0];
            if (!cam) return;
            const res = await fetch("/api/milesight/lpr", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                device: edits[cam.id]?.deviceName || cam.code,
                plate: "TEST01",
                time: new Date().toISOString().replace("T", " ").slice(0, 19),
                vehicle_type: "1",
                confidence: "95",
                speed: "45",
                direction: "approach",
              }),
            });
            const data = await res.json();
            alert(res.ok ? `✓ Prueba OK — evento en ${data.camera}` : `Error: ${data.error}`);
            load();
          }}
        >
          Enviar lectura de prueba
        </button>
      </div>

      <section className="card mb-6 p-4">
        <h2 className="mb-3 font-semibold">Pasos en la cámara Milesight (4G / solar)</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-[var(--muted)]">
          <li>Conéctate al Wi‑Fi de la cámara o entra por su IP / portal 4G.</li>
          <li>Ve a <strong>Data Transmission → Post</strong> (o LPR Message Post en firmware antiguo).</li>
          <li>Activa <strong>LPR Message Post</strong>, tipo <strong>HTTP</strong>, método <strong>POST</strong>.</li>
          <li>Pega la URL de arriba en <strong>HTTP Notification URL</strong>.</li>
          <li>En Snapshot Type elige <strong>License Plate</strong> o <strong>All</strong> si quieres foto.</li>
          <li>Guarda y pasa un vehículo de prueba — debe aparecer en el panel en segundos.</li>
        </ol>
      </section>

      <section className="card table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Punto</th>
              <th>IP cámara (4G/local)</th>
              <th>Nombre device Milesight</th>
              <th>Estado</th>
              <th>Última lectura</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {info.cameras.map((camera) => (
              <tr key={camera.id}>
                <td>
                  <div className="font-medium">{camera.name}</div>
                  <div className="text-xs text-[var(--muted)]">{camera.code}</div>
                </td>
                <td>
                  <input
                    className="input text-xs"
                    placeholder="Ej: 10.0.0.45 o IP 4G"
                    value={edits[camera.id]?.ipAddress ?? ""}
                    onChange={(e) =>
                      setEdits((prev) => ({
                        ...prev,
                        [camera.id]: { ...prev[camera.id], ipAddress: e.target.value },
                      }))
                    }
                  />
                </td>
                <td>
                  <input
                    className="input text-xs"
                    placeholder="Nombre en cámara"
                    value={edits[camera.id]?.deviceName ?? ""}
                    onChange={(e) =>
                      setEdits((prev) => ({
                        ...prev,
                        [camera.id]: { ...prev[camera.id], deviceName: e.target.value },
                      }))
                    }
                  />
                </td>
                <td>
                  {camera.online ? (
                    <span className="badge badge-resuelta flex w-fit items-center gap-1">
                      <Wifi className="h-3 w-3" /> En línea
                    </span>
                  ) : (
                    <span className="badge badge-alta flex w-fit items-center gap-1">
                      <WifiOff className="h-3 w-3" /> Sin señal
                    </span>
                  )}
                </td>
                <td className="text-xs text-[var(--muted)]">
                  {camera.lastSeenAt
                    ? new Date(camera.lastSeenAt).toLocaleString("es-CL")
                    : "Nunca"}
                  <div>{camera.events} lecturas</div>
                </td>
                <td>
                  <button
                    className="btn btn-ghost text-xs"
                    onClick={() => saveCamera(camera.id)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Guardar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-6 card p-4 text-sm text-[var(--muted)]">
        <strong className="text-[var(--text)]">Importante para producción:</strong> las cámaras 4G
        necesitan una URL pública (ej. servidor en la nube con dominio). En local solo funcionará si la
        cámara está en la misma red o usas un túnel (ngrok, Cloudflare Tunnel). Configura{" "}
        <code>VIALGUARD_PUBLIC_URL</code> en el archivo <code>.env</code>.
      </section>
    </div>
  );
}
