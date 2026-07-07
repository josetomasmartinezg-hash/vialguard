import { processAnprEvent } from "../src/lib/anpr";
import { hashPassword } from "../src/lib/auth";
import { prisma } from "../src/lib/db";
import {
  DEMO_PLATES,
  DEMO_WATCHLIST,
  ORIENTE_CAMERAS,
} from "../src/lib/santiago-oriente";

const vehicleTypes = ["Sedán", "SUV", "Pick-up", "Motocicleta", "Camión ligero"];
const colors = ["Blanco", "Negro", "Gris", "Azul", "Rojo", "Plateado"];

function randomItem<T>(arr: readonly T[] | T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function main() {
  await prisma.session.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.alert.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.anprEvent.deleteMany();
  await prisma.watchlistEntry.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.camera.deleteMany();

  const org = await prisma.organization.create({
    data: {
      name: "VialGuard Seguridad Chile",
      slug: "vialguard-chile",
      plan: "enterprise",
    },
  });

  const passwordHash = await hashPassword("VialGuard2026!");
  const demoUsers = [
    { email: "admin@vialguard.cl", name: "Admin Sistema", role: "admin" },
    { email: "supervisor@vialguard.cl", name: "María González", role: "supervisor" },
    { email: "operador@vialguard.cl", name: "Carlos Pérez", role: "operador" },
  ];

  for (const u of demoUsers) {
    await prisma.user.create({
      data: { ...u, passwordHash, organizationId: org.id },
    });
  }

  for (const cam of ORIENTE_CAMERAS) {
    await prisma.camera.create({
      data: {
        ...cam,
        deviceName: cam.code,
        status: "offline",
        lastSeenAt: null,
      },
    });
  }

  for (const entry of DEMO_WATCHLIST) {
    await prisma.watchlistEntry.create({
      data: {
        plate: entry.plate,
        normalizedPlate: entry.plate.replace(/[^A-Z0-9]/gi, "").toUpperCase(),
        type: entry.type,
        reason: entry.reason,
        notes: entry.notes,
      },
    });
  }

  const now = Date.now();
  const payloads = [];

  for (let i = 0; i < 60; i++) {
    const cameraCode = randomItem(ORIENTE_CAMERAS).code;
    const plate = i % 9 === 0 ? "RBCD78" : randomItem(DEMO_PLATES);
    payloads.push({
      cameraCode,
      plate,
      timestamp: new Date(now - i * 15 * 60 * 1000).toISOString(),
      vehicleType: randomItem(vehicleTypes),
      vehicleColor: randomItem(colors),
      confidence: 0.9 + Math.random() * 0.09,
      direction: randomItem(["Norte", "Sur", "Este", "Oeste", "Oriente", "Poniente"]),
      speedKmh: Math.round(35 + Math.random() * 40),
      hasPlate: true,
      lane: Math.random() > 0.5 ? 1 : 2,
    });
  }

  payloads.push({
    cameraCode: "SP111-APOQUINDO-KENNEDY",
    timestamp: new Date(now - 20 * 60 * 1000).toISOString(),
    vehicleType: "Motocicleta",
    vehicleColor: "Negro",
    confidence: 0.72,
    hasPlate: false,
    direction: "Norte",
  });

  payloads.push({
    cameraCode: "SP111-MANQUEHUE-VITACURA",
    plate: "HJPK45",
    timestamp: new Date(now - 10 * 60 * 1000).toISOString(),
    vehicleType: "Pick-up",
    vehicleColor: "Blanco",
    confidence: 0.94,
    speedKmh: 82,
    hasPlate: true,
  });

  for (const payload of payloads.reverse()) {
    const camera = await prisma.camera.findUnique({
      where: { code: payload.cameraCode },
    });
    if (camera) {
      await processAnprEvent(payload, camera.id);
    }
  }

  console.log("✓ VialGuard Enterprise: org, usuarios, cámaras, eventos y alertas demo");
  console.log("  Acceso: operador@vialguard.cl / VialGuard2026!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
