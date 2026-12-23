/* =========================================================
   DISEÑO DE PÁGINA: menú, páginas propias y piezas compartidas
   Lo usa build.js. Solo datos y cadenas de HTML (sin E/S salvo leer
   las piezas de src/plantillas/partes).
   - incluirPartes(): {{parte:cabecera}} → src/plantillas/partes/cabecera.html
   - MENU_ORIGINAL: el menú de siempre (6 anclas de la portada, textos nav.*)
   - enlacesMenu() + htmlMenuEscritorio(): el <nav> de la cabecera
   ========================================================= */
"use strict";

const fs = require("fs");
const path = require("path");

const escaparHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/\{/g, "&#123;");
const escaparAttr = (s) => String(s).replace(/&(?!\w+;|#\d+;)/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\{/g, "&#123;"); // «{» escapado: un texto no puede crear marcadores {{…}} en un atributo

/** Sustituye cada {{parte:nombre}} por el contenido de <dir>/<nombre>.html (sin el salto de línea final) */
function incluirPartes(plantilla, dir) {
  return plantilla.replace(/\{\{parte:([\w-]+)\}\}/g, (marca, nombre) => {
    const f = path.join(dir, `${nombre}.html`);
    if (!fs.existsSync(f)) throw new Error(`No existe la pieza ${marca} (${f})`);
    return fs.readFileSync(f, "utf8").replace(/\r?\n$/, "");
  });
}

// Menú original: anclas de la portada con sus textos de siempre (editables en «Cabecera y navegación»)
const MENU_ORIGINAL = ["fichaje", "planificacion", "programa", "obras", "excel", "contacto"]
  .map((id) => ({ tipo: "ancla", destino: `#${id}`, texto: `nav.${id}`, visible: true }));

/**
 * Elementos del menú → enlaces listos para pintar.
 *   ctx: { lang, enPortada, texto(clave) → HTML del texto, rutaPagina(id) → archivo de esa página en ese idioma }
 *   → [{ href, etiquetaHtml, externo }]  (solo los visibles)
 */
function enlacesMenu(items, ctx) {
  return items.filter((i) => i.visible !== false).map((i) => {
    const etiquetaHtml = i.texto ? ctx.texto(i.texto) : escaparHtml(i.etiquetas[ctx.lang]);
    let href = i.destino;
    if (i.tipo === "ancla") href = ctx.enPortada ? i.destino : `index.html${i.destino}`;
    if (i.tipo === "pagina") href = ctx.rutaPagina(Number(i.destino.slice(7)));
    return { href, etiquetaHtml, externo: i.tipo === "externo" };
  });
}

const CLASE_ENLACE = "font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change";

/** <nav> de la cabecera (escritorio, desde 1024 px). «ariaTexto»: texto simple de su aria-label */
function htmlMenuEscritorio(enlaces, ariaTexto) {
  const lineas = enlaces.map((e) =>
    `        <a href="${escaparAttr(e.href)}"${e.externo ? ' target="_blank" rel="noopener"' : ""} class="${CLASE_ENLACE}">${e.etiquetaHtml}</a>`);
  return [`<nav aria-label="${escaparAttr(ariaTexto)}" class="hidden lg:flex items-center gap-gutter-md">`, ...lineas, "      </nav>"].join("\n");
}

// ----- Validación (las mismas reglas que el panel: app/Cms/Paginas.php y Menu.php) -----

// Ruta de una página propia (sin «.html»): minúsculas, números y guiones sueltos
const RUTA = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// Nombres que ya usa la web (archivos y carpetas): una página no puede pisarlos
const RESERVADAS = new Set(["index", "privacidad", "cookies", "aviso-legal", "confidentialite", "mentions-legales", "condiciones-generales", "conditions-generales", "sitemap",
  "robots", "site", "favicon", "version", "fr", "api", "media", "css", "js", "fuentes", "img", "video"]);
const LIMITES = { paginas: 20, tarjetas: 12, menu: 12 };
// Enlaces permitidos: https, mailto, ancla de la portada o página propia (pagina:<id>)
// Sin { ni }: un enlace no puede llevar marcadores {{…}} (se expandirían al rellenar la plantilla)
const ENLACE = /^(https:\/\/[^\s"'<>`{}]+|mailto:[^\s"'<>`{}]+|#[a-z0-9-]+|pagina:\d+)$/;

/** Devuelve el enlace si es válido; si no, lanza un error */
function validarEnlace(valor, idsPaginas = new Set()) {
  if (typeof valor !== "string" || !ENLACE.test(valor)) throw new Error(`Enlace no válido: ${String(valor).slice(0, 80)}`);
  if (valor.startsWith("pagina:") && !idsPaginas.has(Number(valor.slice(7)))) throw new Error(`El enlace apunta a la página ${valor.slice(7)}, que no existe`);
  return valor;
}

/** Menú publicado desde el panel → elementos válidos. Cualquier cosa rara detiene la publicación. */
function validarMenu(menu, idsPaginas, idiomas) {
  if (!Array.isArray(menu)) throw new Error("Menú no válido");
  if (menu.length > LIMITES.menu) throw new Error(`El menú admite como mucho ${LIMITES.menu} enlaces`);
  return menu.map((i, n) => {
    const donde = `menú, enlace ${n + 1}`;
    if (!i || typeof i !== "object") throw new Error(`${donde}: no válido`);
    if (!["pagina", "ancla", "externo"].includes(i.tipo)) throw new Error(`${donde}: Tipo de enlace no válido (${String(i.tipo)})`);
    validarEnlace(i.destino, idsPaginas);
    const esperado = { pagina: /^pagina:/, ancla: /^#/, externo: /^(https:|mailto:)/ }[i.tipo];
    if (!esperado.test(i.destino)) throw new Error(`${donde}: Enlace no válido para el tipo ${i.tipo}`);
    const etiquetas = {};
    for (const l of idiomas) {
      const e = i.etiquetas && i.etiquetas[l];
      if (typeof e !== "string" || !e.trim() || e.length > 40) throw new Error(`${donde}: Etiqueta (${l}) vacía o de más de 40 caracteres`);
      etiquetas[l] = e.trim();
    }
    return { tipo: i.tipo, destino: i.destino, etiquetas, visible: i.visible !== false };
  });
}

// ----- Páginas propias -----
const PLANTILLAS = ["texto", "bloques", "texto-imagen"];

/** Páginas publicadas desde el panel → páginas válidas. Rutas raras, repetidas o reservadas detienen la publicación. */
function validarPaginas(lista, idiomas) {
  if (!Array.isArray(lista)) throw new Error("Páginas no válidas");
  if (lista.length > LIMITES.paginas) throw new Error(`Como mucho ${LIMITES.paginas} páginas propias`);
  const ids = new Set(), usadas = Object.fromEntries(idiomas.map((l) => [l, new Set()]));
  return lista.map((p) => {
    if (!p || !Number.isInteger(p.id) || p.id < 1 || ids.has(p.id)) throw new Error(`Página no válida: ${JSON.stringify(p).slice(0, 60)}`);
    ids.add(p.id);
    if (!PLANTILLAS.includes(p.plantilla)) throw new Error(`Página ${p.id}: Plantilla no válida (${String(p.plantilla)})`);
    const rutas = {};
    for (const l of idiomas) {
      const r = p.rutas && p.rutas[l];
      if (typeof r !== "string" || r.length > 60 || !RUTA.test(r)) throw new Error(`Página ${p.id}: Ruta no válida (${l}): ${String(r).slice(0, 60)}`);
      if (RESERVADAS.has(r)) throw new Error(`Página ${p.id}: la ruta «${r}» está reservada por la web`);
      if (usadas[l].has(r)) throw new Error(`Página ${p.id}: la ruta «${r}» está repetida (${l})`);
      usadas[l].add(r);
      rutas[l] = r;
    }
    const tarjetas = Array.isArray(p.tarjetas) ? p.tarjetas : [];
    if (tarjetas.length > LIMITES.tarjetas || tarjetas.some((n) => !Number.isInteger(n) || n < 1) || new Set(tarjetas).size !== tarjetas.length) {
      throw new Error(`Página ${p.id}: tarjetas no válidas (como mucho ${LIMITES.tarjetas})`);
    }
    return { id: p.id, plantilla: p.plantilla, rutas, tarjetas };
  });
}

// Rejilla de tarjetas: siempre 1 columna en el móvil y como mucho 2 en tableta
const COLUMNAS = { 1: "grid-cols-1", 2: "grid-cols-1 md:grid-cols-2", 3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" };

/**
 * <main> de una página propia.
 *   ctx: { texto(clave) → HTML seguro o "", medio(clave) → URL o null, enlace(clave) → href o null, columnas: "1"|"2"|"3" }
 *   (las claves son relativas a la página: "titulo", "tarjeta.2.texto"…)
 */
function htmlPagina(p, ctx) {
  const t = (k) => ctx.texto(k) || "";
  const imagen = (k, clases) => { const u = ctx.medio(k); return u ? `<img src="${escaparAttr(u)}" alt="" loading="lazy" class="${clases}" data-parallax>` : ""; };
  const partes = [];
  partes.push(`<main id="contenido">
    <section class="bg-light-surface-container-lowest border-b border-light-outline-variant py-section-lg">
      <div class="max-w-4xl mx-auto px-page-margin text-center flex flex-col items-center gap-gutter-lg">
        <h1 class="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">${t("titulo")}</h1>${t("entradilla") ? `
        <p class="font-body text-body-lg text-light-on-surface-variant max-w-2xl text-pretty">${t("entradilla")}</p>` : ""}
      </div>
    </section>`);

  let cuerpo = "";
  if (p.plantilla === "texto" && t("cuerpo")) {
    cuerpo = `<div class="max-w-3xl mx-auto legal__doc">${t("cuerpo")}</div>`;
  } else if (p.plantilla === "texto-imagen" && (t("cuerpo") || ctx.medio("imagen"))) {
    const img = imagen("imagen", "w-full h-full object-cover");
    cuerpo = img
      ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl items-center">
        <div class="rounded-lg overflow-hidden aspect-[4/3] bg-light-surface-container">${img}</div>
        <div class="legal__doc">${t("cuerpo")}</div>
      </div>`
      : `<div class="max-w-3xl mx-auto legal__doc">${t("cuerpo")}</div>`;
  } else if (p.plantilla === "bloques") {
    const tarjetas = p.tarjetas.map((n) => {
      const titulo = t(`tarjeta.${n}.titulo`), texto = t(`tarjeta.${n}.texto`), enlace = ctx.enlace(`tarjeta.${n}.enlace`);
      if (!titulo && !texto) return ""; // tarjeta vacía: no se muestra
      const img = imagen(`tarjeta.${n}.imagen`, "w-full h-full object-cover");
      const cabecera = titulo && enlace ? `<a href="${escaparAttr(enlace)}"${/^https:/.test(enlace) ? ' target="_blank" rel="noopener"' : ""} class="hover:text-light-primary">${titulo}</a>` : titulo;
      return `
        <li class="flex flex-col rounded-lg border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden">${img ? `
          <div class="aspect-video overflow-hidden bg-light-surface-container">${img}</div>` : ""}
          <div class="p-gutter-lg flex flex-col gap-gutter-sm">${cabecera ? `
            <h2 class="font-headline text-headline-md text-light-on-surface">${cabecera}</h2>` : ""}${texto ? `
            <div class="legal__doc text-light-on-surface-variant">${texto}</div>` : ""}
          </div>
        </li>`;
    }).join("");
    if (tarjetas) cuerpo = `<ul class="grid ${COLUMNAS[ctx.columnas]} gap-gutter-lg" role="list">${tarjetas}
      </ul>`;
  }
  if (cuerpo) partes.push(`
    <section class="bg-light-surface py-section-lg">
      <div class="max-w-7xl mx-auto px-page-margin">
      ${cuerpo}
      </div>
    </section>`);

  const boton = t("boton.texto"), destino = ctx.enlace("boton.enlace");
  if (boton && destino) partes.push(`
    <section class="bg-light-surface-container-low py-section-sm border-t border-light-outline-variant">
      <div class="max-w-7xl mx-auto px-page-margin flex justify-center">
        <a href="${escaparAttr(destino)}"${/^https:/.test(destino) ? ' target="_blank" rel="noopener"' : ""} class="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-inverse-surface transition-colors duration-state-change">${boton}</a>
      </div>
    </section>`);
  partes.push("\n  </main>");
  return partes.join("");
}

// ----- Menú del móvil (por debajo de 1024 px): botón ☰ en la cabecera y panel desplegable -----
const ICONO_MENU = '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path data-menu-icono="abrir" d="M4 7h16M4 12h16M4 17h16"/><path data-menu-icono="cerrar" d="M6 6l12 12M18 6L6 18" hidden/></svg>';

/** { boton, panel }: «textos» = { abrir, cerrar, aria } en texto simple */
function htmlMenuMovil(enlaces, textos) {
  const boton = `<button type="button" class="lg:hidden shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline-variant text-light-on-surface hover:text-light-primary hover:border-light-primary transition-colors duration-state-change" aria-expanded="false" aria-controls="menu-movil" aria-label="${escaparAttr(textos.abrir)}" data-menu-boton data-abrir="${escaparAttr(textos.abrir)}" data-cerrar="${escaparAttr(textos.cerrar)}">${ICONO_MENU}</button>`;
  const lineas = enlaces.map((e) =>
    `      <a href="${escaparAttr(e.href)}"${e.externo ? ' target="_blank" rel="noopener"' : ""} class="block py-3 border-b border-light-outline-variant last:border-b-0 font-label text-label-lg text-light-on-surface hover:text-light-primary">${e.etiquetaHtml}</a>`);
  const panel = [
    `<div id="menu-movil" class="lg:hidden border-t border-light-outline-variant bg-light-surface-container-lowest max-h-[70vh] overflow-y-auto" hidden>`,
    `    <nav aria-label="${escaparAttr(textos.aria)}" class="max-w-7xl mx-auto px-4 sm:px-page-margin py-gutter-xs">`,
    ...lineas,
    "    </nav>",
    "  </div>",
    "  ",
  ].join("\n");
  return { boton, panel };
}

module.exports = {
  incluirPartes, MENU_ORIGINAL, enlacesMenu, htmlMenuEscritorio, htmlMenuMovil, escaparHtml, escaparAttr,
  RUTA, RESERVADAS, LIMITES, ENLACE, PLANTILLAS, validarEnlace, validarMenu, validarPaginas, htmlPagina,
};
