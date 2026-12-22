/* =========================================================
   FORMULARIO DE CONTACTO
   Envía los datos a nuestro servidor (api/contacto.php, ruta en
   el atributo data-endpoint del formulario). Allí se comprueba
   el captcha y se manda el correo por SMTP. Aquí no hay ninguna
   clave: las secretas están en el .env del servidor.
   ========================================================= */

(function () {
  "use strict";

  const idioma = document.documentElement.lang || "es";
  const TEXTOS = JSON.parse(document.getElementById("textos")?.textContent || "{}");
  const t = (clave) => TEXTOS[clave] ?? "";

  const form = document.getElementById("contactForm");
  if (!form) return;
  // Formulario desactivado (src/config.js → formularioContacto): ni envío ni captcha
  if (form.dataset.cerrado === "true") return;
  // hCaptcha desactivado en el back-office: ni se carga ni se pide (quedan el campo trampa y el tiempo mínimo)
  const conCaptcha = form.dataset.captcha !== "false";
  const boton = document.getElementById("contactBtn");
  const estadoEl = document.getElementById("contactStatus");
  const radiosTipo = [...form.querySelectorAll('input[name="tipo"]')];

  function estado(msg, tipo = "") {
    estadoEl.textContent = msg;
    estadoEl.className = "form-estado " + tipo;
  }

  /* ----- Identificación fiscal: CIF/NIF/NIE (España) o SIREN/SIRET (Francia) -----
     Misma regla que servidor/api/identificacion.php (la que cuenta es la del servidor). */
  function luhn(cifras) {
    let suma = 0;
    [...cifras].reverse().forEach((c, i) => {
      let n = Number(c) * (i % 2 === 1 ? 2 : 1);
      suma += n > 9 ? n - 9 : n;
    });
    return suma % 10 === 0;
  }

  function identificacionValida(entrada) {
    let v = String(entrada).replace(/[\s.\-/]/g, "").toUpperCase();
    if (!v || v.length > 20) return false;
    v = v.replace(/^ES([0-9A-Z]\d{7}[0-9A-Z])$/, "$1").replace(/^FR[0-9A-Z]{2}(\d{9})$/, "$1");

    if (/^\d{9}$/.test(v)) return luhn(v); // SIREN
    if (/^\d{14}$/.test(v)) {
      // SIRET; los de La Poste (SIREN 356000000) usan la suma de cifras múltiplo de 5
      return v.startsWith("356000000") ? [...v].reduce((s, c) => s + Number(c), 0) % 5 === 0 : luhn(v);
    }
    const LETRAS = "TRWAGMYFPDXBNJZSQVHLCKE";
    let m = v.match(/^(\d{8})([A-Z])$/); // DNI
    if (m) return LETRAS[Number(m[1]) % 23] === m[2];
    m = v.match(/^([XYZ])(\d{7})([A-Z])$/); // NIE
    if (m) return LETRAS[Number("XYZ".indexOf(m[1]) + m[2]) % 23] === m[3];
    m = v.match(/^([ABCDEFGHJKLMNPQRSUVW])(\d{7})([0-9A-J])$/); // CIF
    if (m) {
      let suma = 0;
      [...m[2]].forEach((c, i) => {
        const n = Number(c);
        suma += i % 2 === 0 ? Math.floor((n * 2) / 10) + ((n * 2) % 10) : n;
      });
      const control = (10 - (suma % 10)) % 10;
      const letra = "JABCDEFGHI"[control];
      if ("PQRSWNKLM".includes(m[1])) return m[3] === letra;
      if ("ABEH".includes(m[1])) return m[3] === String(control);
      return m[3] === letra || m[3] === String(control);
    }
    return false;
  }

  const campoId = document.getElementById("identificacion");
  const comprobarIdentificacion = () => {
    if (!campoId) return;
    const v = campoId.value.trim();
    campoId.setCustomValidity(v && !identificacionValida(v) ? t("msg.taxId") : "");
  };
  campoId?.addEventListener("input", comprobarIdentificacion);

  /* ----- Configuración de la demo (solo con «Solicitar demo») -----
     Lo que el plan no incluye no se puede elegir (mismo reparto de fábrica que la aplicación):
     el fichaje automático es de Tiburón en adelante y los turnos, solo de Kraken.
     El servidor vuelve a comprobarlo (api/contacto.php). */
  const perfil = document.getElementById("demoPerfil");
  const campoDemo = (nombre) => form.elements.namedItem(nombre);
  const PERMITE = {
    plancton: { auto: false, turnos: false },
    tiburon: { auto: true, turnos: false },
    kraken: { auto: true, turnos: true },
  };

  /** Si la opción elegida queda desactivada, pasa a la primera que esté disponible. */
  function desactivarOpcion(select, valor, desactivar) {
    const opcion = [...select.options].find((o) => o.value === valor);
    if (!opcion) return;
    opcion.disabled = desactivar;
    if (desactivar && select.value === valor) {
      select.value = [...select.options].find((o) => !o.disabled)?.value ?? "";
    }
  }

  function actualizarDemo() {
    if (!perfil) return;
    const esDemo = radiosTipo.find((r) => r.checked)?.dataset.clave === "demo";
    // Oculto y desactivado: así no se envía con otro tipo de consulta
    perfil.hidden = !esDemo;
    perfil.disabled = !esDemo;

    const permite = PERMITE[campoDemo("demo_plan").value] ?? PERMITE.kraken;
    desactivarOpcion(campoDemo("demo_fichaje"), "auto", !permite.auto);
    desactivarOpcion(campoDemo("demo_planificacion"), "shifts", !permite.turnos);

    // «Texto libre»: se pide la palabra con la que llamáis a los trabajos
    const libre = campoDemo("demo_trabajos").value === "libre";
    const cajaLibre = document.getElementById("demoTrabajosLibre");
    cajaLibre.hidden = !libre;
    campoDemo("demo_trabajos_libre").disabled = !libre;
    campoDemo("demo_trabajos_libre").required = libre && esDemo;
  }

  radiosTipo.forEach((r) => r.addEventListener("change", actualizarDemo));
  perfil?.addEventListener("change", actualizarDemo);
  actualizarDemo();

  // Los enlaces con data-tipo («Solicitar demo»…) marcan el tipo de consulta
  document.querySelectorAll("a[data-tipo]").forEach((enlace) => {
    enlace.addEventListener("click", () => {
      const radio = radiosTipo.find((r) => r.dataset.clave === enlace.dataset.tipo);
      if (radio) radio.checked = true;
      actualizarDemo();
      window.Consentimiento?.evento("clic_cta", { tipo_mensaje: enlace.dataset.tipo });
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Validación nativa del navegador (mensajes en el idioma del navegador)
    comprobarIdentificacion();
    if (!form.checkValidity()) {
      estado(t(campoId && !campoId.validity.valid && campoId.value.trim() ? "msg.taxId" : "msg.invalid"), "error");
      form.reportValidity();
      return;
    }

    // Antispam: tiempo mínimo desde que se cargó la página y captcha resuelto
    if (!Antispam.tiempoValido()) { estado(t("msg.tooFast"), "error"); return; }
    let tokenCaptcha = "";
    if (conCaptcha) {
      if (!Antispam.disponible()) { estado(t("msg.captchaLoad"), "error"); return; }
      tokenCaptcha = Antispam.token();
      if (!tokenCaptcha) { estado(t("msg.captcha"), "error"); return; }
    }

    // El servidor arma el asunto, guarda la hora de aceptación de la privacidad y envía el correo
    const datos = Object.fromEntries(new FormData(form));
    if (conCaptcha) datos["h-captcha-response"] = tokenCaptcha;
    if (!datos.trabajadores) delete datos.trabajadores;

    boton.disabled = true;
    boton.textContent = t("msg.sending");
    estado("");

    try {
      const res = await fetch(form.dataset.endpoint || "api/contacto.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(datos),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        estado(t("msg.ok"), "ok");
        // Estadística: contacto enviado (solo llega a Analytics si se aceptaron las cookies)
        window.Consentimiento?.evento("generate_lead", { tipo_mensaje: datos.tipo, idioma });
        form.reset();
        actualizarDemo(); // vuelve a la configuración de demo por defecto
      } else {
        // Mensaje según lo que responda el servidor (captcha, demasiados envíos, datos no válidos…)
        const porCodigo = { captcha: "msg.captcha", rate: "msg.rate", invalid: "msg.invalid", taxid: "msg.taxId" };
        estado(t(porCodigo[json.code] || "msg.error"), "error");
      }
    } catch {
      estado(t("msg.net"), "error");
    } finally {
      if (conCaptcha) Antispam.reiniciar(); // cada token del captcha solo sirve una vez
      boton.disabled = false;
      boton.textContent = t("form.send");
    }
  });

  // Año automático en el pie
  const anio = document.getElementById("year");
  if (anio) anio.textContent = new Date().getFullYear();

  // El captcha se carga al acercarse al formulario (no retrasa la carga de la página)
  let captchaIniciado = false;
  const iniciarCaptcha = () => {
    if (captchaIniciado || !conCaptcha) return;
    captchaIniciado = true;
    Antispam.iniciar("captcha", { idioma, tema: "light" });
  };
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) { iniciarCaptcha(); obs.disconnect(); }
    }, { rootMargin: "600px" });
    obs.observe(form);
  } else {
    iniciarCaptcha();
  }
  form.addEventListener("focusin", iniciarCaptcha, { once: true });
})();
