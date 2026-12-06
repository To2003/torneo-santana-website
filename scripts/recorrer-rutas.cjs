// Abre una lista de rutas en Chromium headless y reporta, por ruta: código HTTP,
// errores de consola, errores de página y respuestas 5xx de recursos.
// Uso: node scripts/recorrer-rutas.cjs http://localhost:3100 / /tablas /admin
// Sale con código 1 si alguna ruta da 5xx o tiene errores de página.
const { chromium } = require('playwright')

const [base, ...rutas] = process.argv.slice(2)

// Ruido conocido que no es un error del sitio: recursos externos que este
// entorno no alcanza (Google Drive, Google Sheets, Vercel Analytics)
const IGNORAR = [/drive\.google\.com/, /docs\.google\.com/, /_vercel\/insights/, /ERR_TUNNEL_CONNECTION_FAILED/, /net::ERR_/]

;(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {})
  let mal = 0
  for (const ruta of rutas) {
    const page = await browser.newPage({ ignoreHTTPSErrors: true })
    const consola = []
    const errores = []
    const cincoCientos = []
    // Los "Failed to load resource" se reportan abajo con su URL (ver 'response')
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text()) && !IGNORAR.some(r => r.test(m.text()))) consola.push(m.text().slice(0, 200)) })
    page.on('pageerror', e => errores.push(String(e).slice(0, 200)))
    page.on('response', r => {
      if (r.status() >= 500) cincoCientos.push(`${r.status()} ${r.url().slice(0, 120)}`)
      else if (r.status() >= 400 && !IGNORAR.some(x => x.test(r.url()))) consola.push(`${r.status()} ${r.url().slice(0, 120)}`)
    })
    let estado = '-'
    try {
      const resp = await page.goto(base + ruta, { waitUntil: 'networkidle', timeout: 45000 })
      estado = resp ? resp.status() : 'sin respuesta'
    } catch (e) {
      estado = 'timeout/' + String(e).slice(0, 80)
    }
    const final = page.url().replace(base, '')
    const ok = !errores.length && !cincoCientos.length && (typeof estado !== 'number' || estado < 500)
    if (!ok) mal++
    console.log(`${ok ? 'OK ' : 'MAL'} ${ruta} -> ${estado}${final !== ruta ? ` (terminó en ${final})` : ''}`)
    for (const c of consola) console.log(`    consola: ${c}`)
    for (const e of errores) console.log(`    error de página: ${e}`)
    for (const r of cincoCientos) console.log(`    5xx: ${r}`)
    await page.close()
  }
  await browser.close()
  process.exit(mal ? 1 : 0)
})()
