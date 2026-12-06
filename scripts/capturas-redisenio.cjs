// Capturas del rediseño "Transmisión": cada página pública en compu (1440) y
// celular (390), página completa, en docs/visual/redisenio/<prefijo>-<pagina>-<ancho>.jpg
// Uso: node scripts/capturas-redisenio.cjs http://localhost:3100 antes
//      node scripts/capturas-redisenio.cjs http://localhost:3100 despues portada tablas
const { chromium } = require('playwright')
const fs = require('fs')

const [base, prefijo = 'despues', ...solo] = process.argv.slice(2)
const PAGINAS = {
  portada: '/',
  tablas: '/tablas',
  fixture: '/fixture',
  equipos: '/equipos',
  equipo: '/equipos/furiosos',
  tienda: '/tienda',
  capitan: '/equipo/vista-previa',
  '404': '/no-existe',
  'tienda-ejemplo': '/admin/vista-previa/tienda-sitio',
}
const ANCHOS = { compu: { width: 1440, height: 900 }, celular: { width: 390, height: 844 } }

;(async () => {
  fs.mkdirSync('docs/visual/redisenio', { recursive: true })
  const browser = await chromium.launch()
  for (const [nombre, ruta] of Object.entries(PAGINAS)) {
    if (solo.length && !solo.includes(nombre)) continue
    for (const [ancho, viewport] of Object.entries(ANCHOS)) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' })
      const errores = []
      page.on('pageerror', e => errores.push(String(e).slice(0, 160)))
      // El pop-up del sponsor tapa la página: se marca como ya visto
      await page.addInitScript(() => { try { localStorage.setItem('torneo-santana-popup-sponsor', String(Date.now())) } catch {} })
      await page.goto(base + ruta, { waitUntil: 'networkidle', timeout: 90000 })
      // En la captura de página completa, el encabezado fijo aparecería en el medio
      await page.addStyleTag({ content: '.tv-head{position:static!important}' })
      // Recorre la página para que carguen las imágenes diferidas (escudos)
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)) } window.scrollTo(0, 0) })
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(500)
      const archivo = `docs/visual/redisenio/${prefijo}-${nombre}-${ancho}.jpg`
      await page.screenshot({ path: archivo, fullPage: true, type: 'jpeg', quality: 70 })
      const scrollX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
      console.log(`${archivo}${scrollX ? '  ¡SCROLL HORIZONTAL DE PÁGINA!' : ''}${errores.length ? '  errores: ' + errores.join(' | ') : ''}`)
      await page.close()
    }
  }
  await browser.close()
})()
