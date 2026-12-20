/* =========================================================
   PRUEBAS DEL DISEÑO DE PÁGINA (menú, parallax, columnas y páginas propias)
   Uso: node herramientas/probar-paginas.js <carpeta dist de referencia>
   La referencia es un dist/ compilado SIN panel antes de estos cambios:
   sin configuración, la web debe salir idéntica. Al terminar vuelve a
   compilar sin panel. Sale con código 1 si algo falla.
   ========================================================= */
"use strict";

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const RAIZ = path.join(__dirname, "..");
const DIST = path.join(RAIZ, "dist");
const REFERENCIA = process.argv[2];
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "paginas-"));
let fallos = 0;

function prueba(nombre, fn) {
  try { fn(); console.log(`✓ ${nombre}`); } catch (e) { fallos++; console.error(`✗ ${nombre}\n  ${e.message.split("\n").slice(0, 6).join("\n  ")}`); }
}

/** Compila con este contenido del panel (null = sin panel). Devuelve { codigo, salida, leer(ruta) } */
function compilar(contenido) {
  const args = ["build.js"];
  if (contenido !== null) {
    const f = path.join(TMP, "contenido.json");
    fs.writeFileSync(f, JSON.stringify({ formato: 1, textos: { es: {}, fr: {} }, html: [], medios: {}, ajustes: {}, ...contenido }));
    args.push("--contenido", f);
  }
  const r = spawnSync(process.execPath, args, { cwd: RAIZ, encoding: "utf8" });
  return {
    codigo: r.status,
    salida: r.stdout + r.stderr,
    leer: (p) => (fs.existsSync(path.join(DIST, p)) ? fs.readFileSync(path.join(DIST, p), "utf8") : null),
  };
}

/** Todos los archivos (rutas relativas) de una carpeta */
function archivos(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? archivos(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name))]);
}

const paginas = require("./paginas.js");

// ----- Tarea 1: cabecera, menú y pie compartidos -----

prueba("el menú original generado es idéntico al <nav> que había en la portada", () => {
  const ref = fs.readFileSync(path.join(REFERENCIA, "index.html"), "utf8");
  const nav = ref.slice(ref.indexOf('<nav aria-label="Navegación principal"'), ref.indexOf("</nav>") + 6);
  const es = require("../src/textos/es.js");
  const enlaces = paginas.enlacesMenu(paginas.MENU_ORIGINAL, { lang: "es", enPortada: true, texto: (k) => es[k] });
  assert.strictEqual(paginas.htmlMenuEscritorio(enlaces, "Navegación principal"), nav);
});

prueba("incluirPartes sustituye {{parte:x}} por el archivo, sin el salto final", () => {
  const dir = fs.mkdtempSync(path.join(TMP, "partes-"));
  fs.writeFileSync(path.join(dir, "uno.html"), "<p>hola</p>\n");
  assert.strictEqual(paginas.incluirPartes("a{{parte:uno}}b", dir), "a<p>hola</p>b");
  assert.throws(() => paginas.incluirPartes("{{parte:no-existe}}", dir), /no-existe/);
});

prueba("sin panel, todo dist/ es idéntico a la referencia (salvo la fecha del sitemap y el CSS, que gana reglas)", () => {
  if (!REFERENCIA) throw new Error("falta la carpeta de referencia");
  const r = compilar(null);
  assert.strictEqual(r.codigo, 0, r.salida);
  const nuevos = archivos(DIST).sort(), viejos = archivos(REFERENCIA).sort();
  assert.deepStrictEqual(nuevos, viejos, "cambia la lista de archivos");
  for (const f of nuevos.filter((f) => !["sitemap.xml", path.join("css", "estilos.css")].includes(f))) {
    assert.ok(fs.readFileSync(path.join(DIST, f)).equals(fs.readFileSync(path.join(REFERENCIA, f))), `${f} ha cambiado`);
  }
});

// ----- Tarea 2: parallax, columnas, menú personalizado y menú móvil -----
const navEscritorio = (html) => { const a = html.indexOf('<nav aria-label="'); return html.slice(a, html.indexOf("</nav>", a) + 6); };
const item = (tipo, destino, es, fr = es, visible = true) => ({ tipo, destino, etiquetas: { es, fr }, visible });
const MENU = [item("ancla", "#obras", "Obras", "Chantiers"), item("externo", "https://blog.example.com", "Blog"), item("ancla", "#excel", "Excel", "Excel", false)];

prueba("parallax: solo con la opción activada aparece la clase en <html>", () => {
  const con = compilar({ diseno: { parallax: "activado" } });
  assert.strictEqual(con.codigo, 0, con.salida);
  assert.match(con.leer("index.html"), /^<!doctype html>\n<html lang="es" class="parallax">/);
  assert.match(con.leer("fr/index.html"), /<html lang="fr" class="parallax">/);
  const sin = compilar({ diseno: { parallax: "desactivado" } });
  assert.match(sin.leer("index.html"), /<html lang="es">/);
});

prueba("el CSS del parallax solo actúa con .parallax, con soporte del navegador y sin «reducir movimiento»", () => {
  const css = fs.readFileSync(path.join(RAIZ, "src/estilos.css"), "utf8");
  const a = css.indexOf("/* ===== Parallax"), b = css.indexOf("/* ===== Fin parallax */");
  assert.ok(a > -1 && b > a, "falta el bloque del parallax en src/estilos.css");
  const bloque = css.slice(a, b), fuera = css.slice(0, a) + css.slice(b);
  assert.match(bloque, /@supports \(animation-timeline: view\(\)\)/);
  assert.match(bloque, /@media \(prefers-reduced-motion: no-preference\)/);
  // Lo que va antes de cada «{» (desde el «{», «}» o «;» anterior), sin comentarios ni reglas @ ni pasos de @keyframes
  const selectores = [...bloque.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?:^|[{};])\s*([^{};]+?)\s*\{/g)]
    .map((m) => m[1].trim()).filter((s) => !s.startsWith("@") && !/^(from|to|\d+%)$/.test(s));
  assert.ok(selectores.length > 0);
  for (const s of selectores) for (const parte of s.split(",")) assert.match(parte.trim(), /^\.parallax /, `selector sin .parallax: ${parte}`);
  assert.doesNotMatch(fuera, /animation-timeline|background-attachment:\s*fixed/);
});

prueba("menú personalizado: enlaces visibles en orden, externos en otra pestaña, menú móvil y FR", () => {
  const r = compilar({ menu: MENU });
  assert.strictEqual(r.codigo, 0, r.salida);
  const es = r.leer("index.html");
  const nav = navEscritorio(es);
  assert.deepStrictEqual([...nav.matchAll(/<a href="([^"]*)"/g)].map((m) => m[1]), ["#obras", "https://blog.example.com"]);
  assert.match(nav, /href="https:\/\/blog\.example\.com" target="_blank" rel="noopener"/);
  assert.match(es, /<button type="button"[^>]*aria-expanded="false"[^>]*aria-controls="menu-movil"/);
  assert.match(es, /id="menu-movil"[^>]*hidden/);
  assert.match(es, /<script src="js\/menu\.js" defer><\/script>/);
  assert.match(navEscritorio(r.leer("fr/index.html")), />Chantiers</);
  assert.ok(fs.existsSync(path.join(DIST, "js", "menu.js")));
});

prueba("columnas: 1, 2 o 3; cualquier otra cosa detiene la publicación", () => {
  for (const c of ["1", "2", "3"]) assert.strictEqual(compilar({ diseno: { columnas: c } }).codigo, 0, c);
  const r = compilar({ diseno: { columnas: "4" } });
  assert.notStrictEqual(r.codigo, 0);
  assert.match(r.salida, /columnas/);
});

prueba("menú: enlaces peligrosos, etiquetas mal y demasiados enlaces detienen la publicación", () => {
  const casos = [
    [[item("externo", "javascript:alert(1)", "X")], /Enlace no válido/],
    [[item("externo", "http://inseguro.com", "X")], /Enlace no válido/],
    [[item("ancla", "#obras", "")], /Etiqueta/],
    [[item("ancla", "#obras", "x".repeat(41))], /Etiqueta/],
    [Array.from({ length: 13 }, () => item("ancla", "#obras", "X")), /12/],
    [[item("pagina", "pagina:99", "Nada")], /página 99/],
    [[item("raro", "#obras", "X")], /Tipo/],
  ];
  for (const [menu, error] of casos) {
    const r = compilar({ menu });
    assert.notStrictEqual(r.codigo, 0, JSON.stringify(menu).slice(0, 80));
    assert.match(r.salida, error);
  }
});

prueba("las etiquetas del menú se escapan", () => {
  const r = compilar({ menu: [item("ancla", "#obras", "<b>x</b>")] });
  assert.strictEqual(r.codigo, 0, r.salida);
  assert.match(navEscritorio(r.leer("index.html")), />&lt;b&gt;x&lt;\/b&gt;</);
});

// ----- Tarea 3: páginas propias -----
const pag = (id, plantilla, es, fr, extra = {}) => ({ id, plantilla, rutas: { es, fr }, tarjetas: [], ...extra });
/** Contenido con la página 7 «Servicios» (bloques, tarjetas 2 y 1) y un menú que la enlaza */
function contenidoServicios(extra = {}) {
  const t = (titulo, entradilla, uno, dos, boton) => ({
    "pagina.7.titulo": titulo, "pagina.7.entradilla": entradilla, "pagina.7.descripcion": `${titulo}: descripción`,
    "pagina.7.tarjeta.1.titulo": uno, "pagina.7.tarjeta.1.texto": `<p>Texto ${uno}</p>`,
    "pagina.7.tarjeta.2.titulo": dos, "pagina.7.tarjeta.2.texto": `<p>Texto ${dos}</p>`,
    "pagina.7.tarjeta.2.enlace": "#obras", "pagina.7.boton.texto": boton, "pagina.7.boton.enlace": "pagina:7",
  });
  return {
    textos: { es: t("Servicios", "Lo que hacemos", "Uno", "Dos", "Hablemos"), fr: t("Services", "Ce que nous faisons", "Un", "Deux", "Parlons") },
    html: ["pagina.7.tarjeta.1.texto", "pagina.7.tarjeta.2.texto"],
    diseno: { columnas: "2" },
    paginas: [pag(7, "bloques", "servicios", "services", { tarjetas: [2, 1] })],
    menu: [item("ancla", "#obras", "Obras", "Chantiers"), item("pagina", "pagina:7", "Servicios", "Services")],
    ...extra,
  };
}

prueba("página Bloques en ES y FR: textos, orden de tarjetas, columnas, SEO, idiomas y menú", () => {
  const r = compilar(contenidoServicios());
  assert.strictEqual(r.codigo, 0, r.salida);
  const es = r.leer("servicios.html"), fr = r.leer("fr/services.html");
  assert.ok(es && fr, "faltan servicios.html o fr/services.html");
  assert.match(es, /<title>Servicios<\/title>/);
  assert.match(es, />Lo que hacemos</);
  assert.ok(es.indexOf(">Dos<") > 0 && es.indexOf(">Dos<") < es.indexOf(">Uno<"), "las tarjetas no van en el orden 2, 1");
  assert.match(es, /class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg/);
  assert.doesNotMatch(es, /lg:grid-cols-3/);
  assert.match(es, /<link rel="canonical" href="https:\/\/kraken-components\.cloud\/servicios\.html">/);
  assert.match(es, /hreflang="fr" href="https:\/\/kraken-components\.cloud\/fr\/services\.html"/);
  assert.match(es, /<meta name="description" content="Servicios: descripción">/);
  assert.match(es, /href="fr\/services\.html" hreflang="fr"/, "el selector de idioma no enlaza la versión francesa");
  assert.match(fr, /<title>Services<\/title>/);
  const sitemap = r.leer("sitemap.xml");
  assert.match(sitemap, /<loc>https:\/\/kraken-components\.cloud\/servicios\.html<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/kraken-components\.cloud\/fr\/services\.html<\/loc>/);
  // Menú: en la portada la página por su archivo; en la página, las anclas van a la portada
  assert.match(navEscritorio(r.leer("index.html")), /href="servicios\.html"/);
  assert.match(navEscritorio(r.leer("fr/index.html")), /href="services\.html"/);
  assert.match(navEscritorio(es), /href="index\.html#obras"/);
  // Enlaces de las tarjetas y del botón
  assert.match(es, /href="index\.html#obras"[^>]*>Dos</);
  assert.match(es, /href="servicios\.html"[^>]*>Hablemos</);
  assert.match(es, /<script src="js\/menu\.js" defer><\/script>/);
});

prueba("página Bloques sin tarjetas ni botón: sin rejilla vacía ni enlaces vacíos", () => {
  const r = compilar({ textos: { es: { "pagina.3.titulo": "Vacía" }, fr: { "pagina.3.titulo": "Vide" } }, paginas: [pag(3, "bloques", "vacia", "vide")] });
  assert.strictEqual(r.codigo, 0, r.salida);
  const es = r.leer("vacia.html");
  assert.doesNotMatch(es.slice(es.indexOf("<main"), es.indexOf("</main>")), /grid-cols-/); // el pie tiene su propia rejilla
  assert.doesNotMatch(es, /<a href=""|<a href="[^"]*"[^>]*>\s*<\/a>/);
});

prueba("plantillas Texto y Texto con imagen", () => {
  const textos = (l) => ({ "pagina.4.titulo": `Quiénes ${l}`, "pagina.4.cuerpo": `<p>Cuerpo ${l}</p>`, "pagina.5.titulo": `Casos ${l}`, "pagina.5.cuerpo": `<p>Caso ${l}</p>` });
  const r = compilar({ textos: { es: textos("es"), fr: textos("fr") }, html: ["pagina.4.cuerpo", "pagina.5.cuerpo"],
    paginas: [pag(4, "texto", "quienes-somos", "qui-sommes-nous"), pag(5, "texto-imagen", "casos", "cas")] });
  assert.strictEqual(r.codigo, 0, r.salida);
  assert.match(r.leer("quienes-somos.html"), /<p>Cuerpo es<\/p>/);
  assert.match(r.leer("fr/cas.html"), /<p>Caso fr<\/p>/);
});

prueba("rutas y páginas no válidas detienen la publicación", () => {
  const casos = [
    [[pag(1, "texto", "privacidad", "a")], /reservad/],
    [[pag(1, "texto", "../x", "a")], /Ruta no válida/],
    [[pag(1, "texto", "Servicios", "a")], /Ruta no válida/],
    [[pag(1, "texto", "a", "b"), pag(2, "texto", "a", "c")], /repetida/],
    [[pag(1, "raro", "a", "b")], /Plantilla/],
    [Array.from({ length: 21 }, (_, i) => pag(i + 1, "texto", `p${i}`, `p${i}`)), /20/],
  ];
  for (const [paginasMal, error] of casos) {
    const textos = Object.fromEntries(paginasMal.map((p) => [`pagina.${p.id}.titulo`, "T"]));
    const r = compilar({ textos: { es: textos, fr: textos }, paginas: paginasMal });
    assert.notStrictEqual(r.codigo, 0, JSON.stringify(paginasMal).slice(0, 80));
    assert.match(r.salida, error);
  }
  const roto = compilar(contenidoServicios({ menu: [item("pagina", "pagina:99", "X")] }));
  assert.notStrictEqual(roto.codigo, 0);
  assert.match(roto.salida, /página 99/);
});

prueba("un enlace o un título con marcadores {{…}} no puede meter HTML en la página", () => {
  // Enlace con un marcador: se rechaza (no se puede expandir en la segunda pasada de rellenar)
  const r = compilar(contenidoServicios({}));
  assert.strictEqual(r.codigo, 0, r.salida);
  const conMarca = contenidoServicios();
  conMarca.textos.es["pagina.7.tarjeta.2.enlace"] = conMarca.textos.fr["pagina.7.tarjeta.2.enlace"] = "https://a.es/{{fe.faq.a1}}";
  const malo = compilar(conMarca);
  assert.notStrictEqual(malo.codigo, 0, "un enlace con {{…}} debería detener la publicación");
  assert.match(malo.salida, /Enlace no válido/);
  const menuMalo = compilar(contenidoServicios({ menu: [item("externo", "mailto:{{seo}}", "X")] }));
  assert.notStrictEqual(menuMalo.codigo, 0);
  // Título con un marcador: en og:title sale escapado, sin sustituir
  const titulo = contenidoServicios();
  titulo.textos.es["pagina.7.titulo"] = "Hola {{nav.home}}";
  const t = compilar(titulo);
  assert.strictEqual(t.codigo, 0, t.salida);
  const es = t.leer("servicios.html");
  assert.match(es, /<meta property="og:title" content="Hola &#123;&#123;nav\.home}}">/);
  assert.doesNotMatch(es, /og:title" content="Hola Kraken/); // el marcador no se ha sustituido por nav.home
});

prueba("los textos simples de una página se escapan", () => {
  const r = compilar({ textos: { es: { "pagina.8.titulo": "<script>x</script>" }, fr: { "pagina.8.titulo": "T" } }, paginas: [pag(8, "texto", "x", "x")] });
  assert.strictEqual(r.codigo, 0, r.salida);
  assert.doesNotMatch(r.leer("x.html"), /<script>x<\/script>/);
  assert.match(r.leer("x.html"), /&lt;script&gt;x&lt;\/script&gt;/);
});

compilar(null); // dejar dist/ como sin panel
fs.rmSync(TMP, { recursive: true, force: true });
if (fallos) { console.error(`\n${fallos} prueba(s) fallida(s)`); process.exit(1); }
console.log("\nTodo correcto");
