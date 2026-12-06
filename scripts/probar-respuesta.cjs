// T1 · "El panel nunca se queda congelado": mide, con la red lenta simulada
// (perfil 3G de Chrome DevTools), cuánto tarda en verse una respuesta después
// de cada clic en la vista previa del panel.
//
// Uso: ADMIN_VISTA_PREVIA=1 pnpm start -p 3100 &
//      node scripts/probar-respuesta.cjs http://localhost:3100
//
// Para cada caso: tiempo hasta el primer indicador (botón "trabajando",
// interruptor movido, barra de carga) y hasta el aviso final. Falla si el
// indicador tarda más de 100 ms o si hay un hueco de más de 300 ms sin nada
// que muestre que la pantalla sigue trabajando.
const { chromium } = require('playwright')

const base = process.argv[2] || 'http://localhost:3100'

// Se instala en la página: registra cuándo aparece cada señal visible
function observar() {
  window.__t = { senales: [] }
  const marcar = nombre => window.__t.senales.push({ nombre, t: performance.now() })
  // El último gesto del usuario (clic o cambio de un desplegable) es el punto de partida
  for (const ev of ['click', 'change']) document.addEventListener(ev, () => { window.__t.gesto = performance.now() }, true)
  new MutationObserver(() => {
    const hay = {
      ocupado: !!document.querySelector('[aria-busy="true"]'),
      barra: !!document.querySelector('.barra-carga'),
      toast: !!document.querySelector('.toast'),
      esqueleto: !!document.querySelector('.skel'),
    }
    for (const [k, v] of Object.entries(hay)) {
      const clave = `${k}:${v}`
      if (window.__t[k] !== v) { window.__t[k] = v; marcar(clave) }
    }
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-busy', 'aria-checked', 'class'] })
}

async function caso(page, nombre, ruta, accion, { esperar = 'toast:true', limite = 8000 } = {}) {
  await page.goto(base + ruta, { waitUntil: 'networkidle', timeout: 120000 })
  await page.evaluate(observar)
  const t0 = await page.evaluate(() => performance.now())
  await accion(page)
  // Solo cuenta la señal esperada si llegó después del gesto
  await page.waitForFunction(e => window.__t.senales.some(s => s.nombre === e && s.t > (window.__t.gesto ?? Infinity)), esperar, { timeout: limite }).catch(() => {})
  const { senales, gesto } = await page.evaluate(() => window.__t)
  // Desde el gesto que disparó la acción (no desde que se empezó a completar el formulario)
  const desde = gesto ?? t0
  const relativas = senales.filter(s => s.t >= desde).map(s => ({ ...s, t: Math.round(s.t - desde) }))
  const primera = relativas[0]?.t ?? Infinity
  const fin = relativas.find(s => s.nombre === esperar)?.t ?? Infinity
  // Hueco sin respuesta: desde el clic hasta el aviso final, el tramo más largo
  // en que no había ninguna señal a la vista (ocupado, barra, esqueleto o aviso)
  const estado = {}
  let hueco = 0
  let sinNadaDesde = 0
  for (const s of relativas) {
    if (s.t > fin) break
    const [k, v] = s.nombre.split(':')
    const antes = Object.values(estado).some(Boolean)
    estado[k] = v === 'true'
    const ahora = Object.values(estado).some(Boolean)
    if (!antes && ahora) hueco = Math.max(hueco, s.t - sinNadaDesde)
    if (antes && !ahora) sinNadaDesde = s.t
  }
  const ok = primera <= 100 && fin !== Infinity && hueco <= 300
  console.log(`${ok ? 'OK  ' : 'MAL '} ${nombre}: indicador a los ${primera} ms, aviso a los ${fin} ms, mayor hueco ${hueco} ms`)
  console.log('      ' + relativas.map(s => `${s.nombre}@${s.t}`).join('  '))
  return ok
}

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  // "Slow 3G" de DevTools: 400 ms de latencia, ~50 KB/s
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 50 * 1024, uploadThroughput: 50 * 1024 })

  const resultados = []
  resultados.push(await caso(page, 'Tienda · Ocultar producto', '/admin/vista-previa/tienda',
    p => p.locator('.fila .btn', { hasText: /^(Ocultar|Mostrar)$/ }).first().click()))
  resultados.push(await caso(page, 'Sponsors · Pausar', '/admin/vista-previa/sponsors',
    p => p.locator('.fila .btn', { hasText: /^(Pausar|Publicar)$/ }).first().click()))
  resultados.push(await caso(page, 'Ajustes · interruptor de sección (optimista)', '/admin/vista-previa/ajustes',
    p => p.locator('[role="switch"]').first().click()))
  resultados.push(await caso(page, 'Torneos · Visible en el sitio (optimista)', '/admin/vista-previa/torneos',
    p => p.locator('[role="switch"]').nth(1).click()))
  resultados.push(await caso(page, 'Sanciones · Agregar', '/admin/vista-previa/sanciones', async p => {
    await p.fill('input[placeholder="Mala conducta con el árbitro"]', 'Prueba')
    await p.locator('.btn', { hasText: 'Agregar' }).click()
  }))
  resultados.push(await caso(page, 'Carga de fecha · corregir sets', '/admin/vista-previa/fecha?torneo=2&fecha=1', async p => {
    // Todas las fechas están cerradas: primero "Corregir" y confirmar
    await p.locator('.match .btn', { hasText: 'Corregir' }).first().click()
    await p.locator('dialog .btn', { hasText: 'Corregir' }).click()
    // Un marcador válido distinto del actual: si el visitante tiene 2, el local 0 o 1; si no, el local 2
    const local = p.locator('.match:not(.libre) .sel.l select').first()
    const visit = await p.locator('.match:not(.libre) .sel.v select').first().inputValue()
    const actual = await local.inputValue()
    await local.selectOption(visit === '2' ? (actual === '0' ? '1' : '0') : (actual === '2' && visit === '0' ? '1' : '2'))
  }, { esperar: 'ocupado:false' }))
  resultados.push(await caso(page, 'Pagos · Registrar pago', '/admin/vista-previa/pagos', async p => {
    await p.locator('nav .btn', { hasText: 'Resumen' }).click()
    await p.locator('.btn', { hasText: 'Registrar pago' }).first().click()
    await p.locator('dialog input').first().fill('10000')
    await p.locator('dialog .btn', { hasText: 'Registrar' }).click()
  }))
  resultados.push(await caso(page, 'Navegación · menú a otra pantalla', '/admin/vista-previa/tienda',
    p => p.locator('.mobnav a', { hasText: 'Sponsors' }).click(), { esperar: 'barra:true', limite: 3000 }))

  await browser.close()
  const mal = resultados.filter(r => !r).length
  console.log(mal ? `${mal} caso(s) fuera de lo pedido` : 'Todos los casos responden a tiempo')
  process.exit(mal ? 1 : 0)
})()
