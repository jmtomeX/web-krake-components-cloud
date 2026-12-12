/* =========================================================
   FORMULARIO DE CONTACTO (envío con Web3Forms)

   CONFIGURACIÓN: pega aquí tu clave de Web3Forms (gratis en
   https://web3forms.com). Los mensajes llegarán al email con el
   que la crees. Activa también hCaptcha en su panel
   (app.web3forms.com) para que se verifique el captcha.
   ========================================================= */
const WEB3FORMS_KEY = "TU_ACCESS_KEY";

(function () {
  "use strict";

  const idioma = document.documentElement.lang || "es";
  const TEXTOS = JSON.parse(document.getElementById("textos")?.textContent || "{}");
  const t = (clave) => TEXTOS[clave] ?? "";

  const form = document.getElementById("contactForm");
  if (!form) return;
  const boton = document.getElementById("contactBtn");
  const estadoEl = document.getElementById("contactStatus");
  const radiosTipo = [...form.querySelectorAll('input[name="tipo"]')];

  function estado(msg, tipo = "") {
    estadoEl.textContent = msg;
    estadoEl.className = "form-estado " + tipo;
  }

  // Los enlaces con data-tipo («Solicitar demo»…) marcan el tipo de consulta
  document.querySelectorAll("a[data-tipo]").forEach((enlace) => {
    enlace.addEventListener("click", () => {
      const radio = radiosTipo.find((r) => r.dataset.clave === enlace.dataset.tipo);
      if (radio) radio.checked = true;
      window.Consentimiento?.evento("clic_cta", { tipo_mensaje: enlace.dataset.tipo });
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Validación nativa del navegador (mensajes en el idioma del navegador)
    if (!form.checkValidity()) {
      estado(t("msg.invalid"), "error");
      form.reportValidity();
      return;
    }
    if (!WEB3FORMS_KEY || WEB3FORMS_KEY === "TU_ACCESS_KEY") {
      estado(t("msg.key"), "error");
      return;
    }

    // Antispam: tiempo mínimo desde que se cargó la página y captcha resuelto
    if (!Antispam.tiempoValido()) { estado(t("msg.tooFast"), "error"); return; }
    if (!Antispam.disponible()) { estado(t("msg.captchaLoad"), "error"); return; }
    const tokenCaptcha = Antispam.token();
    if (!tokenCaptcha) { estado(t("msg.captcha"), "error"); return; }

    const datos = Object.fromEntries(new FormData(form));
    datos.access_key = WEB3FORMS_KEY;
    datos["h-captcha-response"] = tokenCaptcha;
    // Prueba del consentimiento: fecha y hora en que se aceptó la política
    datos.privacidad = `${t("form.consentOk")} — ${new Date().toISOString()}`;
    // El asunto lleva tipo e idioma para clasificar los correos fácilmente
    datos.subject = `[${datos.tipo} · ${idioma.toUpperCase()}] ${datos.name}${datos.empresa ? " (" + datos.empresa + ")" : ""}`;
    datos.from_name = "Web Kraken Components";
    if (!datos.trabajadores) delete datos.trabajadores;

    boton.disabled = true;
    boton.textContent = t("msg.sending");
    estado("");

    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(datos),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        estado(t("msg.ok"), "ok");
        // Estadística: contacto enviado (solo llega a Analytics si se aceptaron las cookies)
        window.Consentimiento?.evento("generate_lead", { tipo_mensaje: datos.tipo, idioma });
        form.reset();
      } else {
        estado(t("msg.error"), "error");
      }
    } catch {
      estado(t("msg.net"), "error");
    } finally {
      Antispam.reiniciar(); // cada token del captcha solo sirve una vez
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
    if (captchaIniciado) return;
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
