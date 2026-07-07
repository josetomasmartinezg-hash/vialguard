import type { Metadata } from "next";
import { PlatformShell } from "@/components/PlatformShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "VialGuard Enterprise — Seguridad vehicular",
  description:
    "Plataforma de monitoreo ANPR y respuesta operativa para empresas de seguridad en Santiago, Chile",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <PlatformShell>{children}</PlatformShell>
      </body>
    </html>
  );
}
