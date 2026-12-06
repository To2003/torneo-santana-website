// Monta el video tutorial con ffmpeg a partir de los clips de grabar.cjs.
//   node scripts/video/montar.cjs
// Salida en entregables/video/:
//   torneo-santana-tutorial.mp4            completo, 1920×1080, 30 fps, H.264
//   torneo-santana-tutorial-whatsapp.mp4   el mismo, comprimido a < 60 MB
//   torneo-santana-tutorial-parte-A.mp4    (apertura + A), -parte-B, -parte-C (C + cierre)
// Sonido: scripts/video/sonido.py arma la banda (música original sintetizada
// + efectos en cada clic, cartel, tipeo, placa…) con los eventos que anotó la
// grabación. Si existe docs/video/musica.mp3, se usa ese tema de fondo en lugar
// de la música sintetizada (los efectos quedan). Ver docs/video/LEEME.md.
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
const PYTHON = process.env.PYTHON || 'python3'
const SONIDO = path.join(NORM, 'sonido.wav')
const FADE = 0.3
// Lo que tarda en verse en el video algo que la escena hizo (pintar el cuadro
// + la captura): medido con el anillo del clic, ~0,07 s. Se suma a los eventos
// para que el sonido no se adelante a la imagen.
const LATENCIA = 0.07

const ff = args => execFileSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' })
const duracion = f => Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim())

fs.mkdirSync(NORM, { recursive: true })

// Segundos del .webm en los que aparece el cuadrado magenta de sincronía
// (ver Escena.marca en lib.cjs): devuelve el comienzo de cada aparición.
function marcas(webm) {
  const salida = execFileSync(FFPROBE, ['-v', 'error', '-f', 'lavfi', '-i', `movie=${webm.replace(/([:\\'])/g, '\\$1')},crop=12:12:6:6,signalstats`,
    '-show_entries', 'frame=pts_time:frame_tags=lavfi.signalstats.UAVG,lavfi.signalstats.VAVG', '-of', 'csv=p=0'], { maxBuffer: 1 << 26 }).toString()
  const veces = []
  let antes = false
  for (const fila of salida.trim().split('\n')) {
    const [t, u, v] = fila.split(',').map(Number)
    const magenta = u > 190 && v > 200
    if (magenta && !antes) veces.push(t)
    antes = magenta
  }
  return veces
}

// 1. Cada clip: sin la carga inicial, 1920×1080, 30 fps, con fundido de entrada y salida
const normalizados = []
for (const e of ESCENAS) {
  const webm = path.join(CLIPS, `${e.id}.webm`)
  const meta = JSON.parse(fs.readFileSync(path.join(CLIPS, `${e.id}.json`), 'utf8'))
  const total = duracion(webm)
  // Del reloj de la escena al tiempo del .webm, con las dos marcas
  const m = marcas(webm)
  let aVideo = t => t - (meta.v0 || 0)
  if (meta.marcaInicio != null && m.length >= 2) {
    const [m1, m2] = [m[0], m[m.length - 1]]
    const ritmo = (m2 - m1) / (meta.marcaFin - meta.marcaInicio)
    aVideo = t => m1 + (t - meta.marcaInicio) * ritmo
    if (Math.abs(ritmo - 1) > 0.03) console.log(`  ${e.id}: el video corre a ${ritmo.toFixed(3)}× del reloj`)
  } else {
    console.log(`  ${e.id}: sin marcas de sincronía (${m.length}); se usa el reloj`)
  }
  const inicio = Math.min(aVideo(meta.inicio), total - 1)
  const fin = Math.min(total, aVideo(meta.fin)) - 0.08 // antes de la marca del final
  const largo = Math.max(1, fin - inicio)
  const mp4 = path.join(NORM, `${e.id}.mp4`)
  const vf = [
    'scale=1920:1080:force_original_aspect_ratio=decrease', 'pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x0d2340', 'fps=30', 'format=yuv420p',
    `fade=t=in:st=0:d=${FADE}`, `fade=t=out:st=${(largo - FADE).toFixed(2)}:d=${FADE}`,
  ].join(',')
  // Si el clip ya está normalizado con los mismos parámetros, no se recodifica
  const args = ['-ss', inicio.toFixed(2), '-t', largo.toFixed(2), '-i', webm, '-vf', vf, '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-r', '30', mp4]
  const firma = JSON.stringify([args, fs.statSync(webm).mtimeMs])
  const archivoFirma = mp4.replace(/\.mp4$/, '.firma')
  if (!fs.existsSync(mp4) || !fs.existsSync(archivoFirma) || fs.readFileSync(archivoFirma, 'utf8') !== firma) {
    ff(args)
    fs.writeFileSync(archivoFirma, firma)
  }
  // Eventos para el sonido, en segundos desde el comienzo de este clip
  const ini = Number(inicio.toFixed(2))
  const eventos = (meta.eventos || []).map(ev => ({
    ...ev, t: aVideo(ev.t) + LATENCIA - ini, ...(ev.desde != null ? { desde: aVideo(ev.desde) + LATENCIA - ini } : {}),
  })).filter(ev => ev.t >= -0.4 && ev.t <= largo + 0.1)
  normalizados.push({ ...e, mp4, largo: duracion(mp4), eventos })
  console.log(`clip ${e.id}: ${largo.toFixed(1)} s`)
}

// 2. La línea de tiempo del video completo y la banda de sonido
let desde = 0
const linea = { duracion: 0, clips: [], eventos: [] }
normalizados.forEach((c, i) => {
  c.desde = desde
  linea.clips.push({ id: c.id, parte: c.parte, desde, largo: c.largo })
  for (const ev of c.eventos) {
    linea.eventos.push({ ...ev, parte: c.parte, clip: c.id, t: +(desde + ev.t).toFixed(3),
      ...(ev.desde != null ? { desde: +(desde + ev.desde).toFixed(3) } : {}) })
  }
  // Un soplido suave en los cortes entre escenas (las placas ya traen el suyo)
  if (i > 0 && !c.placa) linea.eventos.push({ tipo: 'corte', t: +desde.toFixed(3), parte: c.parte })
  desde += c.largo
})
linea.duracion = +desde.toFixed(3)
fs.writeFileSync(path.join(NORM, 'linea.json'), JSON.stringify(linea, null, 1))
const conMusicaPropia = fs.existsSync(MUSICA)
execFileSync(PYTHON, [path.join(__dirname, 'sonido.py'), path.join(NORM, 'linea.json'), SONIDO, ...(conMusicaPropia ? ['--solo-efectos'] : [])], { stdio: 'inherit' })

// 3. Concatenar (todos tienen el mismo formato) y sumarle su tramo de sonido
function unir(lista, destino) {
  const txt = destino.replace(/\.mp4$/, '.txt')
  fs.writeFileSync(txt, lista.map(c => `file '${c.mp4.replace(/'/g, "'\\''")}'`).join('\n'))
  const sinAudio = destino.replace(/\.mp4$/, '.sin-sonido.mp4')
  ff(['-f', 'concat', '-safe', '0', '-i', txt, '-c', 'copy', '-movflags', '+faststart', sinAudio])
  fs.rmSync(txt)
  const d = duracion(sinAudio)
  const a = lista[0].desde
  const parcial = a > 0.01 || d < linea.duracion - 0.5
  // Las partes sueltas: fundido corto al entrar y más largo al salir
  // (el pasa bajos de 15,5 kHz evita que la compresión AAC pase los picos de 0 dB)
  const fundidos = (parcial ? `afade=t=in:st=0:d=0.3,afade=t=out:st=${(d - 1.5).toFixed(2)}:d=1.5,` : '') + 'lowpass=f=15500:p=2'
  const entradas = ['-i', sinAudio, '-ss', a.toFixed(3), '-t', d.toFixed(3), '-i', SONIDO]
  let filtro = `[1:a]${fundidos}[a]`
  if (conMusicaPropia) {
    entradas.push('-stream_loop', '-1', '-i', MUSICA)
    filtro = `[2:a]volume=0.18,afade=t=in:st=0:d=2,afade=t=out:st=${(d - 3).toFixed(2)}:d=3,atrim=0:${d.toFixed(3)}[m];` +
      `[1:a][m]amix=inputs=2:normalize=0:duration=first,${fundidos}[a]`
  }
  ff([...entradas, '-filter_complex', filtro, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
    '-t', d.toFixed(3), '-movflags', '+faststart', destino])
  fs.rmSync(sinAudio)
  console.log(`${path.relative(RAIZ, destino)}: ${duracion(destino).toFixed(1)} s, ${(fs.statSync(destino).size / 1e6).toFixed(1)} MB`)
  return destino
}

const completo = unir(normalizados, path.join(SALIDA, 'torneo-santana-tutorial.mp4'))
unir(normalizados.filter(c => c.parte === '0' || c.parte === 'A'), path.join(SALIDA, 'torneo-santana-tutorial-parte-A.mp4'))
unir(normalizados.filter(c => c.parte === 'B'), path.join(SALIDA, 'torneo-santana-tutorial-parte-B.mp4'))
unir(normalizados.filter(c => c.parte === 'C' || c.parte === 'Z'), path.join(SALIDA, 'torneo-santana-tutorial-parte-C.mp4'))

// 4. Versión para WhatsApp: < 60 MB (objetivo 50 MB), en dos pasadas
const d = duracion(completo)
const conAudio = true
// Objetivo: la mitad del completo (y nunca más de 50 MB), siempre < 60 MB
const objetivoMB = Math.min(50, (fs.statSync(completo).size / 1e6) * 0.5)
const kbps = Math.max(500, Math.floor((objetivoMB * 8 * 1000) / d) - (conAudio ? 128 : 0))
const wsp = path.join(SALIDA, 'torneo-santana-tutorial-whatsapp.mp4')
const log = path.join(NORM, 'pasada')
ff(['-i', completo, '-c:v', 'libx264', '-preset', 'slow', '-b:v', `${kbps}k`, '-pass', '1', '-passlogfile', log, '-an', '-f', 'mp4', '/dev/null'])
ff(['-i', completo, '-c:v', 'libx264', '-preset', 'slow', '-b:v', `${kbps}k`, '-pass', '2', '-passlogfile', log,
  ...(conAudio ? ['-c:a', 'aac', '-b:a', '128k'] : ['-an']), '-movflags', '+faststart', wsp])
console.log(`${path.relative(RAIZ, wsp)}: ${(fs.statSync(wsp).size / 1e6).toFixed(1)} MB (${kbps} kbps de video)`)
