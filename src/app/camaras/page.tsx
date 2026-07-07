import { PageHeader } from "@/components/PageHeader";
import { formatDateTime } from "@/components/Badges";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CamarasPage() {
  const cameras = await prisma.camera.findMany({
    include: { _count: { select: { events: true, alerts: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <PageHeader
        title="Cámaras en sector oriente"
        description="Puntos Milesight SP111 4G Solar ANPR desplegados en arterias de Las Condes, Vitacura, Providencia, La Reina y Lo Barnechea."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {cameras.map((camera) => (
          <article key={camera.id} className="card p-4">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">{camera.name}</h2>
                <p className="text-sm text-[var(--muted)]">{camera.location}</p>
              </div>
              <span
                className={`badge ${camera.status === "online" ? "badge-resuelta" : "badge-alta"}`}
              >
                {camera.status === "online" ? "En línea" : "Sin señal"}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-[var(--muted)]">Código</dt>
                <dd className="font-mono">{camera.code}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Zona</dt>
                <dd>{camera.zone}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Modelo</dt>
                <dd>{camera.model}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Dirección</dt>
                <dd>{camera.direction ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Lecturas</dt>
                <dd>{camera._count.events}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Alertas</dt>
                <dd>{camera._count.alerts}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[var(--muted)]">Última señal</dt>
                <dd>
                  {camera.lastSeenAt ? formatDateTime(camera.lastSeenAt) : "Sin datos"}
                </dd>
              </div>
              {camera.address ? (
                <div className="col-span-2">
                  <dt className="text-[var(--muted)]">Referencia</dt>
                  <dd>{camera.address}</dd>
                </div>
              ) : null}
            </dl>
          </article>
        ))}
      </div>
    </div>
  );
}
