/* =========================================================
   COOKIES: consentimiento + herramientas de analítica y publicidad
   - Herramientas: Google Analytics 4 y Microsoft Clarity (categoría «Analíticas»)
     y Meta Pixel (categoría «Publicidad»). Sus identificadores vienen del
     back-office (o de src/config.js): build.js los deja en <script id="analitica">.
   - Cada herramienta SOLO se carga si se acepta su categoría.
   - Si no hay ninguna herramienta configurada no hay nada que aceptar: no sale el aviso.
   - Rechazar es tan fácil como aceptar (directrices y recomendación de cookies de la CNIL).
   - La elección se guarda 6 meses (recomendación de la CNIL); después se vuelve a preguntar.
     También se vuelve a preguntar si cambian las herramientas configuradas.
   - Las cookies de medición caducan a los 13 meses como máximo (CNIL).
   - El enlace «Configurar cookies» del pie permite cambiarla siempre.
   Se usa en todas las páginas de todos los idiomas (el idioma es el
   atributo lang de la página, que pone build.js).
   ========================================================= */
(function () {
  /* ===== CONFIGURACIÓN ===== */
  // Identificadores publicados (build.js ya ha comprobado su formato; aquí se vuelve a comprobar)
  const ID = (() => {
    try { return JSON.parse(document.getElementById("analitica")?.textContent || "{}"); } catch { return {}; }
  })();
  const GA_ID = /^G-[A-Z0-9]{4,15}$/.test(ID.ga4 || "") ? ID.ga4 : "";
  const CLARITY_ID = /^[a-z0-9]{6,20}$/.test(ID.clarity || "") ? ID.clarity : "";
  const PIXEL_ID = /^[0-9]{10,20}$/.test(ID.metaPixel || "") ? ID.metaPixel : "";

  const HAY_ANALITICAS = Boolean(GA_ID || CLARITY_ID);
  const HAY_PUBLICIDAD = Boolean(PIXEL_ID);
  // Si cambia el conjunto de herramientas, la elección guardada deja de valer y se vuelve a preguntar
  const FIRMA = [GA_ID && "ga4", CLARITY_ID && "clarity", PIXEL_ID && "meta"].filter(Boolean).join(",");

  const NOMBRE_COOKIE = "kraken_consent";
  const VERSION = 3;           // súbela si cambias las categorías: se volverá a preguntar
  const DURACION_DIAS = 182;   // 6 meses: plazo recomendado por la CNIL para recordar la elección
  const GA_CADUCIDAD_SEG = 13 * 30 * 86400; // 13 meses: duración máxima de las cookies de medición según la CNIL

  /* ===== Textos en cada idioma ===== */
  const TEXTOS = {
    es: {
      titulo: "Usamos cookies",
      texto: 'Usamos cookies propias necesarias para que la web funcione y, si nos das permiso, otras para {fines}. Más información en la <a href="{politica}">política de cookies</a>.',
      finAnaliticas: "saber cómo nos encuentras y qué secciones te interesan",
      finPublicidad: "medir nuestros anuncios en Facebook e Instagram",
      y: " y para ",
      aceptar: "Aceptar todas",
      rechazar: "Rechazar todas",
      configurar: "Configurar",
      panelTitulo: "Configuración de cookies",
      panelTexto: 'Elige qué cookies permites. Puedes cambiar tu elección cuando quieras desde el enlace «Configurar cookies» del pie de página. <a href="{politica}">Política de cookies</a>.',
      necesariasTitulo: "Necesarias",
      necesariasTexto: "Guardan tu elección de cookies y permiten la protección antispam del formulario. Sin ellas la web no funciona correctamente.",
      siempre: "Siempre activas",
      analiticasTitulo: "Analíticas",
      analiticasGA: "Google Analytics nos indica, de forma agregada, desde qué país, región o ciudad nos visitas, con qué dispositivo y navegador, cómo llegas a la web y qué secciones visitas.",
      analiticasClarity: "Microsoft Clarity nos muestra, sin identificarte, cómo se usa la página (clics y desplazamiento) en mapas de calor y reproducciones de visitas; no ve lo que escribes en los formularios.",
      analiticasFin: "Nos ayuda a mejorar la web.",
      publicidadTitulo: "Publicidad",
      publicidadTexto: "El píxel de Meta nos dice si llegas desde nuestros anuncios en Facebook o Instagram, para medir su eficacia y mostrar anuncios a quienes ya nos han visitado. Meta puede relacionarlo con tu cuenta en esas redes.",
      guardar: "Guardar selección",
      cerrar: "Cerrar",
    },
    fr: {
      titulo: "Nous utilisons des cookies",
      texto: 'Nous utilisons des cookies propres nécessaires au fonctionnement du site et, avec votre accord, d\'autres cookies pour {fines}. Plus d\'informations dans la <a href="{politica}">politique de cookies</a>.',
      finAnaliticas: "savoir comment vous nous trouvez et quelles sections vous intéressent",
      finPublicidad: "mesurer nos publicités sur Facebook et Instagram",
      y: " et pour ",
      aceptar: "Tout accepter",
      rechazar: "Tout refuser",
      configurar: "Personnaliser",
      panelTitulo: "Paramètres des cookies",
      panelTexto: 'Choisissez les cookies que vous autorisez. Vous pouvez modifier votre choix à tout moment via le lien « Gérer les cookies » en bas de page. <a href="{politica}">Politique de cookies</a>.',
      necesariasTitulo: "Nécessaires",
      necesariasTexto: "Ils enregistrent votre choix de cookies et permettent la protection anti-spam du formulaire. Sans eux, le site ne fonctionne pas correctement.",
      siempre: "Toujours actifs",
      analiticasTitulo: "Mesure d'audience",
      analiticasGA: "Google Analytics nous indique, de manière agrégée, depuis quel pays, quelle région ou quelle ville vous nous rendez visite, avec quel appareil et quel navigateur, comment vous arrivez sur le site et quelles sections vous consultez.",
      analiticasClarity: "Microsoft Clarity nous montre, sans vous identifier, comment la page est utilisée (clics et défilement) sous forme de cartes de chaleur et de rediffusions de visites ; il ne voit pas ce que vous saisissez dans les formulaires.",
      analiticasFin: "Cela nous aide à améliorer le site.",
      publicidadTitulo: "Publicité",
      publicidadTexto: "Le pixel Meta nous indique si vous arrivez via nos publicités sur Facebook ou Instagram, afin d'en mesurer l'efficacité et de montrer des publicités aux personnes qui nous ont déjà rendu visite. Meta peut le relier à votre compte sur ces réseaux.",
      guardar: "Enregistrer mes choix",
      cerrar: "Fermer",
    },
  };

  const idioma = () => (TEXTOS[document.documentElement.lang] ? document.documentElement.lang : "es");
  const tx = (clave) => TEXTOS[idioma()][clave] ?? TEXTOS.es[clave];
  // Enlace a la política de cookies del mismo idioma: se toma del pie de la página
  const urlPolitica = () => document.querySelector("a[data-cookies-politica]")?.getAttribute("href") || "cookies.html";

  // Textos que dependen de las herramientas configuradas
  function textoCompuesto(clave) {
    if (clave === "texto") {
      const fines = [HAY_ANALITICAS && tx("finAnaliticas"), HAY_PUBLICIDAD && tx("finPublicidad")].filter(Boolean).join(tx("y"));
      return tx("texto").replace("{fines}", fines);
    }
    if (clave === "analiticasTexto") {
      return [GA_ID && tx("analiticasGA"), CLARITY_ID && tx("analiticasClarity"), tx("analiticasFin")].filter(Boolean).join(" ");
    }
    return tx(clave);
  }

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
      return datos.v === VERSION && datos.h === FIRMA && !caducada ? datos : null;
    } catch { return null; }
  }

  function guardar(analiticas, publicidad) {
    const datos = {
      v: VERSION, h: FIRMA,
      analiticas: HAY_ANALITICAS && Boolean(analiticas),
      publicidad: HAY_PUBLICIDAD && Boolean(publicidad),
      fecha: new Date().toISOString(),
    };
    const valor = encodeURIComponent(JSON.stringify(datos));
    document.cookie = `${NOMBRE_COOKIE}=${valor}; max-age=${DURACION_DIAS * 86400}; path=/; SameSite=Lax${esHttps ? "; Secure" : ""}`;
    try { localStorage.setItem(NOMBRE_COOKIE, JSON.stringify(datos)); } catch { /* sin almacenamiento */ }
    return datos;
  }

  // Inserta un script externo (siempre con un identificador ya comprobado)
  function cargarScript(src) {
    const s = document.createElement("script");
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  // Elimina cookies propias de una herramienta en el dominio y en sus dominios padre
  function borrarCookies(esDeLaHerramienta) {
    const nombres = document.cookie.split(";").map((c) => c.split("=")[0].trim()).filter(esDeLaHerramienta);
    const partes = location.hostname.split(".");
    const dominios = [""];
    for (let i = 0; i < partes.length - 1; i++) dominios.push("." + partes.slice(i).join("."));
    nombres.forEach((n) => dominios.forEach((d) => {
      document.cookie = `${n}=; max-age=0; path=/${d ? "; domain=" + d : ""}`;
    }));
  }

  /* ===== Google Analytics 4 ===== */
  let gaCargado = false;

  function cargarGA() {
    if (!GA_ID) return;
    window[`ga-disable-${GA_ID}`] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    if (gaCargado) {
      gtag("consent", "update", { analytics_storage: "granted" });
      return;
    }
    // Modo de consentimiento v2: publicidad de Google siempre denegada, analítica concedida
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
    cargarScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`);
    gaCargado = true;
  }

  function desactivarGA() {
    if (GA_ID) window[`ga-disable-${GA_ID}`] = true;
    if (window.gtag) gtag("consent", "update", { analytics_storage: "denied" });
    borrarCookies((n) => n === "_ga" || n.startsWith("_ga_") || n === "_gid" || n === "_gat");
  }

  /* ===== Microsoft Clarity ===== */
  let clarityCargado = false;

  function cargarClarity() {
    if (!CLARITY_ID) return;
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    if (!clarityCargado) {
      cargarScript(`https://www.clarity.ms/tag/${encodeURIComponent(CLARITY_ID)}`);
      clarityCargado = true;
    }
    window.clarity("consent"); // con consentimiento: Clarity puede usar sus cookies
  }

  function desactivarClarity() {
    if (window.clarity) window.clarity("consent", false); // Clarity deja de medir y borra sus cookies
    borrarCookies((n) => n === "_clck" || n === "_clsk");
  }

  /* ===== Meta Pixel ===== */
  let pixelCargado = false;

  function cargarPixel() {
    if (!PIXEL_ID) return;
    if (!window.fbq) {
      // Cola mínima de Meta: guarda las llamadas hasta que llega fbevents.js
      const fbq = window.fbq = function () { fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments); };
      if (!window._fbq) window._fbq = fbq;
      fbq.push = fbq; fbq.loaded = true; fbq.version = "2.0"; fbq.queue = [];
    }
    window.fbq("consent", "grant");
    if (!pixelCargado) {
      window.fbq("init", PIXEL_ID);
      window.fbq("track", "PageView");
      cargarScript("https://connect.facebook.net/en_US/fbevents.js");
      pixelCargado = true;
    }
  }

  function desactivarPixel() {
    if (window.fbq) window.fbq("consent", "revoke");
    borrarCookies((n) => n === "_fbp" || n === "_fbc");
  }

  function aplicar(c) {
    if (c?.analiticas) { cargarGA(); cargarClarity(); } else { desactivarGA(); desactivarClarity(); }
    if (c?.publicidad) cargarPixel(); else desactivarPixel();
  }

  let consentimiento = leer();

  function decidir(analiticas, publicidad) {
    consentimiento = guardar(analiticas, publicidad);
    aplicar(consentimiento);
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

  // Una categoría con interruptor (solo si tiene alguna herramienta configurada)
  const categoria = (id, hay) => `
    <div class="ck-cat"${hay ? "" : " hidden"}>
      <div class="ck-cat__cabeza">
        <h3 id="ck-${id}-titulo" data-ck="${id}Titulo"></h3>
        <label class="ck-switch">
          <input type="checkbox" id="ck-${id}" aria-labelledby="ck-${id}-titulo">
          <span class="ck-switch__pista" aria-hidden="true"></span>
        </label>
      </div>
      <p data-ck="${id}Texto"></p>
    </div>`;

  const HAY_ALGO = HAY_ANALITICAS || HAY_PUBLICIDAD;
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
    ${categoria("analiticas", HAY_ANALITICAS)}
    ${categoria("publicidad", HAY_PUBLICIDAD)}

    <div class="ck-panel__acciones">
      ${HAY_ALGO ? `<button type="button" class="btn btn--outline" data-ck="guardar" data-accion="guardar"></button>
      <button type="button" class="btn" data-ck="rechazar" data-accion="rechazar"></button>
      <button type="button" class="btn" data-ck="aceptar" data-accion="aceptar"></button>`
    : '<button type="button" class="btn" data-ck="cerrar" data-accion="cerrar"></button>'}
    </div>`;

  document.body.append(banner, panel);
  const casillaAnaliticas = panel.querySelector("#ck-analiticas");
  const casillaPublicidad = panel.querySelector("#ck-publicidad");

  // Pone los textos en el idioma actual (aviso y panel)
  function traducir() {
    document.querySelectorAll("[data-ck]").forEach((el) => {
      const texto = textoCompuesto(el.dataset.ck);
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
    casillaPublicidad.checked = Boolean(consentimiento?.publicidad);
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
    if (accion === "aceptar") { decidir(true, true); cerrarPanel(); }
    if (accion === "rechazar") { decidir(false, false); cerrarPanel(); }
    if (accion === "guardar") { decidir(casillaAnaliticas.checked, casillaPublicidad.checked); cerrarPanel(); }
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
  if (consentimiento) aplicar(consentimiento);
  else if (HAY_ALGO) mostrarBanner(); // sin herramientas solo hay cookies necesarias: nada que preguntar

  /* ===== API pública para el resto de scripts ===== */
  window.Consentimiento = {
    abrirConfiguracion,
    estado: () => consentimiento,
    // Envía un evento a Google Analytics solo si hay consentimiento
    evento(nombre, parametros = {}) {
      if (consentimiento?.analiticas && GA_ID && window.gtag) gtag("event", nombre, parametros);
    },
  };
})();
