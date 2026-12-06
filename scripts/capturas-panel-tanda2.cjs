// Capturas de las pantallas nuevas del panel (tanda 2) en la vista previa,
// en compu y celular. Uso: node scripts/capturas-panel-tanda2.cjs http://localhost:3100
const { chromium } = require('playwright')
const base = process.argv[2] || 'http://localhost:3100'
const dir = 'docs/visual/redisenio'

const CASOS = [
  ['panel-playoffs', '/admin/vista-previa/playoffs', null],
  ['panel-textos-del-sitio', '/admin/vista-previa/ajustes', null],
  ['panel-cargando', '/admin/vista-previa/cargando', null],
  ['panel-torneo-horarios', '/admin/vista-previa/torneos', async p => {
    await p.locator('.tourn .btn', { hasText: 'Editar' }).first().click()
    const d = p.locator('dialog[open]')
    await d.locator('.btn', { hasText: '+ Agregar día' }).click()
    await d.locator('.horario select').nth(1).selectOption('quincenal')
    await d.locator('.horario input[type=date]').fill('2027-01-09')
    await d.locator('.jornadas').scrollIntoViewIfNeeded()
    return 'dialog'
  }],
  ['panel-borrar-torneo', '/admin/vista-previa/torneos', async p => {
    await p.locator('.tourn .btn', { hasText: 'Editar' }).first().click()
    await p.locator('dialog .btn', { hasText: 'Borrar torneo' }).click()
    await p.waitForTimeout(900)
    return 'dialog'
  }],
  ['panel-sponsor-tarjeta', '/admin/vista-previa/sponsors', async p => {
    await p.locator('.fila .btn', { hasText: 'Editar' }).first().click()
    await p.locator('dialog .vista-sponsor').scrollIntoViewIfNeeded()
    return 'dialog'
  }],
]

;(async () => {
  const browser = await chromium.launch()
  for (const [ancho, viewport] of [['compu', { width: 1440, height: 900 }], ['celular', { width: 390, height: 844 }]]) {
    for (const [nombre, ruta, paso] of CASOS) {
      const page = await browser.newPage({ viewport })
      const errores = []
      page.on('pageerror', e => errores.push(String(e).slice(0, 160)))
      await page.goto(base + ruta, { waitUntil: 'networkidle' })
      const modo = paso ? await paso(page) : null
      await page.waitForTimeout(300)
      const archivo = `${dir}/${nombre}-${ancho}.jpg`
      await page.screenshot({ path: archivo, type: 'jpeg', quality: 70, fullPage: modo !== 'dialog' })
      console.log(archivo, errores.length ? 'errores: ' + errores.join(' | ') : '')
      await page.close()
    }
  }
  await browser.close()
})()
