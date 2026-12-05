# Esquema de la Etapa 2, tal como lo ve la API

> **Actualizado con los SQL reales.** Toto pasó `12-etapa2.sql` y
> `13-ajustes-sitio.sql`: la sección "Confirmado con los SQL" (al final) manda
> sobre todo lo que sigue, que es lo que se había deducido sondeando la API.

Este archivo se armó primero sondeando la API de PostgREST con la clave anon,
**solo con lecturas**:

- Funciones: `GET /rpc/<f>?<param inventado>=1`. Los GET de RPC corren en una
  transacción de solo lectura y, con un parámetro que no existe, PostgREST ni
  siquiera resuelve la función: devuelve PGRST202 con la firma real como pista.
- Columnas: `GET /<tabla>?select=<col>&limit=0`. Postgres valida que la columna
  exista antes de chequear permisos: `42703` = no existe; `permission denied` o
  `[]` = existe.

Lo que **no** se pudo saber así: tipos exactos, valores permitidos de los campos
de texto (por ejemplo `metodo` o `estado`) y la forma de las filas que devuelven
`cuenta_por_token` y `comprobantes_por_token` (con un token falso devuelven `[]`).
Lo que se asumió está en `lib/plata/esquema.ts` y en NOTAS.md → Decisiones.

## Funciones (RPC)

| Función | Parámetros | Quién | Notas |
|---|---|---|---|
| `token_valido` | `p_token` | anon | devuelve `false` con un token falso |
| `cuenta_por_token` | `p_token` | anon | devuelve filas (`[]` con token falso) |
| `comprobantes_por_token` | `p_token` | anon | devuelve filas |
| `datos_pago_por_token` | `p_token` | anon | devuelve un JSON (`null` con token falso) |
| `registrar_comprobante` | `p_token, p_archivo, p_monto, p_metodo, p_fecha, p_nota` | anon | |
| `aprobar_comprobante` | `p_id, p_cargo_ids` | admin | anon: `permission denied`. `p_cargo_ids` opcional |
| `rechazar_comprobante` | `p_id, p_motivo` | admin | |
| `registrar_pago_equipo` | `p_equipo, p_monto, p_metodo, p_fecha, p_nota, p_cargo_ids` | admin | |
| `generar_cargos` | `p_torneo, p_concepto, p_periodo, p_monto, p_vence` | admin | |
| `sponsor_click` | `p_id, p_lugar` | anon | |

No hay función para regenerar el token de un equipo: se hace con un `update` a
`equipo_tokens` con la sesión del admin (RLS decide).

## Tablas y vistas nuevas o con columnas nuevas

| Tabla / vista | Columnas encontradas |
|---|---|
| `comprobantes` | id, equipo_id, creado_en, monto, metodo, nota, estado, revisado_en, revisado_por, archivo_path, fecha_pago, motivo_rechazo |
| `cargos` | id, equipo_id, torneo_id, creado_en, monto, concepto_id, periodo, vence_el |
| `pagos` | id, creado_en, fecha, monto, metodo, nota, cargo_id, referencia |
| `conceptos` | id, nombre, activo, monto_sugerido |
| `gastos` | id, torneo_id, fecha, monto, categoria, descripcion, comprobante_url |
| `inventario` | id, item, cantidad, nota, estado |
| `config_privada` | clave, valor |
| `equipo_tokens` | equipo_id, token, creado_en |
| `admins` | user_id, nombre, rol, creado_en |
| `v_deuda_equipos` | equipo_id, equipo, cargado, pagado, saldo, comprobantes_pendientes |
| `v_sponsor_stats` | sponsor_id, nombre, nivel, clics_total, clics_30d, activo |
| `v_sponsors_activos` | id, nombre, nivel, logo_url, link, texto, orden |
| `sponsors` | id, nombre, activo, orden, nivel, logo_url, link, texto, desde, hasta |
| `sponsor_clicks` | id, creado_en, sponsor_id, lugar |
| `productos` | id, nombre, activo, orden, tipo, precio, descripcion, imagen_url, talles, colores (no hay `agotado` ni `stock`) |
| `instagram` | id, activo, orden, imagen_url, link, texto |

Con la clave anon, `cargos`, `pagos`, `gastos`, `conceptos`, `inventario`,
`equipo_tokens`, `admins`, `config_privada`, `comprobantes` y `v_deuda_equipos`
devuelven `permission denied`, como corresponde.

## `config` (pública)

`seccion_tienda`, `seccion_instagram`, `seccion_sanciones`, `seccion_playoffs`
(**false**), `seccion_palmares`, `sponsors_popup` (`{activo, frecuencia_horas}`),
`fuente_tienda` y `fuente_instagram` (`"sheet"`), `horarios_fecha`
(`{dia, desde, lugar}`), `ascensos_descensos` (`{bajan, suben}`), y
`cuota_por_fecha`, que se leyó antes y ya no aparece.

## Lo que agregó `13-ajustes-sitio.sql` (relevado el 5/12 con la clave anon)

El archivo SQL no está en el repo ni se subió: lo que sigue sale de leer la API.

| Objeto | Encontrado |
|---|---|
| `horarios_torneo` | id, torneo_id (bigint), dia_semana (smallint), hora (text), lugar (text), frecuencia (text), desde_el (date), hasta_el (date), nota. Vacía. |
| `torneos` | + `categoria` (text: mixto / masculino / femenino), + `playoff` (jsonb) |
| `torneos.playoff` | en Oro y Plata: `{activo, siembra_de, clasifican, cruce: "1_vs_ultimo", tercer_puesto, mejor_de, mejor_de_final}` |
| `sponsors` / `v_sponsors_activos` | + `boton` |
| `config.sitio` | `{temporada, titulo, descripcion, fecha_inicio, fecha_fin_texto, direccion, maps_url (null), reglamento_url (null), reglas[]}` |
| `proximas_jornadas(p_cuantas int)` | filas: dia, hora, lugar, torneo_id, torneo, categoria, fecha_numero, nota. Hoy vacía. |
| `jornadas_entre(p_torneo, p_desde date, p_hasta date)` | mismas columnas que `proximas_jornadas` |
| `fechas_sugeridas(p_torneo, p_cuantas, p_desde date)` | `returns setof date` (confirmado en el SQL 13). |
| `info_borrado_torneo(p_id)`, `borrar_torneo(p_id)` | con anon: `permission denied` (bien). Forma de la fila: ver "Confirmado con los SQL". |

~~Supuestos~~ (ver "Confirmado con los SQL": `dia_semana` resultó ser ISO 1–7, no 0–6).

## Confirmado con los SQL (12-etapa2.sql y 13-ajustes-sitio.sql)

| Qué | Según el SQL | Cambio en el código |
|---|---|---|
| `horarios_torneo.dia_semana` | **ISO: 1 = lunes … 6 = sábado, 7 = domingo**, `check (between 1 and 7)`; `desde_el` tiene que caer en ese día (`extract(isodow)`) | Se había supuesto 0 = domingo … 6 = sábado. Corregido en `lib/horarios/esquema.ts` (`DIAS_ISO`, `nombreDia`, `diaDeLaSemana` devuelve ISO), en el formulario y en la validación del servidor. Tests con domingo = 7. |
| `horarios_torneo.frecuencia` | `'semanal'` / `'quincenal'`; `quincenal` exige `desde_el` | Era lo supuesto. |
| `horarios_torneo.hora` | texto `HH:MM` (check `^[0-2][0-9]:[0-5][0-9]$`) | El panel guarda `HH:MM`. |
| `jornadas_entre(p_desde, p_hasta, p_torneo)` / `proximas_jornadas(p_cuantas)` | filas `dia, torneo_id, torneo, categoria, hora, lugar, nota, fecha_numero`; el lugar ya viene con el de `config.horarios_fecha` si falta; `proximas_jornadas` solo de torneos activos y visibles, los próximos 120 días | Coincide con `Jornada`. |
| `fechas_sugeridas` | `setof date`; si `p_desde` es null arranca en el primer `desde_el` | El panel pasa la fecha de hoy. |
| `info_borrado_torneo(p_id)` | **una fila**: `fechas, partidos_jugados, inscripciones, sanciones, campeones, cuotas, pagos` (bigint) y `torneos_que_heredan` (texto "A, B" o null); sin filas si no es admin pleno | `lib/admin/borrado.ts` reescrito con esa forma exacta (3 tests). |
| `borrar_torneo(p_id)` | rechaza con `'Este torneo tiene pagos registrados. No se puede borrar: ocultalo (visible = no).'`; borra cuotas sin pagos y el resto en cascada; `hereda_de` pasa a null en las copas | El mensaje se muestra tal cual y el panel ofrece "Ocultar del sitio". |
| `cargos_por_token(p_token)` | `cargo_id, torneo, concepto, periodo, monto, vence_el, pagado, saldo` | La página del capitán usaba `cuenta_por_token` y adivinaba la forma. Ahora usa esta (lista de cuotas y saldo = suma de `saldo`). |
| `pagos_por_token(p_token)` | `fecha, metodo, monto, periodo` | Nueva sección "Pagos registrados" en la página del capitán. |
| `comprobantes_por_token(p_token)` | `id, monto, metodo, fecha_pago, estado, motivo_rechazo, creado_en` (los 30 más nuevos) | Normalizador con esa forma exacta. |
| `datos_pago_por_token(p_token)` | el jsonb de `config_privada.datos_pago`: `alias, cbu, titular, efectivo_donde, efectivo_cuando, mercado_pago_link, whatsapp` (null si el token no vale) | Normalizador exacto (Mercado Pago no se usa). |
| `cuenta_por_token(p_token)` | no está en estos SQL (viene de uno anterior). Por la API: `equipo, torneo, cargado, pagado, saldo` | Se usa **solo para el nombre del equipo** (ninguna de las otras lo trae); el escudo se busca por ese nombre. |
| `comprobantes.metodo`, `pagos` | `check ('transferencia','mercado_pago','efectivo','otro')` | Etiquetas exactas. El capitán ofrece transferencia y efectivo. |
| `comprobantes.estado` | `check ('pendiente','aprobado','rechazado')` | Exacto (antes se aceptaban variantes). |
| `registrar_comprobante` | `p_archivo` tiene que empezar con `"<token>/"`; máximo 5 pendientes; falla si el equipo no debe nada | Ya se cumplía. Los mensajes de error ahora se muestran en criollo. |
| `cargos.anulado` | columna booleana; todas las funciones filtran `not anulado` | El panel no la filtraba: ahora las cuotas anuladas no aparecen. |
| Storage `comprobantes` | el capitán sube a la carpeta de su token; el admin solo ve y borra | El admin **no puede subir** el comprobante de un gasto (`gastos/…`): pedido de SQL en `docs/pedidos-sql.md`. |
| `torneos.categoria` | `not null default 'mixto'`, check mixto/masculino/femenino | Coincide. |
| `torneos.playoff` | jsonb `activo, siembra_de, clasifican, cruce ('1_vs_ultimo'), tercer_puesto, mejor_de, mejor_de_final` | Coincide. |
| `config.sitio` | `temporada, titulo, descripcion, fecha_inicio, fecha_fin_texto, direccion, maps_url, reglas[], reglamento_url` | Coincide. |
| `sponsors.boton`, `v_sponsors_activos.boton` | columna texto | Coincide. |
