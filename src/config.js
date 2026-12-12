/* =========================================================
   CONFIGURACIÓN DE LA WEB BILINGÜE
   - dominio: URL pública, sin barra final. Se usa en canonical,
     hreflang, Open Graph, datos estructurados y sitemap.xml.
   - idiomas: el primero va en la raíz (/) y es el de por defecto;
     el resto en su carpeta (/fr/…).
   - paginas: nombre del archivo de cada página en cada idioma.
   ========================================================= */
module.exports = {
  // CAMBIAR antes de publicar por el dominio real (p. ej. "https://www.krakencomponents.com")
  dominio: "https://www.tudominio.com",

  // Color de la barra del navegador en móviles
  colorTema: "#0d1b26",

  idiomas: {
    es: { nombre: "Español", locale: "es_ES" },
    fr: { nombre: "Français", locale: "fr_FR" },
  },

  paginas: {
    // indexable: aparece en Google (canonical, hreflang y sitemap)
    index: {
      plantilla: "index.html", indexable: true,
      archivos: { es: "index.html", fr: "index.html" },
    },
    // Páginas legales: «noindex»; su contenido está en src/legal/<idioma>/
    privacidad: {
      plantilla: "legal.html", contenido: "privacidad.html",
      archivos: { es: "privacidad.html", fr: "confidentialite.html" },
    },
    cookies: {
      plantilla: "legal.html", contenido: "cookies.html",
      archivos: { es: "cookies.html", fr: "cookies.html" },
    },
    aviso: {
      plantilla: "legal.html", contenido: "aviso.html",
      archivos: { es: "aviso-legal.html", fr: "mentions-legales.html" },
    },
  },
};
