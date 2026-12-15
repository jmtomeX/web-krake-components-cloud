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

  // Vídeo de YouTube/Vimeo (elegido en el back-office): portada con enlace. Al pulsarla se
  // sustituye por el reproductor en modo sin cookies; antes no se conecta con terceros.
  const externo = document.getElementById("video-externo");
  if (externo) {
    externo.addEventListener("click", (e) => {
      const url = externo.dataset.embed;
      if (!/^https:\/\/(www\.youtube-nocookie\.com|player\.vimeo\.com)\//.test(url || "")) return; // sin JS válido: abre el enlace
      e.preventDefault();
      const marco = document.createElement("iframe");
      marco.src = url;
      marco.title = externo.getAttribute("aria-label") || "";
      marco.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      marco.allowFullscreen = true;
      marco.className = "absolute inset-0 w-full h-full";
      externo.replaceWith(marco);
    });
    return;
  }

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

  // Corte del final (data-fin, en segundos): al llegar, vuelve al principio, así no se ve el logo del cierre.
  // Se comprueba en cada fotograma (requestVideoFrameCallback) para que no asome ni uno; si el navegador
  // no lo tiene, con timeupdate (unas 4 veces por segundo; por eso el corte deja algo de margen).
  const fin = parseFloat(video.dataset.fin);
  if (fin > 0) {
    const volver = (t) => { if (t >= fin) video.currentTime = 0; };
    if ("requestVideoFrameCallback" in video) {
      const cadaFotograma = (_ahora, datos) => {
        volver(datos.mediaTime);
        video.requestVideoFrameCallback(cadaFotograma);
      };
      video.requestVideoFrameCallback(cadaFotograma);
    } else {
      video.addEventListener("timeupdate", () => volver(video.currentTime));
    }
  }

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
