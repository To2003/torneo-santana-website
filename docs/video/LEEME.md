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

## Música

El video se entregó **sin música**: no había un tema con licencia para usar.
Para sumarla, poné el archivo en `docs/video/musica.mp3` y volvé a correr
`node scripts/video/montar.cjs` (la agrega sola, a volumen bajo, con fundido
de entrada de 2 s y de salida de 3 s, a todos los archivos).

O, sobre un video ya terminado, con este comando (cambiá `ENTRADA`, y `284`
por la duración en segundos del video menos 3):

```bash
ffmpeg -i ENTRADA.mp4 -stream_loop -1 -i docs/video/musica.mp3 -filter_complex "[1:a]volume=0.18,afade=t=in:st=0:d=2,afade=t=out:st=284:d=3[m]" -map 0:v -map "[m]" -c:v copy -c:a aac -b:a 160k -shortest -movflags +faststart SALIDA-con-musica.mp4
```

La duración se ve con:

```bash
ffprobe -v error -show_entries format=duration -of csv=p=0 ENTRADA.mp4
```

Usá solo música con licencia libre o comprada (por ejemplo, la biblioteca de
audio de YouTube); si no, WhatsApp, Instagram o YouTube pueden silenciar el video.
