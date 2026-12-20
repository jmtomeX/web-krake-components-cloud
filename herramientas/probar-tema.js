/* =========================================================
   PRUEBAS DEL DISEÑO (temas, colores y fuentes)
   Uso: node herramientas/probar-tema.js
   Sin dependencias: node:assert. Sale con código 1 si algo falla.
   ========================================================= */
"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const RAIZ = path.join(__dirname, "..");
let fallos = 0;
function prueba(nombre, fn) {
  try { fn(); console.log(`✓ ${nombre}`); } catch (e) { fallos++; console.error(`✗ ${nombre}\n  ${e.message}`); }
}

const tema = require("./tema.js");

// Los hexadecimales que la web usaba antes de pasar a variables (copiados del tailwind.config.js
// y de src/estilos.css originales): con el tema Kraken todo debe seguir saliendo igual.
const ORIGINAL = require("./tonos-originales.json");

prueba("TONOS_KRAKEN coincide con los colores originales de la web", () => {
  assert.deepStrictEqual(tema.TONOS_KRAKEN, ORIGINAL);
});

prueba("cssVariables genera canales RGB separados por espacios", () => {
  const css = tema.cssVariables(tema.TONOS_KRAKEN);
  assert.match(css, /--c-light-primary:0 127 128;/);
  assert.match(css, /--c-glow:46 230 214;/);
  assert.ok(css.startsWith(":root{"));
});

// ----- Cálculo de temas -----
const TONOS_DE_PRINCIPAL = ["kraken-teal", "light-primary", "light-primary-container", "light-on-primary-container",
  "light-surface-variant", "dark-primary-container", "accent", "accent-strong", "accent-soft"];

prueba("sin diseño, o con el tema Kraken, salen exactamente los tonos originales", () => {
  assert.deepStrictEqual(tema.calcularTema({}).tonos, ORIGINAL);
  assert.deepStrictEqual(tema.calcularTema({ tema: "kraken" }).tonos, ORIGINAL);
});

prueba("un color en minúsculas da lo mismo que en mayúsculas", () => {
  assert.deepStrictEqual(tema.calcularTema({ tema: "kraken", principal: "#007f80" }).tonos, ORIGINAL);
  assert.deepStrictEqual(tema.calcularTema({ principal: "#1d5fa8" }).tonos, tema.calcularTema({ principal: "#1D5FA8" }).tonos);
});

prueba("cambiar el principal mueve sus tonos y ninguno más", () => {
  const { tonos } = tema.calcularTema({ principal: "#1D5FA8" });
  assert.strictEqual(tonos["light-primary"], "#1D5FA8"); // el tono igual a la base pasa a ser la base nueva
  assert.strictEqual(tonos["accent-strong"], "#1D5FA8");
  for (const n of ["kraken-teal", "light-primary-container", "dark-primary-container", "accent"]) {
    assert.notStrictEqual(tonos[n], ORIGINAL[n], `${n} debería cambiar`);
  }
  for (const n of Object.keys(ORIGINAL).filter((n) => !TONOS_DE_PRINCIPAL.includes(n))) {
    assert.strictEqual(tonos[n], ORIGINAL[n], `${n} no debería cambiar`);
  }
});

prueba("los tonos calculados son hexadecimales válidos", () => {
  const { tonos } = tema.calcularTema({ principal: "#FF00FF", acento: "#00FF00", fondoOscuro: "#000000", fondoClaro: "#FFFFFF", texto: "#222222" });
  for (const [n, v] of Object.entries(tonos)) assert.match(v, /^#[0-9A-F]{6}$/, n);
});

prueba("los 5 temas cumplen el contraste mínimo del texto", () => {
  assert.deepStrictEqual(tema.TEMAS.map((t) => t.id), ["kraken", "azul", "bosque", "terracota", "grafito"]);
  for (const t of tema.TEMAS) {
    const r = tema.calcularTema({ tema: t.id });
    assert.deepStrictEqual(r.errores, [], `${t.id}: ${JSON.stringify(r.errores)}`);
    assert.strictEqual(r.tonos["light-primary"], t.base.principal, `${t.id}: el principal del tema`);
  }
});

prueba("texto claro sobre fondo claro da error de contraste", () => {
  const { errores } = tema.calcularTema({ texto: "#F5F7F9" });
  assert.ok(errores.some((e) => e.pareja === "light-on-surface/light-surface" && e.minimo === 4.5 && e.ratio < 4.5), JSON.stringify(errores));
});

prueba("contraste WCAG: negro sobre blanco 21:1, mismo color 1:1", () => {
  assert.strictEqual(Math.round(tema.contraste("#000000", "#FFFFFF") * 10) / 10, 21);
  assert.strictEqual(tema.contraste("#007F80", "#007F80"), 1);
});

prueba("solo se aceptan colores #RRGGBB y temas que existen", () => {
  assert.strictEqual(tema.validarColor("#00a3a3"), "#00A3A3");
  for (const malo of ["red", "#FFF", "#12345G", "#007F80;}body{x", "", null, 123]) {
    assert.throws(() => tema.validarColor(malo), /Color no válido/, String(malo));
  }
  assert.throws(() => tema.calcularTema({ tema: "no-existe" }), /Tema desconocido/);
  assert.throws(() => tema.calcularTema({ principal: "rojo" }), /Color no válido/);
});

// ----- Fuentes -----
const fuentes = require("./fuentes.js");

prueba("Anton + Inter reproducen exactamente las reglas @font-face originales", () => {
  const esperado = [
    '@font-face { font-family: "Inter"; font-style: normal; font-weight: 400; font-display: swap; src: url("../fuentes/inter-400.woff") format("woff"); }',
    '@font-face { font-family: "Inter"; font-style: normal; font-weight: 500; font-display: swap; src: url("../fuentes/inter-500.woff") format("woff"); }',
    '@font-face { font-family: "Inter"; font-style: normal; font-weight: 600; font-display: swap; src: url("../fuentes/inter-600.woff") format("woff"); }',
    '@font-face { font-family: "Inter"; font-style: normal; font-weight: 700; font-display: swap; src: url("../fuentes/inter-700.woff") format("woff"); }',
    '@font-face { font-family: "Anton"; font-style: normal; font-weight: 400; font-display: swap; src: local("Anton"), local("Anton Regular"), local("Anton-Regular"), url("../fuentes/anton-400.woff2") format("woff2"); }',
  ];
  assert.deepStrictEqual(fuentes.fontFaces("anton", "inter", "../").split("\n"), esperado);
});

prueba("catálogo: 7 fuentes de títulos y 7 de texto, con Anton e Inter primero", () => {
  assert.deepStrictEqual(fuentes.FUENTES.titulos.map((f) => f.id),
    ["anton", "bebas-neue", "oswald", "archivo-black", "montserrat", "playfair-display", "poppins"]);
  assert.deepStrictEqual(fuentes.FUENTES.texto.map((f) => f.id),
    ["inter", "roboto", "open-sans", "lato", "source-sans-3", "nunito-sans", "ibm-plex-sans"]);
});

prueba("todas las fuentes tienen sus archivos en fuentes/ y su licencia, y nada viene de fuera", () => {
  for (const f of [...fuentes.FUENTES.titulos, ...fuentes.FUENTES.texto]) {
    assert.ok(f.archivos.length > 0, `${f.id} sin archivos (¿falta ejecutar herramientas/descargar-fuentes.js?)`);
    for (const a of f.archivos) {
      assert.ok(!/^https?:/.test(a.archivo), `${f.id}: ${a.archivo}`);
      assert.ok(fs.existsSync(path.join(RAIZ, "fuentes", a.archivo)), `${f.id}: falta fuentes/${a.archivo}`);
    }
    assert.ok(fs.existsSync(path.join(RAIZ, "fuentes", f.licencia)), `${f.id}: falta la licencia ${f.licencia}`);
  }
});

prueba("solo se declaran las dos fuentes elegidas", () => {
  const css = fuentes.fontFaces("montserrat", "roboto", "");
  assert.match(css, /font-family: "Montserrat"/);
  assert.match(css, /font-family: "Roboto"/);
  assert.doesNotMatch(css, /Anton|Inter/);
  assert.match(css, /url\("fuentes\//);
  assert.throws(() => fuentes.fontFaces("comic-sans", "inter", ""), /Fuente desconocida/);
});

// ----- Casos límite (revisión final) -----
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const esGris = (hex) => { const c = rgb(hex); return Math.max(...c) - Math.min(...c) <= 6; };

prueba("los fondos suaves (etiquetas) también se comprueban y siguen legibles con un principal negro", () => {
  const parejas = tema.PAREJAS.map(([a, b]) => `${a}/${b}`);
  for (const p of ["light-on-surface/light-surface-variant", "light-primary/light-surface-variant", "accent-strong/accent-soft"]) {
    assert.ok(parejas.includes(p), `falta la pareja ${p}`);
  }
  const r = tema.calcularTema({ principal: "#000000" });
  assert.deepStrictEqual(r.errores, [], JSON.stringify(r.errores));
  assert.ok(tema.contraste(r.tonos["light-on-surface"], r.tonos["light-surface-variant"]) >= 4.5);
});

prueba("un color base gris, blanco o negro no inventa un matiz", () => {
  const blanco = tema.calcularTema({ fondoClaro: "#FFFFFF" }).tonos;
  const [r1, , b1] = rgb(blanco["light-surface-container-low"]);
  assert.ok(b1 >= r1, `fondo claro blanco: las superficies se vuelven cálidas (${blanco["light-surface-container-low"]})`);
  assert.ok(esGris(tema.calcularTema({ principal: "#808080" }).tonos["kraken-teal"]), "principal gris: kraken-teal debería ser gris");
  const osc = tema.calcularTema({ fondoOscuro: "#111111" }).tonos;
  assert.ok(esGris(osc["dark-surface-container"]), `fondo oscuro gris: ${osc["dark-surface-container"]} debería ser gris`);
});

prueba("con fondo oscuro negro se puede publicar y las tarjetas se distinguen del fondo", () => {
  const r = tema.calcularTema({ fondoOscuro: "#000000" });
  assert.deepStrictEqual(r.errores, [], JSON.stringify(r.errores));
  // Como en Kraken (#122330 sobre #0D1B26 ≈ 1,15:1): la tarjeta se distingue del fondo
  assert.ok(tema.contraste(r.tonos["dark-surface-container"], r.tonos["light-inverse-surface"]) >= 1.1,
    `${r.tonos["dark-surface-container"]} sobre ${r.tonos["light-inverse-surface"]}`);
});

prueba("los retoques de un tema solo valen mientras no se cambie la base de ese tono", () => {
  assert.strictEqual(tema.calcularTema({ tema: "terracota" }).tonos["light-surface-variant"], "#FBE6DA");
  assert.notStrictEqual(tema.calcularTema({ tema: "terracota", principal: "#1D5FA8" }).tonos["light-surface-variant"], "#FBE6DA");
});

// ----- Despliegue -----
prueba("el despliegue sube todo lo que build.js necesita para compilar en el servidor", () => {
  const flujo = fs.readFileSync(path.join(RAIZ, ".github/workflows/deploy.yml"), "utf8");
  const incluidos = [...flujo.matchAll(/--include='([^']+)'/g)].map((m) => m[1]);
  const subido = (ruta) => incluidos.some((p) => p === `/${ruta}` || (p.endsWith("/***") && ruta.startsWith(p.slice(1, -3))));
  // build.js y lo que carga (y lo que carga eso) con require("./…")
  const necesarios = ["build.js", "herramientas/tema.js", "herramientas/fuentes.js", "herramientas/fuentes-archivos.json"];
  const enBuild = [...fs.readFileSync(path.join(RAIZ, "build.js"), "utf8").matchAll(/require\("\.\/([^"]+)"\)/g)].map((m) => m[1]);
  for (const r of [...necesarios, ...enBuild]) assert.ok(subido(r), `deploy.yml no sube ${r}`);
});

prueba("una fuente sin archivos es un error, no una web con la letra del sistema", () => {
  assert.throws(() => fuentes.reglas({ nombre: "Prueba", familia: "Prueba", archivos: [] }, ""), /no tiene archivos/);
});

if (fallos) { console.error(`\n${fallos} prueba(s) fallida(s)`); process.exit(1); }
console.log("\nTodo correcto");
