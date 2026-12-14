/* =========================================================
   ANTISPAM del formulario de contacto
   Tres capas:
   1) hCaptcha: lo verifica nuestro servidor (api/contacto.php) con la
      clave secreta del .env. La clave de sitio (pública) llega en el
      atributo data-sitekey del contenedor (src/config.js).
   2) Honeypot "botcheck": campo oculto que solo rellenan los bots
      (el servidor descarta esos envíos).
   3) Tiempo mínimo: un envío hecho a los pocos segundos de cargar
      la página suele ser un bot.
   ========================================================= */
(function () {
  const TIEMPO_MINIMO_MS = 4000;

  const inicio = Date.now();
  let contenedor = null;
  let widgetId = null;
  let config = { idioma: "es", tema: "light" };

  // Pinta (o vuelve a pintar) el widget con el idioma y el tema actuales
  function pintar() {
    if (!window.hcaptcha || !contenedor) return;
    if (widgetId !== null && typeof hcaptcha.remove === "function") {
      try { hcaptcha.remove(widgetId); } catch { /* ya eliminado */ }
    }
    contenedor.innerHTML = "";
    const hueco = document.createElement("div");
    contenedor.appendChild(hueco);
    widgetId = hcaptcha.render(hueco, {
      sitekey: contenedor.dataset.sitekey,
      hl: config.idioma,
      theme: config.tema,
    });
  }

  // Callback global que llama hCaptcha cuando su script termina de cargar
  window.alCargarHcaptcha = pintar;

  function cargarScript() {
    const s = document.createElement("script");
    s.src = "https://js.hcaptcha.com/1/api.js?render=explicit&recaptchacompat=off&onload=alCargarHcaptcha";
    s.async = true;
    s.defer = true;
    s.onerror = () => { contenedor?.classList.add("captcha--error"); };
    document.head.appendChild(s);
  }

  window.Antispam = {
    // contenedorId: elemento donde se mostrará el captcha
    iniciar(contenedorId, opciones = {}) {
      contenedor = document.getElementById(contenedorId);
      config = { ...config, ...opciones };
      cargarScript();
    },

    // Cambiar idioma o tema (vuelve a pintar el widget)
    actualizar(opciones = {}) {
      const nuevo = { ...config, ...opciones };
      if (nuevo.idioma === config.idioma && nuevo.tema === config.tema) return;
      config = nuevo;
      pintar();
    },

    // Respuesta del captcha ("" si aún no se ha resuelto o no ha cargado)
    token() {
      if (!window.hcaptcha || widgetId === null) return "";
      try { return hcaptcha.getResponse(widgetId) || ""; } catch { return ""; }
    },

    // Tras cada envío el token caduca: hay que reiniciar el widget
    reiniciar() {
      if (window.hcaptcha && widgetId !== null) {
        try { hcaptcha.reset(widgetId); } catch { /* sin widget */ }
      }
    },

    // ¿Ha pasado el tiempo mínimo desde que se cargó la página?
    tiempoValido() {
      return Date.now() - inicio >= TIEMPO_MINIMO_MS;
    },

    // ¿Ha cargado el captcha? (p. ej. bloqueado por un bloqueador de anuncios)
    disponible() {
      return Boolean(window.hcaptcha) && widgetId !== null;
    },
  };
})();
