# VialGuard — Santiago Sector Oriente

Plataforma de **seguridad vial** para monitorear la vía pública del **sector oriente de Santiago de Chile** con cámaras **Milesight 4G Solar-powered ANPR (SP111)**.

**Cobertura:** Las Condes · Vitacura · Providencia · La Reina · Lo Barnechea

Incluye panel en tiempo real, alertas automáticas, seguimiento vehicular, búsqueda por patente, listas de control y reportes exportables.

## Puntos ANPR demo

| Código | Ubicación | Comuna |
|--------|-----------|--------|
| `SP111-APOQUINDO-KENNEDY` | Av. Apoquindo / Kennedy | Las Condes |
| `SP111-ISIDORA-APOQUINDO` | Isidora Goyenechea / Apoquindo | Las Condes |
| `SP111-PROVIDENCIA-SUECIA` | Av. Providencia / Suecia | Providencia |
| `SP111-MANQUEHUE-VITACURA` | Av. Manquehue / Vitacura | Vitacura |
| `SP111-GRECIA-ECHENIQUE` | Av. Grecia / Echeñique | La Reina |
| `SP111-LA-DEHESA` | Av. La Dehesa / Radial | Lo Barnechea |

## Funcionalidades

| Módulo | Descripción |
|--------|-------------|
| **Panel general** | Estadísticas del día, mapa sector oriente, lecturas en vivo |
| **Alertas** | Robados/buscados, sin patente, pasos repetidos, exceso de velocidad |
| **Seguimiento** | Rastreo de patentes entre arterias del oriente |
| **Buscar placa** | Historial + alertas + listas (formato chileno) |
| **Reportes** | Resumen diario con exportación CSV |
| **Cámaras** | Inventario por comuna |
| **Listas** | Robados, buscados, restringidos |

## Requisitos

- Node.js 20+
- npm

## Instalación

```bash
npm install
npm run db:setup
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000)

## Integración con Milesight SP111

```http
POST /api/events
Content-Type: application/json

{
  "cameraCode": "SP111-APOQUINDO-KENNEDY",
  "plate": "RBCD78",
  "timestamp": "2026-07-06T22:00:00.000Z",
  "vehicleType": "SUV",
  "vehicleColor": "Gris",
  "confidence": 0.96,
  "direction": "Oriente",
  "speedKmh": 55,
  "hasPlate": true,
  "lane": 1
}
```

Patentes chilenas con o sin guión (`RBCD-78` → `RBCD78`).

## Simulador

```bash
npm run simulate
```

## Alertas automáticas

- **Lista negra / buscado / robado** → crítica o alta
- **Sin patente** → media
- **Paso repetido** → 4+ lecturas en 1 h en el mismo punto
- **Velocidad** → por encima de 60 km/h (arterias sector oriente)

## Configuración regional

Edita `src/lib/santiago-oriente.ts` para agregar puntos, cambiar comunas o ajustar el límite de velocidad.

## Repositorio y despliegue

- **GitHub:** https://github.com/josetomasmartinezg-hash/vialguard
- **Producción:** https://vialguard.vercel.app
- Cada `git push` a `main` despliega automáticamente en Vercel.
