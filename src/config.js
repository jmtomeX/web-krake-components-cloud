/* =========================================================
   CONFIGURACIÓN DE LA WEB BILINGÜE
   - dominio: URL pública, sin barra final. Se usa en canonical,
     hreflang, Open Graph, datos estructurados y sitemap.xml.
   - idiomas: el primero va en la raíz (/) y es el de por defecto;
     el resto en su carpeta (/fr/…).
   - paginas: nombre del archivo de cada página en cada idioma.
   ========================================================= */
module.exports = {
  // Dominio público, sin barra final
  dominio: "https://kraken-components.cloud",

  // Color de la barra del navegador en móviles
  colorTema: "#0d1b26",

  // Clave de sitio de hCaptcha (PÚBLICA: va en la página). La secreta va solo en el .env del VPS.
  // La de abajo es la de pruebas oficial de hCaptcha: acepta siempre. Cámbiala por la tuya
  // (https://dashboard.hcaptcha.com) antes de publicar.
  hcaptchaSitekey: "10000000-ffff-ffff-ffff-000000000001",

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
