/* =========================================================
   EXPORTAR EL DISEÑO PARA EL BACK-OFFICE (kraken-cms)
   Uso: node herramientas/exportar-diseno.js ../kraken-cms
   Vuelve a ejecutarlo cada vez que cambien herramientas/tema.js o
   herramientas/fuentes.js (temas, cálculo de colores o fuentes). Escribe en el CMS:
     database/seeders/data/diseno.json         catálogo: temas, bases y fuentes (validación del panel)
     resources/js/back-office/diseno/tema.generado.js (+ .d.ts)
                                               el MISMO cálculo de colores que usa build.js (vista previa y contraste)
     public/fuentes-diseno/                    las fuentes y fuentes.css (vista previa con la letra real)
   Los archivos generados no se editan a mano.
   ========================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const tema = require("./tema.js");
const fuentes = require("./fuentes.js");

const CMS = path.resolve(process.argv[2] || "");
if (!process.argv[2] || !fs.existsSync(path.join(CMS, "artisan"))) {
  console.error("Uso: node herramientas/exportar-diseno.js <carpeta de kraken-cms>");
  process.exit(1);
}
const RAIZ = path.join(__dirname, "..");
const AVISO = "GENERADO por web-formato-claud/herramientas/exportar-diseno.js: no editar a mano";

// 1) Catálogo para el panel (y para validar en Laravel)
const catalogo = {
  bases: tema.BASES,
  temas: tema.TEMAS.map((t) => ({ id: t.id, nombre: t.nombre, base: t.base })),
  fuentes: {
    titulos: fuentes.FUENTES.titulos.map((f) => ({ id: f.id, nombre: f.nombre, pila: f.pila, peso: f.pesoTitulos })),
    texto: fuentes.FUENTES.texto.map((f) => ({ id: f.id, nombre: f.nombre, pila: f.pila })),
  },
};
const rutaCatalogo = path.join(CMS, "database/seeders/data/diseno.json");
fs.writeFileSync(rutaCatalogo, JSON.stringify(catalogo, null, 2) + "\n");

// 2) El cálculo, como módulo ES (mismo código que tema.js; solo cambia la última línea)
const fuente = fs.readFileSync(path.join(__dirname, "tema.js"), "utf8");
const final = fuente.match(/\nmodule\.exports = \{([^}]*)\};\s*$/);
if (!final) throw new Error("tema.js debe terminar en «module.exports = { … };» para poder convertirlo");
if (/\brequire\(/.test(fuente)) throw new Error("tema.js no puede usar require(): el panel no podría importarlo");
const dirJs = path.join(CMS, "resources/js/back-office/diseno");
fs.mkdirSync(dirJs, { recursive: true });
fs.writeFileSync(path.join(dirJs, "tema.generado.js"),
  `// ${AVISO}\n` + fuente.slice(0, final.index).replace(/^"use strict";\n/m, "") + `\nexport {${final[1]}};\n`);
fs.writeFileSync(path.join(dirJs, "tema.generado.d.ts"), `// ${AVISO}
export type Tonos = Record<string, string>;
export interface Aviso { pareja: string; ratio: number; minimo: number }
export interface Tema { id: string; nombre: string; base: Record<string, string>; retoques?: Tonos }
export const TONOS_KRAKEN: Tonos;
export const TONOS_TAILWIND: string[];
export const TONOS_SOLO_CSS: string[];
export const BASES: string[];
export const REPARTO: Record<string, string[]>;
export const TEMAS: Tema[];
export const PAREJAS: [string, string, number][];
export function cssVariables(tonos: Tonos, otras?: Record<string, string>): string;
export function validarColor(valor: unknown): string;
export function contraste(hexA: string, hexB: string): number;
export function calcularTema(diseno?: Partial<Record<string, string>>): { tonos: Tonos; errores: Aviso[]; avisos: Aviso[] };
`);

// 3) Fuentes para la vista previa (todas), con su hoja de estilos y licencias
const dirFuentes = path.join(CMS, "public/fuentes-diseno");
fs.rmSync(dirFuentes, { recursive: true, force: true });
fs.mkdirSync(dirFuentes, { recursive: true });
const reglas = [];
for (const f of [...fuentes.FUENTES.titulos, ...fuentes.FUENTES.texto]) {
  for (const a of f.archivos) fs.copyFileSync(path.join(RAIZ, "fuentes", a.archivo), path.join(dirFuentes, a.archivo));
  fs.copyFileSync(path.join(RAIZ, "fuentes", f.licencia), path.join(dirFuentes, f.licencia));
  // En el panel no se usa local(): siempre el archivo, para ver exactamente la letra de la web
  reglas.push(...fuentes.reglas({ ...f, archivos: f.archivos.map((a) => ({ ...a, locales: [] })) }, "/").map((r) => r.replace('url("/fuentes/', 'url("/fuentes-diseno/')));
}
fs.writeFileSync(path.join(dirFuentes, "fuentes.css"), `/* ${AVISO} */\n${[...new Set(reglas)].join("\n")}\n`);

console.log(`✓ Catálogo: ${path.relative(CMS, rutaCatalogo)} (${catalogo.temas.length} temas, ${catalogo.fuentes.titulos.length}+${catalogo.fuentes.texto.length} fuentes)`);
console.log(`✓ Cálculo: resources/js/back-office/diseno/tema.generado.js`);
console.log(`✓ Fuentes: public/fuentes-diseno (${fs.readdirSync(dirFuentes).length} archivos)`);
