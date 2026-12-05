// Graba las escenas del video tutorial (scripts/video/escenas.cjs).
// Necesita el sitio corriendo con las vistas previas:
//   ADMIN_VISTA_PREVIA=1 pnpm start -p 3100
//   node scripts/video/grabar.cjs              (todas)
//   node scripts/video/grabar.cjs A3 B2        (solo las que empiezan así)
const fs = require('fs')
const path = require('path')
const { navegador, DIR_CLIPS, BASE } = require('./lib.cjs')
const { ESCENAS } = require('./escenas.cjs')

// Una foto de comprobante INVENTADA para la escena de subir (sin datos reales)
async function comprobanteDeEjemplo(browser) {
  const destino = path.join(DIR_CLIPS, 'comprobante-ejemplo.png')
  if (fs.existsSync(destino)) return
  const p = await browser.newPage({ viewport: { width: 600, height: 900 } })
  await p.setContent(`<body style="margin:0;font-family:Arial;background:#f4f6fb;display:grid;place-items:center;height:100vh">
    <div style="width:480px;background:#fff;border-radius:16px;padding:40px;box-shadow:0 8px 24px rgba(0,0,0,.1);text-align:center">
      <div style="font-size:22px;color:#2f8f5b;font-weight:700">✓ Transferencia enviada</div>
      <div style="font-size:56px;font-weight:800;margin:24px 0">$ 25.000</div>
      <div style="color:#555;font-size:18px;line-height:1.8">Para: Organización (ejemplo)<br>Alias: ejemplo.alias<br>Concepto: Equipo de ejemplo · Fecha 10<br>Comprobante de EJEMPLO</div>
    </div></body>`)
  fs.mkdirSync(DIR_CLIPS, { recursive: true })
  await p.screenshot({ path: destino })
  await p.close()
}

;(async () => {
  const filtros = process.argv.slice(2)
  const lista = ESCENAS.filter(e => !filtros.length || filtros.some(f => e.id.startsWith(f)))
  // El sitio tiene que estar arriba
  const r = await fetch(BASE).catch(() => null)
  if (!r || !r.ok) { console.error(`No responde ${BASE}: levantá el sitio con ADMIN_VISTA_PREVIA=1`); process.exit(1) }

  const browser = await navegador()
  await comprobanteDeEjemplo(browser)
  let fallas = 0
  for (const escena of lista) {
    for (let intento = 1; intento <= 2; intento++) {
      const t = Date.now()
      try {
        const archivo = await escena.grabar(browser)
        const meta = JSON.parse(fs.readFileSync(archivo.replace(/\.webm$/, '.json'), 'utf8'))
        console.log(`OK  ${escena.id}: ${(meta.fin - meta.inicio).toFixed(1)} s útiles (${((Date.now() - t) / 1000).toFixed(0)} s grabando)`)
        break
      } catch (err) {
        console.log(`${intento === 1 ? 'REINTENTO' : 'FALLA'} ${escena.id}: ${String(err.message || err).split('\n')[0]}`)
        if (intento === 2) fallas++
      }
    }
  }
  await browser.close()
  // Limpieza de carpetas temporales de grabaciones fallidas
  for (const f of fs.readdirSync(DIR_CLIPS)) if (f.startsWith('.tmp-')) fs.rmSync(path.join(DIR_CLIPS, f), { recursive: true, force: true })
  process.exit(fallas ? 1 : 0)
})()
