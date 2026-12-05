# NOTAS · trabajo de la noche (Etapa 2)

Memoria de trabajo. Se actualiza después de cada tarea. Al retomar: leer esto,
`git status`, `git log -5` y seguir por "Próximo paso".

## Ahora
F0 · Cierre de Etapa 1.

## Próximo paso
F0: lint y tests en el proyecto, `getSanciones` y `getEstadoTienda` desde la base,
revalidate 60 y auto-refresco.

## Hecho
- Preparación: rama `etapa-2`, specs y prototipos en el repo, esquema de la Etapa 2
  relevado por la API (`docs/esquema-etapa2.md`).

## Decisiones
- La rama `etapa-2` sale de `claude/charming-archimedes-fduy2k` y no de `master`:
  `master` no tiene la Etapa 1 (está en esa rama, todavía sin mergear). Salir de
  `master` habría tirado la Etapa 1.
- `12-etapa2.sql` no vino con los specs. Los nombres exactos se sacaron de la API
  con lecturas (ver `docs/esquema-etapa2.md`). Valores de texto que no se pueden
  leer con anon (`metodo`, `estado` de comprobantes) se asumen y se centralizan en
  un solo archivo para corregirlos fácil.
- No existe RPC para regenerar el token de un equipo: se hace con `update` a
  `equipo_tokens` con la sesión del admin.

## Bloqueado
- (nada todavía)

## Pendiente de respuesta de Toto (de antes de esta noche)
- Contadores de MVPs: con `mvp_id` suman 83; el sitio actual (texto del Sheet)
  muestra 58. Se dejó lo de la base.
- La sanción de Old Fashion tiene `jugador_id = null`; el Sheet la atribuye a
  Esteban. Si es de él, cargarle el `jugador_id` (dato, no código).

## Dependencias agregadas
- (ninguna todavía)
