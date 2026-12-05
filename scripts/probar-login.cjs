// Prueba el login del panel sin credenciales reales: muestra el formulario,
// envía un mail/contraseña inventados y lee el mensaje de error.
// Uso: node scripts/probar-login.cjs http://localhost:3100
const { chromium } = require('playwright')
const base = process.argv[2]

;(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {})
  const page = await browser.newPage({ ignoreHTTPSErrors: true })
  const errores = []
  page.on('pageerror', e => errores.push(String(e)))

  const resp = await page.goto(base + '/admin/fecha', { waitUntil: 'networkidle' })
  console.log('ir a /admin/fecha sin sesión ->', page.url().replace(base, ''), '| X-Robots-Tag:', resp.headers()['x-robots-tag'])

  await page.fill('input[name=email]', 'nadie@ejemplo.com')
  await page.fill('input[name=password]', 'contraseña-inventada')
  await page.click('button[type=submit]')
  await page.waitForSelector('.warnbox[role=alert]', { timeout: 20000 })
  console.log('mensaje con datos falsos ->', await page.textContent('.warnbox[role=alert]'))
  console.log('errores de página:', errores.length ? errores : 'ninguno')
  await page.screenshot({ path: process.env.CAPTURA || '/tmp/login.png' })
  await browser.close()
})()
