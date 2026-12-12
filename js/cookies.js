/* =========================================================
   COOKIES: consentimiento + Google Analytics 4
   - Muestra el aviso de cookies hasta que el visitante decide.
   - Google Analytics SOLO se carga si se aceptan las analíticas.
   - Rechazar es tan fácil como aceptar (directrices y recomendación de cookies de la CNIL).
   - La elección se guarda 6 meses (recomendación de la CNIL); después se vuelve a preguntar.
   - Las cookies de Google Analytics caducan a los 13 meses como máximo (CNIL).
   - El enlace «Configurar cookies» del pie permite cambiarla siempre.
   Se usa en todas las páginas de todos los idiomas (el idioma es el
   atributo lang de la página, que pone build.js).
   ========================================================= */
(function () {
  /* ===== CONFIGURACIÓN =====
     ID de medición de Google Analytics 4 (analytics.google.com →
     Administrar → Flujos de datos → Web). Tiene la forma G-XXXXXXXXXX. */
  const GA_ID = "G-XXXXXXXXXX";

  const NOMBRE_COOKIE = "kraken_consent";
  const VERSION = 2;           // súbela si cambias las categorías: se volverá a preguntar
  const DURACION_DIAS = 182;   // 6 meses: plazo recomendado por la CNIL para recordar la elección
  const GA_CADUCIDAD_SEG = 13 * 30 * 86400; // 13 meses: duración máxima de las cookies de medición según la CNIL

  /* ===== Textos en cada idioma ===== */
  const TEXTOS = {
    es: {
      titulo: "Usamos cookies",
      texto: 'Usamos cookies propias necesarias para que la web funcione y, si nos das permiso, cookies de análisis de Google Analytics para saber cómo nos encuentras: desde qué país o ciudad nos visitas, qué dispositivo usas y qué secciones te interesan. Más información en la <a href="{politica}">política de cookies</a>.',
      aceptar: "Aceptar todas",
      rechazar: "Rechazar todas",
      configurar: "Configurar",
      panelTitulo: "Configuración de cookies",
      panelTexto: 'Elige qué cookies permites. Puedes cambiar tu elección cuando quieras desde el enlace «Configurar cookies» del pie de página. <a href="{politica}">Política de cookies</a>.',
      necesariasTitulo: "Necesarias",
      necesariasTexto: "Guardan tu elección de cookies y permiten la protección antispam del formulario. Sin ellas la web no funciona correctamente.",
      siempre: "Siempre activas",
      analiticasTitulo: "Analíticas",
      analiticasTexto: "Google Analytics nos indica, de forma agregada, desde qué país, región o ciudad nos visitas, con qué dispositivo y navegador, cómo llegas a la web y qué secciones visitas. Nos ayuda a mejorarla.",
      guardar: "Guardar selección",
      cerrar: "Cerrar",
      pieConfig: "Configurar cookies",
      piePolitica: "Política de cookies",
      piePrivacidad: "Política de privacidad",
      pieAviso: "Aviso legal",
    },
    fr: {
      titulo: "Nous utilisons des cookies",
      texto: 'Nous utilisons des cookies propres nécessaires au fonctionnement du site et, avec votre accord, des cookies de mesure d\'audience Google Analytics pour savoir comment vous nous trouvez : depuis quel pays ou quelle ville vous nous rendez visite, quel appareil vous utilisez et quelles sections vous intéressent. Plus d\'informations dans la <a href="{politica}">politique de cookies</a>.',
      aceptar: "Tout accepter",
      rechazar: "Tout refuser",
      configurar: "Personnaliser",
      panelTitulo: "Paramètres des cookies",
      panelTexto: 'Choisissez les cookies que vous autorisez. Vous pouvez modifier votre choix à tout moment via le lien « Gérer les cookies » en bas de page. <a href="{politica}">Politique de cookies</a>.',
      necesariasTitulo: "Nécessaires",
      necesariasTexto: "Ils enregistrent votre choix de cookies et permettent la protection anti-spam du formulaire. Sans eux, le site ne fonctionne pas correctement.",
      siempre: "Toujours actifs",
      analiticasTitulo: "Mesure d'audience",
      analiticasTexto: "Google Analytics nous indique, de manière agrégée, depuis quel pays, quelle région ou quelle ville vous nous rendez visite, avec quel appareil et quel navigateur, comment vous arrivez sur le site et quelles sections vous consultez. Cela nous aide à l'améliorer.",
      guardar: "Enregistrer mes choix",
      cerrar: "Fermer",
      pieConfig: "Gérer les cookies",
      piePolitica: "Politique de cookies",
      piePrivacidad: "Politique de confidentialité",
      pieAviso: "Mentions légales",
    },
  };

  const idioma = () => (TEXTOS[document.documentElement.lang] ? document.documentElement.lang : "es");
  const tx = (clave) => TEXTOS[idioma()][clave] ?? TEXTOS.es[clave];
  // Enlace a la política de cookies del mismo idioma: se toma del pie de la página
  const urlPolitica = () => document.querySelector("a[data-cookies-politica]")?.getAttribute("href") || "cookies.html";

  /* ===== Guardar y leer la elección ===== */
  const esHttps = location.protocol === "https:";

  function leer() {
    let bruto = null;
    const par = document.cookie.split("; ").find((c) => c.startsWith(NOMBRE_COOKIE + "="));
    if (par) bruto = decodeURIComponent(par.slice(NOMBRE_COOKIE.length + 1));
    // Respaldo: abriendo el archivo en local (file://) el navegador no guarda cookies
    if (!bruto) { try { bruto = localStorage.getItem(NOMBRE_COOKIE); } catch { /* sin almacenamiento */ } }
    if (!bruto) return null;
    try {
      const datos = JSON.parse(bruto);
      const caducada = Date.now() - new Date(datos.fecha).getTime() > DURACION_DIAS * 864e5;
      return datos.v === VERSION && !caducada ? datos : null;
    } catch { return null; }
  }

  function guardar(analiticas) {
    const datos = { v: VERSION, analiticas: Boolean(analiticas), fecha: new Date().toISOString() };
    const valor = encodeURIComponent(JSON.stringify(datos));
    document.cookie = `${NOMBRE_COOKIE}=${valor}; max-age=${DURACION_DIAS * 86400}; path=/; SameSite=Lax${esHttps ? "; Secure" : ""}`;
    try { localStorage.setItem(NOMBRE_COOKIE, JSON.stringify(datos)); } catch { /* sin almacenamiento */ }
    return datos;
  }

  /* ===== Google Analytics 4 ===== */
  const gaConfigurado = /^G-[A-Z0-9]+$/.test(GA_ID) && GA_ID !== "G-XXXXXXXXXX";
  let gaCargado = false;

  function cargarGA() {
    if (!gaConfigurado) {
      console.info("[cookies] Analíticas aceptadas, pero falta el ID de Google Analytics (GA_ID en js/cookies.js).");
      return;
    }
    window[`ga-disable-${GA_ID}`] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    if (gaCargado) {
      gtag("consent", "update", { analytics_storage: "granted" });
      return;
    }
    // Modo de consentimiento v2: publicidad siempre denegada, analítica concedida
    gtag("consent", "default", {
      ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
      analytics_storage: "granted",
    });
    gtag("js", new Date());
    gtag("config", GA_ID, {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_expires: GA_CADUCIDAD_SEG,
      cookie_update: false, // no alargar la caducidad en cada visita
    });

    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
    document.head.appendChild(s);
    gaCargado = true;
  }

  function desactivarGA() {
    if (gaConfigurado) window[`ga-disable-${GA_ID}`] = true;
    if (window.gtag) gtag("consent", "update", { analytics_storage: "denied" });
    borrarCookiesGA();
  }

  // Elimina las cookies _ga, _ga_XXXX… en el dominio y en sus dominios padre
  function borrarCookiesGA() {
    const nombres = document.cookie.split(";")
      .map((c) => c.split("=")[0].trim())
      .filter((n) => n === "_ga" || n.startsWith("_ga_") || n === "_gid" || n === "_gat");
    const partes = location.hostname.split(".");
    const dominios = [""];
    for (let i = 0; i < partes.length - 1; i++) dominios.push("." + partes.slice(i).join("."));
    nombres.forEach((n) => dominios.forEach((d) => {
      document.cookie = `${n}=; max-age=0; path=/${d ? "; domain=" + d : ""}`;
    }));
  }

  let consentimiento = leer();

  function decidir(analiticas) {
    consentimiento = guardar(analiticas);
    if (analiticas) cargarGA(); else desactivarGA();
    ocultarBanner();
    document.dispatchEvent(new CustomEvent("consentimientocambiado", { detail: consentimiento }));
  }

  /* ===== Interfaz: aviso y panel de configuración ===== */
  const ICONO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9 3 3 0 0 0 3 3 3 3 0 0 0 3 3 3 3 0 0 0 3 3z"/><path d="M8.5 9.5h.01M10 15h.01M15 14.5h.01M7 13h.01"/></svg>';

  const banner = document.createElement("section");
  banner.className = "ck-banner";
  banner.setAttribute("aria-labelledby", "ck-titulo");
  banner.hidden = true;
  banner.innerHTML = `
    <div class="ck-banner__cabeza">
      <span class="ck-banner__icono">${ICONO}</span>
      <h2 id="ck-titulo" data-ck="titulo"></h2>
    </div>
    <p class="ck-banner__texto" data-ck="texto"></p>
    <div class="ck-banner__acciones">
      <button type="button" class="btn btn--outline" data-ck="configurar" data-accion="configurar"></button>
      <button type="button" class="btn" data-ck="rechazar" data-accion="rechazar"></button>
      <button type="button" class="btn" data-ck="aceptar" data-accion="aceptar"></button>
    </div>`;

  const panel = document.createElement("dialog");
  panel.className = "ck-panel";
  panel.setAttribute("aria-labelledby", "ck-panel-titulo");
  panel.innerHTML = `
    <div class="ck-panel__cabeza">
      <h2 id="ck-panel-titulo" data-ck="panelTitulo"></h2>
      <button type="button" class="ck-panel__cerrar" data-accion="cerrar" data-ck-attr="aria-label:cerrar">&times;</button>
    </div>
    <p class="ck-panel__texto" data-ck="panelTexto"></p>

    <div class="ck-cat">
      <div class="ck-cat__cabeza">
        <h3 data-ck="necesariasTitulo"></h3>
        <span class="ck-cat__siempre" data-ck="siempre"></span>
      </div>
      <p data-ck="necesariasTexto"></p>
    </div>

    <div class="ck-cat">
      <div class="ck-cat__cabeza">
        <h3 id="ck-analiticas-titulo" data-ck="analiticasTitulo"></h3>
        <label class="ck-switch">
          <input type="checkbox" id="ck-analiticas" aria-labelledby="ck-analiticas-titulo">
          <span class="ck-switch__pista" aria-hidden="true"></span>
        </label>
      </div>
      <p data-ck="analiticasTexto"></p>
    </div>

    <div class="ck-panel__acciones">
      <button type="button" class="btn btn--outline" data-ck="guardar" data-accion="guardar"></button>
      <button type="button" class="btn" data-ck="rechazar" data-accion="rechazar"></button>
      <button type="button" class="btn" data-ck="aceptar" data-accion="aceptar"></button>
    </div>`;

  document.body.append(banner, panel);
  const casillaAnaliticas = panel.querySelector("#ck-analiticas");

  // Pone los textos en el idioma actual (aviso, panel y enlaces del pie)
  function traducir() {
    document.querySelectorAll("[data-ck]").forEach((el) => {
      const texto = tx(el.dataset.ck);
      // Solo textos propios de este archivo: es seguro usar innerHTML
      if (texto.includes("<a")) el.innerHTML = texto.replaceAll("{politica}", urlPolitica());
      else el.textContent = texto;
    });
    document.querySelectorAll("[data-ck-attr]").forEach((el) => {
      const [attr, clave] = el.dataset.ckAttr.split(":");
      el.setAttribute(attr, tx(clave));
    });
  }

  function mostrarBanner() { banner.hidden = false; }
  function ocultarBanner() { banner.hidden = true; }

  function abrirConfiguracion() {
    casillaAnaliticas.checked = Boolean(consentimiento?.analiticas);
    if (typeof panel.showModal === "function") panel.showModal();
    else panel.setAttribute("open", "");
  }
  function cerrarPanel() {
    if (typeof panel.close === "function") panel.close();
    else panel.removeAttribute("open");
  }

  // Un solo manejador para todos los botones del aviso y del panel
  function alPulsar(e) {
    const accion = e.target.closest("[data-accion]")?.dataset.accion;
    if (!accion) return;
    if (accion === "aceptar") { decidir(true); cerrarPanel(); }
    if (accion === "rechazar") { decidir(false); cerrarPanel(); }
    if (accion === "guardar") { decidir(casillaAnaliticas.checked); cerrarPanel(); }
    if (accion === "configurar") abrirConfiguracion();
    if (accion === "cerrar") cerrarPanel();
  }
  banner.addEventListener("click", alPulsar);
  panel.addEventListener("click", (e) => {
    if (e.target === panel) cerrarPanel(); // clic fuera del cuadro
    else alPulsar(e);
  });

  // Enlaces o botones «Configurar cookies» en cualquier parte de la página
  document.addEventListener("click", (e) => {
    const disparador = e.target.closest("[data-cookies-config]");
    if (!disparador) return;
    e.preventDefault();
    abrirConfiguracion();
  });

  /* ===== Arranque ===== */
  traducir();
  if (consentimiento) {
    if (consentimiento.analiticas) cargarGA();
  } else {
    mostrarBanner();
  }

  /* ===== API pública para el resto de scripts ===== */
  window.Consentimiento = {
    abrirConfiguracion,
    estado: () => consentimiento,
    // Envía un evento a Google Analytics solo si hay consentimiento
    evento(nombre, parametros = {}) {
      if (consentimiento?.analiticas && gaConfigurado && window.gtag) gtag("event", nombre, parametros);
    },
  };
})();
