// F6 en local: sitio público (sponsors, estrellas, secciones) y pantallas del
// panel en la VISTA PREVIA (no guarda). Uso: node scripts/probar-f6.cjs <base> <carpeta>
const { chromium, devices } = require('playwright')
const [base, carpeta] = process.argv.slice(2)

;(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {})
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true })
  const errores = []
  page.on('pageerror', e => errores.push(String(e)))

  await page.goto(base + '/tablas', { waitUntil: 'networkidle' })
  console.log('pestañas /tablas:', (await page.locator('[role=tab]').allTextContents()).join(' | '))
  await page.getByRole('tab', { name: /Copa de Oro/ }).first().click()
  console.log('estrellas en Copa de Oro:', await page.locator('table [role=img]').evaluateAll(els => els.map(e => e.getAttribute('aria-label'))))

  await page.goto(base + '/', { waitUntil: 'networkidle' })
  console.log('portada: espacios de sponsors:', await page.locator('section[aria-label="Sponsors principales"], section[aria-label="Publicidad"], section[aria-label="Sponsors"]').count(),
    '| tarjeta de sanciones:', await page.locator('text=Sanciones').count() > 0)
  await page.goto(base + '/equipos/furiosos', { waitUntil: 'networkidle' })
  console.log('ficha Furiosos:', (await page.locator('h1 + div').first().textContent())?.trim())

  for (const p of ['sponsors', 'tienda', 'ajustes']) {
    await page.goto(base + '/admin/vista-previa/' + p, { waitUntil: 'networkidle' })
    console.log(`panel ${p}:`, (await page.locator('.wrap .card header h2').allTextContents()).join(' / '))
  }
  await page.goto(base + '/admin/vista-previa/sponsors', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Editar' }).first().click()
  await page.locator('dialog[open]').screenshot({ path: `${carpeta}/sponsor-form.png` })
  console.log('vista previa del espacio en el formulario:', await page.locator('dialog[open] section').count())

  const movil = await browser.newContext({ ...devices['iPhone 13'] })
  const pm = await movil.newPage()
  pm.on('pageerror', e => errores.push(String(e)))
  await pm.goto(base + '/admin/vista-previa/ajustes', { waitUntil: 'networkidle' })
  await pm.screenshot({ path: `${carpeta}/ajustes-movil.png`, fullPage: true })
  console.log('errores de página:', errores.length ? errores : 'ninguno')
  await browser.close()
})()
