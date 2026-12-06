# NOTAS · trabajo de la noche (Etapa 2)

Memoria de trabajo. Se actualiza después de cada tarea. Al retomar: leer esto,
`git status`, `git log -5` y seguir por "Próximo paso".

## Ahora
Video tutorial con banda de sonido original (música sintetizada + efectos
sincronizados). Rama `etapa-2` pusheada. Nada mergeado ni desplegado.

## Próximo paso
Toto: escuchar y mirar el video (`entregables/video/`, fuera del repo) y
pasárselo a Chris. QA-TANDA2.md y el SQL de `docs/pedidos-sql.md` siguen
pendientes.

## Hecho
- Sonido del video (`scripts/video/sonido.py`, Python 3 + numpy): música
  original sintetizada desde cero, sin samples ni temas de terceros. Estilo
  transmisión, La menor (Am–F–C–G), 114,3 BPM: con ese tempo los pasos del
  cierre (cada 1,05 s) caen en el compás. Cada parte arranca con un golpe
  cuando sube el título de su placa. A arriba, B más liviana y baja (mucho
  para leer), C intermedia; el cierre crece con cada paso, corta y remata con
  el título. Efectos en el momento exacto: clic, teclas, cartel, scroll,
  franja y golpe de las placas, guardado y rechazado, burbuja del mensaje,
  una nota por paso del cierre y un soplido suave en los cortes.
- Sincronía: cada escena anota sus eventos (`Escena.evento`) y muestra un
  cuadradito magenta al empezar y al terminar (`Escena.marca`). `montar.cjs`
  lo busca en el `.webm` y pasa todo al tiempo del video, con una latencia
  de 0,07 s medida con el anillo del clic. Esto corrigió un error anterior:
  el reloj de la escena no coincidía con el `.webm` (Playwright graba desde
  el primer cuadro pintado) y el recorte se comía el comienzo de las
  animaciones de las placas. `montar.cjs` ya no recodifica los clips que no
  cambiaron (firma por clip).
- Niveles: -18 LUFS. Pico menor a 0 dBFS después de la compresión AAC
  (limitador con techo en -3 dBFS, pasa bajos de 15,5 kHz y audio de
  WhatsApp a 128k). Completo 4:45, 40,9 MB; WhatsApp 23,0 MB.
- Panel: el selector de archivo nativo ("Choose File") se reemplazó por
  `ElegirArchivo` (ui.tsx) en castellano, en escudo, logo de sponsor,
  imágenes de la tienda y comprobante de gasto (este último se limpia al
  guardar).
- Video tutorial para Chris (`docs/video/GUION.md`, `docs/video/LEEME.md`,
  `scripts/video/`). Todo grabado con Playwright (recordVideo 1920×1080) sobre
  el sitio armado con `ADMIN_VISTA_PREVIA=1`: el panel y la página del equipo
  son las vistas previas (datos de ejemplo, nada se guarda, sin CBU, tokens
  ni plata real). Capa propia inyectada (`capaVideo` en `lib.cjs`): cursor
  visible con círculo en cada clic, carteles grandes en estilo Transmisión en
  el top layer (popover) para quedar arriba de los diálogos, escritura a 75 ms
  por tecla. Celular: la app en un iframe dentro de un marco de teléfono sobre
  el fondo noche. Placas y cierre: HTML animado grabado (`placas.cjs`). Montaje
  con el ffmpeg del sistema (`montar.cjs`): recorte, fundidos de 0,3 s,
  H.264 30 fps; versión WhatsApp en dos pasadas; un archivo por parte. Los
  .mp4/.webm no se versionan (`entregables/` en .gitignore).
- Revisión del video con capturas cada 10 s; corregido: carteles que tapaban
  diálogos (modo panel: zoom 1,1 y cartel abajo a la derecha), fechas en
  formato de EE.UU. (Chromium se lanza con `--lang=es-AR`), torneo de ejemplo
  repetido en la vista previa de torneos, textos "Vista previa:" en los
  avisos (con `data-video` se ocultan), versión WhatsApp más pesada que la
  completa (objetivo: la mitad).
- Página del capitán: el selector de archivo del comprobante ahora es un botón
  propio en castellano ("Elegir foto o PDF" + nombre del archivo); el nativo
  mostraba el idioma del navegador ("Choose File" en la grabación). Mismo
  input por debajo (toca la cámara o la galería igual).
- Video terminado: 4:45 (285 s), completo 33,2 MB; WhatsApp 17,9 MB
  (1920×1080, se lee bien); parte A 78 s, B 153 s, C 54 s. Revisado con
  capturas cada 10 s y escena por escena (B5, C4) segundo a segundo.
- QA: tira de sponsors del pie. El logo se salía del recuadro (el img no tenía
  límites dentro de un grid de alto automático) y aparecía scroll vertical
  (overflow-x: auto implica overflow-y: auto). Ahora: recuadro fijo de 48×48,
  overflow hidden, padding, imagen centrada con contain y max-width/height
  100%; la fila solo scrollea en horizontal (overflow-y: hidden) y sin barra a
  la vista; nombres largos con puntos suspensivos. Sin logo, iniciales.
  `scripts/probar-tira.cjs` (vista previa `/admin/vista-previa/sponsors-tira`
  con logos cuadrado, apaisado y vertical; `?muchos=1` con 12): en 390 y 1440,
  todos los recuadros 48×48, ningún logo afuera ni deformado, sin scroll
  vertical; con 3 sponsors en compu, sin scroll. Capturas
  `docs/visual/redisenio/tira-sponsors-*.png`.
- QA: pie. Volvió la tarjeta "WEB DESIGN BY / Tomás Aguilar" con GitHub,
  LinkedIn y web, con los links exactos del pie anterior al rediseño (sacados
  de git: `edd518d^:components/layout/footer.tsx`), en estilo Transmisión,
  a la derecha; y "© <año> Torneo Santana" abajo. Capturas `pie-*.png`.
- Bug "desaparecieron las tablas de 2026": el sitio elegía el grupo de la
  temporada visible más alta aunque estuviera vacío ("Verano Masculino 2027",
  visible, sin equipos ni fechas). Nueva regla en `lib/temporadas.ts` (pura,
  8 tests con los cuatro casos pedidos y más): 1) grupo con algún torneo
  activo + visible que tenga partidos o inscripciones; 2) si no, el visible
  más reciente con partidos con resultado; 3) uno visible sin equipos ni
  fechas nunca por defecto (solo en el selector, con "arranca el …"); 4) lo
  oculto no aparece (ahora tampoco en el palmarés ni en los cortes de tabla).
  La capa de datos recibe la temporada como parámetro (`getTemporadas`,
  `getTemporadaDePagina`, `getArranque`, `getOpcionesTemporada`). Páginas:
  /tablas, /fixture y /equipos con selector de temporada (`?temporada=…`,
  ahora se renderizan por pedido) y nunca vacías si hay otra temporada con
  datos (cada página elige la más reciente que tenga lo que necesita). Si
  la temporada elegida todavía no tiene nada: bloque "Arranca el <fecha>"
  con próximas jornadas (jornadas_entre) y equipos inscriptos. Portada: ese
  bloque arriba y debajo la última temporada con datos, rotulada. La ficha de
  un equipo muestra su temporada visible más reciente. Se borraron funciones
  de datos que ya no usaba nadie. En la base de hoy Toto ya había ocultado el
  Verano 2027 (visible = false): el sitio muestra 2026 y no hay selector (una
  sola temporada). El caso "visible y vacío" se probó con los tests y la
  vista previa `/admin/vista-previa/temporadas` (datos de ejemplo).
- Corrección contra los SQL reales (Toto pasó `12-etapa2.sql` y
  `13-ajustes-sitio.sql`; copiados a `docs/sql/`). Qué cambió:
  1. `horarios_torneo.dia_semana` es **ISO (1 = lunes … 7 = domingo)**, no
     0–6 como se había supuesto: `lib/horarios/esquema.ts` (DIAS_ISO,
     nombreDia, diaDeLaSemana en ISO), selector del formulario, validación
     del servidor (1–7) y tests (11, con casos de domingo = 7 y lunes = 1).
     `frecuencia` 'semanal'/'quincenal' estaba bien.
  2. `info_borrado_torneo`: una fila con `fechas, partidos_jugados,
     inscripciones, sanciones, campeones, cuotas, pagos, torneos_que_heredan`
     (texto con comas o null). Normalizador reescrito con esa forma; sin
     filas (no admin pleno) avisa en vez de mostrar vacío.
  3. Página del capitán: usaba `cuenta_por_token` adivinando la forma. Ahora
     `cargos_por_token` (cuotas y saldo), `pagos_por_token` (nueva sección
     "Pagos registrados"), `comprobantes_por_token` y `datos_pago_por_token`
     con sus columnas exactas (9 tests). `cuenta_por_token` (de un SQL
     anterior; por la API: equipo, torneo, cargado, pagado, saldo) queda solo
     para el nombre del equipo, que ninguna otra trae. Vista previa con filas
     de la forma exacta pasadas por los mismos normalizadores.
  4. Otros: `comprobantes.estado` y `metodo` exactos según los check;
     `cargos.anulado` ahora se filtra en el panel (las funciones lo hacen);
     mensajes de `registrar_comprobante` en criollo; el admin no tiene
     permiso de Storage para subir comprobantes de gastos → SQL propuesto en
     `docs/pedidos-sql.md` (pendiente, no bloquea: se carga sin archivo).
     Todo anotado en `docs/esquema-etapa2.md` → "Confirmado con los SQL".
- Rediseño "Transmisión" ✔ (commiteado por partes): tokens únicos en
  `app/globals.css` (`--tv-*`; equivalencias en Decisiones), Barlow Condensed
  800/900 + Inter con next/font (`lib/fuentes.ts`), hoja `styles/transmision.css`,
  componentes en `components/tv/`. Páginas: portada, tablas (T4), fixture,
  equipos, ficha, tienda + carrito, capitán, 404, Open Graph. Sponsors como
  tarjeta (T3). Se borraron los componentes viejos del sitio. Contraste AA
  calculado en todos los pares (mínimo 5,05:1). `scripts/probar-tablas.cjs`:
  sin paneles dobles ni nombres encimados tras 3 vueltas por todas las
  pestañas, teclado y URL OK en 1440 y 390. Pop-up medido: 360 px, 24 px de
  margen, cerrar de 32 px, Escape lo cierra. Movimiento: la cinta corre si no
  entra y se pausa con mouse/foco; franja del hero + cartel fila por fila (60
  ms); con prefers-reduced-motion todo quieto (verificado por estilo
  calculado). Capturas antes/después de cada página en 1440 y 390 y de las
  pantallas nuevas del panel en `docs/visual/redisenio/`. De paso: los
  diálogos del panel se veían pegados arriba a la izquierda en compu (el reset
  de Tailwind les sacaba el centrado): corregido. **No medido:** LCP con
  Lighthouse. **Tienda con productos reales sin ver** (el Sheet no se alcanza
  desde acá): revisada con productos de ejemplo en
  `/admin/vista-previa/tienda-sitio`.
- T7 ✔ Textos del sitio editables: Ajustes → **Textos del sitio** (temporada,
  título, descripción, fecha de inicio con selector, texto de fin, dirección,
  link de Maps, link al reglamento y reglas como lista: agregar, quitar,
  subir/bajar). Se guarda en `config.sitio` (validado en el servidor). El
  sitio lee todo de `config.sitio` con respaldo campo por campo
  (`lib/sitio.ts`, 5 tests): nunca un hueco. Mapa embebido armado con la
  dirección (`google.com/maps?q=…&output=embed`); "Abrir en Maps" usa
  `maps_url` o la búsqueda por dirección. `maps_url` vino vacío: el formulario
  lo precarga con el link que estaba en el código (se guarda la primera vez
  que alguien guarde). Reglamento vacío → el link de Drive de siempre. "Ver en
  el sitio" aparece al guardar. Se borró el respaldo duplicado de
  `app/(sitio)/page.tsx`; `configuracionMock` ya no se usa. Push hecho
  (T2, T5, T6, T7). **Sin probar el guardado contra la base.**
- T6 ✔ Pantalla **Playoffs** en el menú (grupo "De vez en cuando"). Arriba el
  interruptor general (`config.seccion_playoffs`, que salió de "Secciones del
  sitio"; **Toto ya lo había prendido**: está en true). Por torneo con
  `torneos.playoff`: activo, de qué torneo salen las posiciones (mismo grupo),
  cuántos clasifican, cruce 1 contra el último (único, fijo), tercer puesto,
  mejor de 3/5 en rondas y final; guardar y quitar. Vista previa de la llave
  con las posiciones de hoy (v_posiciones, sin recalcular; con zonas se
  intercalan 1°, 1°, 2°, 2°…). "Generar primera ronda" y "Armar la ronda
  siguiente" (dice qué resultado falta; en la final pide también el tercer
  puesto; al terminar muestra campeón y subcampeón). Lógica pura en
  `lib/fixture/playoff.ts` con 13 tests (avance, tercer puesto, impar con
  libre, faltantes, partidos "por el 5°" de 2026 que se ignoran). Probado con
  los datos reales de 2026: da campeones Furiosos (Oro) y The Muertos (Plata),
  como el palmarés. Sitio: la llave de una copa aparece solo con
  `playoff.activo` y el interruptor general; la siembra respeta `siembra_de` y
  `clasifican` (los números de siembra se renumeran 1..N para la llave, no son
  posiciones de tabla). "Agregar playoff" para torneos sin. "Mejor de" queda
  guardado y a la vista; la carga de fecha ya aceptaba hasta 3-x en playoff.
  **Sin probar contra la base** (guardar, generar rondas).
- T5 ✔ Días y horarios por torneo. Formulario del torneo: **Categoría** y
  **Días y horarios** (filas: día, hora, lugar opcional, todas las semanas o
  semana por medio con "a partir de"; si la fecha no cae en ese día avisa y
  ofrece la más cercana). Se guardan reemplazando las filas de
  `horarios_torneo` del torneo, en la misma acción que el torneo. Vista previa
  de los próximos 6 días: **se calcula en el navegador** con lo que hay en el
  formulario (para que se vea antes de guardar; `lib/horarios/esquema.ts`, 9
  tests con el ejemplo del Verano), y con lo guardado se compara contra
  `jornadas_entre` de la base: si no coinciden, avisa (delataría que el
  supuesto de `dia_semana`/`frecuencia` está mal). Generador de fixture: cada
  fecha nueva toma su día de `fechas_sugeridas` (se guarda en `fechas.dia`) y
  se puede editar con un selector de fecha. Ajustes: "Horario de las fechas"
  pasó a "Lugar y hora por defecto". `getProximasJornadas()` en `lib/datos.ts`
  para la portada (el bloque va en el hero del rediseño). Probado en la vista
  previa (Verano masculino: sáb 9/1, dom 17/1, sáb 23/1, dom 31/1…).
  **Sin probar contra la base** (guardar, jornadas_entre, fechas_sugeridas).
- T2 ✔ Borrar torneos: "Zona de peligro" al final del formulario del torneo.
  Antes de confirmar llama `info_borrado_torneo(p_id)` y muestra qué se pierde
  (normalizador con 3 tests en `lib/admin/borrado.ts`: la forma exacta de lo
  que devuelve no se pudo leer con anon). Avisa por cada torneo que arrastra
  sus puntos (lo que diga la base + `hereda_de` del panel). Confirmación
  escribiendo el nombre (revisada también en el servidor). Si la base lo
  rechaza (pagos), muestra el mensaje y ofrece "Ocultar del sitio". Verificado
  en la vista previa con datos de ejemplo. **Sin probar contra la base.**
- T1 ✔ El panel nunca queda congelado. Un solo mecanismo (`useAccion` en
  `components/admin/ui.tsx`): cada acción corre en una transición de React y
  el botón queda "trabajando" (deshabilitado, spinner y gerundio: Guardando…,
  Ocultando…, Aprobando…) **hasta que los datos nuevos están pintados**, porque
  la acción del servidor ya devuelve la pantalla actualizada (revalidatePath, o
  `refresh()` de next/cache en las que no tocan el sitio). Se probó con una
  página descartable: `isPending` y el dato nuevo llegan en el mismo cuadro. Se
  sacaron todos los `router.refresh()` del panel (hacían un segundo viaje).
  Interruptores optimistas (`InterruptorAccion`, `useOptimistic`): se mueven ya
  y vuelven solos si la base falla. Mostrar/ocultar producto, pausar sponsor y
  cambiar permiso también optimistas. Cada fila con su propio estado (filas de
  productos, sponsors, sanciones, inscripciones, links, gastos, inventario,
  chips de la lista de buena fe). Aviso al terminar con el verbo; si falla, el
  error en castellano y el botón vuelve; si se corta la conexión, lo dice.
  `loading.tsx` con esqueleto en cada ruta de /admin, barra fina arriba al
  navegar y "Cargando…" al cambiar de torneo o de fecha. En la vista previa
  las acciones se simulan con 900 ms para poder ver los estados.
  **Verificado** con `scripts/probar-respuesta.cjs` (red "Slow 3G", 390 px):
  Tienda (ocultar), Sponsors (pausar), Ajustes (interruptor), Torneos
  (visible), Sanciones (agregar), Carga de fecha (corregir sets), Pagos
  (registrar pago) y navegación por el menú: indicador a los 0–2 ms del clic,
  ningún hueco sin respuesta. **Sin probar contra la base** (sin sesión): ahí
  el tiempo lo pone la acción real, pero el estado se mantiene hasta que llega.
- Tanda 2 · arranque: specs y maquetas copiadas a `SPEC-TANDA2.md`,
  `SPEC-REDISENO.md` y `docs/diseno/`. `13-ajustes-sitio.sql` **no está en el
  repo ni se subió**: lo que agregó se relevó con la clave anon y está en
  `docs/esquema-etapa2.md` (horarios_torneo, proximas_jornadas, jornadas_entre,
  fechas_sugeridas, info_borrado_torneo, borrar_torneo, torneos.categoria,
  torneos.playoff, sponsors.boton, config.sitio). Existen las tres cosas que
  pedía verificar.
- F8 ✔ Cierre: batería final en verde (tsc, lint 0 errores / 9 avisos
  heredados, 54 tests, build); rutas públicas, /admin (redirige a login),
  /equipo con token inválido (404), robots.txt y la imagen de Open Graph
  abiertas en Chromium sin errores. Revisión de seguridad: sin service_role ni
  claves en el repo, `.env*` ignorados, noindex + no-referrer en /admin y
  /equipo, ninguna lectura de plata con anon. MANUAL-ADMIN.md (para Chris) y
  QA-MANANA.md (para Toto, con lo que quedó sin probar). No hizo falta
  `docs/pedidos-sql.md`: no se pidió ningún cambio de esquema.
- F7 ✔ (commits separados, fáciles de revertir): colores repetidos a tokens
  (verificado píxel por píxel igual); banda de portada con cifras animadas,
  próxima fecha / campeones, líderes y últimos resultados; aparición suave al
  scrollear y transición de pestañas (todo apagado con prefers-reduced-motion,
  y sin JS todo visible); Open Graph con datos reales + theme-color; fila de
  tabla marcada al tocar; pestañas de /tablas accesibles con teclado. Capturas
  antes/después en docs/visual/. **No medido:** LCP/CLS con Lighthouse (no corrí
  Lighthouse); no se agregó ninguna librería.
- F6 ✔ Sitio: sponsors en tres espacios + pop-up (sin huecos si no hay; clics
  con sponsor_click en segundo plano), estrellas de campeón con globo accesible,
  interruptores de Instagram, Sanciones, Playoffs y Palmarés, tienda e Instagram
  según `fuente_*` (siguen en "sheet"). Panel: Sponsors (ABM, logo, vigencia,
  orden, pausar, estadísticas, vista previa del espacio, pop-up), Tienda e
  Instagram (ABM con imagen; avisa si el sitio todavía lee el Sheet), Ajustes
  (secciones, de dónde salen tienda e Instagram con confirmación, horario de las
  fechas, ascensos y descensos, puntaje por torneo, quién entra al panel).
  **OJO: `seccion_playoffs` está en false en la base**, así que con esta rama las
  llaves no se ven hasta prenderlo en Ajustes (primer punto de QA-MANANA).
- F5 ✔ /admin/pagos (solo admin), en pestañas: resumen (totales, por método,
  cuenta por equipo de v_deuda_equipos con los que tienen comprobantes en
  revisión marcados), comprobantes (ver con URL firmada de 60 s, aprobar
  eligiendo cuotas o "las más viejas primero", rechazar con motivo obligatorio,
  aviso si el monto supera la deuda), registrar pago directo, generar cuotas
  (monto sin valor por defecto) y conceptos, links por equipo (crear, copiar,
  WhatsApp con texto armado, cambiar con confirmación), gastos (con comprobante
  opcional en el bucket privado), inventario y datos de pago (se fusionan con lo
  que ya hubiera en config_privada). Borde de error del panel en castellano.
  Verificado con vista previa de datos de ejemplo en el celular. **No probado
  contra la base** (todo es privado: necesita sesión de admin).
- F5 (capitán) ✔ `/equipo/[token]`: token con forma inválida o que `token_valido`
  rechaza → el mismo 404 genérico en castellano (nuevo `app/not-found.tsx`);
  noindex + no-referrer + no-store verificados por cabecera; sin analytics; saldo,
  qué se debe, mis comprobantes con estado y motivo, transferencia y efectivo
  ("Consultá a la organización" si falta un dato), subir comprobante (foto o
  PDF, compresión 1600 px, validación, `comprobantes/<token>/<uuid>.<ext>`,
  `registrar_comprobante`, borra el archivo si el RPC falla). Normalizador de
  lo que devuelven las funciones con 10 tests. Vista previa con datos de
  ejemplo en `/equipo/vista-previa` (solo con ADMIN_VISTA_PREVIA=1).
  **No probado con un token real** (no tengo ninguno).
- F4 ✔ Equipos (grilla por zona del torneo elegido, alta/edición, color, activo,
  escudo comprimido a 600 px y subido a `escudos/` guardando la ruta), lista de
  buena fe (por torneo, búsqueda sin acentos, "+ equipo" solo con zonas libres,
  "Ya está en X, que es de la misma zona" antes de insertar y también si la base
  lo frena, quitar con confirmación, alta y edición de jugador, contadores de
  v_jugadores) y sanciones (equipo, jugador opcional, causa, puntos, fechas, aviso
  de la copa que arrastra; quitar con confirmación). 7 tests más (imágenes y
  búsqueda). Verificado en la vista previa. **No probado guardando ni subiendo.**
- F3 ✔ /admin/torneos: lista por grupo con interruptores "se está jugando" y
  "visible"; formulario con todos los campos (grupo existente o nuevo, orden,
  "¿arrastra los puntos de qué torneo?" con aviso si queda vacío, puntaje
  6/4/2/1 precargado); inscripciones (sumar, cambiar zona, quitar, crear equipo
  ahí mismo); armar copas desde la clasificación (N por zona, previsualización,
  copia de plantel); fixture: editar el actual (horario, ⇄ localía, mover de
  fecha, agregar/quitar partido y fecha) o generar liga/copa/playoff con vista
  previa editable y confirmación escribiendo el nombre si reemplaza; campeones
  (palmarés). Verificado en la vista previa (no guarda). **No probado guardando.**
- F3 (generador) ✔ `lib/fixture/generar.ts`: liga (círculo + fantasma, localía de
  Berger), liga por zonas, copa cruzada (fantasmas si las zonas difieren),
  primera ronda de playoff (orden de llave de lib/llaves.ts) y horarios por
  defecto. 23 tests: pares una vez, nadie dos veces por fecha, libre parejo,
  copa sin misma zona, 4/5/6/7/8/15 equipos, playoff 3 a 10.
- F2 ✔ Carga de fecha (/admin/fecha): selector de torneo y fecha (por defecto la
  próxima con partidos sin cargar), guardado automático al completar el marcador,
  validación (mejor de 3; en playoff también mejor de 5) con 5 tests, MVP del
  plantel de los dos equipos (con optgroup por equipo), libre como "QUEDA LIBRE",
  "Corregir" con confirmación en fechas cerradas, cerrar/reabrir con aviso de
  partidos sin cargar, video de la fecha, tabla de `v_posiciones` que se refresca
  al guardar. En el celular: formato marcador (cada equipo con sus sets en su
  renglón). Verificado con la vista previa local en iPhone 13 y escritorio.
  **No probado guardando de verdad** (necesita sesión de admin: ver QA).
- F1 ✔ Cimientos del admin: sitio público movido al grupo `(sitio)` (URLs
  iguales); `lib/supabase/sesion.ts` (cliente con cookies, solo panel) y
  `client.ts` (navegador); `proxy.ts` (refresca sesión, /admin sin usuario → login,
  `X-Robots-Tag: noindex` y `Referrer-Policy: no-referrer` en /admin y /equipo);
  login/logout con verificación contra `admins` (si no está: cierra sesión y lo
  dice); roles con `exigirRol` en el servidor; `ejecutar()` para acciones (rol +
  traducción de errores + `updateTag`/`revalidatePath`); traductor de errores con
  9 tests; kit de UI (botón, campo, tarjeta, modal, confirmación en la página,
  toast, vacío, esqueleto, interruptor, escudo); shell con barra lateral y barra
  inferior. Verificado: batería completa en verde; sin sesión /admin/* va al
  login; login con datos falsos muestra "El mail o la contraseña no coinciden".
- F0 ✔ Cierre de Etapa 1: sanciones y estado de la tienda desde la base;
  revalidate 60 en todo (también lo que queda del Sheet); auto-refresco a 60 s y
  en pausa con la pestaña oculta; etiqueta `datos-publicos` en el fetch público
  para invalidar desde el panel; `google-sheets.ts` reducido a Instagram y tienda.
  Lint (ESLint 9 + config de Next) y Vitest en el proyecto. Verificado: tsc,
  lint, test, build, y 6 rutas públicas sin errores en el navegador.
- Preparación: rama `etapa-2`, specs y prototipos en el repo, esquema de la Etapa 2
  relevado por la API (`docs/esquema-etapa2.md`).

## Decisiones
- Paleta del rediseño: donde el sitio ya tenía un color casi igual se usó el
  del sitio: noche #0d2340 (maqueta #0F1838), amarillo #f5a623 (maqueta
  #F7B528), naranja #e8752a (maqueta #F27A1E). navy, filas, línea, ink y
  muted quedan como la maqueta. El panel y la página del capitán usan las
  mismas variables (un solo azul, un solo naranja). Botón primario del panel
  con texto oscuro (el blanco sobre naranja no llegaba a AA).
- Tabla en el celular: #, Equipo y Pts quedan fijos y el resto (PJ, PG, PP…)
  se desliza dentro de la tabla; la página nunca hace scroll horizontal.
- Bug de textos encimados en las llaves (T4): no se pudo reproducir en la
  versión anterior (Chromium, 390 y 1280, cuatro cambios de pestaña, cajas
  de nombres comparadas). El componente se reescribió: un solo panel por vez,
  sin animación de entrada que se remonte, nombres con puntos suspensivos en
  columnas fijas; verificado con el script.
- Portada: se sacó la banda "Líderes / Últimos resultados / Ver todos" (T8):
  ahora están la última fecha con marcadores + la tabla resumida del torneo
  en juego o del último visible. `lideres` en los datos también cae al último
  torneo (lo usa la imagen de Open Graph). MVP debajo de cada marcador.
- Los commits del rediseño son por página, pero el primero arrastró el borrado
  de los componentes viejos: los commits intermedios no compilan solos.
- F7: no usé skills de diseño (preferí no gastar contexto); apliqué los
  principios de SPEC-NOCHE F7 directamente. No hice transiciones de página con
  View Transitions: en Next 16 requieren una opción experimental y preferí no
  arriesgar el sitio público.
- Estrellas: una por título (SPEC-NOCHE manda sobre el "×2" del SPEC). Dentro de
  un link (tablas, tarjetas) no se enfocan solas para no anidar interactivos.
- El pop-up de sponsor es una tarjeta flotante abajo (sin fondo que tape): así
  nunca bloquea el scroll.
- `fuente_tienda` / `fuente_instagram` se cambian desde Ajustes con confirmación;
  no los cambié: siguen en "sheet".
- Alta de admins: se pega el User UID que Toto copia de Supabase (no se pueden
  listar ni crear usuarios de Auth sin service_role).
- Plata en pestañas dentro de una sola pantalla ("Pagos y gastos", nombre del
  prototipo). Cuentas y comprobantes como renglones (no tabla) para que en el
  celular se vean el saldo y los botones sin deslizar.
- Token nuevo de equipo: 32 caracteres base64url (`crypto.randomBytes(24)`).
- Comprobante de un gasto: bucket privado `comprobantes`, ruta `gastos/<uuid>`,
  guardado como `comprobantes/gastos/<uuid>.<ext>` en `gastos.comprobante_url`.
- Plata: valores asumidos en `lib/plata/esquema.ts` (único lugar): método
  `transferencia`/`efectivo`; estado de comprobante se interpreta tolerante
  (aprob*, rechaz*, el resto "en revisión"); `p_archivo` va SIN el prefijo del
  bucket (`<token>/<uuid>.<ext>`, como lo describe el spec); datos de pago en
  `config_privada.datos_pago` con claves alias, cbu, titular, efectivo_donde,
  efectivo_cuando, whatsapp.
- `cuenta_por_token` / `comprobantes_por_token` devuelven filas cuya forma no se
  pudo ver (token falso → []). La página acepta un resumen tipo v_cuenta_equipos
  o un renglón por cargo; lo que no reconoce no lo muestra (no inventa).
- Las copas se inscriben con zona "-" (así están las de 2026 en inscripciones y
  plantel). El spec dice "conservando la zona", pero v_posiciones arma una tabla
  por zona y la copa partida en dos estaría mal. La zona de cada equipo para el
  fixture de copa (solo cruces contra la otra zona) se toma de la clasificación
  de la que hereda.
- Las zonas no tienen columna propia en `torneos`: se definen al inscribir cada
  equipo (texto libre, "-" sin zonas).
- Playoff: el generador arma la primera ronda; las siguientes se agregan a mano
  en el mismo editor cuando se conocen los ganadores (la llave del sitio ya
  reconoce los partidos por los dos equipos).
- "Guardar en una sola operación": supabase-js no tiene transacciones; si falla a
  mitad, se borran las fechas recién creadas.
- Horarios como texto "14:00" (no `type=time`, que en algunos celulares muestra
  AM/PM y se corta).
- Vista previa local del panel: `/admin/vista-previa/<pantalla>` solo responde si
  el servidor corre con `ADMIN_VISTA_PREVIA=1` (en Vercel no existe: 404). Lee
  con la clave anon y no guarda nada. Sirve para revisar pantallas sin sesión.
- Playoff admite mejor de 5 (3-0, 3-1, 3-2): las finales de 2026 están cargadas
  3-0. La fase regular, solo mejor de 3.
- Reabrir una fecha la deja con `estado = 'abierta'` (valor asumido: en la base
  solo se vio 'cerrada').
- El video de la fecha se guarda en todos los partidos de esa fecha (el sitio
  toma el primero que tenga link).
- `proxy.ts` en vez de `middleware.ts`: en Next 16 `middleware` está deprecado y
  renombrado a `proxy` (docs incluidas en node_modules/next/dist/docs).
- El rol sale de la fila propia de `admins`; si RLS no deja leerla, se usa
  `es_admin()` como respaldo (y entonces el rol es "admin"). Un usuario de rol
  "resultados" necesita poder leer su propia fila (ver QA).
- Analytics de Vercel, navbar, carrito y auto-refresco solo en el sitio público.
- Pantallas extra respecto del prototipo: "Tienda e Instagram" (el spec pide ABM
  de ambos) y el palmarés va dentro de Torneos (campeón por torneo).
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

- Video: la música es propia (sintetizada); si se quiere un tema con
  licencia, va en `docs/video/musica.mp3` y reemplaza la sintetizada (ver
  `docs/video/LEEME.md`). Lo simulado en el
  video: el login no se envía (no hay sesión), la carga de resultados, cuotas,
  comprobantes y la subida del capitán son las vistas previas (responden como
  si guardaran), la tienda usa productos de ejemplo y el comprobante es una
  imagen inventada. El campo de fecha vacío muestra "dd/mm/yyyy" (Chromium
  de la grabación); en un navegador en castellano dice "dd/mm/aaaa".
## Bloqueado
- Nada bloqueante. Tanda 2: todo lo que escribe en la base (T1–T7) quedó sin
  probar contra la base (sin sesión de admin); los supuestos del SQL 13 están
  en QA-TANDA2.md (ya confirmados con los SQL).
- Pedido de SQL pendiente: permiso de Storage para comprobantes de gastos
  (`docs/pedidos-sql.md`).
- Antes (Etapa 2): Lo que no se pudo probar (todo lo que escribe en la base
  desde el panel, la página del capitán con un token real, subidas a Storage)
  está en QA-MANANA.md marcado [SIN PROBAR]: no tengo sesión de admin ni token.

## Pendiente de respuesta de Toto (de antes de esta noche)
- Contadores de MVPs: con `mvp_id` suman 83; el sitio actual (texto del Sheet)
  muestra 58. Se dejó lo de la base.
- La sanción de Old Fashion tiene `jugador_id = null`; el Sheet la atribuye a
  Esteban. Si es de él, cargarle el `jugador_id` (dato, no código).

## Dependencias agregadas
- `eslint` 9.39.5, `eslint-config-next` 16.2.6 (dev): el script `lint` ya existía
  pero no había ESLint instalado.
- `vitest` 5.1.2 (dev): tests de las funciones puras (fixture, errores).
