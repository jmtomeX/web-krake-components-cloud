/* =========================================================
   GENERA EL CONTRATO EN PDF PARA FIRMAR CON CADA CLIENTE
   Uso (desde la carpeta del proyecto):
     node herramientas/generar-contrato.js [carpeta de salida]
   Por defecto lo deja en contrato/ (fuera de git).

   Crea contrato-kraken-components-es.pdf y -fr.pdf (A4) con:
     1. Condiciones particulares para rellenar (cliente, plan, precio, inicio)
     2. Las condiciones generales: el mismo texto que la web
        (src/legal/<idioma>/condiciones.html), así nunca se desincronizan
     3. Firmas
     4. Modelo de solicitud de baja
   Imprime con Google Chrome sin interfaz (no hace falta instalar nada).
   Si Chrome está en otra ruta: variable de entorno CHROME.
   ========================================================= */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const config = require("../src/config.js");

const RAIZ = path.join(__dirname, "..");
const SALIDA = path.resolve(process.argv[2] || path.join(RAIZ, "contrato"));
const CHROME = process.env.CHROME || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((r) => fs.existsSync(r));
if (!CHROME) { console.error("✗ No se encuentra Chrome. Indica su ruta en la variable CHROME."); process.exit(1); }

const archivoUrl = (p) => "file:///" + path.resolve(p).replace(/\\/g, "/");

// Textos propios del PDF (las condiciones vienen de src/legal)
const T = {
  es: {
    titulo: "Contrato de suscripción",
    subtitulo: "Condiciones particulares",
    intro: "Este contrato se compone de estas condiciones particulares y de las condiciones generales de contratación que siguen. En caso de contradicción, prevalecen estas condiciones particulares.",
    cliente: "Cliente",
    campos: ["Razón social", "CIF/NIF o SIREN/SIRET", "Domicilio", "Persona de contacto y cargo", "Email de la cuenta", "Teléfono"],
    servicio: "Servicio contratado",
    plan: "Plan",
    planes: ["Plancton", "Tiburón", "Kraken"],
    camposServicio: ["Número de trabajadores", "Precio mensual (sin impuestos)", "Servicios adicionales y su precio", "Fecha de inicio"],
    pago: "Forma de pago",
    pagos: ["Domiciliación SEPA", "Transferencia", "Tarjeta"],
    duracion: "Duración: mensual, sin permanencia, con renovación automática. El cliente puede darse de baja en cualquier momento con efecto al final del mes pagado (cláusula 5).",
    observaciones: "Condiciones especiales u observaciones",
    firmas: "Firmas",
    firmasIntro: "Las partes firman este contrato, que incluye las condiciones particulares, las condiciones generales y su anexo de encargo del tratamiento, en dos ejemplares.",
    porCliente: "Por el cliente",
    porPrestador: "Por Kraken Components",
    nombreCargo: "Nombre y cargo",
    lugarFecha: "Lugar y fecha",
    firma: "Firma (y sello)",
    baja: "Modelo de solicitud de baja",
    bajaIntro: "Puede darse de baja desde la configuración de su cuenta, escribiendo a info@kraken-components.cloud desde el correo de la cuenta o enviando este documento firmado. La baja surte efecto al final del periodo mensual ya pagado.",
    bajaTexto: "Por la presente, el cliente indicado solicita la baja del servicio Kraken Components, conforme a la cláusula 5.1 de las condiciones generales.",
    bajaCampos: ["Razón social", "CIF/NIF o SIREN/SIRET", "Email de la cuenta", "Nombre y cargo de quien firma"],
    bajaExport: "Solicito la exportación de mis datos antes del borrado (cláusula 5.3)",
    destinatario: "Destinatario: Kraken Components — Résidence Aldapa B3-01, 64122 Urrugne, Francia — info@kraken-components.cloud",
  },
  fr: {
    titulo: "Contrat d'abonnement",
    subtitulo: "Conditions particulières",
    intro: "Le présent contrat se compose des présentes conditions particulières et des conditions générales de vente qui suivent. En cas de contradiction, les conditions particulières prévalent.",
    cliente: "Client",
    campos: ["Raison sociale", "SIREN/SIRET ou CIF/NIF", "Adresse", "Personne de contact et fonction", "E-mail du compte", "Téléphone"],
    servicio: "Service souscrit",
    plan: "Formule",
    planes: ["Plancton", "Tiburón", "Kraken"],
    camposServicio: ["Nombre de salariés", "Prix mensuel (HT)", "Prestations complémentaires et prix", "Date de début"],
    pago: "Mode de paiement",
    pagos: ["Prélèvement SEPA", "Virement", "Carte bancaire"],
    duracion: "Durée : mensuelle, sans engagement, avec renouvellement automatique. Le client peut résilier à tout moment avec effet à la fin du mois payé (article 5).",
    observaciones: "Conditions spéciales ou observations",
    firmas: "Signatures",
    firmasIntro: "Les parties signent le présent contrat, qui comprend les conditions particulières, les conditions générales et leur annexe de sous-traitance des données, en deux exemplaires.",
    porCliente: "Pour le client",
    porPrestador: "Pour Kraken Components",
    nombreCargo: "Nom et fonction",
    lugarFecha: "Lieu et date",
    firma: "Signature (et cachet)",
    baja: "Modèle de demande de résiliation",
    bajaIntro: "Vous pouvez résilier depuis les paramètres de votre compte, en écrivant à info@kraken-components.cloud depuis l'adresse e-mail du compte ou en envoyant ce document signé. La résiliation prend effet à la fin de la période mensuelle déjà payée.",
    bajaTexto: "Par la présente, le client indiqué demande la résiliation du service Kraken Components, conformément à l'article 5.1 des conditions générales.",
    bajaCampos: ["Raison sociale", "SIREN/SIRET ou CIF/NIF", "E-mail du compte", "Nom et fonction du signataire"],
    bajaExport: "Je demande l'export de mes données avant leur suppression (article 5.3)",
    destinatario: "Destinataire : Kraken Components — Résidence Aldapa B3-01, 64122 Urrugne, France — info@kraken-components.cloud",
  },
};

// URL pública de cada página en cada idioma (para los enlaces {{url:…}} del texto legal)
function urlPublica(lang, id) {
  const archivo = config.paginas[id].archivos[lang];
  const prefijo = lang === "es" ? "" : `${lang}/`;
  return id === "index" ? `${config.dominio}/${prefijo}` : `${config.dominio}/${prefijo}${archivo}`;
}

// Las condiciones de la web, sin el enlace «Volver», la etiqueta y el título (el PDF tiene los suyos)
function condiciones(lang) {
  let html = fs.readFileSync(path.join(RAIZ, "src", "legal", lang, "condiciones.html"), "utf8");
  html = html
    .replace(/<a [^>]*class="legal__back"[^>]*>.*?<\/a>/s, "")
    .replace(/<p class="section-label">.*?<\/p>/s, "")
    .replace(/<h1[^>]*>(.*?)<\/h1>/s, '<h1 class="salto">$1</h1>')
    .replace(/\{\{url:(\w+)\}\}/g, (_, id) => urlPublica(lang, id))
    .replace(/<a ([^>]*)href="(https:[^"]+)"([^>]*)>(.*?)<\/a>/gs, '<a $1href="$2"$3>$4</a> ($2)');
  return html;
}

const linea = (etiqueta) => `<div class="campo"><span>${etiqueta}</span><i></i></div>`;
const casillas = (opciones) => `<div class="casillas">${opciones.map((o) => `<span><b class="caja"></b>${o}</span>`).join("")}</div>`;

function documento(lang) {
  const t = T[lang];
  const fuentes = archivoUrl(path.join(RAIZ, "fuentes"));
  const logo = archivoUrl(path.join(RAIZ, "img", "logo-192.png"));
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><title>${t.titulo} — Kraken Components</title>
<style>
  @font-face { font-family: Anton; src: url("${fuentes}/anton-400.woff2"); }
  @font-face { font-family: Inter; font-weight: 400; src: url("${fuentes}/inter-400.woff"); }
  @font-face { font-family: Inter; font-weight: 600; src: url("${fuentes}/inter-600.woff"); }
  @font-face { font-family: Inter; font-weight: 700; src: url("${fuentes}/inter-700.woff"); }
  @page { size: A4; margin: 18mm 18mm 20mm; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: Inter, sans-serif; font-size: 9.5pt; line-height: 1.45; color: #0D1B26; margin: 0; }
  h1 { font-family: Anton, sans-serif; font-weight: 400; text-transform: uppercase; font-size: 22pt; line-height: 1.1; margin: 0 0 2mm; }
  h2 { font-size: 11.5pt; margin: 6mm 0 2mm; break-after: avoid; }
  h3 { font-size: 10pt; margin: 4mm 0 1.5mm; break-after: avoid; }
  p, li { margin: 0 0 2mm; orphans: 3; widows: 3; }
  ul { margin: 0 0 2mm; padding-left: 5mm; }
  .legal__data { list-style: none; padding: 0; }
  a { color: #007F80; text-decoration: none; }
  .salto { break-before: page; }
  .legal__date { color: #4F5F6B; font-size: 8.5pt; }
  .cabecera { display: flex; align-items: center; gap: 3mm; margin-bottom: 6mm; padding-bottom: 3mm; border-bottom: .4mm solid #00A3A3; }
  .cabecera img { width: 11mm; height: 11mm; }
  .cabecera b { font-family: Anton, sans-serif; font-weight: 400; font-size: 14pt; text-transform: uppercase; letter-spacing: .3pt; }
  .cabecera b span { color: #007F80; }
  .subtitulo { color: #007F80; font-weight: 700; text-transform: uppercase; letter-spacing: 1pt; font-size: 8.5pt; margin-bottom: 4mm; }
  .bloque { border: .3mm solid #D8E0E6; border-radius: 2mm; padding: 4mm 5mm 2mm; margin-bottom: 4mm; break-inside: avoid; }
  .bloque h2 { margin-top: 0; }
  .campo { display: flex; align-items: flex-end; gap: 3mm; margin-bottom: 3.2mm; }
  .campo span { white-space: nowrap; color: #4F5F6B; }
  .campo i { flex: 1; border-bottom: .25mm dotted #8796A1; height: 4mm; }
  .casillas { display: flex; gap: 8mm; margin-bottom: 3.2mm; }
  .caja { display: inline-block; width: 3.5mm; height: 3.5mm; border: .3mm solid #0D1B26; border-radius: .6mm; margin-right: 2mm; vertical-align: -.6mm; }
  .area { height: 16mm; border-bottom: .25mm dotted #8796A1; }
  .firmas { display: grid; grid-template-columns: 1fr 1fr; gap: 8mm; margin-top: 4mm; break-inside: avoid; }
  .firmas .caja-firma { height: 28mm; border: .3mm dashed #8796A1; border-radius: 2mm; margin-top: 1mm; }
  .nota { font-size: 8.5pt; color: #4F5F6B; }
</style></head><body>

<div class="cabecera"><img src="${logo}" alt=""><b>Kraken <span>Components</span></b></div>
<h1>${t.titulo}</h1>
<p class="subtitulo">${t.subtitulo}</p>
<p>${t.intro}</p>

<div class="bloque"><h2>${t.cliente}</h2>${t.campos.map(linea).join("")}</div>
<div class="bloque"><h2>${t.servicio}</h2>
  <div class="campo"><span>${t.plan}</span></div>${casillas(t.planes)}
  ${t.camposServicio.map(linea).join("")}
  <div class="campo"><span>${t.pago}</span></div>${casillas(t.pagos)}
  <p class="nota">${t.duracion}</p>
</div>
<div class="bloque"><h2>${t.observaciones}</h2><div class="area"></div><div class="area"></div></div>

${condiciones(lang)}

<h2 class="salto">${t.firmas}</h2>
<p>${t.firmasIntro}</p>
<div class="firmas">
  ${[t.porCliente, t.porPrestador].map((quien) => `<div><h3>${quien}</h3>${linea(t.nombreCargo)}${linea(t.lugarFecha)}<span class="nota">${t.firma}</span><div class="caja-firma"></div></div>`).join("")}
</div>

<h1 class="salto">${t.baja}</h1>
<p class="nota">${t.bajaIntro}</p>
<div class="bloque">
  <p>${t.bajaTexto}</p>
  ${t.bajaCampos.map(linea).join("")}
  ${casillas([t.bajaExport])}
  ${linea(t.lugarFecha)}
  <span class="nota">${t.firma}</span><div class="firmas" style="grid-template-columns:1fr"><div class="caja-firma"></div></div>
</div>
<p class="nota">${t.destinatario}</p>
</body></html>`;
}

fs.mkdirSync(SALIDA, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kraken-contrato-"));
try {
  for (const lang of ["es", "fr"]) {
    const html = path.join(tmp, `contrato-${lang}.html`);
    const pdf = path.join(SALIDA, `contrato-kraken-components-${lang}.pdf`);
    fs.writeFileSync(html, documento(lang));
    if (process.env.CONTRATO_HTML) fs.copyFileSync(html, path.join(SALIDA, `contrato-${lang}.html`)); // para revisarlo en el navegador
    execFileSync(CHROME, [
      "--headless=new", "--disable-gpu", "--allow-file-access-from-files", "--no-pdf-header-footer",
      `--print-to-pdf=${pdf}`, archivoUrl(html),
    ], { stdio: "ignore" });
    if (!fs.existsSync(pdf)) throw new Error(`Chrome no ha generado ${pdf}`);
    console.log(`✓ ${path.relative(process.cwd(), pdf)}`);
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
