/* =========================================================
   EXPORTAR CONTENIDO PARA EL BACK-OFFICE (kraken-cms)
   Genera un JSON con todas las claves de texto (es/fr), la
   sección de la página en la que aparece cada una y su tipo.
   Lo usa el seeder de kraken-cms para cargar el contenido actual.

   Uso: node herramientas/exportar-contenido.js [salida.json]
   (sin argumento, escribe en la salida estándar)
   ========================================================= */
"use strict";

const fs = require("fs");
const path = require("path");

const raiz = path.join(__dirname, "..");
const config = require(path.join(raiz, "src/config.js"));
const idiomas = Object.keys(config.idiomas);
const textos = Object.fromEntries(idiomas.map((l) => [l, require(path.join(raiz, `src/textos/${l}.js`))]));
// Con la cabecera y el pie ya incluidos ({{parte:…}}), como los ve build.js
const { incluirPartes } = require("./paginas.js");
const plantilla = incluirPartes(
  fs.readFileSync(path.join(raiz, "src/plantillas/index.html"), "utf8"),
  path.join(raiz, "src/plantillas/partes"),
).split("\n");

// Secciones de la portada, en el orden de la página. «id» es el id de la <section> en la plantilla.
const SECCIONES = [
  { slug: "seo", nombre: "SEO y títulos de página", ancla: null },
  { slug: "cabecera", nombre: "Cabecera y navegación", ancla: null },
  { slug: "portada", nombre: "Portada", ancla: "inicio", id: "inicio" },
  { slug: "video", nombre: "Vídeo promocional", ancla: null, marca: "{{videoPromo}}" },
  { slug: "fichaje", nombre: "Fichaje", ancla: "fichaje", id: "fichaje" },
  { slug: "planificacion", nombre: "Planificación", ancla: "planificacion", id: "planificacion" },
  { slug: "programa", nombre: "Control y vacaciones", ancla: "programa", id: "programa" },
  { slug: "vacaciones", nombre: "Vacaciones", ancla: "vacaciones", id: "vacaciones" },
  { slug: "obras", nombre: "Obras", ancla: "obras", id: "obras" },
  { slug: "facturacion", nombre: "Facturación electrónica", ancla: "facturacion-electronica", id: "facturacion-electronica" },
  { slug: "excel", nombre: "Carga desde Excel", ancla: "excel", id: "excel" },
  { slug: "cta", nombre: "Llamada a la acción", ancla: null, marca: "cta-titulo" },
  { slug: "contacto", nombre: "Contacto y formulario", ancla: "contacto", id: "contacto" },
  { slug: "pie", nombre: "Pie de página", ancla: null, marca: "<footer" },
  { slug: "demo", nombre: "Textos de la demo interactiva", ancla: null, avanzado: true },
];

// Línea donde empieza cada sección en la plantilla
const inicio = {};
plantilla.forEach((linea, i) => {
  for (const s of SECCIONES) {
    if (inicio[s.slug] !== undefined) continue;
    if ((s.id && linea.includes(`<section id="${s.id}"`)) || (s.marca && linea.includes(s.marca))) inicio[s.slug] = i;
  }
});
for (const s of SECCIONES) {
  if ((s.id || s.marca) && inicio[s.slug] === undefined) throw new Error(`No encuentro la sección «${s.slug}» en la plantilla`);
}
const ordenLineas = Object.entries(inicio).sort((a, b) => a[1] - b[1]);

// Sección de una línea de la plantilla: la última que empieza antes (antes de la portada, la cabecera)
function seccionDeLinea(n) {
  let actual = "cabecera";
  for (const [slug, desde] of ordenLineas) if (n >= desde) actual = slug;
  return actual;
}

function seccionDeClave(clave) {
  // Claves que van por prefijo, aparezcan donde aparezcan (las del <head> y la etiqueta del vídeo)
  if (/^(meta|ld|privacidad|cookies|aviso)./.test(clave)) return "seo";
  if (/^video./.test(clave)) return "video";
  const re = new RegExp(`\\{\\{(?:attr:)?${clave.replace(/\./g, "\\.")}\\}\\}`);
  const n = plantilla.findIndex((l) => re.test(l));
  if (n !== -1) return seccionDeLinea(n);
  // Claves que no están en la plantilla: las usa build.js o los scripts
  if (/^(meta|ld|privacidad|cookies|aviso)\./.test(clave)) return "seo";
  if (/^lang\./.test(clave)) return "cabecera";
  if (/^(msg|form)\./.test(clave)) return "contacto";
  if (/^footer\./.test(clave)) return "pie";
  return "demo";
}

// Nombre legible a partir de la clave (el panel muestra también la clave)
const PALABRAS = {
  title: "Título", lead: "Entradilla", eyebrow: "Antetítulo", desc: "Descripción", text: "Texto",
  cta: "Botón", aria: "Texto para lectores de pantalla", alt: "Texto alternativo", label: "Etiqueta",
  placeholder: "Texto de ejemplo", ph: "Texto de ejemplo", help: "Ayuda", note: "Nota", btn: "Botón", link: "Enlace",
  faq: "Pregunta frecuente", q: "Pregunta", a: "Respuesta", tab: "Pestaña", tabs: "Pestañas", mob: "Móvil",
  mobile: "Móvil", team: "Equipo", days: "Días", li: "Punto", col: "Columna", sub: "Subtítulo", why: "Por qué",
  bar: "Barra", hint: "Pista", month: "Mes", week: "Semana", year: "Año", where: "Dónde", users: "Usuarios",
  clients: "Clientes", client: "Cliente", products: "Productos", name: "Nombre", close: "Cerrar", card: "Tarjeta",
  log: "Registro", prompt: "Indicación", caption: "Pie", workers: "Trabajadores", worker: "Trabajador",
  pending: "Pendiente", comment: "Comentario", file: "Archivo", suggest: "Sugerencia", demo: "Demo",
  badge: "Distintivo", last: "Último", active: "Activo", assign: "Asignar", template: "Plantilla", target: "Objetivo",
  total: "Total", send: "Enviar", status: "Estado", row: "Fila", progress: "Progreso", line: "Línea",
  intro: "Introducción", required: "Obligatorio", optional: "Opcional", consent: "Consentimiento", img: "Imagen",
  features: "Funciones", logo: "Logo", pause: "Pausar", play: "Reproducir", legend: "Leyenda", company: "Empresa",
  email: "Correo", phone: "Teléfono", message: "Mensaje", closed: "Cerrado", legal: "Texto legal",
  sending: "Enviando", error: "Error", ok: "Correcto", claim: "Lema", privacy: "Privacidad", config: "Configurar",
  skip: "Saltar", home: "Inicio", contratar: "Contratar", contacto: "Contacto", go: "Ir", today: "Hoy",
  hours: "Horas", amount: "Importe", quote: "Presupuesto", upload: "Subir", fields: "Campos", field: "Campo",
  example: "Ejemplo", calendar: "Calendario", holiday: "Festivo", holidays: "Festivos", vacation: "Vacaciones",
  balance: "Saldo", extra: "Extra", new: "Nuevo", people: "Personas", first: "Primero", detail: "Detalle",
  invalid: "No válido", fast: "Rápido", too: "Demasiado", net: "Red", rate: "Límite", load: "Carga",
};

// «card1Title» → «Tarjeta 1 título»; las partes de la clave se separan con «·»
function etiqueta(clave) {
  const parte = (p) => {
    const palabras = p.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([a-zA-Z])(\d+)/g, "$1 $2").split(" ");
    const texto = palabras.map((w) => PALABRAS[w.toLowerCase()] || w).join(" ");
    return texto.toLowerCase();
  };
  const t = clave.split(".").slice(1).map(parte).join(" · ") || clave;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const conHtml = (v) => /<\/?[a-z][^>]*>/i.test(String(v));

const bloques = Object.keys(textos[idiomas[0]]).map((clave, orden) => ({
  clave,
  seccion: seccionDeClave(clave),
  tipo: idiomas.some((l) => conHtml(textos[l][clave])) ? "richtext" : "text",
  etiqueta: etiqueta(clave),
  orden,
  valores: Object.fromEntries(idiomas.map((l) => [l, String(textos[l][clave] ?? "")])),
}));

const salida = {
  generado: new Date().toISOString(),
  pagina: { slug: "inicio", nombre: "Página principal" },
  idiomas,
  secciones: SECCIONES.map(({ slug, nombre, ancla, avanzado }, orden) => ({ slug, nombre, ancla, avanzado: !!avanzado, orden })),
  bloques,
};

const json = JSON.stringify(salida, null, 2) + "\n";
if (process.argv[2]) {
  fs.writeFileSync(process.argv[2], json);
  const porSeccion = {};
  for (const b of bloques) porSeccion[b.seccion] = (porSeccion[b.seccion] || 0) + 1;
  console.log(`✓ ${bloques.length} claves exportadas a ${process.argv[2]}`, porSeccion);
} else {
  process.stdout.write(json);
}
