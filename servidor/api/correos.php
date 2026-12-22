<?php
/* =========================================================
   PLANTILLAS DE LOS CORREOS DEL FORMULARIO
   - correoAviso():        lo que recibe Kraken (siempre en español).
   - correoConfirmacion(): el acuse que recibe quien escribe, en el
                           idioma de la página desde la que lo envió.
   HTML para correo: tablas y estilos en línea (Gmail, Outlook…),
   con los colores y el logotipo de Kraken. Cada correo lleva
   también una versión en texto plano.
   Nginx no sirve este archivo (solo contacto.php): se incluye desde PHP.
   ========================================================= */
declare(strict_types=1);

// Colores de la marca (los mismos que tailwind.config.js)
const K_TEAL = '#00a3a3';
const K_TEAL_OSCURO = '#007f80';
const K_TURQUESA = '#2ee6d6';
const K_NOCHE = '#0d1b26';
const K_FONDO = '#eef3f4';
const K_TEXTO = '#22313b';
const K_SUAVE = '#5b6b75';

const K_TITULAR = "Anton,'Arial Narrow',Impact,Arial,sans-serif";
const K_LETRA = "Inter,'Segoe UI',Helvetica,Arial,sans-serif";

/** Escapa texto para HTML. */
function h(string $t): string
{
    return htmlspecialchars($t, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** Textos de cada idioma para el correo de confirmación. */
function textosCorreo(string $idioma): array
{
    $tipos = [
        'es' => ['Solicitar demo' => 'Solicitar demo', 'Pedir presupuesto' => 'Pedir presupuesto', 'Soporte técnico' => 'Soporte técnico', 'Otra consulta' => 'Otra consulta'],
        'fr' => ['Solicitar demo' => 'Demander une démo', 'Pedir presupuesto' => 'Demander un devis', 'Soporte técnico' => 'Assistance technique', 'Otra consulta' => 'Autre demande'],
    ];
    if ($idioma === 'fr') {
        return [
            'tipos' => $tipos['fr'],
            'asunto' => 'Nous avons bien reçu votre message — Kraken Components',
            'previo' => 'Merci de nous avoir écrit. Nous vous répondrons dans les plus brefs délais.',
            'etiqueta' => 'Message reçu',
            'gracias' => 'Merci,',
            'entrada' => 'Nous avons bien reçu votre demande. Un membre de notre équipe l’étudie et vous répondra dans les plus brefs délais.',
            'resumen' => 'Votre demande',
            'tipo' => 'Type de demande',
            'empresa' => 'Entreprise',
            'fecha' => 'Date',
            'formatoFecha' => 'd/m/Y',
            'pasosTitulo' => 'Prochaines étapes',
            // Étapes selon le type de demande (clé = valeur du formulaire, en espagnol)
            'pasos' => [
                'Solicitar demo' => [
                    'Nous étudions votre demande et préparons votre démo.',
                    'Nous vous envoyons l’accès à la démo par e-mail, depuis notre application, dès qu’elle est confirmée.',
                ],
                'Pedir presupuesto' => [
                    'Nous étudions votre demande.',
                    'Nous vous contactons pour préciser vos besoins, si nécessaire, et vous envoyons votre devis.',
                ],
                'Soporte técnico' => [
                    'Notre équipe technique étudie votre demande.',
                    'Nous vous répondons par e-mail avec la solution ou les informations dont nous avons besoin.',
                ],
                'Otra consulta' => [
                    'Nous étudions votre message.',
                    'Nous vous répondons par e-mail dans les plus brefs délais.',
                ],
            ],
            'responder' => 'Vous souhaitez ajouter quelque chose ? Répondez simplement à cet e-mail.',
            'pie' => 'Vous recevez cet e-mail parce que vous avez envoyé le formulaire de contact de kraken-components.cloud. Si ce n’est pas vous, ignorez-le : aucune autre communication ne vous sera envoyée.',
            'privacidad' => 'Politique de confidentialité',
            'urlPrivacidad' => '/fr/confidentialite.html',
            'urlInicio' => '/fr/',
        ];
    }
    return [
        'tipos' => $tipos['es'],
        'asunto' => 'Hemos recibido tu mensaje — Kraken Components',
        'previo' => 'Gracias por escribirnos. Te responderemos lo antes posible.',
        'etiqueta' => 'Mensaje recibido',
        'gracias' => 'Gracias,',
        'entrada' => 'Hemos recibido tu solicitud. Alguien de nuestro equipo la está revisando y te responderá lo antes posible.',
        'resumen' => 'Tu solicitud',
        'tipo' => 'Tipo de consulta',
        'empresa' => 'Empresa',
        'fecha' => 'Fecha',
        'formatoFecha' => 'd/m/Y',
        'pasosTitulo' => 'Próximos pasos',
        // Pasos según el tipo de consulta (clave = valor del formulario)
        'pasos' => [
            'Solicitar demo' => [
                'Revisamos tu solicitud y preparamos tu demo.',
                'Te enviamos el acceso a la demo por correo, desde nuestra aplicación, en cuanto esté confirmada.',
            ],
            'Pedir presupuesto' => [
                'Revisamos tu solicitud.',
                'Te contactamos para concretar lo que necesitas, si hace falta, y te enviamos el presupuesto.',
            ],
            'Soporte técnico' => [
                'Nuestro equipo técnico revisa tu consulta.',
                'Te respondemos por correo con la solución o con lo que necesitemos saber.',
            ],
            'Otra consulta' => [
                'Revisamos tu mensaje.',
                'Te respondemos por correo lo antes posible.',
            ],
        ],
        'responder' => '¿Quieres añadir algo? Basta con responder a este correo.',
        'pie' => 'Recibes este correo porque has enviado el formulario de contacto de kraken-components.cloud. Si no has sido tú, ignóralo: no te enviaremos nada más.',
        'privacidad' => 'Política de privacidad',
        'urlPrivacidad' => '/privacidad.html',
        'urlInicio' => '/',
    ];
}

/* ---------- Piezas comunes ---------- */

/** Botón «a prueba de Outlook» (tabla con fondo). */
function botonCorreo(string $url, string $texto, string $fondo = K_TEAL, string $color = '#ffffff'): string
{
    return '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
        . '<td bgcolor="' . $fondo . '" style="border-radius:999px;background:' . $fondo . ';">'
        . '<a href="' . h($url) . '" target="_blank" style="display:inline-block;padding:13px 28px;font-family:' . K_LETRA . ';font-size:15px;font-weight:700;color:' . $color . ';text-decoration:none;border-radius:999px;">'
        . h($texto) . '</a></td></tr></table>';
}

/** Filas «etiqueta: valor» sobre fondo de color. $filas: [[etiqueta, valorHtml], …] */
function filasDatos(array $filas, string $colorEtiqueta, string $colorValor, string $borde): string
{
    $html = '';
    foreach ($filas as $i => [$etiqueta, $valor]) {
        $linea = $i > 0 ? "border-top:1px solid $borde;" : '';
        $html .= '<tr><td style="' . $linea . 'padding:11px 0;font-family:' . K_LETRA . ';font-size:13px;color:' . $colorEtiqueta . ';width:38%;vertical-align:top;">' . h($etiqueta) . '</td>'
            . '<td style="' . $linea . 'padding:11px 0;font-family:' . K_LETRA . ';font-size:15px;font-weight:600;color:' . $colorValor . ';vertical-align:top;">' . $valor . '</td></tr>';
    }
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">' . $html . '</table>';
}

/**
 * Esqueleto del correo: cabecera con logotipo, portada oscura, secciones y pie.
 * $o: idioma, sitio, previo (texto de vista previa), etiqueta, tituloHtml, entradaHtml,
 *     secciones (HTML de cada franja, ya con su fondo), pieHtml.
 */
function plantillaCorreo(array $o): string
{
    $sitio = $o['sitio'];
    $logo = h($sitio . '/img/icon-192.png');
    $logoQr = h($sitio . '/img/logo-192.png');
    $inicio = h($sitio . ($o['urlInicio'] ?? '/'));

    return '<!DOCTYPE html><html lang="' . h($o['idioma']) . '"><head><meta charset="utf-8">'
        . '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light">'
        . '<title>Kraken Components</title>'
        . '<style>@media (max-width:620px){.col{display:block!important;width:100%!important;max-width:100%!important}.pad{padding-left:24px!important;padding-right:24px!important}.tit{font-size:34px!important}.qr{margin:24px auto 0!important}}</style>'
        . '</head><body style="margin:0;padding:0;background:' . K_FONDO . ';">'
        // Texto de vista previa (lo que se ve en la bandeja de entrada)
        . '<div style="display:none;max-height:0;overflow:hidden;opacity:0;">' . h($o['previo']) . '</div>'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="' . K_FONDO . '" style="background:' . K_FONDO . ';"><tr><td align="center" style="padding:24px 12px;">'
        . '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;">'

        // Cabecera: logotipo y nombre
        . '<tr><td class="pad" style="padding:22px 40px;border-bottom:3px solid ' . K_TEAL . ';">'
        . '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
        . '<td style="vertical-align:middle;"><a href="' . $inicio . '" target="_blank"><img src="' . $logo . '" width="44" height="44" alt="Kraken" style="display:block;border:0;"></a></td>'
        . '<td style="vertical-align:middle;padding-left:12px;font-family:' . K_TITULAR . ';font-size:22px;letter-spacing:1px;color:' . K_NOCHE . ';text-transform:uppercase;">Kraken <span style="color:' . K_TEAL . ';">Components</span></td>'
        . '</tr></table></td></tr>'

        // Portada oscura: texto a la izquierda y logotipo con QR a la derecha
        . '<tr><td bgcolor="' . K_NOCHE . '" class="pad" style="background:' . K_NOCHE . ';background-image:linear-gradient(135deg,' . K_NOCHE . ' 55%,#103a42 100%);padding:40px 40px 44px;">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
        . '<td class="col" style="vertical-align:middle;width:64%;">'
        . '<div style="font-family:' . K_LETRA . ';font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:' . K_TURQUESA . ';">' . h($o['etiqueta']) . '</div>'
        . '<h1 class="tit" style="margin:12px 0 14px;font-family:' . K_TITULAR . ';font-weight:400;font-size:40px;line-height:1.1;color:#ffffff;text-transform:uppercase;">' . $o['tituloHtml'] . '</h1>'
        . '<p style="margin:0;font-family:' . K_LETRA . ';font-size:15px;line-height:1.6;color:#c9d6dc;">' . $o['entradaHtml'] . '</p>'
        . '</td>'
        . '<td class="col" align="right" style="vertical-align:middle;width:36%;">'
        . '<div class="qr" style="width:150px;margin-left:auto;background:#ffffff;border-radius:16px;padding:10px;border:3px solid ' . K_TURQUESA . ';">'
        . '<img src="' . $logoQr . '" width="150" height="150" alt="" style="display:block;width:150px;height:auto;border:0;"></div>'
        . '</td></tr></table></td></tr>'

        . implode('', $o['secciones'])

        // Pie
        . '<tr><td bgcolor="' . K_NOCHE . '" class="pad" align="center" style="background:' . K_NOCHE . ';padding:28px 40px;">'
        . '<a href="' . $inicio . '" target="_blank" style="font-family:' . K_TITULAR . ';font-size:16px;letter-spacing:1px;color:#ffffff;text-decoration:none;text-transform:uppercase;">kraken-components.cloud</a>'
        . '<p style="margin:12px 0 0;font-family:' . K_LETRA . ';font-size:12px;line-height:1.6;color:#8fa3ad;">' . $o['pieHtml'] . '</p>'
        . '</td></tr>'

        . '</table></td></tr></table></body></html>';
}

/* ---------- Correo de confirmación (para quien escribe) ---------- */

function correoConfirmacion(string $idioma, string $sitio, string $nombre, string $tipo, string $empresa): array
{
    $t = textosCorreo($idioma);
    $tipoTraducido = $t['tipos'][$tipo] ?? $tipo;
    $nombreCorto = h(mb_substr($nombre, 0, 40));
    $pasos = $t['pasos'][$tipo] ?? $t['pasos']['Otra consulta'];

    $filas = [[$t['tipo'], h($tipoTraducido)]];
    if ($empresa !== '') $filas[] = [$t['empresa'], h($empresa)];
    $filas[] = [$t['fecha'], h(date($t['formatoFecha']))];

    // Pasos numerados: círculo turquesa con el número y el texto al lado
    $pasosHtml = '';
    foreach ($pasos as $i => $paso) {
        $pasosHtml .= '<tr><td style="width:44px;padding:0 0 16px;vertical-align:top;">'
            . '<div style="width:32px;height:32px;line-height:32px;border-radius:50%;background:' . K_TEAL . ';text-align:center;font-family:' . K_TITULAR . ';font-size:16px;color:#ffffff;">' . ($i + 1) . '</div></td>'
            . '<td style="padding:5px 0 16px;vertical-align:top;font-family:' . K_LETRA . ';font-size:15px;line-height:1.6;color:' . K_TEXTO . ';">' . h($paso) . '</td></tr>';
    }

    $secciones = [
        // Franja turquesa: resumen de la solicitud
        '<tr><td bgcolor="' . K_TEAL_OSCURO . '" class="pad" style="background:' . K_TEAL_OSCURO . ';background-image:linear-gradient(135deg,' . K_TEAL . ',' . K_TEAL_OSCURO . ');padding:32px 40px;">'
        . '<h2 style="margin:0 0 10px;font-family:' . K_TITULAR . ';font-weight:400;font-size:26px;color:#ffffff;text-transform:uppercase;">' . h($t['resumen']) . '</h2>'
        . filasDatos($filas, '#d3f3f1', '#ffffff', 'rgba(255,255,255,.25)')
        . '</td></tr>',
        // Franja blanca: próximos pasos según el tipo de consulta
        '<tr><td class="pad" style="padding:36px 40px 40px;">'
        . '<h2 style="margin:0 0 20px;font-family:' . K_TITULAR . ';font-weight:400;font-size:26px;line-height:1.15;color:' . K_NOCHE . ';text-transform:uppercase;">' . h($t['pasosTitulo']) . '</h2>'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">' . $pasosHtml . '</table>'
        . '<p style="margin:10px 0 0;padding-top:20px;border-top:1px solid #e1e8eb;font-family:' . K_LETRA . ';font-size:14px;line-height:1.6;color:' . K_SUAVE . ';">' . h($t['responder']) . '</p>'
        . '</td></tr>',
    ];

    $html = plantillaCorreo([
        'idioma' => $idioma,
        'sitio' => $sitio,
        'urlInicio' => $t['urlInicio'],
        'previo' => $t['previo'],
        'etiqueta' => $t['etiqueta'],
        'tituloHtml' => h($t['gracias']) . '<br><span style="color:' . K_TURQUESA . ';">' . $nombreCorto . '</span>',
        'entradaHtml' => h($t['entrada']),
        'secciones' => $secciones,
        'pieHtml' => h($t['pie']) . '<br><a href="' . h($sitio . $t['urlPrivacidad']) . '" target="_blank" style="color:' . K_TURQUESA . ';">' . h($t['privacidad']) . '</a>',
    ]);

    $texto = implode("\n", array_filter([
        'Kraken Components',
        '',
        $t['gracias'] . ' ' . mb_substr($nombre, 0, 40),
        $t['entrada'],
        '',
        $t['resumen'] . ':',
        '- ' . $t['tipo'] . ': ' . $tipoTraducido,
        $empresa !== '' ? '- ' . $t['empresa'] . ': ' . $empresa : null,
        '- ' . $t['fecha'] . ': ' . date($t['formatoFecha']),
        '',
        $t['pasosTitulo'] . ':',
        ...array_map(fn($p, $i) => ($i + 1) . '. ' . $p, $pasos, array_keys($pasos)),
        '',
        $t['responder'],
        '',
        '--',
        $t['pie'],
        $t['privacidad'] . ': ' . $sitio . $t['urlPrivacidad'],
    ], fn($l) => $l !== null));

    return ['asunto' => $t['asunto'], 'html' => $html, 'texto' => $texto];
}

/* ---------- Aviso interno (para Kraken) ---------- */

function correoAviso(array $d, string $sitio, string $asunto): array
{
    $idiomaCorto = $d['idiomaCorto'];
    $mailto = 'mailto:' . rawurlencode($d['email']) . '?subject=' . rawurlencode('Re: ' . $asunto);

    $filas = [['Nombre', h($d['nombre'])]];
    if ($d['empresa'] !== '') $filas[] = ['Empresa', h($d['empresa'])];
    if (!empty($d['identificacion'])) {
        // Validado en identificacion.php (solo cifras y letras). Empresas francesas: enlace a su ficha pública
        ['tipo' => $tipoId, 'valor' => $valorId] = $d['identificacion'];
        $valorHtml = h($valorId);
        if ($tipoId === 'SIREN' || $tipoId === 'SIRET') {
            $valorHtml = '<a href="https://annuaire-entreprises.data.gouv.fr/entreprise/' . h(substr($valorId, 0, 9))
                . '" style="color:' . K_TEAL_OSCURO . ';">' . $valorHtml . '</a>';
        }
        $filas[] = [$tipoId, $valorHtml];
    }
    $filas[] = ['Email', '<a href="mailto:' . h($d['email']) . '" style="color:' . K_TEAL_OSCURO . ';">' . h($d['email']) . '</a>'];
    if ($d['telefono'] !== '') $filas[] = ['Teléfono', '<a href="tel:' . h(preg_replace('/[^\d+]/', '', $d['telefono']) ?? '') . '" style="color:' . K_TEAL_OSCURO . ';">' . h($d['telefono']) . '</a>'];
    if ($d['trabajadores'] !== '') $filas[] = ['Trabajadores', h($d['trabajadores'])];
    $filas[] = ['Idioma de la web', h($d['idioma']) . ' (' . $idiomaCorto . ')'];

    $secciones = [
        // Datos de contacto
        '<tr><td class="pad" style="padding:32px 40px 8px;">'
        . '<h2 style="margin:0 0 6px;font-family:' . K_TITULAR . ';font-weight:400;font-size:24px;color:' . K_NOCHE . ';text-transform:uppercase;">Datos de contacto</h2>'
        . filasDatos($filas, K_SUAVE, K_TEXTO, '#e1e8eb')
        . '</td></tr>',
    ];
    // Configuración de la demo pedida (solo con «Solicitar demo»): valores ya validados en contacto.php
    if (!empty($d['demo'])) {
        $secciones[] = '<tr><td class="pad" style="padding:24px 40px 8px;">'
            . '<h2 style="margin:0 0 6px;font-family:' . K_TITULAR . ';font-weight:400;font-size:24px;color:' . K_NOCHE . ';text-transform:uppercase;">Configuración de la demo</h2>'
            . filasDatos(array_map(fn($k, $v) => [$k, h($v)], array_keys($d['demo']), $d['demo']), K_SUAVE, K_TEXTO, '#e1e8eb')
            . '</td></tr>';
    }
    $secciones = [...$secciones,
        // Mensaje
        '<tr><td class="pad" style="padding:24px 40px 36px;">'
        . '<h2 style="margin:0 0 12px;font-family:' . K_TITULAR . ';font-weight:400;font-size:24px;color:' . K_NOCHE . ';text-transform:uppercase;">Mensaje</h2>'
        . '<div style="padding:18px 20px;background:#f3f8f8;border-left:4px solid ' . K_TEAL . ';border-radius:8px;font-family:' . K_LETRA . ';font-size:15px;line-height:1.65;color:' . K_TEXTO . ';">' . nl2br(h($d['mensaje'])) . '</div>'
        . '<div style="height:24px;line-height:24px;">&nbsp;</div>'
        . botonCorreo($mailto, 'Responder a ' . mb_substr($d['nombre'], 0, 30))
        . '</td></tr>',
    ];

    $html = plantillaCorreo([
        'idioma' => 'es',
        'sitio' => $sitio,
        'previo' => $d['tipo'] . ' · ' . $d['nombre'] . ' — ' . mb_substr($d['mensaje'], 0, 90),
        'etiqueta' => 'Nuevo mensaje desde la web · ' . $idiomaCorto,
        'tituloHtml' => h($d['tipo']),
        'entradaHtml' => '<strong style="color:#ffffff;">' . h($d['nombre']) . '</strong>' . ($d['empresa'] !== '' ? ' · ' . h($d['empresa']) : '')
            . '<br>Al pulsar «Responder» en tu correo, la respuesta le llega directamente.',
        'secciones' => $secciones,
        'pieHtml' => 'Política de privacidad aceptada el ' . h(gmdate('d/m/Y H:i')) . ' UTC · IP ' . h($d['ip']),
    ]);

    return ['html' => $html];
}
