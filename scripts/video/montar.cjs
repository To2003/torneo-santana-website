// Monta el video tutorial con ffmpeg a partir de los clips de grabar.cjs.
//   node scripts/video/montar.cjs
// Salida en entregables/video/:
//   torneo-santana-tutorial.mp4            completo, 1920×1080, 30 fps, H.264
//   torneo-santana-tutorial-whatsapp.mp4   el mismo, comprimido a < 60 MB
//   torneo-santana-tutorial-parte-A.mp4    (apertura + A), -parte-B, -parte-C (C + cierre)
// Música: si existe docs/video/musica.mp3, va de fondo con fade de entrada y
// salida y volumen bajo. Si no, el video sale sin sonido (ver docs/video/LEEME.md).
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')
const { ESCENAS } = require('./escenas.cjs')

const RAIZ = path.resolve(__dirname, '../..')
const CLIPS = path.join(RAIZ, 'entregables/video/clips')
const NORM = path.join(CLIPS, 'normalizados')
const SALIDA = path.join(RAIZ, 'entregables/video')
const MUSICA = path.join(RAIZ, 'docs/video/musica.mp3')
const FFMPEG = process.env.FFMPEG || 'ffmpeg'
const FFPROBE = process.env.FFPROBE || 'ffprobe'
const FADE = 0.3

const ff = args => execFileSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' })
const duracion = f => Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim())

fs.mkdirSync(NORM, { recursive: true })

// 1. Cada clip: sin la carga inicial, 1920×1080, 30 fps, con fundido de entrada y salida
const normalizados = []
for (const e of ESCENAS) {
  const webm = path.join(CLIPS, `${e.id}.webm`)
  const meta = JSON.parse(fs.readFileSync(path.join(CLIPS, `${e.id}.json`), 'utf8'))
  const total = duracion(webm)
  const inicio = Math.min(meta.inicio + 0.05, total - 1)
  const fin = Math.min(total, meta.fin) - 0.15 // el último instante suele ser el cierre del contexto
  const largo = Math.max(1, fin - inicio)
  const mp4 = path.join(NORM, `${e.id}.mp4`)
  const vf = [
    'scale=1920:1080:force_original_aspect_ratio=decrease', 'pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x0d2340', 'fps=30', 'format=yuv420p',
    `fade=t=in:st=0:d=${FADE}`, `fade=t=out:st=${(largo - FADE).toFixed(2)}:d=${FADE}`,
  ].join(',')
  ff(['-ss', inicio.toFixed(2), '-t', largo.toFixed(2), '-i', webm, '-vf', vf, '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-r', '30', mp4])
  normalizados.push({ ...e, mp4, largo })
  console.log(`clip ${e.id}: ${largo.toFixed(1)} s`)
}

// 2. Concatenar (todos tienen el mismo formato) y, si hay, sumar la música
function unir(lista, destino) {
  const txt = destino.replace(/\.mp4$/, '.txt')
  fs.writeFileSync(txt, lista.map(c => `file '${c.mp4.replace(/'/g, "'\\''")}'`).join('\n'))
  const sinAudio = destino.replace(/\.mp4$/, '.sin-musica.mp4')
  ff(['-f', 'concat', '-safe', '0', '-i', txt, '-c', 'copy', '-movflags', '+faststart', sinAudio])
  fs.rmSync(txt)
  if (fs.existsSync(MUSICA)) {
    const d = duracion(sinAudio)
    ff(['-i', sinAudio, '-stream_loop', '-1', '-i', MUSICA,
      '-filter_complex', `[1:a]volume=0.18,afade=t=in:st=0:d=2,afade=t=out:st=${(d - 3).toFixed(2)}:d=3[m]`,
      '-map', '0:v', '-map', '[m]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', destino])
    fs.rmSync(sinAudio)
  } else {
    fs.renameSync(sinAudio, destino)
  }
  console.log(`${path.relative(RAIZ, destino)}: ${duracion(destino).toFixed(1)} s, ${(fs.statSync(destino).size / 1e6).toFixed(1)} MB`)
  return destino
}

const completo = unir(normalizados, path.join(SALIDA, 'torneo-santana-tutorial.mp4'))
unir(normalizados.filter(c => c.parte === '0' || c.parte === 'A'), path.join(SALIDA, 'torneo-santana-tutorial-parte-A.mp4'))
unir(normalizados.filter(c => c.parte === 'B'), path.join(SALIDA, 'torneo-santana-tutorial-parte-B.mp4'))
unir(normalizados.filter(c => c.parte === 'C' || c.parte === 'Z'), path.join(SALIDA, 'torneo-santana-tutorial-parte-C.mp4'))

// 3. Versión para WhatsApp: < 60 MB (objetivo 50 MB), en dos pasadas
const d = duracion(completo)
const conAudio = fs.existsSync(MUSICA)
// Objetivo: la mitad del completo (y nunca más de 50 MB), siempre < 60 MB
const objetivoMB = Math.min(50, (fs.statSync(completo).size / 1e6) * 0.5)
const kbps = Math.max(500, Math.floor((objetivoMB * 8 * 1000) / d) - (conAudio ? 96 : 0))
const wsp = path.join(SALIDA, 'torneo-santana-tutorial-whatsapp.mp4')
const log = path.join(NORM, 'pasada')
ff(['-i', completo, '-c:v', 'libx264', '-preset', 'slow', '-b:v', `${kbps}k`, '-pass', '1', '-passlogfile', log, '-an', '-f', 'mp4', '/dev/null'])
ff(['-i', completo, '-c:v', 'libx264', '-preset', 'slow', '-b:v', `${kbps}k`, '-pass', '2', '-passlogfile', log,
  ...(conAudio ? ['-c:a', 'aac', '-b:a', '96k'] : ['-an']), '-movflags', '+faststart', wsp])
console.log(`${path.relative(RAIZ, wsp)}: ${(fs.statSync(wsp).size / 1e6).toFixed(1)} MB (${kbps} kbps de video)`)
