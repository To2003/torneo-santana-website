// Capturas de portada, tablas y tienda en celular (2x, JPEG) para comparar
// antes/después de las mejoras visuales.
// Uso: node scripts/capturas-visual.cjs <base> <carpeta> <prefijo>
const { chromium } = require('playwright')
const [base, carpeta, prefijo] = process.argv.slice(2)

;(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {})
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true })
  for (const [nombre, ruta] of [['portada', '/'], ['tablas', '/tablas'], ['tienda', '/tienda']]) {
    const page = await ctx.newPage()
    await page.goto(base + ruta, { waitUntil: 'networkidle' })
    // Que terminen las animaciones de entrada antes de sacar la foto
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)) } window.scrollTo(0, 0) })
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${carpeta}/${prefijo}-${nombre}.jpg`, fullPage: true, type: 'jpeg', quality: 70 })
    await page.close()
  }
  await browser.close()
})()
