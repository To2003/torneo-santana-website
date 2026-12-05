'use client'

import { useMemo, useState, type ReactNode } from 'react'
import type { ComprobanteAdmin, PantallaPlata } from '@/lib/admin/datos'
import type { Resultado } from '@/lib/admin/servidor'
import { ETIQUETA_ESTADO, estadoComprobante, etiquetaMetodo, fechaCorta, METODOS, normalizarDatosPago, type DatosPago } from '@/lib/plata/esquema'
import { comprimirImagen, extensionDe, TIPOS_COMPROBANTE, validarArchivo } from '@/lib/imagenes'
import { createClient } from '@/lib/supabase/client'
import { Encabezado } from '@/components/admin/shell'
import { Boton, Campo, Escudo, Interruptor, Modal, Pill, Tarjeta, Vacio, pesos, useAccion, useAvisos } from '@/components/admin/ui'
import {
  aprobarComprobante, crearGasto, crearOLRegenerarLink, generarCargos, guardarConcepto, guardarDatosPago,
  guardarItem, quitarGasto, quitarItem, rechazarComprobante, registrarPago, verArchivo,
} from '@/app/admin/(panel)/pagos/acciones'

type Seccion = 'resumen' | 'comprobantes' | 'cuotas' | 'links' | 'gastos' | 'inventario' | 'datos'
const hoy = () => new Date().toISOString().slice(0, 10)
const numero = (v: string) => Number(v.replace(/\./g, '').replace(',', '.'))

export function PlataPantalla(props: PantallaPlata & { soloLectura?: boolean }) {
  const pendientes = props.comprobantes.filter(c => estadoComprobante(c.estado) === 'pendiente')
  const [seccion, setSeccion] = useState<Seccion>(pendientes.length ? 'comprobantes' : 'resumen')
  // Cada acción con su clave: solo el botón tocado muestra que está trabajando,
  // hasta que los números nuevos están en pantalla
  const acc = useAccion(props.soloLectura)
  function correr<T>(clave: string, accion: () => Promise<Resultado<T>>, ok: string, alTerminar?: (dato: T) => void) {
    acc.correr(clave, accion, { ok, alTerminar })
  }

  const secciones: [Seccion, string][] = [
    ['resumen', 'Resumen'], ['comprobantes', `Comprobantes${pendientes.length ? ` (${pendientes.length})` : ''}`],
    ['cuotas', 'Cuotas'], ['links', 'Links'], ['gastos', 'Gastos'], ['inventario', 'Inventario'], ['datos', 'Datos de pago'],
  ]
  const ctx = { ...props, correr, pendiente: acc.pendiente, ocupado: acc.ocupado }

  return (
    <>
      <Encabezado titulo="Pagos y gastos" />
      <div className="wrap">
        <nav className="row" aria-label="Secciones" style={{ marginBottom: 14, flexWrap: 'nowrap', overflowX: 'auto', gap: 6 }}>
          {secciones.map(([id, nombre]) => (
            <Boton key={id} className="fijo" chico variante={seccion === id ? 'pri' : 'normal'} aria-pressed={seccion === id} onClick={() => setSeccion(id)}>{nombre}</Boton>
          ))}
        </nav>
        {seccion === 'resumen' && <Resumen {...ctx} />}
        {seccion === 'comprobantes' && <Comprobantes {...ctx} />}
        {seccion === 'cuotas' && <Cuotas {...ctx} />}
        {seccion === 'links' && <Links {...ctx} />}
        {seccion === 'gastos' && <Gastos {...ctx} />}
        {seccion === 'inventario' && <Inventario {...ctx} />}
        {seccion === 'datos' && <DatosDePago {...ctx} />}
      </div>
    </>
  )
}

type Ctx = PantallaPlata & {
  soloLectura?: boolean
  pendiente: boolean
  ocupado: (clave: string) => boolean
  correr: <T>(clave: string, accion: () => Promise<Resultado<T>>, ok: string, alTerminar?: (dato: T) => void) => void
}

function nombreEquipo(ctx: Ctx, id: number) {
  return ctx.equipos.find(e => e.id === id)?.nombre ?? ctx.deudas.find(d => d.equipo_id === id)?.equipo ?? `Equipo ${id}`
}

// Cuánto se pagó de cada cargo (para mostrar, la cuenta real la hace la base)
function pagadoPorCargo(ctx: Ctx) {
  const m = new Map<number, number>()
  for (const p of ctx.pagos) if (p.cargo_id !== null) m.set(p.cargo_id, (m.get(p.cargo_id) ?? 0) + Number(p.monto))
  return m
}

function cargosPendientes(ctx: Ctx, equipoId: number) {
  const pagado = pagadoPorCargo(ctx)
  return ctx.cargos
    .filter(c => c.equipo_id === equipoId)
    .map(c => ({ ...c, falta: Number(c.monto) - (pagado.get(c.id) ?? 0) }))
    .filter(c => c.falta > 0)
}

function detalleCargo(ctx: Ctx, c: { concepto_id: number | null; periodo: string | null }) {
  return [ctx.conceptos.find(x => x.id === c.concepto_id)?.nombre, c.periodo].filter(Boolean).join(' · ') || 'Cargo'
}

// --- Resumen y cuenta por equipo ---------------------------------------------------------

function Resumen(ctx: Ctx) {
  const [cobrar, setCobrar] = useState<number | null>(null)
  const [ver, setVer] = useState<number | null>(null)
  const debe = ctx.deudas.reduce((a, d) => a + Math.max(0, Number(d.saldo)), 0)
  const entro = ctx.pagos.reduce((a, p) => a + Number(p.monto), 0)
  const salio = ctx.gastos.reduce((a, g) => a + Number(g.monto), 0)
  const porMetodo = new Map<string, number>()
  for (const p of ctx.pagos) porMetodo.set(etiquetaMetodo(p.metodo), (porMetodo.get(etiquetaMetodo(p.metodo)) ?? 0) + Number(p.monto))

  return (
    <>
      <Tarjeta titulo="Resumen">
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))' }}>
          <Cifra titulo="Se debe" valor={pesos(debe)} color="var(--crit)" />
          <Cifra titulo="Entró" valor={pesos(entro)} color="var(--good)" />
          <Cifra titulo="Gastos" valor={pesos(salio)} />
          <Cifra titulo="Resultado" valor={pesos(entro - salio)} color={entro - salio >= 0 ? 'var(--good)' : 'var(--crit)'} />
        </div>
        {porMetodo.size > 0 && <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginTop: 12 }}>{[...porMetodo].map(([k, v]) => <Pill key={k}>{k}: {pesos(v)}</Pill>)}</div>}
      </Tarjeta>
      <Tarjeta titulo="Cuenta por equipo">
        <p className="hint">Sale de la base (v_deuda_equipos). Los que tienen comprobantes esperando revisión están marcados.</p>
        {ctx.deudas.length === 0 ? <Vacio>Todavía no hay cuotas generadas. Andá a “Cuotas”.</Vacio> : (
          <div className="filas">
            {ctx.deudas.map(d => {
              const e = ctx.equipos.find(x => x.id === d.equipo_id)
              return (
                <div key={d.equipo_id} className={`fila ${d.comprobantes_pendientes > 0 ? 'destacada' : ''}`}>
                  <span className="principal">
                    <Escudo nombre={d.equipo} color={e?.color} logo={e?.logo} tamano="sm" />
                    <span style={{ minWidth: 0 }}>
                      <b>{d.equipo}</b>
                      <span className="detalle">Cargado {pesos(d.cargado)} · pagado {pesos(d.pagado)}</span>
                    </span>
                  </span>
                  {d.comprobantes_pendientes > 0 && <Pill tipo="warnp">{d.comprobantes_pendientes} EN REVISIÓN</Pill>}
                  {Number(d.saldo) > 0 ? <Pill tipo="due">debe {pesos(d.saldo)}</Pill> : <Pill tipo="on">al día</Pill>}
                  <div className="acciones">
                    <Boton chico onClick={() => setCobrar(d.equipo_id)}>Registrar pago</Boton>
                    <Boton chico onClick={() => setVer(d.equipo_id)}>Ver</Boton>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Tarjeta>
      {cobrar !== null && <RegistrarPago ctx={ctx} equipoId={cobrar} onCerrar={() => setCobrar(null)} />}
      {ver !== null && <DetalleEquipo ctx={ctx} equipoId={ver} onCerrar={() => setVer(null)} />}
    </>
  )
}

function Cifra({ titulo, valor, color }: { titulo: string; valor: string; color?: string }) {
  return <div className="tcard"><span className="meta"><span className="sm">{titulo}</span><span className="big-num" style={{ color }}>{valor}</span></span></div>
}

function ElegirCargos({ ctx, equipoId, elegidos, setElegidos }: { ctx: Ctx; equipoId: number; elegidos: number[]; setElegidos: (v: number[]) => void }) {
  const lista = cargosPendientes(ctx, equipoId)
  if (lista.length === 0) return <p className="hint">Este equipo no tiene cuotas pendientes.</p>
  return (
    <div style={{ marginTop: 6 }}>
      <p className="hint" style={{ marginBottom: 6 }}>¿A qué cuotas se aplica? Si no marcás ninguna, se aplica a las más viejas primero.</p>
      {lista.map(c => (
        <label key={c.id} className="tog" style={{ padding: '6px 0', cursor: 'pointer' }}>
          <input type="checkbox" checked={elegidos.includes(c.id)} style={{ width: 20, height: 20 }}
            onChange={e => setElegidos(e.target.checked ? [...elegidos, c.id] : elegidos.filter(x => x !== c.id))} />
          {detalleCargo(ctx, c)} · falta {pesos(c.falta)}{c.vence_el ? ` · vence ${fechaCorta(c.vence_el)}` : ''}
        </label>
      ))}
    </div>
  )
}

function RegistrarPago({ ctx, equipoId, onCerrar }: { ctx: Ctx; equipoId: number; onCerrar: () => void }) {
  const saldo = Number(ctx.deudas.find(d => d.equipo_id === equipoId)?.saldo ?? 0)
  const [monto, setMonto] = useState(saldo > 0 ? String(Math.round(saldo)) : '')
  const [metodo, setMetodo] = useState<string>('efectivo')
  const [fecha, setFecha] = useState(hoy())
  const [nota, setNota] = useState('')
  const [cargos, setCargos] = useState<number[]>([])
  return (
    <Modal abierto titulo={`Registrar pago · ${nombreEquipo(ctx, equipoId)}`} onCerrar={onCerrar}
      pie={<><Boton onClick={onCerrar} disabled={ctx.pendiente}>Cancelar</Boton><Boton variante="pri" cargando={ctx.ocupado('pago')} trabajando="Registrando…"
        onClick={() => ctx.correr('pago', () => registrarPago({ equipoId, monto: numero(monto), metodo, fecha, nota, cargoIds: cargos }), `${pesos(numero(monto))} registrado`, onCerrar)}>Registrar</Boton></>}>
      <p className="hint">Para lo que se cobra en la cancha. El método es un dato, no una condición: el pago se registra igual venga por donde venga.</p>
      <div className="row">
        <Campo etiqueta="Monto"><input inputMode="decimal" value={monto} onChange={e => setMonto(e.target.value)} /></Campo>
        <Campo etiqueta="Método"><select value={metodo} onChange={e => setMetodo(e.target.value)}>{METODOS.map(m => <option key={m.valor} value={m.valor}>{m.etiqueta}</option>)}</select></Campo>
        <Campo etiqueta="Fecha"><input type="date" value={fecha} onChange={e => setFecha(e.target.value)} /></Campo>
      </div>
      <Campo etiqueta="Nota (opcional)" style={{ marginTop: 10 }}><input value={nota} onChange={e => setNota(e.target.value)} placeholder="Recibió Chris" /></Campo>
      <ElegirCargos ctx={ctx} equipoId={equipoId} elegidos={cargos} setElegidos={setCargos} />
      <p className="hint" style={{ margin: '10px 0 0' }}>Saldo actual: {pesos(saldo)}</p>
    </Modal>
  )
}

function DetalleEquipo({ ctx, equipoId, onCerrar }: { ctx: Ctx; equipoId: number; onCerrar: () => void }) {
  const cargos = ctx.cargos.filter(c => c.equipo_id === equipoId)
  const ids = new Set(cargos.map(c => c.id))
  const pagos = ctx.pagos.filter(p => p.cargo_id !== null && ids.has(p.cargo_id))
  const pagado = pagadoPorCargo(ctx)
  return (
    <Modal abierto ancho titulo={`Cuenta de ${nombreEquipo(ctx, equipoId)}`} onCerrar={onCerrar} pie={<Boton onClick={onCerrar}>Cerrar</Boton>}>
      <div className="grupo">Cuotas</div>
      {cargos.length === 0 ? <Vacio>Sin cuotas.</Vacio> : (
        <div className="scroller"><table><tbody>
          {cargos.map(c => {
            const falta = Number(c.monto) - (pagado.get(c.id) ?? 0)
            return <tr key={c.id}><td>{detalleCargo(ctx, c)}</td><td className="muted">{c.vence_el ? `vence ${fechaCorta(c.vence_el)}` : ''}</td>
              <td className="num">{pesos(c.monto)}</td><td className="num">{falta > 0 ? <Pill tipo="due">falta {pesos(falta)}</Pill> : <Pill tipo="on">pagada</Pill>}</td></tr>
          })}
        </tbody></table></div>
      )}
      <div className="grupo">Pagos</div>
      {pagos.length === 0 ? <Vacio>Todavía no pagó nada.</Vacio> : (
        <div className="scroller"><table><tbody>
          {pagos.map(p => <tr key={p.id}><td>{fechaCorta(p.fecha ?? p.creado_en)}</td><td><Pill>{etiquetaMetodo(p.metodo)}</Pill></td><td className="muted">{p.nota}</td><td className="num">{pesos(p.monto)}</td></tr>)}
        </tbody></table></div>
      )}
    </Modal>
  )
}

// --- Bandeja de comprobantes ------------------------------------------------------------

function Comprobantes(ctx: Ctx) {
  const { toast } = useAvisos()
  const [aprobar, setAprobar] = useState<ComprobanteAdmin | null>(null)
  const [rechazar, setRechazar] = useState<ComprobanteAdmin | null>(null)
  const [archivo, setArchivo] = useState<{ url: string; pdf: boolean } | null>(null)
  const pendientes = ctx.comprobantes.filter(c => estadoComprobante(c.estado) === 'pendiente')
  const revisados = ctx.comprobantes.filter(c => estadoComprobante(c.estado) !== 'pendiente').slice(0, 30)

  const [abriendo, setAbriendo] = useState<number | null>(null)
  async function ver(c: ComprobanteAdmin) {
    if (ctx.soloLectura) return toast('Vista previa: no se abren archivos')
    if (!c.archivo_path) return toast('Este comprobante no tiene archivo', 'mal')
    setAbriendo(c.id)
    const r = await verArchivo(c.archivo_path).catch(() => ({ ok: false as const, error: 'No se pudo conectar con el servidor.' }))
    setAbriendo(null)
    if (!r.ok) return toast(r.error, 'mal')
    setArchivo({ url: r.data, pdf: /\.pdf($|\?)/i.test(c.archivo_path) })
  }

  const fila = (c: ComprobanteAdmin, conAcciones: boolean) => {
    const e = ctx.equipos.find(x => x.id === c.equipo_id)
    const estado = estadoComprobante(c.estado)
    return (
      <div key={c.id} className="fila">
        <span className="principal">
          <Escudo nombre={e?.nombre ?? '?'} color={e?.color} logo={e?.logo} tamano="sm" />
          <span style={{ minWidth: 0 }}>
            <b>{e?.nombre}</b>
            <span className="detalle">{fechaCorta(c.fecha_pago ?? c.creado_en)} · {etiquetaMetodo(c.metodo)}{c.nota ? ` · ${c.nota}` : ''}</span>
            {estado === 'rechazado' && c.motivo_rechazo && <span className="detalle" style={{ color: 'var(--crit)' }}>{c.motivo_rechazo}</span>}
          </span>
        </span>
        <span className="monto">{pesos(c.monto)}</span>
        {!conAcciones && <Pill tipo={estado === 'aprobado' ? 'on' : 'due'}>{ETIQUETA_ESTADO[estado].toUpperCase()}</Pill>}
        <div className="acciones">
          <Boton chico cargando={abriendo === c.id} trabajando="Abriendo…" onClick={() => ver(c)}>Ver</Boton>
          {conAcciones && <>
            <Boton chico variante="pri" onClick={() => setAprobar(c)}>Aprobar</Boton>
            <Boton chico variante="danger" onClick={() => setRechazar(c)}>Rechazar</Boton>
          </>}
        </div>
      </div>
    )
  }

  return (
    <>
      <Tarjeta titulo="Para revisar" extra={<Pill tipo={pendientes.length ? 'warnp' : 'off'}>{pendientes.length}</Pill>}>
        <p className="hint">Los capitanes suben el comprobante desde su link. Al aprobarlo, el pago se reparte solo entre las deudas del equipo.</p>
        {pendientes.length === 0 ? <Vacio>No hay comprobantes esperando revisión.</Vacio> : (
          <div className="filas">{pendientes.map(c => fila(c, true))}</div>
        )}
      </Tarjeta>
      {revisados.length > 0 && (
        <Tarjeta titulo="Últimos revisados">
          <div className="filas">{revisados.map(c => fila(c, false))}</div>
        </Tarjeta>
      )}

      {aprobar && <AprobarComprobante ctx={ctx} c={aprobar} onCerrar={() => setAprobar(null)} />}
      {rechazar && <RechazarComprobante ctx={ctx} c={rechazar} onCerrar={() => setRechazar(null)} />}
      {archivo && (
        <Modal abierto ancho titulo="Comprobante" onCerrar={() => setArchivo(null)}
          pie={<><a className="btn" href={archivo.url} target="_blank" rel="noopener noreferrer">Abrir aparte</a><Boton onClick={() => setArchivo(null)}>Cerrar</Boton></>}>
          {archivo.pdf
            ? <p>Es un PDF. <a href={archivo.url} target="_blank" rel="noopener noreferrer">Abrilo acá</a> (el link dura un minuto).</p>
            // eslint-disable-next-line @next/next/no-img-element -- URL firmada temporal de un bucket privado
            : <img src={archivo.url} alt="Comprobante" style={{ maxWidth: '100%', borderRadius: 8 }} />}
        </Modal>
      )}
    </>
  )
}

function AprobarComprobante({ ctx, c, onCerrar }: { ctx: Ctx; c: ComprobanteAdmin; onCerrar: () => void }) {
  const [cargos, setCargos] = useState<number[]>([])
  const saldo = Number(ctx.deudas.find(d => d.equipo_id === c.equipo_id)?.saldo ?? 0)
  return (
    <Modal abierto titulo={`Aprobar ${pesos(c.monto)} · ${nombreEquipo(ctx, c.equipo_id)}`} onCerrar={onCerrar}
      pie={<><Boton onClick={onCerrar} disabled={ctx.pendiente}>Cancelar</Boton><Boton variante="pri" cargando={ctx.ocupado('aprobar')} trabajando="Aprobando…"
        onClick={() => ctx.correr('aprobar', () => aprobarComprobante(c.id, cargos), 'Comprobante aprobado · el pago ya se aplicó', onCerrar)}>Aprobar</Boton></>}>
      {Number(c.monto) > saldo && <div className="warnbox" style={{ marginTop: 0, marginBottom: 10 }}>El monto ({pesos(c.monto)}) es mayor a lo que debe el equipo ({pesos(saldo)}). La base puede rechazarlo.</div>}
      <ElegirCargos ctx={ctx} equipoId={c.equipo_id} elegidos={cargos} setElegidos={setCargos} />
    </Modal>
  )
}

function RechazarComprobante({ ctx, c, onCerrar }: { ctx: Ctx; c: ComprobanteAdmin; onCerrar: () => void }) {
  const [motivo, setMotivo] = useState('')
  return (
    <Modal abierto titulo={`Rechazar comprobante · ${nombreEquipo(ctx, c.equipo_id)}`} onCerrar={onCerrar}
      pie={<><Boton onClick={onCerrar} disabled={ctx.pendiente}>Cancelar</Boton><Boton variante="danger" cargando={ctx.ocupado('rechazar')} trabajando="Rechazando…" disabled={!motivo.trim()}
        onClick={() => ctx.correr('rechazar', () => rechazarComprobante(c.id, motivo), 'Comprobante rechazado', onCerrar)}>Rechazar</Boton></>}>
      <Campo etiqueta="Motivo (el capitán lo ve en su página)">
        <input value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="No se lee el monto" autoFocus />
      </Campo>
    </Modal>
  )
}

// --- Cuotas: generar cargos y conceptos ------------------------------------------------------

function Cuotas(ctx: Ctx) {
  const activos = ctx.conceptos.filter(c => c.activo)
  const [torneoId, setTorneoId] = useState<number | ''>(ctx.torneos.find(t => t.activo)?.id ?? ctx.torneos[0]?.id ?? '')
  const [conceptoId, setConceptoId] = useState<number | ''>(activos[0]?.id ?? '')
  const [periodo, setPeriodo] = useState('')
  const [monto, setMonto] = useState(activos[0]?.monto_sugerido ? String(activos[0].monto_sugerido) : '')
  const [vence, setVence] = useState('')
  const [concepto, setConcepto] = useState<{ id?: number; nombre: string; monto: string; activo: boolean } | null>(null)

  return (
    <>
      <Tarjeta titulo="Generar cuotas">
        <p className="hint">Crea una cuota para cada equipo inscripto en el torneo. Si la repetís, no se duplica. El monto lo ponés vos: se guarda en cada cuota, así un aumento no cambia lo que ya se cobró.</p>
        {activos.length === 0 && <div className="infobox" style={{ marginTop: 0, marginBottom: 10 }}>Primero creá un concepto (por ejemplo “Cuota por fecha”) acá abajo.</div>}
        <div className="row">
          <Campo etiqueta="Torneo"><select value={torneoId} onChange={e => setTorneoId(Number(e.target.value))}>{ctx.torneos.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select></Campo>
          <Campo etiqueta="Concepto"><select value={conceptoId} onChange={e => {
            const id = Number(e.target.value); setConceptoId(id)
            const sug = ctx.conceptos.find(c => c.id === id)?.monto_sugerido
            if (sug) setMonto(String(sug))
          }}>{activos.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></Campo>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <Campo etiqueta="Período"><input value={periodo} onChange={e => setPeriodo(e.target.value)} placeholder="Fecha 9" /></Campo>
          <Campo etiqueta="Monto por equipo"><input inputMode="decimal" value={monto} onChange={e => setMonto(e.target.value)} placeholder="Sin valor por defecto" /></Campo>
          <Campo etiqueta="Vence (opcional)"><input type="date" value={vence} onChange={e => setVence(e.target.value)} /></Campo>
          <Boton className="fijo" variante="pri" disabled={torneoId === '' || conceptoId === ''} cargando={ctx.ocupado('cuotas')} trabajando="Generando…"
            onClick={() => torneoId !== '' && conceptoId !== '' && ctx.correr('cuotas', () => generarCargos({ torneoId, conceptoId, periodo, monto: numero(monto), vence: vence || null }), `Cuotas de “${periodo}” generadas`)}>Generar</Boton>
        </div>
      </Tarjeta>
      <Tarjeta titulo="Conceptos" extra={<Boton chico onClick={() => setConcepto({ nombre: '', monto: '', activo: true })}>Nuevo concepto</Boton>}>
        {ctx.conceptos.length === 0 ? <Vacio>Todavía no hay conceptos.</Vacio> : (
          <div className="scroller"><table><tbody>
            {ctx.conceptos.map(c => (
              <tr key={c.id}><td><b>{c.nombre}</b></td><td className="muted">{c.monto_sugerido ? `sugerido ${pesos(c.monto_sugerido)}` : 'sin monto sugerido'}</td>
                <td><Pill tipo={c.activo ? 'on' : 'off'}>{c.activo ? 'ACTIVO' : 'PAUSADO'}</Pill></td>
                <td className="num"><Boton chico onClick={() => setConcepto({ id: c.id, nombre: c.nombre, monto: c.monto_sugerido ? String(c.monto_sugerido) : '', activo: c.activo })}>Editar</Boton></td></tr>
            ))}
          </tbody></table></div>
        )}
      </Tarjeta>
      {concepto && (
        <Modal abierto titulo={concepto.id ? 'Editar concepto' : 'Nuevo concepto'} onCerrar={() => setConcepto(null)}
          pie={<><Boton onClick={() => setConcepto(null)} disabled={ctx.pendiente}>Cancelar</Boton><Boton variante="pri" cargando={ctx.ocupado('concepto')} onClick={() => ctx.correr('concepto',
            () => guardarConcepto({ id: concepto.id, nombre: concepto.nombre, montoSugerido: concepto.monto ? numero(concepto.monto) : null, activo: concepto.activo }),
            'Concepto guardado', () => setConcepto(null))}>Guardar</Boton></>}>
          <div className="pila">
            <Campo etiqueta="Nombre"><input value={concepto.nombre} onChange={e => setConcepto({ ...concepto, nombre: e.target.value })} placeholder="Cuota por fecha" /></Campo>
            <Campo etiqueta="Monto sugerido (opcional)" ayuda="Solo precarga el campo al generar cuotas."><input inputMode="decimal" value={concepto.monto} onChange={e => setConcepto({ ...concepto, monto: e.target.value })} /></Campo>
            <span className="tog"><Interruptor activo={concepto.activo} etiqueta="Activo" onCambio={v => setConcepto({ ...concepto, activo: v })} /> Activo</span>
          </div>
        </Modal>
      )}
    </>
  )
}

// --- Links por equipo -------------------------------------------------------------------------

function Links(ctx: Ctx) {
  const { toast, confirmar } = useAvisos()
  const [origen] = useState(() => (typeof window !== 'undefined' ? window.location.origin : ''))
  const equipos = useMemo(() => {
    const conDeuda = new Set(ctx.deudas.map(d => d.equipo_id))
    return ctx.equipos.filter(e => e.activo || conDeuda.has(e.id))
  }, [ctx.equipos, ctx.deudas])
  const link = (token: string) => `${origen}/equipo/${token}`

  async function copiar(texto: string) {
    try { await navigator.clipboard.writeText(texto); toast('Link copiado') } catch { toast('No se pudo copiar: mantené apretado el link', 'mal') }
  }
  function whatsapp(equipoId: number, nombre: string, token: string) {
    const saldo = Number(ctx.deudas.find(d => d.equipo_id === equipoId)?.saldo ?? 0)
    const texto = `Hola! Este es el link de la cuenta de ${nombre} en el Torneo Santana${saldo > 0 ? ` (saldo: ${pesos(saldo)})` : ''}. Ahí ves lo que deben y podés subir el comprobante cuando pagues: ${link(token)}`
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener,noreferrer')
  }
  async function regenerar(equipoId: number, nombre: string) {
    const ok = await confirmar({ titulo: 'Cambiar el link', mensaje: `El link viejo de ${nombre} deja de andar. Usalo si el link se filtró.`, confirmar: 'Cambiar link', peligro: true })
    if (ok) ctx.correr(`link-${equipoId}`, () => crearOLRegenerarLink(equipoId, true), 'Link nuevo creado: mandáselo al capitán')
  }

  return (
    <Tarjeta titulo="Links de cada equipo">
      <p className="hint">Cada capitán tiene un link privado (sin usuario ni contraseña) donde ve lo que debe y sube comprobantes. No lo publiques: quien lo tenga ve la cuenta del equipo.</p>
      <div className="scroller"><table><tbody>
        {equipos.map(e => {
          const t = ctx.tokens.find(x => x.equipo_id === e.id)
          return (
            <tr key={e.id}>
              <td><span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Escudo nombre={e.nombre} color={e.color} logo={e.logo} tamano="sm" /><b>{e.nombre}</b></span></td>
              <td className="num"><div className="acciones">
                {t ? <>
                  <Boton chico onClick={() => copiar(link(t.token))}>Copiar link</Boton>
                  <Boton chico onClick={() => whatsapp(e.id, e.nombre, t.token)}>WhatsApp</Boton>
                  <Boton chico variante="danger" cargando={ctx.ocupado(`link-${e.id}`)} trabajando="Cambiando…" onClick={() => regenerar(e.id, e.nombre)}>Cambiar</Boton>
                </> : <Boton chico variante="pri" cargando={ctx.ocupado(`link-${e.id}`)} trabajando="Creando…" onClick={() => ctx.correr(`link-${e.id}`, () => crearOLRegenerarLink(e.id, false), 'Link creado')}>Crear link</Boton>}
              </div></td>
            </tr>
          )
        })}
      </tbody></table></div>
    </Tarjeta>
  )
}

// --- Gastos -------------------------------------------------------------------------------------

function Gastos(ctx: Ctx) {
  const { toast, confirmar } = useAvisos()
  const [g, setG] = useState({ fecha: hoy(), categoria: 'Cancha', descripcion: '', monto: '', torneoId: ctx.torneos.find(t => t.activo)?.id ?? null as number | null })
  const [archivo, setArchivo] = useState<File | null>(null)
  const [subiendo, setSubiendo] = useState(false)

  async function agregar() {
    let comprobante: string | null = null
    if (archivo && !ctx.soloLectura) {
      const malo = validarArchivo(archivo, TIPOS_COMPROBANTE)
      if (malo) return toast(malo, 'mal')
      setSubiendo(true)
      const blob = archivo.type === 'application/pdf' ? archivo : await comprimirImagen(archivo, 1600)
      const ruta = `gastos/${crypto.randomUUID()}.${extensionDe(blob.type || archivo.type)}`
      const { error } = await createClient().storage.from('comprobantes').upload(ruta, blob, { contentType: blob.type || archivo.type })
      setSubiendo(false)
      // Hoy la base no deja al admin subir al bucket "comprobantes" (ver docs/pedidos-sql.md)
      if (error) return toast('No se pudo subir el comprobante del gasto (falta un permiso en la base, ver con Toto). Cargalo sin archivo.', 'mal')
      comprobante = `comprobantes/${ruta}`
    }
    ctx.correr('gasto', () => crearGasto({ torneoId: g.torneoId, fecha: g.fecha, categoria: g.categoria, descripcion: g.descripcion, monto: numero(g.monto), comprobante }),
      'Gasto agregado', () => { setG({ ...g, descripcion: '', monto: '' }); setArchivo(null) })
  }

  const [abriendo, setAbriendo] = useState<string | null>(null)
  async function ver(path: string) {
    setAbriendo(path)
    const r = await verArchivo(path).catch(() => ({ ok: false as const, error: 'No se pudo conectar con el servidor.' }))
    setAbriendo(null)
    if (!r.ok) return toast(r.error, 'mal')
    window.open(r.data, '_blank', 'noopener,noreferrer')
  }

  return (
    <>
      <Tarjeta titulo="Nuevo gasto">
        <div className="row">
          <Campo etiqueta="Fecha"><input type="date" value={g.fecha} onChange={e => setG({ ...g, fecha: e.target.value })} /></Campo>
          <Campo etiqueta="Categoría"><input list="cats-gasto" value={g.categoria} onChange={e => setG({ ...g, categoria: e.target.value })} /></Campo>
          <datalist id="cats-gasto">{['Cancha', 'Arbitraje', 'Material', 'Premios', 'Otro'].map(c => <option key={c} value={c} />)}</datalist>
          <Campo etiqueta="Torneo"><select value={g.torneoId ?? ''} onChange={e => setG({ ...g, torneoId: e.target.value ? Number(e.target.value) : null })}>
            <option value="">— general —</option>{ctx.torneos.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select></Campo>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <Campo etiqueta="Detalle" style={{ flex: '2 1 220px' }}><input value={g.descripcion} onChange={e => setG({ ...g, descripcion: e.target.value })} placeholder="Alquiler fecha 8" /></Campo>
          <Campo etiqueta="Monto" style={{ flex: '0 1 140px' }}><input inputMode="decimal" value={g.monto} onChange={e => setG({ ...g, monto: e.target.value })} /></Campo>
          <Campo etiqueta="Comprobante (opcional)" style={{ flex: '1 1 200px' }}><input type="file" accept="image/*,application/pdf" onChange={e => setArchivo(e.target.files?.[0] ?? null)} /></Campo>
          <Boton className="fijo" variante="pri" onClick={agregar} cargando={subiendo || ctx.ocupado('gasto')} trabajando={subiendo ? 'Subiendo comprobante…' : 'Agregando…'}>Agregar</Boton>
        </div>
      </Tarjeta>
      <Tarjeta titulo="Gastos" extra={<Pill>{pesos(ctx.gastos.reduce((a, x) => a + Number(x.monto), 0))}</Pill>}>
        {ctx.gastos.length === 0 ? <Vacio>No hay gastos cargados.</Vacio> : (
          <div className="scroller"><table>
            <thead><tr><th>Fecha</th><th>Categoría</th><th>Detalle</th><th className="num">Monto</th><th /></tr></thead>
            <tbody>{ctx.gastos.map(x => (
              <tr key={x.id}><td>{fechaCorta(x.fecha ?? undefined)}</td><td><Pill>{x.categoria ?? '—'}</Pill></td><td>{x.descripcion}</td>
                <td className="num">{pesos(x.monto)}</td>
                <td className="num"><div className="acciones">
                  {x.comprobante_url && <Boton chico cargando={abriendo === x.comprobante_url} trabajando="Abriendo…" onClick={() => ver(x.comprobante_url!)}>Comprobante</Boton>}
                  <Boton chico variante="danger" onClick={async () => { if (await confirmar({ titulo: 'Quitar gasto', mensaje: `¿Quitar “${x.descripcion ?? x.categoria}” de ${pesos(x.monto)}?`, confirmar: 'Quitar', peligro: true })) ctx.correr(`gasto-${x.id}`, () => quitarGasto(x.id), 'Gasto quitado') }} cargando={ctx.ocupado(`gasto-${x.id}`)} trabajando="Quitando…">Quitar</Boton>
                </div></td></tr>
            ))}</tbody>
          </table></div>
        )}
      </Tarjeta>
    </>
  )
}

// --- Inventario --------------------------------------------------------------------------------------

function Inventario(ctx: Ctx) {
  const { confirmar } = useAvisos()
  const [item, setItem] = useState<{ id?: number; item: string; cantidad: string; estado: string; nota: string } | null>(null)
  return (
    <>
      <Tarjeta titulo="Inventario" extra={<Boton chico variante="pri" onClick={() => setItem({ item: '', cantidad: '', estado: '', nota: '' })}>Nuevo ítem</Boton>}>
        {ctx.inventario.length === 0 ? <Vacio>No hay nada cargado en el inventario.</Vacio> : (
          <div className="scroller"><table>
            <thead><tr><th>Ítem</th><th className="num">Cantidad</th><th>Estado</th><th>Nota</th><th /></tr></thead>
            <tbody>{ctx.inventario.map(x => (
              <tr key={x.id}><td><b>{x.item}</b></td><td className="num">{x.cantidad ?? '—'}</td><td>{x.estado ? <Pill>{x.estado}</Pill> : '—'}</td><td className="muted">{x.nota}</td>
                <td className="num"><div className="acciones">
                  <Boton chico onClick={() => setItem({ id: x.id, item: x.item, cantidad: x.cantidad?.toString() ?? '', estado: x.estado ?? '', nota: x.nota ?? '' })}>Editar</Boton>
                  <Boton chico variante="danger" onClick={async () => { if (await confirmar({ titulo: 'Quitar ítem', mensaje: `¿Quitar “${x.item}”?`, confirmar: 'Quitar', peligro: true })) ctx.correr(`item-${x.id}`, () => quitarItem(x.id), 'Ítem quitado') }} cargando={ctx.ocupado(`item-${x.id}`)} trabajando="Quitando…">Quitar</Boton>
                </div></td></tr>
            ))}</tbody>
          </table></div>
        )}
      </Tarjeta>
      {item && (
        <Modal abierto titulo={item.id ? 'Editar ítem' : 'Nuevo ítem'} onCerrar={() => setItem(null)}
          pie={<><Boton onClick={() => setItem(null)} disabled={ctx.pendiente}>Cancelar</Boton><Boton variante="pri" cargando={ctx.ocupado('item')} onClick={() => ctx.correr('item',
            () => guardarItem({ id: item.id, item: item.item, cantidad: item.cantidad === '' ? null : Number(item.cantidad), estado: item.estado, nota: item.nota }),
            'Inventario actualizado', () => setItem(null))}>Guardar</Boton></>}>
          <div className="pila">
            <Campo etiqueta="Ítem"><input value={item.item} onChange={e => setItem({ ...item, item: e.target.value })} placeholder="Pelotas Mikasa" /></Campo>
            <div className="row">
              <Campo etiqueta="Cantidad"><input type="number" min={0} inputMode="numeric" value={item.cantidad} onChange={e => setItem({ ...item, cantidad: e.target.value })} /></Campo>
              <Campo etiqueta="Estado"><input value={item.estado} onChange={e => setItem({ ...item, estado: e.target.value })} placeholder="Bueno, gastado…" /></Campo>
            </div>
            <Campo etiqueta="Nota"><input value={item.nota} onChange={e => setItem({ ...item, nota: e.target.value })} placeholder="Las guarda Chris" /></Campo>
          </div>
        </Modal>
      )}
    </>
  )
}

// --- Datos de pago -----------------------------------------------------------------------------------

function DatosDePago(ctx: Ctx) {
  const [d, setD] = useState<DatosPago>(() => normalizarDatosPago(ctx.datosPago))
  const campo = (k: keyof DatosPago, etiqueta: string, ayuda?: ReactNode, placeholder?: string) => (
    <Campo etiqueta={etiqueta} ayuda={ayuda}><input value={d[k] ?? ''} placeholder={placeholder} onChange={e => setD({ ...d, [k]: e.target.value })} /></Campo>
  )
  return (
    <Tarjeta titulo="Datos para pagar">
      <p className="hint">Es lo que ve cada capitán en su link. Si un dato queda vacío, la página dice “Consultá a la organización”.</p>
      <div className="pila">
        <div className="row">{campo('alias', 'Alias', undefined, 'torneo.santana')}{campo('cbu', 'CBU o CVU', '22 números')}</div>
        {campo('titular', 'Titular de la cuenta')}
        <div className="row">{campo('efectivo_donde', 'Efectivo: dónde', undefined, 'Mesa de control, Maestro Santana 335')}{campo('efectivo_cuando', 'Efectivo: cuándo', undefined, 'Domingos desde las 13:30')}</div>
        {campo('whatsapp', 'WhatsApp de la organización', 'Con código de área, por ejemplo 5491112345678')}
        <div><Boton variante="pri" cargando={ctx.ocupado('datos')} onClick={() => ctx.correr('datos', () => guardarDatosPago(d, ctx.datosPago), 'Datos de pago guardados')}>Guardar</Boton></div>
      </div>
    </Tarjeta>
  )
}
