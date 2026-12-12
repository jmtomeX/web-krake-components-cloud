---
name: mensaje-commit
description: Úsalo SIEMPRE al terminar cualquier modificación de archivos en este proyecto (código, textos, estilos, configuración, documentación). Sube la versión en package.json según el tipo de cambio (feat, fix, docs…) y entrega, en castellano, un mensaje de commit corto con tipo y versión.
---

# Mensaje de commit con tipo y versión

Cada vez que se modifique algo en el proyecto, al terminar:

1. **Elige el tipo** (Conventional Commits):

   | Tipo | Cuándo | Versión (semver) |
   |---|---|---|
   | `feat` | Función o sección nueva, cambio visible para el visitante | sube la **menor**: 1.3.2 → 1.4.0 |
   | `fix` | Corrige un error | sube el **parche**: 1.3.2 → 1.3.3 |
   | `style` | Solo aspecto visual o formato, sin cambiar el comportamiento | parche |
   | `refactor` | Reorganiza código sin cambiar lo que hace | parche |
   | `perf` | Mejora de rendimiento | parche |
   | `docs` | README, comentarios o textos de documentación | parche |
   | `ci` | Workflows de GitHub Actions o despliegue | parche |
   | `build` | Dependencias, Tailwind, generador `build.js` | parche |
   | `chore` | Mantenimiento que no encaja en lo anterior | parche |

   Si el cambio rompe algo existente (por ejemplo, cambia URLs publicadas), añade `!` al tipo (`feat!`) y sube la **mayor**: 1.3.2 → 2.0.0.
   Si hay varios tipos en el mismo cambio, usa el de más peso (`feat` > `fix` > el resto).

2. **Sube la versión** en `package.json` (campo `"version"`). Parte de la versión mayor entre la de `package.json` y la del último commit (`git log --oneline -1`), para no repetir números.

3. **Compila** si el cambio afecta a la web (`npm run build`) y comprueba que termina con `✓`.

4. **Entrega el mensaje** al final de la respuesta, en castellano, en un bloque de código, con este formato:

   ```
   <tipo>: vX.Y.Z — <qué cambia, en una línea>

   - <detalle opcional>
   - <detalle opcional>
   ```

   - Título de una sola línea, en imperativo o descriptivo, sin punto final.
   - Como mucho 2–3 viñetas breves; si el título lo dice todo, sin viñetas.
   - Si eres tú quien hace el commit (solo cuando el usuario lo pida), termina el mensaje con la línea de atribución que indique el sistema.

5. **No hagas el commit ni el push** salvo que el usuario lo pida.

## Ejemplos

```
feat: v1.4.0 — Sección de facturación electrónica

- Tarjetas por territorio y preguntas frecuentes (ES/FR).
```

```
fix: v1.3.3 — El botón «Importar Excel» no abría la ventana en Safari
```

```
ci: v1.3.4 — Despliegue automático en GitHub Pages
```

## Recordatorios del proyecto

- Responde siempre en castellano, también el resumen final y el mensaje del commit.
- Las versiones van en `package.json`; los commits anteriores siguen el formato «vX.Y.Z — …».
