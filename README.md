# Web de Kraken Components (español / francés)

Página de presentación del programa **Kraken Components** (control horario, fichaje, planificación,
vacaciones, obras y facturación), basada en el diseño de `kraken_components_web_principal.html`.

- **Dos idiomas:** se generan dos páginas estáticas, `/` (español) y `/fr/` (francés), enlazadas con
  hreflang. Cada página tiene un selector ES | FR en la cabecera. No se redirige según el navegador
  (Google lo desaconseja): si el navegador prefiere el otro idioma, sale un aviso arriba para cambiar.
  La elección se recuerda en el navegador (`kraken_idioma`).
- **Fuentes y colores de la marca:** Anton (títulos) e Inter (texto), servidas desde `fuentes/`
  (sin Google Fonts), y la paleta Kraken (`#00a3a3`, `#007f80`, `#2ee6d6`, `#0d1b26`).
- **Formulario de contacto** que se procesa en nuestro propio servidor (`api/contacto.php`): hCaptcha
  verificado en el servidor, campo trampa, tiempo mínimo, límite de envíos por IP y envío por SMTP.
  Las claves están en un `.env` fuera de la carpeta pública: nunca llegan al navegador ni a Git.
  **Campos obligatorios:** todos salvo el teléfono (nombre, empresa, CIF/NIF o SIREN/SIRET, email, número de
  trabajadores y mensaje). El identificador fiscal se comprueba con su dígito o letra de control oficial: DNI/NIF, NIE
  y CIF de España; SIREN y SIRET de Francia (Luhn, con la excepción de La Poste). Admite espacios, puntos, guiones y
  el prefijo de IVA (`ES…`, `FRxx…`). `js/formulario.js` avisa al escribir; la comprobación que cuenta es la de
  `servidor/api/identificacion.php` (código `taxid` si falla). Comprueba que el número es auténtico, no que la empresa
  siga activa: el correo de aviso enlaza los SIREN/SIRET con su ficha en annuaire-entreprises.data.gouv.fr.

  Con **«Solicitar demo»** se despliega «Configura tu demo» (plan Plancton/Tiburón/Kraken, tipo de fichaje,
  planificación, nombre de los trabajos, idiomas y país de facturación, España o Francia, obligatorio); con otro tipo
  de consulta se oculta y no se envía. Lo que el plan
  no incluye no se puede elegir (reparto de fábrica de la aplicación: fichaje automático desde Tiburón, turnos solo en
  Kraken). El servidor solo acepta claves de una lista cerrada y añade la sección «Configuración de la demo» al correo
  de aviso (si llega algo que el plan no incluye, lo marca).
- **Aviso de cookies** (normas de la CNIL): aceptar, rechazar y configurar con el mismo peso, elección guardada 6 meses,
  enlace «Configurar cookies» en el pie y política de cookies. Google Analytics 4 y Microsoft Clarity solo se cargan si se aceptan las analíticas;
  Meta Pixel, si se acepta la publicidad. Sin ninguna herramienta configurada no sale el aviso (solo hay cookies necesarias).
- **SEO:** HTML estático en cada idioma, `canonical`, `hreflang`, Open Graph, datos estructurados
  (schema.org), `sitemap.xml`, `robots.txt`, CSS compilado y minificado (~35 KB) y sin recursos de terceros
  hasta que el visitante acepta las cookies analíticas. Verificación de Google Search Console desde el panel.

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
| Clave de sitio de hCaptcha (pública; cuenta gratis en <https://dashboard.hcaptcha.com>) | `src/config.js` → `hcaptchaSitekey` |
| Claves secretas: hCaptcha y correo SMTP | `.env` **en el VPS** (plantilla: `.env.example`) |
| Analítica y verificación (opcional): Google Analytics 4, Search Console, Microsoft Clarity y Meta Pixel. Cada una con su interruptor, desactivado de serie. Solo identificadores; la web genera el código y la política de cookies solo menciona las activas | Back-office → «Analítica y verificación» (respaldo: `src/config.js` → `analitica`) |
| Datos de la empresa (José Mari Tomé EI, SIREN 132 734 658), del alojamiento y del correo: aviso legal, privacidad, cookies y condiciones generales, iguales en los dos idiomas. Los bloques `data-herramienta="ga4|clarity|metaPixel"` (o los grupos `analitica`, `publicidad`, `terceros`, `ninguna`) solo se publican si esa herramienta está activa en el back-office; dentro no puede ir otra etiqueta igual (otro `<div>` dentro de un `<div>`…) | `src/legal/es/*.html` y `src/legal/fr/*.html` |

Después, sigue «Publicar en Hostinger VPS» y envía el sitemap
(`https://kraken-components.cloud/sitemap.xml`) en Google Search Console.

## Publicar en Hostinger VPS

El formulario necesita **PHP 8.1 o superior** (con `openssl` y `mbstring`; `curl` es opcional. En Ubuntu: `apt install php-fpm php-mbstring php-curl`). La parte pública es el
contenido de `dist/`; el `.env` va **un nivel por encima**, fuera de la carpeta pública:

```
/var/www/kraken/
├── .env              ← claves (copia de .env.example rellenada). chmod 640
└── public_html/      ← contenido de dist/ (index.html, fr/, api/contacto.php, css/, js/…)
```

1. En tu ordenador: `npm run build`.
2. Sube el **contenido** de `dist/` a `/var/www/kraken/public_html/` (por SFTP o `rsync -av --delete dist/ usuario@vps:/var/www/kraken/public_html/`).
3. En el VPS, crea `/var/www/kraken/.env` a partir de `.env.example` y protégelo:
   `chown tu_usuario:www-data .env && chmod 640 .env`.
4. Crea el buzón (p. ej. `web@kraken-components.cloud`) en el panel de correo de Hostinger y pon sus datos en el `.env`
   (`smtp.hostinger.com`, puerto 465, `ssl`).
5. Si el `.env` va en otra ruta, indícala con la variable de entorno `KRAKEN_ENV` en la configuración de PHP-FPM.

**Nginx** (lo habitual en un VPS). Ejemplo de bloque `server`:

```nginx
server {
    server_name kraken-components.cloud www.kraken-components.cloud;
    root /var/www/kraken/public_html;
    index index.html;

    # Nunca servir archivos ocultos (.env, .git, .htaccess…)
    location ~ /\. { deny all; return 404; }

    # Solo se ejecuta el PHP del formulario
    location = /api/contacto.php {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.2-fpm.sock;   # ajusta a tu versión de PHP
    }
    location ~ \.php$ { return 404; }

    location / { try_files $uri $uri/ =404; }
}
```

Con **Apache/LiteSpeed** ya protege `dist/.htaccess` (bloquea los archivos ocultos y añade cabeceras de seguridad).

Comprobación rápida, desde tu ordenador: `https://kraken-components.cloud/.env` debe dar **403 o 404**, nunca el contenido.

### Despliegue automático (GitHub Actions)

Cada `git push` a `main` publica la web en el VPS (`.github/workflows/deploy.yml`): comprueba que compila, sube el
**código** a `/var/www/kraken/despliegue/fuente` y espera a que el servidor la publique (`/version.txt` = commit).
En el VPS, el servicio `kraken-publicar` la compila **con el contenido publicado en el back-office** (así un push no
deshace lo editado en el panel), la comprueba y la copia a `public_html`. Después se comprueba que la web, la versión
francesa y el formulario responden y que `/.env` da 404. También se puede lanzar a mano en **Actions → Desplegar en
producción → Run workflow**.

- **Clave:** secreto `VPS_DEPLOY_KEY` del repositorio (Settings → Secrets and variables → Actions). Es la clave privada
  del usuario `deploy-web` del VPS, que **solo** puede sincronizar archivos dentro de `/var/www/kraken/despliegue/fuente`
  (`rrsync` en su `authorized_keys`): no abre terminal ni puede leer el `.env`, el panel ni las aplicaciones.
- **Huella del VPS:** está en el workflow (`HUELLA_VPS`). Si se reinstala el servidor, cambia: obtén la nueva con
  `ssh-keyscan -t ed25519 189.105.60.194` y actualízala.
- **Cambiar la clave:** crea otra (`ssh-keygen -t ed25519 -N "" -f deploy-web`), sustituye la línea de
  `/home/deploy-web/.ssh/authorized_keys` en el VPS (manteniendo el prefijo `command="/usr/bin/rrsync …",restrict`) y
  pega la privada en el secreto.
- Lo que no está en `dist/` se borra del servidor (`--delete`); el `.env` está fuera de `public_html` y no se toca.

### Back-office (contenido editable)

Los textos, imágenes y vídeo de la página principal se editan en **https://admin.kraken-components.cloud/user-back-office**
(proyecto aparte: `kraken-cms`). Lo que hay en `src/textos/*.js`, `img/` y `video/` es el **respaldo**: se usa cuando el
panel no trae un valor. `build.js` acepta el contenido publicado con `node build.js --contenido publicado.json`:
los textos simples se escapan, los textos con formato pasan por una lista cerrada de etiquetas y los archivos se
sirven desde `/media/`. Sin `--contenido`, la web sale igual que siempre.

`build.js` añade a cada `css/…` y `js/…` enlazado una huella de su contenido (`js/formulario.js?v=1a2b3c4d`): al
cambiar un archivo cambia su URL, y ningún navegador mezcla el HTML nuevo con un CSS o JS viejo de su caché.

Si añades o cambias claves de texto, vuelve a exportarlas para el panel:
`node herramientas/exportar-contenido.js ../kraken-cms/database/seeders/data/contenido-inicial.json`.
El exportador regenera el JSON entero (también la sección de cada clave): revisa el diff y conserva solo las claves
nuevas si no quieres mover campos que ya existen en el panel.

### Diseño (colores y tipografías)

Desde la pantalla **«Diseño»** del panel se elige un tema (Kraken, Azul corporativo, Bosque, Terracota o Grafito), se
retocan 5 colores de marca (principal, acento, fondo oscuro, fondo claro y texto) y la tipografía de los títulos y del texto.

- Colores y familias son **variables CSS** (`--c-<tono>`, `--f-titulos`, `--f-texto`): `tailwind.config.js` y
  `src/estilos.css` las usan y `build.js` las rellena en un `<style id="tema">` de cada página, con los `@font-face` de
  las dos fuentes elegidas (solo esas se descargan). Sin diseño en el panel, la web sale **idéntica** a la original.
- `herramientas/tema.js`: paleta original (`TONOS_KRAKEN`), temas y cálculo. Al cambiar un color base, sus tonos se
  desplazan lo mismo en OKLCH. Comprueba el contraste WCAG: si el texto normal no llega a 4,5:1, **no se publica**.
- `herramientas/fuentes.js`: catálogo de tipografías (todas OFL, servidas desde `fuentes/`, nada de Google).
  Para añadir una: añádela allí con su nombre de Google Fonts y ejecuta `node herramientas/descargar-fuentes.js`
  (una vez, necesita internet; deja los woff2 y la licencia en `fuentes/`).
- Pruebas: `node herramientas/probar-tema.js` y `node herramientas/probar-build-diseno.js <dist/index.html sin panel>`.
- **Cada vez que cambies `tema.js` o `fuentes.js`**, exporta al panel el catálogo, el cálculo (la vista previa usa el
  mismo código) y las fuentes: `node herramientas/exportar-diseno.js ../kraken-cms`.

### Diseño de página (parallax, columnas, páginas propias y menú)

En el panel, **Diseño › Diseño de página**. Lo que llega en el contenido publicado (`diseno.parallax`, `diseno.columnas`,
`paginas`, `menu` y los textos `pagina.<id>.*`) lo aplica `build.js` con `herramientas/paginas.js`:

- **Cabecera y pie compartidos** en `src/plantillas/partes/` (`{{parte:cabecera}}`, `{{parte:pie}}`), que usan la portada y la
  plantilla de las páginas propias (`src/plantillas/pagina.html`). El menú lo genera `build.js` (el original o el del panel).
- **Páginas propias**: un archivo por idioma (`servicios.html`, `fr/services.html`) con selector de idioma, canonical,
  hreflang y sitemap. Plantillas *Texto*, *Bloques* (tarjetas en 1, 2 o 3 columnas; 1 en el móvil) y *Texto con imagen*.
- **Menú móvil** (botón ☰, `js/menu.js`): solo si hay menú personalizado o páginas propias.
- **Parallax**: clase `parallax` en `<html>` y CSS con animaciones ligadas al scroll en `src/estilos.css` (solo si el
  navegador lo admite y sin «reducir movimiento»).
- **Validación**: rutas (`[a-z0-9-]`, sin nombres reservados ni repetidas), enlaces (`https://`, `mailto:`, `#ancla`,
  `pagina:<id>`) y etiquetas; cualquier valor raro detiene la publicación.
- **Sin nada de esto en el panel, la web sale idéntica** a la de siempre.
- Pruebas: `node herramientas/probar-paginas.js <carpeta dist de referencia>` (compila la web en varios casos).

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
  legal/es|fr/        Política de privacidad, política de cookies, aviso legal y condiciones generales
css/estilos.css       CSS compilado (lo genera «npm run css»)
js/
  demo.js             Demo interactiva (terminal de fichaje, planificación, vacaciones, Excel)
  importacion.js      Campos de la importación desde Excel (los mismos que la app) y plantilla .xlsx
  formulario.js       Envío del formulario de contacto
  cookies.js          Aviso y panel de cookies + GA4, Clarity y Meta Pixel con consentimiento
  antispam.js         hCaptcha + tiempo mínimo
fuentes/              Anton, Inter y los iconos Material Symbols (solo los usados) + licencias
img/                  Logotipo e iconos (favicon, apple-touch, manifiesto, imagen para redes sociales)
servidor/             Parte de servidor (se copia a dist/): api/contacto.php y .htaccess
.env.example          Plantilla de las claves del servidor (el .env real solo en el VPS)
herramientas/         generar-iconos.js: crea img/ a partir del logo original
                      generar-contrato.js: contrato en PDF para firmar (ver «Contrato para firmar»)
dist/                 Web generada, lista para subir (no editar a mano)
```

## Cambiar el logo o los iconos

Los originales están en `D:\KRAKEN-Components\Materiales` y pesan varios MB, así que no se suben tal cual:
la herramienta saca los tamaños que usa la web. Hay dos imágenes distintas:

| Opción | Imagen | Genera |
|---|---|---|
| `--logo` | El logo con el kraken y las marcas del QR (`logo final/logo-completo-qr-black.png`, fondo transparente) | Cabecera (`logo-64.png`), portada (`logo-192.png`) e imagen para redes sociales (`og-imagen.png`) |
| `--iconos` | El kraken solo (`logo-kraken-icon-final.png`) | Pestaña del navegador (`favicon.ico` y PNG), accesos directos de iPhone, Android, Chrome y Edge, y `kraken.ico` (16–256 px) para accesos directos de Windows |

```
node herramientas/generar-iconos.js --iconos "D:\KRAKEN-Components\Materiales\logo-kraken-icon-final.png"
node herramientas/generar-iconos.js --logo   "D:\KRAKEN-Components\Materiales\logo final\logo-completo-qr-black.png"
npm run build
```

Se pueden pasar las dos opciones a la vez. Usa Google Chrome sin interfaz para redimensionar (no hace falta
instalar nada). El recorte de cada imagen se ajusta en `GRUPOS`, dentro del script.

## Contrato para firmar

Las condiciones generales (`src/legal/<idioma>/condiciones.html`, en la web: `condiciones-generales.html` y
`fr/conditions-generales.html`) son también el contrato. Para tenerlo en PDF:

```
node herramientas/generar-contrato.js            # deja contrato/contrato-kraken-components-es.pdf y -fr.pdf
```

Cada PDF (A4) lleva las condiciones particulares para rellenar (cliente, plan, precio, inicio, forma de pago), las
condiciones generales con el anexo de encargo del tratamiento (RGPD art. 28), las firmas y un modelo de solicitud de
baja. Usa el mismo texto que la web, así que tras cambiar las condiciones basta con volver a ejecutarlo.
La carpeta `contrato/` no se sube a git. Con `CONTRATO_HTML=1` deja también el HTML para revisarlo en el navegador.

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
https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&display=block&icon_names=backspace,barcode_scanner,calendar_month,check_circle,dialpad,download,event_available,location_on,lock,login,logout,mail,my_location,pin,play_arrow,qr_code_2,qr_code_scanner,rate_review,receipt_long,schedule,smartphone,star,support_agent,upload_file
```
# web-krake-components-cloud
