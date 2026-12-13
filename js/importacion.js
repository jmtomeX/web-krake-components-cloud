/* =========================================================
   IMPORTACIÓN DESDE EXCEL (datos de la demo)
   - Campos de cada importación: los mismos que la aplicación
     (app/Support/ImportSpec.php): clave, obligatorio, cabecera
     en español y en francés y ejemplo.
   - Filas de ejemplo de la plantilla (ImportSpec::samples).
   - Generador mínimo de .xlsx (sin librerías) para descargar la
     plantilla, como el botón «Descargar Excel de ejemplo» de la app.
   En la web solo se enseñan los MAX_CAMPOS primeros campos (tabla y
   plantilla); la lista completa sigue aquí, igual que en la app.
   Expone window.Importacion = { campos, descargarPlantilla }.
   ========================================================= */
(function () {
  "use strict";

  // [clave, obligatorio, cabecera ES, cabecera FR, ejemplo]
  const c = (key, required, es, fr, example) => ({ key, required, es, fr, example });

  const CAMPOS = {
    users: [
      c("name", true, "Nombre", "Nom", "Pedro"),
      c("last_name", true, "Apellidos", "Nom de famille", "Obrero Ruiz"),
      c("email", true, "Correo electrónico", "E-mail", "pedro@empresa.com"),
      c("locale", false, "Idioma", "Langue", "es"),
      c("monthly_hours", false, "Horas al mes", "Heures par mois", "169"),
      c("weekly_hours", false, "Horas a la semana", "Heures par semaine", "39"),
      c("daily_hours", false, "Lunes a jueves (h/día)", "Lundi à jeudi (h/jour)", "8"),
      c("friday_hours", false, "Viernes (h)", "Vendredi (h)", "7"),
      c("vacation_days", false, "Días de vacaciones", "Jours de congés", ""),
      c("personal_country", false, "País (DNI y Seg. Social)", "Pays (pièce d’identité et sécu)", "ES"),
      c("national_id", false, "DNI / NIE / Pièce d’identité", "Pièce d’identité (DNI/CNI)", "12345678Z"),
      c("social_security_number", false, "Nº Seguridad Social / NIR", "N° de sécurité sociale (NIR)", "28/12345678/40"),
      c("phone", false, "Teléfono", "Téléphone", "600123456"),
      c("address", false, "Dirección", "Adresse", "Calle Mayor 5"),
      c("postal_code", false, "Código postal", "Code postal", "48001"),
      c("city", false, "Población", "Ville", "Bilbao"),
      c("birth_date", false, "Fecha de nacimiento", "Date de naissance", "1990-05-17"),
      c("hire_date", false, "Fecha de alta", "Date d’embauche", "2024-09-01"),
      c("position", false, "Puesto", "Poste", "Oficial electricista"),
      c("emergency_contact_name", false, "Contacto de emergencia", "Contact d’urgence", "Ana Obrero"),
      c("emergency_contact_phone", false, "Teléfono de emergencia", "Téléphone d’urgence", "600987654"),
    ],
    clients: [
      c("name", true, "Nombre", "Nom", "Construcciones Ruiz S.L."),
      c("tax_id", false, "NIF/CIF", "SIREN/SIRET", "B12345674"),
      c("country", false, "País", "Pays", "ES"),
      c("vat_type", false, "Tipo de IVA", "Type de TVA", "general"),
      c("vat_number", false, "IVA intracomunitario", "N° TVA intracommunautaire", ""),
      c("contact_name", false, "Persona de contacto", "Personne de contact", "Luis Ruiz"),
      c("email", false, "Correo electrónico", "E-mail", "ruiz@cliente.test"),
      c("phone", false, "Teléfono", "Téléphone", "944111222"),
      c("address", false, "Dirección", "Adresse", "Calle Mayor 5"),
      c("postal_code", false, "Código postal", "Code postal", "48001"),
      c("city", false, "Población", "Ville", "Bilbao"),
      c("notes", false, "Notas", "Notes", ""),
      c("active", false, "Activo", "Actif", "Sí"),
    ],
    products: [
      c("code", false, "Referencia", "Référence", "MO-HORA"),
      c("name", true, "Nombre", "Nom", "Mano de obra"),
      c("description", false, "Descripción", "Description", "Hora de oficial electricista"),
      c("unit", false, "Unidad", "Unité", "h"),
      c("unit_price", true, "Precio sin IVA", "Prix HT", "38,50"),
      c("vat_type", false, "Tipo de IVA", "Type de TVA", "general"),
      c("active", false, "Activo", "Actif", "Sí"),
    ],
  };

  // Campos que se enseñan en la web: solo los primeros de cada importación
  const MAX_CAMPOS = 4;
  const VISIBLES = Object.fromEntries(Object.entries(CAMPOS).map(([k, v]) => [k, v.slice(0, MAX_CAMPOS)]));

  // Filas de ejemplo de la plantilla (inventadas y válidas, como en la aplicación)
  const EJEMPLOS = {
    clients: [
      { name: "Taller Mecánico Pérez", tax_id: "A58818501", country: "ES", vat_type: "general", contact_name: "Marta Pérez", email: "taller@cliente.test", phone: "946333444", address: "Avenida del Puerto 12", postal_code: "48920", city: "Portugalete", active: "Sí" },
      { name: "Comunidad Edificio Mar", country: "ES", vat_type: "general", contact_name: "Administración", email: "mar@cliente.test", phone: "944555666", address: "Calle Mar 3", postal_code: "48008", city: "Bilbao", notes: "Avisar antes de entrar", active: "Sí" },
    ],
    products: [
      { code: "MAT-CABLE", name: "Cable manguera 3x2,5", description: "Metro de cable manguera 3x2,5 mm²", unit: "m", unit_price: "1,85", vat_type: "general", active: "Sí" },
      { code: "SERV-DESP", name: "Desplazamiento", description: "Desplazamiento a la obra", unit: "ud", unit_price: "25", vat_type: "general", active: "Sí" },
    ],
    users: [
      { name: "Lucía", last_name: "Nuevo Gil", email: "lucia@empresa.com", locale: "es", monthly_hours: "169", weekly_hours: "39", daily_hours: "8", friday_hours: "7", phone: "600222333", city: "Barakaldo", hire_date: "2025-03-03", position: "Administrativa" },
      { name: "Marie", last_name: "Dupont", email: "marie@empresa.com", locale: "fr", monthly_hours: "150", weekly_hours: "35", daily_hours: "7", friday_hours: "7", vacation_days: "25", phone: "600444555", city: "Bilbao", hire_date: "2026-06-15", position: "Instaladora" },
    ],
  };

  /* ===== Generador mínimo de XLSX =====
     Un .xlsx es un ZIP con unos pocos XML. Se guardan sin comprimir
     (método «stored»), todas las celdas como texto (así no se pierde
     el cero inicial de un código postal) y la cabecera en negrita. */

  const TABLA_CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(datos) {
    let c = 0xffffffff;
    for (let i = 0; i < datos.length; i++) c = TABLA_CRC[(c ^ datos[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  // Crea un ZIP sin compresión a partir de [{ nombre, texto }]
  function zip(archivos) {
    const cod = new TextEncoder();
    const partes = [];
    const central = [];
    let desplazamiento = 0;
    for (const { nombre, texto } of archivos) {
      const n = cod.encode(nombre);
      const d = cod.encode(texto);
      const crc = crc32(d);
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true); // firma de cabecera local
      local.setUint16(4, 20, true);         // versión necesaria
      local.setUint16(6, 0x0800, true);     // nombres en UTF-8
      local.setUint16(8, 0, true);          // sin compresión
      local.setUint16(10, 0, true);         // hora
      local.setUint16(12, 0x21, true);      // fecha (1980-01-01)
      local.setUint32(14, crc, true);
      local.setUint32(18, d.length, true);
      local.setUint32(22, d.length, true);
      local.setUint16(26, n.length, true);
      local.setUint16(28, 0, true);
      partes.push(new Uint8Array(local.buffer), n, d);

      const cen = new DataView(new ArrayBuffer(46));
      cen.setUint32(0, 0x02014b50, true);   // firma del directorio central
      cen.setUint16(4, 20, true);
      cen.setUint16(6, 20, true);
      cen.setUint16(8, 0x0800, true);
      cen.setUint16(10, 0, true);
      cen.setUint16(12, 0, true);
      cen.setUint16(14, 0x21, true);
      cen.setUint32(16, crc, true);
      cen.setUint32(20, d.length, true);
      cen.setUint32(24, d.length, true);
      cen.setUint16(28, n.length, true);
      cen.setUint32(42, desplazamiento, true);
      central.push(new Uint8Array(cen.buffer), n);
      desplazamiento += 30 + n.length + d.length;
    }
    const tamCentral = central.reduce((s, p) => s + p.length, 0);
    const fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true);     // fin del directorio central
    fin.setUint16(8, archivos.length, true);
    fin.setUint16(10, archivos.length, true);
    fin.setUint32(12, tamCentral, true);
    fin.setUint32(16, desplazamiento, true);
    return new Blob([...partes, ...central, new Uint8Array(fin.buffer)], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
  }

  const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  // 0 → A, 25 → Z, 26 → AA…
  const columna = (i) => (i < 26 ? "" : columna(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));

  function libroXlsx(filas, anchos, nombreHoja) {
    const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
    const cab = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const celdas = filas.map((fila, r) =>
      `<row r="${r + 1}">${fila.map((v, i) => `<c r="${columna(i)}${r + 1}" t="inlineStr"${r === 0 ? ' s="1"' : ""}><is><t xml:space="preserve">${xml(v)}</t></is></c>`).join("")}</row>`
    ).join("");
    const cols = anchos.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("");
    return zip([
      { nombre: "[Content_Types].xml", texto: `${cab}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>` },
      { nombre: "_rels/.rels", texto: `${cab}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
      { nombre: "xl/workbook.xml", texto: `${cab}<workbook ${NS} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xml(nombreHoja)}" sheetId="1" r:id="rId1"/></sheets></workbook>` },
      { nombre: "xl/_rels/workbook.xml.rels", texto: `${cab}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
      { nombre: "xl/styles.xml", texto: `${cab}<styleSheet ${NS}><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>` },
      { nombre: "xl/worksheets/sheet1.xml", texto: `${cab}<worksheet ${NS}><cols>${cols}</cols><sheetData>${celdas}</sheetData></worksheet>` },
    ]);
  }

  // Igual que downloadTemplate() de la app: cabeceras en el idioma (obligatorias con «*»),
  // fila con el ejemplo de cada campo y las filas de ejemplo.
  function descargarPlantilla(entidad, lang, nombre) {
    const campos = VISIBLES[entidad];
    const cabecera = campos.map((f) => `${f[lang] ?? f.es}${f.required ? " *" : ""}`);
    const filas = [cabecera, campos.map((f) => f.example), ...(EJEMPLOS[entidad] || []).map((s) => campos.map((f) => s[f.key] ?? ""))];
    const blob = libroXlsx(filas, cabecera.map((h) => Math.max(14, h.length + 4)), lang === "fr" ? "Feuille1" : "Hoja1");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${nombre}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  window.Importacion = { campos: VISIBLES, descargarPlantilla, libroXlsx };
})();
