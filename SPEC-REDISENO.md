# Torneo Santana · Rediseño "Transmisión" (temporada 2027)

Toto eligió la dirección **B · Transmisión**: el sitio se ve como los gráficos de una
transmisión deportiva de noche. Misma paleta de siempre (azul, amarillo, naranja), con
otro enfoque.

**La referencia visual manda.** Abrí en el navegador:
- `docs/diseno/b-transmision.html` (portada) y `docs/diseno/b-tablas.html` (tablas y llaves)
- las capturas `docs/diseno/B *.png` (compu y celular)

Son maquetas estáticas: los escudos son círculos con iniciales y el logo es un
marcador. En el sitio van los escudos y el logo reales. Los datos salen de la base como
ahora; **no cambia ninguna consulta, ruta ni lógica de datos**.

---

## Tokens

Pasalos a variables CSS / tema de Tailwind (un solo lugar) y reemplazá los colores
sueltos. Si el sitio ya tiene un azul o un amarillo casi iguales, usá **los del sitio**
y anotá la equivalencia en `NOTAS.md`: la paleta no se cambia, se ordena.

| Token | Valor de la maqueta | Uso |
|---|---|---|
| `--night` | `#0F1838` | fondo general |
| `--navy` | `#17224A` | superficies, encabezados de sección |
| `--navy-2` | `#1F2D60` | filas, chips inactivos |
| `--row` / `--row-alt` | `#1A2654` / `#1D2A5C` | filas alternadas de tablas |
| `--gold` | `#F7B528` | puntos, ganador, activo, cinta |
| `--orange` | `#F27A1E` | clasificados, navegación activa, franjas |
| `--ink` | `#EEF2FF` | texto principal |
| `--muted` | `#9AA6CC` | texto secundario |
| `--line` | `#2A3972` | bordes y separadores |

**Tipografía** (con `next/font/google`):
- **Barlow Condensed** 800 y 900, cursiva y en mayúsculas, para títulos, nombres de
  equipos en tablas y marcadores, números grandes y navegación.
- **Inter** 400 a 700 para todo el texto corrido, ayudas, fechas y etiquetas chicas.
- Nunca texto corrido en Barlow cursiva: es para leer de un vistazo, no párrafos.

**Forma:** paralelogramos con `clip-path` (navegación activa, chips del selector,
etiquetas de categoría, cartel del sponsor) y franjas diagonales naranja + amarillo
en los encabezados. Sin bordes redondeados grandes: radio 0 a 4 px.

---

## Componentes (en la maqueta, con el mismo nombre)

- **Cinta de resultados** (arriba de todo): los resultados de la última fecha
  jugada. En compu se ve entera o se desplaza despacio (marquesina); se pausa con el
  mouse encima o con el foco. Con `prefers-reduced-motion`, quieta y con scroll
  horizontal. Si no hay resultados recientes, muestra las próximas jornadas, y si
  tampoco hay, no aparece.
- **Navegación:** el ítem activo es un paralelogramo naranja.
- **Hero de portada:** título enorme en dos líneas (`config.sitio.temporada` o el
  nombre del grupo activo, por ejemplo "Verano / 2027"), descripción de
  `config.sitio.descripcion`, franjas diagonales detrás y el **cartel de próximas
  jornadas** a la derecha (`proximas_jornadas(4)`, con la etiqueta Masculino / Femenino
  / Mixto). Si no hay jornadas próximas, en su lugar va "Campeones" o la última fecha.
- **Sponsor "Presentado por"** (cartel de transmisión): rótulo amarillo + tarjeta blanca
  con logo, nombre, texto y botón. Esto **resuelve el T3 de `SPEC-TANDA2.md`**: el
  sponsor ya no es un logo suelto. El pop-up usa esta misma tarjeta, igual en compu y en
  celular.
- **Marcador de partido:** nombre, sets de cada uno en bloques, el ganador en amarillo.
- **Fila de tabla:** posición en bloque (naranja si clasifica), escudo, nombre en
  Barlow, columnas numéricas en Inter tabular, puntos en amarillo grande. Línea
  naranja-amarilla de corte después del último que clasifica. Leyenda abajo.
- **Selector de tablas en dos niveles:** primer nivel en paralelogramos (activo
  amarillo), segundo nivel subrayado naranja. Esto **es el T4 de `SPEC-TANDA2.md`**.
- **Llaves:** columnas por ronda, cada partido con el número de siembra, el ganador en
  amarillo, la final con borde dorado. En celular, una columna debajo de la otra.
- **Campeones:** banda con la franja diagonal y los dos campeones.

---

## Páginas a rediseñar (todas las públicas)

1. **Portada.** Orden: cinta, navegación, hero con próximas jornadas, sponsor, última
   fecha (marcadores) + tablas (resumen), campeones, Instagram, reglas y ubicación, pie.
   Las secciones que hoy son claras (Instagram con fondo rosado, Reglas y Ubicación en
   blanco) pasan al fondo oscuro. El mapa conserva sus colores, dentro de un marco
   oscuro. La tarjeta "Líderes" vacía se corrige (T8).
2. **Tablas**: como `b-tablas.html`. En celular: #, equipo, PJ, PG y Pts; el resto de las
   columnas se ve con scroll horizontal dentro de la tabla, nunca de la página.
3. **Fixture:** fechas como encabezados en Barlow ("Fecha 9 · sábado 16/1"), partidos
   con el marcador del componente; "Libre" atenuado; filtro por torneo con el mismo
   selector de dos niveles.
4. **Equipos** (grilla) y **ficha de equipo:** escudo grande, nombre en Barlow,
   estrellas de campeón, plantel, resultados con marcadores, sanciones.
5. **Tienda y carrito:** tarjetas de producto oscuras, precio en amarillo, botones en
   paralelogramo. Mantener todo lo funcional.
6. **Página del capitán `/equipo/[token]`** y **404:** mismos tokens y tipografía, sin las
   franjas (es una página de trámite: clara de leer antes que espectacular).
7. **Open Graph:** regenerá la imagen con este estilo.

**El panel `/admin` no se rediseña**: queda como el prototipo. Solo debe compartir los
tokens de color para no tener dos azules distintos.

---

## Movimiento

Un momento orquestado, no efectos sueltos:
- Al cargar la portada: las franjas diagonales del hero entran deslizando (una vez,
  ~500 ms) y el cartel de próximas jornadas aparece detrás, fila por fila (~60 ms entre
  filas). Nada más se anima solo.
- La cinta de resultados es el único movimiento continuo.
- Respuesta a la acción: cambio de pestaña en el selector con un deslizamiento corto del
  indicador; hover y foco en filas y tarjetas con un leve aclarado del fondo (sin saltos
  ni sombras grandes).
- Si hay una animación de aparición al scrollear de la tanda anterior, que quede solo en
  secciones grandes, no en cada tarjeta.
- `prefers-reduced-motion: reduce` apaga todo, la cinta incluida.

---

## Reglas

- Contraste AA en todo: amarillo y blanco sobre `--night` pasan; revisá el `--muted`
  sobre las filas y el texto sobre naranja (usá `--night`, no blanco, sobre naranja y
  amarillo).
- **Las franjas diagonales nunca pasan por detrás de texto** en ningún ancho. En
  celular se corren al borde o se achican (ver la captura de `b-tablas` en celular).
- Áreas táctiles de 44 px o más. Foco visible en amarillo.
- Nombres largos ("Martínez Voley", "Saque de abajo"): se cortan con puntos suspensivos
  en las llaves y los marcadores, nunca se enciman ni empujan el ancho.
- Sin librerías nuevas para esto: CSS y `clip-path`.
- Rendimiento: las fuentes con `next/font` (solo los pesos usados), escudos con
  `next/image`. No empeorar el LCP de la portada.
- Commits chicos por página, fáciles de revertir. Capturas antes y después de cada
  página en compu (1440) y celular (390) en `docs/visual/redisenio/`.
