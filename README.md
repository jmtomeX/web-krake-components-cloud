# Web de Kraken Components (español / francés)

Página de presentación del programa **Kraken Components** (control horario, fichaje, planificación,
vacaciones, obras y facturación), basada en el diseño de `kraken_components_web_principal.html`.

- **Dos idiomas:** se generan dos páginas estáticas, `/` (español) y `/fr/` (francés), enlazadas con
  hreflang. Cada página tiene un selector ES | FR en la cabecera. No se redirige según el navegador
  (Google lo desaconseja): si el navegador prefiere el otro idioma, sale un aviso arriba para cambiar.
  La elección se recuerda en el navegador (`kraken_idioma`).
- **Fuentes y colores de la marca:** Anton (títulos) e Inter (texto), servidas desde `fuentes/`
  (sin Google Fonts), y la paleta Kraken (`#00a3a3`, `#007f80`, `#2ee6d6`, `#0d1b26`).
- **Formulario de contacto** con Web3Forms, hCaptcha, campo trampa y tiempo mínimo antispam.
- **Aviso de cookies** (normas de la CNIL): aceptar, rechazar y configurar con el mismo peso, elección guardada 6 meses,
  enlace «Configurar cookies» en el pie y política de cookies. Google Analytics 4 solo se carga si se aceptan las analíticas.
- **SEO:** HTML estático en cada idioma, `canonical`, `hreflang`, Open Graph, datos estructurados
  (schema.org), `sitemap.xml`, `robots.txt`, CSS compilado y minificado (~35 KB) y sin recursos de terceros
  hasta que el visitante acepta las cookies analíticas.

## Requisitos

- **Node.js 18 o superior.**

## Instalación y generación

```
npm install
npm run build
```

`npm run build` hace dos cosas:

1. `npm run css`: compila Tailwind (`src/estilos.css` + `tailwind.config.js`) en `css/estilos.css`.
2. `npm run html`: ejecuta `build.js`, que genera la web final en `dist/`.

Al terminar verás `✓ 8 páginas generadas en dist/ (es, fr)`.

Mientras editas estilos puedes dejar `npm run dev` abierto (recompila el CSS al guardar) y ejecutar
`npm run html` para regenerar las páginas.

## Antes de publicar

| Qué | Dónde |
|---|---|
| Dominio real (canonical, hreflang, sitemap, Open Graph) | `src/config.js` → `dominio` |
| Clave de Web3Forms (gratis en <https://web3forms.com>) | `js/formulario.js` → `WEB3FORMS_KEY` |
| Activar hCaptcha en el panel de Web3Forms | <https://app.web3forms.com> |
| ID de Google Analytics 4 (`G-XXXXXXXXXX`, opcional) | `js/cookies.js` → `GA_ID` |
| Datos de la empresa y del alojamiento (lo marcado entre `[corchetes]`) | `src/legal/es/*.html` y `src/legal/fr/*.html` |

Después, sube **el contenido de `dist/`** a la raíz del servidor y envía el sitemap
(`https://kraken-components.cloud/sitemap.xml`) en Google Search Console.

## Ver la web en local

Sirve `dist/` con un servidor local (por ejemplo `npx serve dist`) y abre la dirección que indique.
Para probar la versión francesa, usa el selector ES | FR o abre `/fr/`. Para volver a ver el aviso de idioma,
borra `kraken_idioma` del almacenamiento local del navegador.

## Estructura

```
build.js              Generador: plantillas + textos → dist/
tailwind.config.js    Colores, tipografías y tamaños de la marca
package.json          Scripts: build, css, html, dev
src/
  config.js           Dominio, idiomas y nombres de archivo de cada página
  estilos.css         Hoja de origen de Tailwind (fuentes, componentes del formulario, páginas legales)
  plantillas/         HTML común con marcadores {{…}} (index.html, legal.html)
  textos/             Textos de cada idioma (es.js, fr.js)
  cookies.css         Estilos del aviso y del panel de cookies (se incluyen en css/estilos.css)
  legal/es|fr/        Política de privacidad, política de cookies y aviso legal
css/estilos.css       CSS compilado (lo genera «npm run css»)
js/
  demo.js             Demo interactiva (terminal de fichaje, planificación, vacaciones, Excel)
  importacion.js      Campos de la importación desde Excel (los mismos que la app) y plantilla .xlsx
  formulario.js       Envío del formulario de contacto
  cookies.js          Aviso y panel de cookies + Google Analytics con consentimiento
  antispam.js         hCaptcha + tiempo mínimo
fuentes/              Anton, Inter y los iconos Material Symbols (solo los usados) + licencias
img/                  Logotipo e iconos (favicon, apple-touch, manifiesto, imagen para redes sociales)
herramientas/         generar-iconos.js: crea img/ a partir del logo original
dist/                 Web generada, lista para subir (no editar a mano)
```

## Cambiar el logo o los iconos

Los originales están en `D:\KRAKEN-Components\Materiales` y pesan varios MB, así que no se suben tal cual:
la herramienta saca los tamaños que usa la web. Hay dos imágenes distintas:

| Opción | Imagen | Genera |
|---|---|---|
| `--logo` | El logo con el código QR (`logo-kraken-QR-final.png`) | Cabecera (`logo-64.png`), portada (`logo-192.png`) e imagen para redes sociales (`og-imagen.png`) |
| `--iconos` | El kraken solo (`logo-kraken-icon-final.png`) | Pestaña del navegador (`favicon.ico` y PNG), accesos directos de iPhone, Android, Chrome y Edge, y `kraken.ico` (16–256 px) para accesos directos de Windows |

```
node herramientas/generar-iconos.js --iconos "D:\KRAKEN-Components\Materiales\logo-kraken-icon-final.png"
node herramientas/generar-iconos.js --logo   "D:\KRAKEN-Components\Materiales\logo-kraken-QR-final.png"
npm run build
```

Se pueden pasar las dos opciones a la vez. Usa Google Chrome sin interfaz para redimensionar (no hace falta
instalar nada). El recorte de cada imagen se ajusta en `GRUPOS`, dentro del script.

## Cómo se edita

| Quiero cambiar… | Dónde |
|---|---|
| Un texto (en un idioma) | `src/textos/es.js` o `src/textos/fr.js` |
| La estructura HTML (común a los dos idiomas) | `src/plantillas/index.html` |
| Colores, tipografías o tamaños | `tailwind.config.js` |
| Estilos propios (formulario, páginas legales) | `src/estilos.css` |
| El comportamiento de la demo | `js/demo.js` |

Marcadores de las plantillas: `{{clave}}` (texto, puede llevar HTML), `{{attr:clave}}` (texto para un
atributo) y `{{url:pagina}}` (enlace a `index`, `privacidad`, `cookies` o `aviso` en el mismo idioma).
Si una clave falta en uno de los dos idiomas, `build.js` se detiene y dice cuál.

### Añadir un icono nuevo

`fuentes/material-symbols-outlined.woff2` solo contiene los iconos que se usan (4 KB). Si añades uno
nuevo de [Material Symbols](https://fonts.google.com/icons), abre en el navegador esta dirección
añadiendo su nombre a `icon_names` (en orden alfabético), descarga el `.woff2` que aparece en `src: url(…)`
y sustituye el archivo:

```
https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&display=block&icon_names=backspace,barcode_scanner,calendar_month,check_circle,dialpad,download,event_available,location_on,lock,login,logout,mail,my_location,pin,play_arrow,qr_code_2,qr_code_scanner,receipt_long,schedule,smartphone,support_agent,upload_file
```
# web-krake-components-cloud
