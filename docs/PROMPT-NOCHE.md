Vas a trabajar toda la noche sin supervisión, de corrido, hasta dejar la Etapa 2 terminada. Nadie te va a contestar hasta la mañana.

Antes de tocar nada, leé completos, en este orden:
1. `SPEC-NOCHE.md` (manda sobre lo demás)
2. `SPEC.md`
3. `NOTAS.md` si existe (si existe, retomá desde "Próximo paso")
4. `docs/prototipo-admin.html` y `docs/prototipo-pagos.html` (abrilos: son la UX decidida)

Qué tenés que dejar hecho: cierre de la Etapa 1, el panel /admin completo, pagos con comprobantes (sin Mercado Pago), sponsors configurables desde el admin, todo el resto de la Etapa 2, y mejoras visuales del sitio público manteniendo la paleta y la identidad. Las fases están en SPEC-NOCHE.md, de F0 a F8. Seguilas en orden.

Reglas que no se rompen:
- Trabajá en la rama `etapa-2`. Nunca mergees ni pushees a master ni hagas deploy a producción.
- Pusheá una vez por fase (Vercel Hobby tiene tope diario de deploys). Commits chicos y frecuentes.
- Solo tenés la clave anon. Nada de service_role, nada de desactivar RLS, no tocar el Google Sheets. Si necesitás un cambio de esquema, escribí el SQL en `docs/pedidos-sql.md`, marcalo bloqueado y seguí.
- No hagas preguntas. Decidí, anotalo en NOTAS.md y seguí. Si algo te bloquea, anotalo y pasá a la siguiente tarea.
- Actualizá NOTAS.md después de cada tarea (Ahora / Próximo paso / Hecho / Decisiones / Bloqueado). Si se corta el cupo, el estado tiene que estar en el repo.
- Antes de cerrar cada fase: tsc --noEmit, lint, test, build, y abrir las rutas tocadas. No digas "listo" sin haber leído la salida.

Si se te acaba el cupo y esperás al reinicio, al volver leé NOTAS.md y seguí por "Próximo paso".

Al terminar: MANUAL-ADMIN.md, QA-MANANA.md, NOTAS.md al día, rama pusheada y PR en borrador si hay gh. Mañana lo voy a revisar, así que sé honesto con lo que no pudiste probar.
