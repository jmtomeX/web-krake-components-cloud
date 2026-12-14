/* =========================================================
   VÍDEO PROMOCIONAL (bajo la portada, todo el ancho)
   - No descarga nada hasta que el vídeo se acerca a la pantalla
     (el archivo está en data-src): la portada carga igual de rápido.
   - Se reproduce sin sonido y en bucle; se pausa solo al salir de
     la pantalla y vuelve a arrancar al volver.
   - Botón Pausar / Reproducir (moverse más de 5 s exige poder pararlo).
   - Con «reducir movimiento» o ahorro de datos no arranca solo:
     se ve el póster y el botón «Reproducir».
   ========================================================= */
(function () {
  "use strict";

  const video = document.getElementById("video-promo");
  const boton = document.getElementById("video-promo-boton");
  if (!video || !boton) return;

  const automatico =
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !(navigator.connection && navigator.connection.saveData);

  let cargado = false;
  let pausadoPorUsuario = !automatico; // sin reproducción automática, espera a que lo pidan
  let visible = false;

  function cargar() {
    if (cargado) return;
    cargado = true;
    video.src = video.dataset.src;
  }

  function actualizarBoton() {
    const enMarcha = !video.paused;
    boton.textContent = enMarcha ? boton.dataset.pausar : boton.dataset.reproducir;
    boton.setAttribute("aria-label", boton.textContent);
  }

  function reproducir() {
    cargar();
    // play() puede rechazarse (p. ej., ahorro de energía del móvil): se queda el póster
    const p = video.play();
    if (p && p.catch) p.catch(() => actualizarBoton());
  }

  boton.addEventListener("click", () => {
    if (video.paused) {
      pausadoPorUsuario = false;
      reproducir();
    } else {
      pausadoPorUsuario = true;
      video.pause();
    }
  });
  video.addEventListener("play", actualizarBoton);
  video.addEventListener("pause", actualizarBoton);

  // Arranca y para según esté en pantalla (y se adelanta un poco a la carga)
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          visible = e.isIntersecting;
          if (visible && !pausadoPorUsuario) reproducir();
          else if (!visible && !video.paused) video.pause();
        }
      },
      { rootMargin: "200px 0px" }
    ).observe(video);
  } else if (!pausadoPorUsuario) {
    reproducir();
  }

  boton.hidden = false;
  actualizarBoton();
})();
