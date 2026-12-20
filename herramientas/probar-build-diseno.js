/* =========================================================
   PRUEBAS DE build.js CON EL DISEÑO DEL PANEL
   Uso: node herramientas/probar-build-diseno.js [referencia.html]
   Compila la web con distintos «diseno» del panel y mira dist/.
   (referencia.html: dist/index.html de una compilación sin panel, para
   comprobar que sin diseño sale idéntica). Al terminar, vuelve a compilar sin panel.
   ========================================================= */
"use strict";

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const tema = require("./tema.js");

const RAIZ = path.join(__dirname, "..");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "diseno-"));
let fallos = 0;

/** Compila con este «diseno» (o sin contenido si es null). Devuelve { codigo, salida, index, cookies } */
function compilar(diseno) {
  const args = ["build.js"];
  if (diseno !== null) {
    const f = path.join(TMP, "contenido.json");
    fs.writeFileSync(f, JSON.stringify({ formato: 1, textos: { es: {}, fr: {} }, html: [], medios: {}, ajustes: {}, diseno }));
    args.push("--contenido", f);
  }
  const r = spawnSync(process.execPath, args, { cwd: RAIZ, encoding: "utf8" });
  const leer = (p) => (r.status === 0 ? fs.readFileSync(path.join(RAIZ, "dist", p), "utf8") : "");
  return { codigo: r.status, salida: r.stdout + r.stderr, index: leer("index.html"), cookies: leer("cookies.html") };
}
function prueba(nombre, fn) {
  try { fn(); console.log(`✓ ${nombre}`); } catch (e) { fallos++; console.error(`✗ ${nombre}\n  ${e.message}`); }
}
const canales = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");

prueba("tema Bosque: colores calculados y color del navegador", () => {
  const r = compilar({ tema: "bosque" });
  assert.strictEqual(r.codigo, 0, r.salida);
  const esperado = tema.calcularTema({ tema: "bosque" }).tonos;
  assert.ok(r.index.includes(`--c-light-primary:${canales(esperado["light-primary"])};`));
  assert.ok(r.index.includes(`--c-glow:${canales(esperado.glow)};`));
  assert.ok(r.index.includes('<meta name="theme-color" content="#0F1F17">'));
  assert.ok(r.cookies.includes(`--c-accent:${canales(esperado.accent)};`), "las páginas legales también siguen el tema");
  const manifiesto = JSON.parse(fs.readFileSync(path.join(RAIZ, "dist", "site.webmanifest"), "utf8"));
  assert.strictEqual(manifiesto.theme_color, "#0F1F17");
});

prueba("diseño a medias: solo el principal (en minúsculas), el resto de Kraken", () => {
  const r = compilar({ principal: "#1d5fa8" });
  assert.strictEqual(r.codigo, 0, r.salida);
  assert.ok(r.index.includes(`--c-light-primary:${canales("#1D5FA8")};`));
  assert.ok(r.index.includes(`--c-light-inverse-surface:${canales("#0D1B26")};`));
  assert.ok(r.index.includes(`--c-dark-primary:${canales("#2EE6D6")};`));
});

prueba("fuentes elegidas: solo se declaran y precargan esas", () => {
  const r = compilar({ fuenteTitulos: "montserrat", fuenteTexto: "roboto" });
  assert.strictEqual(r.codigo, 0, r.salida);
  assert.match(r.index, /font-family: "Montserrat"/);
  assert.match(r.index, /font-family: "Roboto"/);
  assert.doesNotMatch(r.index, /font-family: "(Anton|Inter)"/);
  assert.match(r.index, /--f-titulos-peso:800;/);
  assert.match(r.index, /<link rel="preload" href="fuentes\/montserrat-800-latin\.woff2"/);
});

prueba("un color con código detiene la publicación", () => {
  const r = compilar({ principal: "#007F80;}body{display:none" });
  assert.notStrictEqual(r.codigo, 0);
  assert.match(r.salida, /Color no válido/);
});

prueba("una fuente o un tema que no existen detienen la publicación", () => {
  const f = compilar({ fuenteTexto: "comic-sans" });
  assert.notStrictEqual(f.codigo, 0);
  assert.match(f.salida, /Fuente desconocida/);
  const t = compilar({ tema: "neon" });
  assert.notStrictEqual(t.codigo, 0);
  assert.match(t.salida, /Tema desconocido/);
});

prueba("sin contraste suficiente no se publica, y se explica por qué", () => {
  const r = compilar({ texto: "#F5F7F9" });
  assert.notStrictEqual(r.codigo, 0);
  assert.match(r.salida, /contraste/i);
  assert.match(r.salida, /light-on-surface\/light-surface/);
});

prueba("sin contenido del panel, la página es idéntica a la de referencia", () => {
  const referencia = process.argv[2];
  if (!referencia) throw new Error("falta la ruta de referencia (dist/index.html de una compilación sin panel)");
  const r = compilar(null);
  assert.strictEqual(r.codigo, 0, r.salida);
  assert.strictEqual(r.index, fs.readFileSync(referencia, "utf8"));
});

fs.rmSync(TMP, { recursive: true, force: true });
if (fallos) { console.error(`\n${fallos} prueba(s) fallida(s)`); process.exit(1); }
console.log("\nTodo correcto");
