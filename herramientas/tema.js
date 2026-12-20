/* =========================================================
   TEMA DE LA WEB: colores (y su cálculo) para las variables CSS
   - TONOS_KRAKEN: la paleta original de la web, tono a tono.
   - cssVariables(): el bloque :root{…} que build.js mete en cada página.
   Lo usan build.js, tailwind.config.js y (copiado por
   herramientas/exportar-diseno.js) el panel de kraken-cms.
   Sin dependencias y sin require: el exportador lo convierte a módulo ES.
   ========================================================= */
"use strict";

// Paleta original (los mismos valores que tenían tailwind.config.js y src/estilos.css)
const TONOS_KRAKEN = {
  "kraken-teal": "#00A3A3",
  // ----- Modo claro (superficies de la web) -----
  "light-primary": "#007F80",
  "light-on-primary": "#FFFFFF",
  "light-primary-container": "#00999A",
  "light-on-primary-container": "#F2FFFE",
  "light-secondary": "#2F5F8F",
  "light-on-secondary": "#FFFFFF",
  "light-secondary-container": "#D6E6F7",
  "light-on-secondary-container": "#1E456D",
  "light-tertiary": "#B4572F",
  "light-on-tertiary": "#FFFFFF",
  "light-error": "#C92A2A",
  "light-on-error": "#FFFFFF",
  "light-error-container": "#FFE3E3",
  "light-on-error-container": "#8A1C1C",
  "light-background": "#F5F7F9",
  "light-on-background": "#0D1B26",
  "light-surface": "#F5F7F9",
  "light-surface-container-lowest": "#FFFFFF",
  "light-surface-container-low": "#EEF2F5",
  "light-surface-container": "#E8EDF0",
  "light-surface-container-high": "#E1E7EC",
  "light-surface-container-highest": "#D8E0E6",
  "light-on-surface": "#0D1B26",
  "light-surface-variant": "#E2F6F6",
  "light-on-surface-variant": "#4F5F6B",
  "light-outline": "#8796A1",
  "light-outline-variant": "#E1E7EC",
  "light-inverse-surface": "#0D1B26",
  "light-inverse-on-surface": "#EAF2F5",
  "light-inverse-primary": "#2EE6D6",
  "light-warning": "#904D00",
  "light-on-warning": "#FFFFFF",
  "light-warning-container": "#FFE8D2",
  "light-on-warning-container": "#5A2E00",
  "light-success": "#2B8A3E",
  "light-on-success": "#FFFFFF",
  "light-success-container": "#D3F9D8",
  "light-on-success-container": "#1B5E2A",
  // ----- Superficies oscuras (terminal, bandas) -----
  "dark-primary": "#2EE6D6",
  "dark-on-primary": "#06131C",
  "dark-primary-container": "#00A3A3",
  "dark-on-surface": "#EAF2F5",
  "dark-on-surface-variant": "#97A9B5",
  "dark-surface": "#071017",
  "dark-surface-container": "#122330",
  "dark-surface-container-high": "#1C2E3A",
  "dark-outline": "#4A5A63",
  "dark-outline-variant": "#1C2E3A",
  // ----- Variables del aviso de cookies y de las páginas legales (src/estilos.css) -----
  bg: "#F5F7F9",
  surface: "#FFFFFF",
  text: "#0D1B26",
  muted: "#4F5F6B",
  border: "#E1E7EC",
  accent: "#00A3A3",
  "accent-strong": "#007F80",
  "accent-soft": "#E2F6F6",
  glow: "#2EE6D6",
};

// Tonos que no son colores de Tailwind (solo variables de src/estilos.css)
const TONOS_SOLO_CSS = ["bg", "surface", "text", "muted", "border", "accent", "accent-strong", "accent-soft", "glow"];
const TONOS_TAILWIND = Object.keys(TONOS_KRAKEN).filter((n) => !TONOS_SOLO_CSS.includes(n));

// «#007F80» → «0 127 128» (formato que admite rgb(var(--x) / alfa))
const canales = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");

/**
 * Bloque :root con una variable por tono (--c-<tono>: R G B) y, opcionalmente,
 * otras variables ya formateadas (p. ej. { "f-titulos": '"Anton",sans-serif' }).
 */
function cssVariables(tonos, otras = {}) {
  const lineas = Object.entries(tonos).map(([n, hex]) => `--c-${n}:${canales(hex)};`);
  for (const [n, v] of Object.entries(otras)) lineas.push(`--${n}:${v};`);
  return `:root{${lineas.join("")}}`;
}

// ----- Colores de marca y temas -----

// Los 5 colores que se eligen en el panel
const BASES = ["principal", "acento", "fondoOscuro", "fondoClaro", "texto"];

// Cada tono sigue a uno de los 5 colores base; los que no están aquí son fijos
// (secundario, terciario, error, aviso, éxito y los textos blancos sobre ellos)
const REPARTO = {
  principal: ["kraken-teal", "light-primary", "light-primary-container", "light-on-primary-container",
    "light-surface-variant", "dark-primary-container", "accent", "accent-strong", "accent-soft"],
  acento: ["dark-primary", "light-inverse-primary", "glow"],
  fondoOscuro: ["light-inverse-surface", "dark-on-primary", "dark-surface", "dark-surface-container",
    "dark-surface-container-high", "dark-outline", "dark-outline-variant", "dark-on-surface-variant"],
  fondoClaro: ["light-background", "light-surface", "light-surface-container-lowest", "light-surface-container-low",
    "light-surface-container", "light-surface-container-high", "light-surface-container-highest",
    "light-outline-variant", "light-inverse-on-surface", "dark-on-surface", "bg", "surface", "border"],
  texto: ["light-on-surface", "light-on-background", "light-on-surface-variant", "light-outline", "text", "muted"],
};

// Temas: sus 5 colores base. «retoques» fija a mano algún tono si el cálculo no basta.
const TEMAS = [
  { id: "kraken", nombre: "Kraken (original)", base: { principal: "#007F80", acento: "#2EE6D6", fondoOscuro: "#0D1B26", fondoClaro: "#F5F7F9", texto: "#0D1B26" } },
  { id: "azul", nombre: "Azul corporativo", base: { principal: "#1D5FA8", acento: "#5CC8FF", fondoOscuro: "#0B1A2E", fondoClaro: "#F4F7FB", texto: "#0B1A2E" } },
  { id: "bosque", nombre: "Bosque", base: { principal: "#2F7D4F", acento: "#7FE0A3", fondoOscuro: "#0F1F17", fondoClaro: "#F5F8F5", texto: "#0F1F17" } },
  { id: "terracota", nombre: "Terracota", base: { principal: "#B4572F", acento: "#FFB38A", fondoOscuro: "#2A1710", fondoClaro: "#FAF6F2", texto: "#2A1710" },
    retoques: { "light-surface-variant": "#FBE6DA", "accent-soft": "#FBE6DA" } }, // el cálculo lo dejaba casi blanco
  { id: "grafito", nombre: "Grafito", base: { principal: "#5B4FCF", acento: "#B3A8FF", fondoOscuro: "#16161D", fondoClaro: "#F6F6F8", texto: "#16161D" } },
];

// Parejas texto/fondo que usa la plantilla. 4,5:1 = texto normal (bloquea la publicación); 3:1 = títulos y bordes (aviso)
const PAREJAS = [
  ["light-on-surface", "light-surface", 4.5],
  ["light-on-surface-variant", "light-surface-container-lowest", 4.5],
  ["light-on-primary", "light-primary", 4.5],
  ["light-inverse-on-surface", "light-inverse-surface", 4.5],
  ["dark-on-surface-variant", "light-inverse-surface", 4.5],
  ["dark-on-primary", "dark-primary", 4.5],
  ["light-primary", "light-surface", 3],
  ["dark-primary", "light-inverse-surface", 3],
  // Fondos suaves: etiquetas de la portada y del aviso de cookies
  ["light-on-surface", "light-surface-variant", 4.5],
  ["light-primary", "light-surface-variant", 3],
  ["accent-strong", "accent-soft", 3], // la paleta original ya está en 4,3:1 (texto en negrita pequeño)
];

// Tonos que conservan su luminosidad aunque su base se aclare u oscurezca: fondos suaves (deben seguir siendo
// claros) y el texto secundario de las bandas oscuras (debe seguir leyéndose). Cambian solo de color.
const LUMINOSIDAD_FIJA = new Set(["light-surface-variant", "accent-soft", "dark-on-surface-variant"]);
// Con una base casi negra, los tonos más claros que ella (tarjetas sobre bandas oscuras…) se calculan como si
// la base no bajara de esta luminosidad: así siguen distinguiéndose del fondo
const LUMINOSIDAD_MINIMA_BASE = 0.2;
// Croma OKLCH: por debajo de GRIS el color es gris puro (su matiz es ruido numérico); los fondos claros
// de los temas tienen un leve tinte intencionado (0,003-0,007); desde CON_COLOR, un color claro
const GRIS = 0.001;
const CON_COLOR = 0.02;

/** «#00a3a3» → «#00A3A3». Cualquier otra cosa (nombres, #FFF, código…) lanza un error. */
function validarColor(valor) {
  if (typeof valor !== "string" || !/^#[0-9A-Fa-f]{6}$/.test(valor)) throw new Error(`Color no válido: ${String(valor)}`);
  return valor.toUpperCase();
}

// ----- Conversión sRGB ↔ OKLCH (fórmulas de Björn Ottosson) -----
const aLineal = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const aSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const hexARgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function hexAOklch(hex) {
  const [r, g, b] = hexARgb(hex).map(aLineal);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, B), H: (Math.atan2(B, A) * 180) / Math.PI };
}

/** OKLCH → sRGB lineal sin recortar (puede salirse de 0…1 si el color no cabe en sRGB) */
function oklchALineal({ L, C, H }) {
  const A = C * Math.cos((H * Math.PI) / 180), B = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const cabe = (rgb) => rgb.every((c) => c >= -1e-4 && c <= 1 + 1e-4);

/** OKLCH → «#RRGGBB». Si no cabe en sRGB, se baja el croma (bisección) hasta que quepa. */
function oklchAHex(color) {
  let { L, C, H } = color;
  L = Math.min(1, Math.max(0, L));
  C = Math.max(0, C);
  if (!cabe(oklchALineal({ L, C, H }))) {
    let bajo = 0, alto = C;
    for (let i = 0; i < 30; i++) { const medio = (bajo + alto) / 2; if (cabe(oklchALineal({ L, C: medio, H }))) bajo = medio; else alto = medio; }
    C = bajo;
  }
  return "#" + oklchALineal({ L, C, H })
    .map((c) => Math.round(Math.min(1, Math.max(0, aSrgb(Math.min(1, Math.max(0, c))))) * 255).toString(16).padStart(2, "0"))
    .join("").toUpperCase();
}

/** Contraste WCAG 2.x entre dos colores (1 a 21) */
function contraste(hexA, hexB) {
  const luminancia = (hex) => { const [r, g, b] = hexARgb(hex).map(aLineal); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const [a, b] = [luminancia(hexA), luminancia(hexB)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

/**
 * Mueve un tono igual que se ha movido su color base: misma diferencia de luminosidad, croma en la misma
 * proporción y mismo giro de matiz. Los grises no aportan matiz (el suyo es ruido numérico).
 */
function desplazar(nombre, tono, baseVieja, baseNueva) {
  if (tono === baseVieja) return baseNueva; // el tono que ES la base pasa a ser la base nueva, sin redondeos
  const t = hexAOklch(tono), v = hexAOklch(baseVieja), n = hexAOklch(baseNueva);

  let C, H;
  if (n.C < GRIS) {
    C = 0; // base nueva gris, blanca o negra: tonos neutros (sin inventar matiz)
    H = t.H;
  } else if (v.C >= CON_COLOR) {
    C = t.C * (n.C / v.C); // base con color clara: el croma en la misma proporción
    H = t.H + (n.H - v.H);
  } else {
    C = t.C + (n.C - v.C); // base casi gris (fondos con un leve tinte): se suma la diferencia
    H = v.C < GRIS ? n.H : t.H + (n.H - v.H);
  }

  let L = t.L;
  if (!LUMINOSIDAD_FIJA.has(nombre)) {
    const nL = t.L > v.L ? Math.max(n.L, Math.min(v.L, LUMINOSIDAD_MINIMA_BASE)) : n.L;
    L = t.L + (nL - v.L);
  }
  return oklchAHex({ L, C, H });
}

/**
 * Diseño del panel → tonos de la web y problemas de contraste.
 *   diseno: { tema?, principal?, acento?, fondoOscuro?, fondoClaro?, texto? } (lo que falte, del tema; sin tema, Kraken)
 *   → { tonos: {tono: "#RRGGBB"}, errores: [{pareja, ratio, minimo}] (texto normal < 4,5:1), avisos: [...] (< 3:1) }
 */
function calcularTema(diseno = {}) {
  const tema = TEMAS.find((t) => t.id === (diseno.tema || "kraken"));
  if (!tema) throw new Error(`Tema desconocido: ${String(diseno.tema)}`);
  const kraken = TEMAS[0].base;
  const tonos = { ...TONOS_KRAKEN };
  const bases = {};
  for (const base of BASES) {
    const nueva = (bases[base] = diseno[base] ? validarColor(diseno[base]) : tema.base[base]);
    if (nueva === kraken[base]) continue; // sin cambios: los tonos originales tal cual
    for (const n of REPARTO[base]) tonos[n] = desplazar(n, TONOS_KRAKEN[n], kraken[base], nueva);
  }
  // Retoques del tema: solo mientras la base de ese tono sea la del tema (si se cambia, manda el cálculo)
  for (const [n, hex] of Object.entries(tema.retoques || {})) {
    const base = BASES.find((b) => REPARTO[b].includes(n));
    if (!base || bases[base] === tema.base[base]) tonos[n] = hex;
  }

  const errores = [], avisos = [];
  for (const [texto, fondo, minimo] of PAREJAS) {
    const ratio = Math.round(contraste(tonos[texto], tonos[fondo]) * 100) / 100;
    if (ratio < minimo) (minimo >= 4.5 ? errores : avisos).push({ pareja: `${texto}/${fondo}`, ratio, minimo });
  }
  return { tonos, errores, avisos };
}

module.exports = { TONOS_KRAKEN, TONOS_TAILWIND, TONOS_SOLO_CSS, BASES, REPARTO, TEMAS, PAREJAS, cssVariables, validarColor, contraste, calcularTema };
