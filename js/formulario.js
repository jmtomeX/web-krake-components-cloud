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
      } else {
        // Mensaje según lo que responda el servidor (captcha, demasiados envíos, datos no válidos…)
        const porCodigo = { captcha: "msg.captcha", rate: "msg.rate", invalid: "msg.invalid" };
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
