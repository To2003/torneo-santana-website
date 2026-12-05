// Herramientas para grabar el video tutorial con Playwright (recordVideo).
// Cada escena se graba en su propio contexto; se guarda cuándo quedó lista la
// página (para recortar la carga inicial al montar) en <clip>.json.
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const BASE = process.env.BASE || 'http://localhost:3100'
const ANCHO = 1920
const ALTO = 1080
// En la compu, el contenido se ve un poco más grande para que se lea en un celular
const ZOOM_COMPU = 1.25
const ZOOM_PANEL = 1.1
// El teléfono: viewport real de 390×844 escalado dentro del marco
const TEL = { ancho: 390, alto: 844, escala: 1.08 }

const DIR_CLIPS = path.resolve(__dirname, '../../entregables/video/clips')

// --- Lo que se inyecta en cada página: cursor, círculo de clic y carteles -------
// Todo va en la "capa superior" (popover), así queda por encima de los <dialog>
// modales del panel.
function capaVideo(opciones) {
  // WhatsApp, mapas, etc.: en el video no se abre ninguna pestaña
  window.open = () => null
  const estilo = `
    #v-cursor, #v-clic, #v-cartel { position: fixed; inset: auto; margin: 0; padding: 0; border: 0; background: none; overflow: visible; pointer-events: none }
    #v-cursor { left: 0; top: 0; width: 0; height: 0; z-index: 2147483647; transition: none }
    #v-cursor .flecha { position: absolute; left: -3px; top: -2px; width: 34px; height: 34px; filter: drop-shadow(0 3px 4px rgba(0,0,0,.5)) }
    #v-cursor .dedo { position: absolute; left: -22px; top: -22px; width: 44px; height: 44px; border-radius: 50%; background: rgba(255,255,255,.35); border: 3px solid rgba(255,255,255,.9); box-shadow: 0 2px 8px rgba(0,0,0,.45) }
    #v-clic { left: 0; top: 0; width: 0; height: 0 }
    #v-clic i { position: absolute; left: -30px; top: -30px; width: 60px; height: 60px; border-radius: 50%; border: 4px solid #f5a623; animation: v-onda .6s ease-out forwards }
    @keyframes v-onda { from { transform: scale(.3); opacity: 1 } to { transform: scale(1.3); opacity: 0 } }
    #v-cartel { left: 72px; bottom: 64px; max-width: 1100px; display: none }
    #v-cartel.ve { display: block }
    #v-cartel .caja { display: flex; align-items: stretch; animation: v-entra .45s cubic-bezier(.2,.7,.2,1) both }
    #v-cartel .lab { background: #f5a623; width: 26px; clip-path: polygon(0 0, 100% 0, 60% 100%, 0 100%) }
    #v-cartel .txt { background: #0d2340; color: #eef2ff; border: 2px solid #2a3972; border-left: 6px solid #e8752a; margin-left: -10px;
      padding: 16px 30px 16px 26px; font: 900 italic 46px/1.05 var(--tv-titulos, 'Barlow Condensed', Arial Narrow, sans-serif); text-transform: uppercase;
      letter-spacing: .4px; box-shadow: 0 10px 30px rgba(0,0,0,.45) }
    #v-cartel.derecha { left: auto; right: 90px; bottom: auto; top: 50%; transform: translateY(-50%); max-width: 640px }
    #v-cartel.derecha .txt { font-size: 56px }
    #v-cartel.panel { left: auto; right: 36px; bottom: 56px; max-width: 450px }
    #v-cartel.panel .txt { font-size: 38px; padding: 14px 22px 14px 20px }
    @keyframes v-entra { from { transform: translateX(-40px); opacity: 0 } to { transform: none; opacity: 1 } }`
  function montar() {
    if (document.getElementById('v-cursor')) return
    const st = document.createElement('style')
    st.textContent = estilo
    document.documentElement.appendChild(st)
    const cursor = document.createElement('div')
    cursor.id = 'v-cursor'
    cursor.setAttribute('popover', 'manual')
    cursor.innerHTML = opciones.dedo
      ? '<span class="dedo"></span>'
      : '<svg class="flecha" viewBox="0 0 24 24"><path d="M3 2l7.5 19 2.6-7.6L21 10.9z" fill="#fff" stroke="#0d2340" stroke-width="1.6" stroke-linejoin="round"/></svg>'
    const clic = document.createElement('div')
    clic.id = 'v-clic'
    clic.setAttribute('popover', 'manual')
    const cartel = document.createElement('div')
    cartel.id = 'v-cartel'
    cartel.setAttribute('popover', 'manual')
    document.documentElement.append(cursor, clic, cartel)
    window.__video.alFrente()
  }
  window.__video = {
    zoom: opciones.zoom || 1,
    alFrente() {
      for (const id of ['v-cartel', 'v-clic', 'v-cursor']) {
        const el = document.getElementById(id)
        if (!el) continue
        try { el.hidePopover() } catch {}
        try { el.showPopover() } catch {}
      }
    },
    cursor(x, y) {
      montar()
      const c = document.getElementById('v-cursor')
      c.style.left = x + 'px'
      c.style.top = y + 'px'
    },
    clic(x, y) {
      montar()
      const c = document.getElementById('v-clic')
      c.style.left = x + 'px'
      c.style.top = y + 'px'
      c.innerHTML = '<i></i>'
    },
    cartel(texto, lado) {
      montar()
      const c = document.getElementById('v-cartel')
      c.className = 've' + (lado ? ' ' + lado : '')
      c.innerHTML = `<div class="caja"><span class="lab"></span><span class="txt">${texto}</span></div>`
      window.__video.alFrente()
    },
    sinCartel() { const c = document.getElementById('v-cartel'); if (c) c.className = '' },
  }
  // El documento todavía no existe cuando corre el script: lo demás, al cargar
  const alCargar = () => {
    document.documentElement.dataset.video = '1'
    // Un <dialog> modal que se abre queda arriba de todo: se vuelve a subir la capa
    new MutationObserver(m => { if (m.some(x => x.attributeName === 'open')) window.__video.alFrente() })
      .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'] })
    if (opciones.zoom && opciones.zoom !== 1) {
      const z = document.createElement('style')
      z.id = 'v-zoom'
      z.textContent = `body { zoom: ${opciones.zoom} }`
      document.documentElement.appendChild(z)
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', alCargar)
  else alCargar()
}

// --- Escena -------------------------------------------------------------------

class Escena {
  // panel: las pantallas del panel (zoom menor y el cartel abajo a la derecha,
  // fuera de los diálogos)
  constructor(nombre, { movil = false, popup = false, panel = false } = {}) {
    this.nombre = nombre
    this.movil = movil
    this.popup = popup
    this.panel = panel
    this.x = ANCHO / 2
    this.y = ALTO / 2
  }

  async abrir(browser) {
    fs.mkdirSync(DIR_CLIPS, { recursive: true })
    this.tmp = fs.mkdtempSync(path.join(DIR_CLIPS, '.tmp-'))
    this.context = await browser.newContext({
      viewport: { width: ANCHO, height: ALTO },
      recordVideo: { dir: this.tmp, size: { width: ANCHO, height: ALTO } },
      reducedMotion: 'no-preference',
      // Fechas como en Argentina (los <input type="date"> muestran dd/mm/aaaa)
      locale: 'es-AR',
      timezoneId: 'America/Argentina/Buenos_Aires',
      permissions: ['clipboard-read', 'clipboard-write'],
    })
    this.t0 = Date.now()
    const opciones = { dedo: this.movil, zoom: this.movil ? 1 : this.panel ? ZOOM_PANEL : ZOOM_COMPU }
    await this.context.addInitScript(capaVideo, opciones)
    if (!this.popup) await this.context.addInitScript(() => { try { localStorage.setItem('torneo-santana-popup-sponsor', String(Date.now())) } catch {} })
    this.page = await this.context.newPage()
    // La grabación arranca con la página: v0 es el segundo 0 del .webm en el
    // reloj de la escena (sirve para poner los sonidos en su lugar)
    this.v0 = (Date.now() - this.t0) / 1000
    this.eventos = []
    this.page.setDefaultTimeout(20000)
    return this
  }

  // En la compu: la página directamente. En el celular: un marco de teléfono
  // sobre el fondo noche, con la página adentro (mismo origen: se arma sobre
  // una página del sitio, que ya trae las fuentes).
  async ir(ruta) {
    if (!this.movil) {
      await this.page.goto(BASE + ruta, { waitUntil: 'networkidle', timeout: 90000 })
      this.app = this.page
      return
    }
    if (!this.marco) {
      await this.page.goto(BASE + '/no-existe', { waitUntil: 'networkidle' })
      await this.page.evaluate(({ tel }) => {
        document.body.innerHTML = `
          <div id="v-fondo" style="position:fixed;inset:0;background:radial-gradient(ellipse at 30% 40%,#17224a 0%,#0d2340 60%);overflow:hidden">
            <span style="position:absolute;top:-200px;bottom:-200px;right:12%;width:150px;background:linear-gradient(90deg,#e8752a 0 80%,#f5a623 80%);transform:skewX(-24deg);opacity:.9"></span>
            <div id="v-tel" style="position:absolute;left:34%;top:50%;transform:translate(-50%,-50%) scale(${tel.escala});transform-origin:center;
              width:${tel.ancho + 28}px;height:${tel.alto + 28}px;border-radius:52px;background:#05070f;box-shadow:0 0 0 3px #2a3972,0 30px 80px rgba(0,0,0,.6);padding:14px">
              <iframe id="v-app" style="width:${tel.ancho}px;height:${tel.alto}px;border:0;border-radius:40px;background:#0d2340;display:block"></iframe>
            </div>
          </div>`
      }, { tel: TEL })
      this.marco = true
    }
    const iframe = this.page.locator('#v-app')
    await iframe.evaluate((f, url) => { f.src = url }, BASE + ruta)
    const frameEl = await iframe.elementHandle()
    this.app = await frameEl.contentFrame()
    await this.app.waitForLoadState('networkidle')
    // El sponsor del pop-up no tapa el celular salvo que la escena lo pida
    await this.app.waitForTimeout(300)
  }

  // Marca de sincronía: un cuadrado magenta arriba a la izquierda durante
  // ~0,15 s (en el top layer, arriba de cualquier diálogo). montar.cjs lo busca
  // en el .webm para saber a qué segundo del video corresponde el reloj de la
  // escena (Playwright empieza a grabar con el primer cuadro pintado, así que
  // el .webm no arranca cuando se abre la página). Se corta del video.
  async marca() {
    await this.page.evaluate(() => new Promise(res => {
      const m = document.createElement('div')
      m.setAttribute('popover', 'manual')
      m.style.cssText = 'position:fixed;inset:auto;left:0;top:0;margin:0;padding:0;border:0;width:24px;height:24px;background:#ff00ff;z-index:2147483647'
      document.documentElement.appendChild(m)
      m.showPopover()
      requestAnimationFrame(() => requestAnimationFrame(() => { res(); setTimeout(() => m.remove(), 150) }))
    }))
    return (Date.now() - this.t0) / 1000
  }

  // A partir de acá se ve: se marca el comienzo útil del clip
  async listo() {
    this.marcaInicio = await this.marca()
    await this.page.waitForTimeout(220)
    this.inicio = (Date.now() - this.t0) / 1000
  }

  // Marca un momento para el sonido (clic, cartel, tipeo, scroll, éxito…).
  // `en` corre la marca unos segundos (para los avisos que aparecen después).
  evento(tipo, extra = {}, en = 0) {
    this.eventos.push({ t: +((Date.now() - this.t0) / 1000 + en).toFixed(3), tipo, ...extra })
  }

  // Cartel con el texto de la escena (lado: 'derecha' en el celular)
  async cartel(texto, ms = 2600) {
    this.evento('cartel')
    await this.page.evaluate(({ t, l }) => window.__video.cartel(t, l), { t: texto, l: this.movil ? 'derecha' : this.panel ? 'panel' : '' })
    if (ms) await this.pausa(ms)
  }
  async sinCartel() { await this.page.evaluate(() => window.__video.sinCartel()) }
  async pausa(ms) { await this.page.waitForTimeout(ms) }

  // Coordenadas de la pantalla (1920×1080) del centro de un elemento
  async centro(locator) {
    await locator.scrollIntoViewIfNeeded()
    const b = await locator.boundingBox()
    if (!b) throw new Error(`[${this.nombre}] no se ve: ${locator}`)
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  }

  // El cursor de la capa está dentro del <html> sin zoom: coordenadas de pantalla
  async moverA(x, y, pasos = 22) {
    const x0 = this.x, y0 = this.y
    for (let i = 1; i <= pasos; i++) {
      const t = i / pasos
      const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 // ease-in-out
      const xi = x0 + (x - x0) * e, yi = y0 + (y - y0) * e
      await this.page.mouse.move(xi, yi)
      await this.page.evaluate(({ a, b }) => window.__video.cursor(a, b), { a: xi, b: yi })
      await this.page.waitForTimeout(14)
    }
    this.x = x; this.y = y
  }

  // sonido: 'exito' (se guardó) o 'rechazo', medio segundo después del clic
  async clic(locator, { pausa = 700, sonido } = {}) {
    const { x, y } = await this.centro(locator)
    await this.moverA(x, y)
    await this.page.waitForTimeout(180)
    this.evento('clic')
    if (sonido) this.evento(sonido, {}, 0.45)
    await this.page.evaluate(({ a, b }) => window.__video.clic(a, b), { a: x, b: y })
    await locator.click()
    await this.page.waitForTimeout(pausa)
  }

  // Escritura a velocidad humana (con un clic antes en el campo)
  async escribir(locator, texto, { borrar = true, retardo = 75 } = {}) {
    await this.clic(locator, { pausa: 200 })
    if (borrar) await locator.fill('')
    const desde = (Date.now() - this.t0) / 1000
    await locator.pressSequentially(texto, { delay: retardo })
    this.evento('tipeo', { desde: +desde.toFixed(3), n: texto.length })
    await this.page.waitForTimeout(400)
  }

  async elegir(locator, valor) {
    await this.clic(locator, { pausa: 250 })
    await locator.selectOption(valor)
    await this.page.waitForTimeout(600)
  }

  // Scroll suave del contenido (en el celular, dentro del teléfono)
  async bajar(px, ms = 1200) {
    const objetivo = this.movil ? this.app : this.page
    if (px) this.evento('scroll', { dur: ms / 1000 })
    await objetivo.evaluate(({ px, ms }) => new Promise(res => {
      const desde = window.scrollY, t0 = performance.now()
      const paso = t => {
        const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
        window.scrollTo(0, desde + px * e)
        if (k < 1) requestAnimationFrame(paso); else res()
      }
      requestAnimationFrame(paso)
    }), { px, ms })
    await this.page.waitForTimeout(250)
  }
  async arriba() { await (this.movil ? this.app : this.page).evaluate(() => window.scrollTo(0, 0)) }

  async cerrar() {
    this.marcaFin = await this.marca()
    await this.page.waitForTimeout(400)
    const video = this.page.video()
    await this.context.close()
    const origen = await video.path()
    const destino = path.join(DIR_CLIPS, `${this.nombre}.webm`)
    fs.renameSync(origen, destino)
    fs.rmSync(this.tmp, { recursive: true, force: true })
    const fin = (Date.now() - this.t0) / 1000
    fs.writeFileSync(path.join(DIR_CLIPS, `${this.nombre}.json`), JSON.stringify({ inicio: this.inicio ?? 0, fin: this.marcaFin ?? fin, v0: this.v0,
      marcaInicio: this.marcaInicio, marcaFin: this.marcaFin, eventos: this.eventos }, null, 2))
    return destino
  }
}

// Placa animada: se arma sobre una página del sitio (ya trae Barlow e Inter)
// variante (para el sonido): 'titulo' o 'cierre' (con la cantidad de pasos)
async function placa(browser, nombre, html, segundos, variante = { tipo: 'titulo' }) {
  const e = await new Escena(nombre).abrir(browser)
  await e.page.goto(BASE + '/no-existe', { waitUntil: 'networkidle' })
  await e.page.evaluate(h => { document.body.innerHTML = h; document.body.style.zoom = '1' }, html)
  await e.page.waitForTimeout(150)
  await e.listo()
  e.evento('placa', { variante: variante.tipo, pasos: variante.pasos })
  await e.page.evaluate(() => document.body.classList.add('v-anima'))
  await e.pausa(segundos * 1000)
  return e.cerrar()
}

async function navegador() {
  return chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--lang=es-AR'], env: { ...process.env, LANG: 'es_AR.UTF-8', LANGUAGE: 'es_AR:es' } })
}

module.exports = { BASE, ANCHO, ALTO, DIR_CLIPS, Escena, placa, navegador }
