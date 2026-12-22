<?php
/* =========================================================
   IDENTIFICACIÓN FISCAL DE LA EMPRESA
   Comprueba que un CIF/NIF/NIE (España) o un SIREN/SIRET (Francia)
   es auténtico según su dígito o letra de control oficial.
   La misma comprobación está en js/formulario.js (aviso inmediato);
   la que cuenta es esta. Nginx no sirve este archivo (solo contacto.php).
   ========================================================= */
declare(strict_types=1);

/**
 * Valida el identificador y devuelve ['tipo' => 'CIF'|'NIF'|'NIE'|'SIREN'|'SIRET', 'valor' => normalizado],
 * o null si no es válido. Admite espacios, puntos y guiones, y el prefijo de IVA «ES» / «FRxx».
 */
function validarIdentificacionFiscal(string $entrada): ?array
{
    $v = strtoupper(preg_replace('/[\s.\-\/]/', '', $entrada) ?? '');
    if ($v === '' || strlen($v) > 20) return null;

    // Prefijo de IVA intracomunitario: ESB12345674 → B12345674; FR + 2 caracteres de clave + SIREN
    if (preg_match('/^ES([0-9A-Z]\d{7}[0-9A-Z])$/', $v, $m)) $v = $m[1];
    if (preg_match('/^FR[0-9A-Z]{2}(\d{9})$/', $v, $m)) $v = $m[1];

    // Francia: SIREN (9 cifras) o SIRET (14 cifras), clave de Luhn
    if (preg_match('/^\d{9}$/', $v)) return luhnValido($v) ? ['tipo' => 'SIREN', 'valor' => $v] : null;
    if (preg_match('/^\d{14}$/', $v)) {
        // La Poste (SIREN 356000000): sus SIRET usan otra regla, la suma de las cifras es múltiplo de 5
        $ok = str_starts_with($v, '356000000') ? array_sum(str_split($v)) % 5 === 0 : luhnValido($v);
        return $ok ? ['tipo' => 'SIRET', 'valor' => $v] : null;
    }

    // España: DNI (NIF de persona física), NIE y CIF / NIF de entidad
    $letras = 'TRWAGMYFPDXBNJZSQVHLCKE';
    if (preg_match('/^(\d{8})([A-Z])$/', $v, $m)) {
        return $letras[(int) $m[1] % 23] === $m[2] ? ['tipo' => 'NIF', 'valor' => $v] : null;
    }
    if (preg_match('/^([XYZ])(\d{7})([A-Z])$/', $v, $m)) {
        $numero = (int) (strpos('XYZ', $m[1]) . $m[2]);
        return $letras[$numero % 23] === $m[3] ? ['tipo' => 'NIE', 'valor' => $v] : null;
    }
    if (preg_match('/^([ABCDEFGHJKLMNPQRSUVW])(\d{7})([0-9A-J])$/', $v, $m)) {
        // Suma de las posiciones pares + dobles de las impares (sumando sus cifras)
        $suma = 0;
        foreach (str_split($m[2]) as $i => $c) {
            $n = (int) $c;
            $suma += $i % 2 === 0 ? intdiv($n * 2, 10) + ($n * 2) % 10 : $n;
        }
        $control = (10 - $suma % 10) % 10;
        $letraControl = 'JABCDEFGHI'[$control];
        // Según el tipo de entidad, el control es letra (P Q R S W N K L M), cifra (A B E H) o cualquiera de las dos
        $esperado = match (true) {
            str_contains('PQRSWNKLM', $m[1]) => [$letraControl],
            str_contains('ABEH', $m[1]) => [(string) $control],
            default => [(string) $control, $letraControl],
        };
        return in_array($m[3], $esperado, true) ? ['tipo' => 'CIF', 'valor' => $v] : null;
    }

    return null;
}

/** Algoritmo de Luhn (clave de SIREN y SIRET). */
function luhnValido(string $cifras): bool
{
    $suma = 0;
    foreach (array_reverse(str_split($cifras)) as $i => $c) {
        $n = (int) $c * ($i % 2 === 1 ? 2 : 1);
        $suma += $n > 9 ? $n - 9 : $n;
    }
    return $suma % 10 === 0;
}
