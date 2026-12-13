/* =========================================================
   CONFIGURACIÓN DE TAILWIND
   Paleta y tipografías de Kraken Components (las mismas de
   D:\KRAKEN-Components\web y de la aplicación):
     - Turquesa Kraken  #00a3a3  (acento)
     - Turquesa oscuro  #007f80  (botones con texto blanco)
     - Turquesa claro   #2ee6d6  (acento sobre fondos oscuros)
     - Azul profundo    #0d1b26  (color principal) / #06131c
     - Anton (títulos) e Inter (texto), servidas desde /fuentes
   Los nombres de los tokens (light-*, dark-*) se mantienen del
   diseño original para no tocar el marcado.
   ========================================================= */
module.exports = {
  content: [
    "./src/plantillas/**/*.html",
    "./src/legal/**/*.html",
    "./src/textos/**/*.js",
    "./js/**/*.js",
    "./build.js",
  ],
  theme: {
    extend: {
      colors: {
        "kraken-teal": "#00A3A3",
        // ----- Modo claro (superficies de la web) -----
        "light-primary": "#007F80",
        "light-on-primary": "#FFFFFF",
        "light-primary-container": "#00999A",
        "light-on-primary-container": "#F2FFFE",
        "light-secondary": "#2F5F8F",
        "light-on-secondary": "#FFFFFF",
        "light-secondary-container": "#D6E6F7",
        "light-on-secondary-container": "#1E456D",
        "light-tertiary": "#B4572F",
        "light-on-tertiary": "#FFFFFF",
        "light-error": "#C92A2A",
        "light-on-error": "#FFFFFF",
        "light-error-container": "#FFE3E3",
        "light-on-error-container": "#8A1C1C",
        "light-background": "#F5F7F9",
        "light-on-background": "#0D1B26",
        "light-surface": "#F5F7F9",
        "light-surface-container-lowest": "#FFFFFF",
        "light-surface-container-low": "#EEF2F5",
        "light-surface-container": "#E8EDF0",
        "light-surface-container-high": "#E1E7EC",
        "light-surface-container-highest": "#D8E0E6",
        "light-on-surface": "#0D1B26",
        "light-surface-variant": "#E2F6F6",
        "light-on-surface-variant": "#4F5F6B",
        "light-outline": "#8796A1",
        "light-outline-variant": "#E1E7EC",
        "light-inverse-surface": "#0D1B26",
        "light-inverse-on-surface": "#EAF2F5",
        "light-inverse-primary": "#2EE6D6",
        "light-warning": "#904D00",
        "light-on-warning": "#FFFFFF",
        "light-warning-container": "#FFE8D2",
        "light-on-warning-container": "#5A2E00",
        "light-success": "#2B8A3E",
        "light-on-success": "#FFFFFF",
        "light-success-container": "#D3F9D8",
        "light-on-success-container": "#1B5E2A",
        // ----- Superficies oscuras (terminal, bandas) -----
        "dark-primary": "#2EE6D6",
        "dark-on-primary": "#06131C",
        "dark-primary-container": "#00A3A3",
        "dark-on-surface": "#EAF2F5",
        "dark-on-surface-variant": "#97A9B5",
        "dark-surface": "#071017",
        "dark-surface-container": "#122330",
        "dark-surface-container-high": "#1C2E3A",
        "dark-outline": "#4A5A63",
        "dark-outline-variant": "#1C2E3A",
      },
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
      fontFamily: {
        // Anton: títulos grandes en mayúsculas (como en la web de referencia)
        display: ['"Anton"', '"Arial Narrow"', "Impact", "sans-serif"],
        headline: ['"Inter"', "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
        title: ['"Inter"', "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
        body: ['"Inter"', "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
        label: ['"Inter"', "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
        mono: ["ui-monospace", '"Cascadia Mono"', "Consolas", '"SF Mono"', "Menlo", "monospace"],
      },
      fontSize: {
        // Anton solo tiene peso 400: los tamaños «display» no fuerzan negrita
        "display-lg": ["58px", { lineHeight: "1.02", letterSpacing: "0.01em", fontWeight: "400" }],
        "display-lg-mobile": ["38px", { lineHeight: "1.05", letterSpacing: "0.01em", fontWeight: "400" }],
        "display-md": ["44px", { lineHeight: "1.05", letterSpacing: "0.01em", fontWeight: "400" }],
        "display-md-mobile": ["32px", { lineHeight: "1.08", letterSpacing: "0.01em", fontWeight: "400" }],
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
