# Torneo Santana · migración del sitio a Supabase

Spec para implementar en el repo del sitio. La base de datos ya está migrada y
verificada; lo que falta es que el sitio la use y agregar el panel de administración.

---

## Estado actual

**El sitio** es Next.js en Vercel (`torneo-santana-website.vercel.app`) y hoy lee
todo de un Google Sheets llamado "Torneo Santana Comando".

**La base** ya está en Supabase con los datos reales de 2026 migrados y
verificados: 15 equipos, 177 jugadores, 112 partidos en 21 fechas, el palmarés y
las políticas de seguridad. No hay que crear ni migrar nada de la base.

**El objetivo** es, en este orden:

1. Que el sitio público lea de Supabase en vez del Sheets.
2. Un panel en `/admin` para que los organizadores carguen todo sin tocar planillas.

El Sheets queda intacto como respaldo hasta que la etapa 1 esté andando en
producción. No borrarlo ni modificarlo.

---

## Paso 0 · Verificar que la API expone las tablas

**Hacer esto antes que nada.** En Supabase, las tablas creadas por SQL no siempre
quedan accesibles para la clave pública, según la configuración de Data API del
proyecto. Las consultas del SQL Editor corren como `postgres` y no prueban esto.

Probar con la clave anónima real:

```bash
curl "https://<REF>.supabase.co/rest/v1/equipos?select=nombre&limit=3" \
  -H "apikey: <ANON_KEY>"
```

Si devuelve los equipos, seguir. Si da error de permisos o lista vacía, correr en
el SQL Editor:

```sql
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
revoke select on cargos, pagos, gastos, conceptos, inventario,
               equipo_tokens, admins, v_cuenta_equipos from anon;
alter view v_cuenta_equipos set (security_invoker = true);
```

El `revoke` es importante: esas tablas tienen plata y no deben ser legibles con la
clave pública. Las políticas RLS ya las protegen, pero el grant es una segunda capa.

**Solo a `anon`, nunca a `authenticated`.** Los admins entran al panel como
`authenticated` y necesitan leer la plata; RLS ya decide quién de ellos puede. Una
versión anterior de este spec revocaba a los dos y habría roto la Etapa 2.

Después de correrlo, la clave anónima tiene que recibir `permission denied` (no una
lista vacía) en las ocho. La lista vacía solo prueba que RLS filtra, no que el grant
esté sacado.

---

## La base de datos

### Tablas

Son 20 en total. Esta lista tiene 16 filas porque las cinco de plata van juntas en
una. Ninguna de esas cinco se toca en la Etapa 1.

| Tabla | Para qué |
|---|---|
| `equipos` | id, nombre, color, escudo_url, activo |
| `jugadores` | id, nombre, apodo, numero, activo |
| `torneos` | id, nombre, grupo, tipo, temporada, activo, visible, orden, pts_g20, pts_g21, pts_p12, pts_p02 |
| `inscripciones` | qué equipo juega qué torneo y en qué zona |
| `plantel` | jugador ↔ equipo, **por torneo** |
| `fechas` | id, torneo_id, numero, dia, estado, fase |
| `partidos` | id, fecha_id, horario, local_id, visitante_id, sets_local, sets_visit, mvp_id, link_video, es_libre, orden |
| `sanciones` | torneo_id, equipo_id, jugador_id, causa, puntos, fechas_susp |
| `palmares` | torneo_id, equipo_id, puesto (1 a 3) |
| `sponsors` | nombre, nivel (vip/banner/tira), logo_url, link, texto, activo, desde, hasta, orden |
| `productos` | nombre, tipo, precio, descripcion, imagen_url, talles, colores, activo, orden |
| `instagram` | imagen_url, link, texto, orden, activo |
| `config` | clave/valor jsonb: interruptores de secciones del sitio |
| `cargos` / `pagos` / `gastos` / `conceptos` / `inventario` | plata — **no son públicas** |
| `admins` | user_id (uuid de auth.users), nombre, rol |
| `equipo_tokens` | equipo_id, token — para los links privados de cada equipo |

### Vistas — usarlas, no recalcular

| Vista | Devuelve |
|---|---|
| `v_posiciones` | torneo_id, zona, equipo_id, equipo, pj, pg, pp, **g2**, **p3**, sf, sc, dif, pts_ganados, descontados, pts, **entre_ellos**, posicion |
| `v_resultados` | torneo_id, partido_id, equipo_id, **rival_id**, sets_favor, sets_contra |
| `v_jugadores` | id, nombre, apodo, numero, mvps, sanciones |
| `v_cuenta_equipos` | torneo_id, equipo_id, equipo, cargado, pagado, saldo |

`g2` son los ganados 2-0 y `p3` los perdidos 1-2: las dos columnas que el sitio ya
muestra. El orden de `posicion` es puntos, ganados, G2, diferencia de sets y, como
último criterio, el partido entre ellos.

`entre_ellos` son los puntos que el equipo sacó contra los equipos empatados con él
en todo lo anterior. Para un empate de dos da el cruce directo; para tres o más da
la mini-tabla entre ellos. En 2026 da 0 en todas las filas porque nadie empató tan
profundo: es una columna que recién se va a usar cuando pase. **No mostrarla en el
sitio**, es solo criterio de orden.

**`v_posiciones` ya resta las sanciones y ya ordena.** No sumar puntos en
JavaScript, no reordenar, no restar sanciones a mano. Si la tabla sale mal, el
problema está en los datos o en la vista, no en el front.

`v_posiciones` ignora a propósito los partidos de fase `playoff`, porque son
eliminación directa y no suman a la tabla.

---

## Reglas del torneo

Esto no es obvio mirando las tablas y el panel va a necesitarlo:

**Tres fases por temporada.** Los torneos de un mismo año comparten el campo
`grupo` (por ejemplo `Temporada 2026`):

- **Clasificación** — dos zonas (en la base `'1'` y `'2'`; en la liga 2027 se las
  llama A y B), todos contra todos dentro de la zona.
- **Copa de Oro / Copa de Plata** — los 4 mejores de cada zona van a Oro, el resto
  a Plata. En la fase regular de la copa **solo se cruzan contra equipos de la otra
  zona**: los de la misma zona ya se enfrentaron en la clasificación.
- **Playoff** — fechas con `fase = 'playoff'` dentro de cada copa.

**Arrastre de puntos.** La copa **hereda los partidos de la clasificación jugados
entre dos equipos que quedaron en la misma copa**. Por eso en la copa cada equipo
tiene más partidos jugados que fechas de copa. La columna `torneos.hereda_de`
dice de qué torneo hereda cada uno, y `v_posiciones` ya lo resuelve.

**La sanción es del equipo y viaja con él.** El descuento se carga una vez, en el
torneo donde pasó, y se resta en ese torneo y en toda copa que herede de él donde el
equipo esté inscripto. Es lo que hace el sitio actual: Old Fashion tiene 10 en la
Zona 1 y 11 en la Copa de Plata (12 menos 1), con asterisco y nota al pie en las dos.

> **Pendiente con los clientes, no bloquea nada.** El −1 de Old Fashion salió de su
> partido contra Whisky, que terminó en la Copa de Oro. Si los clientes quieren que
> un descuento pueda ser "solo de ese partido" y no viaje a una copa donde ese cruce
> no pasa, habría que atar la sanción a un partido y cambiar la rama de arrastre de
> `v_posiciones`. Es un cambio chico, pero no hacerlo hasta que lo pidan: la Etapa 1
> tiene que dar lo mismo que el sitio de hoy.

**Siembra del playoff.** Es la posición en la tabla de la copa, o sea
`v_posiciones.posicion`. El 1° juega contra el último, el 2° contra el anteúltimo.
Si el torneo tiene cantidad impar de equipos, el 1° pasa directo a semifinales y
queda libre en la primera ronda.

**Puntaje**, configurable por torneo en la tabla `torneos`:

| Resultado | Puntos | Columna |
|---|---|---|
| Ganar 2-0 | 6 | `pts_g20` |
| Ganar 2-1 | 4 | `pts_g21` |
| Perder 1-2 | 2 | `pts_p12` |
| Perder 0-2 | 1 | `pts_p02` |

**Equipo libre.** Un partido con `visitante_id = null` es un equipo libre. La
columna `es_libre` se calcula sola. No suma ni resta puntos.

**No todos los torneos tienen tres fases.** La estructura de arriba es la de la
liga mixta anual. El Verano es distinto y arranca el 9 de enero:

- Son **dos torneos separados**, uno masculino y uno femenino, que se juegan al
  mismo tiempo. Comparten `grupo` (`Verano 2027`) para que el sitio los muestre
  juntos con un selector, pero cada uno tiene su propia tabla.
- Son **liga sola**: todos contra todos, sin copa, sin playoff, sin arrastre. En la
  base eso es `hereda_de = null` y `zona = '-'`.
- Cuando termina el Verano arranca de nuevo la liga mixta. Nunca hay más de un
  torneo activo, con esta única excepción.

Por eso el generador de fixture del panel tiene que soportar **liga simple**, no
solo el formato de tres fases. Es el caso que se usa primero, en enero.

**Ascensos y descensos, 2027.** La liga mixta 2027 va con zonas A y B y
movimiento entre ellas, pero **automático por posición**: bajan los últimos de A y
suben los primeros de B, sin playoff ni playout de por medio. No hay partidos que
generar para eso; es la posición final de `v_posiciones` y a lo sumo una pantalla
que la muestre. Cuántos suben y bajan todavía no está definido, así que no
hardcodearlo: dejarlo como un número en `config`.

**Un jugador en dos equipos.** Está permitido si son de zonas distintas. La base lo
hace cumplir con un `unique (torneo_id, zona, jugador_id)`: si el panel intenta
cargar dos de la misma zona, el insert falla y hay que mostrar el error en limpio,
no un 500.

---

## Etapa 1 · El sitio lee de Supabase

### Cómo encararlo

Buscar en el repo la capa que hoy habla con Google Sheets y **reemplazarla por
dentro, manteniendo la misma forma de datos que devuelve**. Si hoy existe
`getPosiciones()` que devuelve un array de objetos, que siga devolviendo lo mismo
pero leyendo de Supabase. Los componentes de UI no deberían cambiar en esta etapa.

Si la forma de los datos hoy es incómoda (por ejemplo nombres de equipo como
texto), adaptarla en la capa de datos, no en los componentes.

### Clientes

Usar `@supabase/supabase-js` y `@supabase/ssr`, ambos con **versión fija** en
`package.json` y lockfile commiteado.

- `lib/supabase/server.ts` — cliente para Server Components y rutas.
- `lib/supabase/client.ts` — cliente de navegador, solo para el panel.
- `middleware.ts` — refresco de sesión, solo necesario para `/admin`.

### Variables de entorno

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

**La clave `service_role` no va en el proyecto.** Nada en el sitio la necesita: el
panel escribe como usuario logueado y las políticas RLS lo autorizan. Cualquier
variable con prefijo `NEXT_PUBLIC_` termina en el navegador.

### Caché

El tráfico se concentra los domingos a la noche y los lunes; el resto de la semana
el sitio está casi vacío. Las páginas públicas van con `revalidate` de 60 a 300
segundos. El panel nunca cachea: `export const dynamic = 'force-dynamic'`.

### Imágenes

Las columnas de imagen (`escudo_url`, `imagen_url`, `logo_url`) guardan **la ruta
con el bucket adelante**, no la URL completa — por ejemplo `escudos/furiosos.jpg`
o `productos/mikasa.jpg`. Así una sola función sirve para todos los buckets:

```ts
const publicUrl = (path: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${path}`
```

**No** usar `supabase.storage.from('escudos').getPublicUrl(path)` con estas rutas:
`from()` ya agrega el nombre del bucket y la URL queda `/escudos/escudos/...`. El
panel de la Etapa 2 tiene que guardar las rutas en este mismo formato. No hardcodear
el dominio del proyecto: sale de la variable de entorno.

Los buckets tienen que ser **públicos** (Edit bucket → Public bucket). Si no lo son,
Storage responde `Bucket not found` aunque el archivo exista.

Buckets: `escudos`, `productos`, `sponsors`, `instagram`. Agregar el host de
Supabase a `images.remotePatterns` en `next.config` para poder usar `next/image`.

### Qué muestra cada sección

- **Tablas de posiciones** — de `v_posiciones`, filtrando por torneos `visible`
  (no `activo`: en 2026 los tres están `activo = false` porque la temporada
  terminó, y filtrar por activo no mostraría nada).
  Si el torneo tiene zonas, una tabla por zona; si `zona = '-'`, una sola.
  Las zonas en la base son `'1'` y `'2'`, igual que las muestra el sitio.
- **Varios torneos a la vez** — los que comparten `grupo` se muestran como una
  pestaña por tabla en `/tablas` y apiladas en la portada. Es el caso del Verano Masculino y
  Femenino, que corren en paralelo.
- **Fixture** — `partidos` unidos a `fechas`, por número de fecha. Los libres se
  muestran como "queda libre", sin resultado.
- **MVPs** — los últimos partidos con `mvp_id`, con nombre de jugador y equipo.
- **Sanciones** — las de los torneos visibles. Mostrar el asterisco junto al equipo
  en la tabla sólo si tiene puntos descontados, y la nota al pie generada desde
  los datos.
- **Palmarés** — ícono de copa junto al nombre del equipo campeón, con el año en un
  globo al pasar el mouse o al tocar. Si un equipo ganó la misma copa varias veces,
  un solo ícono con "×2".
- **Tienda, Instagram, sponsors** — filtrando por `activo`, ordenando por `orden`.
- **Secciones on/off** — leer `config` y esconder las secciones apagadas.

### Criterio de terminado

El sitio muestra exactamente lo mismo que hoy, pero sin leer el Sheets. Comparar
tabla por tabla contra el sitio en producción antes de desplegar.

---

## Etapa 2 · Panel en `/admin`

Hay dos prototipos navegables con la UX ya decidida, en este repo: abrir
`docs/prototipo-admin.html` (el panel) y `docs/prototipo-pagos.html` (la página del
capitán) en el navegador. Definen disposición, nombres y flujo de cada pantalla. Los
datos son inventados; la paleta, la tipografía y la estructura son las que van.

**La parte de esta etapa que se hace de corrido, con el SQL `12-etapa2.sql` ya
corrido, está en `SPEC-NOCHE.md`.** Ese archivo manda sobre lo de acá si hay
diferencias (comprobantes en lugar de Mercado Pago, sponsors con ubicaciones,
mejoras visuales del sitio público).

### Acceso

Login con mail y contraseña de Supabase Auth. Después del login, verificar que el
usuario esté en la tabla `admins`; si no está, cerrar sesión y mostrar un mensaje
claro. Dos roles:

- `admin` — ve todo.
- `resultados` — solo la carga de fecha. No ve plata ni sponsors.

Proteger `/admin/*` en el middleware. Esto es comodidad de navegación, no
seguridad: la seguridad real la hacen las políticas RLS de la base.

### Pantallas, por cuánto se usan

**Carga de fecha** es la principal y la que más se usa. Tiene que andar bien en
celular: se usa parada en la cancha, un domingo a la noche. Lista de partidos de la
jornada con sets y MVP. El MVP sale de un desplegable con el plantel de **los dos
equipos que jugaron ese partido**, no de los 177 jugadores. La tabla se actualiza
sola al cargar un resultado. Botón para cerrar la fecha, avisando si quedan
partidos sin cargar.

**Torneos** — el objetivo de esta pantalla es que el administrador arme una
temporada entera sin pedirle nada a nadie. Si para agregar un torneo o corregir
uno hay que tocar SQL, la pantalla falló.

Tiene que poder crear, editar, activar, mostrar u ocultar, y reordenar. Los campos
que se editan desde acá, todos, porque cada uno que falte es un llamado:

| Campo | Cómo mostrarlo |
|---|---|
| `nombre`, `temporada` | tal cual |
| `grupo` | "¿con qué otros torneos se muestra junto?" — desplegable con los grupos que ya existen más la opción de crear uno |
| `zonas` | cuántas y cómo se llaman. Sin zonas se guarda `zona = '-'` |
| `orden` | en qué orden va dentro del grupo. 1 es la fase que arranca |
| **`hereda_de`** | **"¿arrastra los puntos de qué torneo?"** — desplegable con los torneos del mismo grupo, más "de ninguno" |
| `pts_g20`, `pts_g21`, `pts_p12`, `pts_p02` | el puntaje, con los valores de hoy (6/4/2/1) precargados |
| `activo`, `visible` | dos interruptores separados, con la diferencia explicada en pantalla |

`hereda_de` es el que más importa y el más fácil de olvidar. Si crean la Copa de
Oro 2027 y ese campo queda en null, el arrastre no pasa y la tabla de la copa
muestra solo los partidos de la copa: nadie va a entender por qué los puntos no
coinciden, y el problema va a parecer del sitio. Mostrarlo en el formulario, no
inferirlo por `orden` ni por el nombre.

`activo` y `visible` son distintos y se confunden: `activo` es "se está jugando" y
`visible` es "se ve en el sitio". Un torneo terminado queda `activo = false` y
`visible = true`, que es como está toda la temporada 2026.

Botón de generar fixture:

- **Liga simple** (sin zonas, `zona = '-'`): todos contra todos. Es el caso del
  Verano y el primero que se va a usar, en enero. Empezar por acá.
- Liga con zonas: todos contra todos dentro de la zona.
- En los dos casos, con cantidad impar el algoritmo deja un equipo libre por fecha
  automáticamente (método del círculo con equipo fantasma). El libre tiene que
  rotar parejo: en 2026 quedó desparejo y hubo equipos que jugaron más partidos que
  otros.
- Copa: solo cruces contra la otra zona.
- Playoff: llaves por `v_posiciones.posicion` del torneo de la copa, 1 contra
  último. No hay vista aparte de siembra: la siembra *es* la posición en la tabla.

El fixture generado siempre queda editable. Van a necesitar mover un partido de
horario, y si el sistema no lo permite, dejan de usarlo.

**Lista de buena fe** — jugadores con sus equipos. Un jugador puede estar en dos
equipos de zonas distintas; el selector de "agregar equipo" solo debe ofrecer
equipos de zonas donde no esté. Contadores de MVPs y sanciones desde `v_jugadores`.

**Equipos** — alta, edición, subida de escudo al bucket.

**Sanciones** — equipo, jugador opcional, causa, puntos y fechas de suspensión. Los
puntos se descuentan solos de la tabla; las fechas son informativas. Si la sanción
resta puntos, avisar en pantalla que el descuento se aplica también en la copa.

**Pagos y gastos** — cuenta corriente por equipo desde `v_deuda_equipos`, bandeja de
comprobantes, registro de pagos con método (transferencia o efectivo; Mercado Pago
queda en el esquema para después), gastos e inventario.
El método es un campo, no una condición: el pago se registra igual venga por donde
venga.

**Sponsors, tienda, Instagram** — alta, edición, activar y desactivar.

**Ajustes** — interruptores de secciones, puntaje por torneo, y quién entra al
panel.

### Errores

Los errores de la base tienen que llegar al usuario en castellano y entendibles.
El caso más probable es el del jugador en dos equipos de la misma zona: eso debe
decir "Ya está en Alter, que es de la misma zona", no "duplicate key value
violates unique constraint".

---

## Fuera de alcance por ahora

- **Mercado Pago.** Se habló con el cliente y queda para después. Por ahora el
  capitán sube un comprobante y el admin lo aprueba (ver `SPEC-NOCHE.md`). El
  método sigue siendo un campo del pago, así que sumarlo después no cambia el esquema.
- **Carga de los 14 MVPs faltantes.** Son jugadores que no estaban en la lista de
  buena fe; se cargan desde el panel cuando esté.

---

## Lo que no hay que hacer

- Calcular posiciones, puntos, G2, P3 o desempates en JavaScript. Está todo en
  `v_posiciones`, con el arrastre y las sanciones ya aplicados.
- Dar por hecho que todo torneo tiene tres fases. El Verano es liga sola, y es el
  primero que se va a usar.
- Poner la clave `service_role` en el proyecto.
- Guardar URLs completas de Storage en la base.
- Desactivar RLS para que "ande algo". Si algo no lee, el problema es un grant o
  una política, y hay que arreglar eso.
- Borrar o modificar el Google Sheets.
- Rehacer la UI del sitio público en la etapa 1. Primero cambiar la fuente de
  datos, después mejorar.
