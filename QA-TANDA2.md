# QA · Tanda 2 (correcciones + rediseño "Transmisión")

Para probar en el preview de `etapa-2`. Formato: **hacé esto → tendrías que ver esto**.
Lo marcado **[SIN PROBAR]** necesita sesión de admin (o datos que no tengo): lo
probé solo en la vista previa con datos de ejemplo, nunca contra la base.
Capturas antes/después en `docs/visual/redisenio/`.

## Antes de empezar

- Los supuestos sobre el SQL 13 ya están confirmados con `12-etapa2.sql` y
  `13-ajustes-sitio.sql` (guardados en `docs/sql/`): `dia_semana` es ISO
  (1 = lunes … 7 = domingo) y se corrigió; `frecuencia` 'semanal'/'quincenal'
  estaba bien. Detalle en `docs/esquema-etapa2.md` → "Confirmado con los SQL".
- Falta un permiso en Storage para que el panel suba comprobantes de gastos:
  SQL en `docs/pedidos-sql.md`. Hasta entonces, los gastos se cargan sin archivo.

## Temporada que muestra el sitio (bug de las tablas que desaparecían)

1. Con el Verano 2027 **visible, no activo y sin equipos ni fechas** → portada,
   /tablas, /fixture y /equipos siguen mostrando 2026. En /tablas, /fixture y
   /equipos aparece el selector de temporada con "Verano 2027 · arranca el …"
   (si tiene horarios cargados). Elegirlo muestra "Arranca el …" con sus
   próximas jornadas, en vez de una página vacía. La portada muestra arriba
   "Arranca el …" y abajo los datos de 2026 rotulados "Temporada 2026".
2. Activá el Verano y **sumá equipos** (sin fixture) → la portada pasa a
   "Arranca el …" con los equipos inscriptos; /tablas y /equipos muestran el
   Verano; /fixture sigue en 2026 hasta que haya partidos.
3. Generá el fixture del Verano → todo pasa al Verano; 2026 queda en el selector.
4. Ocultá un torneo (visible = no) → no aparece en ningún lado del sitio, ni
   en el selector ni en las estrellas de campeón.

## T1 · El panel nunca se queda congelado

1. Tienda e Instagram → **Ocultar** un producto → el botón pasa a "Ocultando…"
   con un circulito en el mismo instante, la pastilla cambia a OCULTO ya, y al
   terminar aparece "Producto oculto". **[SIN PROBAR contra la base]**
2. Ajustes → cualquier interruptor de "Secciones del sitio" → se mueve en el
   acto; si la base falla, vuelve a su lugar y aparece el error en rojo.
   **[SIN PROBAR]**
3. Carga de fecha → elegí los sets → abajo del partido "Guardando…" y, cuando
   la tabla de abajo ya cambió, "✓ Guardado". **[SIN PROBAR]**
4. Tocá otra pantalla del menú → barra naranja fina arriba y el esqueleto de la
   pantalla hasta que llega.
5. Con internet lento (modo avión un segundo y volver): el botón vuelve a estar
   disponible y dice "No se pudo conectar con el servidor…".
- Probado: `scripts/probar-respuesta.cjs` con red "Slow 3G" en la vista previa:
  el indicador aparece a los 0–3 ms del clic en Tienda, Sponsors, Ajustes,
  Torneos, Sanciones, Carga de fecha, Pagos y en la navegación; nunca hay más de
  300 ms sin respuesta. Que el "trabajando" dure hasta que los datos nuevos están
  en pantalla lo comprobé con una página de prueba (después la borré).

## T2 · Borrar torneos **[SIN PROBAR]**

1. Torneos → Editar un torneo de prueba → abajo "Zona de peligro" → **Borrar
   torneo** → aparece "Revisando qué se pierde…" y después la lista (fechas,
   partidos jugados, inscripciones, sanciones, campeones, cuotas).
2. Si otro torneo arrastra sus puntos: "Las tablas de *Copa de Oro 2027* dejan
   de arrastrar los puntos de este torneo".
3. "Borrar para siempre" está apagado hasta escribir el nombre exacto.
4. Con un torneo que tenga pagos: sale el mensaje de la base y el botón
   **Ocultar del sitio**.

## Página del capitán (corregida contra el SQL 12) **[SIN PROBAR con un link real]**

1. Abrí el link de un equipo con cuotas → "Qué se debe" con cada cuota
   (concepto · período, torneo, vencimiento, lo que falta pagar) y el saldo
   arriba = suma de lo que falta.
2. Si el equipo ya pagó algo → nueva sección "Pagos registrados" (fecha,
   método, monto, período).
3. Subí un comprobante con monto 0 → "Revisá el monto…"; con un equipo sin
   deuda → "Tu equipo no tiene deuda…".
- Forma de cada función: `cargos_por_token`, `pagos_por_token`,
  `comprobantes_por_token`, `datos_pago_por_token`. El nombre del equipo sale
  de `cuenta_por_token` (ninguna de las otras lo trae).
- Vista previa con filas de ejemplo de la forma exacta: `/equipo/vista-previa`.

## T3 · Sponsors como tarjeta

1. Portada (compu y celular) → bajo el hero, cartel "Presentado por" con logo
   sin recortar, nombre, texto y botón ("Visitar" si no hay texto de botón).
2. Esperá 2,5 s (o borrá el dato `torneo-santana-popup-sponsor` del navegador)
   → pop-up abajo a la derecha, **la misma tarjeta en compu y celular**, 360 px
   de ancho, a 24 px del borde, cerrar de 32 px adentro; se cierra con la × o con
   Escape y no bloquea nada. (Medido: 360 × 147 px, cerrar 32 × 32.)
3. Panel → Sponsors → Editar → campo **Texto del botón** y, abajo, la tarjeta
   real del espacio elegido; en VIP también el pop-up. **[SIN PROBAR el guardado]**
4. Tira al pie: logo + nombre, se desliza de costado si hay muchos (hoy no hay
   sponsors de tira cargados: no aparece, como corresponde).

## T4 · Selector de tablas

1. /tablas → primer nivel en paralelogramos (Clasificación · Copa de Oro · Copa
   de Plata, el activo en amarillo); debajo, Zona 1 / Zona 2 o Tabla / Llaves con
   el subrayado naranja que se desliza.
2. En el celular: el primer nivel ocupa todo el ancho; la tabla deja fijos #,
   Equipo y Pts y el resto se desliza **dentro** de la tabla (la página no se mueve
   de costado).
3. Elegí Copa de Plata → Llaves → copiá el link → abrilo en otra pestaña → abre
   en lo mismo (`?ver=llave-4`).
4. Con el teclado: Tab hasta las pestañas y flechas izquierda/derecha.
5. Cambiá muchas veces de pestaña y volvé a la llave de Copa de Plata → ningún
   nombre encimado (2° vs 7°, 3er puesto). El bug no se pudo reproducir en la
   versión vieja; el componente nuevo tiene un solo panel por vez y está
   comprobado con `scripts/probar-tablas.cjs` (3 vueltas, compu y celular).
6. Las Llaves aparecen solo si el torneo tiene playoff activo (T6) y el
   interruptor general está prendido.

## T5 · Días y horarios por torneo **[SIN PROBAR el guardado]**

1. Torneos → Editar → **Categoría** y **Días y horarios** → cargá el ejemplo
   del Verano masculino: sábado, 13:30, semana por medio, a partir del 9/1/2027;
   domingo, 13:30, semana por medio, a partir del 17/1/2027.
2. Abajo tendrías que ver: sáb 9/1, dom 17/1, sáb 23/1, dom 31/1, sáb 6/2, dom 14/2.
3. Poné una fecha que no cae en ese día (jueves 7/1 para un sábado) → aviso
   "El jue 7/1 no es sábado. Usar el sáb 9/1".
4. **Guardá y volvé a abrir el torneo** → los días tienen que seguir iguales
   y no tiene que aparecer "La base calcula otros días…" (el panel compara su
   cálculo con `jornadas_entre`). Probá también un horario de **domingo**.
5. Fixture → Generar uno nuevo → cada fecha trae su **Día** sugerido por
   `fechas_sugeridas`; se puede cambiar.
6. Portada → con horarios cargados, el cartel "Próximas jornadas" del hero con
   la etiqueta Masculino (azul) / Femenino (amarillo) / Mixto (naranja). Sin
   jornadas, el cartel muestra los campeones.
7. Ajustes → "Lugar y hora por defecto" (antes "Horario de las fechas").

## T6 · Playoffs

1. Menú → **Playoffs** → arriba "Mostrar las llaves en el sitio" (estaba
   prendido en la base).
2. Copa de Oro 2026 y Copa de Plata 2026 → la vista previa de la llave con las
   posiciones de hoy y "Terminado. Campeón: Furiosos" / "The Muertos" (calculado
   de los resultados; coincide con el palmarés).
3. **[SIN PROBAR]** En un torneo de prueba: Agregar playoff → Generar primera
   ronda → cargá resultados → "Armar semifinales" → … → "Armar final" (con
   tercer puesto). Si falta un resultado, el botón no aparece y dice cuál falta.
4. Apagá "Activo" en un playoff y guardá → la pestaña Llaves de ese torneo
   desaparece de /tablas. **[SIN PROBAR]**

## T7 · Textos del sitio **[SIN PROBAR el guardado]**

1. Ajustes → **Textos del sitio** → cambiá la temporada a "Verano 2027" →
   Guardar → aparece "Ver en el sitio ↗" → la portada dice VERANO / 2027.
2. Reglas: agregá, subí/bajá y quitá una → se ven en ese orden en la portada.
3. El link de Maps viene precargado con el que estaba en el código; si lo
   borrás, "Abrir en Google Maps" busca la dirección. El mapa siempre se arma
   con la dirección.
4. Si dejás un campo vacío, el sitio muestra el texto de antes.

## T8 · Portada

- Ya no está la tarjeta "Líderes": la portada muestra la última fecha con
  marcadores y la tabla del torneo en juego (o del último visible). "Ver el
  fixture completo" y "Ver la tabla completa" quedan dentro de su sección.

## Rediseño "Transmisión"

1. Portada, Tablas, Fixture, Equipos, ficha de equipo, Tienda, página del
   capitán y 404: fondo noche, títulos en Barlow cursiva, misma paleta.
2. Cinta de resultados arriba: en compu se desplaza despacio y se para con el
   mouse encima; con "reducir movimiento" del sistema queda quieta.
3. Al cargar la portada: la franja entra deslizando y el cartel aparece fila
   por fila. Nada más se anima solo.
4. Tienda: no pude ver productos reales (salen del Google Sheet y este entorno
   no llega a Google). Las tarjetas se revisaron con productos de ejemplo en
   `/admin/vista-previa/tienda-sitio`. **Probá agregar al carrito un producto
   con talle y color, y confirmar por WhatsApp.**
5. Compartí el link del sitio por WhatsApp → la imagen nueva (noche, franja,
   TORNEO SANTANA).
- Contraste AA calculado en todos los pares de colores (mínimo 5,05:1).
- **No medido:** LCP de la portada con Lighthouse (no lo corrí). Las fuentes
  van con next/font (solo 800/900 de Barlow e Inter) y los escudos con next/image.
