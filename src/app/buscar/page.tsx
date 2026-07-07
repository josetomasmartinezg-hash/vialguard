import { Suspense } from "react";
import BuscarPage from "./BuscarClient";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-[var(--muted)]">Cargando buscador...</div>}>
      <BuscarPage />
    </Suspense>
  );
}
