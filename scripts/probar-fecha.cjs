// Interacción de la carga de fecha en la VISTA PREVIA local (no guarda nada):
// Corregir -> confirmar -> marcador imposible -> marcador válido.
// Uso: node scripts/probar-fecha.cjs http://localhost:3100
const { chromium, devices } = require('playwright')
const base = process.argv[2]

;(async () => {
  const browser = await chromium.launch()
  const context = await browser.newContext({ ...devices['iPhone 13'] })
  const page = await context.newPage()
  const errores = []
  page.on('pageerror', e => errores.push(String(e)))
  await page.goto(base + '/admin/vista-previa/fecha?torneo=4&fecha=12', { waitUntil: 'networkidle' })

  const fila = page.locator('.match').first()
  await fila.getByRole('button', { name: 'Corregir' }).click()
  const dialogo = page.locator('dialog[open]')
  console.log('modal:', (await dialogo.locator('h2').textContent()), '|', (await dialogo.locator('.warnbox').textContent()))
  await dialogo.getByRole('button', { name: 'Corregir' }).click()

  const sets = fila.locator('.sel select')
  await sets.nth(0).selectOption('1')
  await sets.nth(1).selectOption('1')
  console.log('1 a 1 ->', await fila.locator('.estado').textContent())
  await sets.nth(0).selectOption('2')
  console.log('2 a 1 ->', await fila.locator('.estado').textContent())
  console.log('opciones de sets en playoff:', await sets.nth(0).locator('option').allTextContents())
  console.log('errores de página:', errores.length ? errores : 'ninguno')
  await browser.close()
})()
