// Tira de sponsors del pie: con logos cuadrado, apaisado y vertical, en 390 y
// 1440, comprueba que cada logo queda dentro de su recuadro (sin salirse ni
// deformarse), que la tira no tiene scroll vertical y que con pocos sponsors
// no hay scroll. Deja capturas en docs/visual/redisenio/.
// Uso: ADMIN_VISTA_PREVIA=1 pnpm start -p 3100 & node scripts/probar-tira.cjs http://localhost:3100
const { chromium } = require('playwright')
const base = process.argv[2] || 'http://localhost:3100'
;(async () => {
  const b = await chromium.launch()
  let mal = 0
  for (const [ancho, viewport] of [['celular', { width: 390, height: 844 }], ['compu', { width: 1440, height: 900 }]]) {
    for (const muchos of [false, true]) {
      const p = await b.newPage({ viewport, deviceScaleFactor: 2 })
      await p.goto(`${base}/admin/vista-previa/sponsors-tira${muchos ? '?muchos=1' : ''}`, { waitUntil: 'networkidle' })
      const r = await p.evaluate(() => {
        const fila = document.querySelector('.tv-tira .fila')
        const logos = [...document.querySelectorAll('.tv-tira .logo')].map(l => {
          const c = l.getBoundingClientRect(), i = l.querySelector('img')?.getBoundingClientRect()
          const img = l.querySelector('img')
          const proporcion = img ? Math.abs(i.width / i.height - img.naturalWidth / img.naturalHeight) : 0
          return { caja: [Math.round(c.width), Math.round(c.height)], dentro: !i || (i.left >= c.left - .5 && i.right <= c.right + .5 && i.top >= c.top - .5 && i.bottom <= c.bottom + .5), deformado: proporcion > 0.05 }
        })
        const estilo = getComputedStyle(fila)
        return { logos, scrollV: fila.scrollHeight > fila.clientHeight + 1, overflowY: estilo.overflowY, scrollH: fila.scrollWidth > fila.clientWidth + 1, paginaH: document.documentElement.scrollWidth > innerWidth }
      })
      const malos = r.logos.filter(l => !l.dentro || l.deformado || l.caja[0] !== 48 || l.caja[1] !== 48)
      const ok = !malos.length && !r.scrollV && r.overflowY === 'hidden' && !r.paginaH && (muchos || ancho === 'celular' || !r.scrollH)
      if (!ok) mal++
      console.log(`${ok ? 'OK ' : 'MAL'} ${ancho} ${muchos ? '12 sponsors' : '3 sponsors'}: recuadros ${[...new Set(r.logos.map(l => l.caja.join('×')))].join(',')}, fuera/deformados ${malos.length}, scroll vertical ${r.scrollV ? 'SÍ' : 'no'}, horizontal ${r.scrollH ? 'sí' : 'no'}`)
      await p.locator('.tv-tira').screenshot({ path: `docs/visual/redisenio/tira-sponsors-${ancho}${muchos ? '-muchos' : ''}.png` })
      if (!muchos) await p.locator('.tv-pie').screenshot({ path: `docs/visual/redisenio/pie-${ancho}.png` })
      await p.close()
    }
  }
  await b.close()
  process.exit(mal ? 1 : 0)
})()
