/**
 * Cobertura VialGuard — Santiago de Chile, sector oriente.
 * Comunas: Las Condes, Vitacura, Providencia, La Reina, Lo Barnechea.
 */

export const REGION = {
  city: "Santiago",
  sector: "Sector Oriente",
  country: "Chile",
} as const;

/** Límite referencial en arterias del sector oriente (km/h) */
export const SPEED_LIMIT_KMH = 60;

export const ORIENTE_CAMERAS = [
  {
    code: "SP111-APOQUINDO-KENNEDY",
    name: "Apoquindo / Kennedy",
    location: "Av. Apoquindo con Av. Kennedy",
    address: "Las Condes — corredor comercial oriente",
    latitude: -33.4018,
    longitude: -70.5775,
    zone: "Las Condes",
    direction: "Norte",
  },
  {
    code: "SP111-ISIDORA-APOQUINDO",
    name: "Isidora Goyenechea / Apoquindo",
    location: "Isidora Goyenechea con Av. Apoquindo",
    address: "Las Condes — sector El Golf",
    latitude: -33.4075,
    longitude: -70.5742,
    zone: "Las Condes",
    direction: "Este",
  },
  {
    code: "SP111-PROVIDENCIA-SUECIA",
    name: "Providencia / Suecia",
    location: "Av. Providencia con Av. Suecia",
    address: "Providencia — eje oriente-centro",
    latitude: -33.4235,
    longitude: -70.6105,
    zone: "Providencia",
    direction: "Oriente",
  },
  {
    code: "SP111-MANQUEHUE-VITACURA",
    name: "Manquehue / Vitacura",
    location: "Av. Manquehue con Av. Vitacura",
    address: "Vitacura — acceso sector empresarial",
    latitude: -33.3925,
    longitude: -70.5718,
    zone: "Vitacura",
    direction: "Norte",
  },
  {
    code: "SP111-GRECIA-ECHENIQUE",
    name: "Grecia / Echeñique",
    location: "Av. Grecia con Av. Echeñique",
    address: "La Reina — vía estructurante sur-oriente",
    latitude: -33.4482,
    longitude: -70.5385,
    zone: "La Reina",
    direction: "Sur",
  },
  {
    code: "SP111-LA-DEHESA",
    name: "La Dehesa / Radial",
    location: "Av. La Dehesa con Av. Radial",
    address: "Lo Barnechea — acceso sector alto",
    latitude: -33.3568,
    longitude: -70.5175,
    zone: "Lo Barnechea",
    direction: "Oriente",
  },
] as const;

export const DEMO_WATCHLIST = [
  {
    plate: "RBCD78",
    type: "robado",
    reason: "Denuncia Carabineros — vehículo robado (RUC 2400123456-8)",
    notes: "Toyota RAV4 gris, Región Metropolitana",
  },
  {
    plate: "HJPK45",
    type: "buscado",
    reason: "Investigación Fiscalía Oriente — evasión y encubrimiento",
    notes: "Chevrolet Silverado blanca",
  },
  {
    plate: "KTXY23",
    type: "restringido",
    reason: "Ingreso prohibido — condominio sector La Dehesa",
    notes: "Camión de carga, horario diurno",
  },
];

/** Placas demo formato chileno (4 letras + 2 números) */
export const DEMO_PLATES = [
  "FGHT92",
  "LPRW34",
  "MNBS56",
  "PQRT18",
  "VWXY67",
  "ZKLM41",
  "DRSN73",
  "GHJK29",
];

export const CAMERA_CODES = ORIENTE_CAMERAS.map((c) => c.code);

export const ZONE_LABELS = [
  "Las Condes",
  "Vitacura",
  "Providencia",
  "La Reina",
  "Lo Barnechea",
] as const;
