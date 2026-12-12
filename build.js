/* =========================================================
   GENERADOR DE LA WEB BILINGÜE (español / francés)
   Uso:  npm run build   (compila el CSS y luego ejecuta esto)
         node build.js   (solo el HTML)

   Lee las plantillas (src/plantillas), los textos de cada idioma
   (src/textos) y el contenido legal (src/legal), y escribe la web
   final en dist/, lista para subir al servidor:

     dist/index.html, privacidad.html, aviso-legal.html   → español
     dist/fr/index.html, confidentialite.html…            → francés
     dist/css, dist/js, dist/fuentes, dist/img
     dist/sitemap.xml, robots.txt, site.webmanifest, favicon.ico

   No hay selector de idioma: cada página lleva un script mínimo
   que, si el navegador prefiere el otro idioma (es/fr), redirige
   a su versión. Los buscadores reciben las dos versiones enlazadas
   con hreflang.

   Marcadores en plantillas, textos y contenido legal:
     {{clave}}       texto del idioma (puede llevar HTML)
     {{attr:clave}}  texto escapado para usarlo dentro de un atributo
     {{url:pagina}}  enlace a otra página del mismo idioma (index, privacidad, aviso)
     {{lang}} {{raiz}} {{seo}} {{idiomaAuto}} {{titulo}} {{contenido}} {{textosJs}} {{jsonld}}
   Si falta un texto en algún idioma, el generador se detiene y lo indica.
   ========================================================= */
const fs = require("fs");
const path = require("path");

const RAIZ = __dirname;
const SRC = path.join(RAIZ, "src");
const DIST = path.join(RAIZ, "dist");
const config = require("./src/config.js");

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

const escaparAttr = (s) => String(s).replace(/&(?!\w+;|#\d+;)/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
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

// ----- Bloques generados -----

// Redirección automática según el idioma del navegador.
// Toma el primer idioma de la lista del navegador que sea es o fr.
// Si no hay ninguno (p. ej. inglés, o el robot de Google) no redirige:
// así cada versión se puede indexar y compartir por separado.
function idiomaAuto(lang, id) {
  const destinos = Object.fromEntries(IDIOMAS.filter((l) => l !== lang).map((l) => [l, rutaRelativa(lang, l, id)]));
  return `<script>(function(){var d=${JSON.stringify(destinos)},l=navigator.languages||[navigator.language||""];for(var i=0;i<l.length;i++){var c=String(l[i]).slice(0,2).toLowerCase();if(c==="${lang}")return;if(d[c]){location.replace(d[c]+location.hash);return}}})();</script>`;
}

function bloqueSeo(lang, id) {
  const pagina = config.paginas[id];
  const t = textos[lang];
  const comunes = [
    `<meta name="theme-color" content="${config.colorTema}">`,
    ...IDIOMAS.map((l) => `<link rel="alternate" hreflang="${l}" href="${urlAbsoluta(l, id)}">`),
    `<link rel="alternate" hreflang="x-default" href="${urlAbsoluta(PRINCIPAL, id)}">`,
  ];
  if (!pagina.indexable) return ['<meta name="robots" content="noindex, follow">', ...comunes].join("\n  ");
  const imagen = `${config.dominio}/img/og-imagen.png`;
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
      const valor = clave in variables ? variables[clave] : textos[lang][clave];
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
fs.mkdirSync(DIST, { recursive: true });
for (const entrada of fs.readdirSync(DIST)) fs.rmSync(path.join(DIST, entrada), { recursive: true, force: true });
let generadas = 0;

for (const [id, pagina] of Object.entries(config.paginas)) {
  const plantilla = fs.readFileSync(path.join(SRC, "plantillas", pagina.plantilla), "utf8");
  for (const lang of IDIOMAS) {
    const contenido = pagina.contenido
      ? fs.readFileSync(path.join(SRC, "legal", lang, pagina.contenido), "utf8").replace(/\s+$/, "")
      : "";
    const variables = {
      lang,
      raiz: subir(lang),
      idiomaAuto: idiomaAuto(lang, id),
      seo: bloqueSeo(lang, id),
      jsonld: jsonLd(lang, id),
      titulo: textos[lang][`${id}.title`] ?? textos[lang]["meta.title"],
      contenido,
      textosJs: textosJs(lang),
    };
    const origen = `${pagina.plantilla}${pagina.contenido ? " + legal/" + lang + "/" + pagina.contenido : ""}`;
    const html = rellenar(plantilla, lang, variables, origen);
    const destino = path.join(DIST, carpeta(lang), pagina.archivos[lang]);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, html);
    generadas++;
  }
}

// Recursos estáticos
for (const dir of ["css", "js", "fuentes", "img"]) fs.cpSync(path.join(RAIZ, dir), path.join(DIST, dir), { recursive: true });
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
  theme_color: config.colorTema,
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
if (config.dominio.includes("tudominio")) console.warn("! Recuerda cambiar «dominio» en src/config.js por el dominio real antes de publicar.");
