/* =========================================================
   GENERA EL LOGO Y LOS ICONOS DE LA WEB A PARTIR DE LOS ORIGINALES
   Uso (desde la carpeta del proyecto), uno o los dos a la vez:
     node herramientas/generar-iconos.js --logo   "D:\KRAKEN-Components\Materiales\logo final\logo-completo-qr-black.png"
     node herramientas/generar-iconos.js --iconos "D:\KRAKEN-Components\Materiales\logo-kraken-icon-final.png"
   Después: npm run build

   --logo    logo de la web: cabecera, portada e imagen para redes sociales
   --iconos  pestaña del navegador (favicon.ico y PNG) y accesos directos
             (iPhone, Android/manifiesto y Windows)

   Los originales pesan varios MB: aquí se sacan los tamaños que usa
   la web (img/). Redimensiona con Google Chrome sin interfaz
   (dibujando en un canvas), así no hace falta instalar nada más.
   Si Chrome está en otra ruta: variable de entorno CHROME.
   ========================================================= */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

// ----- Argumentos -----
const args = process.argv.slice(2);
const valor = (op) => { const i = args.indexOf(op); return i >= 0 ? args[i + 1] : null; };
const origenLogo = valor("--logo");
const origenIconos = valor("--iconos");
if (!origenLogo && !origenIconos) {
  console.error("Uso: node herramientas/generar-iconos.js [--logo <logo.png>] [--iconos <icono.png>]");
  process.exit(1);
}
for (const f of [origenLogo, origenIconos].filter(Boolean)) {
  if (!fs.existsSync(f)) { console.error(`✗ No existe ${f}`); process.exit(1); }
}

const IMG = path.join(__dirname, "..", "img");
const CHROME = process.env.CHROME || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((r) => fs.existsSync(r));
if (!CHROME) { console.error("✗ No se encuentra Chrome. Indica su ruta en la variable CHROME."); process.exit(1); }

// Fondo para las imágenes que no admiten transparencia (los originales son transparentes)
const FONDO = "#ffffff";

/* Cada grupo: recorte cuadrado (proporción sobre el original) y salidas.
   Salida: [nombre, ancho, alto, ¿recortado?, ¿con fondo?] */
const GRUPOS = {
  logo: {
    // Ajustado al dibujo (kraken y marcas del QR, x 120–1926 e y 126–1944 de 2048) con un margen pequeño
    recorte: { x: 93 / 2048, y: 105 / 2048, lado: 1860 / 2048 },
    salidas: [
      ["logo-64.png", 64, 64, true],              // cabecera (32 px, doble densidad)
      ["logo-192.png", 192, 192, true],           // portada (96 px, doble densidad)
      ["og-imagen.png", 1200, 630, false, true],  // redes sociales: logo centrado sobre fondo claro
    ],
  },
  iconos: {
    // Ajustado al kraken: deja fuera el margen vacío para que se vea grande en la pestaña
    recorte: { x: 110 / 2048, y: 80 / 2048, lado: 1840 / 2048 },
    salidas: [
      ["favicon-16x16.png", 16, 16, true],
      ["favicon-32x32.png", 32, 32, true],
      ["favicon-48x48.png", 48, 48, true],
      ["favicon-64x64.png", 64, 64, true],
      ["favicon-128x128.png", 128, 128, true],
      ["favicon-256x256.png", 256, 256, true],          // acceso directo de Windows
      ["apple-touch-icon.png", 180, 180, true, true],   // iPhone/iPad: iOS pinta de negro la transparencia
      ["icon-192.png", 192, 192, true],                 // manifiesto (Android, «Instalar» en Chrome/Edge)
      ["icon-512.png", 512, 512, true],
      ["icon-maskable-512.png", 512, 512, false, true], // Android: imagen completa (zona segura)
    ],
  },
};

// Redimensiona una imagen con Chrome y devuelve { nombre: base64 }
function procesar(origen, grupo) {
  const pagina = `<!doctype html><meta charset="utf-8"><body><pre id="r"></pre><script>
const SALIDAS=${JSON.stringify(grupo.salidas)}, R=${JSON.stringify(grupo.recorte)}, FONDO=${JSON.stringify(FONDO)};
const img=new Image();
img.onload=()=>{
  const W=img.naturalWidth, H=img.naturalHeight;
  // Reduce a la mitad paso a paso: mejor calidad que un salto grande
  function reducir(sx,sy,sw,sh,w,h){
    let c=document.createElement('canvas'); c.width=sw; c.height=sh;
    c.getContext('2d').drawImage(img,sx,sy,sw,sh,0,0,sw,sh);
    while(c.width/2>=w&&c.height/2>=h){const n=document.createElement('canvas');n.width=Math.round(c.width/2);n.height=Math.round(c.height/2);
      const g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,n.width,n.height);c=n;}
    const f=document.createElement('canvas'); f.width=w; f.height=h;
    const g=f.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(c,0,0,w,h); return f;
  }
  const res={};
  for(const [nombre,w,h,rec,conFondo] of SALIDAS){
    let c;
    if(w!==h){ // imagen apaisada (redes sociales): logo completo centrado sobre el fondo
      c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d');
      g.fillStyle=FONDO; g.fillRect(0,0,w,h);
      g.drawImage(reducir(0,0,W,H,h,h),(w-h)/2,0);
    } else {
      c=rec?reducir(Math.round(W*R.x),Math.round(H*R.y),Math.round(W*R.lado),Math.round(H*R.lado),w,h):reducir(0,0,W,H,w,h);
      if(conFondo){const f=document.createElement('canvas');f.width=w;f.height=h;const g=f.getContext('2d');g.fillStyle=FONDO;g.fillRect(0,0,w,h);g.drawImage(c,0,0);c=f;}
    }
    res[nombre]=c.toDataURL('image/png').split(',')[1];
  }
  document.getElementById('r').textContent=JSON.stringify(res);
};
img.onerror=()=>{document.getElementById('r').textContent='ERROR';};
img.src=${JSON.stringify("file:///" + path.resolve(origen).replace(/\\/g, "/"))};
</script>`;

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kraken-iconos-"));
  const html = path.join(tmp, "iconos.html");
  fs.writeFileSync(html, pagina);
  const salida = execFileSync(CHROME, [
    "--headless=new", "--disable-gpu", "--allow-file-access-from-files",
    `--user-data-dir=${path.join(tmp, "perfil")}`, "--virtual-time-budget=20000",
    "--dump-dom", "file:///" + html.replace(/\\/g, "/"),
  ], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
  fs.rmSync(tmp, { recursive: true, force: true });

  const m = salida.match(/<pre id="r">([^<]*)<\/pre>/);
  if (!m || !m[1].startsWith("{")) { console.error(`✗ Chrome no pudo procesar ${origen}.`); process.exit(1); }
  return JSON.parse(m[1]);
}

// .ico con varios PNG dentro (formato que admiten todos los navegadores actuales y Windows)
function ico(pngs) {
  const cab = Buffer.alloc(6 + 16 * pngs.length);
  cab.writeUInt16LE(1, 2);                     // tipo: icono
  cab.writeUInt16LE(pngs.length, 4);           // número de imágenes
  let pos = cab.length;
  pngs.forEach(({ lado, datos }, i) => {
    const e = 6 + 16 * i;
    cab.writeUInt8(lado % 256, e);             // ancho (0 = 256)
    cab.writeUInt8(lado % 256, e + 1);         // alto
    cab.writeUInt16LE(1, e + 4);               // planos
    cab.writeUInt16LE(32, e + 6);              // bits por píxel
    cab.writeUInt32LE(datos.length, e + 8);    // tamaño
    cab.writeUInt32LE(pos, e + 12);            // posición
    pos += datos.length;
  });
  return Buffer.concat([cab, ...pngs.map((p) => p.datos)]);
}

const guardadas = [];
const guardar = (nombre, datos) => { fs.writeFileSync(path.join(IMG, nombre), datos); guardadas.push(nombre); };

if (origenLogo) {
  for (const [nombre, b64] of Object.entries(procesar(origenLogo, GRUPOS.logo))) guardar(nombre, Buffer.from(b64, "base64"));
}

if (origenIconos) {
  const imagenes = procesar(origenIconos, GRUPOS.iconos);
  for (const [nombre, b64] of Object.entries(imagenes)) guardar(nombre, Buffer.from(b64, "base64"));
  const png = (lado) => ({ lado, datos: Buffer.from(imagenes[`favicon-${lado}x${lado}.png`], "base64") });
  // Pestaña del navegador: ligero, con los tamaños que usan las pestañas y la barra de tareas
  guardar("favicon.ico", ico([16, 32, 48].map(png)));
  // Accesos directos de Windows (escritorio, menú Inicio): del más pequeño al de 256 px
  guardar("kraken.ico", ico([16, 32, 48, 64, 128, 256].map(png)));
}

console.log(`✓ ${guardadas.length} imágenes generadas en img/: ${guardadas.join(", ")}. Ejecuta «npm run build».`);
