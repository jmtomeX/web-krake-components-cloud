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
  // Para probar en local se puede usar la de pruebas oficial: 10000000-ffff-ffff-ffff-000000000001
  hcaptchaSitekey: "d69e7bca-cc88-4348-a5ac-18a46fa49c7c",

  // Página de contratación de la aplicación (portal de suscripciones con Stripe). Botón «Contratar» de la cabecera y la portada.
  urlContratar: "https://app.kraken-components.cloud/contratar",

  // Formulario de contacto y hCaptcha: valores de RESPALDO. Mandan los interruptores del back-office
  // («Contacto y formulario»), que llegan con el contenido publicado.
  //   formularioContacto: false → campos y botón deshabilitados, aviso «no disponible» y sin hCaptcha.
  //   captcha: false → el formulario funciona sin hCaptcha (solo campo trampa, límite por IP y origen).
  // build.js deja los dos en dist/api/.ajustes.json para que el servidor (contacto.php) haga lo mismo.
  // FORMULARIO_ACTIVO=false en el .env del VPS cierra el formulario aunque aquí o en el panel esté activo.
  formularioContacto: false,
  captcha: true,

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
