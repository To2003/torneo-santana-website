# Esquema de la Etapa 2, tal como lo ve la API

`12-etapa2.sql` no está en el repo ni llegó con los specs. Este archivo se armó
sondeando la API de PostgREST con la clave anon, **solo con lecturas**:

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
| `fechas_sugeridas(p_torneo, p_cuantas, p_desde date)` | devuelve filas; los nombres de columna no se pudieron adivinar (vacía). El código toma el primer valor con forma de fecha de cada fila. |
| `info_borrado_torneo(p_id)`, `borrar_torneo(p_id)` | existen; con anon: `permission denied` (bien). Lo que devuelve `info_borrado_torneo` no se pudo leer: el código lo muestra de forma genérica (cada clave numérica con su nombre). |

**Supuestos** (centralizados en `lib/horarios/esquema.ts`, fáciles de corregir):
- `dia_semana`: 0 = domingo … 6 = sábado (como `extract(dow)` de Postgres).
- `frecuencia`: `'semanal'` (todas las semanas) y `'quincenal'` (semana por medio).
- La vista previa de horarios del panel compara el día que devuelve `jornadas_entre`
  con el elegido y avisa si no coinciden (eso delataría que el supuesto está mal).
