/* =========================================================
   GENERA EL LOGO Y LOS ICONOS DE LA WEB A PARTIR DEL ORIGINAL
   Uso (desde la carpeta del proyecto):
     node herramientas/generar-iconos.js "D:\KRAKEN-Components\Materiales\logo-kraken-cloud.png"
   Después: npm run build

   El original pesa varios MB: aquí se sacan los tamaños que usa
   la web (img/). Redimensiona con Google Chrome sin interfaz
   (dibujando en un canvas), así no hace falta instalar nada más.
   Si Chrome está en otra ruta: variable de entorno CHROME.
   ========================================================= */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const origen = process.argv[2];
if (!origen || !fs.existsSync(origen)) {
  console.error("Uso: node herramientas/generar-iconos.js <logo.png>");
  process.exit(1);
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

// Recorte cuadrado centrado en el QR con el pulpo (proporción sobre el original de 2048 px):
// en tamaños pequeños se lee mejor que la imagen completa con su margen de papel.
const RECORTE = { x: 250 / 2048, y: 230 / 2048, lado: 1550 / 2048 };

// Fondo para las imágenes que no admiten transparencia (el logo original es transparente)
const FONDO = "#ffffff";

// nombre, ancho, alto, ¿recortado?, ¿con fondo?
const SALIDAS = [
  ["favicon-16x16.png", 16, 16, true],
  ["favicon-32x32.png", 32, 32, true],
  ["favicon-48x48.png", 48, 48, true],
  ["logo-64.png", 64, 64, true],              // cabecera y pie (32 px, doble densidad)
  ["apple-touch-icon.png", 180, 180, true, true], // iOS pinta de negro la transparencia
  ["icon-192.png", 192, 192, true],           // portada (96 px, doble densidad) y manifiesto
  ["icon-512.png", 512, 512, true],
  ["icon-maskable-512.png", 512, 512, false, true], // Android: imagen completa (zona segura)
  ["og-imagen.png", 1200, 630, false, true],   // redes sociales: logo centrado sobre fondo claro
];

const pagina = `<!doctype html><meta charset="utf-8"><body><pre id="r"></pre><script>
const SALIDAS=${JSON.stringify(SALIDAS)}, R=${JSON.stringify(RECORTE)}, FONDO=${JSON.stringify(FONDO)};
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
    if(nombre==='og-imagen.png'){
      c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d');
      g.fillStyle=FONDO; g.fillRect(0,0,w,h);
      g.drawImage(reducir(0,0,W,H,h,h),(w-h)/2,0);
    } else if(rec){
      c=reducir(Math.round(W*R.x),Math.round(H*R.y),Math.round(W*R.lado),Math.round(H*R.lado),w,h);
    } else c=reducir(0,0,W,H,w,h);
    if(conFondo&&nombre!=='og-imagen.png'){const f=document.createElement('canvas');f.width=w;f.height=h;const g=f.getContext('2d');g.fillStyle=FONDO;g.fillRect(0,0,w,h);g.drawImage(c,0,0);c=f;}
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
if (!m || !m[1].startsWith("{")) { console.error("✗ Chrome no pudo procesar la imagen."); process.exit(1); }
const imagenes = JSON.parse(m[1]);
for (const [nombre, b64] of Object.entries(imagenes)) fs.writeFileSync(path.join(IMG, nombre), Buffer.from(b64, "base64"));

// favicon.ico con los PNG de 16, 32 y 48 px dentro (formato que admiten todos los navegadores actuales)
const tamanos = [16, 32, 48];
const pngs = tamanos.map((t) => Buffer.from(imagenes[`favicon-${t}x${t}.png`], "base64"));
const cab = Buffer.alloc(6 + 16 * pngs.length);
cab.writeUInt16LE(1, 2);                 // tipo: icono
cab.writeUInt16LE(pngs.length, 4);       // número de imágenes
let pos = cab.length;
pngs.forEach((png, i) => {
  const e = 6 + 16 * i;
  cab.writeUInt8(tamanos[i], e);         // ancho
  cab.writeUInt8(tamanos[i], e + 1);     // alto
  cab.writeUInt16LE(1, e + 4);           // planos
  cab.writeUInt16LE(32, e + 6);          // bits por píxel
  cab.writeUInt32LE(png.length, e + 8);  // tamaño
  cab.writeUInt32LE(pos, e + 12);        // posición
  pos += png.length;
});
fs.writeFileSync(path.join(IMG, "favicon.ico"), Buffer.concat([cab, ...pngs]));

console.log(`✓ ${Object.keys(imagenes).length + 1} imágenes generadas en img/ (incluido favicon.ico). Ejecuta «npm run build».`);
