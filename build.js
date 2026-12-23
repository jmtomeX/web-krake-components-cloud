/* =========================================================
   GENERADOR DE LA WEB BILINGÜE (español / francés)
   Uso:  npm run build   (compila el CSS y luego ejecuta esto)
         node build.js   (solo el HTML)

   Lee las plantillas (src/plantillas), los textos de cada idioma
   (src/textos) y el contenido legal (src/legal), y escribe la web
   final en dist/, lista para subir al servidor:

     dist/index.html, privacidad.html, aviso-legal.html   → español
     dist/fr/index.html, confidentialite.html…            → francés
     dist/css, dist/js, dist/fuentes, dist/img, dist/video
     dist/sitemap.xml, robots.txt, site.webmanifest, favicon.ico

   Cada página lleva un selector de idioma (ES | FR) en la cabecera.
   No se redirige según el idioma del navegador (Google lo
   desaconseja): si el navegador prefiere el otro idioma, sale un
   aviso arriba para cambiar. La elección se recuerda en el
   navegador (localStorage «kraken_idioma»). Los buscadores reciben
   las dos versiones enlazadas con hreflang.

   Marcadores en plantillas, textos y contenido legal:
     {{clave}}       texto del idioma (puede llevar HTML)
     {{attr:clave}}  texto escapado para usarlo dentro de un atributo
     {{url:pagina}}  enlace a otra página del mismo idioma (index, privacidad, cookies, aviso, condiciones)
     {{lang}} {{raiz}} {{seo}} {{selectorIdioma}} {{avisoIdioma}} {{titulo}} {{contenido}} {{textosJs}} {{jsonld}} {{urlContratar}}
     {{formCerrado}} {{formCaptcha}} {{formDisabled}} {{formClaseCerrado}} {{formAviso}} {{formCaptchaOculto}}
                     (formulario de contacto y hCaptcha: interruptores del panel o, si no, src/config.js)
     {{logo64}} {{logo192}} {{videoPromo}}  (imágenes y vídeo: del back-office o, si no, los de img/ y video/)
   Si falta un texto en algún idioma, el generador se detiene y lo indica.

   CONTENIDO DEL BACK-OFFICE (opcional):
     node build.js --contenido publicado.json
   Los textos e imágenes publicados en el panel (kraken-cms) sustituyen a los de src/textos y img/.
   Lo que no venga en el archivo se queda como está (respaldo). El archivo es solo DATOS:
     - textos simples → se escapan (no pueden meter HTML);
     - textos con formato → solo pasan p, br, b, strong, i, em, ul, ol, li y a (https, mailto, {{url:…}});
     - archivos → rutas con formato fijo dentro de /media/ (y, con KRAKEN_MEDIOS, se comprueba que existen);
     - diseño (diseno.*) → tema, 5 colores #RRGGBB y 2 fuentes del catálogo; sin contraste suficiente no publica;
     - analítica (analitica.*) → solo identificadores con formato fijo; el código lo genera la web (js/cookies.js).
       Cada herramienta solo se usa si su interruptor del panel (ajustes.ga4, ajustes.clarity…) está activado.
   ========================================================= */
const fs = require("fs");
const path = require("path");

const RAIZ = __dirname;
const SRC = path.join(RAIZ, "src");
const DIST = path.join(RAIZ, "dist");
const config = require("./src/config.js");
const tema = require("./herramientas/tema.js");
const fuentes = require("./herramientas/fuentes.js");
const paginas = require("./herramientas/paginas.js");

const IDIOMAS = Object.keys(config.idiomas);
const PRINCIPAL = IDIOMAS[0]; // va en la raíz del sitio

// Carpeta de cada idioma dentro del sitio ("" para el principal, "fr/"…)
const carpeta = (lang) => (lang === PRINCIPAL ? "" : `${lang}/`);
// Prefijo para subir a la raíz desde una página de ese idioma
const subir = (lang) => (lang === PRINCIPAL ? "" : "../");
// Ruta relativa desde una página en «desde» hasta la página «id» en «hasta»
const rutaRelativa = (desde, hasta, id) =>
  desde === hasta ? config.paginas[id].archivos[hasta] : subir(desde) + carpeta(hasta) + config.paginas[id].archivos[hasta];
// URL pública absoluta (las portadas terminan en «/», sin index.html)
function urlAbsoluta(lang, id) {
  const archivo = config.paginas[id].archivos[lang];
  return `${config.dominio}/${carpeta(lang)}${archivo === "index.html" ? "" : archivo}`;
}

/* Huella del contenido en las URL de css/ y js/ («js/formulario.js?v=1a2b3c4d»): si el archivo cambia, cambia la URL
   y el navegador no puede mezclar un HTML nuevo con un CSS o JS antiguo guardado en su caché. */
const huellas = new Map();
function huella(carpetaRecurso, archivo) {
  const clave = `${carpetaRecurso}/${archivo}`;
  if (!huellas.has(clave)) {
    const ruta = path.join(__dirname, carpetaRecurso, archivo);
    huellas.set(clave, fs.existsSync(ruta) ? require("crypto").createHash("sha256").update(fs.readFileSync(ruta)).digest("hex").slice(0, 8) : null);
  }
  return huellas.get(clave);
}
const conVersion = (html) =>
  html.replace(/((?:src|href)="[^"?#]*?\b(css|js)\/([\w.-]+\.(?:css|js)))"/g, (todo, url, carpetaRecurso, archivo) => {
    const h = huella(carpetaRecurso, archivo);
    return h ? `${url}?v=${h}"` : todo;
  });

const escaparAttr = (s) => String(s).replace(/&(?!\w+;|#\d+;)/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\{/g, "&#123;"); // «{» escapado: un texto no puede crear marcadores {{…}} en un atributo
const sinEtiquetas = (s) => String(s).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

// ----- Textos -----
const textos = {};
for (const lang of IDIOMAS) textos[lang] = require(`./src/textos/${lang}.js`);

// Avisar si a algún idioma le faltan claves que tiene otro
const todasLasClaves = new Set(IDIOMAS.flatMap((l) => Object.keys(textos[l])));
let faltan = 0;
for (const lang of IDIOMAS) {
  for (const clave of todasLasClaves) {
    if (!(clave in textos[lang])) { console.error(`✗ Falta "${clave}" en src/textos/${lang}.js`); faltan++; }
  }
}
if (faltan) process.exit(1);

// ----- Contenido del back-office -----
const escaparHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/\{/g, "&#123;"); // «{» escapado: un texto no puede crear marcadores {{…}}

// Lista cerrada de etiquetas (las mismas que permite el panel). Lo demás se quita; de <script> y <style>, también su contenido.
const ETIQUETAS = new Set(["p", "br", "b", "strong", "i", "em", "ul", "ol", "li", "a"]);
const ENLACE_VALIDO = /^(https:\/\/[^\s"'<>`]+|mailto:[^\s"'<>`]+|\{\{url:(index|privacidad|cookies|aviso|condiciones)\}\})$/;
function limpiarHtml(html) {
  const sinPeligrosos = String(html).replace(/<(script|style|iframe|object|embed|template|svg|math)\b[\s\S]*?<\/\1\s*>/gi, "");
  return sinPeligrosos.split(/(<[^>]*>)/).map((trozo) => {
    const etiqueta = trozo.match(/^<(\/?)([a-zA-Z0-9]+)([^>]*)>$/);
    if (!etiqueta) return trozo.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\{(?!\{url:)/g, "&#123;");
    const [, cierre, nombre, atributos] = etiqueta;
    const n = nombre.toLowerCase();
    if (!ETIQUETAS.has(n)) return "";
    if (cierre) return n === "br" ? "" : `</${n}>`;
    if (n !== "a") return `<${n}>`;
    const href = (atributos.match(/\bhref\s*=\s*"([^"]*)"/i) || [])[1];
    if (!href || !ENLACE_VALIDO.test(href)) return "<a>";
    const nueva = /\btarget\s*=\s*"_blank"/i.test(atributos);
    return `<a href="${href}"${nueva ? ' target="_blank" rel="noopener noreferrer"' : ""}>`;
  }).join("");
}

function argumento(nombre) {
  const i = process.argv.indexOf(nombre);
  return i !== -1 ? process.argv[i + 1] : undefined;
}

// Claves cuyo texto viene del panel como texto simple (se escapan al insertarlas)
const textoPlano = Object.fromEntries(IDIOMAS.map((l) => [l, new Set()]));
let medios = {};
let videoFinPanel; // ajuste del vídeo (no es un texto de la web)
let ajustesPanel = {}; // interruptores del panel: { formulario: bool, captcha: bool }
const analiticaPanel = {}; // identificadores de analítica del panel: { ga4: "G-…", … }
let menuPanelCrudo; // menú personalizado del panel (sin validar todavía)
let paginasPanelCrudo; // páginas propias del panel (sin validar todavía)
const textosPaginas = Object.fromEntries(IDIOMAS.map((l) => [l, {}])); // pagina.<id>.* → { valor, html }
let disenoPanel = {}; // diseño del panel: { tema, principal, acento, fondoOscuro, fondoClaro, texto, fuenteTitulos, fuenteTexto }
const RUTA_CONTENIDO = argumento("--contenido") || process.env.KRAKEN_CONTENIDO;
const DIR_MEDIOS = process.env.KRAKEN_MEDIOS; // en el servidor: carpeta de los archivos subidos
const RUTA_MEDIO = /^[a-z0-9]{2}\/[a-z0-9]{16,64}\.(png|jpg|webp|mp4|webm)$/;

if (RUTA_CONTENIDO) {
  // JSON.parse (nunca require): es un archivo de datos, no código
  const contenido = JSON.parse(fs.readFileSync(RUTA_CONTENIDO, "utf8"));
  if (contenido.formato !== 1) throw new Error(`${RUTA_CONTENIDO}: formato de contenido desconocido (${contenido.formato})`);
  const conHtml = new Set(Array.isArray(contenido.html) ? contenido.html : []);
  let aplicados = 0;
  for (const lang of IDIOMAS) {
    for (const [clave, valor] of Object.entries(contenido.textos?.[lang] ?? {})) {
      if (clave === "video.fin") { videoFinPanel = String(valor); continue; }
      if (clave.startsWith("analitica.")) { analiticaPanel[clave.slice(10)] = valor; continue; } // no se traducen: igual en los dos idiomas
      if (clave === "resenas.placeId") { analiticaPanel.resenas = valor; continue; }
      if (clave.startsWith("pagina.")) { // páginas propias: se guardan tal cual y se escapan o filtran al pintarlas
        textosPaginas[lang][clave] = { valor: String(valor), html: conHtml.has(clave) };
        continue;
      }
      if (!(clave in textos[lang])) { console.warn(`! El panel trae «${clave}», que la web no usa: se ignora.`); continue; }
      if (typeof valor !== "string" || !valor.trim()) continue; // vacío → se queda el texto de respaldo
      if (conHtml.has(clave)) {
        textos[lang][clave] = limpiarHtml(valor);
      } else {
        textos[lang][clave] = valor;
        textoPlano[lang].add(clave);
      }
      aplicados++;
    }
  }
  for (const [clave, m] of Object.entries(contenido.medios ?? {})) {
    const rutas = [m.ruta, ...Object.values(m.variantes ?? {})].filter(Boolean);
    for (const r of rutas) {
      if (!RUTA_MEDIO.test(r)) throw new Error(`Ruta de archivo no válida en «${clave}»: ${r}`);
      if (DIR_MEDIOS && !fs.existsSync(path.join(DIR_MEDIOS, r))) throw new Error(`Falta el archivo de «${clave}»: ${r}`);
    }
    if (m.origen === "youtube" && !/^[A-Za-z0-9_-]{11}$/.test(m.id)) throw new Error(`Id de YouTube no válido en «${clave}»`);
    if (m.origen === "vimeo" && !/^\d{6,12}$/.test(m.id)) throw new Error(`Id de Vimeo no válido en «${clave}»`);
  }
  medios = contenido.medios ?? {};
  for (const [k, v] of Object.entries(contenido.ajustes ?? {})) {
    if (typeof v !== "boolean") throw new Error(`Ajuste no válido en el contenido: ${k}`);
  }
  ajustesPanel = contenido.ajustes ?? {};
  if (contenido.diseno !== undefined) {
    if (typeof contenido.diseno !== "object" || contenido.diseno === null || Array.isArray(contenido.diseno)) throw new Error("Diseño no válido en el contenido");
    disenoPanel = contenido.diseno;
  }
  if (contenido.menu !== undefined) menuPanelCrudo = contenido.menu; // se valida cuando se conocen las páginas
  if (contenido.paginas !== undefined) paginasPanelCrudo = contenido.paginas;
  console.log(`· Contenido del back-office: ${aplicados} textos y ${Object.keys(medios).length} archivos`);
}

// ----- Analítica y verificación -----
// Solo identificadores con formato fijo (los mismos que comprueba el panel: ContentBlock::FORMATOS).
// El código de cada herramienta lo pone js/cookies.js, y solo con el consentimiento del visitante.
const FORMATOS_ANALITICA = {
  ga4: /^G-[A-Z0-9]{4,15}$/,
  searchConsole: /^[A-Za-z0-9_-]{20,80}$/,
  clarity: /^[a-z0-9]{6,20}$/,
  metaPixel: /^[0-9]{10,20}$/,
  resenas: /^[A-Za-z0-9_-]{20,300}$/, // Place ID de la ficha de Google (botones de reseñas; no es analítica ni usa cookies)
};
// Las que no ponen cookies ni scripts: no entran en el aviso de cookies
const SIN_COOKIES = new Set(["searchConsole", "resenas"]);
const ANALITICA = {};
for (const [nombre, formato] of Object.entries(FORMATOS_ANALITICA)) {
  // El panel manda; si allí está vacío, el respaldo de src/config.js
  const valor = String(analiticaPanel[nombre] ?? config.analitica?.[nombre] ?? "").trim();
  if (valor && !formato.test(valor)) throw new Error(`Identificador no válido en «analitica.${nombre}»: ${valor}`);
  // Con contenido del panel, cada herramienta tiene su interruptor (ajustes.<nombre>), desactivado de serie:
  // sin «true» explícito no se usa. Sin panel (compilación local) basta con el identificador de src/config.js.
  const activada = RUTA_CONTENIDO ? ajustesPanel[nombre] === true : true;
  if (activada && valor) ANALITICA[nombre] = valor;
  else if (RUTA_CONTENIDO && activada) console.warn(`! «${nombre}» está activado en el panel pero no tiene identificador: no se usa.`);
}
for (const nombre of Object.keys(analiticaPanel)) {
  if (!(nombre in FORMATOS_ANALITICA)) console.warn(`! El panel trae «analitica.${nombre}», que la web no usa: se ignora.`);
}
// Grupos que usan los textos legales (atributo data-herramienta): cada herramienta por su nombre y además…
const HERRAMIENTAS_ACTIVAS = new Set(Object.keys(ANALITICA).filter((n) => !SIN_COOKIES.has(n)));
const GRUPOS_HERRAMIENTAS = {
  resenas: () => Boolean(ANALITICA.resenas),
  analitica: () => HERRAMIENTAS_ACTIVAS.has("ga4") || HERRAMIENTAS_ACTIVAS.has("clarity"),
  publicidad: () => HERRAMIENTAS_ACTIVAS.has("metaPixel"),
  terceros: () => HERRAMIENTAS_ACTIVAS.size > 0, // alguna cookie que necesita consentimiento
  ninguna: () => HERRAMIENTAS_ACTIVAS.size === 0,
};
if (Object.keys(ANALITICA).length) console.log(`· Analítica: ${Object.keys(ANALITICA).join(", ")}`);

/**
 * Plantillas y textos legales: quita lo que depende de herramientas que no están activas.
 *   <tr data-herramienta="ga4">…</tr>   <div class="…" data-herramienta="resenas">…</div>
 * Si está activa, se queda la etiqueta (con sus otros atributos) sin data-herramienta.
 * Sin otra etiqueta igual dentro (la búsqueda acaba en el primer cierre).
 */
function filtrarHerramientas(html, origen) {
  return html.replace(/<(\w+)([^>]*?) data-herramienta="(\w+)"([^>]*)>([\s\S]*?)<\/\1>/g, (todo, etiqueta, antes, grupo, despues, dentro) => {
    const activa = grupo in GRUPOS_HERRAMIENTAS ? GRUPOS_HERRAMIENTAS[grupo]() : grupo in FORMATOS_ANALITICA ? HERRAMIENTAS_ACTIVAS.has(grupo) : undefined;
    if (activa === undefined) throw new Error(`${origen}: data-herramienta="${grupo}" desconocido`);
    return activa ? `<${etiqueta}${antes}${despues}>${dentro}</${etiqueta}>` : "";
  });
}

// Enlaces oficiales de Google a la ficha (el Place ID ya está comprobado: solo letras, números, _ y -)
const urlResenas = (accion) => (ANALITICA.resenas ? `https://search.google.com/local/${accion}?placeid=${ANALITICA.resenas}` : "");

// ----- Diseño (colores y tipografías) -----
// Variables CSS que usan Tailwind y src/estilos.css. Sin diseño en el panel: la paleta original.
// Con diseño del panel: tema + colores de marca + fuentes. Colores, temas y fuentes se validan contra
// sus listas (tema.js y fuentes.js): cualquier otra cosa detiene la publicación (acaban dentro de un <style>).
const CLAVES_DISENO = ["tema", ...tema.BASES, "fuenteTitulos", "fuenteTexto", "parallax", "columnas"];
for (const [clave, valor] of Object.entries(disenoPanel)) {
  if (!CLAVES_DISENO.includes(clave)) { console.warn(`! El panel trae «diseno.${clave}», que la web no usa: se ignora.`); continue; }
  if (typeof valor !== "string") throw new Error(`Valor no válido en «diseno.${clave}»`);
}
// Maquetación: parallax (desactivado de serie) y columnas de las tarjetas de las páginas propias (3 de serie)
const PARALLAX = (disenoPanel.parallax || "desactivado") === "activado";
if (!["desactivado", "activado"].includes(disenoPanel.parallax || "desactivado")) throw new Error(`Valor no válido en «diseno.parallax»: ${disenoPanel.parallax}`);
const COLUMNAS = disenoPanel.columnas || "3";
if (!["1", "2", "3"].includes(COLUMNAS)) throw new Error(`Valor no válido en «diseno.columnas»: ${COLUMNAS} (1, 2 o 3)`);
const DISENO = tema.calcularTema(disenoPanel); // lanza «Color no válido» / «Tema desconocido»
if (DISENO.errores.length) {
  throw new Error("Falta contraste en el diseño (el texto no se leería bien): " +
    DISENO.errores.map((e) => `${e.pareja} ${e.ratio}:1 (mínimo ${e.minimo}:1)`).join("; "));
}
for (const a of DISENO.avisos) console.warn(`! Contraste bajo en ${a.pareja}: ${a.ratio}:1 (recomendado ${a.minimo}:1)`);
const TONOS = DISENO.tonos;
const FUENTE_TITULOS = fuentes.fuenteTitulos(disenoPanel.fuenteTitulos || "anton");
const FUENTE_TEXTO = fuentes.fuenteTexto(disenoPanel.fuenteTexto || "inter");
// Color de la barra del navegador (móvil) y del manifiesto: el fondo oscuro del diseño
const COLOR_TEMA = Object.keys(disenoPanel).length ? TONOS["light-inverse-surface"] : config.colorTema;
if (Object.keys(disenoPanel).length) console.log(`· Diseño: tema ${disenoPanel.tema || "kraken"}, ${FUENTE_TITULOS.nombre} + ${FUENTE_TEXTO.nombre}`);
const VARIABLES_FUENTES = {
  "f-titulos": FUENTE_TITULOS.pila,
  "f-texto": FUENTE_TEXTO.pila,
  "f-titulos-peso": String(FUENTE_TITULOS.pesoTitulos),
};
// Variables de color y tipografía + @font-face de las dos fuentes elegidas (rutas relativas a la página)
const bloqueTema = (raiz) =>
  `<style id="tema">${tema.cssVariables(TONOS, VARIABLES_FUENTES)}\n${fuentes.fontFaces(FUENTE_TITULOS.id, FUENTE_TEXTO.id, raiz)}</style>`;
// Precarga de la fuente de los títulos (se ve nada más entrar)
const precargaTitulos = (raiz) =>
  `<link rel="preload" href="${raiz}fuentes/${fuentes.archivoPrecarga(FUENTE_TITULOS.id).archivo}" as="font" type="font/woff2" crossorigin>`;

/** Para el <head>: verificación de Search Console y los identificadores que lee js/cookies.js */
function bloqueAnalitica() {
  const lineas = [];
  if (ANALITICA.searchConsole) lineas.push(`<meta name="google-site-verification" content="${ANALITICA.searchConsole}">`);
  const paraScripts = Object.fromEntries(Object.entries(ANALITICA).filter(([n]) => !SIN_COOKIES.has(n)));
  if (Object.keys(paraScripts).length) lineas.push(`<script id="analitica" type="application/json">${JSON.stringify(paraScripts)}</script>`);
  return lineas;
}

/** Texto listo para meterlo en el HTML (escapado si llegó del panel como texto simple) */
const textoHtml = (lang, clave) => (textoPlano[lang].has(clave) ? escaparHtml(textos[lang][clave]) : textos[lang][clave]);

/** URL de un archivo del panel (o la de respaldo si no hay) */
function urlMedio(clave, variante, respaldo) {
  const m = medios[clave];
  if (!m || !m.ruta) return respaldo;
  return "/media/" + ((variante && m.variantes && m.variantes[variante]) || m.ruta);
}

// Bloque del vídeo promocional: archivo propio (<video>) o, si es de YouTube/Vimeo, una portada
// que solo carga el reproductor externo al pulsarla (nada de terceros hasta entonces).
function bloqueVideo(lang) {
  const poster = escaparAttr(urlMedio("media.videoPoster", "poster", `${subir(lang)}img/video-promo-poster.jpg`));
  const aria = escaparAttr(sinEtiquetas(textos[lang]["video.aria"]));
  const play = escaparHtml(sinEtiquetas(textos[lang]["video.play"]));
  const v = medios["media.video"];
  if (v && (v.origen === "youtube" || v.origen === "vimeo")) {
    const ver = v.origen === "youtube" ? `https://www.youtube.com/watch?v=${v.id}` : `https://vimeo.com/${v.id}`;
    const embed = v.origen === "youtube" ? `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0` : `https://player.vimeo.com/video/${v.id}?autoplay=1&dnt=1`;
    return `<a id="video-externo" href="${ver}" data-embed="${escaparAttr(embed)}" target="_blank" rel="noopener" class="absolute inset-0 flex items-center justify-center" aria-label="${aria}">
        <img src="${poster}" alt="" loading="lazy" class="absolute inset-0 w-full h-full object-cover">
        <span class="relative px-gutter-md py-2 rounded-full bg-light-inverse-surface/75 text-light-inverse-on-surface backdrop-blur font-label text-label-md hover:bg-light-inverse-surface transition-colors duration-state-change">▶ ${play}</span>
      </a>`;
  }
  const src = escaparAttr(urlMedio("media.video", null, `${subir(lang)}video/promo-kraken.mp4`));
  // Sin panel: el vídeo actual, que se corta en 10,7 s (acaba con el logo)
  const finTexto = videoFinPanel ?? (medios["media.video"] ? "" : "10.7");
  const fin = /^\d{1,4}(\.\d{1,2})?$/.test(String(finTexto)) ? finTexto : "";
  return `<video id="video-promo" class="absolute inset-0 w-full h-full object-cover" muted loop playsinline preload="none"
        poster="${poster}" data-src="${src}" data-fin="${fin}" aria-label="${aria}"></video>
      <button type="button" id="video-promo-boton" hidden data-pausar="${escaparAttr(sinEtiquetas(textos[lang]["video.pause"]))}" data-reproducir="${escaparAttr(sinEtiquetas(textos[lang]["video.play"]))}"
        class="absolute bottom-3 right-3 sm:bottom-5 sm:right-5 px-gutter-md py-2 rounded-full bg-light-inverse-surface/75 text-light-inverse-on-surface backdrop-blur font-label text-label-md hover:bg-light-inverse-surface transition-colors duration-state-change">${escaparHtml(sinEtiquetas(textos[lang]["video.pause"]))}</button>`;
}

// ----- Bloques generados -----

// Selector de idioma de la cabecera: el idioma actual marcado y enlaces a los demás.
function selectorIdioma(lang, id) {
  const opciones = IDIOMAS.map((l) => {
    const nombre = `<span aria-hidden="true">${l.toUpperCase()}</span><span class="sr-only">${config.idiomas[l].nombre}</span>`;
    if (l === lang) {
      return `<span aria-current="true" lang="${l}" class="px-2 sm:px-2.5 py-1 rounded-full bg-light-primary text-light-on-primary">${nombre}</span>`;
    }
    return `<a href="${rutaRelativa(lang, l, id)}" hreflang="${l}" lang="${l}" data-idioma="${l}" class="px-2 sm:px-2.5 py-1 rounded-full text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change">${nombre}</a>`;
  }).join("");
  return `<div role="group" aria-label="${escaparAttr(textos[lang]["lang.aria"])}" class="shrink-0 inline-flex items-center p-0.5 rounded-full border border-light-outline-variant bg-light-surface-container-low font-label text-label-md">${opciones}</div>`;
}

// Aviso para cambiar de idioma (sin redirigir: Google desaconseja redirigir según el navegador).
// Sale si la persona eligió antes el otro idioma o, sin elección, si su navegador lo prefiere.
// Va escrito en el idioma propuesto. Elegir o cerrar se recuerda en localStorage («kraken_idioma»).
function avisoIdioma(lang, id) {
  const otros = Object.fromEntries(IDIOMAS.filter((l) => l !== lang).map((l) => [l, {
    url: rutaRelativa(lang, l, id),
    texto: sinEtiquetas(textos[l]["lang.suggest"]),
    ir: sinEtiquetas(textos[l]["lang.suggestGo"]),
  }]));
  const json = JSON.stringify(otros).replace(/</g, "\\u003c");
  return `<div id="aviso-idioma" hidden class="bg-light-inverse-surface text-light-inverse-on-surface">
    <div class="max-w-7xl mx-auto px-page-margin py-2 flex items-center justify-center gap-gutter-md font-body text-body-sm">
      <span data-aviso-texto></span>
      <a data-aviso-ir class="font-label text-label-md text-light-inverse-primary underline underline-offset-4 whitespace-nowrap hover:text-white"></a>
      <button type="button" data-aviso-cerrar class="shrink-0 w-8 h-8 inline-flex items-center justify-center rounded-full hover:bg-white/10" aria-label="${escaparAttr(textos[lang]["lang.close"])}"><span aria-hidden="true">✕</span></button>
    </div>
  </div>
  <script>(function(){var K="kraken_idioma",A="${lang}",D=${json},g=function(){try{return localStorage.getItem(K)}catch(e){}},s=function(v){try{localStorage.setItem(K,v)}catch(e){}};
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("[data-idioma]");if(a)s(a.getAttribute("data-idioma"))});
var p=g();if(!p){var l=navigator.languages||[navigator.language||""];for(var i=0;i<l.length&&!p;i++){var c=String(l[i]).slice(0,2).toLowerCase();if(c===A||D[c])p=c}}
if(!p||p===A||!D[p])return;var b=document.getElementById("aviso-idioma"),o=D[p],t=b.querySelector("[data-aviso-texto]"),a=b.querySelector("[data-aviso-ir]");
t.textContent=o.texto;t.lang=p;a.textContent=o.ir;a.lang=p;a.hreflang=p;a.href=o.url+location.hash;a.setAttribute("data-idioma",p);
b.querySelector("[data-aviso-cerrar]").addEventListener("click",function(){s(A);b.hidden=true});b.hidden=false})();</script>`;
}

function bloqueSeo(lang, id) {
  const pagina = config.paginas[id];
  // Páginas propias: su título y su descripción (si no tiene, la de la web)
  const t = pagina.propia
    ? { ...textos[lang], "meta.title": textoPaginaCrudo(pagina.propia.id, lang, "titulo"),
      "meta.desc": textoPaginaCrudo(pagina.propia.id, lang, "descripcion") || textos[lang]["meta.desc"] }
    : textos[lang];
  const comunes = [
    `<meta name="theme-color" content="${COLOR_TEMA}">`,
    ...IDIOMAS.map((l) => `<link rel="alternate" hreflang="${l}" href="${urlAbsoluta(l, id)}">`),
    `<link rel="alternate" hreflang="x-default" href="${urlAbsoluta(PRINCIPAL, id)}">`,
    ...bloqueAnalitica(),
  ];
  if (!pagina.indexable) return ['<meta name="robots" content="noindex, follow">', ...comunes].join("\n  ");
  const imagen = config.dominio + urlMedio("media.og", "og", "/img/og-imagen.png");
  return [
    `<meta name="robots" content="index, follow, max-image-preview:large">`,
    `<link rel="canonical" href="${urlAbsoluta(lang, id)}">`,
    ...comunes,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Kraken Components">`,
    `<meta property="og:url" content="${urlAbsoluta(lang, id)}">`,
    `<meta property="og:title" content="${escaparAttr(t["meta.title"])}">`,
    `<meta property="og:description" content="${escaparAttr(t["meta.desc"])}">`,
    `<meta property="og:image" content="${imagen}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${escaparAttr(t["meta.imgAlt"])}">`,
    `<meta property="og:locale" content="${config.idiomas[lang].locale}">`,
    ...IDIOMAS.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${config.idiomas[l].locale}">`),
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escaparAttr(t["meta.title"])}">`,
    `<meta name="twitter:description" content="${escaparAttr(t["meta.desc"])}">`,
    `<meta name="twitter:image" content="${imagen}">`,
  ].join("\n  ");
}

// Datos estructurados (schema.org) para Google: organización, web y programa
function jsonLd(lang, id) {
  if (!config.paginas[id].indexable) return "";
  const t = textos[lang];
  const url = urlAbsoluta(lang, id);
  const datos = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${config.dominio}/#organizacion`,
        name: "Kraken Components",
        url: `${config.dominio}/`,
        logo: `${config.dominio}/img/icon-512.png`,
      },
      {
        "@type": "WebSite",
        "@id": `${config.dominio}/#web`,
        url: `${config.dominio}/`,
        name: "Kraken Components",
        inLanguage: IDIOMAS,
        publisher: { "@id": `${config.dominio}/#organizacion` },
      },
      {
        "@type": "WebPage",
        "@id": `${url}#pagina`,
        url,
        name: t["meta.title"],
        description: t["meta.desc"],
        inLanguage: lang,
        isPartOf: { "@id": `${config.dominio}/#web` },
        about: { "@id": `${config.dominio}/#programa` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${config.dominio}/#programa`,
        name: "Kraken Components",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, Android, iOS",
        description: t["meta.desc"],
        inLanguage: IDIOMAS,
        featureList: t["ld.features"].split("|"),
        image: `${config.dominio}/img/icon-512.png`,
        publisher: { "@id": `${config.dominio}/#organizacion` },
      },
      // Preguntas frecuentes de la sección «Facturación electrónica» (claves fe.faq.q1…/a1…)
      {
        "@type": "FAQPage",
        "@id": `${url}#preguntas`,
        inLanguage: lang,
        mainEntity: Object.keys(t).filter((k) => /^fe\.faq\.q\d+$/.test(k)).map((k) => ({
          "@type": "Question",
          name: sinEtiquetas(t[k]),
          acceptedAnswer: { "@type": "Answer", text: sinEtiquetas(t[k.replace(".q", ".a")]) },
        })),
      },
    ],
  };
  return `<script type="application/ld+json">${JSON.stringify(datos).replace(/</g, "\\u003c")}</script>`;
}

// Textos que usan los scripts (claves «js.*», «msg.*» y algunas del formulario), como JSON
function textosJs(lang) {
  const t = textos[lang];
  const datos = Object.fromEntries(Object.entries(t).filter(([k]) =>
    k.startsWith("js.") || k.startsWith("msg.") || k === "form.consentOk" || k === "form.send"));
  const json = JSON.stringify(datos).replace(/</g, "\\u003c");
  return `<script id="textos" type="application/json">${json}</script>`;
}

// ----- Sustitución de marcadores -----
function rellenar(plantilla, lang, variables, origen) {
  let html = plantilla;
  // Varias pasadas: un texto puede contener a su vez {{url:…}}
  for (let pasada = 0; pasada < 5 && html.includes("{{"); pasada++) {
    html = html.replace(/\{\{(attr:|url:)?([\w.\-]+)\}\}/g, (marca, tipo, clave) => {
      if (tipo === "url:") {
        if (!config.paginas[clave]) throw new Error(`${origen}: página desconocida en ${marca}`);
        return config.paginas[clave].archivos[lang];
      }
      const valor = clave in variables ? variables[clave] : (tipo === "attr:" ? textos[lang][clave] : textoHtml(lang, clave));
      if (valor === undefined) throw new Error(`${origen} (${lang}): no existe el texto ${marca}`);
      if (typeof valor !== "string") throw new Error(`${origen} (${lang}): ${marca} no es un texto`);
      return tipo === "attr:" ? escaparAttr(sinEtiquetas(valor)) : valor;
    });
  }
  const resto = html.match(/\{\{[^}]*\}\}/);
  if (resto) throw new Error(`${origen} (${lang}): marcador sin resolver ${resto[0]}`);
  return html;
}

// ----- Comprobaciones previas -----
if (!fs.existsSync(path.join(RAIZ, "css", "estilos.css"))) {
  console.error("✗ Falta css/estilos.css. Ejecuta «npm run build» (compila Tailwind y genera el HTML).");
  process.exit(1);
}

// ----- Generación -----
// Se vacía el contenido de dist/ (no la carpeta: en Windows puede estar abierta y bloqueada)
// Formulario de contacto y hCaptcha: lo que diga el panel o, si no, src/config.js
const FORMULARIO_ACTIVO = ajustesPanel.formulario ?? config.formularioContacto !== false;
const CAPTCHA_ACTIVO = ajustesPanel.captcha ?? config.captcha !== false;

// ----- Navegación (cabecera y pie compartidos) -----
// En la portada las anclas van solas (#fichaje); en las demás páginas, a index.html#fichaje
// Menú: el del panel (validado contra las páginas propias) o el original
// ----- Páginas propias (Diseño › Diseño de página) -----
// Se registran en config.paginas como «pagina-<id>»: así tienen selector de idioma, canonical, hreflang y sitemap.
const PAGINAS = paginasPanelCrudo !== undefined ? paginas.validarPaginas(paginasPanelCrudo, IDIOMAS) : [];
const IDS_PAGINAS = new Set(PAGINAS.map((p) => p.id));
for (const p of PAGINAS) {
  for (const l of IDIOMAS) if (!textoPaginaCrudo(p.id, l, "titulo").trim()) throw new Error(`La página ${p.id} no tiene título (${l})`);
  config.paginas[`pagina-${p.id}`] = {
    plantilla: "pagina.html", indexable: true, propia: p,
    archivos: Object.fromEntries(IDIOMAS.map((l) => [l, `${p.rutas[l]}.html`])),
  };
}
if (PAGINAS.length) console.log(`· Páginas propias: ${PAGINAS.map((p) => p.rutas[PRINCIPAL]).join(", ")}`);

/** Texto de una página propia tal como llegó del panel (sin escapar) */
function textoPaginaCrudo(id, lang, clave) {
  return textosPaginas[lang][`pagina.${id}.${clave}`]?.valor ?? "";
}

/** <main> de una página propia en un idioma: textos escapados o filtrados, enlaces validados */
function contenidoPaginaPropia(p, lang) {
  const k = (clave) => `pagina.${p.id}.${clave}`;
  return paginas.htmlPagina(p, {
    columnas: COLUMNAS,
    texto: (clave) => {
      const v = textosPaginas[lang][k(clave)];
      if (!v || !v.valor.trim()) return "";
      return v.html ? limpiarHtml(v.valor) : escaparHtml(v.valor);
    },
    medio: (clave) => urlMedio(k(clave), null, null),
    enlace: (clave) => {
      const v = textoPaginaCrudo(p.id, lang, clave).trim();
      if (!v) return null;
      paginas.validarEnlace(v, IDS_PAGINAS);
      if (v.startsWith("pagina:")) return rutaRelativa(lang, lang, `pagina-${v.slice(7)}`);
      if (v.startsWith("#")) return `index.html${v}`;
      return v;
    },
  });
}
const MENU = menuPanelCrudo !== undefined ? paginas.validarMenu(menuPanelCrudo, IDS_PAGINAS, IDIOMAS) : null;
// Menú del móvil: solo si hay algo más que el menú de siempre (así, sin configuración, la web no cambia)
const MENU_MOVIL = MENU !== null || IDS_PAGINAS.size > 0;

function variablesNavegacion(lang, id) {
  const enPortada = id === "index";
  const enlaces = paginas.enlacesMenu(MENU || paginas.MENU_ORIGINAL, {
    lang, enPortada,
    texto: (clave) => textoHtml(lang, clave),
    rutaPagina: (idPagina) => rutaRelativa(lang, lang, `pagina-${idPagina}`),
  });
  const aria = sinEtiquetas(textos[lang]["nav.aria"]);
  const movil = MENU_MOVIL
    ? paginas.htmlMenuMovil(enlaces, { abrir: sinEtiquetas(textos[lang]["nav.menu"]), cerrar: sinEtiquetas(textos[lang]["nav.cerrarMenu"]), aria })
    : { boton: "", panel: "" };
  return {
    enlaceInicio: enPortada ? "#inicio" : config.paginas.index.archivos[lang],
    anclas: enPortada ? "" : "index.html",
    menu: paginas.htmlMenuEscritorio(enlaces, aria),
    menuMovilBoton: movil.boton,
    menuMovilPanel: movil.panel,
    scriptMenu: MENU_MOVIL ? `\n  <script src="${subir(lang)}js/menu.js" defer></script>` : "",
    claseHtml: PARALLAX ? ' class="parallax"' : "",
  };
}

function variablesFormulario(lang) {
  if (FORMULARIO_ACTIVO) {
    return {
      formCerrado: "false", formDisabled: "", formClaseCerrado: "", formAviso: "",
      formCaptcha: String(CAPTCHA_ACTIVO),
      formCaptchaOculto: CAPTCHA_ACTIVO ? "" : ' style="display:none"', // sin captcha: ni widget ni hueco
    };
  }
  const aviso = textos[lang]["form.closed"];
  if (!aviso) throw new Error(`Falta el texto «form.closed» en ${lang}`);
  return {
    formCerrado: "true",
    formCaptcha: "false",
    formDisabled: "disabled",
    formClaseCerrado: " opacity-50 select-none",
    formCaptchaOculto: ' style="display:none"', // sin captcha: que no quede su hueco
    formAviso: `<p class="flex items-start gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-surface" role="note"><span class="material-symbols-outlined text-light-primary shrink-0" aria-hidden="true">lock</span><span>${textoHtml(lang, "form.closed")}</span></p>`,
  };
}

fs.mkdirSync(DIST, { recursive: true });
for (const entrada of fs.readdirSync(DIST)) fs.rmSync(path.join(DIST, entrada), { recursive: true, force: true });
let generadas = 0;

for (const [id, pagina] of Object.entries(config.paginas)) {
  // Lo que depende de una herramienta desactivada (p. ej. los botones de reseñas) se quita antes de rellenar
  // {{parte:cabecera}} y {{parte:pie}}: piezas compartidas por la portada y las páginas propias
  const plantilla = filtrarHerramientas(
    paginas.incluirPartes(fs.readFileSync(path.join(SRC, "plantillas", pagina.plantilla), "utf8"), path.join(SRC, "plantillas", "partes")),
    pagina.plantilla);
  for (const lang of IDIOMAS) {
    const contenido = pagina.contenido
      ? filtrarHerramientas(fs.readFileSync(path.join(SRC, "legal", lang, pagina.contenido), "utf8").replace(/\s+$/, ""), `legal/${lang}/${pagina.contenido}`)
      : "";
    const variables = {
      lang,
      raiz: subir(lang),
      tema: bloqueTema(subir(lang)),
      precargaTitulos: precargaTitulos(subir(lang)),
      selectorIdioma: selectorIdioma(lang, id),
      avisoIdioma: avisoIdioma(lang, id),
      seo: bloqueSeo(lang, id),
      jsonld: jsonLd(lang, id),
      titulo: textoHtml(lang, `${id}.title` in textos[lang] ? `${id}.title` : "meta.title"),
      contenido,
      textosJs: textosJs(lang),
      hcaptchaSitekey: escaparAttr(config.hcaptchaSitekey || ""),
      urlContratar: escaparAttr(config.urlContratar || ""),
      logo64: escaparAttr(urlMedio("media.logo", "64", `${subir(lang)}img/logo-64.png`)),
      logo192: escaparAttr(urlMedio("media.logo", "192", `${subir(lang)}img/logo-192.png`)),
      videoPromo: bloqueVideo(lang),
      urlResenas: escaparAttr(urlResenas("reviews")),
      urlEscribirResena: escaparAttr(urlResenas("writereview")),
      ...variablesNavegacion(lang, id),
      ...variablesFormulario(lang),
      // Páginas propias: su título, su descripción y su contenido (sustituyen a los de la web)
      ...(pagina.propia ? {
        titulo: escaparHtml(textoPaginaCrudo(pagina.propia.id, lang, "titulo")),
        descripcion: escaparHtml(textoPaginaCrudo(pagina.propia.id, lang, "descripcion") || sinEtiquetas(textos[lang]["meta.desc"])),
        contenidoPagina: contenidoPaginaPropia(pagina.propia, lang),
      } : {}),
    };
    const origen = `${pagina.plantilla}${pagina.contenido ? " + legal/" + lang + "/" + pagina.contenido : ""}`;
    const html = conVersion(rellenar(plantilla, lang, variables, origen));
    const destino = path.join(DIST, carpeta(lang), pagina.archivos[lang]);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, html);
    generadas++;
  }
}

// Recursos estáticos
for (const dir of ["css", "js", "fuentes", "img", "video"]) fs.cpSync(path.join(RAIZ, dir), path.join(DIST, dir), { recursive: true });
if (!MENU_MOVIL) fs.rmSync(path.join(DIST, "js", "menu.js"), { force: true }); // sin menú móvil no se usa
// Parte de servidor (formulario en PHP y .htaccess): sin claves, que van en el .env del VPS
fs.cpSync(path.join(RAIZ, "servidor"), DIST, { recursive: true });
// Ajustes para el servidor (contacto.php). Archivo oculto: Nginx no sirve los que empiezan por punto
fs.writeFileSync(path.join(DIST, "api", ".ajustes.json"), JSON.stringify({ formulario: FORMULARIO_ACTIVO, captcha: CAPTCHA_ACTIVO }) + "\n");
// Los navegadores piden /favicon.ico en la raíz aunque no se enlace
fs.copyFileSync(path.join(RAIZ, "img", "favicon.ico"), path.join(DIST, "favicon.ico"));

// Manifiesto web (icono al añadir la web a la pantalla de inicio del móvil)
fs.writeFileSync(path.join(DIST, "site.webmanifest"), JSON.stringify({
  name: "Kraken Components",
  short_name: "Kraken",
  description: sinEtiquetas(textos[PRINCIPAL]["meta.desc"]),
  lang: PRINCIPAL,
  start_url: "./",
  display: "browser",
  background_color: "#ffffff",
  theme_color: COLOR_TEMA,
  icons: [
    { src: "img/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "img/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "img/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
}, null, 2) + "\n");

// sitemap.xml con las versiones de cada idioma enlazadas entre sí
const hoy = new Date().toISOString().slice(0, 10);
const urls = Object.entries(config.paginas).filter(([, p]) => p.indexable).flatMap(([id]) =>
  IDIOMAS.map((lang) => [
    "  <url>",
    `    <loc>${urlAbsoluta(lang, id)}</loc>`,
    `    <lastmod>${hoy}</lastmod>`,
    ...IDIOMAS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${urlAbsoluta(l, id)}"/>`),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${urlAbsoluta(PRINCIPAL, id)}"/>`,
    "  </url>",
  ].join("\n")));
fs.writeFileSync(path.join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${config.dominio}/sitemap.xml\n`);

console.log(`✓ ${generadas} páginas generadas en dist/ (${IDIOMAS.join(", ")})`);
if (config.hcaptchaSitekey === "10000000-ffff-ffff-ffff-000000000001") console.warn("! hCaptcha usa la clave de pruebas: pon la tuya en src/config.js (hcaptchaSitekey) antes de publicar.");
if (config.dominio.includes("tudominio")) console.warn("! Recuerda cambiar «dominio» en src/config.js por el dominio real antes de publicar.");
