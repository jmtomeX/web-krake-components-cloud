/* =========================================================
   DEMO INTERACTIVA DE LA PORTADA
   Simula el terminal de fichaje, la planificación, la solicitud
   de vacaciones y la importación de Excel. No envía nada.
   Los textos de cada idioma llegan en <script id="textos">.
   ========================================================= */
(function () {
  "use strict";

  const TEXTOS = JSON.parse(document.getElementById("textos")?.textContent || "{}");
  const t = (clave) => TEXTOS[clave] ?? "";
  const $ = (sel, raiz = document) => raiz.querySelector(sel);
  const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

  /* ===== Pestañas accesibles (terminal y módulos del programa) =====
     Clic o flechas izquierda/derecha; Inicio/Fin van a la primera/última. */
  function pestanas(selector, atributo, prefijoPanel, claseActiva, claseInactiva) {
    const tabs = $$(selector);
    if (!tabs.length) return;

    function activar(tab, enfocar) {
      const destino = tab.getAttribute(atributo);
      tabs.forEach((otra) => {
        const activa = otra === tab;
        otra.setAttribute("aria-selected", activa ? "true" : "false");
        otra.tabIndex = activa ? 0 : -1;
        otra.className = activa ? claseActiva : claseInactiva;
      });
      $$("." + prefijoPanel.replace(/-$/, "")).forEach((panel) => {
        panel.classList.toggle("hidden", panel.id !== prefijoPanel + destino);
      });
      if (enfocar) tab.focus();
    }

    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => activar(tab, false));
      tab.addEventListener("keydown", (e) => {
        const ir = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (ir === undefined) return;
        e.preventDefault();
        activar(tabs[(ir + tabs.length) % tabs.length], true);
      });
    });
  }

  pestanas(".kiosk-tab", "data-kiosk-tab", "kiosk-panel-",
    "kiosk-tab inline-flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-full bg-light-primary text-light-on-primary transition-colors duration-state-change",
    "kiosk-tab inline-flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-full bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:text-light-on-surface transition-colors duration-state-change");

  pestanas(".app-tab", "data-app-tab", "app-panel-",
    "app-tab px-gutter-md py-1.5 rounded bg-dark-surface-container-high text-dark-primary font-label text-label-md",
    "app-tab px-gutter-md py-1.5 rounded text-dark-on-surface-variant hover:text-light-inverse-on-surface font-label text-label-md");

  /* ===== Reloj del terminal (hora real, en el idioma de la página) ===== */
  const locale = t("js.locale") || document.documentElement.lang;
  const elHora = $("#kiosk-hora");
  const elSeg = $("#kiosk-seg");
  const elFecha = $("#kiosk-fecha");
  const dos = (n) => String(n).padStart(2, "0");
  const formatoFecha = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" });

  function reloj() {
    const ahora = new Date();
    if (elHora) elHora.textContent = `${dos(ahora.getHours())}:${dos(ahora.getMinutes())}`;
    if (elSeg) elSeg.textContent = dos(ahora.getSeconds());
    if (elFecha) elFecha.textContent = formatoFecha.format(ahora);
  }
  reloj();
  setInterval(reloj, 1000);

  /* ===== Fichaje simulado ===== */
  const logBox = $("#kiosk-log-box");
  const statusPill = $("#kiosk-status-pill");

  function fichar(detalle) {
    const ahora = new Date();
    const hora = `${dos(ahora.getHours())}:${dos(ahora.getMinutes())}:${dos(ahora.getSeconds())}`;
    logBox.textContent = `${detalle} · ${hora} · ${t("js.registrado")}`;
    statusPill.textContent = t("js.guardado");
  }

  $$("[data-checkin]").forEach((boton) => {
    boton.addEventListener("click", () => fichar(boton.dataset.checkin));
  });

  /* ===== Teclado PIN ===== */
  let pin = "";
  const puntos = $$(".pin-dot");

  function pintarPin() {
    puntos.forEach((punto, i) => {
      punto.className = i < pin.length
        ? "pin-dot w-3.5 h-3.5 rounded-full bg-dark-primary border border-dark-primary"
        : "pin-dot w-3.5 h-3.5 rounded-full border border-dark-outline";
    });
  }

  $$("[data-pin]").forEach((tecla) => {
    tecla.addEventListener("click", () => {
      const valor = tecla.dataset.pin;
      if (pin.length === 4) return; // fichaje en curso: se vacía solo en un momento
      if (valor === "borrar-todo") pin = "";
      else if (valor === "borrar") pin = pin.slice(0, -1);
      else pin += valor;
      pintarPin();
      if (pin.length === 4) {
        fichar(t("js.checkinPin"));
        setTimeout(() => { pin = ""; pintarPin(); }, 700);
      }
    });
  });

  /* ===== Planificación: tareas / turnos y asignación rápida ===== */
  const resumenPlan = $("#plan-summary");
  const botonesPlan = $$("[data-plan-modo]");

  botonesPlan.forEach((boton) => {
    boton.addEventListener("click", () => {
      const modo = boton.dataset.planModo;
      botonesPlan.forEach((b) => {
        const activo = b === boton;
        b.setAttribute("aria-pressed", activo ? "true" : "false");
        b.className = activo
          ? "px-3 py-1 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
          : "px-3 py-1 rounded-sm text-light-on-surface-variant font-label text-label-sm";
      });
      resumenPlan.textContent = modo === "turnos" ? t("js.planTurnos") : t("js.planTareas");
    });
  });

  $("#plan-asignar")?.addEventListener("click", () => {
    const dia = $("#plan-day-11");
    if (!dia || $("[data-added-task]", dia)) return;
    const chip = document.createElement("div");
    chip.dataset.addedTask = "true";
    chip.className = "rounded-sm bg-light-success-container px-2 py-1 font-body text-body-sm text-light-on-success-container";
    chip.textContent = t("js.taskChip");
    dia.appendChild(chip);
  });

  /* ===== Solicitud de vacaciones (solo en pantalla) ===== */
  $("#vac-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const inicio = $("#vac-start").value.trim() || "14/12/2026";
    const fin = $("#vac-end").value.trim() || "18/12/2026";
    const nota = $("#vac-note").value.trim() || t("js.vacDefault");

    // Se construye con textContent: lo que escribe el visitante nunca se interpreta como HTML
    const fila = document.createElement("tr");
    const celdaFechas = document.createElement("td");
    celdaFechas.className = "px-gutter-md py-3";
    const fechas = document.createElement("div");
    fechas.className = "font-label text-label-md text-light-on-surface";
    fechas.textContent = `${inicio} – ${fin}`;
    const comentario = document.createElement("div");
    comentario.className = "font-body text-body-sm text-light-on-surface-variant";
    comentario.textContent = nota;
    celdaFechas.append(fechas, comentario);

    const celdaDias = document.createElement("td");
    celdaDias.className = "px-gutter-md py-3 font-body text-body-md";
    celdaDias.textContent = "5";

    const celdaEstado = document.createElement("td");
    celdaEstado.className = "px-gutter-md py-3";
    const estado = document.createElement("span");
    estado.className = "px-2.5 py-0.5 rounded-full bg-light-warning-container text-light-on-warning-container font-label text-label-sm";
    estado.textContent = t("js.pendiente");
    celdaEstado.appendChild(estado);

    fila.append(celdaFechas, celdaDias, celdaEstado);
    $("#vac-tbody").prepend(fila);
    $("#vac-kpi-pedidos").textContent = "5";
    $("#vac-kpi-quedan").textContent = t("js.quedan");
    $("#vac-pendientes-tab").textContent = t("js.pending1");
  });

  /* ===== Importación de Excel simulada ===== */
  // Filas por tipo: «nombre|identificador|detalle;nombre|…» (vienen de los textos del idioma)
  const filasExcel = (clave) => t(clave).split(";").filter(Boolean).map((fila) => fila.split("|"));
  const datosExcel = {
    usuarios: filasExcel("js.excelUsuarios"),
    clientes: filasExcel("js.excelClientes"),
    productos: filasExcel("js.excelProductos"),
  };
  const botonesExcel = $$("[data-excel]");
  const tbodyExcel = $("#excel-tbody");

  function celda(texto, clase) {
    const td = document.createElement("td");
    td.className = clase;
    td.textContent = texto;
    return td;
  }

  let tipoExcel = "usuarios";

  function pintarFilasExcel(tipo) {
    tbodyExcel.replaceChildren(...(datosExcel[tipo] || []).map(([nombre, id, detalle]) => {
      const tr = document.createElement("tr");
      const tdEstado = document.createElement("td");
      tdEstado.className = "px-gutter-md py-2.5";
      const valido = document.createElement("span");
      valido.className = "px-2 py-0.5 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm";
      valido.textContent = t("js.valido");
      tdEstado.appendChild(valido);
      tr.append(
        celda(nombre, "px-gutter-md py-2.5 font-body text-body-md"),
        celda(id, "px-gutter-md py-2.5 font-mono text-mono-sm"),
        celda(detalle, "px-gutter-md py-2.5 font-body text-body-md"),
        tdEstado,
      );
      return tr;
    }));
  }

  botonesExcel.forEach((boton) => {
    boton.addEventListener("click", () => {
      tipoExcel = boton.dataset.excel;
      pintarFilasExcel(tipoExcel);
      $("#excel-feedback").classList.add("hidden");
      botonesExcel.forEach((b) => {
        const activo = b === boton;
        b.setAttribute("aria-pressed", activo ? "true" : "false");
        b.className = activo
          ? "excel-tab px-gutter-md py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
          : "excel-tab px-gutter-md py-2 rounded-full bg-light-surface-container-low text-light-on-surface-variant font-label text-label-md";
      });
    });
  });

  /* ===== Ventana «Importar Excel» (como en la aplicación) =====
     Muestra los campos que necesita el Excel del tipo elegido, permite
     descargar la plantilla y simula la lectura del archivo. */
  const ENTIDAD = { usuarios: "users", clientes: "clients", productos: "products" };
  const dialogo = $("#imp-dialogo");
  const lang = document.documentElement.lang === "fr" ? "fr" : "es";
  const zona = $("#imp-zona");
  const zonaTexto = $("#imp-zona-texto");
  const errorImp = $("#imp-error");
  const archivo = $("#imp-archivo");

  function abrirImportacion() {
    const entidad = ENTIDAD[tipoExcel];
    const campos = window.Importacion?.campos[entidad] || [];
    $("#imp-titulo").textContent = t(`js.imp.title.${entidad}`);
    $("#imp-hint").textContent = t(`js.imp.hint.${entidad}`);
    $("#imp-campos").replaceChildren(...campos.map((f) => {
      const tr = document.createElement("tr");
      const tdCampo = document.createElement("td");
      tdCampo.className = "px-gutter-md py-2 font-label text-label-md text-light-on-surface";
      tdCampo.textContent = f[lang] ?? f.es;
      const tdOblig = document.createElement("td");
      tdOblig.className = "px-gutter-md py-2";
      const etiqueta = document.createElement("span");
      etiqueta.className = f.required
        ? "px-2 py-0.5 rounded-full bg-light-warning-container text-light-on-warning-container font-label text-label-sm"
        : "px-2 py-0.5 rounded-full bg-light-surface-container-high text-light-on-surface-variant font-label text-label-sm";
      etiqueta.textContent = f.required ? t("js.imp.required") : t("js.imp.optional");
      tdOblig.appendChild(etiqueta);
      tr.append(tdCampo, tdOblig, celda(f.example, "px-gutter-md py-2 font-mono text-mono-sm text-light-on-surface-variant"));
      return tr;
    }));
    zonaTexto.textContent = t("js.imp.drop");
    errorImp.classList.add("hidden");
    archivo.value = "";
    if (typeof dialogo.showModal === "function") dialogo.showModal();
    else dialogo.setAttribute("open", "");
  }

  function cerrarImportacion() {
    if (typeof dialogo.close === "function") dialogo.close();
    else dialogo.removeAttribute("open");
  }

  // Simula la lectura: comprueba la extensión y muestra las filas del tipo elegido
  function leerArchivo(fichero) {
    if (!fichero) return;
    if (!/\.(xlsx|csv)$/i.test(fichero.name)) {
      errorImp.textContent = t("js.imp.rejected");
      errorImp.classList.remove("hidden");
      return;
    }
    cerrarImportacion();
    pintarFilasExcel(tipoExcel);
    const aviso = $("#excel-feedback");
    aviso.textContent = t("js.imp.ok").replace("{nombre}", fichero.name).replace("{n}", String((datosExcel[tipoExcel] || []).length));
    aviso.classList.remove("hidden");
  }

  if (dialogo) {
    $("#excel-importar").addEventListener("click", abrirImportacion);
    $$("[data-imp-cerrar]", dialogo).forEach((b) => b.addEventListener("click", cerrarImportacion));
    dialogo.addEventListener("click", (e) => { if (e.target === dialogo) cerrarImportacion(); }); // clic fuera
    $("#imp-plantilla").addEventListener("click", () => {
      const entidad = ENTIDAD[tipoExcel];
      window.Importacion?.descargarPlantilla(entidad, lang, t(`js.imp.file.${entidad}`));
    });
    archivo.addEventListener("change", () => leerArchivo(archivo.files[0]));
    // Arrastrar y soltar
    ["dragenter", "dragover"].forEach((ev) => zona.addEventListener(ev, (e) => {
      e.preventDefault();
      zona.classList.add("is-drag");
      zonaTexto.textContent = t("js.imp.dropActive");
    }));
    ["dragleave", "drop"].forEach((ev) => zona.addEventListener(ev, (e) => {
      e.preventDefault();
      zona.classList.remove("is-drag");
      zonaTexto.textContent = t("js.imp.drop");
    }));
    zona.addEventListener("drop", (e) => leerArchivo(e.dataTransfer?.files[0]));
  }
})();
