'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createClient } from '@/lib/supabase/client'
import { comprimirImagen, extensionDe, TIPOS_COMPROBANTE, validarArchivo } from '@/lib/imagenes'
import {
  BUCKET_COMPROBANTES, ETIQUETA_ESTADO, fechaCorta, METODOS,
  type ComprobanteCapitan, type CuentaCapitan, type DatosPago,
} from '@/lib/plata/esquema'
import { registrarComprobante } from '@/app/equipo/[token]/acciones'

// Página del capitán (docs/prototipo-pagos.html), sin Mercado Pago: el
// capitán paga por transferencia o en efectivo y sube el comprobante; la
// organización lo aprueba y el pago se reparte solo entre las deudas.

const pesos = (n: number) => '$' + Math.round(n).toLocaleString('es-AR')
const iniciales = (n: string) => n.split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase() || '?'
const hoy = () => new Date().toISOString().slice(0, 10)
const MAX_PENDIENTES = 5

export function CuentaEquipo({ token, cuenta, comprobantes: delServidor, datosPago, escudo, vistaPrevia }: {
  // Vista previa (datos de ejemplo): subir un comprobante se simula, sin base
  vistaPrevia?: boolean
  token: string
  cuenta: CuentaCapitan
  comprobantes: ComprobanteCapitan[]
  datosPago: DatosPago
  escudo: { color: string | null; logo: string | null }
}) {
  const [vista, setVista] = useState<'tr' | 'ef' | 'subir' | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [agregados, setAgregados] = useState<ComprobanteCapitan[]>([])
  const comprobantes = [...agregados, ...delServidor]
  const debe = cuenta.saldo > 0
  const pendientes = comprobantes.filter(c => c.estado === 'pendiente')
  const cargosPendientes = cuenta.cargos.filter(c => c.pendiente > 0)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2800)
    return () => clearTimeout(t)
  }, [toast])

  return (
    <>
      <div className="hero"><div className="in">
        <div className="brand"><b>TORNEO</b><i>SANTANA</i></div>
        <div className="who">
          <span className="crest" style={{ background: escudo.color || undefined }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- escudo chico de Storage */}
            {escudo.logo ? <img src={escudo.logo} alt="" /> : iniciales(cuenta.equipo ?? '')}
          </span>
          <span>
            <span className="nm">{cuenta.equipo ?? 'Tu equipo'}</span>
            <span className="sm">{cuenta.torneo ?? 'Cuenta del equipo'}</span>
          </span>
        </div>
      </div></div>

      <main className="wrap">
        <div className={`saldo ${debe ? 'debe' : 'ok'}`}>
          <div className="lbl">SALDO PENDIENTE</div>
          <div className="big">{debe ? pesos(cuenta.saldo) : 'Al día'}</div>
          <div className="sub">
            {debe
              ? (cargosPendientes.length ? `${cargosPendientes.length} ${cargosPendientes.length === 1 ? 'cuota' : 'cuotas'} sin pagar` : 'Hay un saldo pendiente')
              : 'No deben nada. Gracias.'}
          </div>
        </div>
        {pendientes.length > 0 && (
          <div className="aviso">
            Tenés {pendientes.length} comprobante{pendientes.length > 1 ? 's' : ''} en revisión. Cuando la organización lo{pendientes.length > 1 ? 's' : ''} apruebe, se descuenta{pendientes.length > 1 ? 'n' : ''} del saldo.
          </div>
        )}

        <h2>Pagar</h2>
        <p className="note">Pagá por transferencia o en efectivo, y después subí el comprobante acá.</p>
        <div className="pay">
          <button type="button" className="opt" onClick={() => setVista('tr')}>
            <span className="ico"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7h14l-3-3M17 13H3l3 3" /></svg></span>
            <span className="tx"><span className="t1">Transferencia</span><span className="t2">Te paso el alias y el CBU</span></span>
            <span className="ar" aria-hidden="true">›</span>
          </button>
          <button type="button" className="opt" onClick={() => setVista('ef')}>
            <span className="ico"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="M10 6.5v7M8 8.5h3a1.5 1.5 0 0 1 0 3H9a1.5 1.5 0 0 0 0 3h3" /></svg></span>
            <span className="tx"><span className="t1">Efectivo</span><span className="t2">{datosPago.efectivo_donde ? 'En la cancha, antes de jugar' : 'Consultá a la organización'}</span></span>
            <span className="ar" aria-hidden="true">›</span>
          </button>
          <button type="button" className="opt main" onClick={() => setVista('subir')} disabled={pendientes.length >= MAX_PENDIENTES}>
            <span className="ico"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 13V3M6 7l4-4 4 4" /><path d="M3 13v3h14v-3" /></svg></span>
            <span className="tx">
              <span className="t1">Ya pagué, subir comprobante</span>
              <span className="t2">{pendientes.length >= MAX_PENDIENTES ? `Ya tenés ${MAX_PENDIENTES} en revisión: esperá que los revisen` : 'Una foto o PDF de la transferencia o el recibo'}</span>
            </span>
            <span className="ar" aria-hidden="true">›</span>
          </button>
        </div>

        {cuenta.cargos.length > 0 && <>
          <h2>Qué se debe</h2>
          <div className="card">
            {cuenta.cargos.map((c, i) => (
              <div key={c.id ?? i} className="rowi">
                <span className="tx">
                  <span className="t1">{c.detalle}</span>
                  <span className="t2">{[c.torneo, c.vence ? `vence ${fechaCorta(c.vence)}` : null, c.pagado > 0 && c.pendiente > 0 ? `pagaste ${pesos(c.pagado)}` : null].filter(Boolean).join(' · ')}</span>
                </span>
                <span className={`pill ${c.pendiente > 0 ? 'due' : 'on'}`}>{c.pendiente > 0 ? 'PENDIENTE' : 'PAGADA'}</span>
                <span className="mt">{pesos(c.pendiente > 0 ? c.pendiente : c.monto)}</span>
              </div>
            ))}
          </div>
        </>}

        {cuenta.pagos.length > 0 && <>
          <h2>Pagos registrados</h2>
          <div className="card">
            {cuenta.pagos.map((p, i) => (
              <div key={i} className="rowi">
                <span className="tx"><span className="t1">{p.periodo ?? 'Pago'}</span><span className="t2">{[fechaCorta(p.fecha), p.metodo].filter(Boolean).join(' · ')}</span></span>
                <span className="mt">{pesos(p.monto)}</span>
              </div>
            ))}
          </div>
        </>}

        <h2>Mis comprobantes</h2>
        <div className="card">
          {comprobantes.length === 0 ? (
            <div className="rowi"><span className="tx"><span className="t2">Todavía no subiste ningún comprobante.</span></span></div>
          ) : comprobantes.map((c, i) => (
            <div key={c.id ?? i} className="rowi">
              <span className="tx">
                <span className="t1">{c.metodo}</span>
                <span className="t2">{fechaCorta(c.fecha)}{c.estado === 'rechazado' && c.motivo ? ` · ${c.motivo}` : ''}</span>
              </span>
              <span className={`pill ${c.estado === 'aprobado' ? 'on' : c.estado === 'rechazado' ? 'due' : 'warnp'}`}>{ETIQUETA_ESTADO[c.estado].toUpperCase()}</span>
              <span className="mt">{pesos(c.monto)}</span>
            </div>
          ))}
        </div>

        <p className="foot">
          ¿Algo no cuadra? Escribile a la organización
          {datosPago.whatsapp && <><br /><a href={`https://wa.me/${datosPago.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">por WhatsApp</a></>}
          <br /><a href="https://www.instagram.com/torneosantana" target="_blank" rel="noopener noreferrer">@torneosantana</a>
        </p>
      </main>

      {vista === 'tr' && (
        <Dialogo titulo="Transferencia" onCerrar={() => setVista(null)} pie={<>
          <button type="button" className="btn pri" onClick={() => setVista('subir')}>Ya transferí, subir comprobante</button>
          <button type="button" className="btn" onClick={() => setVista(null)}>Cerrar</button>
        </>}>
          {debe && <Dato k="MONTO" v={pesos(cuenta.saldo)} onCopiar={setToast} />}
          <Dato k="ALIAS" v={datosPago.alias} onCopiar={setToast} />
          <Dato k="CBU" v={datosPago.cbu} mono onCopiar={setToast} />
          <Dato k="TITULAR" v={datosPago.titular} onCopiar={setToast} />
          {cuenta.equipo && <p className="note"><b>Importante:</b> poné <b>{cuenta.equipo}</b> en el concepto, así sabemos de quién es.</p>}
        </Dialogo>
      )}
      {vista === 'ef' && (
        <Dialogo titulo="Efectivo" onCerrar={() => setVista(null)} pie={<button type="button" className="btn" onClick={() => setVista(null)}>Entendido</button>}>
          {debe && <Dato k="MONTO" v={pesos(cuenta.saldo)} onCopiar={setToast} />}
          <Dato k="DÓNDE" v={datosPago.efectivo_donde} onCopiar={setToast} />
          <Dato k="CUÁNDO" v={datosPago.efectivo_cuando} onCopiar={setToast} />
          <p className="note">Pedí que te lo marquen en el momento: va a aparecer acá apenas lo carguen.</p>
        </Dialogo>
      )}
      {vista === 'subir' && <SubirComprobante token={token} saldo={cuenta.saldo} vistaPrevia={vistaPrevia} onCerrar={() => setVista(null)} onListo={nuevo => {
        setVista(null)
        if (nuevo) setAgregados(a => [nuevo, ...a])
        setToast('Comprobante enviado. Queda en revisión.')
      }} />}

      {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
    </>
  )
}

function Dialogo({ titulo, onCerrar, children, pie }: { titulo: string; onCerrar: () => void; children: ReactNode; pie: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (ref.current && !ref.current.open) ref.current.showModal() }, [])
  return (
    <dialog ref={ref} onCancel={e => { e.preventDefault(); onCerrar() }} aria-label={titulo}>
      <div className="dh"><h3>{titulo}</h3><button type="button" aria-label="Cerrar" onClick={onCerrar}>×</button></div>
      <div className="db">{children}</div>
      <div className="df">{pie}</div>
    </dialog>
  )
}

function Dato({ k, v, mono, onCopiar }: { k: string; v?: string; mono?: boolean; onCopiar: (m: string) => void }) {
  async function copiar() {
    if (!v) return
    try {
      await navigator.clipboard.writeText(v)
      onCopiar('Copiado')
    } catch {
      onCopiar('Mantené apretado el dato para copiarlo')
    }
  }
  return (
    <div className="dato">
      <div className="k">{k}</div>
      <div className={`v ${mono ? 'mono' : ''} ${v ? '' : 'falta'}`}>
        <span>{v ?? 'Consultá a la organización'}</span>
        {v && <button type="button" onClick={copiar}>Copiar</button>}
      </div>
    </div>
  )
}

function SubirComprobante({ token, saldo, vistaPrevia, onCerrar, onListo }: { token: string; saldo: number; vistaPrevia?: boolean; onCerrar: () => void; onListo: (nuevo?: ComprobanteCapitan) => void }) {
  const router = useRouter()
  const [archivo, setArchivo] = useState<File | null>(null)
  const [monto, setMonto] = useState(saldo > 0 ? String(Math.round(saldo)) : '')
  const [metodo, setMetodo] = useState<string>(METODOS[0].valor)
  const [fecha, setFecha] = useState(hoy())
  const [nota, setNota] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar() {
    setError(null)
    if (!archivo) return setError('Elegí la foto o el PDF del comprobante.')
    const invalido = validarArchivo(archivo, TIPOS_COMPROBANTE)
    if (invalido) return setError(invalido)
    const importe = Number(monto.replace(/\./g, '').replace(',', '.'))
    if (!Number.isFinite(importe) || importe <= 0) return setError('Poné el monto que pagaste.')

    setEnviando(true)
    if (vistaPrevia) {
      // Sin base: se simula la espera y el comprobante queda "En revisión" en la lista
      await new Promise(r => setTimeout(r, 1200))
      setEnviando(false)
      onListo({ id: Date.now(), fecha, monto: importe, metodo: METODOS.find(m => m.valor === metodo)?.etiqueta ?? metodo, estado: 'pendiente' })
      return
    }
    try {
      // Fotos: se achican antes de subir (lado mayor 1600 px, JPEG ~0,8)
      const blob = archivo.type === 'application/pdf' ? archivo : await comprimirImagen(archivo, 1600, 0.8)
      if (blob.size > 5 * 1024 * 1024) { setError('Pesa demasiado: el máximo es 5 MB.'); return }
      const tipo = blob.type || archivo.type
      const ruta = `${token}/${crypto.randomUUID()}.${extensionDe(tipo)}`

      const storage = createClient().storage.from(BUCKET_COMPROBANTES)
      const subida = await storage.upload(ruta, blob, { contentType: tipo, upsert: false })
      if (subida.error) {
        setError(/payload|size|large/i.test(subida.error.message) ? 'Pesa demasiado: el máximo es 5 MB.' : 'No se pudo subir el archivo. Probá de nuevo en un rato.')
        return
      }

      const r = await registrarComprobante({ token, archivo: ruta, monto: importe, metodo, fecha, nota })
      if (!r.ok) {
        // Si no se registró, que no quede el archivo suelto (si la política no deja borrarlo, no pasa nada)
        await storage.remove([ruta]).catch(() => {})
        setError(r.error)
        return
      }
      router.refresh()
      onListo()
    } catch {
      setError('No hay conexión. Revisá internet y probá de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialogo titulo="Subir comprobante" onCerrar={onCerrar} pie={<>
      <button type="button" className="btn pri" onClick={enviar} disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar comprobante'}</button>
      <button type="button" className="btn" onClick={onCerrar} disabled={enviando}>Cancelar</button>
    </>}>
      {error && <div className="error" role="alert">{error}</div>}
      <label className="fld">
        Foto o PDF del comprobante
        {/* accept con image/* abre la cámara o la galería en el celular */}
        {/* El input nativo muestra el texto en el idioma del navegador; se tapa
            con un botón propio en castellano que dice qué archivo se eligió */}
        <span className="archivo">
          <input type="file" accept="image/*,application/pdf" onChange={e => setArchivo(e.target.files?.[0] ?? null)} />
          <span className="boton">{archivo ? 'Cambiar' : 'Elegir foto o PDF'}</span>
          <span className="nombre">{archivo ? archivo.name : 'Todavía no elegiste ninguno'}</span>
        </span>
      </label>
      <label className="fld">
        Monto que pagaste
        <input inputMode="decimal" value={monto} onChange={e => setMonto(e.target.value)} placeholder="25000" />
      </label>
      <label className="fld">
        Cómo pagaste
        <select value={metodo} onChange={e => setMetodo(e.target.value)}>
          {METODOS.map(m => <option key={m.valor} value={m.valor}>{m.etiqueta}</option>)}
        </select>
      </label>
      <label className="fld">
        Fecha del pago
        <input type="date" value={fecha} max={hoy()} onChange={e => setFecha(e.target.value)} />
      </label>
      <label className="fld">
        Nota (opcional)
        <input value={nota} onChange={e => setNota(e.target.value)} placeholder="Ej: pago de las fechas 9 y 10" maxLength={200} />
      </label>
      <p className="note">Máximo {MAX_PENDIENTES} comprobantes en revisión a la vez.</p>
    </Dialogo>
  )
}
