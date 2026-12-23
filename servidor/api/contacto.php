<?php
/* =========================================================
   FORMULARIO DE CONTACTO — RECEPCIÓN EN EL SERVIDOR
   Recibe el formulario de la web, comprueba el antispam y
   envía el mensaje por SMTP. Las claves NO están aquí: se leen
   de un archivo .env FUERA de la carpeta pública del servidor
   (por defecto, la carpeta superior a la raíz de la web).
   Ver .env.example y README («Publicar en Hostinger VPS»).
   Requiere PHP 8.1 o superior (extensiones openssl y mbstring; curl, opcional).
   Diseño de los correos: correos.php.
   ========================================================= */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

/** Respuesta JSON y fin. $codigo: clave de error que la web traduce. */
function responder(int $http, bool $ok, string $codigo = ''): never
{
    http_response_code($http);
    echo json_encode(['success' => $ok, 'code' => $codigo]);
    exit;
}

/** Lee un .env sencillo (CLAVE=valor, comentarios con #, comillas opcionales). */
function leerEnv(string $ruta): array
{
    if (!is_file($ruta) || !is_readable($ruta)) return [];
    $vars = [];
    foreach (file($ruta, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $linea) {
        $linea = trim($linea);
        if ($linea === '' || str_starts_with($linea, '#') || !str_contains($linea, '=')) continue;
        [$clave, $valor] = array_map('trim', explode('=', $linea, 2));
        $literal = false;
        if (strlen($valor) >= 2 && ($valor[0] === '"' || $valor[0] === "'") && $valor[-1] === $valor[0]) {
            $literal = $valor[0] === "'"; // entre comillas simples no se sustituye nada (como en Laravel)
            $valor = substr($valor, 1, -1);
        }
        // Referencias al estilo Laravel («${APP_NAME}»): se sustituyen por la variable ya leída o, si no existe, por
        // nada (así se usa el valor por defecto y no sale «${APP_NAME}» como remitente)
        if (!$literal) $valor = preg_replace_callback('/\$\{([A-Z0-9_]+)\}/', fn($m) => $vars[$m[1]] ?? (getenv($m[1]) ?: ''), $valor) ?? $valor;
        $vars[$clave] = $valor;
    }
    return $vars;
}

// ----- Configuración -----
// Ruta del .env: variable de entorno KRAKEN_ENV o, por defecto, ../../.env
// (dist/api/contacto.php → la carpeta que contiene la raíz pública).
$rutaEnv = getenv('KRAKEN_ENV') ?: dirname(__DIR__, 2) . '/.env';
$env = leerEnv($rutaEnv);
$leer = fn(string $k): string => (string) ($env[$k] ?? getenv($k) ?: '');
// El .env del servidor puede usar los nombres de Laravel (MAIL_HOST, MAIL_USERNAME…), los mismos que el panel:
// si falta la variable SMTP_*, se usa su equivalente. MAIL_TO, si falta, es el buzón remitente.
$alias = [
    'SMTP_HOST' => 'MAIL_HOST', 'SMTP_PORT' => 'MAIL_PORT', 'SMTP_USER' => 'MAIL_USERNAME', 'SMTP_PASS' => 'MAIL_PASSWORD',
    'MAIL_FROM' => 'MAIL_FROM_ADDRESS', 'MAIL_TO' => 'MAIL_FROM_ADDRESS',
];
$cfg = function (string $k, string $def = '') use ($leer, $alias): string {
    $v = $leer($k);
    if ($v === '' && isset($alias[$k])) $v = $leer($alias[$k]);
    // SMTP_SECURE a partir de MAIL_ENCRYPTION (ssl/tls) o MAIL_SCHEME (smtps = ssl, smtp = tls)
    if ($v === '' && $k === 'SMTP_SECURE') {
        $cifrado = strtolower($leer('MAIL_ENCRYPTION'));
        $esquema = strtolower($leer('MAIL_SCHEME'));
        $v = in_array($cifrado, ['ssl', 'tls'], true) ? $cifrado : ($esquema === 'smtps' ? 'ssl' : ($esquema === 'smtp' ? 'tls' : ''));
    }
    return $v !== '' ? $v : $def;
};

// Interruptores publicados desde el back-office (build.js escribe api/.ajustes.json, que Nginx no sirve).
// Si el archivo falta o está dañado: formulario activo y CON hCaptcha (lo más seguro).
$ajustes = json_decode((string) @file_get_contents(__DIR__ . '/.ajustes.json'), true);
$ajustes = is_array($ajustes) ? $ajustes : [];
$conCaptcha = ($ajustes['captcha'] ?? true) !== false;

// Formulario desactivado (en el panel, o FORMULARIO_ACTIVO=false en el .env como interruptor de emergencia):
// no se acepta ni se guarda ningún envío.
if (($ajustes['formulario'] ?? true) === false || strtolower($cfg('FORMULARIO_ACTIVO', 'true')) === 'false') {
    responder(503, false, 'closed');
}

foreach (array_merge(['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'MAIL_TO'], $conCaptcha ? ['HCAPTCHA_SECRET'] : []) as $obligatoria) {
    if ($cfg($obligatoria) === '') {
        error_log("contacto.php: falta $obligatoria en $rutaEnv");
        responder(500, false, 'config');
    }
}

// ----- Solo POST y desde nuestra web -----
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    responder(405, false, 'method');
}
$sitio = rtrim($cfg('SITE_URL'), '/');
if ($sitio !== '') {
    $origen = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origen === '' && !empty($_SERVER['HTTP_REFERER'])) {
        $p = parse_url($_SERVER['HTTP_REFERER']);
        $origen = ($p['scheme'] ?? '') . '://' . ($p['host'] ?? '') . (isset($p['port']) ? ':' . $p['port'] : '');
    }
    $permitidos = array_filter(array_map(fn($u) => rtrim(trim($u), '/'), explode(',', $sitio . ',' . $cfg('SITE_URL_EXTRA'))));
    if (!in_array($origen, $permitidos, true)) responder(403, false, 'origin');
}

// ----- Datos (JSON o formulario clásico) -----
$bruto = file_get_contents('php://input', false, null, 0, 20000) ?: '';
$datos = str_contains($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') ? (json_decode($bruto, true) ?: []) : $_POST;
$campo = function (string $k, int $max) use ($datos): string {
    $v = is_string($datos[$k] ?? null) ? trim($datos[$k]) : '';
    $v = preg_replace('/[^\P{C}\n\t]/u', '', $v) ?? ''; // quita caracteres de control (salvo saltos y tabuladores)
    return mb_substr($v, 0, $max);
};

// Campo trampa: las personas no lo ven; si viene marcado, se finge éxito y no se envía nada
if (!empty($datos['botcheck'])) responder(200, true);

// ----- Límite de envíos por IP (5 cada 10 minutos) -----
$ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
$dirLimite = sys_get_temp_dir() . '/kraken-contacto';
if (!is_dir($dirLimite)) @mkdir($dirLimite, 0700, true);
$archivoIp = $dirLimite . '/' . hash('sha256', $ip . $cfg('HCAPTCHA_SECRET') . $cfg('SMTP_PASS'));
$ahora = time();
$envios = array_filter(
    is_file($archivoIp) ? array_map('intval', explode(',', (string) file_get_contents($archivoIp))) : [],
    fn($t) => $t > $ahora - 600
);
if (count($envios) >= 5) responder(429, false, 'rate');

// ----- Validación -----
$tiposValidos = ['Solicitar demo', 'Pedir presupuesto', 'Soporte técnico', 'Otra consulta'];
$tipo = $campo('tipo', 40);
$nombre = $campo('name', 100);
$empresa = $campo('empresa', 120);
$email = $campo('email', 150);
$telefono = $campo('telefono', 30);
$trabajadores = $campo('trabajadores', 10);
$mensaje = $campo('message', 3000);
$idioma = $campo('idioma', 20);
$acepta = $campo('acepta_privacidad', 5);
$identificacionEntrada = $campo('identificacion', 30);

// Todo es obligatorio salvo el teléfono
if (!in_array($tipo, $tiposValidos, true)) $tipo = 'Otra consulta';
if ($nombre === '' || $empresa === '' || $mensaje === '' || $acepta === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)
    || !in_array($trabajadores, ['1-10', '11-50', '51-200', '200+'], true)) {
    responder(422, false, 'invalid');
}
// CIF/NIF/NIE o SIREN/SIRET auténtico (dígito o letra de control oficial)
require __DIR__ . '/identificacion.php';
$identificacion = validarIdentificacionFiscal($identificacionEntrada);
if ($identificacion === null) responder(422, false, 'taxid');

// ----- Configuración de la demo (solo con «Solicitar demo») -----
// Claves fijas → texto para el correo. Lo que no esté en la lista se descarta.
$demo = [];
if ($tipo === 'Solicitar demo') {
    $opciones = [
        'demo_plan' => ['Plan', ['plancton' => 'Plancton', 'tiburon' => 'Tiburón', 'kraken' => 'Kraken']],
        'demo_fichaje' => ['Tipo de fichaje', ['auto' => 'Automático', 'pin' => 'PIN (código de 4 dígitos)', 'barcode' => 'Código de barras', 'qr' => 'Código QR']],
        'demo_planificacion' => ['Planificación', ['tasks' => 'Tareas', 'shifts' => 'Turnos']],
        'demo_trabajos' => ['Nombre de los trabajos', ['proyecto' => 'Proyecto', 'obra' => 'Obra', 'libre' => 'Texto libre']],
        'demo_idiomas' => ['Idiomas', ['es-fr' => 'Español y francés', 'es' => 'Solo español', 'fr' => 'Solo francés']],
        'demo_pais' => ['País de facturación', ['es' => 'España (TicketBAI / Verifactu)', 'fr' => 'Francia (Factur-X)']],
    ];
    $elegido = [];
    foreach ($opciones as $clave => [, $validas]) {
        $v = $campo($clave, 20);
        $elegido[$clave] = array_key_exists($v, $validas) ? $v : null;
    }
    // El país de facturación es obligatorio: decide el sistema de facturación de la demo
    if ($elegido['demo_pais'] === null) responder(422, false, 'invalid');
    // Lo que el plan no incluye (reparto de fábrica de la aplicación) se pide igualmente, pero marcado
    $plan = $elegido['demo_plan'];
    $noIncluido = [
        'demo_fichaje' => $elegido['demo_fichaje'] === 'auto' && $plan === 'plancton',
        'demo_planificacion' => $elegido['demo_planificacion'] === 'shifts' && $plan !== null && $plan !== 'kraken',
    ];
    foreach ($opciones as $clave => [$etiqueta, $validas]) {
        if ($elegido[$clave] === null) continue;
        $texto = $validas[$elegido[$clave]];
        if ($clave === 'demo_trabajos' && $elegido[$clave] === 'libre') {
            // Una palabra o dos (letras, espacios, apóstrofo y guion), como acepta la aplicación
            $libre = $campo('demo_trabajos_libre', 30);
            if ($libre !== '' && preg_match('/^\p{L}[\p{L}\p{M} \'’-]{0,29}$/u', $libre)) $texto .= ": «{$libre}»";
        }
        if (!empty($noIncluido[$clave])) $texto .= ' (no incluido en el plan elegido)';
        $demo[$etiqueta] = $texto;
    }
}

// ----- hCaptcha: se verifica aquí con la clave secreta (salvo que esté desactivado en el panel) -----
if ($conCaptcha) {
    $token = $campo('h-captcha-response', 5000);
    if ($token === '') responder(422, false, 'captcha');
    $peticion = http_build_query([
        'secret' => $cfg('HCAPTCHA_SECRET'),
        'response' => $token,
        'remoteip' => $ip,
        'sitekey' => $cfg('HCAPTCHA_SITEKEY'),
    ]);
    $respuesta = false;
    if (function_exists('curl_init')) {
        $ch = curl_init('https://api.hcaptcha.com/siteverify');
        curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $peticion, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10]);
        $respuesta = curl_exec($ch);
        curl_close($ch);
    } else {
        $respuesta = @file_get_contents('https://api.hcaptcha.com/siteverify', false, stream_context_create([
            'http' => ['method' => 'POST', 'header' => "Content-Type: application/x-www-form-urlencoded\r\n", 'content' => $peticion, 'timeout' => 10],
        ]));
    }
    $verificacion = is_string($respuesta) ? json_decode($respuesta, true) : null;
    if (empty($verificacion['success'])) responder(422, false, 'captcha');
}

// ----- Correo -----
require __DIR__ . '/correos.php';
date_default_timezone_set('Europe/Paris');
$sitioWeb = $sitio !== '' ? $sitio : 'https://kraken-components.cloud';
$idiomaCorto = str_starts_with(mb_strtolower($idioma), 'fr') ? 'FR' : 'ES';
$asunto = "[$tipo · $idiomaCorto] $nombre" . ($empresa !== '' ? " ($empresa)" : '');
$cuerpo = implode("\n", array_filter([
    "Nuevo mensaje desde la web de Kraken Components",
    str_repeat('-', 48),
    "Tipo de consulta: $tipo",
    "Nombre: $nombre",
    "Empresa: $empresa",
    "Identificación fiscal: {$identificacion['tipo']} {$identificacion['valor']}",
    "Email: $email",
    $telefono !== '' ? "Teléfono: $telefono" : null,
    $trabajadores !== '' ? "Número de trabajadores: $trabajadores" : null,
    "Idioma de la web: $idioma",
    ...($demo ? ['', 'Configuración de la demo:', ...array_map(fn($k, $v) => "  $k: $v", array_keys($demo), $demo)] : []),
    '',
    'Mensaje:',
    $mensaje,
    '',
    str_repeat('-', 48),
    'Política de privacidad: aceptada el ' . gmdate('Y-m-d H:i:s') . ' UTC',
    "IP: $ip",
], fn($l) => $l !== null));

$destinatarios = array_values(array_filter(array_map('trim', explode(',', $cfg('MAIL_TO')))));
$aviso = correoAviso(compact('tipo', 'nombre', 'empresa', 'identificacion', 'email', 'telefono', 'trabajadores', 'mensaje', 'idioma', 'idiomaCorto', 'ip', 'demo'), $sitioWeb, $asunto);

// 1) Aviso a Kraken: si falla, el visitante ve el error
try {
    enviarSmtp($cfg, $destinatarios, $email, $nombre, $asunto, $aviso['html'], $cuerpo);
} catch (Throwable $e) {
    error_log('contacto.php: error SMTP: ' . $e->getMessage());
    responder(502, false, 'mail');
}

$envios[] = $ahora;
@file_put_contents($archivoIp, implode(',', $envios), LOCK_EX);

// 2) Confirmación a quien escribe, en su idioma. Si falla (buzón inexistente…), solo se anota:
//    el mensaje ya ha llegado a Kraken. No repite el texto del mensaje para que el formulario
//    no sirva para mandar contenido ajeno a terceros.
try {
    $conf = correoConfirmacion(strtolower($idiomaCorto), $sitioWeb, $nombre, $tipo, $empresa);
    enviarSmtp($cfg, [$email], $destinatarios[0], $cfg('MAIL_FROM_NAME', 'Kraken Components'), $conf['asunto'], $conf['html'], $conf['texto'], true);
} catch (Throwable $e) {
    error_log('contacto.php: no se pudo enviar la confirmación: ' . $e->getMessage());
}

responder(200, true);

/* =========================================================
   CLIENTE SMTP MÍNIMO (SSL en el puerto 465 o STARTTLS en el 587)
   ========================================================= */
/**
 * Envía un correo HTML con su versión en texto plano.
 * $para: destinatarios; $responderA / $nombreResponder: a quién va la respuesta;
 * $automatico: marca el correo como respuesta automática (evita bucles con autorespondedores).
 */
function enviarSmtp(callable $cfg, array $para, string $responderA, string $nombreResponder, string $asunto, string $html, string $texto, bool $automatico = false): void
{
    $host = $cfg('SMTP_HOST');
    $puerto = (int) $cfg('SMTP_PORT', '465');
    // ssl (465) o tls (STARTTLS, 587). «none» (sin cifrar) solo se admite contra un servidor local de pruebas.
    $seguridad = strtolower($cfg('SMTP_SECURE', $puerto === 465 ? 'ssl' : 'tls'));
    if (!in_array($seguridad, ['ssl', 'tls', 'none'], true)) throw new RuntimeException("SMTP_SECURE no válido: $seguridad");
    if ($seguridad === 'none' && !in_array($host, ['127.0.0.1', 'localhost'], true)) {
        throw new RuntimeException('SMTP_SECURE=none solo se permite con un servidor SMTP local');
    }
    $usuario = $cfg('SMTP_USER');
    $de = $cfg('MAIL_FROM', $usuario);
    $deNombre = $cfg('MAIL_FROM_NAME', 'Kraken Components');
    if (!$para) throw new RuntimeException('Sin destinatarios');

    $contexto = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'SNI_enabled' => true, 'peer_name' => $host]]);
    $remoto = ($seguridad === 'ssl' ? 'ssl://' : 'tcp://') . "$host:$puerto";
    $s = @stream_socket_client($remoto, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $contexto);
    if (!$s) throw new RuntimeException("No se pudo conectar a $remoto: $errstr");
    stream_set_timeout($s, 15);

    $leer = function () use ($s): string {
        $todo = '';
        while (($linea = fgets($s, 1024)) !== false) {
            $todo .= $linea;
            if (strlen($linea) < 4 || $linea[3] !== '-') break; // última línea de la respuesta
        }
        return $todo;
    };
    $orden = function (?string $cmd, array $esperados) use ($s, $leer): string {
        if ($cmd !== null) fwrite($s, $cmd . "\r\n");
        $r = $leer();
        if (!in_array((int) substr($r, 0, 3), $esperados, true)) {
            throw new RuntimeException('SMTP: ' . trim($r) . ($cmd !== null && !str_starts_with($cmd, 'AUTH') ? " (tras «$cmd»)" : ''));
        }
        return $r;
    };

    $dominio = parse_url($cfg('SITE_URL'), PHP_URL_HOST) ?: 'localhost';
    $orden(null, [220]);
    $orden("EHLO $dominio", [250]);
    if ($seguridad === 'tls') {
        $orden('STARTTLS', [220]);
        if (!stream_socket_enable_crypto($s, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)) {
            throw new RuntimeException('No se pudo activar STARTTLS');
        }
        $orden("EHLO $dominio", [250]);
    }
    $orden('AUTH LOGIN', [334]);
    $orden(base64_encode($usuario), [334]);
    $orden(base64_encode($cfg('SMTP_PASS')), [235]);
    $orden("MAIL FROM:<$de>", [250]);
    foreach ($para as $destino) $orden("RCPT TO:<$destino>", [250, 251]);
    $orden('DATA', [354]);

    // Cabeceras: todo lo que viene del visitante va codificado (sin riesgo de inyectar cabeceras)
    $mime = fn(string $t) => '=?UTF-8?B?' . base64_encode($t) . '?=';
    $limite = 'kraken-' . bin2hex(random_bytes(8));
    $cabeceras = [
        'Date: ' . date('r'),
        'From: ' . $mime($deNombre) . " <$de>",
        'To: ' . implode(', ', array_map(fn($d) => "<$d>", $para)),
        'Reply-To: ' . $mime($nombreResponder) . " <$responderA>",
        'Subject: ' . $mime($asunto),
        // El dominio del Message-ID debe ser el del remitente (si no, los filtros antispam lo penalizan)
        'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . (substr(strrchr($de, '@') ?: '', 1) ?: $dominio) . '>',
        'MIME-Version: 1.0',
        "Content-Type: multipart/alternative; boundary=\"$limite\"",
    ];
    if ($automatico) $cabeceras[] = 'Auto-Submitted: auto-replied';
    // Texto plano primero y HTML después: el cliente muestra la última versión que sepa leer
    $parte = fn(string $tipo, string $contenido) => "--$limite\r\nContent-Type: $tipo; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($contenido), 76, "\r\n");
    $cuerpo = $parte('text/plain', $texto) . $parte('text/html', $html) . "--$limite--\r\n";
    fwrite($s, implode("\r\n", $cabeceras) . "\r\n\r\n" . $cuerpo . ".\r\n");
    $orden(null, [250]);
    $orden('QUIT', [221]);
    fclose($s);
}
