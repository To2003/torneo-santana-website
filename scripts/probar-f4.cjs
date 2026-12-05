// Equipos, lista de buena fe y sanciones en la VISTA PREVIA local (no guarda).
// Uso: node scripts/probar-f4.cjs http://localhost:3100 <carpeta-capturas>
const { chromium, devices } = require('playwright')
const [base, carpeta] = process.argv.slice(2)

;(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {})
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true })
  const errores = []
  page.on('pageerror', e => errores.push(String(e)))

  // Lista de buena fe: búsqueda sin acentos y "+ equipo" solo de la otra zona
  await page.goto(base + '/admin/vista-previa/jugadores?torneo=2', { waitUntil: 'networkidle' })
  console.log('filas (torneo 2):', await page.locator('tbody tr').count())
  await page.fill('input[type=search]', 'martinez')
  console.log('buscar "martinez" ->', await page.locator('tbody tr').count(), 'filas; primera:', (await page.locator('tbody tr td b').first().textContent()))
  await page.fill('input[type=search]', '')
  const fila = page.locator('tbody tr').first()
  const zonaActual = await fila.locator('.chip .z').first().textContent()
  await fila.getByRole('button', { name: '+ equipo' }).click()
  const opciones = await page.locator('dialog[open] select option').allTextContents()
  console.log('jugador en zona', zonaActual, '-> opciones para sumar:', opciones.length, '| alguna de su zona?', opciones.some(o => o.endsWith(`zona ${zonaActual}`)))
  await page.locator('dialog[open]').getByRole('button', { name: 'Cancelar' }).click()
  await page.screenshot({ path: `${carpeta}/jugadores.png` })

  // Sanciones: aviso de que el descuento viaja a las copas
  await page.goto(base + '/admin/vista-previa/sanciones?torneo=2', { waitUntil: 'networkidle' })
  console.log('aviso sanciones:', (await page.locator('.infobox').textContent()).trim())
  console.log('sanciones cargadas:', await page.locator('table tbody tr').count())

  // Equipos en el celular
  const movil = await browser.newContext({ ...devices['iPhone 13'] })
  const pm = await movil.newPage()
  pm.on('pageerror', e => errores.push(String(e)))
  await pm.goto(base + '/admin/vista-previa/equipos?torneo=2', { waitUntil: 'networkidle' })
  await pm.screenshot({ path: `${carpeta}/equipos-movil.png` })
  await pm.getByRole('button', { name: 'Editar' }).first().click()
  await pm.screenshot({ path: `${carpeta}/equipo-form-movil.png` })
  await pm.goto(base + '/admin/vista-previa/sanciones?torneo=2', { waitUntil: 'networkidle' })
  await pm.screenshot({ path: `${carpeta}/sanciones-movil.png`, fullPage: true })

  console.log('errores de página:', errores.length ? errores : 'ninguno')
  await browser.close()
})()
