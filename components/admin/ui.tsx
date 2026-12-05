'use client'

import {
  createContext, useCallback, useContext, useEffect, useRef, useState,
  type ButtonHTMLAttributes, type ReactNode,
} from 'react'

// Kit mínimo del panel. Clases de app/admin/admin.css (prototipo-admin.html).

// --- Botón -----------------------------------------------------------------------

type Variante = 'pri' | 'danger' | 'normal'

export function Boton({
  variante = 'normal', chico, grande, cargando, children, className = '', ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; chico?: boolean; grande?: boolean; cargando?: boolean }) {
  const clases = ['btn', variante !== 'normal' ? variante : '', chico ? 'sm' : '', grande ? 'grande' : '', className].filter(Boolean).join(' ')
  return (
    <button type="button" className={clases} disabled={props.disabled || cargando} aria-busy={cargando || undefined} {...props}>
      {cargando ? 'Guardando…' : children}
    </button>
  )
}

// --- Campo -----------------------------------------------------------------------

export function Campo({ etiqueta, ayuda, children, className, style }: { etiqueta: ReactNode; ayuda?: ReactNode; children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <label className={`fld ${className ?? ''}`} style={style}>
      {etiqueta}
      {children}
      {ayuda && <span className="ayuda">{ayuda}</span>}
    </label>
  )
}

// --- Tarjeta ---------------------------------------------------------------------

export function Tarjeta({ titulo, extra, children, sinCuerpo, id }: { titulo: ReactNode; extra?: ReactNode; children: ReactNode; sinCuerpo?: boolean; id?: string }) {
  return (
    <section className="card" id={id}>
      <header>
        <h2>{titulo}</h2>
        {extra && <><span className="sp" />{extra}</>}
      </header>
      {sinCuerpo ? children : <div className="body">{children}</div>}
    </section>
  )
}

// --- Pastilla, escudo, vacío, esqueleto ------------------------------------------

export function Pill({ tipo = 'off', children, title }: { tipo?: 'on' | 'off' | 'due' | 'warnp'; children: ReactNode; title?: string }) {
  return <span className={`pill ${tipo}`} title={title}>{children}</span>
}

export function iniciales(nombre: string): string {
  return nombre
    .replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]/g, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0])
    .join('')
    .toUpperCase() || '?'
}

export function Escudo({ nombre, color, logo, tamano }: { nombre: string; color?: string | null; logo?: string | null; tamano?: 'sm' | 'lg' }) {
  return (
    <span className={`crest ${tamano ?? ''}`} style={{ background: color || '#45697F' }} aria-hidden={!logo}>
      {logo
        // eslint-disable-next-line @next/next/no-img-element -- escudo chico de Storage; next/image no suma nada en el panel
        ? <img src={logo} alt={`Escudo de ${nombre}`} loading="lazy" />
        : iniciales(nombre)}
    </span>
  )
}

export function Vacio({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}

export function Esqueleto({ lineas = 4 }: { lineas?: number }) {
  return (
    <div className="pila" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: lineas }, (_, i) => <div key={i} className="skel" style={{ width: `${90 - (i % 3) * 18}%` }} />)}
    </div>
  )
}

// --- Interruptor -----------------------------------------------------------------

export function Interruptor({ activo, onCambio, etiqueta, deshabilitado }: { activo: boolean; onCambio: (nuevo: boolean) => void; etiqueta: string; deshabilitado?: boolean }) {
  return (
    <button
      type="button" className="sw" role="switch" aria-checked={activo} aria-label={etiqueta}
      disabled={deshabilitado} onClick={() => onCambio(!activo)}
    />
  )
}

// --- Modal -----------------------------------------------------------------------

export function Modal({
  abierto, titulo, onCerrar, children, pie, ancho,
}: { abierto: boolean; titulo: ReactNode; onCerrar: () => void; children: ReactNode; pie?: ReactNode; ancho?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (abierto && !d.open) d.showModal()
    if (!abierto && d.open) d.close()
  }, [abierto])

  return (
    <dialog
      ref={ref}
      className={ancho ? 'ancho' : undefined}
      // Escape: el navegador dispara "cancel"; lo cerramos desde el estado de React
      onCancel={e => { e.preventDefault(); onCerrar() }}
      onClick={e => { if (e.target === ref.current) onCerrar() }}
    >
      {abierto && (
        <>
          <header>
            <h2>{titulo}</h2>
            <button type="button" aria-label="Cerrar" onClick={onCerrar}>×</button>
          </header>
          <div className="dbody">{children}</div>
          {pie && <footer>{pie}</footer>}
        </>
      )}
    </dialog>
  )
}

// --- Toasts y confirmaciones (dentro de la página, nunca confirm()) -------------

interface PedidoConfirmacion {
  titulo: string
  mensaje: ReactNode
  aviso?: ReactNode
  confirmar?: string
  peligro?: boolean
  resolver: (ok: boolean) => void
}

interface ContextoAvisos {
  toast: (mensaje: string, tipo?: 'ok' | 'mal') => void
  confirmar: (opciones: Omit<PedidoConfirmacion, 'resolver'>) => Promise<boolean>
}

const Avisos = createContext<ContextoAvisos | null>(null)

export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'ok' | 'mal'; id: number } | null>(null)
  const [pedido, setPedido] = useState<PedidoConfirmacion | null>(null)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), toast.tipo === 'mal' ? 5000 : 2800)
    return () => clearTimeout(t)
  }, [toast])

  const mostrarToast = useCallback((mensaje: string, tipo: 'ok' | 'mal' = 'ok') => setToast({ mensaje, tipo, id: Date.now() }), [])
  const confirmar = useCallback(
    (opciones: Omit<PedidoConfirmacion, 'resolver'>) => new Promise<boolean>(resolver => setPedido({ ...opciones, resolver })),
    []
  )
  const cerrar = (ok: boolean) => { pedido?.resolver(ok); setPedido(null) }

  return (
    <Avisos.Provider value={{ toast: mostrarToast, confirmar }}>
      {children}
      {toast && <div key={toast.id} className={`toast ${toast.tipo === 'mal' ? 'mal' : ''}`} role="status" aria-live="polite">{toast.mensaje}</div>}
      <Modal
        abierto={!!pedido}
        titulo={pedido?.titulo ?? ''}
        onCerrar={() => cerrar(false)}
        pie={<>
          <Boton onClick={() => cerrar(false)}>Cancelar</Boton>
          <Boton variante={pedido?.peligro ? 'danger' : 'pri'} onClick={() => cerrar(true)}>{pedido?.confirmar ?? 'Confirmar'}</Boton>
        </>}
      >
        <div style={{ margin: 0 }}>{pedido?.mensaje}</div>
        {pedido?.aviso && <div className="warnbox">{pedido.aviso}</div>}
      </Modal>
    </Avisos.Provider>
  )
}

export function useAvisos(): ContextoAvisos {
  const ctx = useContext(Avisos)
  if (!ctx) throw new Error('useAvisos tiene que usarse dentro de ProveedorAvisos')
  return ctx
}

// --- Formato -----------------------------------------------------------------------

export const pesos = (n: number | null | undefined) => {
  const v = Math.round(Number(n ?? 0))
  return (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('es-AR')
}
