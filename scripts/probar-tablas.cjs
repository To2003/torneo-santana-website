// T4 · Selector de tablas: cambia muchas veces de pestaña (con el mouse y con
// el teclado) y comprueba que
//  - nunca queda más de un panel en pantalla,
//  - ningún nombre de equipo se superpone con otro (cajas que se tocan),
//  - la selección queda en la URL y al volver a abrir el link se respeta,
//  - la página nunca hace scroll horizontal.
// Además saca capturas de cada nivel del selector y de la llave de Copa de Plata.
// Uso: node scripts/probar-tablas.cjs http://localhost:3100
const { chromium } = require('playwright')
const base = process.argv[2] || 'http://localhost:3100'
const dir = 'docs/visual/redisenio'

async function choques(page) {
  return page.evaluate(() => {
    const els = [...document.querySelectorAll('[role="tabpanel"] .nm, [role="tabpanel"] .tv-corta')]
      .filter(e => e.offsetParent !== null)
    const cajas = els.map(e => ({ t: e.textContent, b: e.getBoundingClientRect() }))
    const out = []
    for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
      const a = cajas[i].b, c = cajas[j].b
      if (a.width && c.width && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push(`${cajas[i].t} / ${cajas[j].t}`)
    }
    return out
  })
}

;(async () => {
  const browser = await chromium.launch()
  let mal = 0
  for (const [ancho, viewport] of [['compu', { width: 1440, height: 900 }], ['celular', { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport })
    await page.addInitScript(() => localStorage.setItem('torneo-santana-popup-sponsor', String(Date.now())))
    await page.goto(base + '/tablas', { waitUntil: 'networkidle' })
    const grupos = page.locator('[role="tablist"][aria-label="Torneo o fase"] [role="tab"]')
    const n = await grupos.count()
    // 1) Con el mouse: cada torneo y cada opción de adentro, tres vueltas
    for (let vuelta = 0; vuelta < 3; vuelta++) {
      for (let g = 0; g < n; g++) {
        await grupos.nth(g).click()
        const subs = page.locator('.tv-sel2 [role="tab"]')
        const m = await subs.count()
        for (let s = 0; s < Math.max(m, 1); s++) {
          if (m) await subs.nth(s).click()
          const paneles = await page.locator('[role="tabpanel"]').count()
          const c = await choques(page)
          if (paneles !== 1 || c.length) { mal++; console.log(`MAL ${ancho}: ${paneles} paneles, choques: ${c.join(' | ')}`) }
          if (vuelta === 0) {
            const g1 = (await grupos.nth(g).innerText()).trim().toLowerCase().replace(/\s+/g, '-')
            const s1 = m ? (await subs.nth(s).innerText()).trim().toLowerCase().replace(/\s+/g, '-') : 'tabla'
            await page.screenshot({ path: `${dir}/t4-${ancho}-${g1}-${s1}.jpg`, type: 'jpeg', quality: 70, fullPage: true })
          }
        }
      }
    }
    // 2) La llave de Copa de Plata después de tantas vueltas
    await page.getByRole('tab', { name: /copa de plata/i }).click()
    const llaves = page.locator('.tv-sel2 [role="tab"]', { hasText: /llaves/i })
    if (await llaves.count()) {
      await llaves.click()
      await page.waitForTimeout(400)
      await page.screenshot({ path: `${dir}/t4-${ancho}-llave-copa-de-plata-despues-de-cambiar.jpg`, type: 'jpeg', quality: 75, fullPage: true })
      const c = await choques(page)
      console.log(`${c.length ? 'MAL' : 'OK '} ${ancho}: llave de Copa de Plata sin textos encimados${c.length ? ': ' + c.join(' | ') : ''}`)
      if (c.length) mal++
    }
    // 3) Teclado: flechas en el primer nivel
    await page.getByRole('tab', { name: /clasificación/i }).click()
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(150)
    const foco = await page.evaluate(() => document.activeElement?.textContent)
    const ok = /copa de oro/i.test(foco ?? '')
    console.log(`${ok ? 'OK ' : 'MAL'} ${ancho}: la flecha derecha pasa a "${foco}"`)
    if (!ok) mal++
    // 4) URL: la selección se comparte
    const url = page.url()
    const p2 = await browser.newPage({ viewport })
    await p2.goto(url, { waitUntil: 'networkidle' })
    const elegido = await p2.locator('[role="tablist"][aria-label="Torneo o fase"] [aria-selected="true"]').innerText()
    const okUrl = /ver=/.test(url) && /copa de oro/i.test(elegido)
    console.log(`${okUrl ? 'OK ' : 'MAL'} ${ancho}: ${url.replace(base, '')} abre "${elegido.trim()}"`)
    if (!okUrl) mal++
    const scrollX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    if (scrollX) { mal++; console.log(`MAL ${ancho}: scroll horizontal de página`) }
    await p2.close(); await page.close()
  }
  await browser.close()
  console.log(mal ? `${mal} problema(s)` : 'Selector de tablas: todo bien')
  process.exit(mal ? 1 : 0)
})()
