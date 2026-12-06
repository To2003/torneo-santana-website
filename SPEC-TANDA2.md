# Torneo Santana · Tanda 2: correcciones después de la primera prueba

Toto probó el preview de `etapa-2`. Esto es lo que hay que corregir y sumar.
Seguí las mismas reglas de `SPEC-NOCHE.md` (rama `etapa-2`, nunca `master`, un push por
fase, `NOTAS.md` después de cada tarea, batería de calidad antes de cerrar cada fase,
sin `service_role`, sin preguntar: decidir y anotar).

**Antes de empezar:** Toto ya corrió `13-ajustes-sitio.sql` en Supabase. Leelo entero:
define tablas, columnas y funciones nuevas que esta tanda usa. Verificá con la clave
anon que existen `horarios_torneo`, `proximas_jornadas()` y la clave `sitio` en `config`.
Si no existen, anotá el bloqueo y hacé lo que no dependa de eso.

**Orden.** Primero lo funcional: **T1, T2, T5, T6, T7**. Después el rediseño del sitio
público, que está en `SPEC-REDISENO.md` (dirección "Transmisión", elegida por Toto).
**T3 (sponsor), T4 (selector de tablas) y T8 (portada) se hacen directamente con el
diseño nuevo**, dentro del rediseño, para no hacerlos dos veces.

---

## T1 · El panel nunca se queda congelado

**El problema:** al ocultar un producto o guardar un cambio, la acción se hace pero la
pantalla se queda quieta y el usuario no sabe si funcionó. Es el problema más
importante de esta tanda: un panel que no responde hace que la gente toque dos veces
o deje de usarlo.

Regla para **todas** las acciones del panel, sin excepción:

1. **Al tocar:** el botón pasa a estado "trabajando" en el mismo instante: deshabilitado,
   spinner chico y el verbo en gerundio ("Guardando…", "Ocultando…", "Aprobando…").
   Usá `useTransition` / `useFormStatus` / `useOptimistic` según el caso.
2. **Interruptores y botones de mostrar/ocultar:** cambio optimista (el interruptor se
   mueve ya); si la base falla, vuelve atrás y avisa con el error.
3. **Al terminar:** aviso breve que repite el verbo ("Guardado", "Producto oculto",
   "Comprobante aprobado"). Si falla, el error en castellano y el botón vuelve a estar
   disponible.
4. **El estado de "trabajando" dura hasta que los datos nuevos están en pantalla**, no
   solo hasta que responde la base (esperá el refresh / revalidación).
5. **Navegación entre pantallas:** `loading.tsx` con esqueletos en cada ruta de
   `/admin` y una barra de progreso fina arriba mientras carga.
6. Listas que se modifican (borrar, ocultar, reordenar): la fila afectada muestra su
   propio estado, no toda la pantalla.

Verificación: Playwright con red lenta simulada (por ejemplo 3G) sobre las vistas
previas: confirmar que el indicador aparece en menos de 100 ms después del clic y que
nunca hay más de 300 ms sin respuesta visible. Anotá en `NOTAS.md` qué pantallas
revisaste.

## T2 · Borrar torneos

Hoy no se puede borrar un torneo creado. El SQL 13 ya lo destraba en la base.

- En el formulario del torneo, al final, una "zona de peligro" con **Borrar torneo**.
- Antes de confirmar, llamá `info_borrado_torneo(id)` y mostrá qué se pierde: fechas,
  partidos jugados, inscripciones, sanciones, campeones, cuotas. Si
  `torneos_que_heredan` no está vacío, avisá: "Las tablas de *Copa de Oro 2027* dejan
  de arrastrar los puntos de este torneo".
- Confirmación escribiendo el nombre del torneo. Después, `borrar_torneo(id)`.
- Si tiene pagos, la función lo rechaza con un mensaje: mostralo y ofrecé el botón
  "Ocultar del sitio" en su lugar.

## T3 · Sponsors: tarjeta en vez de logo suelto

**El problema:** se ve solo el logo, chiquito y sin contexto. No se entiende qué es.

Cada aparición de un sponsor es una **tarjeta**: logo + nombre + texto corto + botón.
- **Logo**: con `object-fit: contain`, sobre un fondo neutro con padding, nunca recortado
  ni deformado. Tamaño mínimo 64 px en celular y 80 px en compu. Sin logo: iniciales.
- **Nombre** en negrita, **texto** (`sponsors.texto`) debajo, una o dos líneas.
- **Botón** con `sponsors.boton` (columna nueva) o "Visitar" si está vacío.
- Rotulado "Sponsor" o "Presentado por", como ahora.

Por espacio:
- `vip` (bajo el hero): tarjeta horizontal completa, ancho de contenido de hasta 720 px.
- `banner` (entre secciones): igual de completa, puede ser más ancha.
- `tira` (pie): versión compacta, logo + nombre, con scroll horizontal.

**Pop-up en compu:** hoy se ve raro (botón de cerrar enorme, proporciones distintas al
celular, que sí está bien). En compu tiene que ser **la misma tarjeta que en celular**:
ancho máximo 360 px, abajo a la derecha con 24 px de margen, botón de cerrar de 32 px
dentro de la tarjeta, arriba a la derecha. No tapa nada importante y no bloquea.

**Admin → Sponsors:** campo "Texto del botón". La vista previa tiene que mostrar la
tarjeta real de cada espacio, también el pop-up.

## T4 · Selector de tablas

**El problema:** la fila de pestañas (`Clasificación · Zona 1`, `Copa de Oro`,
`Playoff · Copa de Plata`, …) se ve rara en compu y en celular se corta.

Pasar a **dos niveles**:
1. **Torneo o fase:** Clasificación · Copa de Oro · Copa de Plata. Control segmentado.
2. **Dentro de cada uno:** las zonas (Zona 1 / Zona 2) si tiene zonas, y Tabla / Llaves
   si tiene playoff (ver T6). Selector chico debajo del primero.

En celular, el primer nivel ocupa todo el ancho y los botones se reparten parejo. Si
hay más de 3 opciones, scroll horizontal con snap, bordes difuminados que indiquen que
sigue, y la opción activa se lleva a la vista sola. Sin la barra de progreso de abajo.
Teclado como ahora (flechas). La selección queda en la URL para poder compartirla.

**Bug a corregir en las llaves:** en Playoff · Copa de Plata se ven textos encimados
(en 2° vs 7° y en 3er puesto aparecen dos nombres uno arriba del otro, "Saque de
abajo" sobre otro, "Rejunte" doble). Encontrá la causa (dos paneles renderizados a la
vez durante la transición, o una animación que no limpia) y corregila. Comprobalo con
captura después de cambiar varias veces de pestaña.

## T5 · Días y horarios por torneo

**El problema:** "Horario de las fechas" es uno solo y global. El Verano son dos
torneos (masculino y femenino) que se juegan sábado y domingo, semana por medio:
sábado hombres y domingo mujeres, y la semana siguiente al revés.

La base ya tiene `horarios_torneo` (ver SQL 13) y `torneos.categoria`
(`mixto` / `masculino` / `femenino`).

- **Admin → Torneos → formulario:** campo **Categoría** y sección **Días y horarios**
  con filas que se agregan y quitan: día de la semana, hora, lugar (vacío = el lugar por
  defecto), frecuencia (**todas las semanas** o **semana por medio**), y si es semana por
  medio, **a partir de qué fecha** (tiene que caer en ese día de la semana; si no cae,
  ofrecé la más cercana). Debajo, vista previa de los próximos 6 días de juego con
  `jornadas_entre`.
- Ejemplo a dejar en el manual (Verano 2027):
  - Masculino: sábado semana por medio desde el 9/1 + domingo semana por medio desde el 17/1.
  - Femenino: domingo semana por medio desde el 10/1 + sábado semana por medio desde el 16/1.
- **Generador de fixture:** cada fecha nueva toma su día de `fechas_sugeridas(torneo, n)`
  (guardado en `fechas.dia`), editable como siempre.
- **Portada:** bloque "Próximas jornadas" con `proximas_jornadas(4)`: fecha, día, hora,
  lugar y la etiqueta de categoría (Masculino / Femenino / Mixto con colores
  distintos). Si no hay jornadas próximas, el bloque no aparece.
- **Ajustes:** "Horario de las fechas" pasa a llamarse **Lugar y hora por defecto**
  (`config.horarios_fecha`) y aclara que cada torneo tiene sus propios días.

## T6 · Pantalla de Playoffs

Sale de "Secciones del sitio" y pasa a tener su **propia pantalla en el menú**, como
Ajustes.

- Arriba, el interruptor general (`config.seccion_playoffs`): mostrar llaves en el sitio.
- Por cada torneo con playoff, la configuración en `torneos.playoff` (jsonb, claves en el
  SQL 13): activo, **las posiciones de qué torneo arman las llaves** (`siembra_de`: este
  torneo u otro del mismo grupo), cuántos clasifican (todos o N), cruce 1 contra el
  último (con cantidad impar, el mejor pasa directo), tercer puesto sí o no, mejor de 3 o
  de 5 en las rondas y en la final.
- Botón **Agregar playoff** para un torneo que no tiene.
- **Vista previa** de la llave con las posiciones actuales de `v_posiciones`.
- **Generar primera ronda** (reusar `lib/fixture`, ahora leyendo la configuración).
- **Armar la ronda siguiente** cuando todos los partidos de la ronda actual tienen
  resultado: los ganadores avanzan respetando la llave y, si hay tercer puesto, los
  perdedores de semifinales juegan por él. Si falta cargar algún resultado, el botón
  dice cuál.
- Tests de las funciones nuevas (avance de ronda, tercer puesto, impar con bye).
- Sitio: la opción "Llaves" de T4 aparece solo si el torneo tiene `playoff.activo` y el
  interruptor general está prendido.

## T7 · Textos del sitio editables

Hoy la descripción, las fechas del torneo, la dirección, el mapa y las reglas están
fijos en el código (`lib/mock-data.ts`). Pasan a `config.sitio` (el SQL 13 lo cargó con
los textos actuales del sitio).

- **Admin → Ajustes → Textos del sitio:** temporada ("Temporada 2026"), título,
  descripción, fecha de inicio (selector de fecha) y texto de fin ("Diciembre a
  confirmar"), dirección, link de Google Maps, link al reglamento, y **las reglas**
  como lista editable (agregar, quitar, cambiar el orden).
- **Mapa:** el embebido se arma con la dirección
  (`https://www.google.com/maps?q=<dirección>&output=embed`); "Abrir en Maps" usa
  `maps_url` si está cargado, y si no, la búsqueda por dirección. `maps_url` vino vacío:
  usá el link que hoy está en el código como valor inicial la primera vez que alguien
  guarde, o mostralo como sugerencia.
- El sitio lee todo de `config.sitio`. Si una clave falta, usa el texto de hoy como
  respaldo (nunca un hueco).
- Botón "Ver en el sitio" después de guardar.

## T8 · Portada: dos bugs

- **Líderes** dice "Las tablas están en Tablas." cuando no hay torneo activo. Mostrá los
  líderes del último torneo visible (el 1° de cada tabla) o, si no hay datos, no
  muestres la tarjeta.
- **"Ver todos"** en Últimos resultados queda cortado abajo. Que entre en la tarjeta.

---

## Al terminar

- Batería completa (tsc, lint, test, build) y capturas de compu y celular de: portada
  con sponsor y pop-up, `/tablas` en cada nivel del selector, la llave de Copa de Plata
  después de cambiar de pestaña, y cada pantalla nueva del panel en la vista previa.
- `QA-TANDA2.md` con "hacé esto → tendrías que ver esto", marcando **[SIN PROBAR]** lo
  que necesita sesión de admin.
- Actualizá `MANUAL-ADMIN.md` (horarios del Verano, playoffs, textos del sitio, borrar
  torneo) y `NOTAS.md`.
- Push de la rama `etapa-2`. No mergees.
