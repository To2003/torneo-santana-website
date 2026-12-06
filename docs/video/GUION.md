# Video tutorial · "Cómo funciona el Torneo Santana" (para Chris)

Objetivo: que Chris entienda el circuito nuevo completo sin saber nada técnico:
cómo se crea un torneo, se arman las fechas, se cargan los resultados, se
cobra, y cómo lo ve cada uno.

- Formato: 1920×1080, 30 fps, H.264. Duración total: **~5 minutos**.
- Estilo: el de la web ("Transmisión"): fondo noche, Barlow Condensed cursiva
  en mayúsculas, franjas naranja y amarilla. Textos en pantalla **grandes y
  cortos**, en castellano rioplatense, en un cartel abajo a la izquierda.
- Compu: la pantalla entera. Celular: dentro de un marco de teléfono, centrado
  sobre el fondo noche, con el texto al costado.
- Cursor visible (flecha en compu, círculo de dedo en el celular) con un
  círculo en cada clic y escritura a velocidad humana.
- Todo grabado con Playwright desde `scripts/video/` (nunca a mano). Panel y
  página del equipo: **vistas previas con datos de ejemplo** (no hay sesión de
  admin ni links reales). Nada de CBU, tokens ni plata real en pantalla.
- Sonido: música original sintetizada (`scripts/video/sonido.py`), una por parte,
  y efectos sincronizados con cada clic, cartel, tipeo y placa (ver `LEEME.md`).

## Apertura (6 s)

| # | Escena | Duración | En pantalla |
|---|---|---|---|
| 0 | Placa animada | 6 s | **TORNEO SANTANA** · "Cómo funciona todo: del torneo a la plata" |

## Parte A · Lo que ve la gente (≈ 70 s)

| # | Escena | Dónde | Duración | Texto en pantalla |
|---|---|---|---|---|
| A0 | Placa "Lo que ve la gente" | — | 4 s | **LO QUE VE LA GENTE** · "El sitio, en el celular y en la compu" |
| A1 | Portada: cinta de resultados, hero, sponsor "Presentado por", última fecha y tablas; aparece el pop-up del sponsor | compu | 14 s | "La portada: resultados, campeones y el sponsor" → "El sponsor aparece como tarjeta, y en un pop-up" |
| A2 | "Arranca el sábado 9 de enero": próximas jornadas con la etiqueta Masculino / Femenino | compu | 7 s | "Cuando arranca una temporada: las próximas jornadas, solas" |
| A3 | Tablas: selector de dos niveles (Clasificación → Zona 2 → Copa de Oro) | compu | 12 s | "Tablas: primero el torneo, después la zona" |
| A4 | Llaves de Copa de Plata | compu | 8 s | "Las llaves de los playoffs" |
| A5 | Fixture, fecha por fecha, con filtro por torneo | celular | 11 s | "El fixture, fecha por fecha" |
| A6 | Ficha de un equipo: plantel y resultados | celular | 9 s | "Cada equipo tiene su página" |
| A7 | Tienda: elegir talle y sumar al carrito | celular | 9 s | "La tienda: se pide por WhatsApp" |

## Parte B · Lo que ve el organizador (≈ 170 s)

| # | Escena | Dónde | Duración | Texto en pantalla |
|---|---|---|---|---|
| B0 | Placa "Lo que ve el organizador" | — | 4 s | **LO QUE VE EL ORGANIZADOR** · "El panel: /admin" |
| B1 | Login: mail y contraseña | compu | 8 s | "Entrás con tu mail y tu contraseña" |
| B2 | Crear "Verano Masculino 2027": grupo nuevo, categoría Masculino, sábado y domingo semana por medio; se ven los próximos días | compu | 26 s | "Nuevo torneo: nombre y categoría" → "Días: sábado y domingo, semana por medio" → "Abajo ves los próximos días de juego" |
| B3 | Inscribir un equipo y generar el fixture: cada fecha trae su día | compu | 22 s | "Sumás los equipos" → "Generás el fixture: cada fecha ya trae su día" |
| B4 | Cargar un resultado desde el celular: elegir los sets y el MVP; "✓ Guardado"; la tabla de abajo | celular | 18 s | "El domingo, desde el celular" → "Elegís los sets: se guarda solo" → "La tabla se recalcula sola" |
| B5 | Armar copas (ORO / PLATA) y la pantalla Playoffs (llave y "Terminado: campeón") | compu | 20 s | "Con un toque se arman las copas" → "Playoffs: la llave se arma con la tabla" |
| B6 | Una sanción | compu | 12 s | "Una sanción: la tabla descuenta sola" |
| B7 | Generar las cuotas y mandar el link por WhatsApp | compu | 20 s | "Generás la cuota de la fecha para todos" → "Le mandás a cada equipo su link por WhatsApp" |
| B8 | Bandeja de comprobantes: aprobar uno, rechazar otro con motivo | compu | 22 s | "Llegan los comprobantes" → "Aprobás: el pago se aplica solo" → "Rechazás con un motivo: el equipo lo ve" |
| B9 | Sponsors (tarjeta y pop-up) y Textos del sitio | compu | 18 s | "Sponsors: así se ven en la web" → "Los textos de la web, sin programar" |

## Parte C · Lo que ve cada equipo (≈ 45 s)

| # | Escena | Dónde | Duración | Texto en pantalla |
|---|---|---|---|---|
| C0 | Placa "Lo que ve cada equipo" | — | 4 s | **LO QUE VE CADA EQUIPO** · "Su link privado, en el celular" |
| C1 | Le llega el link por WhatsApp (burbuja de chat) | celular | 5 s | "Al capitán le llega su link" |
| C2 | Ve cuánto debe y qué cuotas | celular | 7 s | "Ve cuánto debe, cuota por cuota" |
| C3 | Transferencia: copia el alias | celular | 7 s | "Copia los datos para transferir" |
| C4 | Sube la foto del comprobante → "En revisión" | celular | 12 s | "Sube la foto del comprobante" → "Queda en revisión" |
| C5 | Después: "Aprobado" y el saldo baja | celular | 7 s | "Cuando lo aprobás, lo ve al toque" |

## Cierre (≈ 20 s)

Animación de pasos que se encienden de a uno, unidos por una franja:
**CREAR TORNEO → FIXTURE CON DÍAS → CARGAR RESULTADOS → LAS TABLAS SE
ACTUALIZAN SOLAS → CUOTAS → LINK AL EQUIPO → COMPROBANTE → APROBAR**, y al
final "Torneo Santana · todo en un solo lugar".

## Archivos

- Clips: `entregables/video/clips/` (no se commitean).
- Final: `entregables/video/torneo-santana-tutorial.mp4` (completo),
  `…-whatsapp.mp4` (< 60 MB), `…-parte-A.mp4`, `…-parte-B.mp4`, `…-parte-C.mp4`.
