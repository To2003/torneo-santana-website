# Torneo Santana · Etapa 2, de corrido

Este documento es para trabajar **sin supervisión** durante toda la noche. Léelo
entero antes de empezar y releélo (junto con `NOTAS.md`) cada vez que retomes.
Complementa a `SPEC.md`; donde difieran, **manda este**.

Quien lo pide es Toto, que mantiene el sitio. Los usuarios finales son Chris y los
organizadores del torneo (el panel) y los capitanes de cada equipo (la página de
pagos). Ninguno es técnico. Todo el texto que ven va en castellano rioplatense
simple ("cargá", "guardá", "equipo", no "persistir" ni "entidad").

---

## 0 · Qué hay que dejar hecho al amanecer

1. **Cierre de la Etapa 1** (lo que falte; ver F0).
2. **Panel `/admin` completo** con todas las pantallas de `SPEC.md` Etapa 2.
3. **Pagos sin Mercado Pago**: el capitán sube un comprobante desde su link privado,
   el admin lo aprueba y el pago se reparte solo entre sus deudas.
4. **Sponsors**: espacios en el sitio público que se prenden, apagan y configuran
   desde el admin, con estadísticas de clics.
5. **Todo el resto** de `SPEC.md` Etapa 2 (torneos con generador de fixture, lista de
   buena fe, equipos, sanciones, gastos, inventario, tienda, Instagram, ajustes).
6. **Mejoras visuales del sitio público**, conservando la paleta y la identidad,
   con animaciones y detalles pulidos (F7).
7. `MANUAL-ADMIN.md` (para Chris), `QA-MANANA.md` (para Toto) y `NOTAS.md` al día.

"Hecho" significa: compila, pasa `tsc --noEmit`, lint, tests y `pnpm build`, y está
descripto en `QA-MANANA.md` con pasos para que alguien lo verifique a mano. No
significa "escrito".

---

## 1 · Reglas de trabajo (no negociables)

**Rama.** Trabajá en la rama `etapa-2`, creada desde `master`. **Nunca** mergees ni
pushees a `master`, y nunca hagas deploy a producción. Abrí un PR en borrador al
final (si hay `gh`) o dejá la rama pusheada.

**Vercel Hobby tiene un tope de ~100 deploys por día.** Hacé commits chicos y
frecuentes, pero **pusheá una sola vez por fase**, no por commit.

**Base de datos.** Tenés solo la clave `anon`. No podés correr SQL ni crear tablas.
El SQL de esta etapa (`12-etapa2.sql`) ya está corrido. Si descubrís que falta algo
del esquema, **no lo inventes ni lo simules**: escribí el SQL exacto en
`docs/pedidos-sql.md`, marcá la funcionalidad como bloqueada en `NOTAS.md` y seguí
con otra cosa.

**Seguridad.**
- Nunca pongas `service_role` en el proyecto, en variables ni en el código.
- No desactives RLS. Si algo no lee o no escribe, es un grant o una política.
- No guardes contraseñas, tokens ni claves en el repo. El `.env.local` no se commitea.
- No toques el Google Sheets.
- La seguridad real vive en RLS. El middleware y el ocultar botones son comodidad.

**Autonomía.** Nadie te va a contestar hasta la mañana.
- No hagas preguntas. Decidí lo más razonable, aplicalo y anotalo en `NOTAS.md`
  (sección "Decisiones", una línea con el porqué).
- Si algo te bloquea de verdad (falta SQL, falta un dato que solo tiene Toto), anotalo
  en "Bloqueado" y **pasá a lo siguiente**. Un bloqueo no frena la noche.
- No dejes nada a medias que rompa el sitio público. Lo que no esté listo va detrás de
  una ruta que no se enlaza, o no se mergea.
- No agregues dependencias pesadas. Antes de sumar una, preguntate si se resuelve con
  15 líneas propias. Registrá cada dependencia nueva en `NOTAS.md`.

**Lo que no se hace nunca** (de `SPEC.md`): calcular posiciones o desempates en JS,
asumir que todo torneo tiene tres fases, guardar URLs completas de Storage en la base,
rehacer datos que ya están migrados.

### Cómo sobrevivir a cortes (se puede acabar el cupo a mitad de noche)

`NOTAS.md` es tu memoria. Actualizalo **después de cada tarea terminada**, no al final:

```
## Ahora
Fase y tarea en curso, en una línea.
## Próximo paso
Lo primero que hay que hacer al retomar, concreto.
## Hecho
- F1 ✔ (commit abc123)
## Decisiones
- ...
## Bloqueado
- ...
## Dependencias agregadas
- ...
```

Al empezar cualquier sesión: leé `NOTAS.md`, corré `git status` y `git log -5`, y
seguí desde "Próximo paso". Si encontrás cambios sin commitear, revisalos y
terminalos o descartalos con criterio antes de seguir. Hacé commit al terminar cada
tarea para que un corte nunca deje el árbol sucio por horas.

Si se acaba el cupo, no pasa nada: el estado está en el repo. Si el cupo se renueva y
retomás, seguí por "Próximo paso" sin repetir lo hecho.

### Control de calidad en cada fase

Antes de cerrar una fase, todo esto en verde, y anotado en `NOTAS.md`:

1. `pnpm exec tsc --noEmit` (Vercel **saltea** la validación de tipos en el build: si no
   lo corrés vos, nadie lo corre).
2. `pnpm lint`
3. `pnpm test` (ver F3, desde ahí hay tests)
4. `pnpm build`
5. Abrir las rutas tocadas en un navegador headless (Playwright si está; si no,
   `curl` + revisar HTML) y confirmar que no hay errores en consola ni 500.

No marques una fase como terminada sin haber corrido esto y leído la salida.

---

## 2 · Fases, en este orden

El orden prioriza lo que más valor tiene si la noche se corta antes de tiempo.
No saltees fases salvo por bloqueo real.

### F0 · Cierre de Etapa 1
Pendientes conocidos (confirmá cuáles ya están hechos mirando el código):
- `getSanciones` desde `sanciones` (orden `creada_en` desc, con el equipo y la causa).
- `getEstadoTienda` → `config.seccion_tienda` (jsonb booleano; si falta, abierto).
- `revalidate = 60` y el componente de auto-refresco; borrar las funciones del Sheets
  que ya nadie usa **al final** de la Etapa 1, no antes.
- Verificá que `12-etapa2.sql` esté corrido: `select`/`rpc` a `token_valido` y a
  `v_sponsors_activos` con la clave anon tienen que andar. Si no, registralo como
  bloqueo de F5 y F6 y hacé el resto.

### F1 · Cimientos del admin
- Login (mail y contraseña, Supabase Auth con `@supabase/ssr`), logout, y verificación
  contra `admins`. Si no está, cerrar sesión con mensaje claro.
- Rutas bajo `/admin`, middleware que las protege, `noindex` en todo el árbol.
- Layout: sidebar en escritorio y barra inferior en celular, igual que
  `docs/prototipo-admin.html`. Mismas pantallas, mismos nombres, mismos tokens de
  color y tipografía.
- Rol `resultados`: ve **solo** la carga de fecha. Aplicalo en el servidor (redirigir),
  no solo ocultando el menú.
- Cliente de Supabase del lado servidor con la sesión del usuario (RLS decide).
- Traductor de errores de Postgres a castellano (un solo lugar): violación de unique,
  FK, RLS ("No tenés permiso para hacer esto"), el error de zona repetida
  ("Ya está en Alter, que es de la misma zona"), y un mensaje genérico decente.
- Kit mínimo de UI reutilizable (botón, campo, tabla, modal/confirmación, toast, estado
  vacío, skeleton). Los confirmás **dentro de la página**, no con `confirm()`.
- Tras cada escritura: `revalidatePath` / `revalidateTag` de lo público afectado.
  El admin debe ver su cambio reflejado en el sitio en segundos, sin esperar el ISR.

### F2 · Carga de fecha (la pantalla principal)
Pensada para celular, de pie, un domingo a la noche. Botones grandes, nada de tablas
anchas, funciona con una mano.
- Selector de torneo y fecha (por defecto, la próxima con partidos sin cargar).
- Por partido: sets de cada equipo (0, 1, 2) con teclado numérico o botones; guardado
  automático al completar; indicador de "guardado".
- MVP: desplegable con el plantel de **los dos equipos del partido**, no los 177.
- Validar marcador posible (el mejor de 3: 2-0, 2-1, 1-2, 0-2); mensaje claro si no.
- Equipo libre (`es_libre`) se muestra como "Libre", sin campos.
- La tabla de posiciones de la fecha se actualiza al guardar (vía la vista; no
  recalcules).
- Botón "Cerrar fecha": avisa si quedan partidos sin cargar y pide confirmación.
- Editar un resultado ya cargado tiene que ser fácil, con aviso de que cambia la tabla.

### F3 · Torneos y generador de fixture
Todo lo de `SPEC.md` "Torneos", incluyendo `hereda_de`, `activo`/`visible` y puntaje.
Además:
- **Inscripciones**: agregar/quitar equipos a un torneo, con su zona. Crear un equipo
  nuevo desde ahí mismo.
- **Armar copas desde una clasificación**: "tomar los N mejores de cada zona → Oro,
  el resto → Plata" (N editable, 4 por defecto). Muestra la previsualización antes de
  confirmar. Crea las inscripciones de las copas conservando la zona.
- **Generador de fixture** como **funciones puras y testeadas** (`lib/fixture/…`, sin
  tocar la base ni React):
  - liga simple (`zona = '-'`) y liga con zonas: método del círculo con equipo
    fantasma si es impar;
  - **el libre rota parejo**: ningún equipo queda libre dos veces antes de que todos
    hayan quedado una (en 2026 quedó desparejo);
  - copa: solo cruces contra la otra zona;
  - playoff: 1 contra el último por `v_posiciones.posicion`; con cantidad impar, el
    mejor pasa directo.
- Tests (vitest o el runner que ya haya) que prueben: cada par juega exactamente una
  vez, nadie juega dos veces en una fecha, el libre rota, la copa no cruza misma zona,
  4/5/6/7/8/15 equipos, y la determinación del playoff.
- Mostrar el fixture **antes de guardarlo**, editable (mover partido de fecha, cambiar
  local/visitante). Guardar en una sola operación.
- Si el torneo ya tiene partidos, pedir confirmación fuerte antes de regenerar.

### F4 · Equipos, lista de buena fe y sanciones
- **Equipos**: alta, edición, color, escudo (subida a Storage, ver "Imágenes").
- **Lista de buena fe**: jugadores y sus equipos por torneo; un jugador puede estar en
  dos equipos de zonas distintas (el selector solo ofrece equipos de zonas donde no
  está). Contadores de MVPs y sanciones desde `v_jugadores`. Búsqueda por nombre y
  apodo, tolerante a acentos.
- **Sanciones**: la sanción es **del equipo** y viaja a las copas que heredan (regla
  final, ver `SPEC.md` "La sanción es del equipo y viaja con él"). Formulario:
  equipo, jugador opcional, causa, puntos, fechas de suspensión. Aviso en pantalla
  de que el descuento se ve también en la copa.

### F5 · Plata: cargos, comprobantes y la página del capitán
El SQL está en `12-etapa2.sql`; leelo, define los nombres exactos.

**Página del capitán, `/equipo/[token]`** (sin login; el token es el acceso).
Diseño: `docs/prototipo-pagos.html`. Saldo grande, qué se debe, lo ya pagado, y las
opciones de pago, **pero sin Mercado Pago**: solo "Transferencia" y "Efectivo".
- Datos para transferir y para pagar en efectivo salen de `datos_pago_por_token`.
  Si alias o CBU vienen vacíos, mostrar "Consultá a la organización" en lugar de un
  campo vacío.
- Botón **"Ya pagué, subir comprobante"**: elige foto o PDF (en celular, abrir la
  cámara/galería), monto (precargado con el saldo), método y fecha. Comprime la
  imagen en el cliente (lado mayor ≤ 1600 px, JPEG ~0,8) para quedar bajo los 5 MB.
  Valida tipo (jpeg/png/webp/pdf) y tamaño antes de subir.
- Sube al bucket **`comprobantes`** con ruta `<token>/<uuid>.<ext>` y después llama
  `registrar_comprobante`. Si el RPC falla, intentá borrar el archivo y mostrá el
  error en castellano.
- Lista **"Mis comprobantes"** con estado: *En revisión*, *Aprobado*, *Rechazado* (con
  el motivo). Se ve ahí mismo, sin recargar a mano.
- Token inválido → página 404 genérica, **sin pistas** de si el token existe.
- `noindex, nofollow`, `Cache-Control: no-store`, sin analytics de terceros, sin
  token en logs ni en `Referer` (`Referrer-Policy: no-referrer`).
- Máximo 5 comprobantes pendientes (lo hace el RPC; mostrar el mensaje).

**Admin → Plata**:
- **Resumen** desde `v_deuda_equipos`: quién debe, cuánto, con comprobantes
  pendientes resaltados.
- **Bandeja de comprobantes**: lista de pendientes; ver la imagen (URL firmada de 60 s,
  `createSignedUrl`, nunca pública); **Aprobar** (`aprobar_comprobante`, con opción de
  elegir a qué cargos se aplica; por defecto, los más viejos primero) o **Rechazar**
  con motivo. Mostrar el error si el monto supera la deuda.
- **Registrar pago** directo (efectivo en la cancha): `registrar_pago_equipo`.
- **Generar cargos** para todos los equipos de un torneo (`generar_cargos`):
  concepto, período ("Fecha 9"), monto, vencimiento. No duplica si se repite.
  **El monto lo ingresa el admin; no hay ningún valor por defecto inventado.**
- **Conceptos**: alta y edición.
- **Links por equipo**: copiar el link, "mandar por WhatsApp" con texto armado
  (`https://wa.me/?text=…`), y regenerar el token de un equipo si se filtró.
- **Datos de pago**: editar alias, CBU, titular, dónde y cuándo pagar en efectivo,
  WhatsApp (se guarda en `config_privada.datos_pago`).
- **Gastos** (con comprobante opcional) e **Inventario**.
- Todo lo de plata es solo para rol `admin`.

### F6 · Sponsors, tienda, Instagram, palmarés, ajustes
**Sponsors — admin**: alta/edición/activar-desactivar, logo (bucket `sponsors`), link,
texto corto, `nivel`, `desde`/`hasta` (vigencia), orden de aparición, y una **vista
previa** de cómo se ve en cada espacio. Estadísticas desde `v_sponsor_stats`
(clics totales y últimos 30 días).

**Sponsors — sitio público.** Todo sale de `v_sponsors_activos` (ya filtra por activo
y fechas). Tres espacios, según `nivel`:
| `nivel` | Dónde | Cómo |
|---|---|---|
| `vip` | Franja "Presentado por" bajo el hero, y pop-up opcional | El pop-up se enciende con `config.sponsors_popup.activo`; sale una vez cada `frecuencia_horas` por visitante (`localStorage`, con try/catch), se cierra con botón y con Escape, **nunca** bloquea el scroll ni aparece en `/admin` ni en `/equipo/…` |
| `banner` | Entre secciones de la home | Un banner por vez, rotando o apilados según cuántos haya |
| `tira` | Pie de página | Tira de logos, con scroll horizontal nativo (sin librerías) |

Reglas: si no hay sponsors activos, **no queda ningún hueco ni título vacío**. Cada
espacio rotula "Sponsor" o "Publicidad". Los links llevan
`rel="sponsored noopener noreferrer"` y `target="_blank"`. El clic llama
`sponsor_click` (fire-and-forget, nunca demora ni rompe la navegación). Los logos se
muestran con `next/image`, con ancho y alto fijos para no mover el layout.

**Tienda e Instagram desde la base**: ABM en el admin (con subida de imagen). Cuando
haya datos cargados, el sitio lee de la base según `config.fuente_tienda` /
`config.fuente_instagram` (`"sheet"` o `"db"`); mientras valga `"sheet"` el sitio
sigue como hoy. **No cambies esos valores a `"db"` vos**: es decisión de Toto cuando
verifique los datos. Dejá el interruptor funcionando y documentado.

**Palmarés**: ABM simple (campeón por torneo). Mostrar **estrellas** junto al nombre
del equipo en tablas y fichas, una por título, con tooltip accesible que diga el año y
el torneo ("Campeón Copa de Oro 2026"). Se cuenta desde `palmares`.

**Ajustes**: interruptores de secciones (`seccion_*`), `horarios_fecha`,
`ascensos_descensos` (cantidades; **solo se guardan**, no hay lógica todavía),
quién entra al panel (alta/baja de admins con su rol; la creación del usuario de
Auth la hace Toto en el dashboard de Supabase, acá solo se vincula).

### F7 · Mejoras visuales del sitio público
Se hace **después** de que todo lo funcional esté andando. Alcance: sitio público y
página del capitán. El admin ya está definido por el prototipo.

**Qué se conserva, sin discusión:** la paleta de colores actual del sitio, la
identidad (logo, nombre, tono), la tipografía si ya es buena, y todos los datos y
secciones. Los tokens de color tienen que ser **los que ya usa el sitio**; no
inventes una paleta nueva. Si hay colores hardcodeados repetidos, pasalos a variables
CSS sin cambiar su valor.

**Qué se mejora:** que se sienta cuidado, vivo y de torneo de verdad, en el celular
primero (la gran mayoría entra desde el teléfono). Lista de ideas, en orden de
prioridad. Hacé las primeras bien antes de pasar a las siguientes:
1. **Jerarquía y espaciado**: escala tipográfica consistente, ritmo vertical, ancho de
   lectura, tarjetas con radios y sombras coherentes.
2. **Tablas de posiciones**: legibles en celular (columnas clave fijas, el resto con
   scroll horizontal suave), zona de clasificación a copas marcada con color, la fila
   del equipo al tocarla, cifras tabulares, estrellas de campeón.
3. **Movimiento con propósito**: entrada suave de secciones al scrollear
   (`IntersectionObserver`, una sola vez), conteo animado de cifras de la portada,
   transiciones entre pestañas, leve elevación al hover/focus, esqueletos de carga,
   y transiciones de página con la View Transitions API **si está disponible**
   (degradar sin ruido si no).
4. **Detalles de identidad deportiva**: líneas de cancha de vóley como separadores o
   fondos sutiles en SVG, el balón como detalle en estados vacíos y carga, un hero con
   más presencia (próxima fecha, último resultado, líder de cada zona).
5. **Portada útil**: bloque "Próxima fecha" (día, hora y lugar desde
   `config.horarios_fecha`), "Últimos resultados", "Líderes" y "MVP de la fecha".
6. **Tienda y sponsors** presentados con el mismo cuidado (tarjetas de producto con
   imagen, estados de agotado).
7. **Metadatos**: `<title>` y descripción por página, Open Graph con imagen
   (`opengraph-image` de Next, usando los datos reales: campeón, próxima fecha),
   favicon e íconos, `theme-color`.

**Reglas de la parte visual**
- `prefers-reduced-motion: reduce` apaga todo movimiento no esencial. Sin excepción.
- Accesibilidad AA: contraste, foco visible, áreas táctiles ≥ 44 px, `aria` correcto en
  pestañas y tooltips, `alt` en imágenes con contenido, jerarquía de encabezados.
- Rendimiento: LCP < 2,5 s en 4G simulado, CLS < 0,1, imágenes con `next/image` y
  `sizes` correctos, fuentes con `next/font`, **nada de librerías de animación pesadas**
  (CSS primero; si hace falta una, ≤ 15 KB gzip y anotada en `NOTAS.md`).
- No rompas el ISR ni el auto-refresco. No muevas lógica de datos.
- Si tenés skills de diseño disponibles (por ejemplo `frontend-design`,
  `web-design-guidelines`, `vercel-react-best-practices`, `impeccable`, `animate`),
  usalos. Si no están, aplicá los principios de esta sección; no los necesitás para
  hacerlo bien.
- Si podés sacar capturas (Playwright), guardá antes/después de portada, tabla y
  tienda en `docs/visual/` para que Toto compare.
- Cada mejora visual en un commit separado y fácil de revertir.

### F8 · Cierre
- Corré **toda** la batería de calidad una última vez.
- Revisión de seguridad propia: ninguna ruta de `/admin` ni `/equipo` indexable;
  ninguna consulta de plata usa la clave anon directo (todo por RPC o sesión admin);
  ningún `select *` a tablas privadas desde código público; `grep` de `service_role`
  y de claves en el repo, y revisá que `.env*` esté en `.gitignore`.
- Escribí `MANUAL-ADMIN.md` (ver abajo) y `QA-MANANA.md` (ver abajo).
- Actualizá `NOTAS.md` con el estado final y qué quedó bloqueado.
- Pusheá la rama `etapa-2` y abrí el PR en borrador si hay `gh`.

---

## 3 · Imágenes

La base guarda la ruta **con el prefijo del bucket** (`escudos/x.jpg`), y el sitio
arma la URL con el helper `publicUrl(path)` que ya existe. **No uses**
`from().getPublicUrl()` con esas rutas. Al subir desde el admin: subir al bucket
`escudos` el objeto `x.jpg` y guardar `escudos/x.jpg` en la tabla. Nombres de archivo
sin espacios ni acentos (slug + marca de tiempo para evitar el caché del navegador).
Comprimí en el cliente antes de subir (≤ 1600 px lado mayor; escudos y logos a
≤ 600 px). Los buckets `escudos`, `productos`, `sponsors` e `instagram` son públicos;
`comprobantes` es privado y solo se ve con URL firmada.

---

## 4 · Entregables escritos

**`MANUAL-ADMIN.md`** — para Chris, que no es técnico. Una página por tarea común,
con pasos numerados y en castellano simple: cargar una fecha, corregir un resultado,
crear un torneo nuevo, armar el fixture, armar las copas, agregar un equipo y su
escudo, anotar una sanción, generar las cuotas, aprobar un comprobante, cargar un
pago en efectivo, mandar el link a un capitán, prender un sponsor. Sin capturas
obligatorias; con ellas si podés.

**`QA-MANANA.md`** — para Toto. Una lista de verificación a mano, agrupada por fase,
con "hacé esto → tendrías que ver esto". Incluí **lo que no pudiste probar solo**
(todo lo que requiere sesión de admin, porque solo tenés la clave anon) y marcalo
claramente. Al principio, una sección "Antes de probar" con lo que Toto tiene que
hacer: crear el usuario de Auth y vincularlo a `admins`, cargar alias/CBU en Datos de
pago, y probar con un equipo de prueba.

Sé honesto en ambos: si algo quedó a medias, dilo. Un "no pude probar esto" vale más
que un "debería andar".
