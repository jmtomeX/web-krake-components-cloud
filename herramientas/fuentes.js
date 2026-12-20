/* =========================================================
   CATÁLOGO DE TIPOGRAFÍAS DEL PANEL DE DISEÑO
   Todas de licencia libre (SIL OFL) y servidas desde /fuentes:
   nada se carga de Google ni de terceros (RGPD/CNIL).
   - Anton e Inter: los archivos originales de la web.
   - El resto: los descarga UNA VEZ herramientas/descargar-fuentes.js
     (latin + latin-ext) y deja la lista en fuentes-archivos.json.
   fontFaces() genera las reglas @font-face de las dos fuentes elegidas.
   Para añadir una fuente: añádela aquí con «google», ejecuta
   «node herramientas/descargar-fuentes.js», «node herramientas/probar-tema.js»
   y «node herramientas/exportar-diseno.js ../kraken-cms».
   ========================================================= */
"use strict";

const fs = require("fs");
const path = require("path");

// Archivos descargados: { "<id>": [{ peso, archivo, formato, unicodeRange }] }
const RUTA_DESCARGADOS = path.join(__dirname, "fuentes-archivos.json");
const DESCARGADOS = fs.existsSync(RUTA_DESCARGADOS) ? JSON.parse(fs.readFileSync(RUTA_DESCARGADOS, "utf8")) : {};

const SANS = 'system-ui,-apple-system,"Segoe UI",sans-serif';
const ESTRECHA = '"Arial Narrow",Impact,sans-serif';

// google: nombre en Google Fonts (solo para descargar); pesos: los que se descargan;
// pesoTitulos: el peso con el que se ven los títulos; licencia: archivo en fuentes/
const TITULOS = [
  { id: "anton", nombre: "Anton", familia: "Anton", pila: `"Anton",${ESTRECHA}`, pesoTitulos: 400, licencia: "OFL-Anton.txt",
    archivos: [{ peso: 400, archivo: "anton-400.woff2", formato: "woff2", locales: ["Anton", "Anton Regular", "Anton-Regular"] }] },
  { id: "bebas-neue", nombre: "Bebas Neue", familia: "Bebas Neue", pila: `"Bebas Neue",${ESTRECHA}`, google: "Bebas Neue", pesos: [400], pesoTitulos: 400, licencia: "OFL-BebasNeue.txt", carpeta: "bebasneue" },
  { id: "oswald", nombre: "Oswald", familia: "Oswald", pila: `"Oswald",${ESTRECHA}`, google: "Oswald", pesos: [600], pesoTitulos: 600, licencia: "OFL-Oswald.txt", carpeta: "oswald" },
  { id: "archivo-black", nombre: "Archivo Black", familia: "Archivo Black", pila: `"Archivo Black",${SANS}`, google: "Archivo Black", pesos: [400], pesoTitulos: 400, licencia: "OFL-ArchivoBlack.txt", carpeta: "archivoblack" },
  { id: "montserrat", nombre: "Montserrat", familia: "Montserrat", pila: `"Montserrat",${SANS}`, google: "Montserrat", pesos: [800], pesoTitulos: 800, licencia: "OFL-Montserrat.txt", carpeta: "montserrat" },
  { id: "playfair-display", nombre: "Playfair Display", familia: "Playfair Display", pila: '"Playfair Display",Georgia,serif', google: "Playfair Display", pesos: [700], pesoTitulos: 700, licencia: "OFL-PlayfairDisplay.txt", carpeta: "playfairdisplay" },
  { id: "poppins", nombre: "Poppins", familia: "Poppins", pila: `"Poppins",${SANS}`, google: "Poppins", pesos: [700], pesoTitulos: 700, licencia: "OFL-Poppins.txt", carpeta: "poppins" },
];

const TEXTO = [
  { id: "inter", nombre: "Inter", familia: "Inter", pila: `"Inter",${SANS}`, licencia: "OFL-Inter.txt",
    archivos: [400, 500, 600, 700].map((peso) => ({ peso, archivo: `inter-${peso}.woff`, formato: "woff" })) },
  { id: "roboto", nombre: "Roboto", familia: "Roboto", pila: `"Roboto",${SANS}`, google: "Roboto", pesos: [400, 500, 600, 700], licencia: "OFL-Roboto.txt", carpeta: "roboto" },
  { id: "open-sans", nombre: "Open Sans", familia: "Open Sans", pila: `"Open Sans",${SANS}`, google: "Open Sans", pesos: [400, 500, 600, 700], licencia: "OFL-OpenSans.txt", carpeta: "opensans" },
  { id: "lato", nombre: "Lato", familia: "Lato", pila: `"Lato",${SANS}`, google: "Lato", pesos: [400, 700], licencia: "OFL-Lato.txt", carpeta: "lato" },
  { id: "source-sans-3", nombre: "Source Sans 3", familia: "Source Sans 3", pila: `"Source Sans 3",${SANS}`, google: "Source Sans 3", pesos: [400, 500, 600, 700], licencia: "OFL-SourceSans3.txt", carpeta: "sourcesans3" },
  { id: "nunito-sans", nombre: "Nunito Sans", familia: "Nunito Sans", pila: `"Nunito Sans",${SANS}`, google: "Nunito Sans", pesos: [400, 500, 600, 700], licencia: "OFL-NunitoSans.txt", carpeta: "nunitosans" },
  { id: "ibm-plex-sans", nombre: "IBM Plex Sans", familia: "IBM Plex Sans", pila: `"IBM Plex Sans",${SANS}`, google: "IBM Plex Sans", pesos: [400, 500, 600, 700], licencia: "OFL-IBMPlexSans.txt", carpeta: "ibmplexsans" },
];

// Los archivos de las descargadas salen de fuentes-archivos.json
for (const f of [...TITULOS, ...TEXTO]) if (!f.archivos) f.archivos = DESCARGADOS[f.id] || [];

const FUENTES = { titulos: TITULOS, texto: TEXTO };

function buscar(lista, id) {
  const f = lista.find((x) => x.id === id);
  if (!f) throw new Error(`Fuente desconocida: ${String(id)}`);
  return f;
}
const fuenteTitulos = (id) => buscar(TITULOS, id);
const fuenteTexto = (id) => buscar(TEXTO, id);

/** Reglas @font-face de una fuente; «raiz» es el prefijo hasta la raíz del sitio ("" o "../") */
function reglas(f, raiz) {
  // Sin archivos la web saldría con la letra del sistema sin avisar: mejor detenerse
  if (!f.archivos.length) throw new Error(`La fuente «${f.nombre}» no tiene archivos (¿falta herramientas/fuentes-archivos.json o ejecutar descargar-fuentes.js?)`);
  return f.archivos.map((a) => {
    const locales = (a.locales || []).map((n) => `local("${n}"), `).join("");
    const rango = a.unicodeRange ? ` unicode-range: ${a.unicodeRange};` : "";
    return `@font-face { font-family: "${f.familia}"; font-style: normal; font-weight: ${a.peso}; font-display: swap; src: ${locales}url("${raiz}fuentes/${a.archivo}") format("${a.formato}");${rango} }`;
  });
}

/** @font-face de las dos fuentes elegidas (primero las de texto, como en el CSS original) */
function fontFaces(idTitulos, idTexto, raiz) {
  return [...reglas(fuenteTexto(idTexto), raiz), ...reglas(fuenteTitulos(idTitulos), raiz)].join("\n");
}

/** Archivo que conviene precargar: el de los títulos (latin), que se ve nada más entrar */
function archivoPrecarga(idTitulos) {
  const f = fuenteTitulos(idTitulos);
  const a = f.archivos.find((x) => x.peso === f.pesoTitulos && (!x.unicodeRange || x.subconjunto === "latin")) || f.archivos[0];
  return a;
}

module.exports = { FUENTES, fuenteTitulos, fuenteTexto, fontFaces, archivoPrecarga, reglas };
