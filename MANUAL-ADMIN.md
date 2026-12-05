# Manual del panel · Torneo Santana

Para Chris y la organización. El panel está en **/admin** del sitio (por ejemplo
`torneo-santana-website.vercel.app/admin`). Se usa igual en la compu y en el
celular: en el celular el menú está abajo y se desliza de costado.

Si algo sale mal, el panel lo dice con un cartel rojo explicando qué pasó. Si el
cartel no se entiende o se repite, sacale una foto y mandásela a Toto.

---

## Entrar al panel

1. Abrí **/admin** en el navegador.
2. Poné tu mail y tu contraseña (te los da Toto) y tocá **Entrar**.
3. Para salir, tocá **Salir** (abajo del menú).

Hay dos tipos de permiso:
- **Administrador**: ve todo.
- **Solo resultados**: ve solo **Carga de fecha**. Sirve para quien está en la mesa de control.

---

## Cargar una fecha (lo de todos los domingos)

1. Entrá a **Carga de fecha**. Arranca sola en la próxima fecha que tiene partidos sin cargar.
2. Si hace falta, arriba elegí otro **torneo** y, en la tarjeta, otra **fecha**.
3. En cada partido elegí los **sets** de cada equipo (por ejemplo 2 y 1).
   - Apenas completás los dos, se guarda solo. Abajo del partido aparece **✓ Guardado**.
   - Si el marcador no es posible (por ejemplo 1 a 1), aparece en rojo por qué.
4. Elegí el **MVP** del partido. El desplegable trae solo a los jugadores de los dos equipos que jugaron.
5. Si hay video, pegá el link en **Video de la fecha** y tocá **Guardar video**.
6. Cuando terminen todos los partidos, tocá **Cerrar fecha**. Si falta cargar alguno, te avisa antes.

Abajo vas a ver **Así queda la tabla**: se actualiza sola cada vez que guardás. Nadie suma puntos a mano.

---

## Corregir un resultado

- **Si la fecha está abierta**: cambiá los sets o el MVP y listo; se guarda solo y dice **Corregido · la tabla se actualizó**.
- **Si la fecha está cerrada**: en ese partido tocá **Corregir**, confirmá en el cartel y recién ahí cambiá el resultado.
- Para **borrar** un resultado, poné los dos sets en “–”.

---

## Crear un torneo nuevo (por ejemplo, el Verano)

1. Entrá a **Torneos** y tocá **Nuevo torneo**.
2. Completá:
   - **Nombre**: por ejemplo “Verano Masculino 2027”.
   - **Temporada**: el año (2027).
   - **¿Con qué otros torneos se muestra junto?**: los que comparten grupo se ven juntos en el sitio. Para el Verano, creá el grupo “Verano 2027” y usalo en el masculino y en el femenino.
   - **Orden**: 1 para la fase que arranca. El masculino y el femenino del Verano van los dos con 1.
   - **¿Arrastra los puntos de qué torneo?**: para el Verano y para una clasificación, **De ninguno**. Para una copa, la clasificación de la que sale (ver “Armar las copas”).
   - **Puntaje**: ya viene 6 / 4 / 2 / 1.
3. Tocá **Crear**.
4. Prendé los interruptores:
   - **Se está jugando**: mientras se juega.
   - **Visible en el sitio**: cuando quieras que se vea en la página.
   Un torneo terminado queda **no activo** y **visible**.
5. Tocá **Equipos** en ese torneo y sumá los equipos. La **zona** va “-” si el torneo no tiene zonas (el Verano), o “1” y “2” si tiene.

---

## Armar el fixture

1. En **Torneos**, tocá **Fixture** en el torneo.
2. Tocá **Generar uno nuevo** y elegí qué generar:
   - **Liga**: todos contra todos (dentro de cada zona si hay zonas). Con cantidad impar, cada fecha queda un equipo libre, y el libre va rotando parejo.
   - **Copa**: solo cruces contra la otra zona.
   - **Playoff**: primera ronda, el 1° contra el último.
3. Revisá **Primera fecha N°** y **Arranca a las**, y tocá **Ver cómo queda**.
4. Antes de guardar podés cambiar horarios, invertir quién es local (⇄) o mover un partido a otra fecha.
5. Tocá **Guardar fixture**.
   - Si el torneo ya tenía fechas, te pide escribir el nombre del torneo para confirmar, porque las reemplaza (y se pierden los resultados que tuvieran).

**Mover un partido de horario más adelante:** **Fixture** → **Editar el actual**, cambiá el horario y **Guardar fixture**.
**Las rondas siguientes del playoff** (semis, final): **Fixture** → **Editar el actual** → **+ Agregar fecha** → **+ Partido**, y elegí los dos equipos.

---

## Armar las copas desde la clasificación

1. Primero creá los dos torneos de copa (Copa de Oro y Copa de Plata) en el mismo grupo que la clasificación:
   - con **orden** 2 y 3;
   - con **¿Arrastra los puntos de qué torneo?** apuntando a la clasificación (si no, la tabla de la copa no va a traer los puntos de antes).
2. En la clasificación, tocá **Armar copas**.
3. Elegí cuántos pasan a Oro por zona (4 por defecto), y cuál es la Copa de Oro y cuál la de Plata.
4. Mirá la lista: cada equipo dice ORO o PLATA. Si está bien, tocá **Confirmar**. Se inscriben los equipos y se copian los planteles.
5. Después armá el fixture de cada copa (**Fixture** → **Copa**).

---

## Agregar un equipo y su escudo

1. Entrá a **Equipos** y tocá **Nuevo equipo** (o **Editar** en uno que ya existe).
2. Poné el **nombre** y el **color**.
3. En **Escudo** elegí la imagen (JPG o PNG). Se achica sola antes de subir.
4. Tocá **Crear** o **Guardar**. El escudo aparece en todo el sitio.

Para que juegue un torneo: **Torneos** → **Equipos** en ese torneo → elegilo y tocá **Sumar**.

---

## Sumar un jugador a la lista de buena fe

1. Entrá a **Lista de buena fe** y elegí el torneo arriba.
2. Tocá **Nuevo jugador**, completá nombre, apodo y número, y elegí el equipo.
3. Para sumarlo a un segundo equipo, tocá **+ equipo** en su renglón. Solo aparecen equipos de zonas donde no está: un jugador no puede estar en dos equipos de la misma zona.
4. Para sacarlo de un equipo, tocá la **×** junto al nombre del equipo.

Para buscar, escribí nombre, apodo o equipo. No hace falta poner acentos.

---

## Anotar una sanción

1. Entrá a **Sanciones** y elegí el torneo donde pasó.
2. Elegí el **equipo** y, si es de un jugador, el **jugador**.
3. Escribí la **causa**, los **puntos** que se descuentan y las **fechas de suspensión**.
4. Tocá **Agregar**.

Los puntos se descuentan solos de la tabla de ese torneo y también de la copa donde juegue el equipo. Las fechas de suspensión son informativas: no cambian la tabla.

---

## Generar las cuotas

1. Entrá a **Pagos y gastos** → **Cuotas**.
2. La primera vez, creá un **concepto** (por ejemplo “Cuota por fecha”) con **Nuevo concepto**.
3. Elegí el **torneo** y el **concepto**, escribí el **período** (por ejemplo “Fecha 9”) y el **monto** por equipo. El vencimiento es opcional.
4. Tocá **Generar**. Se crea una cuota para cada equipo del torneo. Si la generás dos veces, no se duplica.

---

## Mandar el link a un capitán

1. Entrá a **Pagos y gastos** → **Links**.
2. Si el equipo no tiene link, tocá **Crear link**.
3. Tocá **WhatsApp**: se abre WhatsApp con el mensaje armado (incluye el saldo). Elegí al capitán y mandalo. También podés tocar **Copiar link**.
4. Si el link se filtró, tocá **Cambiar**: el viejo deja de andar y tenés que mandar el nuevo.

En ese link, el capitán ve lo que debe, cómo pagar (transferencia o efectivo) y puede subir el comprobante.

Los datos para pagar se cargan en **Pagos y gastos** → **Datos de pago**: alias, CBU, titular, dónde y cuándo pagar en efectivo, y WhatsApp.

---

## Aprobar un comprobante

1. Entrá a **Pagos y gastos**. Si hay comprobantes nuevos, arranca en **Comprobantes** y el número dice cuántos hay.
2. Tocá **Ver** para mirar la foto o el PDF.
3. Si está bien, tocá **Aprobar**. Podés marcar a qué cuotas se aplica; si no marcás ninguna, se aplica a las más viejas primero.
4. Si no está bien, tocá **Rechazar** y escribí el motivo. El capitán lo ve en su página.

---

## Cargar un pago en efectivo

1. Entrá a **Pagos y gastos** → **Resumen**.
2. En el equipo, tocá **Registrar pago**.
3. Poné el **monto**, el **método** (efectivo o transferencia), la **fecha** y, si querés, una nota (por ejemplo “Recibió Chris”).
4. Tocá **Registrar**. Al capitán le aparece en su página.

---

## Prender un sponsor

1. Entrá a **Sponsors** y tocá **Nuevo sponsor**.
2. Completá el nombre y elegí el **espacio**:
   - **VIP**: arriba, bajo el encabezado, y en el pop-up.
   - **Banner**: entre secciones de la portada.
   - **Tira**: logos al pie de todas las páginas.
3. Subí el **logo**, poné el **link** y, si querés, un texto corto y las fechas **desde** / **hasta**.
4. Abajo vas a ver **Así se ve**. Prendé **Publicado** y tocá **Guardar**.
5. Para sacarlo un tiempo, tocá **Pausar**. Las estadísticas de clics aparecen en su renglón.

El **pop-up** se prende abajo, en la misma pantalla.

---

## Cargar los campeones

En **Torneos**, tocá **Campeones** en el torneo, elegí campeón, segundo y tercero y tocá **Guardar**. El campeón lleva una estrella junto a su nombre en el sitio.

---

## Prender o apagar secciones del sitio

En **Ajustes** → **Secciones del sitio** están los interruptores de Tienda, Instagram, Sanciones, Playoffs y Palmarés. El cambio se ve en el sitio enseguida.
