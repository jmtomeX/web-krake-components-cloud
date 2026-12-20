/* =========================================================
   CONFIGURACIÓN DE TAILWIND
   Paleta y tipografías de Kraken Components (las mismas de
   D:\KRAKEN-Components\web y de la aplicación):
     - Turquesa Kraken  #00a3a3  (acento)
     - Turquesa oscuro  #007f80  (botones con texto blanco)
     - Turquesa claro   #2ee6d6  (acento sobre fondos oscuros)
     - Azul profundo    #0d1b26  (color principal) / #06131c
     - Anton (títulos) e Inter (texto), servidas desde /fuentes
   Desde el panel de diseño, colores y familias son variables CSS:
   la paleta original está en herramientas/tema.js (TONOS_KRAKEN).
   Los nombres de los tokens (light-*, dark-*) se mantienen del
   diseño original para no tocar el marcado.
   ========================================================= */
const { TONOS_TAILWIND } = require("./herramientas/tema.js");

module.exports = {
  content: [
    "./src/plantillas/**/*.html",
    "./src/legal/**/*.html",
    "./src/textos/**/*.js",
    "./js/**/*.js",
    "./build.js",
    "./herramientas/paginas.js", // clases de las páginas propias y del menú móvil
  ],
  theme: {
    extend: {
      // Colores en variables CSS (--c-<tono>: R G B) que build.js rellena con el diseño publicado
      // (herramientas/tema.js). «<alpha-value>» mantiene los modificadores de opacidad (bg-x/75).
      colors: Object.fromEntries(TONOS_TAILWIND.map((n) => [n, `rgb(var(--c-${n}) / <alpha-value>)`])),
      borderRadius: {
        sm: "4px",
        DEFAULT: "8px",
        md: "12px",
        lg: "18px",
        xl: "24px",
        full: "9999px",
      },
      spacing: {
        "gutter-xs": "4px",
        "gutter-sm": "8px",
        "gutter-md": "16px",
        "gutter-lg": "24px",
        "gutter-xl": "32px",
        "section-sm": "48px",
        "section-lg": "80px",
        "page-margin": "24px",
      },
      // Familias en variables: --f-titulos y --f-texto las pone build.js según el diseño (Anton e Inter por defecto)
      fontFamily: {
        display: ["var(--f-titulos)"],
        headline: ["var(--f-texto)"],
        title: ["var(--f-texto)"],
        body: ["var(--f-texto)"],
        label: ["var(--f-texto)"],
        mono: ["ui-monospace", "\"Cascadia Mono\"", "Consolas", "\"SF Mono\"", "Menlo", "monospace"],
      },
      fontSize: {
        // Los títulos «display» usan el peso de su fuente (--f-titulos-peso: 400 en Anton, que solo tiene ese)
        "display-lg": ["58px", { lineHeight: "1.02", letterSpacing: "0.01em", fontWeight: "var(--f-titulos-peso)" }],
        "display-lg-mobile": ["38px", { lineHeight: "1.05", letterSpacing: "0.01em", fontWeight: "var(--f-titulos-peso)" }],
        "display-md": ["44px", { lineHeight: "1.05", letterSpacing: "0.01em", fontWeight: "var(--f-titulos-peso)" }],
        "display-md-mobile": ["32px", { lineHeight: "1.08", letterSpacing: "0.01em", fontWeight: "var(--f-titulos-peso)" }],
        "headline-lg": ["32px", { lineHeight: "38px", letterSpacing: "-0.5px", fontWeight: "700" }],
        "headline-md": ["24px", { lineHeight: "30px", letterSpacing: "-0.25px", fontWeight: "700" }],
        "title-lg": ["20px", { lineHeight: "28px", fontWeight: "600" }],
        "title-md": ["16px", { lineHeight: "24px", fontWeight: "600" }],
        "body-lg": ["18px", { lineHeight: "28px", fontWeight: "400" }],
        "body-md": ["15px", { lineHeight: "22px", fontWeight: "400" }],
        "body-sm": ["13px", { lineHeight: "18px", fontWeight: "400" }],
        "label-lg": ["14px", { lineHeight: "20px", letterSpacing: "0.1px", fontWeight: "600" }],
        "label-md": ["13px", { lineHeight: "18px", letterSpacing: "0.25px", fontWeight: "500" }],
        "label-sm": ["12px", { lineHeight: "16px", letterSpacing: "0.25px", fontWeight: "500" }],
        "mono-md": ["14px", { lineHeight: "20px", fontWeight: "500" }],
        "mono-sm": ["12px", { lineHeight: "16px", fontWeight: "500" }],
      },
      transitionDuration: {
        "state-change": "120ms",
        "surface-enter": "240ms",
      },
      transitionTimingFunction: {
        "state-change": "ease-out",
        "surface-enter": "cubic-bezier(0.2, 0, 0, 1)",
      },
    },
  },
  plugins: [require("@tailwindcss/forms")],
};
