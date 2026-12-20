/* =========================================================
   MENÚ DEL MÓVIL (por debajo de 1024 px)
   Botón ☰ de la cabecera ([data-menu-boton]) que abre y cierra el
   panel #menu-movil. Se cierra con Escape, al pulsar un enlace o al
   pasar a escritorio; el foco vuelve al botón. Solo se carga si la
   web tiene menú personalizado o páginas propias (lo decide build.js).
   ========================================================= */
(function () {
  const boton = document.querySelector("[data-menu-boton]");
  const panel = document.getElementById("menu-movil");
  if (!boton || !panel) return;

  function abrir(si) {
    panel.hidden = !si;
    boton.setAttribute("aria-expanded", String(si));
    boton.setAttribute("aria-label", si ? boton.dataset.cerrar : boton.dataset.abrir);
    boton.querySelector('[data-menu-icono="abrir"]').toggleAttribute("hidden", si);
    boton.querySelector('[data-menu-icono="cerrar"]').toggleAttribute("hidden", !si);
  }

  boton.addEventListener("click", () => abrir(panel.hidden));
  panel.addEventListener("click", (e) => { if (e.target.closest("a")) abrir(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) { abrir(false); boton.focus(); }
  });
  // Al pasar a escritorio (menú normal) se cierra
  matchMedia("(min-width: 1024px)").addEventListener("change", (e) => { if (e.matches) abrir(false); });
})();
