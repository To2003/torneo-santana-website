# Video tutorial: cómo se arma

El guion está en `GUION.md`. Los scripts están en `scripts/video/`.
Los videos terminados quedan en `entregables/video/` (no se suben al repo).

## 1. Levantar el sitio con las vistas previas

```bash
pnpm build
```

```bash
ADMIN_VISTA_PREVIA=1 pnpm start -p 3100
```

Las escenas del panel y de la página del equipo usan `/admin/vista-previa/*` y
`/equipo/vista-previa`: datos de ejemplo, nada se guarda en la base y no
aparecen CBU, tokens ni plata real.

## 2. Grabar las escenas

```bash
node scripts/video/grabar.cjs
```

Para regrabar solo algunas, pasá el principio del nombre (ver `scripts/video/escenas.cjs`):

```bash
node scripts/video/grabar.cjs B2 C4
```

Los clips crudos (`.webm`) quedan en `entregables/video/clips/`.

## 3. Montar

```bash
node scripts/video/montar.cjs
```

Sale:

- `entregables/video/torneo-santana-tutorial.mp4`: completo, 1920×1080, 30 fps, H.264
- `entregables/video/torneo-santana-tutorial-whatsapp.mp4`: el mismo, comprimido (< 60 MB)
- `entregables/video/torneo-santana-tutorial-parte-A.mp4`, `-parte-B.mp4`, `-parte-C.mp4`: una parte por archivo

Usa el `ffmpeg` del sistema. Si no está, se puede usar `ffmpeg-static` instalado
en una carpeta aparte (no como dependencia del sitio) y pasarlo por variable:
`FFMPEG=/ruta/a/ffmpeg FFPROBE=/ruta/a/ffprobe node scripts/video/montar.cjs`.

## Sonido

La banda de sonido la hace `scripts/video/sonido.py` (Python 3 + numpy, nada
más) y `montar.cjs` la llama sola. Es **original, sintetizada desde cero**: no
usa samples ni temas de nadie, así que no hay problema de derechos en
WhatsApp, Instagram o YouTube.

- **Música de fondo**, estilo transmisión deportiva: La menor (Am–F–C–G),
  114,3 BPM. Ese tempo hace que los 8 pasos del cierre, que se encienden cada
  1,05 s, caigan justo en el compás. Cada parte arranca con un golpe justo
  cuando sube el título de su placa:
  - apertura y parte A: arriba, con la batería completa
  - parte B (el panel, mucho para leer): más liviana y más baja
  - parte C: intermedia
  - cierre: crece con cada paso, se corta y remata con "Torneo Santana"
- **Efectos**, en el momento exacto en que pasa cada cosa: clic suave en cada
  clic del cursor, teclas al escribir, un soplido cuando entra un cartel,
  aire en los scrolls, la franja y el golpe de cada placa, dos notas que suben
  cuando algo se guarda (o bajan cuando se rechaza), la burbuja del mensaje y
  una nota por cada paso del cierre.

Para que los sonidos caigan en su lugar, cada escena anota sus eventos
(`Escena.evento` en `lib.cjs`) y muestra un cuadradito magenta al empezar y
al terminar (`Escena.marca`). `montar.cjs` lo busca en el `.webm`, porque
Playwright empieza a grabar con el primer cuadro pintado y no cuando se abre
la página, y con eso pasa los eventos al tiempo del video. Los cuadraditos
quedan afuera del corte. La línea de tiempo queda en
`entregables/video/clips/normalizados/linea.json`.

Para retocar el sonido sin regrabar, cambiá `sonido.py` y volvé a correr
`node scripts/video/montar.cjs`.

### Con un tema propio

Si ponés un tema con licencia en `docs/video/musica.mp3`, `montar.cjs` lo usa
de fondo en lugar de la música sintetizada (volumen bajo, fundido de 2 s al
entrar y de 3 s al salir) y deja los efectos.
