# NOTAS · trabajo de la noche (Etapa 2)

Memoria de trabajo. Se actualiza después de cada tarea. Al retomar: leer esto,
`git status`, `git log -5` y seguir por "Próximo paso".

## Ahora
F1 · Cimientos del admin.

## Próximo paso
F1: separar el sitio público en el grupo de rutas `(sitio)` (para que /admin y
/equipo no tengan el navbar), clientes Supabase con sesión, `proxy.ts`, login.

## Hecho
- F0 ✔ Cierre de Etapa 1: sanciones y estado de la tienda desde la base;
  revalidate 60 en todo (también lo que queda del Sheet); auto-refresco a 60 s y
  en pausa con la pestaña oculta; etiqueta `datos-publicos` en el fetch público
  para invalidar desde el panel; `google-sheets.ts` reducido a Instagram y tienda.
  Lint (ESLint 9 + config de Next) y Vitest en el proyecto. Verificado: tsc,
  lint, test, build, y 6 rutas públicas sin errores en el navegador.
- Preparación: rama `etapa-2`, specs y prototipos en el repo, esquema de la Etapa 2
  relevado por la API (`docs/esquema-etapa2.md`).

## Decisiones
- ESLint 9 y no 10: los plugins de `eslint-config-next` 16.2 todavía apuntan a 9.
- `components/ui/**` (shadcn generado) fuera del lint. Dos `set-state-in-effect`
  heredados (carrito y use-mobile) quedan con excepción comentada: leen
  localStorage / ancho de ventana tras hidratar, que es correcto.
- `tsconfig.tsbuildinfo` sale del repo (lo regenera tsc en cada corrida).
- Se borraron del Sheet todas las lecturas que ya salían de la base. Quedan solo
  Instagram y tienda, a propósito, hasta que `fuente_*` pase a `"db"`.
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
- `eslint` 9.39.5, `eslint-config-next` 16.2.6 (dev): el script `lint` ya existía
  pero no había ESLint instalado.
- `vitest` 5.1.2 (dev): tests de las funciones puras (fixture, errores).
