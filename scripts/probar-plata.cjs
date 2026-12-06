// Pagos y gastos en la VISTA PREVIA (datos de ejemplo, no guarda): recorre las
// secciones, abre aprobar/rechazar y saca capturas en el celular.
// Uso: node scripts/probar-plata.cjs http://localhost:3100 <carpeta-capturas>
const { chromium, devices } = require('playwright')
const [base, carpeta] = process.argv.slice(2)

;(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {})
  const ctx = await browser.newContext({ ...devices['iPhone 13'], ignoreHTTPSErrors: true })
  const page = await ctx.newPage()
  const errores = []
  page.on('pageerror', e => errores.push(String(e)))
  await page.goto(base + '/admin/vista-previa/pagos', { waitUntil: 'networkidle' })
  console.log('arranca en:', await page.locator('nav[aria-label=Secciones] [aria-pressed=true]').textContent())
  await page.screenshot({ path: `${carpeta}/plata-comprobantes.png`, fullPage: true })

  await page.getByRole('button', { name: 'Aprobar' }).first().click()
  console.log('aprobar:', await page.locator('dialog[open] h2').textContent(), '| cuotas para elegir:', await page.locator('dialog[open] input[type=checkbox]').count())
  await page.locator('dialog[open]').getByRole('button', { name: 'Cancelar' }).click()
  await page.getByRole('button', { name: 'Rechazar' }).first().click()
  console.log('rechazar habilitado sin motivo:', await page.locator('dialog[open]').getByRole('button', { name: 'Rechazar' }).isEnabled())
  await page.locator('dialog[open]').getByRole('button', { name: 'Cancelar' }).click()

  for (const s of ['Resumen', 'Cuotas', 'Links', 'Gastos', 'Inventario', 'Datos de pago']) {
    await page.locator('nav[aria-label=Secciones]').getByRole('button', { name: s, exact: true }).click()
    await page.waitForTimeout(150)
    console.log(`${s}: ${(await page.locator('.wrap .card header h2').allTextContents()).join(' / ')}`)
    if (s === 'Resumen' || s === 'Datos de pago') await page.screenshot({ path: `${carpeta}/plata-${s.split(' ')[0].toLowerCase()}.png`, fullPage: true })
  }
  console.log('errores de página:', errores.length ? errores : 'ninguno')
  await browser.close()
})()
