/**
 * Simula eventos ANPR — puntos Milesight en Santiago sector oriente.
 * Uso: npm run simulate
 */

import {
  CAMERA_CODES,
  DEMO_PLATES,
  DEMO_WATCHLIST,
  REGION,
} from "../src/lib/santiago-oriente";

const API_URL = process.env.API_URL ?? "http://localhost:3000/api/events";

const plates = [
  ...DEMO_PLATES,
  DEMO_WATCHLIST[0].plate,
  DEMO_WATCHLIST[1].plate,
];
const types = ["Sedán", "SUV", "Pick-up", "Motocicleta"];
const colors = ["Blanco", "Negro", "Gris", "Azul", "Rojo"];

function pick<T>(arr: readonly T[] | T[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function sendEvent() {
  const hasPlate = Math.random() > 0.08;
  const payload = {
    cameraCode: pick(CAMERA_CODES),
    plate: hasPlate ? pick(plates) : undefined,
    timestamp: new Date().toISOString(),
    vehicleType: pick(types),
    vehicleColor: pick(colors),
    confidence: 0.9 + Math.random() * 0.09,
    direction: pick(["Norte", "Sur", "Este", "Oeste", "Oriente", "Poniente"]),
    speedKmh: Math.round(30 + Math.random() * 50),
    hasPlate,
    lane: pick([1, 2]),
  };

  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("Error:", err);
    return;
  }

  const data = await res.json();
  const alertCount = data.alerts?.length ?? 0;
  console.log(
    `[${new Date().toLocaleTimeString("es-CL")}] ${payload.cameraCode} → ${payload.plate ?? "SIN PLACA"}${alertCount ? ` ⚠ ${alertCount} alerta(s)` : ""}`
  );
}

console.log(`Simulador VialGuard · ${REGION.city} ${REGION.sector}`);
console.log(`Endpoint → ${API_URL}`);
console.log("Enviando eventos cada 5 segundos. Ctrl+C para detener.\n");

sendEvent();
setInterval(sendEvent, 5000);
