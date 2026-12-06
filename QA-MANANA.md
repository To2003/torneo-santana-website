# QA de la mañana · rama `etapa-2`

Para Toto. Lista para verificar a mano lo que se hizo de noche, agrupada por
fase: "hacé esto → tendrías que ver esto".

**Leé primero esto.** Solo tuve la clave anon. Todo lo que **escribe en la base**
con una sesión de admin (guardar resultados, torneos, pagos, sponsors…) **no lo
pude probar contra la base**. Lo revisé con tipos, lint, tests y una vista previa
local de cada pantalla que no guarda nada. Lo que no pude probar está marcado
**[SIN PROBAR]**.

---

## Antes de probar

1. **La rama.** `etapa-2` sale de `claude/charming-archimedes-fduy2k` (la Etapa 1), no de `master`, porque `master` todavía no tiene la Etapa 1. El PR (borrador) es contra `master`, así que incluye las dos etapas.
2. **`seccion_playoffs` está en `false` en la base.** Con esta rama, el sitio ya respeta ese interruptor: las llaves de playoff **no se ven** hasta que lo prendas (Panel → Ajustes → Playoffs, o en la tabla `config`). Producción hoy las muestra. Prendelo antes de comparar.
3. **Tu usuario de admin.**
   - Creá el usuario en Supabase → Authentication → Users (mail y contraseña) y copiá su **User UID**.
   - Vinculalo una vez desde el SQL Editor: `insert into admins (user_id, nombre, rol) values ('<UID>', 'Toto', 'admin');`
   - Después, el resto de la gente se suma desde Panel → Ajustes → Quién entra al panel.
4. **Datos de pago.** Panel → Pagos y gastos → Datos de pago: alias, CBU, titular, dónde y cuándo en efectivo, WhatsApp.
5. **Un equipo de prueba.** Para probar plata y la página del capitán sin tocar equipos reales:
   - creá un torneo oculto (no visible) con un equipo de prueba;
   - generale una cuota;
   - creá su link en Pagos → Links.
6. **Variables en Vercel.** Ya están para Preview. Opcional: `NEXT_PUBLIC_SITE_URL` si hay dominio propio (se usa en Open Graph).

---

## Supuestos del esquema (verificar primero)

`12-etapa2.sql` no estaba en el repo. Saqué nombres y columnas de la API con
lecturas (`docs/esquema-etapa2.md`). Lo que **no** se puede ver con anon lo asumí,
y está todo en un solo archivo, `lib/plata/esquema.ts`, salvo lo que aclaro:

| Supuesto | Dónde | Cómo verificar |
|---|---|---|
| `metodo` vale `transferencia` / `efectivo` | `lib/plata/esquema.ts` | Registrar un pago; si la base lo rechaza, el panel dice "Algún valor no es válido" |
| `estado` de comprobante: `pendiente` / `aprobado` / `rechazado` (se lee tolerante) | idem | Aprobar y rechazar uno de prueba |
| `p_archivo` va **sin** el bucket adelante: `<token>/<uuid>.<ext>` | `components/capitan/cuenta-equipo.tsx` | Subir un comprobante desde el link de prueba |
| `cuenta_por_token` devuelve un resumen tipo `v_cuenta_equipos` **o** un renglón por cargo | `normalizarCuenta` | Abrir el link de prueba: tiene que verse el saldo; si sale "Al día" debiendo, mandame `select * from cuenta_por_token('<token>')` |
| `datos_pago_por_token` devuelve el JSON de `config_privada.datos_pago` | `normalizarDatosPago` | Que el modal de Transferencia muestre alias y CBU |
| `generar_cargos(p_concepto)` es el **id** del concepto | `app/admin/(panel)/pagos/acciones.ts` | Generar una cuota |
| Reabrir una fecha la deja en `estado = 'abierta'` (en la base solo vi `cerrada`) | `app/admin/(panel)/fecha/acciones.ts` | Cerrar y reabrir una fecha |
| El rol `resultados` puede leer su propia fila de `admins` (si no, solo entra si `es_admin()` le da true) | `lib/admin/servidor.ts` | Entrar con un usuario "Solo resultados" |
| Políticas de Storage: admin sube a `escudos`, `productos`, `sponsors`, `instagram` y a `comprobantes/gastos/`; anon sube a `comprobantes/<token>/` | — | Subir un escudo, un logo y un comprobante |

---

## F0 · Cierre de Etapa 1

- Abrí la portada → la tarjeta de **Sanciones** muestra Old Fashion −1 pt (sale de la tabla `sanciones`, la más nueva primero).
- En `config`, poné `seccion_tienda = false` → `/tienda` dice "Tienda cerrada temporalmente". Volvé a ponerlo en `true`.
- El sitio se refresca solo cada 60 s (antes 20 s), y no pide datos con la pestaña en segundo plano.
- Del Google Sheet solo se leen **Instagram y la tienda**, y solo mientras `fuente_*` = `"sheet"`.

## F1 · Cimientos del panel

- Abrí `/admin` sin sesión → te manda a `/admin/login` (probado).
- Login con datos falsos → "El mail o la contraseña no coinciden." (probado).
- **[SIN PROBAR]** Login con tu usuario → entra a Carga de fecha. Con un usuario de Supabase que no esté en `admins` → "Tu usuario existe pero no tiene acceso al panel…" y queda deslogueado.
- **[SIN PROBAR]** Usuario "Solo resultados" → ve solo Carga de fecha; si escribe `/admin/pagos` a mano, vuelve a Carga de fecha.
- Cabeceras de `/admin` y `/equipo/…`: `X-Robots-Tag: noindex, nofollow` y `Referrer-Policy: no-referrer` (probado con curl). Además `robots.txt` excluye esas rutas.

## F2 · Carga de fecha (en el celular)

- **[SIN PROBAR guardando]** Abrí Carga de fecha en el celular:
  - arranca en la próxima fecha con partidos sin cargar;
  - elegí 2 y 1 → "✓ Guardado", y la tabla de abajo cambia;
  - 1 y 1 → mensaje en rojo, no guarda;
  - el MVP ofrece solo los dos planteles.
- **[SIN PROBAR]** Fecha cerrada → "Corregir" pide confirmación y avisa que cambia la tabla.
- **[SIN PROBAR]** "Cerrar fecha" con partidos sin cargar → avisa cuántos faltan.
- **[SIN PROBAR]** Al guardar, el sitio público muestra el cambio enseguida (sin esperar los 60 s).
- Probado en la vista previa: diseño en el celular, validaciones, "Corregir" en fechas cerradas, desplegables de sets (0 a 3 en playoff).

## F3 · Torneos y fixture

- Tests del generador: `pnpm test` (54 en total). Cubren pares únicos, nadie dos veces por fecha, libre que rota parejo, copa sin cruces de la misma zona, 4/5/6/7/8/15 equipos y playoff.
- **[SIN PROBAR guardando]** En el torneo oculto de prueba:
  - Nuevo torneo → Equipos → sumar 5 equipos con zona "-" → Fixture → Generar → Liga → Ver cómo queda: 5 fechas, un libre por fecha, cada equipo libre una vez.
  - Mover un partido de fecha y guardar.
  - Volver a Fixture → Editar el actual → cambiar un horario → guardar.
- **[SIN PROBAR]** Generar sobre un torneo que ya tiene fechas → pide escribir el nombre del torneo.
- **[SIN PROBAR]** Armar copas: crea inscripciones con zona "-" y copia planteles. **Decisión:** el spec decía "conservando la zona", pero las copas de 2026 están con "-" en `inscripciones` y `plantel`, y `v_posiciones` arma una tabla por zona. El generador de copa toma la zona de la clasificación de la que hereda.
- **[SIN PROBAR]** Campeones → guardar → la estrella aparece en el sitio.

## F4 · Equipos, lista de buena fe, sanciones

- **[SIN PROBAR]** Editar un equipo y subir un escudo → se guarda `escudos/<nombre>-<marca>.jpg` y se ve en el sitio.
- **[SIN PROBAR]** Lista de buena fe → "+ equipo" en alguien que ya está en la zona 1 → solo ofrece equipos de la zona 2. Forzar el caso, por ejemplo cargando lo mismo en otra pestaña → "Ya está en <equipo>, que es de la misma zona".
- Búsqueda sin acentos ("martinez" encuentra "Martínez Voley"): probado en la vista previa.
- **[SIN PROBAR]** Sanción con puntos → aviso de que viaja a la copa; la tabla descuenta al toque.

## F5 · Plata y página del capitán

- Link con token inventado (`/equipo/loquesea123`) → 404 genérico en castellano, igual que cualquier otra página que no existe (probado).
- **[SIN PROBAR]** Link real del equipo de prueba:
  - saldo, cuotas y "Mis comprobantes";
  - Transferencia muestra los datos o "Consultá a la organización" si falta alguno;
  - subir foto → "Comprobante enviado. Queda en revisión." y aparece en la lista sin recargar;
  - con 5 pendientes, el botón queda deshabilitado y el mensaje lo explica.
- **[SIN PROBAR]** Panel → Pagos y gastos → Comprobantes:
  - Ver (URL firmada de 60 s);
  - Aprobar (sin marcar cuotas → se aplica a las más viejas);
  - Rechazar con motivo → el capitán ve el motivo.
- **[SIN PROBAR]** Registrar pago en efectivo, generar cuotas (no se duplican), conceptos, gasto con comprobante, inventario.
- **[SIN PROBAR]** Links → Crear, WhatsApp (abre wa.me con el texto), Cambiar (el link viejo pasa a dar 404).
- Probado en la vista previa con datos de ejemplo: diseño en el celular y modales.

## F6 · Sponsors, tienda, Instagram, palmarés, ajustes

- Sin sponsors activos, el sitio no muestra ningún espacio ni título vacío (probado).
- **[SIN PROBAR]** Cargar un sponsor de cada nivel con logo y publicarlo:
  - VIP → franja "Presentado por" bajo el hero;
  - banner → entre secciones (uno o dos apilados; con tres o más, rotan);
  - tira → al pie.
  Un clic suma en "clics" (`v_sponsor_stats`).
- **[SIN PROBAR]** Pop-up: prenderlo → aparece abajo a los 2,5 s, se cierra con × o Escape, no vuelve hasta pasadas `frecuencia_horas`. No aparece en `/admin` ni en `/equipo`.
- Estrellas: Furiosos (Copa de Oro) y The Muertos (Copa de Plata) tienen estrella en tablas, grilla y ficha (probado). Con `seccion_palmares = false` desaparecen.
- **[SIN PROBAR]** Tienda e Instagram: cargar productos y posteos con imagen. **No cambié `fuente_tienda` ni `fuente_instagram`**: siguen en `"sheet"`. Cuando esté completo, Ajustes → "Pasar a la base".
- **[SIN PROBAR]** Ajustes: interruptores, horario de las fechas (se ve en la portada), ascensos y descensos (solo se guarda), puntaje por torneo, quién entra.

## F7 · Mejoras visuales

- Comparar `docs/visual/antes-*.jpg` con `docs/visual/despues-*.jpg`.
- Portada: banda con cifras animadas, campeones (o próxima fecha cuando haya), líderes y últimos resultados.
- Movimiento: aparición al scrollear y transición de pestañas. Con "Reducir movimiento" activado en el sistema, nada se mueve.
- `/tablas`: Tab entra a la pestaña elegida y las flechas cambian de pestaña.
- Compartir el link del sitio por WhatsApp → imagen con "Campeones: Furiosos (Copa de Oro) · The Muertos (Copa de Plata)".
- **No medido:** LCP y CLS con Lighthouse (no lo corrí). No se agregó ninguna librería de animación.

## F8 · Seguridad

- Sin `service_role` ni claves en el repo; `.env*` ignorado salvo `.env.example`; nada de plata se lee fuera del panel; sin `select *` a tablas privadas.
- `/admin/vista-previa/*` y `/equipo/vista-previa`: **solo** responden con `ADMIN_VISTA_PREVIA=1` en el servidor. En Vercel no la pongas: dan 404 (probado sin la variable).

---

## Pendientes que necesitan una decisión tuya

- **Contadores de MVPs:** el sitio nuevo cuenta por `mvp_id` (83 en total); el actual contaba por texto (58).
- **Sanción de Old Fashion:** tiene `jugador_id = null`; el Sheet la atribuía a Esteban.
- **Textos fijos de la portada** (`lib/mock-data.ts`, ya estaban así):
  - las fechas dicen "15 de Agosto 2026 - Diciembre a confirmar";
  - una regla dice "Se otorgan 4 puntos por victoria", cuando el puntaje real es 6/4/2/1.
  No los toqué porque son contenido.
- **`productos`** no tiene columna de agotado ni de stock, así que la tienda no puede mostrar "agotado".
