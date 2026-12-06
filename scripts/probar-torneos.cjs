// Pantalla de Torneos en la VISTA PREVIA local (no guarda nada): lista, editor
// de fixture de la Copa de Plata generando una copa nueva, y formulario.
// Uso: node scripts/probar-torneos.cjs http://localhost:3100 <carpeta-capturas>
const { chromium } = require('playwright')
const [base, carpeta] = process.argv.slice(2)

;(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {})
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true })
  const errores = []
  page.on('pageerror', e => errores.push(String(e)))
  await page.goto(base + '/admin/vista-previa/torneos', { waitUntil: 'networkidle' })
  await page.screenshot({ path: `${carpeta}/torneos-lista.png`, fullPage: true })
  console.log('torneos:', await page.locator('.tourn h3').allTextContents())

  const plata = page.locator('.tourn', { hasText: 'Copa de Plata 2026' })
  await plata.getByRole('button', { name: 'Fixture' }).click()
  const d = page.locator('dialog[open]')
  console.log('modal:', await d.locator('h2').textContent())
  await d.getByRole('button', { name: /Generar uno nuevo/ }).click()
  await d.locator('select').first().selectOption('copa')
  await d.getByRole('button', { name: 'Ver cómo queda' }).click()
  const fechas = await d.locator('b', { hasText: 'FECHA' }).count()
  console.log('fechas generadas:', fechas, '| aviso:', (await d.locator('.warnbox').first().textContent()).slice(0, 140))
  console.log('guardar habilitado sin confirmar:', await d.getByRole('button', { name: 'Guardar fixture' }).isEnabled())
  await d.locator('.warnbox input').fill('Copa de Plata 2026')
  console.log('guardar habilitado tras confirmar:', await d.getByRole('button', { name: 'Guardar fixture' }).isEnabled())
  await d.screenshot({ path: `${carpeta}/torneos-fixture.png` })
  await d.getByRole('button', { name: 'Cancelar' }).click()

  await page.locator('.tourn', { hasText: 'Copa de Oro 2026' }).getByRole('button', { name: 'Editar' }).click()
  await page.locator('dialog[open]').screenshot({ path: `${carpeta}/torneos-form.png` })
  console.log('errores de página:', errores.length ? errores : 'ninguno')
  await browser.close()
})()
