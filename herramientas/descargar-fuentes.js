/* =========================================================
   DESCARGA LAS TIPOGRAFÍAS DEL CATÁLOGO (herramientas/fuentes.js)
   Uso (en el ordenador de desarrollo, necesita internet):
     node herramientas/descargar-fuentes.js
   Para cada fuente con «google»: pide la hoja de estilos a Google Fonts,
   se queda con los subconjuntos latin y latin-ext, guarda los woff2 en
   fuentes/ y su licencia OFL, y escribe herramientas/fuentes-archivos.json.
   La web publicada NO se conecta a Google: solo usa los archivos de fuentes/.
   ========================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const { FUENTES } = require("./fuentes.js");

const RAIZ = path.join(__dirname, "..");
const CARPETA = path.join(RAIZ, "fuentes");
// Google solo devuelve woff2 a navegadores modernos: se identifica como Chrome (sin datos personales)
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const SUBCONJUNTOS = ["latin", "latin-ext"];

async function texto(url) {
  const r = await fetch(url, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error(`${r.status} al pedir ${url}`);
  return r.text();
}

async function descargar(url, destino) {
  const r = await fetch(url, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error(`${r.status} al descargar ${url}`);
  const datos = Buffer.from(await r.arrayBuffer());
  if (datos.subarray(0, 4).toString("latin1") !== "wOF2") throw new Error(`${url} no es un woff2`);
  fs.writeFileSync(destino, datos);
}

async function main() {
  const resultado = {};
  for (const f of [...FUENTES.titulos, ...FUENTES.texto].filter((x) => x.google)) {
    const css = await texto(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.google)}:wght@${f.pesos.join(";")}&display=swap`);
    // Bloques: /* subconjunto */ @font-face { … font-weight: N; src: url(…) …; unicode-range: …; }
    const bloques = [...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g)];
    const archivos = [];
    const yaDescargados = new Map(); // las fuentes variables usan el mismo archivo para varios pesos
    for (const [, subconjunto, cuerpo] of bloques) {
      if (!SUBCONJUNTOS.includes(subconjunto)) continue;
      const peso = Number((cuerpo.match(/font-weight:\s*(\d+)/) || [])[1]);
      const url = (cuerpo.match(/url\((https:[^)]+)\)/) || [])[1];
      const rango = (cuerpo.match(/unicode-range:\s*([^;]+);/) || [])[1];
      if (!peso || !url || !rango) throw new Error(`${f.id}: bloque ${subconjunto} incompleto`);
      if (!yaDescargados.has(url)) {
        const nombre = `${f.id}-${peso}-${subconjunto}.woff2`;
        await descargar(url, path.join(CARPETA, nombre));
        yaDescargados.set(url, nombre);
      }
      archivos.push({ peso, archivo: yaDescargados.get(url), formato: "woff2", subconjunto, unicodeRange: rango.trim() });
    }
    const pesos = [...new Set(archivos.map((a) => a.peso))];
    if (f.pesos.some((p) => !pesos.includes(p))) throw new Error(`${f.id}: faltan pesos (${f.pesos} / ${pesos})`);
    resultado[f.id] = archivos;

    const licencia = await texto(`https://raw.githubusercontent.com/google/fonts/main/ofl/${f.carpeta}/OFL.txt`);
    fs.writeFileSync(path.join(CARPETA, f.licencia), licencia);
    console.log(`✓ ${f.nombre}: ${yaDescargados.size} archivo(s), pesos ${pesos.join(", ")}`);
  }
  fs.writeFileSync(path.join(__dirname, "fuentes-archivos.json"), JSON.stringify(resultado, null, 2) + "\n");
  console.log("✓ herramientas/fuentes-archivos.json actualizado");
}

main().catch((e) => { console.error(`✗ ${e.message}`); process.exit(1); });
