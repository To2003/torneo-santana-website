// Saca capturas de una ruta en celular y/o escritorio y reporta errores.
// Uso: node scripts/capturar.cjs <url> <salida-sin-extension> [movil|escritorio|ambos]
const { chromium, devices } = require('playwright')
const [url, salida, modo = 'ambos'] = process.argv.slice(2)

;(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {})
  const variantes = []
  if (modo !== 'escritorio') variantes.push(['movil', { ...devices['iPhone 13'] }])
  if (modo !== 'movil') variantes.push(['escritorio', { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 }])
  for (const [nombre, opciones] of variantes) {
    const context = await browser.newContext({ ...opciones, ignoreHTTPSErrors: true })
    const page = await context.newPage()
    const errores = []
    page.on('pageerror', e => errores.push(String(e).slice(0, 200)))
    page.on('console', m => { if (m.type() === 'error' && !/_vercel|drive\.google|Failed to load resource/.test(m.text())) errores.push(m.text().slice(0, 200)) })
    const r = await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(400)
    await page.screenshot({ path: `${salida}-${nombre}.png`, fullPage: true })
    console.log(`${nombre}: HTTP ${r.status()} errores: ${errores.length ? errores.join(' | ') : 'ninguno'}`)
    await context.close()
  }
  await browser.close()
})()
