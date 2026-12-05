// Las escenas del video tutorial (ver docs/video/GUION.md), en orden.
// Cada una se graba sola (grabar.cjs) y después se montan (montar.cjs).
// Panel y página del equipo: vistas previas con datos de EJEMPLO.
const path = require('path')
const { Escena, placa, DIR_CLIPS, BASE } = require('./lib.cjs')
const { placaTitulo, placaCierre, burbujaWhatsapp } = require('./placas.cjs')

const VP = '/admin/vista-previa'
const dlg = e => e.app.locator('dialog[open]').last()

const ESCENAS = [
  // --- Apertura ---------------------------------------------------------------
  { id: '00-apertura', parte: '0', placa: true, grabar: b => placa(b, '00-apertura', placaTitulo({ titulo: 'Torneo<br><span style="color:#f5a623">Santana</span>', bajada: 'Cómo funciona todo: del torneo a la plata' }), 6) },

  // --- Parte A: lo que ve la gente -------------------------------------------------
  { id: 'A0-placa', parte: 'A', placa: true, grabar: b => placa(b, 'A0-placa', placaTitulo({ letra: 'A', titulo: 'Lo que ve<br>la gente', bajada: 'El sitio, en el celular y en la compu' }), 4.5) },
  {
    id: 'A1-portada', parte: 'A', async grabar(b) {
      const e = await new Escena('A1-portada', { popup: true }).abrir(b)
      await e.ir('/'); await e.listo()
      await e.cartel('La portada: resultados, campeones y el sponsor', 3200)
      await e.bajar(560, 1800)
      await e.cartel('El sponsor: una tarjeta, y también un pop-up', 3000)
      await e.bajar(420, 1600)
      await e.cartel('Última fecha y tablas, siempre al día', 3200)
      return e.cerrar()
    },
  },
  {
    id: 'A2-arranca', parte: 'A', async grabar(b) {
      const e = await new Escena('A2-arranca').abrir(b)
      await e.ir(`${VP}/temporadas`); await e.listo()
      await e.cartel('Cuando arranca una temporada: las próximas jornadas, solas', 5500)
      return e.cerrar()
    },
  },
  {
    id: 'A3-tablas', parte: 'A', async grabar(b) {
      const e = await new Escena('A3-tablas').abrir(b)
      await e.ir('/tablas'); await e.listo()
      await e.cartel('Tablas: primero el torneo, después la zona', 1600)
      await e.clic(e.app.getByRole('tab', { name: /clasificación/i }), { pausa: 1200 })
      await e.clic(e.app.getByRole('tab', { name: /zona 2/i }), { pausa: 1500 })
      await e.clic(e.app.getByRole('tab', { name: /copa de oro/i }), { pausa: 900 })
      await e.clic(e.app.locator('.tv-sel2 [role="tab"]', { hasText: /tabla/i }), { pausa: 2200 })
      return e.cerrar()
    },
  },
  {
    id: 'A4-llaves', parte: 'A', async grabar(b) {
      const e = await new Escena('A4-llaves').abrir(b)
      await e.ir('/tablas?ver=llave-4'); await e.listo()
      await e.bajar(380, 1000)
      await e.cartel('Las llaves de los playoffs', 3000)
      await e.bajar(200, 1200)
      await e.pausa(2000)
      return e.cerrar()
    },
  },
  {
    id: 'A5-fixture', parte: 'A', async grabar(b) {
      const e = await new Escena('A5-fixture', { movil: true }).abrir(b)
      await e.ir('/fixture'); await e.listo()
      await e.cartel('El fixture, fecha por fecha', 2000)
      await e.clic(e.app.locator('.tv-sel1 button', { hasText: 'Copa de Oro' }), { pausa: 1200 })
      await e.bajar(520, 1800)
      await e.cartel('Con el resultado y el MVP de cada partido', 3000)
      return e.cerrar()
    },
  },
  {
    id: 'A6-equipo', parte: 'A', async grabar(b) {
      const e = await new Escena('A6-equipo', { movil: true }).abrir(b)
      await e.ir('/equipos/furiosos'); await e.listo()
      await e.cartel('Cada equipo tiene su página', 2600)
      await e.bajar(700, 2000)
      await e.cartel('Plantel, MVPs y resultados', 2400)
      await e.bajar(900, 1800)
      await e.pausa(800)
      return e.cerrar()
    },
  },
  {
    id: 'A7-tienda', parte: 'A', async grabar(b) {
      const e = await new Escena('A7-tienda', { movil: true }).abrir(b)
      await e.ir(`${VP}/tienda-sitio`); await e.listo()
      await e.cartel('La tienda: se elige y se pide por WhatsApp', 1500)
      await e.clic(e.app.locator('.tv-producto .tv-btn').first(), { pausa: 900 })
      const d = e.app.locator('[role="dialog"]').last()
      await e.clic(d.locator('.tv-opciones button', { hasText: /^M$/ }), { pausa: 500 })
      await e.clic(d.locator('.tv-opciones button', { hasText: 'Azul' }), { pausa: 500 })
      await e.clic(d.locator('.tv-btn', { hasText: /agregar al carrito/i }), { pausa: 2200 })
      return e.cerrar()
    },
  },

  // --- Parte B: lo que ve el organizador -----------------------------------------
  { id: 'B0-placa', parte: 'B', placa: true, grabar: b => placa(b, 'B0-placa', placaTitulo({ letra: 'B', titulo: 'Lo que ve<br>el organizador', bajada: 'El panel: torneosantana…/admin' }), 4.5) },
  {
    id: 'B1-login', parte: 'B', async grabar(b) {
      const e = await new Escena('B1-login', { panel: true }).abrir(b)
      await e.ir('/admin/login'); await e.listo()
      await e.cartel('Entrás con tu mail y tu contraseña', 300)
      await e.escribir(e.app.locator('input[name="email"]'), 'organizacion@ejemplo.com')
      await e.escribir(e.app.locator('input[name="password"]'), 'contraseña', { retardo: 90 })
      // No se envía: en el video se pasa directo al panel (vista previa)
      const { x, y } = await e.centro(e.app.getByRole('button', { name: 'Entrar' }))
      await e.moverA(x, y)
      await e.pausa(1600)
      return e.cerrar()
    },
  },
  {
    id: 'B2-torneo', parte: 'B', async grabar(b) {
      const e = await new Escena('B2-torneo', { panel: true }).abrir(b)
      await e.ir(`${VP}/torneos?video=1`); await e.listo()
      await e.cartel('Nuevo torneo: nombre y categoría', 900)
      await e.clic(e.app.getByRole('button', { name: 'Nuevo torneo' }).first(), { pausa: 700 })
      const d = dlg(e)
      await e.escribir(d.locator('input').first(), 'Verano Masculino 2027')
      await e.elegir(d.locator('label:has-text("grupo") select'), '__nuevo')
      await e.escribir(d.locator('input[placeholder="Verano 2027"]'), 'Verano 2027')
      await e.elegir(d.locator('label:has-text("Categoría") select'), 'masculino')
      await e.cartel('Días: sábado y domingo, semana por medio', 600)
      await e.clic(d.getByRole('button', { name: '+ Agregar día' }), { pausa: 500 })
      const h1 = d.locator('.horario').nth(0)
      await e.elegir(h1.locator('label:has-text("Cada cuánto") select'), 'quincenal')
      await e.clic(h1.locator('input[type="date"]'), { pausa: 200 })
      await h1.locator('input[type="date"]').fill('2027-01-09')
      await e.pausa(500)
      await e.clic(d.getByRole('button', { name: '+ Agregar día' }), { pausa: 500 })
      const h2 = d.locator('.horario').nth(1)
      await e.elegir(h2.locator('label:has-text("Día") select'), '7')
      await e.elegir(h2.locator('label:has-text("Cada cuánto") select'), 'quincenal')
      await e.clic(h2.locator('input[type="date"]'), { pausa: 200 })
      await h2.locator('input[type="date"]').fill('2027-01-17')
      await d.locator('.jornadas').scrollIntoViewIfNeeded()
      await e.cartel('Abajo ves los próximos días de juego', 3600)
      await e.clic(d.getByRole('button', { name: 'Crear' }), { pausa: 2000, sonido: 'exito' })
      return e.cerrar()
    },
  },
  {
    id: 'B3-fixture', parte: 'B', async grabar(b) {
      const e = await new Escena('B3-fixture', { panel: true }).abrir(b)
      await e.ir(`${VP}/torneos?video=1&ejemplo=verano`); await e.listo()
      await e.cartel('Sumás los equipos', 600)
      const verano = e.app.locator('.tourn').first()
      await e.clic(verano.getByRole('button', { name: 'Equipos' }), { pausa: 900 })
      const d = dlg(e)
      await e.bajar(0, 10)
      const sel = d.locator('label.fld', { hasText: /^Equipo/ }).locator('select')
      const valor = await sel.locator('option').nth(1).getAttribute('value')
      await e.elegir(sel, valor)
      await e.clic(d.getByRole('button', { name: 'Sumar', exact: true }), { pausa: 1600, sonido: 'exito' })
      await e.clic(d.getByRole('button', { name: 'Listo' }), { pausa: 600 })
      await e.cartel('Generás el fixture: cada fecha ya trae su día', 600)
      await e.clic(verano.getByRole('button', { name: 'Fixture' }), { pausa: 900 })
      const f = dlg(e)
      await e.clic(f.getByRole('button', { name: /ver cómo queda/i }), { pausa: 1800 })
      await f.locator('input[type="date"]').first().scrollIntoViewIfNeeded()
      await e.pausa(1500)
      await f.locator('input[type="date"]').nth(2).scrollIntoViewIfNeeded()
      await e.pausa(1500)
      await e.clic(f.getByRole('button', { name: /guardar fixture/i }), { pausa: 2200, sonido: 'exito' })
      return e.cerrar()
    },
  },
  {
    id: 'B4-resultado', parte: 'B', async grabar(b) {
      const e = await new Escena('B4-resultado', { movil: true }).abrir(b)
      await e.ir(`${VP}/fecha?torneo=2&fecha=7&video=1`); await e.listo()
      await e.cartel('El domingo, desde el celular', 1800)
      const partido = e.app.locator('.match:not(.libre)').first()
      await e.clic(partido.getByRole('button', { name: 'Corregir' }), { pausa: 700 })
      await e.clic(e.app.locator('dialog[open] .btn', { hasText: 'Corregir' }), { pausa: 600 })
      await e.cartel('Elegís los sets: se guarda solo', 300)
      const local = partido.locator('.sel.l select')
      const visit = await partido.locator('.sel.v select').inputValue()
      await e.elegir(local, visit === '2' ? (await local.inputValue() === '0' ? '1' : '0') : '2')
      e.evento('exito', {}, 0.3) // "✓ Guardado"
      await e.pausa(1500)
      const mvp = partido.locator('select.mvp')
      const opcion = await mvp.locator('optgroup option').nth(1).getAttribute('value')
      await e.elegir(mvp, opcion)
      e.evento('exito', {}, 0.3)
      await e.pausa(1400)
      await e.app.locator('h2', { hasText: 'Así queda la tabla' }).scrollIntoViewIfNeeded()
      await e.cartel('La tabla se recalcula sola', 3000)
      return e.cerrar()
    },
  },
  {
    id: 'B5-copas', parte: 'B', async grabar(b) {
      const e = await new Escena('B5-copas', { panel: true }).abrir(b)
      await e.ir(`${VP}/torneos?video=1`); await e.listo()
      await e.cartel('Con un toque se arman las copas', 500)
      await e.clic(e.app.getByRole('button', { name: 'Armar copas' }).first(), { pausa: 1000 })
      await dlg(e).locator('.tcard').first().scrollIntoViewIfNeeded()
      await e.pausa(2600)
      await e.clic(dlg(e).getByRole('button', { name: 'Cancelar' }), { pausa: 400 })
      await e.ir(`${VP}/playoffs?video=1`)
      await e.cartel('Playoffs: la llave se arma sola con la tabla', 1500)
      await e.bajar(420, 1500)
      await e.pausa(1200)
      await e.bajar(520, 1500)
      await e.cartel('Y te dice el campeón', 2200)
      return e.cerrar()
    },
  },
  {
    id: 'B6-sancion', parte: 'B', async grabar(b) {
      const e = await new Escena('B6-sancion', { panel: true }).abrir(b)
      await e.ir(`${VP}/sanciones?video=1`); await e.listo()
      await e.cartel('Una sanción: la tabla descuenta sola', 600)
      await e.escribir(e.app.locator('input[placeholder="Mala conducta con el árbitro"]'), 'Mala conducta con el árbitro')
      await e.escribir(e.app.locator('label:has-text("Puntos que se descuentan") input'), '2', { retardo: 120 })
      await e.clic(e.app.getByRole('button', { name: 'Agregar' }), { pausa: 2400, sonido: 'exito' })
      return e.cerrar()
    },
  },
  {
    id: 'B7-cuotas', parte: 'B', async grabar(b) {
      const e = await new Escena('B7-cuotas', { panel: true }).abrir(b)
      await e.ir(`${VP}/pagos?video=1`); await e.listo()
      await e.cartel('Generás la cuota de la fecha para todos', 400)
      await e.clic(e.app.locator('nav .btn', { hasText: 'Cuotas' }), { pausa: 700 })
      await e.escribir(e.app.locator('input[placeholder="Fecha 9"]'), 'Fecha 1')
      await e.escribir(e.app.locator('input[placeholder="Sin valor por defecto"]'), '25000')
      await e.clic(e.app.getByRole('button', { name: 'Generar' }), { pausa: 2200, sonido: 'exito' })
      await e.clic(e.app.locator('nav .btn', { hasText: 'Links' }), { pausa: 800 })
      await e.cartel('A cada equipo le mandás su link por WhatsApp', 500)
      await e.clic(e.app.getByRole('button', { name: 'WhatsApp' }).first(), { pausa: 2600 })
      return e.cerrar()
    },
  },
  {
    id: 'B8-comprobantes', parte: 'B', async grabar(b) {
      const e = await new Escena('B8-comprobantes', { panel: true }).abrir(b)
      await e.ir(`${VP}/pagos?video=1`); await e.listo()
      await e.cartel('Llegan los comprobantes', 2000)
      await e.clic(e.app.getByRole('button', { name: 'Aprobar' }).first(), { pausa: 900 })
      await e.cartel('Aprobás: el pago se aplica solo', 1500)
      await e.clic(dlg(e).getByRole('button', { name: 'Aprobar' }), { pausa: 2000, sonido: 'exito' })
      await e.clic(e.app.getByRole('button', { name: 'Rechazar' }).first(), { pausa: 800 })
      await e.cartel('Rechazás con un motivo: el equipo lo ve', 300)
      await e.escribir(dlg(e).locator('input'), 'No se ve el monto')
      await e.clic(dlg(e).getByRole('button', { name: 'Rechazar' }), { pausa: 2200, sonido: 'rechazo' })
      return e.cerrar()
    },
  },
  {
    id: 'B9-sponsors', parte: 'B', async grabar(b) {
      const e = await new Escena('B9-sponsors', { panel: true }).abrir(b)
      await e.ir(`${VP}/sponsors?video=1`); await e.listo()
      await e.cartel('Sponsors: ves cómo quedan en la web', 600)
      await e.clic(e.app.getByRole('button', { name: 'Editar' }).first(), { pausa: 800 })
      await dlg(e).locator('.vista-sponsor').scrollIntoViewIfNeeded()
      await e.pausa(3000)
      await e.clic(dlg(e).getByRole('button', { name: 'Cancelar' }), { pausa: 300 })
      await e.ir(`${VP}/ajustes?video=1`)
      await e.cartel('Los textos de la web, sin programar', 600)
      await e.escribir(e.app.locator('input[placeholder="Temporada 2027"]'), 'Verano 2027')
      await e.app.getByRole('button', { name: 'Guardar textos' }).scrollIntoViewIfNeeded()
      await e.clic(e.app.getByRole('button', { name: 'Guardar textos' }), { pausa: 2600, sonido: 'exito' })
      return e.cerrar()
    },
  },

  // --- Parte C: lo que ve cada equipo ----------------------------------------------
  { id: 'C0-placa', parte: 'C', placa: true, grabar: b => placa(b, 'C0-placa', placaTitulo({ letra: 'C', titulo: 'Lo que ve<br>cada equipo', bajada: 'Su link privado, en el celular' }), 4.5) },
  {
    id: 'C1-whatsapp', parte: 'C', async grabar(b) {
      const e = await new Escena('C1-whatsapp').abrir(b)
      await e.page.goto(BASE + '/no-existe', { waitUntil: 'networkidle' })
      await e.page.evaluate(h => { document.body.innerHTML = h; document.body.style.zoom = '1' }, burbujaWhatsapp())
      await e.listo()
      e.evento('placa', { variante: 'suave' })
      e.evento('mensaje', {}, 0.55) // la burbuja entra a los 0,5 s
      await e.page.evaluate(() => document.body.classList.add('v-anima'))
      await e.pausa(600)
      e.evento('cartel')
      await e.page.evaluate(() => window.__video.cartel('Al capitán le llega su link', 'derecha'))
      await e.pausa(4200)
      return e.cerrar()
    },
  },
  {
    id: 'C2-cuenta', parte: 'C', async grabar(b) {
      const e = await new Escena('C2-cuenta', { movil: true }).abrir(b)
      await e.ir('/equipo/vista-previa'); await e.listo()
      await e.cartel('Ve cuánto debe, cuota por cuota', 2400)
      await e.bajar(720, 2200)
      await e.pausa(1800)
      return e.cerrar()
    },
  },
  {
    id: 'C3-transferencia', parte: 'C', async grabar(b) {
      const e = await new Escena('C3-transferencia', { movil: true }).abrir(b)
      await e.ir('/equipo/vista-previa'); await e.listo()
      await e.cartel('Copia los datos para transferir', 400)
      await e.clic(e.app.locator('button.opt', { hasText: 'Te paso el alias' }), { pausa: 900 })
      const d = e.app.locator('dialog[open]')
      await e.clic(d.locator('.dato', { hasText: 'ALIAS' }).getByRole('button', { name: 'Copiar' }), { pausa: 2400, sonido: 'exito' })
      return e.cerrar()
    },
  },
  {
    id: 'C4-subir', parte: 'C', async grabar(b) {
      const e = await new Escena('C4-subir', { movil: true }).abrir(b)
      await e.ir('/equipo/vista-previa'); await e.listo()
      await e.cartel('Sube la foto del comprobante', 400)
      await e.clic(e.app.locator('button.opt', { hasText: 'subir comprobante' }), { pausa: 800 })
      const d = e.app.locator('dialog[open]')
      const archivo = d.locator('input[type="file"]')
      const { x, y } = await e.centro(archivo)
      await e.moverA(x, y)
      e.evento('clic')
      await e.page.evaluate(({ a, b }) => window.__video.clic(a, b), { a: x, b: y })
      await archivo.setInputFiles(path.join(DIR_CLIPS, 'comprobante-ejemplo.png'))
      await e.pausa(900)
      await e.escribir(d.locator('label:has-text("Monto") input'), '25000')
      await e.clic(d.getByRole('button', { name: 'Enviar comprobante' }), { pausa: 1800, sonido: 'exito' })
      await e.app.locator('h2', { hasText: 'Mis comprobantes' }).scrollIntoViewIfNeeded()
      await e.cartel('Queda "en revisión"', 2800)
      return e.cerrar()
    },
  },
  {
    id: 'C5-aprobado', parte: 'C', async grabar(b) {
      const e = await new Escena('C5-aprobado', { movil: true }).abrir(b)
      await e.ir('/equipo/vista-previa?paso=aprobado'); await e.listo()
      e.evento('exito', {}, 0.2)
      await e.cartel('Cuando lo aprobás, lo ve al toque', 2200)
      await e.app.locator('h2', { hasText: 'Mis comprobantes' }).scrollIntoViewIfNeeded()
      await e.pausa(2600)
      return e.cerrar()
    },
  },

  // --- Cierre ----------------------------------------------------------------------
  {
    id: 'Z-cierre', parte: 'Z', placa: true,
    grabar: b => placa(b, 'Z-cierre', placaCierre([
      'Crear torneo', 'Fixture con días', 'Cargar resultados', 'Las tablas se actualizan solas',
      'Cuotas', 'Link al equipo', 'Comprobante', 'Aprobar',
    ]), 15, { tipo: 'cierre', pasos: 8 }),
  },
]

module.exports = { ESCENAS }
