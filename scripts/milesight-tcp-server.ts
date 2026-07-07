/**
 * Servidor TCP Milesight LPR (puerto 3344 por defecto).
 * La cámara se conecta a este servidor y envía lecturas ANPR.
 *
 * Uso: npm run milesight:tcp
 * Configura en cámara: Data Transmission > Post > TCP
 * IP del servidor VialGuard + puerto 3344
 */

import net from "net";

const TCP_PORT = Number(process.env.MILESIGHT_TCP_PORT ?? 3344);
const API_URL = process.env.VIALGUARD_API_URL ?? "http://localhost:3000/api/milesight/lpr";

const SIG_START = Buffer.from([0xcc, 0xff]);
const SIG_END = Buffer.from([0xff, 0xdd]);
const CMD_LOGIN_REQ = 0x0001;
const CMD_LOGIN_REPLY = 0x8001;

function buildPacket(command: number, data: Buffer): Buffer {
  const dataSize = Buffer.alloc(4);
  dataSize.writeUInt32LE(data.length + SIG_END.length, 0);
  return Buffer.concat([SIG_START, u16le(command), dataSize, data, SIG_END]);
}

function u16le(n: number): Buffer {
  const b = Buffer.alloc(2);
  b.writeUInt16LE(n, 0);
  return b;
}

function extractPlateFromBuffer(buf: Buffer): string | null {
  const text = buf.toString("utf8");
  const match = text.match(/[A-Z]{2,4}[-\s]?[A-Z0-9]{2,4}/i);
  return match ? match[0].replace(/[\s-]/g, "").toUpperCase() : null;
}

async function forwardToVialGuard(payload: Record<string, unknown>) {
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.text();
    console.log(`  → VialGuard ${res.status}: ${body.slice(0, 120)}`);
  } catch (err) {
    console.error("  → Error enviando a VialGuard:", err);
  }
}

const server = net.createServer((socket) => {
  const clientIp = socket.remoteAddress?.replace("::ffff:", "") ?? "unknown";
  console.log(`\n[${new Date().toLocaleTimeString("es-CL")}] Cámara conectada: ${clientIp}`);

  let buffer = Buffer.alloc(0);

  socket.on("data", async (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);

    while (buffer.length >= 10) {
      const start = buffer.indexOf(SIG_START);
      if (start === -1) {
        buffer = Buffer.alloc(0);
        break;
      }
      if (start > 0) buffer = buffer.subarray(start);

      const end = buffer.indexOf(SIG_END, 4);
      if (end === -1) break;

      const packet = buffer.subarray(0, end + SIG_END.length);
      buffer = buffer.subarray(end + SIG_END.length);

      const command = packet.readUInt16LE(2);
      const dataSize = packet.readUInt32LE(4);
      const data = packet.subarray(8, 8 + dataSize - SIG_END.length);

      if (command === CMD_LOGIN_REQ) {
        console.log(`  Login desde ${clientIp}`);
        const reply = buildPacket(CMD_LOGIN_REPLY, Buffer.from(JSON.stringify({ result: "200" })));
        socket.write(reply);
        continue;
      }

      const plate = extractPlateFromBuffer(data);
      if (plate) {
        console.log(`  Lectura ANPR: ${plate}`);
        await forwardToVialGuard({
          plate,
          device: `TCP-${clientIp}`,
          time: new Date().toISOString(),
          source: "milesight-tcp",
        });
      } else {
        console.log(`  Paquete cmd=0x${command.toString(16)} (${data.length} bytes)`);
      }
    }
  });

  socket.on("close", () => console.log(`  Desconectado: ${clientIp}`));
  socket.on("error", (err) => console.error(`  Error socket ${clientIp}:`, err.message));
});

server.listen(TCP_PORT, () => {
  console.log("VialGuard — Servidor TCP Milesight");
  console.log(`Escuchando en puerto ${TCP_PORT}`);
  console.log(`Reenvío HTTP → ${API_URL}`);
  console.log("Configura cada cámara: Data Transmission > TCP > IP de este servidor\n");
});
